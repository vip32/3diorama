import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { sheet } from './paint'
import { od, gray } from './p38Paint'
import { boomStation, end, hull, sideV, sheetHeight, vertical, nacelle, rudderTab } from './p38BoomShape'
import { boomPaint, finPaint } from './p38BoomPaint'
import { oilDoors } from './p38OilDoors'
import { bearingScoops, blastTube, shroudScoop } from './p38Scoops'
import { pistonMotion, pistonPort } from './pistonPower'

const { sin, cos, abs, sign, PI } = Math
const TAU = 2 * PI
const sides = [-1, 1]
const signed = (v: number, k = 0.68) => sign(v) * abs(v) ** k
const forward = 2.07
const split = 0.54
const crownAngle = 2.21

function radiatorCore() {
  const p = sheet(0.36, 0.36, 473, 267505)
  p.rect('#191a19', 0, 0, 0.36, 0.36)
  for (let i = 0; i < 36; i++) {
    p.line('#545048', 0.01 * i, 0, 0.01 * i, 0.36, 0.0026)
    p.line('#736e63', 0, i * 0.01, 0.36, i * 0.01, 0.0018)
  }
  const core = p.finish(0.15)
  core.clearcoat = 0
  return core
}

function finishes() {
  return {
    drab: paint(od, 0.58, 0.21),
    lower: paint(gray, 0.67, 0.2),
    shade: paint('#171817', 0.83, 0.14),
    pipe: paint('#624c3e', 0.66, 0.53),
    casting: paint('#403934', 0.67, 0.67),
    heat: paint('#564e46', 0.52, 0.62),
    edge: paint('#888881', 0.42, 0.73),
    core: radiatorCore(),
  }
}
type Finish = ReturnType<typeof finishes>

// One half of the lip, from behind the spinner to the base of the
// centre intercooler. The side intakes supply the two oil radiators.
const lip = [
  [0, 1.773, 0.348 * cos(crownAngle), 0.348 * sin(crownAngle)],
  [0.075, 1.819, -0.222, 0.323],
  [0.153, 1.87, -0.279, 0.352],
  [0.28, 1.908, -0.395, 0.347],
  [0.45, 1.945, -0.53, 0.302],
  [0.605, 1.964, -0.62, 0.231],
  [0.766, 1.974, -0.672, 0.151],
  [0.9, 1.981, -0.699, 0.068],
  [1, 1.982, -0.702, 0],
]
function throat(t: number): P {
  if (t < 0) {
    const a = PI + (PI - crownAngle) * t
    return [1.773, 0.348 * cos(a), 0.348 * sin(a)]
  }
  return section(lip, t) as P
}

// Span the front of the engine from the spinner's backplate to the
// intake lip, then roll the cheek into the main nacelle. Preserve the
// mouth art on this strip by projecting the paint along the same girth.
function cowl(group: T.Group, s: number, surface: T.Material, f: Finish) {
  const { mesh } = workshop(group)
  mesh(
    grid(
      16,
      100,
      (u, v) => {
        const a = (v * crownAngle) / split
        const [ex, ey, ez] =
          v < split ? [1.773, 0.348 * cos(a), 0.348 * sin(a)] : throat((v - split) / (1 - split))
        const [[, by, bz], bv] = hull(forward, v, 1)
        const w = sin((u * PI) / 2)
        const x = ex + (forward - ex) * u
        const y = ey + (by - ey) * w
        const z = ez + (bz - ez) * w
        return [x, y, s * z, x / end, (bv * w + sideV(forward, ey) * (1 - w)) / sheetHeight]
      },
      s > 0,
    ),
    surface,
  ).name = 'Intercooler chin'
  // Hollow intake tunnel. The cooling surfaces lie aft of the front
  // openings, with a pair of solid dividers ending in rolled lips.
  const inside = (u: number, t: number): P => {
    const [x, y, z] = throat(t)
    return [x + (2.274 - x) * u, y + (-0.46 - y) * u * 0.046, s * z * (1 - u * 0.033)]
  }
  mesh(
    grid(12, 56, (u, v) => [...inside(u, 2 * v - 1), u, v], s < 0),
    f.casting,
  )
  mesh(
    grid(
      2,
      56,
      (u, v) => {
        const [, y, z] = inside(1, 2 * v - 1)
        const h = -0.46 + u * (y + 0.46)
        return [2.274, h, z * u, (abs(z) * u) / 0.36, (-0.2 - h) / 0.51]
      },
      s < 0,
    ),
    f.core,
  )
  const { block, rod } = workshop(group)
  block([2.12, -0.494, s * 0.125], [0.33, 0.396, 0.023], f.lower, 0.01)
  rod([1.957, -0.685, s * 0.125], [1.954, -0.314, s * 0.125], 0.014, f.lower)
  rod([1.962, -0.319, s * 0.125], [1.774, -0.321, s * 0.125], 0.015, f.lower, 0.018)
}

