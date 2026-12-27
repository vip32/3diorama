import { section } from './geometry'
import { lacquer, enamel } from './uh1hPaint'
import { deposit, footTraffic, runback } from './weathering'

type Sheet = ReturnType<typeof lacquer>
const chalk = '#eee8d6'
const red = '#a43224'
const ink = '#1c1e19'
export const drab = '#555641'
export const hullH = 3.17
export const hullW = 6.84

// 040 in Jack Nemeyer's frame 041 shows the mouth wrapping below the
// lights. The dorsal lettering, unit device and profile of the jaws follow
// D Troop 126 and 189. Use the same physical station on both cheeks.
function jaws(p: Sheet) {
  const edge = [
    // x, upper and lower lips in side elevation
    [0.196, 0.986, 0.912],
    [0.33, 1.021, 0.852],
    [0.568, 1.095, 0.765],
    [0.843, 1.168, 0.696],
    [1.185, 1.194, 0.62],
    [1.575, 1.164, 0.567],
    [1.971, 1.052, 0.625],
    [2.43, 0.857, 0.678],
    [2.839, 0.671, 0.671],
  ]
  const at = (x: number, j: number) => hullH - section(edge, x)[j]
  const { c } = p
  c.beginPath()
  for (let i = 0; i <= 100; i++) {
    const x = 0.196 + (2.643 * i) / 100
    c.lineTo(x, at(x, 0))
  }
  for (let i = 100; i >= 0; i--) {
    const x = 0.196 + (2.643 * i) / 100
    c.lineTo(x, at(x, 1))
  }
  c.closePath()
  c.lineWidth = 0.043
  c.lineJoin = 'round'
  c.strokeStyle = '#171715'
  c.stroke()
  c.fillStyle = red
  c.fill()
  c.save()
  c.clip()
  for (const [j, positions] of [
    [
      0,
      [
        0.203, 0.387, 0.613, 0.835, 1.027, 1.205, 1.371, 1.527, 1.675, 1.824, 1.977, 2.116, 2.253, 2.384,
        2.52, 2.619,
      ],
    ],
    [1, [1.539, 1.736, 1.915, 2.089, 2.256, 2.391, 2.523, 2.65]],
  ] as const) {
    for (let i = 1; i < positions.length; i++) {
      const x = positions[i - 1]
      const b = positions[i]
      const mid = x + (b - x) * (0.38 + p.random() * 0.15)
      const reach = Math.min((at(mid, 1) - at(mid, 0)) * 0.465, (b - x) * 1.24)
      const sense = j === 0 ? 1 : -1
      c.beginPath()
      c.moveTo(x, at(x, j) - 0.018 * sense)
      c.quadraticCurveTo(
        x + 0.009,
        at(x, j) + 0.018 * sense,
        mid - (b - x) * 0.12,
        at(mid, j) + reach * sense,
      )
      c.quadraticCurveTo(b - 0.017, at(b, j) + 0.024 * sense, b - 0.003, at(b, j) - 0.02 * sense)
      c.closePath()
      c.lineWidth = 0.006
      c.strokeStyle = '#63231d'
      c.stroke()
      c.fillStyle = i % 3 ? '#ede8d3' : '#e7e1ca'
      c.fill()
    }
  }
  c.restore()
}

