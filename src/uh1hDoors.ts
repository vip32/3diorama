import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { pan } from './uh1hShape'
import type { Grip } from './crewContacts'

const { PI, cos, sin } = Math
const station = 3.69,
  gun = 1.323
const support = 0.665,
  railZ = 1.197,
  railRadius = 0.069
const seatY = 1.15,
  seatZ = 0.717

// Both installations rotate with their occupants. A positive hand index is
// always the wearer's left, even in the starboard doorway.
function bar(hand: number, dy: number): P {
  return [hand * 0.1, gun + dy, 1.02]
}
const gripRadius = 0.016
export const doorStation = {
  position: (side: number): P => [station, seatY, side * seatZ],
  grip(hand: number): Grip {
    const local = (dy: number): P => {
      const [x, y, z] = bar(hand, dy)
      return [seatZ - z, y - seatY, x]
    }
    return { start: local(-0.031), end: local(0.059), radius: gripRadius }
  },
  foot: { x: seatZ - railZ, y: support - seatY, radius: railRadius },
}

// The two guns are handed alike. Rotate the complete installation so the
// feed stays on the gunner's left and the canvas catcher on the right.
// Photos of the original M23 on a UH-1H at i.imgur.com/LIm8WoV.jpg
// and i.imgur.com/cqAZYCG.jpg show the belly brackets and feed loop.
function mount(s: number) {
  const parts = new T.Group()
  const { mesh, block, rod, tube } = workshop(parts)
  const steel = paint('#82837b', 0.46, 0.63)
  const alloy = paint('#b5b4aa', 0.4, 0.74)
  const parker = paint('#393c3a', 0.51, 0.56)
  const black = paint('#232524', 0.64, 0.27)
  const olive = paint('#55553a', 0.66, 0.25)
  const rim = paint('#6b6b4d', 0.56, 0.31)
  const web = paint('#595538', 0.91, 0.02)
  const canvas = paint('#857e59', 0.88, 0.03)
  const trim = paint('#76704f', 0.78, 0.07)
  const yellow = paint('#d4ad46', 0.67, 0.11)
  const pivot = 1.473

  // The rolled cross tube is carried on two curved saddles under the doorway.
  rod([-0.256, support, railZ], [0.256, support, railZ], railRadius, olive, railRadius, 24)
  for (const a of [-1, 1]) {
    const x = 0.232 * a
    const base = (u: number, v: number, h: number): P => {
      const dx = x + (v - 0.5) * 0.069
      const [, y, z] = pan(station + s * dx, s, 0.722 + 0.22 * u)
      return [dx, y - h, s * z + h * 0.4]
    }
    for (const h of [-0.005, 0.014])
      mesh(
        grid(10, 1, (u, v) => [...base(u, v, h), u, v], h > 0),
        rim,
      )
    for (const v of [0, 1])
      mesh(
        grid(10, 1, (u, t) => [...base(u, v, -0.005 + t * 0.019), u, t], !v),
        rim,
      )
    for (const u of [0.1, 0.45, 0.83]) rod(base(u, 0.5, 0.011), base(u, 0.5, 0.022), 0.009, steel, 0.009, 6)
    const tab = new T.Shape()
    tab.moveTo(0.966, 0.486)
    tab.quadraticCurveTo(1.146, 0.529, 1.242, 0.618)
    tab.lineTo(1.232, 0.709)
    tab.lineTo(1.164, 0.712)
    tab.quadraticCurveTo(1.071, 0.574, 0.966, 0.533)
    tab.closePath()
    const saddle = new T.ExtrudeGeometry(tab, { depth: 0.027, bevelEnabled: false })
    mesh(saddle.rotateY(-PI / 2), olive, [x + 0.0135, 0, 0])
    rod([a * 0.225, support, 1.197], [a * 0.249, support, 1.197], 0.074, rim, 0.074, 24)
    rod([a * 0.256, support, 1.197], [a * 0.263, support, 1.197], 0.062, parker, 0.062, 24)
    for (let i = 0; i < 5; i++) {
      const t = (2 * PI * i) / 5
      const p = (u: number): P => [u * a, support + 0.046 * sin(t), 1.197 + 0.046 * cos(t)]
      rod(p(0.262), p(0.273), 0.008, steel, 0.008, 6)
    }
    // Leave the central footwell free below the metal ammunition chest.
    rod([x, 0.693, 1.198], [x, 0.89, 1.25], 0.019, olive)
    block([a * 0.211, 0.898, 1.262], [0.082, 0.031, 0.138], rim, 0.006)
  }
  block([0, 0.909, 1.262], [0.42, 0.022, 0.149], parker, 0.005)
  block([0, 1.009, 1.262], [0.37, 0.187, 0.134], olive, 0.007)
  block([0, 1.105, 1.262], [0.386, 0.025, 0.146], rim, 0.004)
  for (const x of [-0.172, -0.135, 0, 0.135, 0.172])
    block([x, 1.006, 1.329], [0.012, 0.172, 0.008], rim, 0.003)
  for (const x of [-0.196, 0.196]) {
    block([x, 1.066, 1.262], [0.012, 0.092, 0.057], parker, 0.003)
    rod([x, 1.096, 1.222], [x, 1.096, 1.302], 0.008, steel)
  }
  block([0.11, 1.063, 1.33], [0.081, 0.018, 0.002], yellow, 0.001)
  for (const y of [1.029, 1.016, 1.003]) block([0.111, y, 1.33], [0.058, 0.004, 0.002], rim, 0.001)

  // Cantilever and yoke, trunnions, fulcrum and retaining cable.
  rod([0, support, 1.184], [0, 0.69, 1.334], 0.054, rim, 0.044)
  rod([0, 0.684, 1.319], [0, 1.128, pivot], 0.036, olive, 0.027)
  rod([0, 1.012, 1.433], [0, 1.12, pivot], 0.034, parker, 0.041)
  rod([0, 1.106, pivot], [0, 1.203, pivot], 0.031, steel)
  for (const h of [1.126, 1.16, 1.194]) rod([0, h, pivot], [0, h + 0.011, pivot], 0.04, parker)
  block([0, 1.202, pivot], [0.113, 0.025, 0.094], parker, 0.009)
  for (const a of [-1, 1]) {
    block([a * 0.047, 1.245, pivot], [0.017, 0.09, 0.078], parker, 0.008)
    rod([0, 1.272, pivot], [a * 0.065, 1.272, pivot], 0.017, steel)
    rod([a * 0.059, 1.272, pivot], [a * 0.071, 1.272, pivot], 0.013, black, 0.013, 6)
  }
  tube(
    [
      [0.03, 0.718, 1.331],
      [0.082, 0.923, 1.399],
      [0.056, 1.154, 1.453],
      [0.063, 1.272, pivot],
    ],
    0.003,
    black,
  )

  // Form the continuous curved feed and its interlocking, bright metal ribs.
  const feed = new T.CatmullRomCurve3(
    [
      [0.179, 1.075, 1.262],
      [0.289, 1.085, 1.28],
      [0.365, 1.153, 1.328],
      [0.341, 1.238, 1.367],
      [0.201, 1.327, 1.398],
      [0.035, 1.344, 1.403],
    ].map((p) => new T.Vector3(...p)),
  )
  const rib = new T.BoxGeometry(0.015, 0.03, 0.084)
  const backing = new T.BoxGeometry(0.021, 0.024, 0.077)
  const gap = new T.BoxGeometry(0.017, 0.032, 0.016)
  const axis = new T.Vector3(1, 0, 0)
  const ribs = Math.ceil(feed.getLength() / 0.017)
  for (let i = 0; i <= ribs; i++) {
    const u = i / ribs
    const middle = feed.getPointAt(u)
    const direction = feed.getTangentAt(u)
    const q = new T.Quaternion().setFromUnitVectors(axis, direction)
    mesh(backing, black, middle.toArray()).quaternion.copy(q)
    if (i % 5 === 1) mesh(new T.BoxGeometry(0.023, 0.036, 0.088), steel, middle.toArray()).quaternion.copy(q)
    else {
      mesh(rib, alloy, middle.toArray()).quaternion.copy(q)
      mesh(gap, parker, middle.toArray()).quaternion.copy(q)
    }
  }

  // Rolled and stitched canvas bag with asymmetric folds over a wire frame.
  const shoulder = (x: number) => Math.sign(x) * Math.abs(x) ** 0.37
  function bag(a: number, t: number): P {
    const f = 0.5 - 0.5 * cos(2 * PI * t)
    const sag = 0.94 + 0.055 * t + 0.053 * sin(PI * t)
    const fold = 0.011 * sin(5 * a + 11 * t) + 0.005 * cos(12 * a - 29 * t)
    return [
      -0.137 + (0.093 * sag + fold * f) * shoulder(cos(a)) - 0.021 * (1 - t),
      0.978 + 0.395 * t + 0.009 * (1 - t) * sin(2 * a),
      1.493 + (0.131 * sag + fold * f) * shoulder(sin(a)) + 0.013 * (1 - t),
    ]
  }
  mesh(
    grid(52, 23, (u, t) => [...bag(2 * PI * u, t), u, t], true),
    canvas,
  )
  for (const edge of [0, 1]) {
    mesh(
      grid(
        52,
        1,
        (u, v) => {
          const [x, y, z] = bag(2 * PI * u, edge)
          return [T.MathUtils.lerp(x, edge ? -0.137 : -0.158, v), y, z + (1.493 - z) * v, u, v]
        },
        !!edge,
      ),
      web,
    )
    tube(
      Array.from({ length: 53 }, (_, i) => bag((2 * PI * i) / 52, edge)),
      0.005,
      trim,
    )
  }
  for (const a of [0.785, 2.356, 3.927, 5.498]) {
    tube(
      Array.from({ length: 12 }, (_, i) => bag(a, i / 11)),
      0.004,
      trim,
    )
    for (const t of [0.21, 0.5, 0.79, 0.94]) {
      const [x, y, z] = bag(a, t)
      rod([x + 0.006, y, z], [x - 0.006, y, z], 0.007, parker, 0.007, 8)
    }
  }
  block([-0.049, 1.334, 1.455], [0.045, 0.056, 0.172], parker, 0.005)

  machineGun(parts, parker, black, steel)
  const group = new T.Group()
  group.name = s > 0 ? 'Port M23 and M60D' : 'Starboard M23 and M60D'
  group.position.x = station
  group.rotation.y = s > 0 ? 0 : PI
  assemble(group, parts, 1)
  return group
}

