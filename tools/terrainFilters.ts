// Fit four half-step samples from a low-resolution 5 x 5 patch. Centre
// differences make the response exactly constant on flat sky and water.
import { createCanvas, loadImage } from '@napi-rs/canvas'

export const taps = 25
export const classes = 17
const outputs = 4
const columns = taps + outputs

// Classify unoriented edges by the structure tensor of the inner nine pixels.
// The same calculation in terrain.ts selects a kernel once at scene load.
export function edgeClass(p: Float64Array) {
  let xx = 0,
    yy = 0,
    xy = 0
  for (let y = 1; y <= 3; y++)
    for (let x = 1; x <= 3; x++) {
      const i = y * 5 + x
      const dx = p[i + 1] - p[i - 1],
        dy = p[i + 5] - p[i - 5]
      xx += dx * dx
      xy += dx * dy
      yy += dy * dy
    }
  const energy = xx + yy
  const gap = Math.hypot(xx - yy, 2 * xy)
  if (energy < 0.003 || gap < 0.32 * energy) return 0
  const angle = Math.atan2(2 * xy, xx - yy)
  return 1 + ((Math.round((angle * 4) / Math.PI) + 8) % 8) + (gap > 0.78 * energy ? 8 : 0)
}

// Compare each plate with a filtered reduction of itself. Match the WebGL
// bottom-up coordinate system. Never include a padded training patch.
export async function examples(
  file: string,
  stride: number,
  visit: (p: Float64Array, index: number) => void,
) {
  const img = await loadImage('assets/' + file)
  const { width, height } = img
  const ctx = createCanvas(width, height).getContext('2d')
  ctx.drawImage(img, 0, 0)
  const bytes = ctx.getImageData(0, 0, width, height).data
  const hi = new Float32Array(width * height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * ((height - 1 - y) * width + x)
      hi[y * width + x] = (0.2126 * bytes[i] + 0.7152 * bytes[i + 1] + 0.0722 * bytes[i + 2]) / 255
    }
  const w = Math.floor(width / 2),
    h = Math.floor(height / 2)
  const lo = new Float32Array(w * h)
  const weights = [1, 5, 5, 1]
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      let sum = 0
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++)
          sum += weights[i] * weights[j] * hi[(2 * y + j - 1) * width + 2 * x + i - 1]
      lo[y * w + x] = sum / 144
    }
  const p = new Float64Array(columns)
  for (let y = 3; y < h - 3; y += stride)
    for (let x = 3; x < w - 3; x += stride) {
      const centre = lo[y * w + x]
      for (let i = 0; i < taps; i++) p[i] = lo[(y - 2 + Math.floor(i / 5)) * w + x - 2 + (i % 5)] - centre
      for (let s = 0; s < outputs; s++)
        p[taps + s] = hi[(2 * y + (s >> 1)) * width + 2 * x + (s & 1)] - centre
      visit(p, edgeClass(p))
    }
}

export async function fit(files: string[]) {
  // One ridge regression per class. Accumulate XᵀX and XᵀY together and
  // solve in double precision. The diagonal penalty keeps small groups stable.
  const groups = Array.from({ length: classes }, () =>
    Array.from({ length: taps }, (_, i) => {
      const row = new Float64Array(columns)
      row[i] = 0.025
      return row
    }),
  )
  for (const file of files)
    await examples(file, 2, (p, index) => {
      const rows = groups[index]
      for (let i = 0; i < taps; i++) {
        const row = rows[i]
        for (let j = 0; j < columns; j++) row[j] += p[i] * p[j]
      }
    })
  const coeff = new Float32Array(classes * taps * outputs)
  for (const [index, rows] of groups.entries()) {
    for (let i = 0; i < taps; i++) {
      const pivot = rows[i],
        scale = pivot[i]
      for (let k = i; k < columns; k++) pivot[k] /= scale
      for (const row of rows) {
        if (row === pivot) continue
        const gain = row[i]
        for (let k = i; k < columns; k++) row[k] -= gain * pivot[k]
      }
    }
    rows.forEach((row, i) => coeff.set(row.subarray(taps), (index * taps + i) * outputs))
  }
  return coeff
}

export function estimate(p: Float64Array, index: number, phase: number, coeff: Float32Array) {
  let lo = 0,
    hi = 0,
    sum = 0
  for (let i = 0; i < taps; i++) {
    sum += p[i] * coeff[(index * taps + i) * outputs + phase]
    if (i >= 6 && i <= 18 && i % 5 !== 0 && i % 5 !== 4) {
      lo = Math.min(lo, p[i])
      hi = Math.max(hi, p[i])
    }
  }
  const margin = 0.08 * (hi - lo)
  return Math.max(lo - margin, Math.min(hi + margin, sum))
}
