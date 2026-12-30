import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { wing, wingPoint } from './hurricaneShape'

const { PI, cos, sin } = Math
const { lerp } = T.MathUtils
const cx = 2.776,
  cz = 0.376,
  radius = 0.359
export const bayEnd = 0.78
const chord = (i: number) => 0.5 - 0.5 * cos((i * PI) / 78)

// Starboard underside of P2902. Span station, forward and aft edges of
// the cover, in the same developed coordinates as the wing paint.
const door = [
  [0.213, 0.761, 0.762],
  [0.38, 0.765, 1.134],
  [0.566, 0.757, 1.457],
  [0.655, 0.746, 1.365],
  [0.706, 0.738, 1.239],
  [0.773, 0.735, 1.118],
  [1.326, 0.72, 0.917],
]

export function hurricaneWheel(root: T.Group, side: number, lower: T.Material) {
  const name = side > 0 ? 'Port' : 'Starboard'
  const { mesh } = workshop(root)
  const parts = new T.Group()
  const kit = workshop(parts)
  const rubber = paint('#252526', 0.79, 0.02),
    casting = paint('#84837b', 0.52, 0.64)
  const recess = paint('#282926', 0.75, 0.16),
    frame = paint('#565c4d', 0.63, 0.35)
  const skin = (x: number, z: number, rise = 0): [...P, number, number] => {
    const [le, te] = section(wing, z)
    const [, y] = wingPoint((x - le) / (te - le), z, -1)
    return [x, y + rise, side * z, (x - 1.65) / 3.3, z / 6.1]
  }
  const station = (i: number, z: number) => wingPoint(chord(i), z, -1)[0]
  // Match the angular chord stations of the adjoining wing panel.
  for (const [a, b] of [
    [0, 18],
    [36, 78],
  ]) {
    mesh(
      grid(
        b - a,
        18,
        (u, v) => {
          const z = bayEnd * v
          return skin(station(lerp(a, b, u), z), z)
        },
        side < 0,
      ),
      lower,
    ).name = 'Wing'
  }
  // Fill the rectangular patch up to the circular opening. Reuse its
  // inner perimeter exactly on the curved return into the wheel bay.
  function rim(u: number) {
    const q = 4 * u
    const z = bayEnd * T.MathUtils.clamp(1.5 - Math.abs(q - 2.5), 0, 1)
    const x = station(18 + 18 * T.MathUtils.clamp(1.5 - Math.abs(q - 1.5), 0, 1), z)
    const t = radius / Math.hypot(x - cx, z - cz)
    return { x, z, rx: lerp(cx, x, t), rz: lerp(cz, z, t) }
  }
  mesh(
    grid(
      72,
      10,
      (u, v) => {
        const { x, z, rx, rz } = rim(u)
        return skin(lerp(rx, x, v), lerp(rz, z, v))
      },
      side > 0,
    ),
    lower,
  ).name = name + ' wheel bay surround'
  mesh(
    grid(
      72,
      4,
      (u, v) => {
        const { rx, rz } = rim(u)
        const [x, y, z] = skin(rx, rz)
        return [x, lerp(y, -0.601, v), z, u, v]
      },
      side < 0,
    ),
    frame,
  ).name = name + ' wheel well'
  kit.tube(
    Array.from({ length: 73 }, (_, i): P => {
      const { rx, rz } = rim(i / 72)
      const [x, y, z] = skin(rx, rz, 0.002)
      return [x, y, z]
    }),
    0.005,
    casting,
  )
  const axle = (a: number, b: number, r: number, m: T.Material, n = 48) =>
    kit.rod([cx, a, side * cz], [cx, b, side * cz], r, m, r, n)
  axle(-0.608, -0.598, radius + 0.002, recess, 72)
  axle(-0.605, -0.794, 0.056, casting)
  // AH2061, 7.50-10 section. A short inboard part of the tyre and
  // wheel disc remains exposed after the fairing has closed.
  const centre: P = [cx, -0.714, side * cz]
  const tyre = mesh(new T.TorusGeometry(0.232, 0.095, 18, 64), rubber, centre)
  tyre.rotation.x = PI / 2
  tyre.name = name + ' retracted tyre'
  for (const r of [0.179, 0.21, 0.246]) {
    const y = centre[1] - Math.sqrt(0.095 ** 2 - (r - 0.232) ** 2)
    kit.mesh(new T.TorusGeometry(r, 0.002, 6, 56), recess, [cx, y, side * cz]).rotation.x = PI / 2
  }
  axle(-0.795, -0.68, 0.151, casting)
  axle(-0.8, -0.793, 0.131, recess)
  axle(-0.804, -0.794, 0.12, casting)
  axle(-0.813, -0.799, 0.058, frame)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6,
      x = cx + 0.097 * cos(a),
      z = side * cz + 0.097 * sin(a)
    kit.rod([x, -0.801, z], [x, -0.808, z], 0.007, recess, 0.007, 6)
  }
  // The cover and its folded lip share the surrounding camouflage.
  const cover = (u: number, v: number) => {
    const z = lerp(door[0][0], door.at(-1)![0], v)
    const [a, b] = section(door, z)
    return skin(1.65 + lerp(a, b, u), z, -0.006)
  }
  mesh(grid(16, 54, cover, side < 0), lower).name = name + ' undercarriage door'
  for (const u of [0, 1]) {
    kit.tube(
      Array.from({ length: 55 }, (_, i): P => {
        const [x, y, z] = cover(u, i / 54)
        return [x, y + 0.003, z]
      }),
      0.0045,
      recess,
    )
  }
  kit.rod([cx, -0.804, side * cz], [cx - 0.032, -0.832, side * 0.461], 0.021, frame)
  kit.rod([cx - 0.032, -0.832, side * 0.461], [cx - 0.038, -0.83, side * 0.882], 0.017, frame)
  assemble(root, parts, 1)
}
