import { section } from './geometry'
import { sheet } from './paint'
import { gunResidue, runback } from './weathering'
import { black, white, rlm65, rlm70, rlm71, cross } from './bf110Paint'
import { crownV, keelV, sideV } from './bf110Shape'

type Sheet = ReturnType<typeof sheet>
const range = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// The dark upper colours extend down the sides, leaving only a narrow
// return of 65 below the Zerstörer codes. The horizontal joints below
// the guns and on the rear fuselage are independent of that boundary.
const demarcation = [
  [0, 0.16],
  [0.162, 0.014],
  [0.5, -0.102],
  [0.99, -0.178],
  [1.405, -0.214],
  [2.4, -0.23],
  [4.8, -0.165],
  [5.41, 0.039],
  [5.98, -0.062],
  [6.26, -0.097],
  [7.3, -0.03],
  [8.44, 0.029],
  [9.78, 0.11],
  [10.61, 0.156],
  [11.3, 0.166],
  [11.9, 0.307],
]
function camouflage(p: Sheet, s: number) {
  const { rect, c, path, random, stain } = p
  rect(rlm71, 0, 0, 12, 2.06)
  // Shared intervals across the top with unequal flanks below each ridge.
  if (s > 0) {
    path(rlm70, 'M-.1 0 H.448 V.66 L1.12 .89 L1.83 1.25 L1.05 2.1 H-.1Z')
    path(rlm70, 'M1.89 0 H2.89 L3.68 .98 L2.88 1.77 L1.42 1.16 L2.31 .626Z')
    path(rlm70, 'M3.89 0 H4.92 L6.06 1.31 L5.29 2.12 H4.066 L4.73 1.52Z')
    path(rlm70, 'M5.97 .251 V0 H7.3 V.34 L6.38 .77 L9.91 1.398 L9.38 1.779 H6.03 L5.28 1.963 L6.061 1.31Z')
    path(rlm70, 'M8.99 .475 V0 H10.1 V.561 L11.52 1.216 L11.02 1.7 L10.05 1.66 L9.55 .807Z')
  } else {
    path(rlm70, 'M-.1 0 H.448 V.66 L.909 1.25 L.592 1.79 L.041 2.07 H-.1Z')
    path(rlm70, 'M1.89 0 H2.89 L1.95 1.163 L3.39 1.451 L2.53 1.958 L1.311 1.345Z')
    path(rlm70, 'M3.89 0 H4.92 L4.01 .81 L5.611 1.562 L5.165 2.078 L2.95 1.318Z')
    path(rlm70, 'M5.97 .251 V0 H7.3 V.34 L7.595 .653 L6.76 1.443 L6.374 1.92 L5.506 .88Z')
    path(rlm70, 'M8.99 .475 V0 H10.1 V.561 L11.48 .855 L10.88 1.09 L8.27 1.77 L7.803 1.24 L9.483 .603Z')
  }
  c.beginPath()
  c.moveTo(0, 2.06)
  for (const x of range(0, 12, 220)) c.lineTo(x, sideV(x, section(demarcation, x)[0]))
  c.lineTo(12, 2.06)
  c.closePath()
  c.fillStyle = rlm65
  c.fill()
  const fade = c.createLinearGradient(0, 0.15, 0, 1.66)
  fade.addColorStop(0, '#e3cf9972')
  fade.addColorStop(0.51, '#afa77913')
  fade.addColorStop(1, '#96834200')
  c.fillStyle = fade
  c.fillRect(0, 0, 12, 2.06)
  for (let i = 0; i < 167; i++)
    stain(
      random() * 12,
      random() * 2,
      0.14 + 0.33 * random(),
      0.035 + 0.19 * random(),
      random() > 0.45 ? '#c5ad7f19' : '#302a1e20',
    )
}

// M8+DH, Fornebu, 9 April 1940. Read from left to right on both
// flanks, with only the individual aircraft letter painted white.
function codes(p: Sheet, s: number) {
  const centre = 7.902
  const y = sideV(centre, 0.344)
  cross(p, centre, y, 0.907)
  const { c } = p
  c.save()
  c.translate(centre, y)
  c.scale(s * 0.498, 0.498)
  c.translate(0, -0.5)
  for (const [x, glyph, col] of [
    [-2.67, 'M0 1 V0 H.135 L.365 .489 L.595 0 H.73 V1 H.593 V.322 L.366 .792 L.136 .322 V1Z', black],
    [
      -1.69,
      'M.123 .489 C-.133 .3 .036 0 .315 0 C.59 0 .768 .307 .503 .489 C.781 .667 .631 1 .315 1 C-.002 1 -.15 .663 .123 .489 Z M.315 .125 A.155 .155 0 1 0 .316 .435 A.155 .155 0 1 0 .315 .125 M.315 .55 A.168 .16 0 1 0 .316 .87 A.168 .16 0 1 0 .315 .55',
      black,
    ],
    [
      1.209,
      'M0 0 H.42 Q.692 0 .692 .264 V.735 Q.692 1 .42 1 H0Z M.147 .138 V.862 H.392 Q.544 .862 .544 .699 V.301 Q.544 .138 .392 .138Z',
      white,
    ],
    [2.146, 'M0 0 H.136 V.426 H.537 V0 H.673 V1 H.537 V.557 H.136 V1 H0Z', black],
  ] as const) {
    c.save()
    c.translate(x, 0)
    c.fillStyle = col
    c.fill(new Path2D(glyph), 'evenodd')
    c.restore()
  }
  c.restore()
}

