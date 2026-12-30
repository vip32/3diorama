import { sheet } from './paint'
import { section } from './geometry'
import { wing, tail, fin } from './f5aShape'
import { deposit, footTraffic, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const olive = '#59603a',
  dark = '#343e2c',
  sand = '#af8454',
  grey = '#cccec4'
const ink = '#201f1b',
  chalk = '#f2efdb',
  red = '#b82220',
  yellow = '#fec333'
const seq = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// The dorsal spine and each intake share one projection. Wrap the sheet
// further over the crown and belly so the flat panels keep their rivet rows.
export function bodyUV(x: number, y: number, z: number): [number, number] {
  const transverse = (0.82 - Math.abs(z)) * Math.min(1, Math.max(0, (Math.abs(y) - 0.19) * 3.3))
  return [x / 14, (1.5 - y - (y > 0 ? 0.48 : -0.95) * transverse) / 2.75]
}
function roundel(p: Sheet, x: number, y: number, r: number, angle = 0) {
  const { c, rect, disk } = p
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, r)
  rect(red, -1.96, -0.346, 3.92, 0.692)
  rect(yellow, -1.93, -0.117, 3.86, 0.234)
  disk(red, 0, 0, 1.083)
  disk('#142c50', 0, 0, 1)
  c.fillStyle = chalk
  c.beginPath()
  for (let n = 0; n < 5; n++) c.lineTo(0.9 * Math.sin(n * 0.8 * Math.PI), -0.9 * Math.cos(n * 0.8 * Math.PI))
  c.fill()
  c.restore()
}
function screwCap(p: Sheet, x: number, y: number, r: number) {
  p.disk('#171b19ac', x, y, r)
  p.disk('#89856d', x, y, r - 0.005)
  p.disk(ink, x, y, r * 0.28)
  for (let i = 0; i < 6; i++)
    p.disk(
      ink,
      x + Math.cos((i * Math.PI) / 3) * r * 0.76,
      y + Math.sin((i * Math.PI) / 3) * r * 0.76,
      0.0035,
    )
}
// A few centimetres of sprayed paint along each mask edge.
function mask(p: Sheet, color: string, d: string) {
  const curve = new Path2D(d)
  p.c.fillStyle = color
  p.c.fill(curve)
  for (const width of [0.055, 0.035, 0.017]) {
    p.c.strokeStyle = color + '38'
    p.c.lineWidth = width
    p.c.stroke(curve)
  }
}
function checks(p: Sheet) {
  // 522nd FS. Follow the sweep from the spine down to the belly.
  const { c, rect } = p
  c.save()
  c.translate(9.51, 0.57)
  c.transform(1, 0, 0.974, 1, 0, 0)
  const w = 0.146,
    h = 0.144
  for (let i = 0; i < 5; i++)
    for (let j = -4; j < 11; j++)
      rect((i + j) % 2 ? '#171a17' : '#edb421', i * w, j * h, w + 0.002, h + 0.002)
  c.restore()
}
function rescue(p: Sheet, s: number) {
  const flip = s < 0
  const { rect, text, path } = p
  // The arrow points at the release on both sides, the text stays legible.
  path(ink, 'M4.72 1.476 H4.33 V1.442 L4.214 1.506 L4.33 1.57 V1.538 H4.72Z')
  text('RESCUE', 4.517, 1.528, 0.04, yellow, 0.97, flip)
  rect(yellow, 4.27, 1.32, 0.427, 0.088)
  rect(ink, 4.277, 1.327, 0.413, 0.074)
  text('CANOPY RELEASE', 4.482, 1.38, 0.034, yellow, 0.93, flip)
  p.disk(red, 4.31, 1.627, 0.053)
  p.disk(yellow, 4.31, 1.627, 0.032)
  path(red, 'M5 1.23 H5.25 L5.125 1.443 Z')
  path(chalk, 'M5.019 1.242 H5.231 L5.125 1.422Z')
  path(red, 'M5.04 1.253 H5.211 L5.125 1.396Z')
  text('DANGER', 5.125, 1.292, 0.021, chalk, 0.77, flip)
  text('EJECTION SEAT', 5.127, 1.212, 0.021, ink, 0.84, flip)
}

