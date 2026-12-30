import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { bodyUV } from './phantomPaint'

const { smoothstep } = T.MathUtils

// Jumpei Temma's F-4C underside and sections at FS 129, 203, 359.66
// and 400. The forward grooves diverge slightly across the cheeks and
// duct returns. The aft pair lie just inside the BL 47.5 wing junction.
// x, half spacing, lip waterline, half opening. Depths, terminal tapers
// and small fittings are estimates. All four stations are empty.
const forward = [
  [3.23, 0.417, -0.595, 0.029],
  [3.59, 0.431, -0.613, 0.086],
  [4.1, 0.449, -0.626, 0.103],
  [4.86, 0.479, -0.683, 0.108],
  [5.82, 0.516, -0.723, 0.108],
  [6.97, 0.562, -0.736, 0.107],
  [7.073, 0.566, -0.736, 0.089],
]
const aft = [
  [8.68, 1.065, -0.692, 0.027],
  [8.98, 1.07, -0.701, 0.082],
  [9.58, 1.077, -0.719, 0.102],
  [10.47, 1.086, -0.739, 0.106],
  [11.77, 1.101, -0.751, 0.104],
  [12.13, 1.104, -0.717, 0.092],
  [12.468, 1.107, -0.654, 0.068],
]

export function clearWells(x: number, y: number, z: number) {
  if (y > -0.31 || x < 3.12 || x > 12.59) return y
  const rows = x < 8 ? forward : aft
  const start = rows[0][0],
    end = rows.at(-1)![0]
  if (x < start - 0.1 || x > end + 0.1) return y
  const [offset, level, radius] = section(rows, x)
  const d = Math.abs(Math.abs(z) - offset)
  const gain = smoothstep(x, start - 0.1, start + 0.04) * (1 - smoothstep(x, end - 0.04, end + 0.1))
  const target = level + 0.132
  return y + Math.max(0, target - y) * gain * (1 - smoothstep(d, radius + 0.003, radius + 0.043))
}

export function sparrowWells(parent: T.Group, s: number, skin: T.Material) {
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const grey = paint('#a5a89f', 0.61, 0.31)
  const enamel = paint('#b6b9b1', 0.52, 0.24)
  const steel = paint('#686961', 0.45, 0.67)
  const dark = paint('#393c39', 0.79, 0.22)
  grey.name = 'Sparrow recess'
  enamel.name = 'Launcher cover'
  steel.name = 'Sparrow well lip'
  dark.name = 'Launcher recesses'
  for (const rows of [forward, aft]) {
    const start = rows[0][0],
      end = rows.at(-1)![0]
    const point = (x: number, q: number, step = 0): P => {
      const [offset, level, r] = section(rows, x)
      const depth = 0.084 * smoothstep(x, start, start + 0.56) * (1 - smoothstep(x, end - 0.123, end))
      const y = level + step + depth * Math.sqrt(Math.max(0, 1 - q * q))
      return [x, y, s * (offset + q * r)]
    }
    mesh(
      grid(
        92,
        30,
        (u, v) => {
          const x = start + (end - start) * u
          const q = Math.sin((v - 0.5) * Math.PI)
          return [...point(x, q), u, v]
        },
        s < 0,
      ),
      grey,
    )
    // The thin rolled edge returns behind the displaced skin at both
    // shoulders. Continue the fuselage paint over the curved outer fairing.
    const edge = [
      [0, 0],
      [0.003, -0.004],
      [0.011, -0.004],
      [0.017, -0.001],
      [0.045, 0.015],
      [0.057, 0.042],
      [0.058, 0.08],
      [0.041, 0.15],
      [-0.043, 0.255],
    ]
    function rim(x: number, d: number, i: number): P {
      const [, , z] = point(x, d)
      const [, base] = section(rows, x)
      const [dz, dy] = edge[i]
      return [x, base + dy, z + s * d * dz]
    }
    for (const d of [-1, 1]) {
      for (const [a, b, mat] of [
        [0, 2, steel],
        [2, edge.length - 1, skin],
      ] as const) {
        mesh(
          grid(
            92,
            b - a,
            (u, v) => {
              const x = start + (end - start) * u
              const p = rim(x, d, a + Math.round(v * (b - a)))
              return [...p, ...bodyUV(...p)]
            },
            s * d < 0,
          ),
          mat,
        )
      }
    }
    for (const x of [start, end]) {
      const [off, base] = section(rows, x)
      // Close both ends back into the hull, including the lip returns.
      for (const d of [-1, 1]) {
        mesh(
          grid(
            edge.length,
            1,
            (u, v) => {
              const i = Math.round(u * edge.length)
              const [, y, z] = i === 0 ? point(x, 0) : rim(x, d, i - 1)
              return [x, y + (base + 0.25 - y) * v, z + (off * s - z) * v, u, v]
            },
            (x === end) === s * d > 0,
          ),
          steel,
        )
      }
    }
    // Shallow cover plate, paired apertures and the narrow aft slot.
    // These details sit down inside the channel and follow its curvature.
    const plate = (x: number, len: number, half: number, depth: number, mat: T.Material) => {
      mesh(
        grid(
          Math.max(6, Math.ceil(len * 22)),
          12,
          (u, v) => {
            const fade = Math.min(1, u * 34, (1 - u) * 34)
            const q = half * (2 * v - 1)
            return [
              ...point(x + len * u, q, 0.002 - (depth + 0.002) * Math.min(fade, v * 12, (1 - v) * 12)),
              u,
              v,
            ]
          },
          s < 0,
        ),
        mat,
      )
    }
    const a = start + 1.25
    plate(a, 1.338, 0.82, 0.006, enamel)
    plate(a + 0.043, 0.103, 0.32, 0.01, dark)
    plate(a + 1.181, 0.112, 0.37, 0.01, dark)
    plate(a + 0.373, 0.668, 0.115, 0.009, steel)
    plate(end - 0.552, 0.496, 0.09, 0.007, dark)
    for (const d of [-1, 1]) {
      for (const dx of [0.027, 0.199, 0.526, 0.873, 1.128, 1.307]) {
        const x = a + dx
        rod(point(x, d * 0.56, 0), point(x, d * 0.56, -0.01), 0.007, steel, 0.006, 9)
      }
    }
  }
  assemble(parent, parts, 1)
}
