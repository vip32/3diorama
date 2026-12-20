import { MathUtils } from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { section } from './geometry'
import type { sheet } from './paint'

type Skin = ReturnType<typeof sheet>
// Metres along the airframe, transverse paint coordinate, half-width and opacity.
type Trail = [number, number, number, number][]
type Deposit = {
  kind?: 'gunResidue' | 'grime' | 'exhaustSoot' | 'walkwayWear'
  offset?: number
  colour?: [number, number, number]
  dulling?: number
  bounds?: [number, number, number, number]
  fade?: (x: number, v: number) => number
}

// Bake only the affected patch. Noise follows the flow of the deposit in
// aircraft coordinates so two different UV sheets can meet at the same streak.
export function deposit(p: Skin, side: number, path: Trail, options: Deposit = {}) {
  const { offset = 0, colour = [35, 32, 28], dulling = 134, fade } = options
  const [start, end, top, bottom] = options.bounds ?? [
    path[0][0],
    path.at(-1)![0],
    Math.min(...path.map(([, v, radius]) => v - radius * 1.2)),
    Math.max(...path.map(([, v, radius]) => v + radius * 1.2)),
  ]
  const height = bottom - top
  const layer = document.createElement('canvas')
  const scale = 360
  layer.width = Math.round((end - start) * scale)
  layer.height = Math.round(height * scale)
  const ctx = layer.getContext('2d')!
  const pixels = ctx.createImageData(layer.width, layer.height)
  const noise = new ImprovedNoise()
  for (let i = 0; i < layer.width; i++) {
    const x = start + (i + 0.5) / scale
    const [centre, width, coverage] = section(path, x)
    for (let j = 0; j < layer.height; j++) {
      const v = top + (j + 0.5) / scale
      const d = (v - centre) / width
      if (Math.abs(d) >= 1.2) continue
      const streak = noise.noise(x * 3, d * 7, side * 0.73)
      const wisps = noise.noise(x * 5, d * 28, side * 1.75)
      const fleck = noise.noise(x * 61, d * 54, side * 1.3)
      const edge = Math.abs(d) + 0.16 * streak + 0.1 * fleck
      const amount = coverage * (1 - MathUtils.smoothstep(edge, 0.09, 1)) * (fade ? fade(x, v) : 1)
      const k = (j * layer.width + i) * 4
      pixels.data[k] = colour[0]
      pixels.data[k + 1] = colour[1]
      pixels.data[k + 2] = colour[2]
      pixels.data[k + 3] = 255 * amount * (1 - 0.1 * streak + 0.18 * wisps - 0.11 * fleck)
    }
  }
  ctx.putImageData(pixels, 0, 0)
  p.layer(options.kind ?? 'exhaustSoot', () => {
    p.c.drawImage(layer, start - offset, top, end - start, height)
    // Screen green only to keep the engraved fasteners and bare-metal chips
    // intact while softening the reflected light on dry dust and soot.
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = `rgb(0,${dulling},0)`
    ctx.fillRect(0, 0, layer.width, layer.height)
    p.metal.save()
    p.metal.globalCompositeOperation = 'screen'
    p.metal.drawImage(layer, start - offset, top, end - start, height)
    p.metal.restore()
  })
}

// The first dark band sits on the collar. The residue widens briefly,
// then breaks into a thin tail on the wing.
export function gunResidue(p: Skin, side: number, x: number, z: number, width: number, density: number) {
  deposit(
    p,
    side,
    [
      [x - 0.055, z, width * 0.67, 0],
      [x, z, width * 0.82, density],
      [x + 0.095, z, width, density * 0.81],
      [x + 0.27, z, width * 1.15, density * 0.55],
      [x + 0.67, z, width * 1.27, density * 0.23],
      [x + 1.16, z, width * 1.4, 0],
    ],
    { kind: 'gunResidue', colour: [30, 26, 22] },
  )
}

// Short fluid tracks begin at the downstream edge of an opening. A few
// fine streaks survive beyond the diffuse deposit.
export function runback(p: Skin, x: number, v: number, length: number, width: number) {
  const { random, stain } = p
  const drift = (random() - 0.5) * width
  for (let i = 0; i < 32; i++) {
    const t = 0.036 + random() ** 2 * 0.54
    const radius = length * t * (0.28 + random() * 0.72)
    const y = v + drift * t + (random() - 0.5) * width * (0.6 + t)
    stain(x + length * t, y, radius, 0.001 + width * random() ** 2 * 0.48, i % 4 ? '#251c1439' : '#65442745')
  }
}

// Dust and scuffs collect in clusters where boots land. Keep some original
// paint between the worn spots, even on the more heavily used port walkway.
export function footTraffic(p: Skin, side: number, x: number, z: number, length: number, strength: number) {
  const { random, stain, wear } = p
  deposit(
    p,
    side,
    [
      [x, z, 0.1, 0],
      [x + length * 0.26, z - 0.025, 0.185, strength * 0.32],
      [x + length * 0.62, z, 0.22, strength * 0.23],
      [x + length * 0.9, z + 0.035, 0.151, strength * 0.31],
      [x + length, z + 0.04, 0.06, 0],
    ],
    { kind: 'walkwayWear', colour: [158, 136, 104], dulling: 178 },
  )
  p.layer('walkwayWear', () => {
    for (let i = 0; i < 34 * strength; i++) {
      const u = x + (0.09 + 0.85 * random()) * length
      const v = z + (random() - 0.5) * 0.27
      const r = 0.026 + 0.072 * random()
      stain(u, v, r * 1.6, r, i % 2 ? '#271e1522' : '#b79e7718')
      for (let j = 0; j < 19; j++) {
        const dx = (random() + random() - 1) * r * 1.6
        const dz = (random() + random() - 1) * r
        stain(
          u + dx,
          v + dz,
          0.004 + random() * 0.028,
          0.001 + random() * 0.012,
          j % 3 ? '#211e1751' : '#c3b19177',
        )
        wear(u + dx, v + dz, 0.15 + random() ** 2 * 0.89)
      }
    }
  })
}
