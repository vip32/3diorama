import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { exhaustSteel, stackUV } from './paint'
import { pistonPort } from './pistonPower'

const tau = 2 * Math.PI
const { lerp, smoothstep } = T.MathUtils
const signed = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k

// Sweep the exhaust stub out of the cowl, around the bend and back
// along the bore. The centreline and tangent at the rolled edge also
// locate the discharge, even when the meshes are batched by finish.
export function exhaustBank(parent: T.Group, type: 'AM-38F' | 'Jumo 211' | 'R-3350') {
  const radial = type === 'R-3350'
  const jumo = type === 'Jumo 211'
  const finished = new T.Group()
  finished.name = type + ' exhausts'
  parent.add(finished)
  const parts = new T.Group()
  const { mesh } = workshop(parts)
  const steel = exhaustSteel()
  if (radial) steel.color.set('#ffd2af')
  const lip = paint(radial ? '#986e52' : '#786d5e', 0.51, 0.64)
  const liner = paint('#231e1a', 0.78, 0.18)
  const soot = paint('#100f0e', 0.93, 0.06)
  steel.name = type + ' exhaust stubs'
  lip.name = type + ' turned rims'
  liner.name = type + ' bore walls'
  soot.name = type + ' exhaust recesses'
  for (const s of [1, -1]) {
    if (radial) {
      // AD-2 onwards, five pipes to port and six to starboard.
      // Barthelmes, A-1 Skyraider Walk Around, p. 9.
      for (const upper of [true, false]) {
        const count = upper && s > 0 ? 2 : 3
        for (let i = 0; i < count; i++) {
          const k = i - (count - 1) * 0.5
          const y = (upper ? 0.157 : -0.335) + k * (count === 2 ? 0.088 : 0.077)
          const dz = k * (upper ? -0.016 : 0.028)
          const x = 1.866 + 0.012 * k * (upper ? -1 : 1)
          const z = (upper ? 0.743 : 0.703) + dz
          stub(
            s,
            i + (upper ? 0 : 3),
            y,
            [
              [1.435, z - 0.132],
              [1.576, z - 0.033],
              [x - 0.1, z - 0.012],
              [x, z],
            ],
            count === 2 ? 0.039 : 0.035,
            count === 2 ? 0.041 : 0.036,
          )
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = jumo ? 1.035 + i * 0.196 : 1.257 + i * 0.169
        const z = (jumo ? 0.434 : 0.47) + i * 0.006
        const reach = jumo ? 0.144 : 0.124
        const offset = jumo ? 0.135 : 0.14
        stub(
          s,
          i,
          jumo ? -0.134 : 0.178,
          [
            [x, z - 0.063],
            [x, z + 0.056],
            [x + reach - 0.084, z + offset - (jumo ? 0.045 : 0.062)],
            [x + reach, z + offset],
          ],
          jumo ? 0.037 : 0.042,
          jumo ? 0.059 : 0.063,
        )
      }
    }
  }
  assemble(finished, parts, 1)

  function stub(s: number, i: number, y: number, profile: [number, number][], w: number, h: number) {
    const points = profile.map(([x, z]) => new T.Vector3(x, y, s * z))
    const path = new T.CubicBezierCurve3(points[0], points[1], points[2], points[3])
    const wall = radial ? 0.003 : 0.004
    const power = radial ? 1 : jumo ? 0.69 : 0.858
    const station = (u: number, v: number, thickness: number, bead = 0): P => {
      const center = path.getPoint(u)
      const dir = path.getTangent(u)
      const t = smoothstep(u, 0.12, 0.97)
      const shape = lerp(1, power, t)
      const radius = radial ? w : 0.052
      const across = (lerp(radius, w, t) - thickness + bead) * signed(Math.sin(tau * v), shape)
      const up = (lerp(radius, h, t) - thickness + bead) * signed(Math.cos(tau * v), shape)
      return [center.x - across * dir.z, y + up, center.z + across * dir.x]
    }
    const outer = grid(13, 28, (u, v) => [...station(u * 0.964, v, 0), u, v], true)
    stackUV(outer, i, s)
    mesh(outer, steel)
    // Follow the bend into the cowl. The hidden return is well behind
    // the lip so the open throat also reads in grazing light.
    mesh(
      grid(9, 28, (u, v) => [...station(0.21 + 0.79 * u, v, wall), u, v]),
      liner,
    )
    mesh(
      grid(1, 28, (u, v) => {
        const [x, y, z] = station(0.21, v, wall)
        const p = path.getPoint(0.21)
        return [lerp(p.x, x, u), lerp(p.y, y, u), lerp(p.z, z, u), u, v]
      }),
      soot,
    )
    const edge = [
      [0.964, 0, 0],
      [0.976, 0, 0.0013],
      [0.99, 0, 0.0013],
      [1, 0, 0],
      [1, wall, 0],
    ]
    mesh(
      grid(
        edge.length - 1,
        28,
        (u, v) => {
          const [t, inset, bead] = edge[Math.round(u * (edge.length - 1))]
          return [...station(t, v, inset, bead), u, v]
        },
        true,
      ),
      lip,
    )

    // Equal-area circular source for the gently flattened mouth.
    let area = 0
    const tip = profile[3]
    for (let j = 0; j < 28; j++) {
      const a = (tau * j) / 28,
        b = (tau * (j + 1)) / 28
      area +=
        signed(Math.cos(a), power) * signed(Math.sin(b), power) -
        signed(Math.cos(b), power) * signed(Math.sin(a), power)
    }
    const radius = Math.sqrt(((w - wall) * (h - wall) * area) / tau)
    pistonPort(finished, [tip[0], y, s * tip[1]], radius, path.getTangent(1).toArray(), {
      aspect: (h - wall) / (w - wall),
    })
  }
}
