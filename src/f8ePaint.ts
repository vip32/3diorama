import { MathUtils } from 'three'
import { section } from './geometry'
import { body, skin } from './f8eShape'
import { wing, tail, fin, fold, tip, tailTip, droop, flap, rudder } from './f8ePlan'
import { sheet } from './paint'
import { insignia } from './phantomPaint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const sequence = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// Non-specular light gull grey above, gloss insignia white below.
export const gull = '#b7b6ac',
  chalk = '#efefe7',
  ink = '#1c2021'
const red = '#b32522'
const { smoothstep } = MathUtils

// Keep the flanks close to the side elevation so markings flow over the
// probe blister. Unwrap the narrowing shoulders and keel at the centreline.
function ordinate(y: number, z: number) {
  const edge = 0.685 * smoothstep(y, 0.39, 0.79) - 0.9 * smoothstep(-y, 0.22, 0.54)
  return 1.59 - y + edge * (Math.abs(z) - 0.73)
}
export function bodyUV(x: number, y: number, z: number): [number, number] {
  return [x / 16.8, ordinate(y, z) / 3.1]
}
const side = (x: number, y: number) => ordinate(y, skin(x, y))

// Navy block characters on NP 110. Narrow ones and clipped corners are
// conspicuous on the modex. Reflect the letters, never the swept outline.
const glyphs: Record<string, string> = {
  '1': 'M0 1.2L.86 0H2V7H.94V1.46L0 2.44Z',
  '0': 'M.7 0H4.3L5 .7V6.3L4.3 7H.7L0 6.3V.7ZM1.25 1L1 1.25V5.75L1.25 6H3.75L4 5.75V1.25L3.75 1Z',
  '5': 'M0 0H5V1H1V2.83H4.3L5 3.53V6.3L4.3 7H.7L0 6.3V5.45H1V5.75L1.25 6H3.75L4 5.75V4.08L3.75 3.83H0Z',
  '9': 'M.7 0H4.3L5 .7V6.3L4.3 7H.7L0 6.3V5.46H1V5.75L1.25 6H3.75L4 5.75V4.14H.7L0 3.44V.7ZM1.25 1L1 1.25V2.89L1.25 3.14H4V1.25L3.75 1Z',
  '2': 'M0 .7L.7 0H4.3L5 .7V3.1L1 5.46V6H5V7H0V4.91L4 2.55V1.25L3.75 1H1.25L1 1.25V1.98H0Z',
  '3': 'M0 .7L.7 0H4.3L5 .7V2.94L4.45 3.47L5 4.01V6.3L4.3 7H.7L0 6.3V5.43H1V5.75L1.25 6H3.75L4 5.75V4.22L3.75 3.97H1.63V2.97H3.75L4 2.72V1.25L3.75 1H1.25L1 1.25V1.57H0Z',
  N: 'M0 0H1L4 4.91V0H5V7H4L1 2.1V7H0Z',
  P: 'M0 0H4.3L5 .7V3.46L4.3 4.16H1V7H0ZM1 1V3.16H3.75L4 2.91V1.25L3.75 1Z',
  A: 'M0 7L1.9 0H3.1L5 7H3.97L3.43 5.03H1.57L1.03 7ZM2.5 1.59L1.84 4.03H3.16Z',
  V: 'M0 0H1.06L2.5 5.46L3.94 0H5L3.13 7H1.87Z',
  Y: 'M0 0H1.12L2.5 2.93L3.88 0H5L3 4.1V7H2V4.1Z',
}
function code(
  p: Sheet,
  label: string,
  x: number,
  v: number,
  w: number,
  h: number,
  flip: boolean,
  angle = 0,
  sweep = 0,
  color = ink,
) {
  const { c } = p
  const widths = Array.from(label, (l) => (l === '1' ? 2 : 5))
  const span = widths.reduce((sum, n) => sum + n + 1, -1)
  c.save()
  c.translate(x, v)
  c.rotate(angle)
  c.transform(1, 0, -sweep, 1, 0, 0)
  c.scale((flip ? -w : w) / span, h / 7)
  c.translate(-span / 2, -3.5)
  c.fillStyle = color
  for (let i = 0; i < label.length; i++) {
    c.fill(new Path2D(glyphs[label[i]]), 'evenodd')
    c.translate(widths[i] + 1, 0)
  }
  c.restore()
}

