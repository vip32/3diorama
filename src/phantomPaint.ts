import { sheet } from './paint'
import { deposit, footTraffic, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const olive = '#63613b',
  forest = '#343e30',
  sand = '#a7875b',
  grey = '#c4c6bf'
const chalk = '#ebe9d8',
  ink = '#222623'

// The paint coordinates on each side run aft from the radome tip. The
// shoulders and belly unwrap beyond the side elevation at the centreline.
export function bodyUV(x: number, y: number, z: number): [number, number] {
  const edge = Math.min(1, Math.max(0, (Math.abs(y) - 0.38) * 2.1))
  const across = (Math.abs(z) - 0.9) * edge * (y > 0 ? 0.51 : -0.9)
  return [x / 17.8, (1.75 - y + across) / 3.85]
}

export function insignia(p: Sheet, x: number, y: number, r: number, angle = 0) {
  const { c, rect, disk } = p
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, r)
  const blue = '#1a2e47'
  rect(blue, -2.12, -0.45, 4.24, 0.9)
  rect(chalk, -2, -0.33, 4, 0.66)
  rect('#b64236', -2, -0.11, 4, 0.22)
  disk(blue, 0, 0, 1.1)
  c.beginPath()
  for (let i = 0; i < 5; i++) {
    const t = i * Math.PI * 0.8
    c.lineTo(Math.sin(t), -Math.cos(t))
  }
  c.fillStyle = chalk
  c.fill()
  c.restore()
}

