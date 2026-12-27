// Run from the repository root with node --import tsx tools/plates.ts.
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { format, resolveConfig } from 'prettier'
import { writeFile } from 'node:fs/promises'
import type { Model } from '../src/models'

type Terrain = Model['terrain']
// File, repeated sectors, active width, horizon row. Ignore the sky and
// margins during colour sampling. Never infer sun intensity from clipped sky.
const plates: Record<Terrain, [string, number, number, number]> = {
  channel: ['channel.png', 4, 0.858, 0.392],
  river: ['stalingrad.png', 7, 0.89, 0.127],
  steppe: ['salient.png', 8, 0.9, 0.022],
  jungle: ['vietnam.webp', 6, 0.89, 0.048],
  delta: ['delta.webp', 6, 0.89, 0.048],
  barbarossa: ['barbarossa.webp', 6, 0.89, 0.048],
  kanal: ['kanal.webp', 6, 0.89, 0.048],
  oslofjord: ['oslofjord.webp', 6, 0.89, 0.047],
  rhine: ['rhine.webp', 6, 0.89, 0.025],
  weser: ['weser.webp', 6, 0.89, 0.048],
  dongnai: ['dongnai.webp', 6, 0.89, 0.048],
  tonkin: ['tonkin.webp', 6, 0.89, 0.048],
  karst: ['karst.webp', 6, 0.89, 0.048],
  tayninh: ['tayninh.webp', 6, 0.89, 0.107],
  vamco: ['vamco.webp', 6, 0.89, 0.036],
  coral: ['coral.webp', 6, 0.89, 0.034],
  yankee: ['yankee.webp', 6, 0.89, 0.048],
  dunkirk: ['dunkirk.webp', 6, 0.89, 0.048],
}

const round = (v: number) => Number(v.toFixed(5))
function quantile(values: number[], q: number) {
  return values.sort((a, b) => a - b)[Math.floor(q * values.length)]
}
function illuminant(pixels: number[][]) {
  if (pixels.length < 30) throw Error('Insufficient neutral samples')
  const rgb = [0, 1, 2].map((i) =>
    quantile(
      pixels.map((p) => p[i]),
      0.5,
    ),
  )
  const mean = (rgb[0] + rgb[1] + rgb[2]) / 3
  return rgb.map((v) => round(v / mean))
}

const output = [
  '// Generated from the oblique plates by tools/plates.ts. Chroma is in linear RGB.',
  'import type { Model } from "./models"',
  'export const plateLooks = {',
]
for (const [terrain, [file, sectors, widthUsed, horizon]] of Object.entries(plates)) {
  const image = await loadImage('assets/' + file)
  const { width: w, height: h } = image
  const ctx = createCanvas(w, h).getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, w, h).data
  function luma(x: number, y: number) {
    const i = 4 * (x + y * w)
    return (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
  }
  const pixels: number[][] = [],
    noise: number[] = [],
    values: number[] = []
  // The carrier and wake are the only neutral features on the Gulf plate.
  const step = terrain === 'tonkin' ? 1 : 2
  // In the open-water patrol view only the distant headland has neutral tones.
  const start = Math.ceil((horizon + 0.09) * h)
  for (let y = terrain === 'yankee' ? Math.ceil(0.074 * h) : start; y < h * 0.92; y += step)
    for (let x = Math.ceil(w * 0.12); x < w * 0.88; x += step) {
      const i = 4 * (x + y * w)
      const rgb = [data[i], data[i + 1], data[i + 2]]
      const lo = Math.min(...rgb),
        hi = Math.max(...rgb)
      if (lo < 25 || hi > 244) continue
      const l = luma(x, y)
      if (hi - lo < 0.15 * hi) pixels.push([...rgb.map((v) => (v / 255) ** 2.2), l])
      if (y < start) continue
      values.push(l)
      const neighbours = [luma(x - 1, y), luma(x + 1, y), luma(x, y + 1), luma(x, y - 1)]
      if (Math.max(...neighbours) - Math.min(...neighbours) < 0.024)
        noise.push(Math.abs(l - neighbours.reduce((a, b) => a + b) / 4))
    }
  const neutral = pixels.map((p) => p[3])
  const low = quantile(neutral, 0.25),
    high = quantile(neutral, 0.8)
  const look = {
    sun: illuminant(pixels.filter((p) => p[3] >= high)),
    shade: illuminant(pixels.filter((p) => p[3] <= low)),
    mid: round(quantile(values, 0.5)),
    shoulder: round(quantile(values, 0.95)),
    noise: round((quantile(noise, 0.5) * 1.4826) / Math.sqrt(1.25)),
    pxPerDegree: round((w * widthUsed * sectors) / 360),
  }
  output.push(terrain + ':' + JSON.stringify(look) + ',')
}
output.push(
  '} satisfies Record<Model["terrain"], {sun:number[];shade:number[];mid:number;shoulder:number;noise:number;pxPerDegree:number}>',
)
const filepath = 'src/plateLooks.ts'
await writeFile(filepath, await format(output.join('\n'), { ...(await resolveConfig(filepath)), filepath }))