// Scoop standing proud of the outside of the boom below the wing.
// The cylindrical inlet and its curved lip lead into a tapered fairing.
function intake(group: T.Group, s: number, f: Finish) {
  const { mesh, rod } = workshop(group)
  const rows = [
    [4.177, 0.075, -0.104, 0.562],
    [4.198, 0.107, -0.104, 0.567],
    [4.286, 0.121, -0.102, 0.575],
    [4.451, 0.127, -0.101, 0.566],
    [4.568, 0.124, -0.1, 0.524],
    [4.724, 0.103, -0.094, 0.467],
    [4.857, 0.062, -0.09, 0.412],
    [4.96, 0.008, -0.08, 0.373],
  ]
  mesh(
    grid(
      23,
      24,
      (u, v) => {
        const x = 4.177 + u * 0.783
        const [r, y, z] = section(rows, x)
        return [x, y + r * cos(v * TAU), s * (z + r * sin(v * TAU)), u, v]
      },
      s > 0,
    ),
    f.drab,
  ).name = 'Turbo air intake'
  rod([4.178, -0.104, s * 0.562], [4.269, -0.104, s * 0.568], 0.074, f.shade, 0.096, 24)
  for (const x of [4.265, 4.427]) {
    const [r, y, z] = section(rows, x)
    mesh(new T.TorusGeometry(r, 0.004, 6, 26), f.casting, [x, y, s * z]).rotation.y = PI / 2
  }
  rod([4.224, -0.104, 0.437 * s], [4.224, -0.104, 0.49 * s], 0.021, f.casting)
}

// Side coolant fairing with a rounded rectangular inlet. Its rear
// shutter pivots inboard at the trailing edge, leaving a dark slot.
function cooler(group: T.Group, s: number, surface: T.Material, f: Finish) {
  const { mesh } = workshop(group)
  const rows = [
    [6.635, 0.384, -0.106, 0.544, 0.28],
    [6.667, 0.419, -0.141, 0.581, 0.279],
    [6.822, 0.453, -0.146, 0.626, 0.268],
    [7.088, 0.458, -0.14, 0.648, 0.245],
    [7.38, 0.464, -0.121, 0.631, 0.226],
    [7.535, 0.453, -0.088, 0.576, 0.206],
    [7.667, 0.438, -0.059, 0.521, 0.195],
    [7.772, 0.415, -0.036, 0.466, 0.197],
    [7.81, 0.412, -0.031, 0.446, 0.194],
  ]
  const duct = (x: number, v: number, scale: number = 1): P => {
    const [hi, lo, w, m] = section(rows, x)
    const y = 0.5 * (lo + hi) + (hi - lo) * 0.5 * signed(cos(v * TAU)) * scale
    const z = m + (v < 0.5 ? w - m : m) * signed(sin(v * TAU), 0.64) * scale
    return [x, y, s * z]
  }
  // Prefer one shared sheet across the body and the aft fairings,
  // including the R and the upper edges of the exhaust deposit.
  mesh(
    grid(
      35,
      40,
      (u, v) => {
        const x = 6.635 + u * 1.175
        const [, y, z] = duct(x, v)
        return [x, y, z, x / end, sideV(x, y) / sheetHeight]
      },
      s > 0,
    ),
    surface,
  ).name = 'Coolant radiator'
  for (const [x, dir] of [
    [6.635, 1],
    [7.81, -1],
  ]) {
    mesh(
      grid(
        5,
        20,
        (u, v) => {
          const [, y, z] = duct(x, 0.5 * v, 1 - u * 0.067)
          return [x + dir * (u * 0.107 - 0.012 * sin(PI * u)), y, z, u, v]
        },
        s * dir < 0,
      ),
      f.casting,
    )
    mesh(
      grid(
        16,
        18,
        (u, v) => {
          const [, y, z] = duct(x, v * 0.5, 0.933)
          return [x + 0.107 * dir, y, z * u, u, v]
        },
        s * dir > 0,
      ),
      dir > 0 ? f.core : f.shade,
    )
  }
  mesh(
    grid(
      10,
      16,
      (u, v) => {
        const [, y, z] = duct(7.81, 0.049 + 0.402 * v)
        return [7.792 + 0.172 * u, y + 0.019 * u * (0.5 - v), z + s * (0.009 - 0.076 * u), u, v]
      },
      s > 0,
    ),
    f.drab,
  ).name = 'Coolant shutter'
  for (const v of [0.085, 0.42]) {
    const [, y, z] = duct(7.81, v)
    workshop(group).rod([7.807, y, z], [7.945, y, z - 0.067 * s], 0.006, f.casting)
  }
}