// The small white Centaur faces the nose. Coordinates derived from the
// D Troop sliding-door device and Gary Schmidt's 126 cowling photograph.
function doghouse(p: Sheet, s: number) {
  const { c, text, path } = p
  c.save()
  c.translate(4.541, hullH - 2.641)
  c.scale(0.00156, 0.00156)
  path(
    chalk,
    'M-41 -25 Q-25 -37 18 -26 L51 -21 Q75 -25 83 2 L75 15 L88 65 L79 68 L68 39 L55 15 L38 49 L41 72 L32 72 L26 41 L37 7 Q18 18 -26 11 L-52 29 L-80 17 L-94 24 L-97 15 L-79 7 L-57 14 L-42 -3 L-64 4 L-86 -19 L-96 -19 L-94 -27 L-79 -27 L-62 -11 Z',
  )
  path(
    chalk,
    'M-46 -5 L-50 -40 L-65 -72 L-48 -81 L-49 -92 L-54 -96 L-55 -112 L-42 -117 L-33 -110 L-34 -99 L-39 -92 L-36 -85 L-22 -80 L3 -119 L10 -131 L16 -129 L11 -111 L-15 -61 L-32 -65 L-24 -20 Z M-60 -74 L-78 -85 L-93 -112 L-100 -108 L-91 -77 L-59 -51 Z M64 -22 Q101 -29 92 20 Q86 33 105 53 Q81 58 81 20 Q87 -13 67 -13 Z',
  )
  c.restore()
  c.save()
  c.translate(5.17, hullH - 2.72)
  c.transform(1, 0, -0.23 * s, 1, 0, 0)
  text('KENTUCKY', 0, 0, 0.088, chalk, 0.76, s < 0)
  text('WOMAN', 0, 0.119, 0.092, chalk, 0.81, s < 0)
  c.restore()
}

export function hullPaint(s: number) {
  const p = lacquer(hullW, hullH, 433, 17040 + s, drab)
  const { joint, profile, panel, wear, line, rivets, random } = p
  p.path('#242626', 'M0 .03H1.0L.855 1.852Q.58 1.926 0 2.12Z')
  const vertical = [
    0.163, 0.678, 0.866, 1.176, 1.565, 1.957, 2.113, 2.71, 3.126, 3.596, 3.924, 4.418, 4.737, 5.144, 5.616,
    6.001, 6.331,
  ]
  profile.panels(vertical, [0.359, 0.822, 1.06, 1.481, 1.865, 2.375, 2.65, 2.968], 0.63)
  jaws(p)
  for (const [i, x] of vertical.entries()) {
    const start = x < 3.6 ? 1.185 : x < 5.612 ? 0.829 : 0.73
    if (i % 3 === 0 || i === 2 || i === 9 || i === 16) joint(x, start, x, 2.99, 0.0038)
    else rivets(x, start, x, 2.93, 0.041, 0.0033)
  }
  for (const y of [2.782, 2.599, 2.469, 1.87, 1.468, 1.022]) {
    const x = y < 1.55 ? 3.48 : y < 2.4 ? 2.296 : 1.955
    if (y === 2.599 || y === 1.468) joint(x, y, 6.39, y)
    else rivets(x, y, 6.31, y, 0.034, 0.0038)
  }
  joint(0.824, 1.877, 2.118, 1.59)
  joint(2.118, 1.59, 3.127, 1.434)
  joint(3.127, 1.434, 3.583, 1.18)
  rivets(0.87, 1.916, 2.112, 1.651, 0.034)
  rivets(2.122, 1.651, 3.107, 1.482, 0.034)
  for (const [x, y, w, h] of [
    [2.832, 1.546, 0.243, 0.189],
    [3.214, 1.719, 0.378, 0.478],
    [3.679, 1.737, 0.17, 0.437],
    [3.966, 2.199, 0.391, 0.229],
    [4.469, 2.19, 0.224, 0.244],
    [4.896, 1.882, 0.586, 0.513],
    [5.521, 1.906, 0.344, 0.475],
    [5.947, 1.943, 0.299, 0.378],
    [4.629, 0.974, 0.322, 0.385],
    [5.955, 0.985, 0.308, 0.389],
    [3.424, 2.815, 0.58, 0.128],
    [4.079, 2.815, 0.61, 0.128],
  ])
    panel(x, y, w, h, 0.025)
  // Access fasteners and dark handhold recesses, inspection markings.
  for (const x of [3.231, 3.572, 5.528, 5.833]) {
    p.disk(ink, x, 1.914, 0.011)
    line('#94907a', x - 0.005, 1.912, x + 0.005, 1.918, 0.003)
    runback(p, x, 1.915, 0.09, 0.019)
  }
  for (const [x, y] of [
    [3.767, 1.446],
    [5.682, 1.331],
    [5.907, 1.319],
    [6.109, 1.322],
  ]) {
    p.rect('#22251c', x - 0.038, y, 0.076, 0.018)
    line('#969583', x - 0.032, y + 0.015, x + 0.032, y + 0.015, 0.004)
    for (let i = 0; i < 8; i++) wear(x - 0.028 + 0.054 * random(), y + 0.014, 0.42)
  }
  p.text('AH-1G    68-17040', 3.399, 2.082, 0.031, ink, 0.93, s < 0)
  p.text('U.S. ARMY', 3.399, 2.042, 0.031, ink, 0.93, s < 0)
  // Shallow inspection panels on the transmission cowling.
  joint(3.658, 0.827, 4.655, 0.782)
  joint(4.655, 0.782, 5.641, 0.828)
  for (const x of [4.085, 4.881, 5.534]) joint(x, 0.195, x, 0.805)
  for (const y of [0.256, 0.309, 0.766]) rivets(3.68, y, 5.793, y, 0.033)
  doghouse(p, s)
  for (const [x, y] of [
    [4.525, 1.026],
    [4.477, 1.408],
    [5.617, 1.263],
    [5.786, 1.078],
    [6.014, 2.211],
    [3.723, 1.52],
  ]) {
    runback(p, x, y, 0.482, 0.058)
  }
  for (let i = 0; i < 92; i++) {
    const x = 1.09 + random() * 5.097
    p.stain(x, 2.69 + random() * 0.23, 0.08 + 0.29 * random(), 0.012 + 0.04 * random(), '#412f1c47')
    if (i % 3 === 0) wear(x, 2.648 + 0.142 * random(), 0.83)
  }
  deposit(
    p,
    s,
    [
      [0.848, 2.444, 0.076, 0],
      [1.54, 2.475, 0.122, 0.29],
      [2.284, 2.622, 0.171, 0.19],
      [3.12, 2.673, 0.241, 0],
    ],
    { kind: 'gunResidue' },
  )
  deposit(p, s, [
    [5.667, 1.08, 0.137, 0],
    [6.255, 1.17, 0.296, 0.22],
    [6.815, 1.189, 0.341, 0.57],
  ])
  return enamel(p, (s > 0 ? 'Port' : 'Starboard') + ' • Kentucky Woman')
}

