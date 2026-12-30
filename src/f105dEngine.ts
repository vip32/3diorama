import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { jetMotion, variableNozzle } from './jetPower'
import { assemble } from './flightKit'
import { hull, joint, length } from './f105dShape'
import { bodyUV } from './f105dPaint'

const { PI, cos, sin } = Math
const tau = PI * 2

// Four cloverleaf speed brakes close around the afterburner nozzle.
// Split the upper and lower leaves at the paint atlas centreline.
export function petals(root: T.Group, s: number, finish: T.Material) {
  const edge = paint('#544f48', 0.47, 0.74)
  for (const [a, b] of [
    [0, 0.25],
    [0.25, 0.75],
    [0.75, 1],
  ]) {
    const top = a === 0,
      bottom = b === 1
    const name = 'J75 speed brake ' + (top ? 'upper' : bottom ? 'lower' : s > 0 ? 'port' : 'starboard')
    let door = root.getObjectByName(name)
    if (!door) {
      const leaf = new T.Group()
      leaf.name = name
      const up = top ? 1 : bottom ? -1 : 0
      const across = up ? 0 : s
      leaf.pivot = new T.Vector3(joint, up * 0.705, across * 0.705)
      // T.O. 1F-105D-1, Speed Brake System. Only the small automatic
      // afterburner clearance angle here, never the full braking travel.
      jetMotion(leaf, (power) => {
        const angle = power === 'afterburner' ? PI / 20 : 0
        leaf.rotation.set(0, -across * angle, up * angle)
      })
      root.add(leaf)
      door = leaf
    }
    const { mesh } = workshop(door as T.Group)
    const skin = (u: number, v: number, t: number): P => {
      const x = joint + (length - joint) * u
      const gap = 0.0025 + 0.004 * u ** 4
      const start = a === 0 ? 0 : a + gap
      const stop = b === 1 ? 1 : b - gap
      const angle = start + v * (stop - start)
      const [, y, z] = hull(x, angle, s)
      const r = 1 - 0.044 * t - 0.003 * sin(PI * u) * (1 - cos(4 * PI * angle))
      return [x, y * r, z * r]
    }
    mesh(
      grid(
        32,
        32,
        (u, v) => {
          const p = skin(u, v, 0)
          return [...p, ...bodyUV(...p)]
        },
        s > 0,
      ),
      finish,
    ).name = 'Cloverleaf speed brake'
    mesh(
      grid(32, 24, (u, v) => [...skin(u, v, 1), u, v], s < 0),
      edge,
    ).name = 'Speed brake inner skin'
    for (const v of [0, 1]) {
      if ((!v && !a) || (v && b === 1)) continue
      mesh(
        grid(32, 2, (u, t) => [...skin(u, v, t), u, t], s * (v ? 1 : -1) < 0),
        edge,
      )
    }
    mesh(
      grid(3, 32, (t, v) => [...skin(1, v, t), t, v], s > 0),
      edge,
    )
  }
}

