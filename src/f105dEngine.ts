import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { hull, joint, length } from './f105dShape'
import { bodyUV } from './f105dPaint'

const { PI, cos, sin } = Math
const tau = PI * 2

// Four cloverleaf speed brakes close around the afterburner nozzle.
// Split the upper and lower leaves at the paint atlas centreline.
export function petals(root: T.Group, s: number, finish: T.Material) {
  const { mesh } = workshop(root)
  const edge = paint('#544f48', 0.47, 0.74)
  for (const [a, b] of [
    [0, 0.25],
    [0.25, 0.75],
    [0.75, 1],
  ]) {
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
  // Dark relief underneath the four leaves, visible through the gaps.
  mesh(
    grid(
      34,
      84,
      (u, v) => {
        const x = joint - 0.02 + u * (length - joint)
        const [, y, z] = hull(x, 2 * v, 1)
        return [x, y * 0.963, z * 0.963, u, v]
      },
      true,
    ),
    carbon,
  )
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
  // Heat-darkened internal liner, the overlapping nozzle segments and
  // flameholder rings lie below the fairing. No illuminated afterburner.
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    mesh(
      grid(9, 8, (u, v) => {
        const r = 0.429 + 0.105 * (1 - u) + 0.009 * sin(v * PI) + 0.008 * v
        return [...radial(18.731 + 0.887 * u, r, a + (v * tau) / 24), u, v]
      }),
      i % 4 ? liner : blue,
    )
    rod(radial(18.75, 0.532, a), radial(19.606, 0.431, a), 0.006, carbon, 0.005, 7)
    if (i % 2 === 0) {
      // Seat the spokes on the forward face of each ring. Their flared
      // outer feet bridge the annular gap and enter the J75 liner.
      rod(radial(17.914, 0.123, a), radial(17.914, 0.526, a), 0.012, support, 0.012, 8)
      rod(radial(17.914, 0.507, a), radial(17.914, 0.545, a), 0.015, support, 0.022, 10)
    }
  }
  mesh(
    grid(4, 84, (u, v) => [...radial(17.81 + 1.052 * u, 0.54 - 0.003 * u, tau * v), u, v]),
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