// Soft paint edges from successive passes of a spray gun. The pattern is
// independent of the wear layers, even where an access hatch interrupts it.
function spray(p: Sheet, colour: string, path: string) {
  const shape = new Path2D(path)
  p.c.fillStyle = colour
  p.c.fill(shape)
  p.c.strokeStyle = colour + '55'
  for (const w of [0.013, 0.026, 0.043, 0.069]) {
    p.c.lineWidth = w
    p.c.stroke(shape)
  }
}
function vents(p: Sheet, x: number, y: number, count: number, step: number, height: number) {
  for (let i = 0; i < count; i++) {
    const u = x + i * step
    p.line('#161715df', u, y, u - 0.012, y + height, step * 0.54)
    p.line('#d1caba7c', u + 0.48 * step, y, u - 0.012 + 0.48 * step, y + height, 0.003)
  }
}
function access(p: Sheet, x: number, y: number, r: number) {
  p.disk('#151814b8', x, y, r)
  p.disk('#7e836dd4', x, y, r - 0.005)
  p.disk('#2b302b', x, y, r * 0.2)
  for (let i = 0; i < 6; i++)
    p.disk(ink, x + 0.8 * r * Math.cos((i * Math.PI) / 3), y + 0.8 * r * Math.sin((i * Math.PI) / 3), 0.004)
}
function titanium(p: Sheet, x: number, y: number, w: number, h: number) {
  p.rect('#777776', x, y, w, h)
  p.metal.fillStyle = '#8263dc'
  p.metal.fillRect(x, y, w, h)
  for (let u = x; u < x + w; u += 0.285) {
    p.rect(p.random() > 0.5 ? '#36231c4d' : '#424c6248', u, y, Math.min(0.284, x + w - u), h)
    p.joint(u, y, u, y + h, 0.006)
    p.rivets(u + 0.018, y, u + 0.018, y + h, 0.042, 0.005)
  }
  for (let i = 0; i < w * h * 340; i++) {
    const u = x + p.random() * w,
      v = y + p.random() * h
    p.line(
      i % 2 ? '#160e082c' : '#d5cfb32a',
      u,
      v,
      Math.min(x + w, u + 0.4 * p.random()),
      v,
      0.001 + p.random() * 0.006,
    )
  }
}
export function phantomBody(s: number) {
  const p = sheet(17.8, 3.85, 224, 1966 + s)
  const { rect, stain, line, panel, joint, rivets, text, path, wear, random } = p
  rect(olive, 0, 0, 17.8, 3.85)
  spray(
    p,
    forest,
    'M0 0 H4.2 Q4 .5 5.8 1.48 C6.5 2.2 4.9 2 4.2 2.5 H0Z M6 0 H10 C10 1.5 12 1.4 11.6 2.7 H8.3 C9.7 2 8.3 1.1 7 .9Z M13 .0 H17.8 V2.7 H12.4 Q13.9 2 13 .8Z',
  )
  spray(
    p,
    sand,
    s > 0
      ? 'M1.3 -.1 H3.7 C3 .6 3.8 1.1 3.05 1.36 S3.38 2 4.21 2.56 H1.3Z M6.8 -.1 H8.4 C7.7 .68 7.54 1.2 8.7 1.59 S9.75 2.13 9.69 2.62 H7.3 C7.8 1.6 5.23 1.32 6.8 -.1Z M11.23 -.1 H13 Q12.47 .75 13.14 1.2 Q11.47 1.31 11.23 0Z'
      : 'M1.3 -.1 H3.7 Q2.3 1.2 1.6 1.84Z M6.8 -.1 H8.4 Q8 .5 8.59 1.47 C9.35 2.15 7.3 2 7.29 2.63 H5 Q5 1.53 6.7 1.2Z M11.23 -.1 H13 C13 1.45 15 1.5 14 2.63 H12.3 Q12.7 1.84 11.53 1.13Z',
  )
  spray(p, grey, 'M0 2.22 Q1.6 2.5 3.11 2.23 T6.7 2.32 T10 2.31 T13.8 2.32 V4 H0Z')
  // Non-reflective upper nose panel, panel breaks and refuelling markings.
  path('#222726', 'M1.54 0 H6.4 L6 1.18 L3.6 1.18 L1.54 1.54Z')
  const frames = [
    1.65, 1.72, 2.4, 2.72, 3.41, 4.12, 4.52, 5.08, 5.94, 6.56, 6.82, 7.44, 8.3, 9.12, 10.06, 10.36, 11.06,
    11.95, 12.67, 13.23, 14.4, 15.46, 16.3, 17.21,
  ]
  p.profile.panels(frames, [0, 0.36, 0.69, 1.16, 1.96, 2.22, 2.69, 3.08, 3.37, 3.85], 0.86)
  p.profile.bruises(2, 1.23, 11, 1.27, 77)
  for (const x of frames) {
    joint(x, 0, x, 3.85, 0.005)
    rivets(x + 0.017, 0.14, x + 0.017, 3.67, 0.055, 0.005)
    stain(x + 0.028, 1.55, 0.075, 1.47, '#18140d38')
  }
  for (const y of [0.36, 0.69, 1.16, 1.96, 2.22, 2.69, 3.08, 3.37]) joint(1.65, y, 17.6, y, 0.005)
  for (const x of [1.78, 2.86, 3.5, 5.28, 6.07, 6.92, 7.59, 8.42, 9.26, 10.52, 11.42, 12.12]) {
    const y = x < 4 ? 1.54 : 1.26
    panel(x, y, 0.37, 0.31, 0.045)
    panel(x, 2.04, 0.36, 0.13, 0.025)
    panel(x, 2.86, 0.42, 0.49, 0.05)
    text('CAUTION', x + 0.19, y + 0.105, 0.024, '#10130f', 0.78, s < 0)
    text('NO STEP', x + 0.21, 2.965, 0.03, ink, 0.88, s < 0)
    for (let i = 0; i < 3; i++)
      line('#1d231cc9', x + 0.1, y + 0.14 + i * 0.018, x + 0.27, y + 0.14 + i * 0.018, 0.008)
    access(p, x + 0.1, y + 0.239, 0.031)
    runback(p, x + 0.18, 2.16, 0.65, 0.056)
    for (let i = 0; i < 16; i++) wear(x + random() * 0.38, y + random() * 0.014, 1.2)
  }
  for (const x of [2.41, 5.82, 7.97, 10.1, 12.3]) {
    vents(p, x, 1.7, 9, 0.022, 0.118)
    runback(p, x + 0.2, 1.8, 0.84, 0.13)
  }
  for (const x of [3.51, 4.99]) {
    path('#f5e6cf', `M${x - 0.11} 1.343 h.22 l-.11 .184Z`)
    path('#ac3627', `M${x - 0.091} 1.351 h.182 l-.091 .155Z`)
    text('DANGER', x, 1.395, 0.021, chalk, 0.76, s < 0)
  }
  path('#dfb542', 'M2.64 1.38l.17 -.084v.044h.36v.08h-.36v.044Z')
  text('RESCUE', 2.99, 1.402, 0.048, ink, 0.82, s < 0)
  text('544', 1.98, 1.976, 0.119, ink, 0.86, s < 0)
  // Warning chevron at the intake, small national insignia on the engine bay.
  line('#ae3928', 5.38, 1.38, 5.95, 1.64, 0.041)
  line('#ae3928', 5.95, 1.64, 5.38, 1.88, 0.041)
  text('JET INTAKE', 5.61, 1.65, 0.037, chalk, 0.75, s < 0)
  text('DANGER', 5.61, 1.71, 0.031, chalk, 0.85, s < 0)
  insignia(p, 11.26, 1.501, 0.224)
  // The aft heat shield picks up carbon in the slipstream of both nozzles.
  titanium(p, 13.12, 1.13, 4.6, 2.67)
  for (const y of [1.22, 1.53, 1.84, 2.32, 2.5]) joint(13.13, y, 17.75, y, 0.007)
  deposit(p, s, [
    [12.51, 1.94, 0.25, 0],
    [13.11, 1.94, 0.37, 0.27],
    [13.88, 1.92, 0.59, 0.79],
    [15.33, 1.99, 0.64, 0.65],
    [17.6, 2.14, 0.86, 0.54],
  ])
  for (const x of [1.71, 2.76, 3.54, 4.59, 6.52, 10.06, 11.06, 12.58]) {
    runback(p, x, 2.55, 1.04, 0.151)
    runback(p, x, 1.898, 0.633, 0.041)
  }
  for (let i = 0; i < 130; i++) {
    const x = 5 + random() * 8
    stain(x, 0.6 + random() * 2.9, 0.7 * random(), 0.008 + 0.06 * random(), '#24170f25')
  }
  footTraffic(p, s, 5.55, 0.8, 2.7, s > 0 ? 0.75 : 0.42)
  return p.finish()
}

