import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { exhaustSteel, stackUV } from './paint'
import { pistonPort } from './pistonPower'
import { rlm65, rlm70 } from './bf110Paint'
import {
  bf110Prop,
  front,
  rear,
  shaft,
  hull,
  skin,
  sheetLength,
  sheetDepth,
  doorFront,
  doorBack,
  doorV,
} from './bf110EngineShape'
import { blades, spinner, enginePaint, oilCover, oilBath } from './bf110EnginePaint'

export { bf110Prop } from './bf110EngineShape'

const { PI, sin, cos, abs, sign } = Math
const TAU = 2 * PI
const sides = [1, -1]
const round = (t: number, k: number) => sign(t) * abs(t) ** k

function finishes() {
  const f = {
    bath: oilBath(),
    cool: paint(rlm65, 0.458, 0.195),
    upper: paint(rlm70, 0.492, 0.189),
    dark: paint('#171916', 0.71, 0.23),
    steel: exhaustSteel(),
    iron: paint('#565550', 0.39, 0.58),
    bright: paint('#88897e', 0.364, 0.51),
    core: paint('#302d26', 0.63, 0.386),
  }
  f.cool.name = 'Oil cooler bath'
  f.upper.name = 'Supercharger scoop'
  f.dark.name = 'Recesses and screens'
  f.steel.name = 'DB 601 A exhaust stubs'
  f.iron.name = 'Oil cooler fins'
  f.bright.name = 'Dural fittings'
  f.core.name = 'Cooling cores'
  return f
}
type Finish = ReturnType<typeof finishes>

// Each oil cooler sits inside a separate chin bath. The port engine's
// supercharger intake lives in the wing leading edge. Its counterpart on
// the starboard engine sits on the inboard shoulder of the nacelle.
function duct(group: T.Group, f: Finish, charger: boolean) {
  const { mesh, rod } = workshop(group)
  // x, center height, center offset, half-height, half-width, corner exponent.
  const rows = charger
    ? [
        [2.588, 0.236, 0.424, 0.091, 0.076, 0.65],
        [2.598, 0.236, 0.424, 0.097, 0.081, 0.65],
        [2.675, 0.229, 0.411, 0.116, 0.098, 0.68],
        [2.796, 0.219, 0.386, 0.133, 0.107, 0.743],
        [2.928, 0.204, 0.338, 0.144, 0.092, 0.782],
        [3.062, 0.201, 0.256, 0.138, 0.076, 0.95],
      ]
    : [
        [1.907, -0.52, 0, 0.076, 0.206, 0.677],
        [1.916, -0.519, 0, 0.081, 0.21, 0.668],
        [1.98, -0.49, 0, 0.116, 0.223, 0.672],
        [2.134, -0.494, 0, 0.141, 0.233, 0.657],
        [2.384, -0.514, 0, 0.156, 0.226, 0.649],
        [2.473, -0.529, 0, 0.147, 0.218, 0.656],
        [2.606, -0.554, 0, 0.114, 0.2, 0.59],
        [2.677, -0.606, 0, 0.098, 0.194, 0.63],
      ]
  const a = rows[0][0],
    b = rows.at(-1)![0]
  const shape = (x: number, t: number, inset: number): P => {
    const [y, z, h, w, k] = section(rows, x)
    return [x, y + (h - inset) * round(cos(TAU * t), k), z + (w - inset) * round(sin(TAU * t), k)]
  }
  const wall = (x: number, y: number, d: number, e: number, m: T.Material, reverse: boolean) => {
    mesh(
      grid(
        abs(x - y) > 0.105 ? 29 : 3,
        44,
        (u, v) => [...shape(x + (y - x) * u, v, d + (e - d) * u), u, v],
        reverse,
      ),
      m,
    )
  }
  const surface = charger ? f.upper : f.cool
  wall(a, b, 0, 0, charger ? surface : f.bath, true)
  for (const dir of charger ? [1] : [1, -1]) {
    const start = dir === 1 ? a : b
    const stop = start + dir * (charger ? 0.048 : 0.065)
    wall(start, start + dir * 0.004, 0, 0.011, surface, dir < 0)
    wall(start + dir * 0.004, stop, 0.011, 0.013, f.dark, dir < 0)
    mesh(
      grid(
        2,
        44,
        (u, v) => {
          const [x, y, z] = shape(stop, v, 0.01)
          const [cy, cz] = section(rows, stop)
          return [x, cy + (y - cy) * u, cz + (z - cz) * u, u, v]
        },
        dir > 0,
      ),
      f.core,
    )
    const [y, z, h, w] = section(rows, stop)
    const count = charger ? 3 : 12
    for (let i = -count; i <= count; i++) {
      const dz = ((w - 0.017) * i) / count
      const dy = (h - 0.016) * Math.sqrt(1 - (dz / w) ** 2)
      rod(
        [stop - dir * 0.006, y - dy, z + dz],
        [stop - dir * 0.006, y + dy, z + dz],
        0.0026,
        f.iron,
        0.0026,
        6,
      )
    }
  }
  if (!charger) {
    for (const z of [-0.179, 0.179]) {
      rod([2.474, -0.6, z], [2.645, -0.641, z], 0.008, f.iron)
      rod([2.451, -0.588, z], [2.496, -0.619, z], 0.012, f.cool, 0.01)
    }
  }
}