export function jetPipe(root: T.Group) {
  const fittings = new T.Group()
  const { mesh, rod, oval, block } = workshop(fittings)
  const steel = paint('#867f72', 0.43, 0.67)
  const bright = paint('#b5b4ac', 0.37, 0.66)
  const blue = paint('#57515a', 0.46, 0.63)
  const carbon = paint('#252523', 0.71, 0.32)
  const liner = paint('#443e38', 0.63, 0.43)
  const support = paint('#554d43', 0.57, 0.54)
  support.name = 'Flameholder supports'
  const dark = paint('#171717', 0.87, 0.11)
  const radial = (x: number, r: number, a: number): P => [x, r * cos(a), r * sin(a)]
  // Close the fuselage at the hinge station, leaving the space between
  // the four doors and the circular tailpipe clear when the doors part.
  mesh(
    grid(3, 96, (u, v) => {
      const [, y, z] = hull(joint, 2 * v, 1)
      const scale = 1 - (1 - 0.55 / Math.hypot(y, z)) * u
      return [joint, y * scale, z * scale, u, v]
    }),
    carbon,
  )
  mesh(
    grid(12, 96, (u, v) => [...radial(joint + (18.744 - joint) * u, 0.576 - 0.034 * u, tau * v), u, v], true),
    blue,
  )
  for (const x of [18.36, 18.55, 18.7]) {
    mesh(new T.TorusGeometry(0.578 - 0.07 * (x - joint), 0.009, 6, 72), steel, [x, 0, 0]).rotation.y = PI / 2
  }
  for (let k = 0; k < 4; k++) {
    const angle = (k * PI) / 2
    for (const sign of [-1, 1]) {
      const a = angle + sign * 0.406
      const part = block(radial(joint, 0.739, a), [0.245, 0.04, 0.109], steel, 0.009)
      part.rotation.x = a
      const anchor = radial(joint - 0.009, 0.751, a)
      const point = (d: number): P => [anchor[0], anchor[1] - sin(a) * d, anchor[2] + cos(a) * d]
      rod(point(-0.053), point(0.053), 0.023, bright, 0.023, 12)
      for (const d of [-0.04, 0.031]) rod(point(d), point(d + 0.011), 0.025, carbon, 0.025, 10)
    }
  }
  // Heat-stained inner faces, rolled trailing lips and darker overlapping
  // seals. The inner nozzle is separate from the airframe's speed brakes.
  const parts = new T.Group()
  const leaves = workshop(parts)
  const lip = paint('#847767', 0.45, 0.68)
  const temper = [liner, paint('#514940', 0.54, 0.53), blue, paint('#494747', 0.56, 0.54)]
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    const point = (u: number, v: number, t = 0) =>
      radial(
        18.731 + 0.887 * u,
        0.429 + 0.105 * (1 - u) + 0.005 * sin(v * PI) + 0.002 * v + 0.006 * t,
        a + (v * tau) / 24,
      )
    leaves.mesh(
      grid(9, 8, (u, v) => [...point(u, v), u, v]),
      temper[(7 * i + Math.floor(i / 5)) % 4],
    )
    leaves.mesh(
      grid(9, 8, (u, v) => [...point(u, v, 1), u, v], true),
      i % 3 ? blue : steel,
    )
    leaves.mesh(
      grid(2, 8, (t, v) => [...point(1, v, t), t, v]),
      lip,
    )
    leaves.mesh(
      grid(8, 2, (u, t) => [...point(u, 0, t), u, t]),
      carbon,
    )
    leaves.rod(point(0.006, 0, 0.4), point(0.994, 0, 0.4), 0.006, carbon, 0.004, 7)
    for (const v of [0.18, 0.82])
      leaves.rod(point(0.976, v, 0.9), point(0.976, v, 1.35), 0.004, bright, 0.004, 8)
    if (i % 2 === 0) {
      // Seat the spokes on the forward face of each ring. Their flared
      // outer feet bridge the annular gap and enter the J75 liner.
      rod(radial(17.914, 0.123, a), radial(17.914, 0.526, a), 0.012, support, 0.012, 8)
      rod(radial(17.914, 0.507, a), radial(17.914, 0.545, a), 0.015, support, 0.022, 10)
    }
  }
  const nozzle = new T.Group()
  nozzle.name = 'J75 variable nozzle'
  assemble(nozzle, parts, 1)
  variableNozzle(nozzle, {
    start: 18.731,
    end: 19.618,
    y: 0,
    z: 0,
    cruise: 0.429,
    military: 0.429,
    afterburner: 0.49,
  })
  root.add(nozzle)
  mesh(
    grid(4, 96, (u, v) => [...radial(17.81 + 0.928 * u, 0.54 - 0.003 * u, tau * v), u, v]),
    carbon,
  )
  rod([17.787, 0, 0], [17.833, 0, 0], 0.551, dark, 0.549, 72)
  for (const r of [0.134, 0.249, 0.414, 0.52]) {
    mesh(new T.TorusGeometry(r, 0.015, 8, 66), liner, [17.932, 0, 0]).rotation.y = PI / 2
  }
  for (const x of [18.168, 18.271, 18.355, 18.501, 18.622]) {
    mesh(new T.TorusGeometry(0.533, 0.008, 6, 66), liner, [x, 0, 0]).rotation.y = PI / 2
  }
  // The chute housing ends just below the foot of the rudder.
  oval([17.914, 0.814, 0], [0.427, 0.118, 0.123], steel)
  rod([17.908, 0.835, 0], [18.299, 0.777, 0], 0.113, bright, 0.092, 24)
  rod([18.298, 0.777, 0], [18.31, 0.775, 0], 0.093, carbon, 0.089, 24)
  rod([18.311, 0.775, 0], [18.32, 0.774, 0], 0.081, steel, 0.078, 24)
  const group = new T.Group()
  group.name = 'J75 tailpipe and drag chute housing'
  assemble(group, fittings, 1)
  root.add(group)
}