// The GE exhaust collector lies in a dished heat shield on top of
// each boom. Bearing scoops flank the forward manifold. The turbine
// housing, pipe collars and wastegate remain exposed behind the wing.
function turbo(engine: T.Group, group: T.Group, s: number, f: Finish) {
  const { mesh, rod, tube } = workshop(group)
  const x = 5.059
  const rim = (at: number, y: number, r: number, d: number, mat: T.Material, z = 0) => {
    mesh(new T.TorusGeometry(r, d, 8, 36), mat, [at, y, z]).rotation.x = PI / 2
  }
  mesh(
    grid(52, 12, (u, v) => {
      const a = TAU * u
      const px = x + 0.118 + 0.614 * cos(a) * v
      const z = 0.273 * sin(a) * v
      const [top] = section(nacelle, px)
      return [px, top + 0.012 - 0.553 * z * z, z, u, v]
    }),
    f.heat,
  )
  // The turbine discharges through an annulus around the cooling hood.
  rod([x, 0.392, 0], [x, 0.442, 0], 0.247, f.casting, 0.256, 48)
  rod([x, 0.436, 0], [x, 0.468, 0], 0.235, f.heat, 0.19, 48)
  rim(x, 0.473, 0.193, 0.068, f.pipe)
  rim(x, 0.52, 0.163, 0.012, f.edge)
  rod([x, 0.455, 0], [x, 0.488, 0], 0.148, f.shade, 0.148, 36)
  const inner = 0.087,
    outer = 0.13
  pistonPort(engine, [x, 0.511, 0], outer, [0, 1, 0], { kind: 'turbine', hub: inner / outer })
  // Closely spaced, swept bucket edges below the casting lip. The
  // count and sweep approximate their appearance in oblique views.
  for (let i = 0; i < 56; i++) {
    mesh(
      grid(4, 3, (u, v) => {
        const a = (TAU * i) / 56 + 0.11 * u + 0.05 * v * v
        const r = inner - 0.003 + (outer - inner + 0.007) * u
        return [x + r * sin(a), 0.487 + 0.021 * v + 0.003 * u, r * cos(a), u, v]
      }),
      f.heat,
    )
  }
  rim(x, 0.508, outer + 0.005, 0.006, f.casting)
  rod([x, 0.487, 0], [x, 0.517, 0], inner, f.casting, inner, 40)
  rim(x, 0.515, inner, 0.004, f.edge)
  mesh(
    grid(8, 40, (u, v) => {
      const r = inner * u
      return [x + r * sin(TAU * v), 0.517 + 0.037 * (1 - u ** 3), r * cos(TAU * v), u, v]
    }),
    f.heat,
  )
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU
    rod(
      [x + 0.168 * sin(a), 0.515, 0.168 * cos(a)],
      [x + 0.168 * sin(a), 0.536, 0.168 * cos(a)],
      0.008,
      f.casting,
      0.008,
      6,
    )
  }
  const collector: P[] = [
    [3.684, 0.451, 0],
    [3.836, 0.498, 0],
    [4.408, 0.492, 0],
    [4.779, 0.486, 0],
    [4.919, 0.476, -0.108 * s],
  ]
  tube(collector, 0.064, f.pipe)
  for (const i of [3.833, 4.369, 4.41, 4.636, 4.757]) {
    rod([i, 0.492, 0], [i + 0.024, 0.492, 0], 0.072, f.casting)
  }
  bearingScoops(group, f.drab, f.shade)
  // The hood's cooling line runs forward to the port-side intake
  // of each installation. It is separate from the aft bypass valve.
  rod([x, 0.543, 0], [x, 0.561, 0], 0.033, f.casting, 0.029, 24)
  tube(
    [
      [x, 0.55, 0],
      [5.041, 0.583, 0.013],
      [4.951, 0.586, 0.079],
      [4.861, 0.576, 0.149],
      [4.717, 0.511, 0.154],
      [4.516, 0.487, 0.154],
      [4.463, 0.42, 0.154],
    ],
    0.024,
    f.heat,
  )
  wastegate(engine, group, f)
}

