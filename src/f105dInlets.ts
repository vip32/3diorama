import type { Group, Material } from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { wingHeight } from './f105dPlan'
import { wingUV } from './f105dPaint'

const { PI, sin, cos, min, max } = Math
const blend = (a: number, b: number, v: number) => a + (b - a) * v
const ease = (v: number) => v * v * (3 - 2 * v)
// Trace the outside edge in plan. The narrow point of the lip projects
// almost a metre ahead of the splitter plate on the fuselage side.
const shoulder = [
  [7.675, 1.441],
  [8.14, 1.474],
  [8.66, 1.513],
  [9.07, 1.581],
  [9.505, 1.694],
  [9.87, 1.842],
  [10.14, 2.032],
]
const lipX = (v: number) => 8.82 - 1.145 * sin((PI * v) / 2)
const half = (v: number) => cos((PI * v) / 2) * (0.193 + 0.073 * sin((PI * v) / 2))

// v goes from the splitter to the outboard radius, on each face.
function surface(u: number, v: number, face: number): P {
  const x = blend(lipX(v), 12.66, u)
  const inner = 0.707 - 0.213 * min(1, u * 2.7) ** 1.4
  const z = blend(inner, section(shoulder, x)[0], sin((PI * v) / 2))
  const f = min(1, max(0, (x - 8.28) / 1.86))
  const plane = wingHeight(x, z, 0)
  const rise = 0.109 * sin(PI * u) ** 1.3
  const centre = blend(0.196 + 0.012 * v, plane, ease(f))
  const h = half(v) * (1 + 0.55 * sin(PI * u)) + rise * (1 - v)
  const skin = centre + face * h
  // The intake rolls into the wing. A thin overlap disappears inside
  // the wing skin at the aft edge, without coincident triangles.
  const a = min(1, max(0, (x - 9.08) / 3.58))
  const fade = 1 - (1 - ease(a)) * (1 - ease(f) * v ** 4)
  const skinY = wingHeight(x, z, face)
  const inset = Math.min(0.003, Math.abs(skinY - plane) * 0.4)
  const y = blend(skin, skinY - face * inset, fade)
  return [x, y, z]
}

export function intakes(root: Group, s: number, top: Material, bottom: Material) {
  const { mesh, rod } = workshop(root)
  const bright = paint('#b6b5ad', 0.32, 0.77)
  const alloy = paint('#848783', 0.45, 0.63)
  const throat = paint('#343633', 0.79, 0.27)
  const recess = paint('#171918', 0.85, 0.08)
  const duct = (t: number, v: number, face: number): P => {
    const f = sin((PI * v) / 2)
    const x = blend(lipX(v), 9.38, t)
    const z = blend(0.707 + 0.734 * f, 0.68 + 0.666 * f, t)
    const y = 0.196 + 0.012 * v + face * (half(v) * (1 - 0.09 * t) - 0.02 * (1 - v) * min(1, t * 9))
    return [x, y, s * z]
  }
  for (const face of [1, -1]) {
    mesh(
      grid(
        68,
        42,
        (u, v) => {
          const [x, y, z] = surface(u, v, face)
          return [x, y, s * z, ...wingUV(x, z)]
        },
        s * face > 0,
      ),
      face > 0 ? top : bottom,
    ).name = 'Swept intake shoulder'
    // Round the inlet perimeter and carry the unpainted edge inside.
    mesh(
      grid(
        8,
        44,
        (u, v) => {
          const [x, y, z] = duct(0, v, face)
          const r = 0.014 * cos((PI * v) / 2) + 0.005
          const a = PI * u
          return [
            x - r * sin(a),
            y + face * r * cos(a) * cos((PI * v) / 2),
            z + s * r * cos(a) * sin((PI * v) / 2),
            u,
            v,
          ]
        },
        s * face < 0,
      ),
      bright,
    ).name = 'Intake leading edge'
    for (const [a, b, mat] of [
      [0, 0.088, alloy],
      [0.088, 0.37, throat],
      [0.37, 1, recess],
    ] as const) {
      mesh(
        grid(12, 40, (u, v) => [...duct(blend(a, b, u), v, face), u, v], s * face < 0),
        mat,
      ).name = 'Intake duct'
    }
    mesh(
      grid(
        2,
        40,
        (u, v) => {
          const [x, y, z] = duct(1, v, face)
          return [x, blend(0.196 + 0.012 * v, y, u), z, u, v]
        },
        s * face > 0,
      ),
      recess,
    )
  }
  // Forward splitter, boundary-layer gap and three short stand-offs.
  mesh(
    grid(
      42,
      8,
      (u, v) => {
        const [x, y, z] = surface(u, 0, 1)
        return [x, blend(surface(u, 0, -1)[1], y, v), s * z, u, v]
      },
      s > 0,
    ),
    alloy,
  ).name = 'Splitter plate'
  mesh(
    grid(
      18,
      6,
      (u, v) => {
        const [x, y, z] = duct(u, 0, 1)
        return [x + 0.002, blend(duct(u, 0, -1)[1], y, v), z + s * (0.003 + 0.045 * u), u, v]
      },
      s < 0,
    ),
    throat,
  )
  for (const y of [0.062, 0.206, 0.351]) rod([8.87, y, s * 0.48], [8.87, y, s * 0.711], 0.014, alloy)
  rod([8.816, 0.003, s * 0.707], [8.816, 0.389, s * 0.707], 0.009, bright)
}
