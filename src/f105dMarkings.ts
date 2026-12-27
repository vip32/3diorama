import type { sheet } from './paint'

type Sheet = ReturnType<typeof sheet>
const black = '#1c2026'
const white = '#efefe3'
const blue = '#192c47'
const red = '#b33128'
const gold = '#e5ac31'

// Apply a flush enamel mask to both the paint and physical maps. A black
// stencil across polished alloy should not pick up a mirror highlight.
export function coat(p: Sheet, fill: string, d: string, material = '#80671a') {
  const shape = new Path2D(d)
  p.c.fillStyle = fill
  p.c.fill(shape)
  p.metal.fillStyle = material
  p.metal.fill(shape)
}

// Vertical block strokes following USAF TO 1-1-4, Figs. A-3 and A-4.
// The same six-unit lettering is used on the nose, fin and wing faces.
const letters: Record<string, string> = {
  U: 'M0 0H1V4.7L1.3 5H2.7L3 4.7V0H4V5L3 6H1L0 5Z',
  S: 'M0 1L1 0H3L4 1V1.75H3V1.3L2.7 1H1.3L1 1.3V2.2L1.3 2.5H3L4 3.5V5L3 6H1L0 5V4.25H1V4.7L1.3 5H2.7L3 4.7V3.8L2.7 3.5H1L0 2.5Z',
  A: 'M0 6L1.45 0H2.55L4 6H2.97L2.68 4.7H1.32L1.03 6ZM1.52 3.75H2.48L2 1.57Z',
  I: 'M0 0H1V6H0Z',
  R: 'M0 0H3L4 1V2.6L3 3.6H2.67L4.1 6H2.9L1.53 3.6H1V6H0ZM1 1V2.6H2.7L3 2.3V1.3L2.7 1Z',
  F: 'M0 0H4V1H1V2.5H3.5V3.5H1V6H0Z',
  O: 'M0 1L1 0H3L4 1V5L3 6H1L0 5ZM1 1.3V4.7L1.3 5H2.7L3 4.7V1.3L2.7 1H1.3Z',
  C: 'M0 1L1 0H3L4 1V1.8H3V1.3L2.7 1H1.3L1 1.3V4.7L1.3 5H2.7L3 4.7V4.2H4V5L3 6H1L0 5Z',
  E: 'M0 0H4V1H1V2.5H3.5V3.5H1V5H4V6H0Z',
  H: 'M0 0H1V2.5H3V0H4V6H3V3.5H1V6H0Z',
  '2': 'M0 1L1 0H3L4 1V2.7L1 4.68V5H4V6H0V4.15L3 2.16V1.3L2.7 1H1.3L1 1.3V2H0Z',
  '3': 'M0 1L1 0H3L4 1V2.3L3.3 3L4 3.7V5L3 6H1L0 5V4.25H1V4.7L1.3 5H2.7L3 4.7V3.8L2.7 3.5H1.5V2.5H2.7L3 2.2V1.3L2.7 1H1.3L1 1.3V1.75H0Z',
  '4': 'M2.5 0H3.5V3.65H4.2V4.65H3.5V6H2.5V4.65H0V3.65ZM1.1 3.65H2.5V1.6Z',
  '.': 'M0 5H1V6H0Z',
  '-': 'M0 2.5H2.6V3.5H0Z',
}

export function code(
  p: Sheet,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  flip: boolean,
  angle = 0,
) {
  const cells = Array.from(label, (l) => (l === '.' || l === 'I' ? 1 : l === '-' ? 2.6 : l === ' ' ? 2 : 4))
  const span = cells.reduce<number>((n, len) => n + len + 1, -1)
  for (const [ctx, ink] of [
    [p.c, black],
    [p.metal, '#807512'],
  ] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale((flip ? -w : w) / span, h / 6)
    ctx.translate(-span / 2, -3)
    ctx.fillStyle = ink
    for (let i = 0; i < cells.length; i++) {
      if (label[i] !== ' ') ctx.fill(new Path2D(letters[label[i]]), 'evenodd')
      ctx.translate(cells[i] + 1, 0)
    }
    ctx.restore()
  }
}