// A single projection across the shaft fairing, boom and swept fin
// keeps T53 deposits continuous above the small tailplane.
export const boomUV = (x: number, y: number): [number, number] => [(x - 6.271) / 7.366, (3.085 - y) / 2.835]
export function tailPaint(s: number) {
  const p = lacquer(7.366, 2.835, 381, 68040 + s, drab)
  const { joint, rivets, text, profile, wear, c, random } = p
  const frames = [0.076, 0.558, 1.04, 1.522, 2.004, 2.486, 2.968, 3.45, 3.932, 4.414, 4.896, 5.378]
  const low = (x: number) => 2.661 - x * 0.117
  const high = (x: number) => 1.668 + x * 0.011
  profile.panels(frames, [1.589, 1.745, 1.86, 2.066, 2.313, 2.593], 0.6)
  for (const [i, x] of frames.entries()) {
    if (i % 3 === 0) joint(x, high(x), x, low(x))
    else rivets(x, high(x), x, low(x), 0.038, 0.0036)
  }
  for (const f of [0.071, 0.27, 0.68, 0.889]) {
    const start = high(0.07) * (1 - f) + low(0.07) * f
    const end = high(5.37) * (1 - f) + low(5.37) * f
    rivets(0.07, start, 5.37, end, 0.037)
  }
  for (const x of [0.074, 0.589, 1.913, 3.237, 4.561]) {
    joint(x, high(x) - 0.161, x, high(x) + 0.041)
    runback(p, x, high(x) - 0.058, 0.241, 0.027)
  }
  joint(0.082, 1.668, 4.818, 1.721)
  for (let i = 0; i < 39; i++) {
    const x = 0.117 + 0.125 * i
    p.rect(ink, x, high(x) - 0.036, 0.051, 0.011)
    p.line('#aeab90', x + 0.002, high(x) - 0.028, x + 0.049, high(x) - 0.028, 0.002)
  }
  c.save()
  c.translate(1.355, 2.164)
  c.rotate(-0.048)
  text('UNITED STATES ARMY', 0, 0, 0.147, ink, 0.907, s < 0)
  c.restore()
  for (const [a, b, x, y] of [
    [4.71, 1.779, 6.533, 0.242],
    [5.812, 1.858, 7.18, 0.163],
    [5.264, 1.504, 6.003, 1.87],
    [5.699, 1.125, 6.432, 1.45],
    [6.144, 0.74, 6.835, 0.995],
    [6.538, 0.211, 7.281, 0.22],
  ]) {
    joint(a, b, x, y, 0.003)
    rivets(a + 0.054, b, x + 0.054, y, 0.042)
  }
  profile.bruises(5.937, 1.223, 0.745, 0.581, 8)
  // Small red over white guidon and three light numerals seen on 126.
  p.path('#29281f', 'M6.19 .681 H6.541 L6.468 .783 L6.541 .888 H6.19Z')
  p.path(red, 'M6.2 .69 H6.522 L6.453 .785 H6.2Z')
  p.path(chalk, 'M6.2 .785 H6.453 L6.522 .877 H6.2Z')
  text('040', 6.077, 1.104, 0.154, chalk, 0.91, s < 0)
  for (let i = 0; i < 48; i++) {
    const x = 4.692 + random() * 1.877
    wear(x, 1.782 - (x - 4.69) * 0.831 + 0.014 * random(), 0.54)
  }
  deposit(
    p,
    s,
    [
      [6.29, 1.55, 0.088, 0],
      [6.862, 1.581, 0.228, 0.46],
      [7.818, 1.636, 0.27, 0.39],
      [9.682, 1.648, 0.311, 0.284],
      [10.969, 1.529, 0.412, 0.31],
      [11.815, 1.37, 0.38, 0.249],
      [13, 1.263, 0.29, 0],
    ],
    { offset: 6.271 },
  )
  deposit(
    p,
    s,
    [
      [6.33, 2.613, 0.052, 0],
      [6.865, 2.561, 0.138, 0.22],
      [8.957, 2.332, 0.184, 0.174],
      [11.732, 1.966, 0.126, 0],
    ],
    { kind: 'grime', offset: 6.271, colour: [86, 56, 28] },
  )
  return enamel(p, s > 0 ? 'Port boom and fin • 040' : 'Starboard boom and fin • 040')
}