// Each bypass has a transverse butterfly. The disc, crank and pin
// turn together while the control rod slides into its fixed sleeve.
function wastegate(engine: T.Group, group: T.Group, f: Finish) {
  const { mesh, rod } = workshop(group)
  const gate = 5.465,
    bore = 0.084,
    disc = 0.081
  rod([5.25, 0.408, 0], [gate, 0.383, 0], 0.061, f.casting, 0.067, 32)
  const wall = (low: number, high: number, base: number, inside: boolean) =>
    mesh(
      grid(
        3,
        40,
        (u, v) => {
          const r = low + u * (high - low)
          return [gate + r * sin(TAU * v), base + (0.518 - base) * u, r * cos(TAU * v), u, v]
        },
        !inside,
      ),
      inside ? f.casting : f.pipe,
    )
  wall(0.094, 0.104, 0.405, false)
  wall(bore, bore, 0.444, true)
  rod([gate, 0.423, 0], [gate, 0.444, 0], bore, f.shade, bore, 40)
  mesh(new T.TorusGeometry(0.094, 0.01, 8, 40), f.heat, [gate, 0.518, 0]).rotation.x = PI / 2
  const y = 0.49
  const valve = new T.Group()
  engine.add(valve)
  valve.name = 'Wastegate crank assembly'
  valve.position.set(gate, y, 0)
  const moving = workshop(valve)
  moving.rod([0, -0.002, 0], [0, 0.002, 0], disc, f.heat, disc, 40).name = 'Wastegate butterfly'
  rod([gate, y, -0.113], [gate, y, 0.119], 0.007, f.casting)
  for (const z of [-1, 1]) rod([gate, y, z * 0.096], [gate, y, z * 0.111], 0.015, f.heat, 0.013)
  const px = 0.048 * sin(0.275),
    py = 0.048 * cos(0.275)
  moving.rod([0, 0, 0.116], [px, py, 0.116], 0.009, f.casting)
  moving.rod([px, py, 0.104], [px, py, 0.136], 0.009, f.casting).name = 'Wastegate crank pin'
  rod([5.218, 0.538, 0.127], [5.29, 0.538, 0.127], 0.012, f.casting)
  const link = workshop(engine).rod([0, -0.105, 0], [0, 0.105, 0], 0.005, f.edge)
  link.name = 'Wastegate pushrod'
  // The three illustrative boost settings progressively close the bypass.
  function setAngle(angle: number) {
    valve.rotation.z = angle
    const tip = new T.Vector3(px, py, 0.127).applyQuaternion(valve.quaternion).add(valve.position)
    link.rotation.z = Math.atan2(tip.y - 0.538, tip.x - 5.29) - PI / 2
    link.position.set(0, -0.105, 0).applyQuaternion(link.quaternion).add(tip)
  }
  setAngle(0.45)
  pistonMotion(engine, (power) => setAngle(power === 'cruise' ? 0.45 : power === 'climb' ? 0.28 : 0.1))
  // The equivalent opening follows the projected area of the actual disc.
  const opening = () => Math.sqrt(bore ** 2 - disc ** 2 * cos(valve.rotation.z))
  pistonPort(engine, [gate, 0.528, 0], opening, [0, 1, 0], { kind: 'bypass' })
}

