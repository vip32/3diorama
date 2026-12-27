import type * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { end, sheetHeight, sideV, skin } from './p38BoomShape'

// J/L side outlets, distinct from the single intercooler flap underneath.
// The forward leaf overlaps the next hinge. Both stand slightly open.
export function oilDoors(
  group: T.Group,
  s: number,
  surface: T.Material,
  shade: T.Material,
  edge: T.Material,
) {
  const { mesh, rod } = workshop(group)
  const height = (v: number) => -0.378 - 0.214 * v
  const at = (x: number, v: number, lift: number): P => {
    const y = height(v)
    const slope = (skin(x, y + 0.001) - skin(x, y - 0.001)) / 0.002
    const dz = lift / Math.hypot(1, slope)
    return [x, y - slope * dz, s * (skin(x, y) + dz)]
  }
  // The slot backs sit just proud of the uncut nacelle skin.
  mesh(
    grid(8, 10, (u, v) => [...at(2.396 + 0.47 * u, v * 1.03 - 0.015, 0.0015), u, v], s > 0),
    shade,
  )

  for (const [start, length, overlap] of [
    [2.4, 0.259, 0],
    [2.645, 0.212, 0.014],
  ]) {
    const lift = (u: number) => 0.004 + 0.029 * u
    const point = (u: number, v: number) => at(start + length * u, v, lift(u))
    // Use the closed skin's developed coordinates to carry the mouth
    // and camouflage through the break in the sheet metal.
    mesh(
      grid(
        8,
        10,
        (u, v) => {
          const x = start + length * u
          return [...point(u, v), x / end, sideV(x, height(v)) / sheetHeight]
        },
        s > 0,
      ),
      surface,
    )
    for (const v of [0, 1]) {
      mesh(
        grid(
          8,
          1,
          (u, t) => {
            const d = overlap + (length - overlap) * u
            return [...at(start + d, v, t * lift(d / length)), u, t]
          },
          s > 0 ? v === 0 : v === 1,
        ),
        shade,
      )
    }
    // Turn the aft edge under, leaving a shadowed exit facing aft.
    mesh(
      grid(
        4,
        10,
        (t, v) => {
          const a = (t * Math.PI) / 2
          const x = start + length + 0.003 * Math.sin(a)
          return [
            ...at(x, v, lift(1) - 0.003 * (1 - Math.cos(a))),
            x / end,
            sideV(x, height(v)) / sheetHeight,
          ]
        },
        s > 0,
      ),
      surface,
    )
    mesh(
      grid(1, 10, (u, v) => [...at(start + length - 0.009, v, 0.031 * u), u, v], s < 0),
      shade,
    )
    for (const v of [0.09, 0.36, 0.64, 0.91])
      rod(point(0.103, v), at(start + length * 0.103, v, lift(0.103) + 0.0015), 0.0038, edge, 0.003, 8)
  }
}
