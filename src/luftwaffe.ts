import { sheet } from './paint'

type Sheet = ReturnType<typeof sheet>
export const rlm = {
  black: '#171b1a',
  white: '#f2f1e6',
  yellow: '#e8c425',
  green70: '#1c2823',
  green71: '#394538',
  grey02: '#818373',
  blue65: '#93b7c3',
  grey74: '#59625f',
  grey75: '#77767a',
  blue76: '#b2c5c8',
}

// 1939-41 Balkenkreuz: black arms with white flanks along their sides and
// a fine black edge, never across the arm ends.
export function balkenkreuz(p: Sheet, x: number, y: number, d: number) {
  const { rect, c } = p
  c.save()
  c.translate(x, y)
  c.scale(d, d)
  for (const [color, size, width] of [
    [rlm.black, 1, 0.418],
    [rlm.white, 1.002, 0.355],
    [rlm.black, 1.005, 0.183],
  ] as const) {
    rect(color, -size / 2, -width / 2, size, width)
    rect(color, -width / 2, -size / 2, width, size)
  }
  c.restore()
}

// Fin Hakenkreuz on a five-unit grid, standing on one point, with a white
// border and a fine black edge. A sheet seen from the starboard side is
// mirrored, so it is drawn mirrored there and reads the same from both sides.
export function hakenkreuz(p: Sheet, x: number, y: number, size: number, mirror: boolean) {
  const { rect, c } = p
  const arms = [
    [-0.5, -2.5, 1, 5],
    [-2.5, -0.5, 5, 1],
    [0.5, -2.5, 2, 1],
    [1.5, 0.5, 1, 2],
    [-2.5, 1.5, 2, 1],
    [-2.5, -2.5, 1, 2],
  ]
  c.save()
  c.translate(x, y)
  c.scale(mirror ? -size / 5 : size / 5, size / 5)
  c.rotate(Math.PI / 4)
  for (const [color, grow] of [
    [rlm.black, 0.46],
    [rlm.white, 0.4],
    [rlm.black, 0],
  ] as const)
    for (const [ax, ay, w, h] of arms) rect(color, ax - grow, ay - grow, w + 2 * grow, h + 2 * grow)
  c.restore()
}

// Soft sprayed blotches over the light side colour.
export function mottle(p: Sheet, count: number, place: () => [number, number, number], colors: string[]) {
  p.layer('base', () => {
    for (let i = 0; i < count; i++) {
      const [x, y, r] = place()
      const color = colors[i % colors.length]
      p.stain(x, y, r * (0.8 + 0.5 * p.random()), r * (0.6 + 0.4 * p.random()), color)
      p.stain(x + r * 0.3, y - r * 0.2, r * 0.6, r * 0.5, color)
    }
  })
}

// Matt Luftwaffe lacquer with a faint sheen.
export function luftwaffeFinish(p: Sheet, oxidation = 0.8) {
  const m = p.finish(oxidation)
  m.roughness = 1
  m.clearcoat = 0.06
  m.clearcoatRoughness = 0.46
  return m
}

// RLM 70 spinner with its two halves and the rear fastener ring.
export function spinner70(length = 0.48, whiteSector = false) {
  const p = sheet(length, 1, 700, 70)
  const { rect, line, rivets, wear, stain, random } = p
  rect(rlm.green70, 0, 0, length, 1)
  if (whiteSector) rect(rlm.white, 0, 7 / 12, length * 0.42, 1 / 3)
  for (const v of [0, 0.5, 1]) line('#0b0f0d90', 0, v, length, v, 0.003)
  rivets(length - 0.014, 0.01, length - 0.014, 0.99, 0.06, 0.003)
  for (let i = 0; i < 140; i++) {
    stain(random() * length, random(), 0.003 + 0.03 * random(), 0.03 + 0.15 * random(), '#5a5a4a14')
    wear(random() ** 2 * length * 0.5, random(), 0.4)
  }
  return luftwaffeFinish(p, 0.4)
}

// Electrically adjusted VDM blade in RLM 70 with the maker's transfer
// near the root and the blade data stencilled below it.
export function vdmBlade() {
  const p = sheet(1.3, 0.64, 760, 9112)
  const { c, rect, line, text, wear, random } = p
  rect(rlm.green70, 0, 0, 1.3, 0.64)
  for (const v of [0.004, 0.319, 0.635]) {
    line('#9c9a8466', 0.1, v, 1.3, v, 0.004)
    for (let i = 0; i < 70; i++) wear(0.2 + random() * 1.1, v + (random() - 0.5) * 0.04, 0.5)
  }
  c.save()
  c.translate(0.24, 0.48)
  c.rotate(-Math.PI / 2)
  c.beginPath()
  c.ellipse(0, 0, 0.034, 0.02, 0, 0, Math.PI * 2)
  c.fillStyle = '#d8d3c0'
  c.fill()
  text('VDM', 0, 0.006, 0.018, rlm.black)
  text('9-11207', 0, 0.04, 0.01, '#d8d3c0')
  c.restore()
  return luftwaffeFinish(p, 0.4)
}
