import { sheet } from './paint'
import { od, gray, white, yellow, starBars } from './p38Paint'
import { end, sheetHeight, crownV, keelV, sideV, rudderTab } from './p38BoomShape'
import { deposit, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const black = '#1f201f'
const range = (start: number, end: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => start + ((end - start) * i) / count)

// EagleCals EC#188 shows shark teeth on both sides of each Allison
// nacelle, below a dark brow. Lay out the jaws on the developed skin.
function jaw(p: Sheet) {
  const { c } = p
  const x = (u: number) => 1.916 + 0.865 * u
  const top = (u: number) => sideV(x(u), -0.304 - 0.084 * u + 0.036 * Math.sin(Math.PI * u))
  const bottom = (u: number) => top(u) + 0.468 * (1 - u ** 1.65)
  const us = range(0, 1, 38)
  const mouth = new Path2D()
  for (const u of us) mouth.lineTo(x(u), top(u))
  for (const u of us.reverse()) mouth.lineTo(x(u), bottom(u))
  mouth.closePath()
  c.save()
  c.clip(mouth)
  p.rect('#a73428', 1.85, 1.1, 1.05, 1)
  c.beginPath()
  for (const u of range(0, 0.944, 37)) c.lineTo(x(u), top(u) + 0.016)
  for (const u of range(0.944, 0, 37)) c.lineTo(x(u), bottom(u) - 0.022)
  c.closePath()
  c.fillStyle = '#252022'
  c.fill()
  c.fillStyle = white
  for (const down of [true, false]) {
    for (let k = 0; k < 8; k++) {
      const u = (k + (down ? 0 : -0.5)) / 8.5
      const midpoint = u + 0.053
      const gum = down ? top : bottom
      const sign = down ? 1 : -1
      c.beginPath()
      c.moveTo(x(u), gum(u) + sign * 0.012)
      c.lineTo(x(u + 0.108), gum(u + 0.108) + sign * 0.013)
      c.lineTo(x(midpoint + 0.018), gum(midpoint) + sign * (bottom(midpoint) - top(midpoint)) * 0.44)
      c.closePath()
      c.fill()
    }
  }
  c.restore()
  c.strokeStyle = black
  c.lineWidth = 0.009
  c.stroke(mouth)
  c.save()
  c.translate(2.35, sideV(2.35, 0.115))
  c.rotate(-0.179)
  p.path('#24221e', 'M-.24 -.023 Q-.055 .02 .255 -.028 Q-.013 .118 -.24 -.023')
  p.path('#bfbbb0', 'M-.18 .006 Q-.077 .095 .166 .002 Q-.025 .038 -.18 .006')
  p.disk(black, -0.089, 0.027, 0.02)
  c.restore()
}

// Polished patches on the two faces visible from the cockpit let the
// pilot check the nose wheel. Preserve the curvature of the parent sheet.
function wheelMirror(p: Sheet) {
  const y = sideV(2.7, -0.193)
  for (const ctx of [p.c, p.metal]) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(2.7, y, 0.2, 0.124, 0, 0, Math.PI * 2)
    ctx.fillStyle = ctx === p.c ? '#d2d1c7' : '#8035c4'
    ctx.fill()
    ctx.lineWidth = 0.006
    ctx.strokeStyle = ctx === p.c ? '#686650' : '#80537c'
    ctx.stroke()
    ctx.restore()
  }
}

// Oval drain cover beneath the oil cooler, with a retained centre plug.
function drainCover(p: Sheet) {
  const x = 2.24,
    y = sideV(x, -0.755)
  for (const ctx of [p.c, p.metal]) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, y, 0.086, 0.053, 0.18, 0, Math.PI * 2)
    ctx.strokeStyle = ctx === p.c ? '#282725c7' : '#408137'
    ctx.lineWidth = 0.005
    ctx.stroke()
    ctx.restore()
  }
  for (const i of [-1, 0, 1]) {
    const cx = x + 0.062 * i,
      cy = y + 0.011 * i
    const radius = i ? 0.006 : 0.018
    p.profile.fastener(cx, cy, radius)
    p.disk(black, cx, cy, radius)
    p.disk('#909086', cx, cy - 0.001, radius * 0.76)
    p.line(black, cx, cy - radius * 0.55, cx, cy + radius * 0.55, 0.003)
  }
}

