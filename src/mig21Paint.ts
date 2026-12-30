import { sheet } from './paint'
import { deposit, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const red = '#b3271f',
  yellow = '#f0c42c',
  ink = '#222523'

// The paint coordinates on each side run aft from the cone tip. The
// spine and belly unwrap beyond the side elevation at the centreline.
export function bodyUV(x: number, y: number, z: number): [number, number] {
  const edge = Math.min(1, Math.max(0, (Math.abs(y) - 0.25) * 2.5))
  const across = (Math.abs(z) - 0.6) * edge * (y > 0 ? 0.8 : -1)
  return [x / 13.2, (1.7 - y + across) / 3]
}

// Unpainted alloy. Individual skins differ slightly in tone and polish,
// so the reflections break at the joints rather than across one sheet.
export function bare(p: Sheet, w: number, h: number) {
  p.rect('#b5b7b3', 0, 0, w, h)
  p.metal.fillStyle = '#8252c8'
  p.metal.fillRect(0, 0, w, h)
}
export function skins(p: Sheet, xs: number[], ys: number[]) {
  p.profile.panels(xs, ys)
  const tones = ['#c7c8c31c', '#9b9f9f24', '#c9c2ae1a', '#a2a9b221', '#00000000']
  const polish = ['#7d46d860', '#8a68ac58', '#8452c040', '#8a5cb070']
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const [x, y, w, h] = [xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]]
      p.rect(tones[Math.floor(p.random() * tones.length)], x, y, w, h)
      p.metal.fillStyle = polish[Math.floor(p.random() * polish.length)]
      p.metal.fillRect(x, y, w, h)
      // Faint rolling marks along the length of each sheet.
      for (let k = 0; k < w * h * 90; k++) {
        const u = x + p.random() * w,
          v = y + p.random() * h
        p.line(k % 2 ? '#1a1a1712' : '#f2efe414', u, v, Math.min(x + w, u + 0.1 + p.random() * 0.5), v, 0.002)
      }
    }
}
// The shared joints and rivets mark painted grooves as bare metal, which
// would turn every seam on unpainted alloy into a matt stripe. These keep
// the metalness and show only a fine dark seam with a brighter lapped edge.
function groove(p: Sheet, color: string, x: number, y: number, u: number, v: number, t: number) {
  p.metal.strokeStyle = color
  p.metal.lineWidth = t
  p.metal.beginPath()
  p.metal.moveTo(x, y)
  p.metal.lineTo(u, v)
  p.metal.stroke()
}
export function studs(p: Sheet, x: number, y: number, u: number, v: number, pitch = 0.04, r = 0.0035) {
  const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / pitch))
  for (let i = 0; i <= n; i++) {
    const px = x + ((u - x) * i) / n,
      py = y + ((v - y) * i) / n
    p.profile.fastener(px, py, r)
    p.metal.fillStyle = '#7458c4'
    p.metal.beginPath()
    p.metal.arc(px, py, r * 1.3, 0, Math.PI * 2)
    p.metal.fill()
    p.disk('#1d202230', px, py, r)
    p.disk('#efede226', px - r * 0.2, py - r * 0.2, r * 0.5)
  }
}
export function seam(p: Sheet, x: number, y: number, u: number, v: number, t = 0.004) {
  const across = Math.abs(v - y) > Math.abs(u - x)
  const dx = across ? 0.01 : 0,
    dy = across ? 0 : 0.01
  groove(p, '#7652c82c', x, y, u, v, 0.05)
  groove(p, '#5a4cc8', x, y, u, v, t * 1.5)
  groove(p, '#9a56c8', x + dx * 0.35, y + dy * 0.35, u + dx * 0.35, v + dy * 0.35, 0.0025)
  p.line('#1b1d1f60', x, y, u, v, t * 0.9)
  p.line('#f6f2e628', x + dx * 0.25, y + dy * 0.25, u + dx * 0.25, v + dy * 0.25, t * 0.6)
  if (t < 0.009) studs(p, x - dx, y - dy, u - dx, v - dy)
}
// A flush access panel in bare metal, with its fastener ring.
export function hatch(p: Sheet, x: number, y: number, w: number, h: number) {
  p.c.beginPath()
  p.profile.cover(x, y, w, h)
  p.c.roundRect(x, y, w, h, 0.015)
  p.c.lineWidth = 0.004
  p.c.strokeStyle = '#1a1c1e90'
  p.c.stroke()
  p.c.fillStyle = p.random() > 0.5 ? '#2023200f' : '#fffdf414'
  p.c.fill()
  p.metal.beginPath()
  p.metal.roundRect(x, y, w, h, 0.015)
  p.metal.lineWidth = 0.006
  p.metal.strokeStyle = '#5a4cc8'
  p.metal.stroke()
  studs(p, x + 0.015, y + 0.012, x + w - 0.015, y + 0.012, 0.05)
  studs(p, x + 0.015, y + h - 0.012, x + w - 0.015, y + h - 0.012, 0.05)
}

