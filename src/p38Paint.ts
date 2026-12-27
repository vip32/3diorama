import type { sheet } from './paint'

export const od = '#59583b',
  gray = '#83878a',
  white = '#eeede3',
  blue = '#192942',
  yellow = '#efbd39'

// USAAF star and bars with the blue surround adopted in 1943. Radius is
// measured to the star points, with the blue edging an extra eighth.
export function starBars(p: ReturnType<typeof sheet>, x: number, y: number, r: number, angle = 0) {
  for (const [ctx, b, w] of [
    [p.c, blue, white],
    [p.metal, '#807718', '#807718'],
  ] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(r, r)
    ctx.fillStyle = b
    ctx.fillRect(-2.125, -0.434, 4.25, 0.75)
    ctx.beginPath()
    ctx.arc(0, 0, 1.125, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = w
    ctx.fillRect(-2, -0.309, 1.1, 0.5)
    ctx.fillRect(0.9, -0.309, 1.1, 0.5)
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = w
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        d = i % 2 ? 0.382 : 1
      ctx.lineTo(d * Math.sin(a), -d * Math.cos(a))
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}
