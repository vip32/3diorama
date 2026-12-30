import * as T from 'three'
import { grid, paint, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { hull } from './f8eShape'
import { gull } from './f8ePaint'

const { PI, sin, cos } = Math
const tau = 2 * PI

// The two long afterburner cooling scoops sit at ten and two o'clock,
// following the taper of the hot section all the way to the nozzle.
function cooler(root: T.Group, s: number) {
  const { mesh, tube } = workshop(root)
  const finish = paint(gull, 0.51, 0.21)
  const steel = paint('#82817c', 0.4, 0.61)
  const arch = (u: number, v: number, scale = 1): P => {
    const x = 14.661 + 1.267 * u
    const a = 0.83 + 0.312 * (v - 0.5) * scale
    const [, y, z] = hull(x, a / PI, s)
    const r = 0.123 * (1 - u * u) * sin(PI * v) ** 0.57 * scale - 0.002
    return [x, y + r * cos(a), z + s * r * sin(a)]
  }
  mesh(
    grid(32, 26, (u, v) => [...arch(u, v), u, v], s > 0),
    finish,
  ).name = 'Afterburner cooling scoop'
  mesh(
    grid(3, 26, (u, v) => [...arch(0.009 * u, v, 1 - 0.115 * u), u, v], s < 0),
    steel,
  )
  mesh(
    grid(8, 26, (u, v) => [...arch(0.009 + 0.159 * u, v, 0.885 * (1 - u)), u, v], s < 0),
    paint('#262424', 0.74),
  )
  tube(
    Array.from({ length: 27 }, (_, j) => arch(0, j / 26)),
    0.005,
    steel,
  )
}

export function tailpipe(root: T.Group) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const steel = paint('#655e56', 0.44, 0.69)
  const blue = paint('#595863', 0.38, 0.67)
  const liner = paint('#494440', 0.62, 0.45)
  const seal = paint('#292726', 0.59, 0.48)
  const rim = paint('#898279', 0.36, 0.74)
  const point = (x: number, r: number, a: number): P => [x, 0.2135 + r * cos(a), r * sin(a)]
  const barrel = (start: number, end: number, r0: number, r1: number, mat: T.Material, inside = false) => {
    mesh(
      grid(
        3,
        96,
        (u, v) => [...point(start + (end - start) * u, r0 + (r1 - r0) * u, v * tau), u, v],
        !inside,
      ),
      mat,
    )
  }
  barrel(15.553, 15.645, 0.523, 0.515, steel)
  barrel(15.63, 16.01, 0.515, 0.4895, blue)
  barrel(15.646, 15.67, 0.518, 0.515, rim)
  barrel(15.989, 16.01, 0.494, 0.492, rim)
  barrel(16.01, 16.01, 0.492, 0.462, steel)
  barrel(15.68, 16.01, 0.472, 0.462, seal, true)
  barrel(14.029, 15.68, 0.46, 0.474, liner, true)
  // Return the liner inward around the forward edge of the inner leaves.
  // Leave their aft ends free to move inside the outer barrel.
  barrel(15.505, 15.538, 0.476, 0.457, steel, true)
  // Overlapping corrugated nozzle segments and the recessed liner.
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    for (const outside of [true, false]) {
      mesh(
        grid(
          5,
          9,
          (u, v) => {
            const r = outside ? 0.518 - 0.024 * u : 0.464 - 0.033 * u
            const x = outside ? 15.669 + 0.32 * u : 15.524 + 0.432 * u
            const step = tau / 24
            // Stagger the seam of each inner leaf radially. The high edge
            // slides behind the low edge of the next without coincident faces.
            const seam = outside ? 0 : 0.003 * v
            return [
              ...point(x, r + 0.005 * sin(PI * v) + seam, a + (outside ? 0.251 : step + 0.008) * v),
              u,
              v,
            ]
          },
          outside,
        ),
        outside ? (i % 3 ? steel : blue) : liner,
      )
    }
    rod(point(15.707, 0.518, a + 0.121), point(15.707, 0.525, a + 0.121), 0.008, rim, 0.008, 8)
    rod(point(14.108, 0.446, a), point(15.52, 0.451, a), 0.009, steel, 0.006, 6)
  }
  for (let i = 0; i < 10; i++) barrel(14.176 + 0.129 * i, 14.197 + 0.129 * i, 0.454, 0.458, seal, true)
  rod([14.02, 0.2135, 0], [14.04, 0.2135, 0], 0.46, paint('#111214', 0.79), 0.46, 64)
  rod([14.04, 0.2135, 0], [14.192, 0.2135, 0], 0.14, seal, 0.045, 36)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    rod(point(14.212, 0.055, a), point(14.212, 0.448, a), 0.014, liner, 0.014, 7)
  }
  for (const r of [0.119, 0.254, 0.372]) {
    mesh(new T.TorusGeometry(r, 0.014, 8, 64), liner, [14.22, 0.2135, 0]).rotation.y = PI / 2
  }
  const pipe = new T.Group()
  pipe.name = 'J57 tailpipe and nozzle'
  assemble(pipe, parts, 1)
  root.add(pipe)
  for (const s of [1, -1]) cooler(root, s)
}