function finishBand(p: Sheet, outline: string, colour: string, surface: string) {
  const mask = new Path2D(outline)
  p.c.fillStyle = colour
  p.c.fill(mask)
  p.metal.fillStyle = surface
  p.metal.fill(mask)
}

function nose(p: Sheet, s: number) {
  const { line, text, path, rect, joint, disk, panel, rivets } = p
  const flip = s < 0
  // Wrap the anti-glare paint over the curved brow and up the windshield sill.
  finishBand(p, 'M1.032 0H2.295V1.313L1.032 1.4Z', '#181a1d', '#82881a')
  // NP 110 on the starboard catapult, 1967. The red intake chevron
  // surrounds a white field and ends just ahead of the cannon troughs.
  const point = side(2.26, -0.356)
  const low = side(1.055, -0.596)
  const high = side(1.055, -0.14)
  path(chalk, `M1.055 ${high} L2.26 ${point} L1.055 ${low}Z`)
  path(
    red,
    `M1.055 ${high}L2.33 ${point} L1.055 ${low} V${low - 0.103} L2.038 ${point} L1.055 ${high + 0.066}Z`,
  )
  const danger = (label: string, y: number, angle: number) => {
    p.c.save()
    p.c.translate(1.542, y)
    p.c.rotate(angle)
    text(label, 0, 0.019, 0.04, chalk, 1, flip)
    p.c.restore()
  }
  danger('JET', high + 0.145, 0.217)
  const rake = Math.atan((point - low) / (2.33 - 1.055))
  danger('INTAKE', low + (1.542 - 1.055) * Math.tan(rake) - 0.061, rake)
  // Keep the port number clear of the probe lamp's sunshade.
  code(p, '110', 1.971, flip ? 1.599 : 1.628, 0.684, flip ? 0.457 : 0.399, flip)
  // Access and ejection warning details around the windscreen sill.
  panel(1.116, 1.354, 0.346, 0.267, 0.038)
  if (!flip) panel(1.987, 1.327, 0.097, 0.094, 0.012)
  if (flip) text('LTJG TOM HALL', 2.93, 1.302, 0.059, ink, 1.07, true)
  const x = flip ? 3.445 : 3.214
  const y = 1.392
  path('#d7a840', `M${x - 0.227} ${y}l.09 -.077v.034h.357v.086h-.357v.034Z`)
  text('RESCUE', x + 0.033, y + 0.026, 0.046, ink, 0.96, flip)
  line('#6c6259', 2.57, 1.315, 3.126, 1.352, 0.005)
  disk(ink, 2.847, 1.549, 0.065)
  disk(gull, 2.847, 1.549, 0.059)
  rivets(2.805, 1.549, 2.889, 1.549, 0.086, 0.005)
  // Ejection warnings on the port access panel.
  if (!flip) {
    for (const x of [2.468, 2.676]) {
      path(red, `M${x} 1.358h.165l-.0825 .149Z`)
      path(chalk, `M${x + 0.02} 1.37h.125l-.0625 .109Z`)
      text('DANGER', x + 0.0825, 1.395, 0.015, ink, 0.87)
    }
  }
  // Hatches align with the raised refuelling fairing on the port side.
  if (s > 0) {
    panel(3.507, 1.028, 2.545, 0.486, 0.186)
    for (const x of [4.23, 4.81, 5.47]) rect('#474949', x, 1.014, 0.078, 0.033)
  } else {
    panel(3.912, 1.048, 0.785, 0.219, 0.028)
    panel(4.708, 1.048, 0.969, 0.219, 0.028)
    for (let i = 0; i < 5; i++) line('#292c2e9e', 4.045 + 0.029 * i, 1.122, 4.03 + 0.029 * i, 1.201, 0.012)
  }
  const muzzle = [
    [2.8, -0.413],
    [2.98, -0.181],
  ]
  for (const [x, y] of muzzle) {
    const v = side(x, y)
    rivets(x + 0.14, v + 0.083, x + 0.854, v + 0.083, 0.053, 0.0033)
    gunResidue(p, s, x, v, 0.089, 0.37)
    gunResidue(p, s, x + 0.998, side(x + 0.998, y), 0.103, 0.18)
  }
}