export function phantomWing(s: number, upper: boolean) {
  // X is measured aft of station 5, Z out from the aircraft centreline.
  const p = sheet(8.3, 5.9, 245, 411 + s + (upper ? 0 : 4))
  const { rect, joint, panel, rivets, text, stain, random } = p
  rect(upper ? olive : grey, 0, 0, 8.3, 5.9)
  if (upper) {
    spray(
      p,
      forest,
      'M-.1 0 H2 Q2.2 2.5 4.65 2.16 C6.8 1.81 6.18 4.3 7.4 4.6 L8.4 4.9 V6 H3.41 L1 4Z M6 0 H8.4 V2.15 Q6.5 2.7 6 0Z',
    )
    spray(
      p,
      sand,
      s > 0
        ? 'M1.6 0H4.4 C4.13 1.8 6.21 1.32 5.31 2.46 S4.4 3.51 5.21 4.63 L2.77 3.45Z M6.93 6Q6.11 4.68 8.4 4.98V6Z'
        : 'M.44 0H2.67 C2.55 1.93 4.72 1.89 3.72 3.4L1 3Z M6.9 0 C5.08 3.69 7.54 3.89 7.88 5.49 L8.6 5.3 V0Z',
    )
  }
  const ribs = [1.46, 1.68, 2.06, 2.53, 2.71, 3.19, 3.53, 3.95, 4.205, 4.55, 5.09, 5.56, 5.72]
  p.profile.panels([1.2, 2.4, 3.32, 4.38, 5.25, 5.84, 6.23, 6.58, 7.1, 8.16], ribs, 0.78)
  p.profile.knocks((z) => 1.15 + (z - 1.23) * 1.23, 1.46, 5.72, 19)
  for (const z of ribs) {
    const x = 1.15 + (z - 1.23) * 1.23
    joint(x - 0.22, z, 8.3, z, z === 4.205 ? 0.022 : 0.005)
    rivets(x, z + 0.022, 8.16, z + 0.022, 0.046, 0.005)
    if (z < 4.2) {
      panel(x + 0.67, z + 0.04, 0.28, 0.12, 0.028)
      access(p, x + 0.38, z + 0.078, 0.049)
    }
  }
  for (const offset of [0, 0.072, 0.44, 0.49, 0.89, 1.21])
    joint(1 + offset, 1.07, 7.1 + offset, 5.88, offset === 0.44 ? 0.014 : 0.006)
  for (const x of [3.32, 4.38, 5.25, 5.84, 6.23, 6.58]) joint(x, 1, x + 0.98, 5.9, 0.005)
  joint(5.89, 1.1, 7.03, 5.88, 0.017)
  for (const z of [1.25, 2.65, 4.11, 4.205]) joint(5.6 + 0.24 * z, z, 8.2, z, 0.02)
  for (const x of [4.85, 5.48, 6.06]) {
    panel(x, 2.22, 0.34, 0.31)
    for (let k = 0; k < 4; k++) p.disk('#191914ac', x + 0.065 + 0.067 * k, 2.38, 0.011)
    runback(p, x + 0.34, 2.28, 0.6, 0.1)
  }
  for (const z of [1.72, 2.96, 3.87, 4.6, 5.45]) {
    const x = 5.95 + 0.23 * z
    text('NO STEP', x, z, 0.038, ink, 0.89, s < 0)
    runback(p, x, z + 0.058, 0.82, 0.057)
    stain(x, z, 0.29, 0.12, '#20140866')
  }
  if (upper) {
    rect('#383c36ad', 1.68, 1.35, 3.88, 0.35)
    footTraffic(p, s, 1.75, 1.51, 3.99, s > 0 ? 1.6 : 0.85)
  } else {
    // Recessed main gear doors, brakes and hinge plates.
    panel(3.43, 1.42, 1.33, 1.32, 0.29)
    panel(4.83, 1.49, 0.95, 0.614, 0.06)
    panel(4.93, 2.76, 0.81, 0.41, 0.071)
    for (let i = 0; i < 25; i++) runback(p, 4.78, 1.57 + random(), 1.42, 0.041)
  }
  if (upper === s > 0) insignia(p, 6.14, 3.58, 0.294, -Math.PI / 2)
  for (let i = 0; i < 72; i++)
    stain(2 + random() * 6, 1 + random() * 5, random() * 0.52, 0.012 + random() * 0.044, '#20180e32')
  return p.finish()
}

