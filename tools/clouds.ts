import { writeFile } from 'node:fs/promises'

// Tileable three-dimensional field of cellular billows at four scales.
// Baking this field once avoids hundreds of arithmetic operations per ray step.
const N = 128,
  field = new Float32Array(N ** 3)
let seed = 1943
const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
function octave(cells: number, weight: number) {
  const pos = Float32Array.from({ length: cells ** 3 * 3 }, rnd)
  const n = cells + 2,
    points = new Float32Array(n ** 3 * 3)
  for (let k = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const idx =
          3 *
          ((((k + cells - 1) % cells) * cells + ((j + cells - 1) % cells)) * cells +
            ((i + cells - 1) % cells))
        const p = 3 * ((k * n + j) * n + i)
        points[p] = i - 1 + pos[idx]
        points[p + 1] = j - 1 + pos[idx + 1]
        points[p + 2] = k - 1 + pos[idx + 2]
      }
  for (let k = 0, i = 0; k < N; k++)
    for (let j = 0; j < N; j++)
      for (let l = 0; l < N; l++, i++) {
        const x = (l * cells) / N,
          y = (j * cells) / N,
          z = (k * cells) / N
        let d = 1.75
        for (let dz = 0; dz < 3; dz++)
          for (let dy = 0; dy < 3; dy++) {
            const index = 3 * ((((z | 0) + dz) * n + ((y | 0) + dy)) * n + (x | 0))
            for (let q = index; q < index + 9; q += 3) {
              const dx = points[q] - x,
                sy = points[q + 1] - y,
                sz = points[q + 2] - z
              d = Math.min(d, dx * dx + sy * sy + sz * sz)
            }
          }
        field[i] += weight * (1 - Math.sqrt(d))
      }
}
octave(5, 0.56)
octave(11, 0.26)
octave(24, 0.125)
octave(53, 0.055)
const result = Uint8Array.from(field, (x) => Math.min(255, Math.max(0, Math.round((x - 0.12) * 346))))
await writeFile('assets/billows.bin', result)