// Vietnam People's Air Force insignia: a yellow star on a red disc in a
// yellow ring, with yellow-edged red bars.
function insignia(p: Sheet, x: number, y: number, r: number, angle = 0) {
  const { c, rect, disk } = p
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, r)
  rect(yellow, -2.5, -0.42, 5, 0.84)
  rect(red, -2.42, -0.34, 4.84, 0.68)
  disk(yellow, 0, 0, 1.12)
  disk(red, 0, 0, 1)
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const t = (i * Math.PI) / 5,
      s = i % 2 ? 0.33 : 0.82
    c.lineTo(s * Math.sin(t), -s * Math.cos(t))
  }
  c.fillStyle = yellow
  c.fill()
  c.restore()
  p.metal.save()
  p.metal.translate(x, y)
  p.metal.rotate(angle)
  p.metal.fillStyle = '#80681a'
  p.metal.fillRect(-2.5 * r, -0.42 * r, 5 * r, 0.84 * r)
  p.metal.beginPath()
  p.metal.arc(0, 0, 1.12 * r, 0, Math.PI * 2)
  p.metal.fill()
  p.metal.restore()
}

function frames(p: Sheet, xs: number[], top: number, bottom: number, t = 0.005) {
  for (const x of xs) seam(p, x, top, x, bottom, t)
}

// The port photograph puts the stencil centre 14% of the body length
// behind the lip. Draw its narrow, interrupted figures on both paint maps.
function tacticalNumber(p: Sheet, flip: boolean) {
  const four = 'M47 0H63V65H71V80H63V100H46V80H31V65H46V26L21 65H26V80H2V66Z'
  const two =
    'M29 0V16Q17 17 17 31H0Q1 2 29 0 M34 0Q63 1 63 29Q63 45 45 56L30 66L21 53L36 42Q46 35 46 28Q46 17 34 16Z M17 56L26 69Q18 76 18 84H63V100H0Q0 68 17 56Z'
  const eight =
    'M30 0V15Q17 17 17 29Q17 39 30 42V56Q16 59 16 72Q16 84 30 85V100Q0 98 0 73Q0 56 13 49Q1 41 1 28Q1 3 30 0Z M35 0Q64 2 64 28Q64 42 52 49Q65 56 65 73Q65 98 35 100V85Q49 84 49 72Q49 59 35 56V42Q48 39 48 29Q48 17 35 15Z'
  for (const ctx of [p.c, p.metal]) {
    ctx.save()
    ctx.translate(2.71, 1.495)
    ctx.scale(flip ? -0.00431 : 0.00431, 0.00445)
    ctx.translate(-153, 0)
    ctx.fillStyle = ctx === p.c ? red : '#80681a'
    for (const [x, glyph] of [
      [0, four],
      [83, two],
      [162, two],
      [241, eight],
    ] as const) {
      ctx.save()
      ctx.translate(x, 0)
      ctx.fill(new Path2D(glyph))
      ctx.restore()
    }
    ctx.restore()
  }
}