function badges(p: Sheet, s: number) {
  const { path, c, disk, rect } = p
  c.save()
  c.translate(1.569, sideV(1.569, 0.581))
  c.scale(0.002 * s, 0.002)
  if (s > 0) {
    // 1. Staffel steam locomotive, directly below the windscreen.
    path(
      white,
      'M-49 -12 L-36 -16 Q-32 -36 -17 -31 C1 -38 16 -27 33 -28 Q59 -25 44 -12 L24 -13 V1 L33 1 L39 -7 H55 V14 H47 Q42 29 36 14 H29 Q26 27 19 14 H11 Q5 29 -3 14 H-12 Q-20 27 -27 14 H-31 Q-39 27 -45 15 H-56 L-50 6 L-54 -3 L-42 -6Z',
    )
    path(
      black,
      'M-39 9 L-39 -2 H-32 L-35 -13 H-26 L-28 -2 H-21 V-9 H-15 V-2 H-9 V-8 H-3 V-2 H3 V-15 H21 V8 H26 V10 H-49 L-43 5Z',
    )
    path(
      black,
      'M-31 -16 Q-29 -31 -13 -26 Q1 -30 20 -24 Q40 -24 42 -20 C27 -17 12 -23 1 -19 Q-11 -15 -19 -20Z',
    )
    rect(white, 6, -12, 9, 7)
    rect(black, 27, 2, 23, 9)
    for (const x of [-39, -20, 1, 24, 41]) disk(black, x, 12, 4.7)
  } else {
    // I. Gruppe's upright fox. The Norwegian account describes it in
    // red although its accompanying colour plate renders it yellow.
    const shield = new Path2D('M-51 -61 H51 V-7 Q50 37 0 66 Q-50 37 -51 -7Z')
    c.fillStyle = white
    c.fill(shield)
    c.strokeStyle = black
    c.lineWidth = 1.45
    c.stroke(shield)
    path(
      '#b73822',
      'M9 -45 L16 -47 L26 -42 L16 -36 L13 -27 L31 -24 L35 -14 L30 -15 L26 -21 L12 -20 L9 -4 L12 5 L20 7 L24 14 L18 33 L25 36 L23 39 L13 38 L15 18 L7 13 L3 18 L-2 23 L-5 37 L3 36 L0 40 L-10 40 L-13 25 L-9 10 Q-36 8 -27 -22 Q-28 -35 -35 -32 Q-26 -45 -19 -35 Q-15 -28 -19 -20 Q-25 -2 -12 3 L-6 2 L-8 -18 L-5 -44 L-6 -54 L2 -47 L8 -54 Z',
    )
    disk(black, 9, -43, 1.7)
  }
  c.restore()
}

function nose(p: Sheet, s: number) {
  const { joint, panel, wear, random, line, disk } = p
  // One-piece removable gun cover and side ammunition box doors.
  joint(0.043, sideV(0.043, 0.301), 0.566, sideV(0.566, 0.301), 0.006)
  joint(0.566, sideV(0.566, 0.301), 1.419, sideV(1.419, 0.301), 0.006)
  joint(1.419, crownV(1.419), 1.419, keelV(1.419), 0.006)
  joint(0.58, sideV(0.58, 0.305), 0.58, keelV(0.58), 0.004)
  for (const x of [0.607, 1.005]) {
    const v = sideV(x, 0.281)
    panel(x, v, 0.11, 0.398, 0.018)
    disk(black, x + 0.055, v + 0.04, 0.013)
    disk('#979787', x + 0.054, v + 0.04, 0.008)
    line(black, x + 0.047, v + 0.04, x + 0.061, v + 0.04, 0.0028)
    for (let i = 0; i < 34; i++) wear(x + 0.011 + random() * 0.071, v + 0.03 + 0.358 * random(), 0.51)
  }
  for (const x of [0.372, 0.912, 1.31, 1.803]) {
    const t = sideV(x, x === 1.803 ? 0.119 : -0.048)
    disk('#191e1a', x, t, 0.034)
    disk(rlm70, x, t, 0.029)
    disk('#767a76', x, t, 0.012)
    line(black, x - 0.009, t, x + 0.009, t, 0.004)
  }
  const lock = sideV(1.312, 0.48)
  panel(1.288, lock, 0.043, 0.15, 0.009)
  line('#c1bbac', 1.31, lock + 0.031, 1.31, lock + 0.103, 0.011)
  p.text('Zufuhr', 0.848, sideV(0.848, 0.235), 0.018, '#d0cdc1', 0.86, s < 0)
  for (const [x, v] of [
    [0.59, 0.67],
    [1.106, 0.738],
    [1.376, 0.772],
  ]) {
    const t = sideV(x, v)
    for (let i = 0; i < 32; i++) wear(x + random() * 0.056, t + random() * 0.052, 0.58)
  }
  gunResidue(p, s, 0.222, sideV(0.222, 0.486), 0.058, 0.48)
  gunResidue(p, s, 0.337, sideV(0.337, 0.392), 0.065, 0.51)
  gunResidue(p, s, 0.353, keelV(0.353) - 0.086, 0.072, 0.46)
}