export function doorMounts(root: T.Group) {
  root.add(mount(1), mount(-1))
}

// Common M60D geometry in the local mount frame. The Chinook has
// different brackets, feed box and window opening but the same grips.
export function machineGun(parts: T.Group, parker: T.Material, black: T.Material, steel: T.Material) {
  const { mesh, block, rod, tube } = workshop(parts)
  // Static M60D silhouette with spade grips at the crew's hands.
  block([0, gun, 1.294], [0.078, 0.097, 0.402], parker, 0.008)
  block([0, gun - 0.047, 1.263], [0.058, 0.028, 0.235], black, 0.006)
  block([0, gun + 0.049, 1.332], [0.084, 0.019, 0.326], black, 0.005)
  block([0, gun + 0.058, 1.416], [0.074, 0.015, 0.158], parker, 0.004)
  for (const a of [-1, 1]) {
    tube(
      [
        [a * 0.02, gun, 1.114],
        [a * 0.09, gun + 0.066, 1.078],
        bar(a, 0.063),
        bar(a, -0.031),
        [a * 0.09, gun - 0.026, 1.08],
        [a * 0.02, gun, 1.115],
      ],
      0.009,
      parker,
    )
    rod(bar(a, -0.031), bar(a, 0.059), gripRadius, black)
    for (const z of [1.144, 1.182, 1.264, 1.379, 1.47])
      rod([a * 0.037, gun - 0.006, z], [a * 0.043, gun - 0.006, z], 0.007, steel, 0.007, 8)
  }
  rod([0, gun, 1.476], [0, gun, 2.038], 0.024, parker, 0.012)
  rod([0, gun - 0.035, 1.48], [0, gun - 0.035, 1.943], 0.013, black)
  rod([0, gun - 0.035, 1.746], [0, gun - 0.035, 1.935], 0.016, parker)
  rod([0, gun, 2.012], [0, gun, 2.087], 0.019, parker, 0.017)
  rod([0, gun, 2.086], [0, gun, 2.088], 0.012, black)
  for (const z of [1.51, 1.743, 1.925]) {
    block([0, gun - 0.018, z], [0.048, 0.074, 0.021], parker, 0.005)
  }
  for (const a of [-1, 1]) {
    block([a * 0.023, gun - 0.02, 1.627], [0.006, 0.057, 0.212], parker, 0.003)
    for (let i = 0; i < 10; i++) {
      mesh(new T.BoxGeometry(0.002, 0.016, 0.009), black, [a * 0.026, gun - 0.028, 1.539 + 0.019 * i])
    }
  }
  tube(
    [
      [0, gun + 0.018, 1.555],
      [0, gun + 0.073, 1.562],
      [0, gun + 0.079, 1.677],
      [0, gun + 0.064, 1.683],
    ],
    0.007,
    parker,
  )
  rod([0, gun + 0.079, 1.572], [0, gun + 0.079, 1.672], 0.012, black)
  block([0, gun + 0.033, 1.924], [0.014, 0.06, 0.021], parker, 0.003)
  rod([0, gun + 0.042, 1.184], [0, gun + 0.079, 1.184], 0.009, parker)
  mesh(new T.TorusGeometry(0.035, 0.0035, 6, 40), black, [0, gun + 0.108, 1.184])
  for (const a of [-1, 1]) {
    rod([0, gun + 0.108, 1.184], [a * 0.035, gun + 0.108, 1.184], 0.001, black)
    rod([0, gun + 0.108, 1.184], [0, gun + 0.108 + a * 0.035, 1.184], 0.001, black)
  }
}