export function freedomBody(s: number) {
  const p = sheet(14, 2.75, 282, 69131 + s)
  const { rect, rivets, profile, joint, panel, text } = p
  rect(olive, 0, 0, 14, 2.75)
  mask(p, dark, 'M1 0 H3.8 C3.78 .9 2.8 1.2 2.99 1.46 S2.25 1.71 2.54 2.05 H1Z')
  // Keep the side patterns asymmetric below the guns. The upper spray
  // line from the nose to the rear canopy bow crosses both half skins.
  const flank =
    s > 0
      ? 'M2.31 2.1 C2.22 1.62 3.09 1.73 2.98 1.4 S3.66 1.11 3.82 1.45 C4.04 1.85 3.47 2 4.23 1.75 C4.84 1.5 4.49 1.02 4.08 1.02'
      : 'M2.15 2.13 C2.19 1.66 2.9 1.89 2.65 1.41 C2.87 1.32 3.13 1.13 3.46 1.15 S3.91 1.23 4.08 1.02'
  mask(p, sand, flank + ' Q4 .36 4.52 0 H6.85 C6.58 .45 5.96 .7 6.05 1.3 S5.58 1.6 5.64 2.08Z')
  mask(p, dark, 'M3.55 2.11 Q4.56 1.13 4.95 2.07Z')
  mask(
    p,
    dark,
    'M5.65 2.26 C5.49 1.49 6.34 1.78 6.02 1.25 Q5.83 .95 6.64 .35 L7.32 0 C7.61 .61 6.92 .75 7.24 1.22 Q7.63 1.66 6.95 2.43Z',
  )
  mask(
    p,
    dark,
    'M8.64 0 C9.48 .34 9.02 .69 8.86 1.2 S8.43 1.64 8.87 2.28 H11.26 Q12.48 2.16 11.7 1.62 T11.63 .47 L11.78 0Z',
  )
  mask(p, sand, 'M9.3 2.33 C8.85 1.72 10.64 1.76 9.91 1.5 S10.33 1.18 10.61 1.24 L11.45 2.41Z')
  mask(p, dark, 'M11.5 0 C12.93 .81 10.92 1.34 12.02 2.04 H14 V0Z')
  mask(p, sand, 'M11.86 2.32 C12.02 1.58 13.42 1.96 13.59 1.36 L13.83 2.55Z')
  checks(p)
  // Irregular demarcation of FS 36622 under both engines.
  mask(
    p,
    grey,
    'M0 1.81 Q2.24 2.035 4.1 1.99 T6.6 1.932 Q8 2.02 9 2.085 Q10.92 2.26 12.25 2.037 L14 1.9 V2.75 H0Z',
  )
  const frames = [
    1.8, 2.37, 3.02, 3.61, 4.17, 4.93, 5.63, 6.34, 7.01, 7.46, 8.15, 8.89, 9.42, 10.03, 10.64, 11.44, 12.12,
    12.93, 13.53,
  ]
  profile.panels(frames, [0.25, 0.62, 0.94, 1.24, 1.62, 1.94, 2.25, 2.66], 0.7)
  profile.bruises(2, 0.68, 11, 1.39, 55)
  for (const x of frames) {
    joint(x, 0.01, x, 2.726, 0.0032)
    if (x > 4) rivets(x + 0.018, 0.2, x + 0.018, 2.59, 0.041, 0.0026)
  }
  for (const v of [0.55, 0.95, 1.205, 1.935, 2.22, 2.49]) joint(v < 1 ? 5.86 : 2.44, v, 13.87, v, 0.0029)
  // Radome joint, cannon bay doors, vents, fasteners, ejection warning.
  joint(1.812, 1.18, 1.812, 2.45, 0.009)
  panel(3.069, 1.272, 0.487, 0.426, 0.053)
  panel(3.659, 1.27, 0.469, 0.443, 0.026)
  panel(3.302, 1.779, 0.82, 0.238, 0.019)
  panel(4.29, 1.7, 0.552, 0.21)
  for (let i = 0; i < 10; i++) p.line('#1e211cb8', 3.143 + i * 0.036, 1.354, 3.115 + i * 0.036, 1.479, 0.014)
  rescue(p, s)
  // Hydraulic access covers below the cockpit and around the engine bays.
  for (const x of [5.273, 5.73, 7.52, 8.226, 9.49]) {
    const size = x > 9 ? 0.61 : 0.405
    panel(x, 1.24, size, 0.294, 0.028)
    for (const z of [0.04, size - 0.04]) screwCap(p, x + z, 1.387, 0.018)
    text('NO STEP', x + size * 0.5, 1.502, 0.02, ink, 1, s < 0)
    runback(p, x + 0.055, 1.406, 0.36, 0.006)
  }
  for (const x of [5.49, 6.44, 7.21, 8.05, 9.15, 10.83, 11.85, 13]) {
    panel(x, 2.106, 0.446, 0.238, 0.051)
    screwCap(p, x + 0.21, 2.218, 0.068)
  }
  // Retracted nose and main gear doors, ventral air brakes.
  joint(3.77, 2.265, 6.59, 2.265, 0.01)
  joint(4.407, 2.265, 4.407, 2.75, 0.012)
  joint(6.59, 2.265, 6.59, 2.75, 0.012)
  panel(7.05, 2.352, 0.9, 0.347, 0.022)
  joint(8.06, 2.17, 8.06, 2.74, 0.01)
  joint(8.06, 2.17, 8.89, 2.19, 0.01)
  joint(8.89, 2.19, 9.32, 2.555, 0.012)
  joint(9.32, 2.555, 9.32, 2.75, 0.01)
  for (const x of [7.28, 8.68, 12.57]) {
    panel(x, 0.79, 0.34, 0.149)
    for (let i = 0; i < 8; i++)
      p.line('#141811be', x + 0.051 + 0.032 * i, 0.831, x + 0.035 + 0.032 * i, 0.9, 0.013)
  }
  // Two narrow ports below the fin-root scoop, ahead of the tailplane.
  // Their height is measured from the J85 axis, where bodyUV is linear.
  for (const [x, v, w, h] of [
    [11.484, 1.442, 0.117, 0.049],
    [11.501, 1.571, 0.146, 0.035],
  ]) {
    panel(x - 0.014, v - 0.014, w + 0.028, h + 0.028, 0.014)
    rect('#121513', x, v, w, h)
    rect('#b9b8a480', x, v + h, w, 0.006)
    runback(p, x + w, v + h / 2, 0.26, 0.012)
  }
  // The starboard photo of 10515 shows a dark tapered outlet and a
  // flush hatch ahead of the stabilator. The port profile shows a slot.
  panel(11.822, 1.334, 0.238, 0.165, 0.023)
  panel(12.249, 1.194, 0.293, 0.212, 0.043)
  if (s < 0) {
    const outlet = 'M11.824 1.607L12.009 1.629V1.686L11.824 1.73Z'
    p.path('#171915', outlet)
    p.metal.fillStyle = '#45961a'
    p.metal.fill(new Path2D(outlet))
    p.line('#c1bb9896', 11.824, 1.73, 12.009, 1.686, 0.008)
  } else {
    panel(11.525, 1.634, 0.112, 0.174, 0.018)
    rect(ink, 11.774, 1.665, 0.071, 0.035)
  }
  // Nose inlets, boundary-layer warning and Republic of Vietnam insignia.
  roundel(p, 6.62, 1.581, 0.156)
  p.path(red, 'M7.707 1.836 L7.866 1.783 V1.89 Z')
  text('JET INTAKE', 8.036, 1.854, 0.032, ink, 1, s < 0)
  text('DANGER', 6.429, 1.411, 0.024, chalk, 0.92, s < 0)
  text('F-5A   66-9131', 4.665, 1.78, 0.023, ink, 0.92, s < 0)
  for (let i = 0; i < 3; i++)
    p.line(ink, 4.512, 1.814 + 0.013 * i, 4.721 - 0.016 * i, 1.814 + 0.013 * i, 0.006)
  for (let i = 0; i < 100; i++) p.wear(6.14 + p.random() * 0.15, 1.3 + p.random() * 0.36, 0.51)
  // Follow the rising cheek aft of the two recessed gun mouths.
  deposit(
    p,
    s,
    [
      [2.38, 1.384, 0.022, 0],
      [2.433, 1.374, 0.031, 0.48],
      [2.67, 1.326, 0.042, 0.29],
      [2.94, 1.235, 0.05, 0.19],
      [3.17, 1.143, 0.053, 0.105],
      [3.6, 0.982, 0.061, 0],
    ],
    { kind: 'gunResidue', colour: [30, 26, 22] },
  )
  deposit(p, s, [
    [11.77, 2.21, 0.04, 0],
    [12.28, 2.151, 0.087, 0.33],
    [13.88, 2.068, 0.17, 0],
  ])
  // Unpainted tailpipe shrouds.
  rect('#736e63', 13.47, 0.85, 0.53, 1.65)
  p.metal.fillStyle = '#8276eb'
  p.metal.fillRect(13.47, 0.85, 0.53, 1.65)
  for (const v of seq(1.121, 2.326, 13)) {
    p.line('#362c2b9c', 13.47, v, 13.99, v, 0.004)
    p.line('#bbc8dd36', 13.48, v + 0.009, 13.99, v + 0.009, 0.005)
  }
  deposit(
    p,
    s,
    [
      [13.53, 1.53, 0.39, 0],
      [13.77, 1.547, 0.612, 0.23],
      [14, 1.56, 0.74, 0.54],
    ],
    { kind: 'exhaustSoot' },
  )
  return p.finish(0.46)
}