// Oblique fishtail outlets. A dark inner return on each lip gives the
// openings real depth, especially in the view looking forward from aft.
function stacks(engine: T.Group, group: T.Group, f: Finish, side: number, outer: boolean) {
  const { mesh } = workshop(group)
  const dir = outer ? 1 : -1
  const gap = 0.176
  const x0 = 1.727
  mesh(
    grid(
      48,
      4,
      (u, v) => {
        const x = x0 - 0.054 + 1.051 * u,
          edge = Math.min(1, Math.min(u, 1 - u) * 16),
          y = -0.122 + (v - 0.5) * 0.141 * Math.sqrt(edge * (2 - edge)) - 0.013 * u
        return [x, y, side * (skin(x, y) + 0.003), u, v]
      },
      side < 0,
    ),
    f.dark,
  )
  for (let i = 0; i < 6; i++) {
    const x = x0 + gap * i
    const rise = outer ? (i === 5 ? 0.196 : 0.112) : 0.125
    const axis = -0.124 - i * 0.002
    const z = skin(x, axis)
    // Location along each canted pipe, outward displacement, width and depth.
    const rows = [
      [0, -0.043, 0.056, 0.041],
      [0.175, 0.018, 0.05, 0.044],
      [0.42, 0.054, 0.049, 0.042],
      [0.81, 0.079, 0.045, 0.031],
      [1, 0.089, 0.048, 0.025],
    ]
    const offset = i === 5 ? 0.232 : 0.192
    const angle = Math.atan2(dir * rise, offset)
    const profile = (u: number, v: number, t = 0, scale = 1): P => {
      const [d, r, b] = section(rows, u)
      const w = (r - t) * scale * round(cos(TAU * v), 0.812)
      return [
        x + offset * u - sin(angle) * w,
        axis + dir * rise * (0.48 * u + 0.52 * u * u) + cos(angle) * w,
        side * (z + d + (b - t) * scale * round(sin(TAU * v), 0.795)),
      ]
    }
    // Let the hot oxide vary along the elbow and around the edge. A thin
    // brighter line breaks the transition into the carbon-black throat.
    const pipe = grid(13, 20, (u, v) => [...profile(u, v), 0.9 * u, v], side > 0)
    const lip = grid(
      2,
      20,
      (u, v) => [...profile(1, v, 0.005 * u), u === 0.5 ? 0.58 : 0.9 + 0.1 * u, v],
      side > 0,
    )
    for (const piece of [pipe, lip]) {
      stackUV(piece, i, side)
      mesh(piece, f.steel)
    }
    mesh(
      grid(3, 20, (u, v) => [...profile(1 - u * 0.217, v, 0.005), u, v], side > 0),
      f.dark,
    )
    mesh(
      grid(1, 20, (u, v) => [...profile(0.783, v, 0.005, 1 - u), u, v], side > 0),
      f.dark,
    )
    // Follow the last bend rather than the oblique cut of the lip. The
    // 86 × 40 mm opening has the area of a roughly 60 mm round nozzle.
    const mouth = profile(1, 0, 0, 0)
    const tangent = new T.Vector3(...mouth).sub(new T.Vector3(...profile(0.98, 0, 0, 0)))
    pistonPort(engine, mouth, 0.0302, tangent.toArray(), { aspect: 0.043 / 0.02 })
  }
}