function deck(p: Sheet, s: number) {
  const { panel, rect, wear, random, line, disk, joint, stain } = p
  joint(1.662, sideV(1.662, 0.667), 5.628, sideV(5.628, 0.667), 0.0037)
  const plaque = sideV(1.967, 0.43)
  rect('#202323', 1.911, plaque, 0.112, 0.054)
  p.text('Bf 110 C', 1.969, plaque + 0.025, 0.014, '#cac9bd', 0.96, s < 0)
  line('#b8bbae', 1.924, plaque + 0.034, 2.01, plaque + 0.034, 0.0032)
  // Two rectangular hand holds in the shoulder behind the gunner.
  for (const x of [5.211, 6.014]) {
    const y = sideV(x, x < 5.4 ? 0.795 : 0.717)
    p.c.save()
    p.c.translate(x, y)
    p.c.rotate(-0.465)
    panel(-0.07, -0.032, 0.14, 0.064, 0.023)
    rect('#191b17', -0.051, -0.017, 0.102, 0.017)
    p.c.restore()
    stain(x, y, 0.147, 0.05, '#221d1448')
    for (let k = 0; k < 36; k++) wear(x + random() * 0.146 - 0.078, y + 0.039 - 0.057 * random(), 0.65)
  }
  for (const x of range(1.81, 4.876, 97)) {
    wear(x, sideV(x, 0.681) + 0.056 * random(), 0.425 + random() * 0.46)
  }
  // First aid hatch and station markings below the aft handhold.
  const x = 6.352,
    y = sideV(x, 0.119)
  panel(x - 0.174, y - 0.147, 0.348, 0.299, 0.033)
  disk('#dbdbcd', x, y, 0.054)
  rect('#ab312b', x - 0.033, y - 0.009, 0.066, 0.018)
  rect('#ab312b', x - 0.009, y - 0.033, 0.018, 0.066)
  p.text('Verbandkasten', x, y + 0.089, 0.017, '#ccc8b7', 0.96, s < 0)
  for (const k of [0.6, 0.74, 0.84, 0.97, 1.19, 1.27]) {
    stain(5.558 + 0.275 * random(), k, 0.375, 0.122, '#e1d3b216')
  }
}

export function bodyPaint(s: number) {
  const p = sheet(12, 2.06, 340, 9361 + s)
  const { joint, rivets, rect, panel, profile, stain, text, random } = p
  camouflage(p, s)
  codes(p, s)
  // Measured frame stations and access hatches. The rear shell narrows,
  // so stop the relief and rivet runs at its developed crown and keel.
  const stations = [
    1.419, 2.044, 2.693, 3.319, 3.985, 4.777, 5.691, 6.157, 6.58, 7.018, 7.474, 7.914, 8.35, 8.843, 9.264,
    9.77, 10.168, 10.632, 11.02, 11.563,
  ]
  for (const [i, x] of stations.entries()) {
    if (!i) continue
    const a = stations[i - 1]
    const top = crownV(x),
      bottom = keelV(x)
    const ribs = range(top + 0.032, bottom - 0.032, 8)
    profile.ribs(
      () => a,
      () => x,
      ribs,
      0.39,
    )
    joint(x, top, x, bottom, 0.0033)
    rivets(x + 0.011, top, x + 0.011, bottom, 0.037, 0.00265)
    for (const v of ribs) rivets(a, v, x, v, 0.043, 0.00254)
    if (i % 3 === 0) rect('#d7cdc009', a, top, x - a, bottom - top)
    if (x > 6.5 && x < 10.67) {
      const y = sideV(x, 0.012 + (x - 6.5) * 0.069)
      text(String(i - 3), x + 0.04, y - 0.025, 0.022, '#c7c3b9', 0.83, s < 0)
    }
    for (let k = 0; k < 6; k++) stain(x + 0.039, top + random() * (bottom - top), 0.044, 0.101, '#1c1c1631')
  }
  nose(p, s)
  deck(p, s)
  badges(p, s)
  panel(9.263, sideV(9.263, 0.283), 0.243, 0.126, 0.024)
  const hatch = keelV(3.21)
  joint(2.545, hatch - 0.208, 3.673, hatch - 0.208, 0.006)
  for (const x of [2.545, 3.673]) joint(x, hatch - 0.208, x, hatch, 0.006)
  for (const x of [2.114, 3.028, 3.947, 4.857, 5.683, 6.146]) {
    const y = sideV(x, 0.065)
    runback(p, x, y, 0.223 + random() * 0.256, 0.026)
  }
  const x = s > 0 ? 2.894 : 3.181
  gunResidue(p, s, x + 0.119, hatch - 0.089, 0.047, 0.29)
  return p.finish(0.499)
}
