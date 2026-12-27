import * as T from 'three'
import type { CrewStation } from './crew'
import { twill } from './crewUniform'
import type { FlightKit } from './flightKit'
import { grid, section, workshop, type P } from './geometry'

const { abs, sin, PI } = Math
const sides = [-1, 1]

// MIL-C-43544 carrier. The earlier T65-2 opened only at the right shoulder.
// The 1969 revision has two quick releases. Both carried a single map pocket.
// https://www.vietnamgear.com/Article.aspx?Art=91
// https://www.vietnamgear.com/kit.aspx?kit=310
const printedCloth = new WeakMap<T.Texture, T.Texture>()
function pocketCloth(k: FlightKit) {
  const cloth = k.vest.clone()
  cloth.name = 'Map pocket'
  const roll = k.vest.map!
  if (!printedCloth.has(roll)) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 256
    const c = tile.getContext('2d')!
    c.drawImage(roll.image as HTMLCanvasElement, 0, 0, 256, 256)
    c.fillStyle = 'rgba(24,28,34,0.42)'
    c.textAlign = 'center'
    c.font = 'bold 62px sans-serif'
    for (const [i, line] of ['DO', 'NOT', 'DROP'].entries()) c.fillText(line, 128, 104 + i * 61, 220)
    const map = new T.CanvasTexture(tile)
    map.flipY = roll.flipY
    map.colorSpace = roll.colorSpace
    map.anisotropy = roll.anisotropy
    printedCloth.set(roll, map)
  }
  cloth.map = printedCloth.get(roll)!
  return cloth
}