// Outer sheets differ in the direction of their lettering. Inner
// surfaces share one unlettered sheet. Millimetre-scale panel relief
// is registered to the cowl joints, frame rings and lower door edges.
export function boomPaint(s: number) {
  const p = sheet(end, sheetHeight, 294, 67505 + s)
  const { c, rect, joint, rivets, wear, panel, stain, text, random } = p
  rect(od, 0, 0, end, sheetHeight)
  c.beginPath()
  for (const x of range(1.7, end, 156)) {
    const y =
      x < 3.12
        ? -0.32 - 0.06 * Math.sin((x - 2) * 4)
        : x < 4
          ? -0.32 + (x - 3.12) * 0.17
          : -0.17 + (x - 4) * 0.042
    c.lineTo(x, sideV(x, y + 0.017 * Math.sin(x * 11) + 0.008 * Math.sin(x * 29)))
  }
  c.lineTo(end, sheetHeight)
  c.lineTo(1.7, sheetHeight)
  c.closePath()
  c.fillStyle = gray
  c.fill()
  const rings = [
    1.934, 2.38, 2.98, 3.456, 3.92, 4.27, 4.73, 5.27, 5.741, 6.167, 6.55, 7.022, 7.53, 7.988, 8.468, 9.033,
    9.55, 9.985,
  ]
  for (const [i, x] of rings.entries()) {
    const top = crownV(x)
    const bottom = keelV(x)
    // The shroud scoop and its mounting plate cross this frame station.
    if (i === 1) {
      joint(x, top - 0.009, x, 0.86)
      joint(x, 1.095, x, bottom + 0.009)
    } else joint(x, top - 0.009, x, bottom + 0.009, i < 6 ? 0.0046 : 0.003)
    if (i < 6) {
      for (let v = top + 0.045; v < bottom; v += 0.145) {
        if (i === 1 && v > 0.86 && v < 1.095) continue
        const cx = x + 0.017
        p.profile.fastener(cx, v, 0.009)
        p.disk('#272823c9', cx, v, 0.009)
        p.disk('#b7b5a689', cx - 0.001, v - 0.001, 0.0068)
        p.line(black, cx - 0.004, v + 0.003, cx + 0.004, v - 0.003, 0.0019)
        if (random() > 0.42) wear(cx + 0.006, v, 0.45)
      }
    }
    if (i > 0) {
      const a = rings[i - 1]
      const ys = range(Math.max(crownV(x), crownV(a)), Math.min(keelV(x), keelV(a)), i < 11 ? 7 : 4)
      p.profile.ribs(
        () => a,
        () => x,
        ys,
        0.65,
      )
    }
  }
  for (const v of [0.574, 1.477, 1.84]) joint(1.88, v, 3.918, v)
  for (const v of [0.86, 1.095]) {
    joint(2.025, v, 2.98, v)
    for (let i = 0; i < 9; i++) {
      const x = 2.047 + 0.114 * i
      const y = v + (v < 1 ? 0.014 : -0.014)
      p.profile.fastener(x, y, 0.006)
      p.disk('#26271edb', x, y, 0.006)
      p.disk('#b8b6a5af', x - 0.001, y - 0.001, 0.004)
    }
  }
  joint(2.025, 0.86, 2.025, 1.095)
  for (const x of [2.171, 2.759, 3.27]) {
    panel(x - 0.106, 0.372, 0.216, 0.145, 0.024)
    if (x > 2.4) panel(x - 0.098, 1.893, 0.196, 0.137, 0.018)
    rivets(x - 0.104, 0.694, x + 0.1, 0.694, 0.052)
  }
  panel(1.96, 0.827, 0.058, 0.111, 0.01)
  panel(3.393, 1.039, 0.245, 0.37, 0.017)
  text('OIL', 2.176, 0.464, 0.03, black, 0.82, s < 0)
  text('CAUTION', 3.508, 1.164, 0.02, black, 0.86, s < 0)
  text('KEEP CLEAR', 3.508, 1.205, 0.02, black, 0.86, s < 0)
  for (let row = 1; row <= 5; row++) {
    let prev = 0
    for (const [i, x] of range(3.89, 10.05, 24).entries()) {
      const v = crownV(x) + ((keelV(x) - crownV(x)) * row) / 6
      if (i) rivets(prev, crownV(prev) + ((keelV(prev) - crownV(prev)) * row) / 6, x, v, 0.05, 0.0034)
      prev = x
    }
  }
  const doors = range(3.972, 6.26, 23)
  for (const [i, x] of doors.entries()) {
    const edge = keelV(x) - 0.378 + 0.026 * Math.cos((x - 3.97) * 2.77)
    if (!i || i === doors.length - 1) joint(x, edge, x, keelV(x) + 0.012, 0.011)
    if (i) {
      const a = doors[i - 1]
      joint(a, keelV(a) - 0.378 + 0.026 * Math.cos((a - 3.97) * 2.77), x, edge, 0.01)
      p.line('#151818b8', a, keelV(a), x, keelV(x), 0.008)
      if (i % 4 === 0) {
        p.line('#444644', x - 0.053, edge, x + 0.038, edge - 0.016, 0.024)
        p.line('#b8b7aa', x - 0.047, edge - 0.004, x + 0.032, edge - 0.019, 0.005)
      }
    }
  }
  // The chin scoop spans the two sheets. Its forward edge runs through
  // the broad part of the mouth at the same girth on both sides.
  jaw(p)
  drainCover(p)
  if (s) {
    starBars(p, 6.059, sideV(6.059, 0.063), 0.268)
    text('R', 7.111, sideV(7.111, 0.16) + 0.235, 0.47, white, 0.813, s < 0)
    text('KI', 8.431, sideV(8.431, 0.223) + 0.215, 0.442, white, 0.82, s < 0)
  }
  // Grey lead deposits in the pale core of the GE plume, dark outer
  // edges and oily runback from the nacelle panels.
  const trail = [5.06, 5.395, 5.73, 6.27, 7.37, 8.26, 9.73]
  const smoke = (w: number, opacity: number): [number, number, number, number][] =>
    trail.map((x, i) => [
      x,
      crownV(x),
      [0.08, 0.21, 0.31, 0.34, 0.31, 0.265, 0.182][i] * w,
      [0, 0.56, 0.67, 0.59, 0.406, 0.202, 0][i] * opacity,
    ])
  deposit(p, s, smoke(1, 1))
  deposit(p, s, smoke(0.74, 0.83), { colour: [187, 174, 144] })
  for (const x of [2.364, 2.966, 3.904, 4.251, 6.12]) {
    for (const h of [-0.35, -0.18, x < 2.4 ? -0.016 : 0.06])
      runback(p, x, sideV(x, h), 0.419 + random() * 0.417, 0.031)
    for (let j = 0; j < 20; j++) wear(x + 0.015 * random(), 0.6 + random() * 0.933, 0.31)
  }
  for (let i = 0; i < 64; i++) {
    const x = 1.9 + random() * 3.73
    stain(x, keelV(x) - random() * 0.331, 0.078 + 0.213 * random(), 0.008 + 0.029 * random(), '#31271e28')
  }
  if (!s) wheelMirror(p)
  return p.finish(0.49)
}