function doors(group: T.Group, m: T.Material, side: number, f: Finish) {
  const { mesh, rod } = workshop(group)
  const panel = (x: number, v: number, offset: number): P => {
    const [[, y, z]] = hull(x, v, side)
    return [x, y + offset * cos(v * PI), z + side * offset * sin(v * PI)]
  }
  mesh(
    grid(
      64,
      18,
      (u, v) => {
        const x = doorFront + 0.004 + (doorBack - doorFront - 0.008) * u
        const a = doorV(x) + 0.002
        const t = a + v * (0.998 - a)
        const [, q] = hull(x, t, side)
        return [...panel(x, t, 0.006), x / sheetLength, q / sheetDepth]
      },
      side > 0,
    ),
    m,
  )
  for (const x of [3.156, 3.535, 3.969, 4.355]) {
    const v = doorV(x)
    rod(panel(x - 0.039, v, 0.005), panel(x + 0.039, v, 0.005), 0.011, f.cool)
    rod(panel(x - 0.012, v, 0.006), panel(x + 0.012, v, 0.006), 0.0115, f.iron)
  }
}

// Early VDM 9-11081 series with an open, truncated spinner. In contrast to
// the later DB 605 installation, the hub sleeves are conspicuous at the base.
const spinnerRows = [
  [1.01, 0.122],
  [1.017, 0.141],
  [1.052, 0.17],
  [1.169, 0.242],
  [1.263, 0.292],
  [1.323, 0.323],
  [1.356, 0.341],
]
// Span, half chord, half thickness and tangential offset.
const propRows = [
  [0.23, 0.061, 0.061, 0],
  [0.332, 0.061, 0.059, 0],
  [0.398, 0.069, 0.049, 0.007],
  [0.581, 0.095, 0.031, 0.014],
  [0.783, 0.113, 0.026, 0.02],
  [0.995, 0.119, 0.019, 0.017],
  [1.194, 0.114, 0.013, 0.011],
  [1.36, 0.096, 0.011, 0.001],
  [1.464, 0.066, 0.008, -0.01],
  [1.522, 0.04, 0.006, -0.016],
  [1.543, 0.019, 0.004, -0.02],
  [bf110Prop.radius, 0.002, 0.001, -0.022],
]