function tailpipe(p: Sheet, s: number) {
  const { rect, metal, random, line } = p
  // The aft section of the J57 shroud and the long upper spill strip
  // are unpainted metal. Burnishing varies across its circumferential bands.
  const band = 'M13.863 .936L14.348 .852L15.56 .871V2.6H14.63V1.436H13.863Z'
  finishBand(p, band, '#89877f', '#8263cb')
  for (const c of [p.c, metal]) {
    c.save()
    c.clip(new Path2D(band))
  }
  for (const [x, w, tint] of [
    [13.84, 0.77, '#acadac50'],
    [14.63, 0.37, '#87654153'],
    [15, 0.253, '#3b405650'],
    [15.253, 0.313, '#5d403677'],
  ] as const) {
    rect(tint, x, 0.85, w, 2)
    line('#231c1aad', x, 0.85, x, 2.6, 0.007)
    line('#dadbd7aa', x + 0.009, 0.85, x + 0.009, 2.6, 0.005)
    for (let i = 0; i < 24; i++) p.disk(ink, x + 0.018, 0.9 + i * 0.056, 0.004)
  }
  for (const v of [0.98, 1.127, 1.441, 1.758, 2.048]) line('#15161896', 13.84, v, 15.56, v, 0.005)
  for (let i = 0; i < 560; i++) {
    const u = 13.84 + random() * 1.72,
      v = 0.86 + random() * 1.6
    line(random() > 0.5 ? '#16121331' : '#e5e5ce34', u, v, u + random() * 0.415, v, 0.001 + random() * 0.004)
  }
  metal.restore()
  p.c.restore()
  deposit(
    p,
    s,
    [
      [14.6, 1.4, 0.51, 0],
      [15.1, 1.428, 0.625, 0.135],
      [15.55, 1.46, 0.75, 0.35],
    ],
    { colour: [47, 35, 27] },
  )
  // White-on-dark warning below the cooler in USN 1142115.
  rect('#402928', 15.075, 1.19, 0.448, 0.092)
  p.text('DANGER', 15.299, 1.271, 0.067, chalk, 0.989, s < 0)
}