// Post-1947 star and bars. The bar is half a radius tall, bordered by a
// 1/8-radius blue edge. Its upper edge meets the arms of the star.
export function star(p: Sheet, x: number, y: number, r: number, angle = 0) {
  const top = -Math.cos((2 * Math.PI) / 5)
  for (const [ctx, b, w, t] of [
    [p.c, blue, white, red],
    [p.metal, '#806318', '#806318', '#806318'],
  ] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(r, r)
    ctx.fillStyle = b
    ctx.fillRect(-2.125, top - 0.125, 4.25, 0.75)
    ctx.fillStyle = w
    ctx.fillRect(-2, top, 4, 0.5)
    ctx.fillStyle = t
    ctx.fillRect(-2, top + 1 / 6, 4, 1 / 6)
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.arc(0, 0, 1.125, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = w
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = i * 0.8 * Math.PI
      ctx.lineTo(Math.sin(a), -Math.cos(a))
    }
    ctx.fill()
    ctx.restore()
  }
}

// TAC badge on 62-4234. The bolt follows the fin sweep on both faces.
// Keep the sword upright with its gold wings, hilt and ribbon.
export function tacticalAirCommand(p: Sheet, x: number, y: number) {
  for (const ctx of [p.c, p.metal]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(0.00094, 0.00094)
  }
  coat(
    p,
    white,
    'M-497 583L-295 262L-310 266L-224 107L188 -175L274 -347L293 -339L479 -552L360 -288L375 -297L274 -124L-117 185L-192 344L-209 334Z',
  )
  coat(
    p,
    '#bd551d',
    'M-444 522L-260 246L-280 247L-175 102L198 -152L279 -321L293 -321L442 -504L330 -281L352 -281L251 -136L-133 168L-199 314L-212 311Z',
  )
  coat(
    p,
    gold,
    'M-422 497L-249 238L-270 237L-166 108L204 -142L285 -313L294 -310L420 -468L316 -267L331 -273L246 -139L-133 154L-204 302L-212 298Z',
  )
  const shield = 'M-185 -150Q0 -199 185 -150C129 -59 251 70 0 154C-251 70 -129 -59 -185 -150Z'
  coat(p, white, shield)
  for (const ctx of [p.c, p.metal]) ctx.scale(0.935, 0.935)
  coat(p, gold, shield)
  for (const ctx of [p.c, p.metal]) ctx.scale(0.935, 0.935)
  coat(p, blue, shield)
  coat(
    p,
    red,
    'M-151 29L-130 1L-101 25L-74 0L-36 23L0 5L35 25L74 0L106 24L131 1L151 29Q129 110 0 154Q-129 110 -151 29Z',
  )
  for (const sign of [-1, 1]) {
    for (const ctx of [p.c, p.metal]) ctx.scale(sign, 1)
    coat(
      p,
      gold,
      'M10 59L20 -16L57 -31L124 -123Q130 -100 82 -49L119 -90Q120 -67 77 -32L111 -60Q111 -38 71 -16L100 -34Q97 -13 62 -1L88 -11Q78 12 54 15L65 14L21 45Z',
    )
    for (const ctx of [p.c, p.metal]) ctx.scale(sign, 1)
  }
  coat(p, white, 'M-4 -141H4V-90H25V-83H10V88L0 115L-10 88V-83H-25V-90H-4Z')
  coat(p, white, 'M-209 65Q0 190 209 65L204 114Q0 234 -204 114Z')
  coat(p, gold, 'M-204 74Q0 196 204 74L201 110Q0 222 -201 110Z')
  for (const ctx of [p.c, p.metal]) ctx.restore()
}