export function phantomFin(s: number) {
  const p = sheet(5.4, 2.25, 344, 244 + s)
  const { joint, rect, line, text } = p
  rect(forest, 0, 0, 5.4, 2.25)
  spray(p, olive, 'M0 0H4.67Q3.71 .61 2.32 .99T1.31 2.3H0Z')
  spray(p, sand, 'M0 0H1.5C1.68 1.3 3.3 .49 3.24 2.3H0Z')
  rect('#2b302c', 0, 0.02, 5.4, 0.061)
  for (const y of [0.14, 0.39, 0.682, 1.06, 1.41, 1.78, 1.98]) joint(0, y, 5.13, y, 0.006)
  for (let i = 0; i < 4; i++) joint(3.68 + 0.46 * i, 0, -0.8 + 0.46 * i, 2.2, 0.005)
  joint(4.6, 0.27, 3.79, 1.89, 0.015)
  joint(4.6, 0.27, 5.24, 0.27, 0.012)
  joint(3.79, 1.89, 5.24, 1.89, 0.012)
  for (const y of [0.32, 0.71, 1.08, 1.76]) {
    const x = 4.57 - 0.5 * (y - 0.27)
    rect('#25292a', x - 0.053, y, 0.094, 0.047)
    line('#9a997c', x - 0.053, y, x + 0.041, y, 0.005)
    runback(p, x, y, 0.41, 0.036)
  }
  text('AF', 3.52 - s * 0.48, 1.013, 0.128, chalk, 0.89, s < 0)
  text('63', 3.52 - s * 0.48, 1.184, 0.128, chalk, 0.89, s < 0)
  text('544', 3.52 + s * 0.13, 1.18, 0.318, chalk, 0.917, s < 0)
  return p.finish()
}
export function phantomTail() {
  const p = sheet(3.2, 2.6, 345)
  p.rect(grey, 0, 0, 3.2, 2.6)
  titanium(p, 0, 0, 2.4, 1.72)
  p.line('#747574', 0.095, 0.4, 2.34, 2.5, 0.098)
  for (const z of [0.58, 0.91, 1.35, 1.71, 2.2, 2.43]) p.joint(0, z, 3.2, z, 0.006)
  p.joint(0.33, 0.4, 2.51, 2.5, 0.006)
  p.joint(2.07, 0.2, 2.69, 2.52, 0.008)
  deposit(p, 1, [
    [0, 0.61, 0.49, 0.72],
    [1, 0.68, 0.67, 0.67],
    [3.14, 0.89, 0.82, 0.39],
  ])
  return p.finish()
}