// Aircraft in flight, NavSource NS023183, USS Bon Homme Richard, 1967.
// The ship, service and squadron are three separate lines on the aft cone.
export function crusaderBody(s: number) {
  const p = sheet(16.8, 3.1, 242, 150923 + s)
  const { rect, profile, joint, panel, rivets, text, line, disk } = p
  const flip = s < 0
  rect(gull, 0, 0, 16.8, 3.1)
  // Soft sprayed edge climbs toward the hook and engine bay, dipping
  // below the gun troughs. The white covers the entire keel.
  const boundary = [
    [1.055, -0.559],
    [2.316, -0.519],
    [4.32, -0.526],
    [5.431, -0.493],
    [7.604, -0.44],
    [8.65, -0.427],
    [10.78, -0.372],
    [11.68, -0.316],
    [13.828, -0.206],
    [15.6, -0.18],
  ]
  const edge = sequence(1.05, 15.6, 240).map((x) => {
    const v = side(x, section(boundary, x)[0]) + 0.008 * Math.sin(16 * x) + 0.017 * Math.cos(8 * x)
    return x + ' ' + v
  })
  const lower = 'M' + edge.join('L') + 'V3.1H1Z'
  finishBand(p, lower, chalk, '#82471872')
  p.c.strokeStyle = '#efefe74f'
  p.c.lineWidth = 0.019
  p.c.stroke(new Path2D(lower))

  // Non-skid zones along the dorsal fillet, inboard of the cooling scoops.
  const walkway =
    'M10.81 .305L12.512 .328L12.789 .565L11.14 .53Z M12.655 .33L14.284 .351L14.51 .598L12.93 .568Z'
  finishBand(p, walkway, '#444443', '#82c012')
  footTraffic(p, s, 10.994, 0.413, 3.169, 0.43)
  const frames = [
    1.069, 1.311, 2.369, 2.837, 3.422, 3.985, 4.686, 5.803, 6.461, 7.416, 8.399, 9.359, 10.229, 10.864,
    11.715, 12.717, 13.835, 14.634, 15.56,
  ]
  const stringers = [0.127, 0.329, 0.575, 0.864, 1.027, 1.239, 1.598, 1.843, 2.097, 2.313, 2.554, 2.804, 3.04]
  profile.panels(frames, stringers, 0.65)
  profile.bruises(2.8, 0.872, 11.234, 1.327, 35)
  for (const x of frames) {
    const top = x < 4 ? 1.26 : 0
    if (x > 3.9 || x === 2.369) joint(x, top, x, 3.1, 0.0032)
    if (x > 4) rivets(x + 0.019, top, x + 0.019, 3.1, 0.043, 0.003)
  }
  for (const v of stringers) {
    const start = v < 1.239 ? 4 : 0.996
    rivets(start, v, 15.56, v, 0.047, 0.003)
    if (v < 1.12 || v > 2.112) line('#22242570', start, v, 15.56, v, 0.003)
  }
  joint(1.055, 1.266, 1.055, 3.1, 0.006)
  joint(2.777, 2.53, 3.334, 1.192, 0.005)
  for (const x of [6.562, 7.574]) {
    panel(x, 0.986, 0.643, 0.18, 0.021)
    text('NO STEP', x + 0.332, 1.099, 0.028, ink, 1, flip)
  }
  // Ammunition access doors, gun bay fasteners and shell ejection slots.
  panel(3.47, 1.499, 0.414, 0.199, 0.014)
  for (const x of [4.036, 4.692, 5.299]) {
    panel(x, 1.497, 0.559, 0.547, 0.051)
    for (const d of [0.086, 0.465]) {
      rect('#666861', x + d, 2.015, 0.057, 0.044)
      line('#1e2120', x + d + 0.027, 2.023, x + d + 0.027, 2.055, 0.005)
    }
  }
  for (const x of [3.788, 4.186]) {
    rect('#3c3b39', x, 2.405, 0.169, 0.04)
    runback(p, x + 0.162, 2.423, 0.492, 0.031)
  }
  // Retracted nose and main gear doors beside the separate belly brake.
  joint(2.409, 2.641, 2.409, 3.07, 0.009)
  joint(2.409, 2.641, 4.686, 2.659, 0.011)
  joint(4.686, 2.659, 4.686, 3.07, 0.01)
  joint(3.544, 2.645, 3.544, 3.07, 0.008)
  panel(4.846, 2.678, 0.512, 0.289, 0.055)
  joint(8.383, 1.48, 10.218, 1.48, 0.008)
  joint(8.383, 1.48, 8.383, 3.074, 0.011)
  joint(10.218, 1.48, 10.218, 3.074, 0.011)
  joint(8.383, 2.008, 10.218, 2.008, 0.009)
  joint(8.383, 1.797, 10.218, 1.797, 0.003)
  for (const x of [8.52, 9.206, 9.873]) {
    rect('#777a74', x, 1.994, 0.144, 0.031)
    rivets(x + 0.015, 2.006, x + 0.129, 2.006, 0.036, 0.004)
    runback(p, x + 0.144, 2.008, 0.419, 0.015)
  }
  for (const x of [6.48, 6.794, 7.955, 9.586, 10.311, 11.085, 12.15]) {
    panel(x, 2.164, 0.242, 0.199, 0.026)
    disk('#494b4a', x + 0.125, 2.256, 0.039)
    disk('#b3b0a7', x + 0.125, 2.256, 0.033)
    runback(p, x + 0.149, 2.276, 0.612, 0.018)
  }
  // Lower engine service panels and the lift point below the trailing edge.
  panel(10.265, 1.525, 0.521, 0.431, 0.039)
  disk('#323637', 10.637, 1.748, 0.068)
  disk(gull, 10.637, 1.748, 0.06)
  text('JACK', 10.64, 1.879, 0.026, ink, 1, flip)
  panel(11.234, 1.873, 0.53, 0.133, 0.019)
  // Three slots below the trailing edge, above the amber formation strip.
  for (const x of [11.578, 11.63, 11.682]) {
    line('#575854', x, 1.031, x - 0.02, 1.158, 0.033)
    line('#242723', x + 0.009, 1.036, x - 0.011, 1.155, 0.008)
  }
  for (const x of [10.389, 11.625, 13.747]) runback(p, x, 1.957, 0.924, 0.031)
  // Carrier and squadron titles, modex and national insignia remain visible
  // when the weathering controls are off.
  nose(p, s)
  insignia(p, 4.993, 1.516, 0.466)
  code(p, 'NAVY', 12.751, 1.462, 1.452, 0.461, flip)
  text('USS BON HOMME RICHARD', 12.75, 1.139, 0.091, ink, 0.988, flip)
  text('VF-211', 12.742, 1.943, 0.194, ink, 1.023, flip)
  tailpipe(p, s)
  return p.finish(0.398)
}