// Same section for the fin skin and its fittings, in local boom coordinates.
const halfWidth = (t: number, half: number) =>
  2.96 * half * Math.sqrt(Math.max(0, t * (1 - t))) * (1 - 0.91 * t)

function finFace(x: number, y: number) {
  const [le, te, half] = section(vertical, y)
  return halfWidth((x - le) / (te - le), half)
}

function fin(group: T.Group, s: number, surface: T.Material) {
  const { mesh } = workshop(group)
  const first = vertical[0][0]
  const last = vertical.at(-1)![0]
  mesh(
    grid(
      44,
      88,
      (u, v) => {
        const y = first + ((last - first) * (1 - cos(v * PI))) / 2
        const [front, back, half] = section(vertical, y)
        const t = 0.5 - 0.5 * cos(u * PI)
        const x = front + t * (back - front)
        const z = halfWidth(t, half)
        return [x, y, z * s, (x - 9.78) / 1.8, (1.86 - y) / 2.22]
      },
      s < 0,
    ),
    surface,
  ).name = 'Fin and rudder'
}

// Detail & Scale 58, Tail Details. The hinge knuckles face inboard, the
// white lamps face outboard, and both trim drives face aircraft right.
function finDetails(engine: T.Group, parts: T.Group, dir: number, f: Finish) {
  const { rod, oval, block } = workshop(parts)
  const detail = workshop(engine)
  const x = 10.553,
    y = 1.204,
    out = dir * finFace(x, y)
  oval([x - 0.014, y, out], [0.072, 0.03, 0.019], f.drab)
  rod([x + 0.012, y, out + dir * 0.01], [x + 0.045, y, out + dir * 0.022], 0.024, f.edge, 0.021, 24)
  const lens = paint('#f4f1dc', 0.13, 0.13)
  lens.emissive.set('#444137')
  detail.oval([x + 0.046, y, out + dir * 0.023], [0.02, 0.02, 0.02], lens).name = 'White tail position light'
  for (const yy of [0.084, 1.372]) {
    const z = -dir * finFace(10.738, yy)
    for (const side of sides) {
      const xx = 10.738 + side * 0.035
      const height = -dir * finFace(xx, yy)
      block([xx, yy, height], [0.069, 0.073, 0.016], yy < 0.1 ? f.lower : f.drab, 0.005)
      for (const dy of [-0.021, 0.021])
        rod([xx, yy + dy, height], [xx, yy + dy, height - 0.011 * dir], 0.006, f.edge, 0.005, 8)
    }
    detail.rod([10.738, yy - 0.054, z], [10.738, yy + 0.054, z], 0.015, f.casting).name =
      'Inboard rudder hinge'
    for (const dy of [-0.021, 0.021])
      rod([10.738, yy + dy - 0.002, z], [10.738, yy + dy + 0.002, z], 0.016, f.edge)
  }
  // Rounded skid at the heel, below the moving rudder.
  oval([10.75, -0.272, 0], [0.105, 0.032, 0.027], f.lower)
  detail.oval([10.75, -0.296, 0], [0.073, 0.013, 0.022], f.casting).name = 'Rudder bumper'
  for (const xx of [10.709, 10.791]) rod([xx, -0.293, -0.022], [xx, -0.293, 0.022], 0.005, f.edge)

  const h = 0.309,
    start = 11.094,
    end = rudderTab.hinge + 0.031
  const exit = -finFace(start, h),
    base = -finFace(end, h)
  oval([start, h, exit], [0.054, 0.019, 0.019], f.drab)
  oval([start + 0.026, h, exit - 0.013], [0.018, 0.011, 0.009], f.shade)
  block([end, h, base], [0.047, 0.044, 0.012], f.drab, 0.004)
  const pivot: P = [end - 0.031, h, -0.089]
  rod([end, h, base], pivot, 0.015, f.casting, 0.009).scale.x = 0.57
  detail.rod([start + 0.026, h, exit - 0.013], pivot, 0.0045, f.edge).name = 'Rudder trim pushrod'
  rod([pivot[0], h - 0.013, pivot[2]], [pivot[0], h + 0.013, pivot[2]], 0.0055, f.edge)
  for (const dy of [-0.014, 0.014]) rod([end, h + dy, base], [end, h + dy, base - 0.009], 0.0035, f.edge)
}