export function wingPaint(upper: boolean) {
  const p = lacquer(1.05, 1.21, 781, 6817 + Number(upper), drab)
  const spars = [0.028, 0.347, 0.614, 0.923]
  const ribs = [0.079, 0.238, 0.458, 0.68, 0.924, 1.108, 1.171]
  p.profile.panels(spars, ribs, 0.55)
  for (const x of spars) p.joint(x, 0.018, x, 1.18)
  for (const y of ribs) p.rivets(0.012, y, 0.978, y, 0.033)
  for (const y of [0.437, 0.92]) {
    p.panel(0.301, y - 0.176, 0.38, 0.286)
    p.rivets(0.05, y - 0.072, 0.911, y - 0.072)
    runback(p, 0.44, y, 0.35, 0.08)
  }
  if (upper) footTraffic(p, 1, 0.05, 0.17, 0.62, 0.62)
  else
    deposit(
      p,
      1,
      [
        [0.245, 0.439, 0.059, 0],
        [0.408, 0.439, 0.063, 0.22],
        [0.714, 0.439, 0.144, 0.158],
        [0.958, 0.439, 0.163, 0],
      ],
      { kind: 'gunResidue' },
    )
  return enamel(p, upper ? 'Stub wing • upper skin' : 'Stub wing • racks')
}