// Photo NS023167b shows the two columns alternate over nine rows. Use
// the actual curved trailing edge and rudder hinge at each corner.
export function crusaderFin(s: number) {
  const p = sheet(6.7, 3.35, 310, 16208 + s)
  const { rect, joint, path, rivets, line, profile } = p
  rect(gull, 0, 0, 6.7, 3.35)
  const le = (y: number) => section(fin, y)[0] - 10
  const aft = (y: number) => section(fin, y)[1] - 10
  const hinge = (y: number) => rudder(y) - 10
  const stripeTop = 0.532
  const stripeEnd = 0.741
  path(red, `M4.566 ${stripeTop}H6.26V${stripeEnd}H4.931L4.456 .937Z`)
  code(p, '10', 5.82, 0.634, 0.167, 0.128, s < 0, 0, 0.4, chalk)
  const cuts = sequence(3.03, 0.95, 9)
  const edge = (i: number, y: number) => hinge(y) + ((aft(y) - hinge(y)) * i) / 2
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i],
      b = cuts[i + 1]
    for (const k of [0, 1]) {
      const x0 = k === 1 ? 0.018 : 0,
        x1 = k === 1 ? 0.05 : 0.018
      path(
        (i + k) % 2 === 0 ? red : chalk,
        `M${edge(k, a) - x0} ${3.75 - a - 0.004}L${edge(k + 1, a) + x1} ${3.75 - a - 0.004}L${edge(k + 1, b) + x1} ${3.75 - b + 0.004}L${edge(k, b) - x0} ${3.75 - b + 0.004}Z`,
      )
    }
  }
  // NP leans with the fin on *both* faces, but reads left to right on each.
  code(p, 'NP', 4.592, 1.321, 1.014, 0.656, s < 0, 0, 0.426)
  code(p, '150923', 3.529, 2.445, 1.453, 0.301, s < 0)
  const bays = sequence(0.97, 3.033, 9)
  profile.ribs(
    (v) => le(3.75 - v),
    (v) => hinge(3.75 - v),
    bays.map((y) => 3.75 - y).reverse(),
    0.72,
  )
  for (const y of bays) rivets(le(y), 3.75 - y, aft(y), 3.75 - y, 0.041, 0.00298)
  for (const y of [0.975, 1.688, 2.152, 2.641, 3.021, 3.233])
    line('#2a272357', le(y), 3.75 - y, aft(y), 3.75 - y, 0.004)
  joint(hinge(0.95), 2.8, hinge(3.03), 0.72, 0.012)
  joint(hinge(0.95), 2.8, aft(0.95), 2.8, 0.008)
  joint(hinge(3.03), 0.72, aft(3.03), 0.72, 0.007)
  for (const x of [2.487, 3.12, 3.851, 4.125, 4.669]) rivets(x, 1.579, x, 2.989, 0.039, 0.003)
  joint(0.3, 2.727, 4.214, 2.757, 0.004)
  joint(3.083, 1.982, 3.974, 2.757, 0.0035)
  joint(3.974, 2.757, 4.827, 0.724, 0.004)
  for (const y of [1.315, 1.95, 2.81]) {
    rect('#85837e', hinge(y) - 0.028, 3.75 - y - 0.02, 0.063, 0.044)
    runback(p, hinge(y) + 0.029, 3.75 - y, 0.32, 0.022)
  }
  return p.finish(0.342)
}