// Build in local boom coordinates. Matching inner sheets and paired
// fittings keep the turbine and cooling assemblies economical to draw.
export function booms(root: T.Group) {
  // The same section and developed paint ordinate occur four times.
  // Compute them only once, then mirror the breadth and winding.
  const stations = 224,
    rings = 40
  const profiles = Array.from({ length: stations + 1 }, (_, i) => {
    const x = forward + (i * (end - forward)) / stations
    return Array.from({ length: rings + 1 }, (_, j) => hull(x, j / rings, 1))
  })
  const f = finishes()
  const inner = boomPaint(0)
  const fins = sides.map(finPaint)
  for (const dir of sides) {
    const engine = new T.Group()
    engine.name = dir > 0 ? 'Port boom' : 'Starboard boom'
    engine.position.z = dir * boomStation
    root.add(engine)
    const parts = new T.Group()
    const { mesh, rod, block } = workshop(parts)
    const exterior = boomPaint(dir)
    for (const [i, s] of sides.entries()) {
      const surface = dir === s ? exterior : inner
      mesh(
        grid(
          stations,
          rings,
          (u, v) => {
            const [[x, y, z], ordinate] = profiles[Math.round(u * stations)][Math.round(v * rings)]
            return [x, y, s * z, x / end, ordinate / sheetHeight]
          },
          s > 0,
        ),
        surface,
      )
      cowl(parts, s, surface, f)
      shroudScoop(parts, s, surface, f.shade)
      blastTube(parts, s, f.edge, f.shade)
      oilDoors(parts, s, surface, f.shade, f.edge)
      cooler(parts, s, surface, f)
      fin(engine, s, fins[i])
    }
    finDetails(engine, parts, dir, f)
    // Backplate & air gap behind the rotating propeller hub.
    rod([1.763, 0, 0], [1.776, 0, 0], 0.348, f.shade, 0.346, 64)
    // The intercooler exit shutter cracks open under the back of
    // the cowl, well ahead of the retracted main wheel doors.
    block([3.404, -0.776, 0], [0.521, 0.062, 0.386], f.shade, 0.017).rotation.z = 0.036
    block([3.389, -0.806, 0], [0.538, 0.025, 0.411], f.lower, 0.012).rotation.z = -0.048
    for (const s of sides) {
      rod([3.188, -0.772, 0.194 * s], [3.632, -0.808, 0.194 * s], 0.013, f.lower)
    }
    intake(parts, dir, f)
    turbo(engine, parts, dir, f)
    if (dir < 0) {
      // SCR-695 IFF, aft of the starboard wheel bay. The AN-95's
      // mounting plate is inside the boom. Only the seal and 16-inch
      // streamlined rod project below the skin.
      const x = 6.46
      const [, y] = section(nacelle, x)
      rod([x, y + 0.006, 0], [x, y - 0.006, 0], 0.024, f.shade, 0.019).scale.z = 0.58
      rod([x, y - 0.003, 0], [x, y - 0.4064, 0], 0.014, f.casting, 0.006).scale.z = 0.47
    }
    rod([10.551, 1.753, 0], [10.56, 1.793, 0], 0.011, f.casting, 0.006)
    inner.name = 'Inner Allison cowling'
    exterior.name = 'Outer Allison cowling'
    f.pipe.name = 'Turbo exhaust manifold'
    f.core.name = 'Cooling cores'
    assemble(engine, parts, 1)
  }
}