export function migBody(s: number) {
  const p = sheet(13.2, 3, 250, 1966 + s)
  const { rect, text, stain, random, line, path } = p
  const flip = s < 0
  bare(p, 13.2, 3)
  // The nose, centre fuselage and tail section each have their own skin layout.
  const bays: [number[], number[]][] = [
    [
      [1.03, 1.6, 2.25, 2.93],
      [0, 0.72, 1.32, 2.12, 3],
    ],
    [
      [2.93, 3.6, 4.6, 5.15, 5.7, 6.3, 6.9, 7.5, 8.1, 8.7, 9.3, 10.05],
      [0, 0.55, 0.97, 1.4, 1.88, 2.34, 3],
    ],
    [
      [10.05, 10.7, 11.35, 11.95, 13.1],
      [0, 0.78, 1.5, 2.22, 3],
    ],
  ]
  for (const [xs, ys] of bays) {
    skins(p, xs, ys)
    frames(p, xs, 0, 3)
    for (const y of ys.slice(1, -1)) seam(p, xs[0], y, xs.at(-1)!, y, 0.005)
  }
  p.profile.bruises(2, 0.46, 9.89, 2.1, 83)
  // Main production break ahead of the afterburner and the heat-tinted tail.
  seam(p, 10.05, 0, 10.05, 3, 0.012)
  studs(p, 10.08, 0, 10.08, 3, 0.03, 0.005)
  const heat = p.c.createLinearGradient(11.6, 0, 13.05, 0)
  heat.addColorStop(0, '#5b4a3a00')
  heat.addColorStop(0.35, '#6b5a4a55')
  heat.addColorStop(0.75, '#4a4550a0')
  heat.addColorStop(1, '#3a332ec8')
  p.c.fillStyle = heat
  p.c.fillRect(11.6, 0, 1.5, 3)
  for (let i = 0; i < 60; i++) {
    const x = 11.8 + random() * 1.2
    stain(x, random() * 3, 0.2 + random() * 0.5, 0.02 + random() * 0.08, i % 2 ? '#3d2b2240' : '#5c6a7a30')
  }
  // Hatches, the brake chute door and the airbrakes under the nose.
  for (const [x, y, w, h] of [
    [1.7, 0.98, 0.42, 0.3],
    [2.35, 1.0, 0.36, 0.26],
    [3.05, 1.42, 0.4, 0.34],
    [5.25, 0.98, 0.38, 0.3],
    [5.8, 1.45, 0.42, 0.3],
    [6.4, 0.6, 0.4, 0.28],
    [7.6, 1.42, 0.46, 0.34],
    [8.2, 0.98, 0.36, 0.3],
    [9.4, 1.45, 0.5, 0.32],
    [10.75, 1.0, 0.45, 0.28],
    [11.4, 1.42, 0.4, 0.3],
  ])
    hatch(p, x, y, w, h)
  if (s > 0) hatch(p, 9.98, 1.98, 0.52, 0.26)
  hatch(p, 4.4, 2.32, 0.7, 0.4)
  for (const x of [1.9, 6.2, 8.4]) {
    for (let i = 0; i < 7; i++) line('#141615d0', x + i * 0.022, 1.92, x + i * 0.022 - 0.01, 2.04, 0.011)
    runback(p, x + 0.08, 2.05, 0.6, 0.06)
  }
  // Fuel filler and grounding stencils on the spine, small Russian notes.
  p.disk('#2a2c2a', 6.6, 0.18, 0.06)
  p.disk('#b8b9b4', 6.6, 0.18, 0.05)
  text('ЗАПРАВКА', 6.6, 0.32, 0.028, ink, 0.8, flip)
  text('НЕ СТАНОВИТЬСЯ', 5.6, 0.66, 0.026, ink, 0.8, flip)
  text('ЗАЗЕМЛЕНИЕ', 9.0, 2.2, 0.024, ink, 0.8, flip)
  text('ВОЗДУХ', 2.42, 2.015, 0.026, ink, 0.8, flip)
  // Ejection seat warning triangle under the windscreen.
  path('#f3eee2', `M${3.3 - 0.1} 1.08 h.2 l-.1 .17Z`)
  path(red, `M${3.3 - 0.08} 1.09 h.16 l-.08 .14Z`)
  text('ОПАСНО', 3.3, 1.3, 0.022, red, 0.8, flip)
  // Red tactical number on the nose and the national insignia aft.
  tacticalNumber(p, flip)
  insignia(p, 11.05, 1.6, 0.2)
  // Intake lip and the front frame rubbed bright by covers.
  rect('#cfd0cb30', 1.03, 0, 0.12, 3)
  p.metal.fillStyle = '#7a3ce0'
  p.metal.fillRect(1.03, 0, 0.06, 3)
  // Exhaust carbon is light; hydraulic and fuel streaks run under the belly.
  deposit(p, s, [
    [12.2, 1.6, 0.4, 0],
    [12.6, 1.6, 0.6, 0.18],
    [13.1, 1.6, 0.8, 0.32],
  ])
  for (const x of [2.5, 4.9, 6.9, 8.7, 10.4]) runback(p, x, 2.4, 0.9, 0.12)
  for (let i = 0; i < 90; i++) {
    const x = 1.2 + random() * 11.6
    stain(x, 0.4 + random() * 2.5, 0.5 * random(), 0.006 + 0.04 * random(), '#2a1f1420')
  }
  return p.finish(0.2)
}