// Both outboard panels are fixed aft of the droop. Only the inboard
// flap and aileron have white upper surfaces (VF-211 photo NS023170).
export function crusaderWing(s: number, upper: boolean, stab = false) {
  const origin = stab ? 12.5 : 5.8
  const rows = stab ? tail : wing
  const span = stab ? tailTip : tip
  const width = stab ? 4 : 7.3
  const height = stab ? 2.8 : 5.5
  const p = sheet(width, height, stab ? 276 : 244, 809 + s + (upper ? 8 : 0) + (stab ? 12 : 0))
  const { joint, profile, panel, rect, rivets, text } = p
  const le = (z: number) => section(rows, z)[0] - origin
  const te = (z: number) => section(rows, z)[1] - origin
  const spar = (z: number) => (stab ? le(z) + 0.22 * (te(z) - le(z)) : droop(z) - origin)
  const aft = (z: number) => flap(z) - origin
  const stations = stab
    ? sequence(0.323, span - 0.04, 10)
    : [...sequence(0.683, fold, 11), ...sequence(fold + 0.001, 5.301, 8)]
  rect(upper && !stab ? gull : chalk, 0, 0, width, height)
  if (upper && !stab) finishBand(p, `M${aft(0.647)} .647L${aft(fold)} ${fold}H7.3V.647Z`, chalk, '#82410f')
  profile.ribs(le, spar, stations, 0.59)
  profile.ribs(spar, te, stations, 0.774)
  profile.knocks(le, 0.746, span - 0.085, stab ? 4 : 9)
  for (const z of stations) {
    rivets(le(z) + 0.031, z, te(z) - 0.02, z, 0.045, 0.003)
    if (!stab) rivets(spar(z) + 0.014, z + 0.017, te(z) - 0.045, z + 0.017, 0.044, 0.0026)
  }
  // Narrow erosion protection along the leading edge and the dogtooth.
  const strip = sequence(rows[0][0], span - 0.035, 68)
  if (!stab) strip.push(fold, fold + 0.001)
  strip.sort((a, b) => a - b)
  const rim = strip.map((z) => le(z) + (stab ? 0.045 : 0.073) + ' ' + z).join('L')
  finishBand(p, `M0 ${strip[0]}L${rim}H0Z`, '#979891', '#826383')
  for (let i = 0; i < 45; i++) {
    const z = 0.761 + p.random() * (span - 0.844)
    p.wear(le(z) + 0.034, z, 0.56)
  }
  if (stab) {
    joint(spar(0.51), 0.51, spar(2.712), 2.712, 0.003)
    joint(te(0.451) - 0.096, 0.451, te(2.701) - 0.056, 2.701, 0.003)
    for (const z of [0.724, 1.436, 2.352]) joint(le(z), z, te(z), z, 0.003)
    panel(1.682, 0.671, 0.383, 0.173, 0.024)
  } else {
    // Upper port and lower starboard insignia. The bars and star
    // rotate together to follow the swept outboard panel.
    if ((upper && s > 0) || (!upper && s < 0)) insignia(p, 11.575 - origin, 4.381, 0.439, -2.085)
    if (upper && s < 0) {
      code(p, 'NP', 9.816 - origin, 2.519, 1.148, 0.645, true, -2.153)
      code(p, '110', 11.295 - origin, 4.148, 1.183, 0.663, true, -2.224)
    }
    joint(le(fold + 0.001), fold, te(fold), fold, 0.012)
    for (const z of [1.235, 2.574, 4.693, 5.303]) joint(le(z), z, te(z), z, 0.0035)
    joint(spar(0.765), 0.765, spar(5.302), 5.302, 0.008)
    joint(aft(0.658), 0.658, aft(fold), fold, 0.01)
    joint(aft(1.235), 1.235, te(1.235), 1.235, 0.009)
    for (const z of [1.281, 2.498, 3.376]) {
      rect('#838278', aft(z) - 0.031, z - 0.029, 0.086, 0.061)
      runback(p, aft(z) + 0.047, z, 0.285, 0.015)
    }
    for (const z of [1.061, 1.862, 2.89, 3.426, 4.582]) {
      rect('#7e817d', spar(z) - 0.035, z - 0.033, 0.058, 0.068)
      p.disk(ink, spar(z), z, 0.008)
    }
    if (upper) {
      joint(1.628, 0.819, 3.99, 0.819)
      panel(2.385, 0.945, 1.208, 0.361, 0.035)
      panel(3.127, 1.471, 0.815, 0.289, 0.027)
      // In NS023170 the last two digits repeat near the tip of the
      // white port aileron, legible from the carrier deck behind the jet.
      if (s > 0) code(p, '10', 11.955 - origin, 3.195, 0.224, 0.15, false, -Math.PI / 2)
      for (const z of [1.631, 2.212]) {
        text('NO STEP', aft(z) + 0.141, z + 0.011, 0.031, ink, 1, s < 0)
      }
      footTraffic(p, s, 1.652, 0.874, 2.188, s > 0 ? 0.48 : 0.31)
    } else {
      panel(2.53, 0.975, 0.859, 0.424, 0.054)
      for (const z of [1.732, 2.285, 2.845, 3.204]) {
        panel(spar(z) + 0.18, z - 0.062, 0.235, 0.137, 0.02)
        p.disk('#424445', spar(z) + 0.318, z, 0.036)
        p.disk('#c2c3bd', spar(z) + 0.318, z, 0.032)
        runback(p, spar(z) + 0.35, z, 0.387, 0.019)
      }
    }
  }
  return p.finish(stab ? 0.255 : 0.331)
}

export function crusaderVentral(s: number) {
  const p = sheet(3.8, 0.82, 335, 2116 + s)
  const { joint, rect, rivets, text } = p
  rect(chalk, 0, 0, 3.8, 0.82)
  joint(0.492, 0.524, 0.941, 0.618, 0.004)
  joint(0.933, 0.635, 3.555, 0.255, 0.0035)
  for (const x of [0.919, 1.385, 1.949, 2.341]) rivets(x, 0.163, x, 0.71, 0.036, 0.003)
  text('F-8E', 2.933, 0.238, 0.031, ink, 1, s < 0)
  code(p, '150923', 2.933, 0.275, 0.34, 0.057, s < 0)
  return p.finish(0.273)
}