// Coordinates in the same millimetre pattern as the underlying shirt.
// All of the equipment is fitted to the longer Army torso in seatedBody.
export function armyEquipment(parts: T.Group, k: FlightKit, station: CrewStation) {
  const { mesh, rod } = workshop(parts)
  const start = parts.children.length
  const early = k.aircraft === 'ch47a'
  const door = station === 'Door gunner' || station === 'Crew chief'
  const prone = station === 'Flight engineer'
  const seated = !door && !prone

  // Follow the same centreline for the strip, its turned edges and every
  // fitting on it. Across the clavicle the broad face tilts out to the arm.
  function strap(points: P[], width: number, material: T.Material, segments: number) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const length = path.getLength()
    const at = (u: number, v: number, rise = 0): P => {
      const p = path.getPointAt(u)
      const t = path.getTangentAt(u)
      const across = new T.Vector3(-p.x * 0.000024 * p.z, -0.0016 * p.z, 1)
      const out = new T.Vector3().crossVectors(t, across).normalize()
      across.crossVectors(out, t)
      return p
        .addScaledVector(across, v)
        .addScaledVector(out, rise - 0.002 * v * v)
        .toArray()
    }
    mesh(
      grid(segments, 6, (u, v) => {
        const edge = v === 0 || v === 1
        const p = at(u, (v - 0.5) * width, edge ? -2.6 : 0)
        return material === k.web ? [...p, (length * u) / 276, v] : [...p, ...twill(k, length * u, width * v)]
      }),
      material,
    )
    return { at, width, length }
  }

  function slider({ at, width, length }: ReturnType<typeof strap>, u: number, span: number) {
    const w = width * 0.5 + 2,
      h = (span * 0.5) / length
    for (const side of sides) {
      rod(at(u - h, side * w, 2), at(u + h, side * w, 2), 3.2, k.steel, 3.2, 8)
      rod(at(u + side * h, -w, 2), at(u + side * h, w, 2), 3, k.steel, 3, 8)
    }
    rod(at(u, -w, 3), at(u, w, 3), 4, k.dark, 4, 8)
    rod(at(u, 5 - w, 3), at(u, w - 5, 3), 5, k.web, 5, 8)
    if (width > 30) {
      // The short folded end disappears under a canvas keeper.
      mesh(
        grid(8, 6, (a, b) => [
          ...at(u + h + (1 + 58 * a) / length, (b - 0.5) * (width - 4), 2 + sin(PI * a)),
          0.32 * a,
          b,
        ]),
        k.web,
      )
      mesh(
        grid(4, 10, (a, b) => [
          ...at(u + h + (31 + a * 12) / length, (b - 0.5) * (width + 4), b === 0 || b === 1 ? -5 : 5),
          ...twill(k, 12 * a, width * b),
        ]),
        k.lining,
      )
    }
  }

  // Front and rear depth and half-width. The full skirt narrows sharply
  // below the armpits so that the arms can reach forward around the plate.
  const shape = [
    [48, 137, 134, 154],
    [85, 148, 143, 162],
    [138, 158, 155, 160],
    [171, 160, 155, 146],
    [200, 160, 154, 115],
    [245, 153, 148, 108],
    [275, 136, 141, 116],
    [300, 112, 125, 123],
  ]
  const front = (y: number, z: number, d = 0): P => [-section(shape, y)[0] + 0.00194 * z * z - d, y, z]

  // The armoured seat protects the pilots' backs. The two window stations
  // have no such seat and carry the second plate inside the rear envelope.
  // https://achh.army.mil/history/book-vietnam-medicalsupport-chapter7/
  function carrier(back: boolean) {
    const face = (u: number, v: number, d: number): P => {
      const top = (back ? 294 : 264) + (back ? 6 : 21) * (2 * v - 1) ** 2
      const y = 48 + u * (top - 48)
      const [, depth, half] = section(shape, y)
      const z = (2 * v - 1) * half
      const roll = 0.85 * sin(33 * u + 16 * v) + 0.7 * sin(57 * v - 9 * u)
      if (!back) return front(y, z, d + roll)
      return [depth - (door ? 0 : 4) - 0.00172 * z * z + roll + d, y, z]
    }
    mesh(
      grid(
        24,
        20,
        (u, v) => {
          const [x, y, z] = face(u, v, 0)
          return [x, y, z, ...twill(k, z, y)]
        },
        !back,
      ),
      k.vest,
    )
    for (const end of [0, 1]) {
      // Narrow folded binding, then the return to the shirt underneath.
      for (const side of [false, true]) {
        mesh(
          grid(
            side ? 24 : 20,
            4,
            (u, v) => {
              const inset = Math.max(0, 1 - v * 2) * 0.032
              const t = end ? 1 - inset : inset
              const lift = [0.7, 2.1, 1.8, -3, back && !door ? -15 : -34][4 * v]
              const p = side ? face(u, t, lift) : face(t, u, lift)
              return [...p, ...twill(k, 257 * u, v * 24)]
            },
            (side !== !!end) === back,
          ),
          k.lining,
        )
      }
    }
  }

  function mapPocket() {
    const pocket = (u: number, v: number, d = 0) => {
      const fullness = sin(PI * u) * sin(PI * v)
      const crease = 1.9 * fullness * sin(19 * v + 8 * u)
      return front(147 + 94 * u, (v - 0.5) * 110, 2.3 + 7 * fullness + crease + d)
    }
    mesh(
      grid(16, 16, (u, v) => [...pocket(u, v), v, 1 - u], true),
      pocketCloth(k),
    )
    for (const edge of [0, 1]) {
      mesh(
        grid(
          16,
          3,
          (u, v) => [
            ...pocket(u, edge ? 1 - 0.026 * v : 0.026 * v, v === 0 ? -3 : 1.4),
            ...twill(k, 94 * u, 4 * v),
          ],
          !edge,
        ),
        k.lining,
      )
    }
    mesh(
      grid(16, 3, (v, u) => [...pocket(0.035 * u, v, u === 0 ? -3 : 1.4), ...twill(k, 110 * v, 4 * u)]),
      k.lining,
    )
    // The top flap folds down over the printed cotton pocket. Clipped
    // corners, a raised hem and a pressed crease along the centre tab.
    mesh(
      grid(
        6,
        16,
        (u, v) => {
          const cut = Math.max(0, abs(v - 0.5) - 0.33)
          const t = 0.78 + 0.22 * u + 0.5 * cut * (1 - u)
          const d = 5 - 3 * u + (u === 0 ? 1.8 : 0) + (abs(v - 0.5) < 0.17 ? 1.4 : 0)
          return [...pocket(t, v, d), ...twill(k, v * 110, u * 23)]
        },
        true,
      ),
      k.vest,
    )
    mesh(
      grid(16, 1, (v, u) => {
        const t = 0.81 + 0.018 * u + 0.44 * Math.max(0, abs(v - 0.5) - 0.33)
        return [...pocket(t, v, abs(v - 0.5) < 0.17 ? 7.5 : 6), v, u]
      }),
      k.stitch,
    )
  }

  if (!prone) {
    carrier(false)
    carrier(true)
    mapPocket()
    for (const s of sides) {
      const bridge = strap(
        [
          [121, 274, 84 * s],
          [104, 308, 97 * s],
          [37, 332, 105 * s],
          [-26, 333, 105 * s],
          [-90, 312, 103 * s],
          [-118, 281, 89 * s],
          [-137, 248, 78 * s],
        ],
        76,
        k.vest,
        24,
      )
      // Padded carrier shoulder beneath the narrower running web.
      for (const edge of [-38, 38]) {
        mesh(
          grid(
            24,
            3,
            (u, v) => [
              ...bridge.at(u, edge * (1 - 0.1 * v), -2 - 19 * v),
              ...twill(k, u * bridge.length, v * 22),
            ],
            edge < 0,
          ),
          k.vest,
        )
      }
      if (!early || s < 0) {
        const release = strap(
          [0.24, 0.4, 0.54, 0.69, 0.84, 0.98].map((u) => bridge.at(u, -8 * s, 4)),
          23,
          k.lining,
          18,
        )
        slider(release, 0.16, 18)
        if (!early)
          for (const u of [0.68, 0.81]) {
            rod(release.at(u, 0, -1), release.at(u, 0, 2.4), 6.6, k.dark, 6, 12)
            rod(release.at(u, 0, 2.4), release.at(u, 0, 3.8), 4.7, k.steel, 3.2, 10)
          }
      }
    }
    // Overlapping front waistband and the twin elastic side runs.
    mesh(
      grid(24, 8, (u, v) => {
        const z = (u - 0.5) * 293
        const y = 78 + 60 * v + 7 * u
        return [...front(y, z, 5 + 1.5 * sin(PI * v)), ...twill(k, 293 * u, 61 * v)]
      }),
      k.lining,
    )
    for (const s of sides)
      for (const y of [91, 132]) {
        mesh(
          grid(
            18,
            3,
            (u, v) => {
              const t = (u - 0.5) * PI
              return [
                118 * sin(t),
                y + (v - 0.5) * 17,
                s * (130 + 49 * Math.cos(t)),
                ...twill(k, 275 * u, 17 * v),
              ]
            },
            s < 0,
          ),
          k.lining,
        )
      }
  }

  for (const s of sides) {
    if (seated) {
      // Pickup at the reel behind the shoulder, then converge on the lap
      // fastener. The reel and bucket slots themselves belong to the seat.
      const belt = strap(
        [
          [146, 342, 100 * s],
          [75, 339, 110 * s],
          [-18, 333, 140 * s],
          [-78, 317, 135 * s],
          [-115, 280, 122 * s],
          [-142, 241, 99 * s],
          [-160, 194, 81 * s],
          [-167, 150, 62 * s],
          [-164, 113, 42 * s],
          [-156, 72, 20 * s],
        ],
        48,
        k.web,
        44,
      )
      slider(belt, 0.52 + s * (station === 'Pilot' ? 0.014 : -0.022), 32)
    } else {
      // The window crew need to twist clear of the door. Their safety
      // harness crosses behind them and meets a waist belt, not a seat.
      const straps: P[] = prone
        ? [
            [123, 103, -93 * s],
            [148, 178, 0],
            [129, 278, 90 * s],
            [42, 328, 123 * s],
            [-39, 325, 129 * s],
            [-98, 283, 117 * s],
            [-134, 211, 95 * s],
            [-135, 157, 90 * s],
            [-119, 92, 93 * s],
          ]
        : [
            [142, 105, -96 * s],
            [166, 198, 0],
            [145, 276, 88 * s],
            [76, 331, 131 * s],
            [-13, 335, 139 * s],
            [-86, 314, 133 * s],
            [-122, 271, 111 * s],
            [-150, 212, 98 * s],
            [-153, 165, 102 * s],
            [-138, 91, 111 * s],
          ]
      straps[1][0] += 3 * s
      const belt = strap(straps, 42, k.web, 44)
      slider(belt, 0.78 + s * (station === 'Crew chief' ? 0.024 : -0.016), 30)
    }
  }

  const y = seated ? 69 : 106
  const depth = prone ? 146 : seated ? 159 : 169
  for (const s of sides) {
    mesh(
      grid(
        28,
        5,
        (u, v) => {
          const t = u * (seated ? 0.95 : PI)
          const z = s * (seated ? 191 : 188) * sin(t)
          const x = -depth * Math.cos(t) * (1 + (door ? 0.35 : prone ? 0.16 : 0.21) * sin(t) ** 2)
          return [x, y + 44 * (v - 0.5) - (seated ? 24 * u * u : 0), z, (t * 175) / 276, v]
        },
        s < 0,
      ),
      k.web,
    )
  }
  // Lift lever, hinge and the two belt eyes.
  for (const s of sides) {
    rod([-depth - 4, y - 22, s * 31], [-depth - 4, y + 22, s * 31], 4, k.steel, 4, 8)
    rod([-depth - 4, y + s * 22, -31], [-depth - 4, y + s * 22, 31], 3.7, k.steel, 3.7, 8)
  }
  mesh(new T.BoxGeometry(10, 40, 47), k.dark, [-depth - 5, y, 0])
  mesh(new T.BoxGeometry(5, 27, 40), k.steel, [-depth - 12, y + 2, 0]).rotation.z = 0.14
  rod([-depth - 13, y - 12, -23], [-depth - 13, y - 12, 23], 4, k.dark, 4, 10)
  if (door) {
    // Side and height of the existing tether in uh1hCabin / ch47aCrew.
    const s = early || station === 'Crew chief' ? -1 : 1
    const h = early ? 118 : 136
    const loop: P[] = [
      [134, h - 17, 91 * s],
      [159, h - 16, 100 * s],
      [168, h, 101 * s],
      [159, h + 16, 100 * s],
      [134, h + 17, 91 * s],
    ]
    for (let i = 1; i < loop.length; i++) rod(loop[i - 1], loop[i], 4, k.steel, 4, 8)
  }
  for (const piece of parts.children.slice(start)) piece.userData.harness = true
}