function propeller(root: T.Group, z: number, f: Finish, cone: T.Material, blade: T.Material) {
  const drive = new T.Group()
  root.add(drive)
  drive.name = z > 0 ? 'Port VDM 9-11081' : 'Starboard VDM 9-11081'
  drive.rotation.x = z > 0 ? 0.217 : 0.884
  drive.position.z = z
  const { mesh, rod } = workshop(drive)
  mesh(
    grid(
      32,
      spinnerSides,
      (u, v) => {
        const x = 1.01 + u * 0.346
        const [r] = section(spinnerRows, x)
        return [x, r * cos(TAU * v), r * sin(TAU * v), u, v]
      },
      true,
    ),
    cone,
  ).name = 'Spinner'
  rod([1.354, 0, 0], [1.369, 0, 0], 0.337, f.dark, 0.341, spinnerSides)
  // Rolled lip, inner tube and recessed pitch change mechanism.
  mesh(
    grid(1, spinnerSides, (u, v) => {
      const r = 0.122 - u * 0.031
      return [1.01 - u * 0.002, r * cos(TAU * v), r * sin(TAU * v), u, v]
    }),
    f.bright,
  )
  mesh(
    grid(2, spinnerSides, (u, v) => [1.008 + u * 0.153, 0.091 * cos(TAU * v), 0.091 * sin(TAU * v), u, v]),
    f.dark,
  )
  rod([1.158, 0, 0], [1.239, 0, 0], 0.096, f.dark, 0.182, 48)
  rod([1.134, 0, 0], [1.164, 0, 0], 0.036, f.iron, 0.061, 20)
  const prop = new T.Group()
  prop.name = 'Propeller'
  prop.userData.counterRotating = true
  drive.add(prop)
  const w = workshop(prop)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3 + 0.485
    // Both shafts turn clockwise as seen from the cockpit (toward -Z at twelve).
    const at = (x: number, r: number, d = 0): P => [x, r * cos(a) - d * sin(a), -r * sin(a) - d * cos(a)]
    const x = bf110Prop.x
    w.rod(at(x, 0.19), at(x, 0.286), 0.103, f.dark, 0.093, 28)
    w.rod(at(x, 0.259), at(x, 0.322), 0.083, f.iron, 0.074, 28)
    w.rod(at(x, 0.309), at(x, 0.337), 0.075, f.bright, 0.073, 28)
    w.rod(at(x, 0.337), at(x, 0.359), 0.07, f.iron, 0.064, 28)
    w.mesh(
      grid(52, 26, (u, v) => {
        const r = 0.23 + u * (bf110Prop.radius - 0.23)
        const [chord, h, offset] = section(propRows, r)
        const pitch = Math.atan(0.674 / r)
        const q = cos(TAU * v)
        const n = h * sin(TAU * v) * (1 + 0.263 * q)
        return [
          ...at(
            x - chord * q * sin(pitch) + n * cos(pitch),
            r,
            offset + chord * q * cos(pitch) + n * sin(pitch),
          ),
          u,
          v,
        ]
      }),
      blade,
    ).name = 'Propeller blade'
  }
}

export function engines(root: T.Group) {
  const f = finishes(),
    cone = spinner(),
    cover = oilCover(),
    blade = blades()
  const out = enginePaint(true),
    inside = enginePaint(false)
  const n = 137,
    m = 42
  const profiles = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => hull(front + ((rear - front) * i) / n, j / m, 1)),
  )
  for (const dir of sides) {
    const engine = new T.Group()
    engine.name = dir > 0 ? 'Port DB 601 A' : 'Starboard DB 601 A'
    engine.position.z = dir * shaft
    root.add(engine)
    const parts = new T.Group()
    const w = workshop(parts)
    for (const side of sides) {
      const outer = side === dir
      const mat = outer ? out : inside
      w.mesh(
        grid(
          n,
          m,
          (u, v) => {
            const [[x, y, z], q] = profiles[Math.round(n * u)][Math.round(m * v)]
            return [x, y, z * side, x / sheetLength, q / sheetDepth]
          },
          side > 0,
        ),
        mat,
      )
      stacks(engine, parts, f, side, outer)
      doors(parts, mat, side, f)
    }
    w.mesh(
      grid(
        22,
        28,
        (u, v) => {
          const x = 3.427 + u * 0.397,
            t = 2 * v - 1
          const [[, y, z]] = hull(x, 0.153 * abs(t), sign(t))
          return [x, y + 0.003, z, u, v]
        },
        true,
      ),
      cover,
    )
    duct(parts, f, false)
    if (dir < 0) duct(parts, f, true)
    assemble(engine, parts, 1)
    propeller(root, engine.position.z, f, cone, blade)
  }
}