export function finPaint(s: number) {
  const p = sheet(1.8, 2.22, 441, 3831 + s)
  const { text, rect, path, joint, line, rivets } = p
  rect(od, 0, 0, 1.8, 2.22)
  path(gray, 'M0 1.59 Q.596 1.714 1.048 1.784 Q1.29 1.868 1.406 2.22 L0 2.22Z')
  // White 55th FS triangle and 42-67505 with the leading fiscal-year
  // digit omitted, repeated on the inside faces per the marking sheet.
  if (s) {
    path(white, 'M.865 .132 L1.534 1.265 H.177Z')
    text('267505', 0.876, 0.961, 0.189, yellow, 0.983, s < 0)
  }
  const hinge = 0.958
  p.profile.ribs(
    () => hinge,
    () => 1.76,
    [0.221, 0.394, 0.57, 0.741, 0.911, 1.083, 1.254, 1.431, 1.63, 1.839, 2.03],
    0.54,
  )
  for (const y of [0.377, 0.737, 1.257, 1.745]) joint(0.19, y, hinge, y, 0.003)
  rivets(0.56, 0.284, 0.56, 1.819, 0.04)
  joint(hinge, 0.06, hinge, 2.187, 0.012)
  joint(hinge, 0.552, 1.213, 0.552, 0.009)
  joint(1.213, 0.552, 1.213, 0.83, 0.009)
  joint(1.213, 0.83, hinge, 0.83, 0.009)
  for (const y of [0.488, 1.058, 1.776]) line('#2a2923', hinge, y - 0.033, hinge, y + 0.033, 0.022)
  const x = rudderTab.hinge - 9.78
  const a = 1.86 - rudderTab.top,
    b = 1.86 - rudderTab.bottom
  joint(x, a, x, b, 0.008)
  for (const y of [a, b]) joint(x, y, 1.8, y, 0.007)
  rivets(x + 0.022, a + 0.015, x + 0.022, b - 0.015, 0.034)
  joint(0.829, 2.118, 1.137, 2.118, 0.007)
  return p.finish(0.438)
}