export function migWing(s: number, upper: boolean) {
  // X is measured aft of station 4.8, Z out from the aircraft centreline.
  const p = sheet(5.3, 3.6, 300, 2111 + s + (upper ? 0 : 4))
  const { text, random, stain } = p
  const joint = (x: number, y: number, u: number, v: number, t: number) => seam(p, x, y, u, v, t)
  const flip = s < 0
  bare(p, 5.3, 3.6)
  const zs = [0.55, 0.95, 1.4, 1.93, 2.4, 2.9, 3.6]
  skins(p, [0, 1.2, 2.2, 3.1, 3.9, 4.71, 5.3], zs)
  p.profile.knocks((z) => 1.5396 * z - 0.77, 0.6, 3.43, 14)
  // Spars run parallel to the trailing edge; ribs follow the airflow.
  for (const x of [2.2, 3.1, 3.9]) joint(x, 0.6, x, 3.4 - (3.9 - x) * 0.6, 0.005)
  for (const z of zs.slice(1, -1)) {
    const x = 4.03 + 1.5396 * z - 4.8
    joint(x + 0.05, z, 5.2, z, 0.005)
  }
  joint(0.1, 0.6, 4.75, 3.58, 0.006)
  // Flap and aileron with their hinge lines and actuator fairings.
  joint(4.71, 0.62, 4.71, 1.9, 0.012)
  joint(4.71, 0.62, 5.21, 0.62, 0.01)
  joint(4.71, 1.9, 5.21, 1.9, 0.01)
  const aileron = (z: number) => 5.21 - (0.59 - ((z - 1.97) / 1.21) * 0.25)
  joint(aileron(1.97), 1.97, aileron(3.18), 3.18, 0.012)
  joint(aileron(1.97), 1.97, 5.21, 1.97, 0.01)
  joint(aileron(3.18), 3.18, 5.21, 3.18, 0.01)
  studs(p, 4.69, 0.65, 4.69, 1.88, 0.03, 0.004)
  // At the outer bar end (3.105 m) the swept leading edge is at
  // station 8.81. Keep both forward corners well inside that outline.
  insignia(p, 4.28, 2.48, 0.25, -Math.PI / 2)
  if (upper) {
    for (const z of [1.1, 2.2, 3.0]) {
      text('НЕ СТАНОВИТЬСЯ', 3.6, z, 0.03, ink, 0.8, flip)
      runback(p, 4.1, z + 0.05, 0.6, 0.05)
    }
  } else {
    // Gear doors are in the fuselage; the lower wing carries fuel tank covers.
    for (const [x, z] of [
      [1.6, 0.9],
      [2.6, 1.3],
      [3.3, 2.1],
    ])
      hatch(p, x, z, 0.5, 0.3)
    for (let i = 0; i < 14; i++) runback(p, 1.5 + random() * 2.5, 0.8 + random() * 2, 1.1, 0.05)
  }
  for (let i = 0; i < 50; i++)
    stain(0.5 + random() * 4.5, 0.6 + random() * 2.8, random() * 0.4, 0.01 + random() * 0.03, '#251c1225')
  return p.finish(0.2)
}

export function migKeel(s: number) {
  const p = sheet(3, 0.5, 400, 4218 + s)
  bare(p, 3, 0.5)
  skins(p, [0, 0.88, 1.86, 3], [0, 0.135, 0.5])
  seam(p, 0, 0.135, 3, 0.135)
  seam(p, 0.88, 0.135, 0.88, 0.5)
  studs(p, 0.183, 0.139, 0.596, 0.443)
  studs(p, 2.542, 0.139, 1.287, 0.425)
  return p.finish(0.2)
}

export function migFin(s: number) {
  // X aft of station 8.6, Y down from 2.4 m above the intake axis.
  const p = sheet(5.8, 2, 300, 2441 + s)
  const { text, rect } = p
  const joint = (x: number, y: number, u: number, v: number, t: number) => seam(p, x, y, u, v, t)
  bare(p, 5.8, 2)
  const xs = [0, 2.1, 3.0, 3.8, 4.55, 5.8]
  skins(p, xs, [0, 0.45, 0.95, 1.45, 2])
  for (const y of [0.45, 0.95, 1.45]) joint(0, y, 5.8, y, 0.005)
  for (const x of [2.1, 3.0, 3.8]) joint(x, 0.05, x - 0.8, 2, 0.005)
  // Rudder outline: the hinge line follows the trailing edge sweep.
  joint(4.55, 0.35, 4.0, 1.95, 0.012)
  joint(4.55, 0.35, 5.6, 0.35, 0.01)
  rect('#4a4e4a30', 5.15, 1.6, 0.5, 0.35)
  text('НЕ ТРОГАТЬ', 4.9, 1.2, 0.024, ink, 0.8, s < 0)
  return p.finish(0.2)
}

export function migTail(upper: boolean) {
  const p = sheet(3.4, 1.9, 320, upper ? 345 : 349)
  bare(p, 3.4, 1.9)
  skins(p, [0, 1.2, 2.2, 3.4], [0, 0.9, 1.4, 1.9])
  for (const z of [0.9, 1.4]) seam(p, 0.2 + 1.6 * (z - 0.45), z, 3.3, z, 0.005)
  seam(p, 0.4, 0.55, 2.5, 1.84, 0.006)
  // Heat from the nozzle reaches the inboard trailing edge.
  deposit(p, upper ? 1 : -1, [
    [1.6, 0.6, 0.25, 0],
    [2.2, 0.62, 0.3, 0.35],
    [3.3, 0.7, 0.35, 0.25],
  ])
  return p.finish(0.2)
}