export function freedomWing(s: number, upper: boolean, stab: boolean) {
  const origin = stab ? 11.6 : 6.35
  const height = stab ? 2.16 : 3.85
  const rows = stab ? tail : wing
  const p = sheet(stab ? 1.8 : 4.15, height, 412, 786 + s + (upper ? 8 : 0) + (stab ? 12 : 0))
  const { rect, profile, joint, panel, rivets } = p
  const le = (z: number) => section(rows, z)[0] - origin
  const te = (z: number) => section(rows, z)[1] - origin
  const chord = (z: number, t: number) => le(z) + (te(z) - le(z)) * t
  rect(upper ? dark : grey, 0, 0, 4.2, 3.87)
  if (upper) {
    if (stab) {
      mask(
        p,
        olive,
        s > 0 ? 'M0 0 H1.7 Q.63 1.15 1.59 1.24 L2 2.4 H0Z' : 'M0 .83 Q1.01 .64 .88 1.37 T2 1.42 V2.22 H0Z',
      )
      mask(
        p,
        sand,
        s > 0
          ? 'M.41 1.74 Q1.44 .77 1.29 1.45 T2 1.86 L1.99 2.4 H0Z'
          : 'M.68 1.68 Q1.62 2.14 1.2 1.3 T2 .39 V2.3 H1.46Z',
      )
    } else {
      mask(p, olive, 'M0 0 H2.98 C1.95 .86 3.36 1.4 3.12 2.08 Q2.81 2.73 4.15 3.22 V4 H0Z')
      mask(
        p,
        sand,
        s > 0
          ? 'M.95 2.43 C2.25 1.58 2.64 1.98 2.47 2.18 S3.22 2.68 3.58 2.23 Q4 1.98 4.35 2.22 V3.74 Q3.63 3.44 3.02 3.58 T.95 2.43Z'
          : 'M0 .53 C1.37 1.1 2.01 .72 1.65 1.45 S.78 2.12 .89 2.57 H0Z M2 3.52 Q2.32 2.97 3.13 2.68 T4.21 3.61 V4 H2Z',
      )
      mask(
        p,
        dark,
        s > 0
          ? 'M2.71 .61 C1.56 1.23 2.86 1.61 2.24 2.06 S2.91 2.62 3.06 3.05 Q3.17 3.52 3.86 4.01 L2 4 L1.31 2.52 L1.28 .89Z'
          : 'M1.04 2.48 C2.81 2.98 2.22 2.06 3.01 2.51 T3.1 3.27 L2.91 4 H0Z',
      )
      footTraffic(p, s, 0.6, 0.898, 2.52, s > 0 ? 0.68 : 0.27)
      p.text('NO STEP', 2.94, 1.175, 0.041, ink, 0.96, s < 0)
    }
  }
  if (!stab && upper === s > 0) roundel(p, 3.14, 2.609, 0.172, -Math.PI / 2)
  const ribs = stab
    ? seq(0.7, 2.143, 8)
    : [0.91, 1.24, 1.56, 1.88, 2.159, 2.38, 2.62, 2.908, 3.16, 3.46, 3.69, 3.821]
  profile.ribs(le, te, ribs, 0.67)
  profile.knocks(le, ribs[0], ribs.at(-1)!, 8)
  for (const z of ribs) {
    const a = chord(z, stab ? 0.13 : 0.16),
      b = chord(z, stab ? 0.895 : 0.715)
    rivets(a, z, b, z, 0.037, 0.003)
    if (!stab) {
      screwCap(p, b - 0.078, z + 0.036, 0.018)
      if (z < 3.36) panel(b - 0.31, z + 0.062, 0.173, 0.104, 0.021)
    }
  }
  for (const f of stab ? [0.176, 0.8] : [0.15, 0.32, 0.56, 0.71]) {
    for (let i = 1; i < ribs.length; i++) {
      const a = ribs[i - 1],
        b = ribs[i]
      joint(chord(a, f), a, chord(b, f), b, f === 0.15 || f === 0.71 ? 0.009 : 0.003)
    }
  }
  if (!stab) {
    for (const z of [1.243, 2.484, 3.712]) {
      joint(le(z), z, te(z), z, 0.008)
      rivets(le(z) + 0.017, z + 0.012, te(z) - 0.018, z + 0.012)
    }
    for (const z of [1.423, 2.279, 2.72, 3.56]) {
      rect('#22201b', chord(z, 0.7), z - 0.018, 0.07, 0.036)
      runback(p, chord(z, 0.72), z, 0.266, 0.009)
    }
    if (!upper) {
      joint(1.727, 0.54, 1.85, 1.881, 0.011)
      joint(1.85, 1.881, 2.827, 1.83, 0.012)
      joint(2.827, 1.83, 2.85, 0.5, 0.012)
      panel(1.94, 0.917, 0.788, 0.584, 0.175)
      for (const z of [2.159, 2.908]) panel(chord(z, 0.15), z - 0.07, 0.9, 0.14, 0.012)
    }
  }
  return p.finish(0.36)
}
export function freedomFin(s: number) {
  const p = sheet(3.35, 2.65, 508, 978 + s)
  const { joint, rect, text, disk } = p
  rect(dark, 0, 0, 3.35, 2.65)
  mask(p, olive, 'M0 0 H1.93 C1.03 1.29 2.37 1.48 1.55 2.31 L0 2.65Z')
  mask(
    p,
    sand,
    s > 0
      ? 'M1.64 .827 Q1.1 .6 1.93 .555 T2.86 .28 L3.21 1.52 Q2.83 1.28 2.438 1.554 Q2.29 1.16 2.088 1.137 Q1.77 1.123 1.64 .827Z'
      : 'M1.86 .38 Q1.72 1.03 2.65 1.023 T2.82 1.81 L3.45 1.83 V0 H1.86Z',
  )
  rect(olive, 0, 0, 3.35, 0.405)
  joint(1.5, 0.4, 2.827, 0.4)
  const ys = seq(0.41, 2.12, 10)
  p.profile.ribs(
    (v) => section(fin, 2.65 - v)[0] - 10.4,
    (v) => section(fin, 2.65 - v)[1] - 10.4,
    ys,
    0.62,
  )
  for (const y of ys) {
    const [le, te] = section(fin, 2.65 - y)
    p.rivets(le - 10.334, y, te - 10.428, y, 0.038, 0.003)
  }
  joint(1.913, 0.094, 0.582, 1.921)
  joint(2.41, 0.4, 2.65, 2.11, 0.009)
  joint(2.563, 1.02, 2.888, 1.02)
  joint(1.19, 2.072, 3.275, 2.072, 0.009)
  p.panel(2.553, 1.057, 0.211, 0.085)
  rect('#3b2822', 1.72, 0.682, 0.205, 0.095)
  rect('#ad2820', 1.737, 0.69, 0.172, 0.074)
  disk('#e4e6d6', 2.27, 0.538, 0.025)
  // 66-9131, 522nd Fighter Squadron, Biên Hòa. The last digit of the
  // fiscal year joins the four-digit sequence below the national flag.
  rect(yellow, 1.73, 1.255, 0.393, 0.242)
  for (let i = 0; i < 3; i++) rect(red, 1.73, 1.303 + 0.048 * i, 0.393, 0.024)
  text('69131', 1.929, 1.684, 0.148, chalk, 0.76, s < 0)
  return p.finish(0.31)
}
