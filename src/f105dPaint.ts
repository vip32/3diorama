import { MathUtils } from 'three'
import { section } from './geometry'
import { sheet } from './paint'
import { bare, hatch, seam, skins, studs } from './mig21Paint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'
import { hull, joint, length, muzzle, skin } from './f105dShape'
import { wing, tail, fin, ventral, droop, spoiler, flap, rudder, tip, tailTip } from './f105dPlan'
import { coat, code, star, tacticalAirCommand } from './f105dMarkings'

type Sheet = ReturnType<typeof sheet>
const red = '#b3452a'
const yellow = '#e5ac38'
const olive = '#443f29'
const ink = '#212326'
const ivory = '#e7e5d9'
const alloy = '#bdbfbf'
const dielectric = '#808b10'
const satin = '#825bb1'
const seq = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// Preserve the actual height of the lettering on the flanks. Unroll the
// shoulders and keel around the small radius at the top and bottom.
function transverse(y: number, z: number) {
  const turn = 0.74 * MathUtils.smoothstep(y, 0.44, 1.02) - 0.92 * MathUtils.smoothstep(-y, 0.42, 0.89)
  return 1.97 - y + turn * (Math.abs(z) - 0.77)
}
function side(x: number, y: number) {
  return transverse(y, skin(x, y))
}
export function bodyUV(x: number, y: number, z: number): [number, number] {
  return [x / 19.8, transverse(y, z) / 3.8]
}
export function wingUV(x: number, z: number, stab = false): [number, number] {
  return stab ? [(x - 16) / 3.6, Math.abs(z) / 2.75] : [(x - 7.3) / 8.5, Math.abs(z) / 5.45]
}
export function finUV(x: number, y: number, lower = false): [number, number] {
  return lower ? [(x - 14) / 3.8, (-0.7 - y) / 0.8] : [(x - 14) / 5.4, (4 - y) / 3.5]
}

function seal(p: Sheet, x: number, y: number, r: number) {
  p.disk('#27292ab4', x, y, r)
  p.disk('#a7a9a7', x, y, r - 0.005)
  p.disk('#232526', x, y, 0.26 * r)
  for (let i = 0; i < 6; i++)
    p.disk(
      '#39383a',
      x + r * 0.75 * Math.cos((i * Math.PI) / 3),
      y + r * 0.75 * Math.sin((i * Math.PI) / 3),
      0.0035,
    )
}

function stencil(p: Sheet, x: number, v: number, w: number, h: number, flip: boolean) {
  p.rect('#af3325', x, v, w, h)
  p.rect('#d7d4cb', x + 0.008, v + 0.008, w - 0.016, h - 0.016)
  p.text('CAUTION', x + w * 0.5, v + h * 0.45, Math.min(0.019, h * 0.23), red, 0.83, flip)
  for (let k = 0; k < 2; k++)
    p.line('#52302b', x + 0.015, v + h * (0.62 + k * 0.14), x + w - 0.015, v + h * (0.62 + k * 0.14), 0.003)
}

function grille(p: Sheet, x: number, y: number, n: number, height: number) {
  for (let i = 0; i < n; i++) {
    const u = x + 0.027 * i
    p.line('#282823ce', u, y, u - 0.006, y + height, 0.017)
    p.line('#f9f8eab9', u + 0.009, y, u + 0.003, y + height, 0.003)
  }
  runback(p, x + 0.023 * n, y + height / 2, 0.43, height * 0.7)
}

// FH-234 is depicted in its early silver finish. Follow the photograph's
// curved radome joint and the dark olive brow from the nose up to the sill.
function forward(p: Sheet, s: number) {
  const flip = s < 0
  const { path, text, rect, wear } = p
  coat(p, '#262932', 'M0 0H2.61V3.8H0Z', '#808310')
  const brow = [
    [2.598, 0.132],
    [3.173, 0.254],
    [4.14, 0.42],
    [4.87, 0.551],
    [5.3, 0.579],
    [5.75, 0.597],
  ]
  const spine = [
    [6.923, 0.606],
    [7.34, 0.665],
    [8.65, 0.742],
    [9.71, 0.818],
    [10.61, 0.91],
    [11.28, 0.966],
    [11.75, 1.026],
  ]
  for (const rows of [brow, spine]) {
    const edge = seq(rows[0][0], rows.at(-1)![0], 54).map((x) => x + ' ' + side(x, section(rows, x)[0]))
    coat(p, olive, 'M' + edge.join('L') + 'V0H' + rows[0][0] + 'Z', '#80a00b')
  }
  rect('#10171b9c', 2.597, 1.32, 0.014, 2.1)
  studs(p, 2.645, 1.51, 2.645, 3.03, 0.063, 0.005)
  if (!flip) {
    const opening = side(muzzle.rear, muzzle.y)
    // Slide and blast panel around the port cannon muzzle.
    coat(
      p,
      '#86878a',
      `M2.754 ${opening - 0.043}L3.087 ${opening - 0.093}H3.49v.186h-.408l-.328 -.05Z`,
      '#8267cb',
    )
    seam(p, 2.775, opening - 0.038, 3.098, opening - 0.09)
    seam(p, 2.775, opening + 0.038, 3.098, opening + 0.09)
    studs(p, 3.088, opening - 0.079, 3.47, opening - 0.079, 0.034, 0.005)
    studs(p, 3.088, opening + 0.079, 3.47, opening + 0.079, 0.034, 0.005)
    coat(
      p,
      '#5d5c59',
      `M${muzzle.front} ${opening - 0.03}L3.17 ${opening - 0.061}v.122L${muzzle.front} ${opening + 0.03}Z`,
      '#827c9c',
    )
    coat(p, '#21201f', `M3.135 ${opening - 0.059}H${muzzle.rear}v.118H3.135Z`, '#809c39')
    gunResidue(p, s, 3.135, opening, 0.124, 0.43)
    runback(p, 3.454, opening + 0.08, 0.83, 0.082)
    stencil(p, 3.063, opening + 0.127, 0.284, 0.064, flip)
    // FH-217 still has the smooth gun bay covers, before the later
    // rectangular gas vents were introduced.
    hatch(p, 3.672, 2.414, 0.624, 0.279)
    hatch(p, 4.427, 2.399, 0.404, 0.15)
    // The aft stencil tucks under the retracted probe's access door.
    for (const [x, w, h, start, end] of [
      [2.945, 0.498, 0.075, 0.179, 0.289],
      [4.515, 0.803, 0.061, 0.377, 0.491],
    ]) {
      const a = side(x, start),
        b = side(x + w, end)
      const outline = `M${x} ${a}L${x + w} ${b}v${h}L${x} ${a + h}Z`
      p.c.strokeStyle = red
      p.c.lineWidth = 0.009
      p.c.stroke(new Path2D(outline))
    }
  } else {
    hatch(p, 3.131, 2.315, 0.286, 0.259)
    hatch(p, 4.091, 2.377, 0.729, 0.283)
    hatch(p, 5.51, 1.501, 0.183, 0.092)
    rect('#3d3228', 5.518, 1.514, 0.169, 0.065)
    for (let i = 0; i < 4; i++) rect('#d5b280', 5.542, 1.53 + i * 0.01, 0.12, 0.004)
    // Dark panel along the starboard nose gear door in the full-load
    // photograph. Follow the actual curve of the belly on the UV sheet.
    const edge = (v: number) =>
      seq(6.033, 6.603, 12).map((x) => {
        const [, y, z] = hull(x, v, s)
        return x + ' ' + transverse(y, z)
      })
    coat(p, '#2a2a27', 'M' + edge(0.781).concat(edge(0.926).reverse()).join('L') + 'Z', '#807f18')
  }
  // Letter height and spacing estimated against the canopy of 62-4234.
  code(p, 'U.S. AIR FORCE', 4.974, 1.816, 2.481, 0.253, flip)
  code(p, 'FH-234', 5.055, 2.142, 1.236, 0.26, flip)
  hatch(p, 5.196, 2.414, 0.509, 0.195)
  hatch(p, 6.231, 1.444, 0.394, 0.156)
  stencil(p, 6.244, 1.461, 0.352, 0.113, flip)
  path(red, 'M6.689 1.42h.227l-.114 .192Z')
  path(ivory, 'M6.706 1.43h.193l-.097 .164Z')
  path(red, 'M6.725 1.443h.155l-.078 .127Z')
  text('DANGER', 6.802, 1.485, 0.019, ivory, 0.82, flip)
  for (let i = 0; i < 3; i++) rect(ivory, 6.765 + i * 0.007, 1.496 + i * 0.016, 0.074 - i * 0.014, 0.004)
  if (flip) {
    rect('#dfaa4f', 6.764, 2.337, 0.309, 0.153)
    text('WARNING', 6.919, 2.393, 0.034, ink, 1, true)
    for (let j = 0; j < 4; j++) rect(ink, 6.78, 2.409 + 0.014 * j, 0.243, 0.005)
  } else {
    // Marked emergency canopy release on the port access panel.
    hatch(p, 6.874, 2.083, 0.384, 0.26)
    coat(p, yellow, 'M6.663 2.256l.138 -.093v.042h.306v.083h-.306v.041Z')
    text('RESCUE', 6.954, 2.259, 0.044, ink, 0.88)
    seal(p, 7.166, 2.16, 0.045)
  }
  for (const x of [6.274, 7.258, 7.557]) {
    for (let i = 0; i < 13; i++) wear(x + p.random() * 0.032, 1.358 + p.random() * 0.263, 0.51)
  }
  for (const x of [5.218, 5.843, 6.038, 6.259, 6.622, 6.947, 7.251]) p.disk('#423c32c1', x, 1.366, 0.0068)
  for (const x of [6.825, 7.379]) hatch(p, x, 2.544, 0.372, 0.16)
  // Recesses in the nose gear doors lie along the belly centreline.
  seam(p, 4.17, 3.41, 6.86, 3.41, 0.01)
  for (const x of [4.17, 6.86]) seam(p, x, 3.41, x, 3.75, 0.009)
}

export function thunderchiefBody(s: number) {
  const p = sheet(19.8, 3.8, 206, 4234 + s)
  const { profile, line, text } = p
  bare(p, 19.8, 3.8)
  // Break the cylinder into access bays and lightly sprung longitudinal
  // skins. Keep bare alloy in the fine fastener rows and lapped edges.
  const frames = [
    2.61,
    2.699,
    3.626,
    4.148,
    4.924,
    5.886,
    6.057,
    6.84,
    7.348,
    7.844,
    8.39,
    9.296,
    10.03,
    10.791,
    11.548,
    12.377,
    13.139,
    13.763,
    14.475,
    15.424,
    15.976,
    16.14,
    16.801,
    17.428,
    joint,
    18.61,
    19.8,
  ]
  const stringers = [0.046, 0.39, 0.721, 1.062, 1.358, 1.628, 1.973, 2.355, 2.721, 3.168, 3.496, 3.79]
  skins(p, frames, stringers)
  profile.bruises(3.24, 1.174, 12.68, 1.884, 58)
  for (const x of frames) {
    seam(p, x, 0, x, 3.8, 0.0032)
    if ([2.699, 6.057, 7.348, 10.791, 13.139, 15.424, 16.14].includes(x))
      studs(p, x + 0.019, 0, x + 0.019, 3.8, 0.044)
  }
  for (const v of stringers) {
    const from = v < 1.6 ? 4.12 : 2.61
    if ([0.721, 1.358, 2.355, 3.168].includes(v)) seam(p, from, v, 16.14, v, 0.0029)
    else studs(p, from, v, 16.14, v, 0.041, 0.0028)
  }
  for (const [x, v, w, h] of [
    [7.488, 2.214, 0.255, 0.121],
    [8.501, 2.386, 0.518, 0.207],
    [9.421, 2.421, 0.298, 0.117],
    [10.296, 2.331, 0.352, 0.163],
    [11.77, 2.382, 0.513, 0.214],
    [12.56, 2.431, 0.178, 0.124],
    [13.277, 2.48, 0.312, 0.149],
  ]) {
    hatch(p, x, v, w, h)
    seal(p, x + 0.054, v + h * 0.5, 0.024)
  }
  for (const x of [8.616, 10.953, 12.85, 13.85, 15.561]) {
    hatch(p, x, 0.96, 0.442, 0.222)
    if (x > 12) stencil(p, x + 0.124, 1.032, 0.193, 0.079, s < 0)
  }
  // Flush access panels and the internal bay doors.
  for (const x of [8.008, 9.443, 10.828, 12.526]) {
    hatch(p, x, 2.812, 0.715, 0.304)
    studs(p, x + 0.216, 2.817, x + 0.216, 3.105, 0.056)
    text('CAUTION', x + 0.453, 2.966, 0.028, ink, 1, s < 0)
    if (x > 11) runback(p, x + 0.683, 2.989, 0.382, 0.063)
  }
  for (const v of [3.182, 3.231]) seam(p, 8.057, v, 12.657, v, 0.009)
  for (const x of [8.057, 12.657]) seam(p, x, 3.182, x, 3.732, 0.011)
  for (const x of [8.651, 9.967, 11.171, 12.251]) hatch(p, x, 3.256, 0.239, 0.094)
  for (const x of [8.852, 11.211]) seal(p, x, 2.678, 0.043)
  // Follow the three small drain stubs on the lower engine bay.
  for (const [x, span] of [
    [13.946, 0.56],
    [14.585, 0.386],
    [15.141, 0.674],
  ]) {
    const [, y, z] = hull(x, 0.704, s)
    runback(p, x, transverse(y, z), span, 0.074)
  }
  if (s < 0) {
    const [, y, z] = hull(15.959, 0.719, s)
    runback(p, 15.955, transverse(y, z), 0.71, 0.072)
  }
  grille(p, 15.581, 2.393, 6, 0.145)
  grille(p, 13.582, 1.48, 5, 0.075)
  hatch(p, 15.064, 1.346, 0.253, 0.139)
  hatch(p, 13.698, 1.552, 0.29, 0.154)
  stencil(p, 13.743, 1.587, 0.193, 0.083, s < 0)
  // Two slim hazard bands disappear beneath the national insignia on
  // USAF photo 060901-F-1234S-013. The rear band meets the fin root.
  for (const x of [13.212, 15.405]) coat(p, red, `M${x} 0h.046v3.8h-.046Z`)
  star(p, 14.71, 1.916, 0.381)
  for (const x of [14.258, 14.497, 14.923]) {
    p.disk(ink, x, 2.513, 0.014)
    p.disk('#9faba6', x, 2.513, 0.007)
  }
  forward(p, s)
  // Silver tail panels behind the two warning bands.
  coat(p, alloy, 'M16.14 0H18.606V3.8H16.14Z', satin)
  for (const x of [16.26, 16.871, 17.462, 17.991]) seam(p, x, 0, x, 3.8)
  for (const v of [1.507, 1.961, 2.431]) seam(p, 16.14, v, joint, v)
  stencil(p, 16.34, 1.883, 0.266, 0.136, s < 0)
  hatch(p, 18.02, 1.904, 0.198, 0.136)
  // The aft portions of the four brake petals darken towards the hot rim.
  // Place the fastening rows just inside each moving edge, following
  // its curving projection over the sides of the convergent nozzle.
  for (const [x, w, fill, mask] of [
    [joint, 0.354, '#aaa9a1', '#825bc5'],
    [18.61, 0.251, '#98938a', '#8258cc'],
    [18.86, 0.349, '#908b84', '#8264c2'],
    [19.208, 0.356, '#827f7c', '#8269bf'],
    [19.562, 0.083, '#62605d', '#826ac9'],
  ] as const)
    coat(p, fill, `M${x} 0h${w}V3.8H${x}Z`, mask)
  for (const x of [joint, 18.61, 19.562]) seam(p, x, 0, x, 3.8, 0.005)
  for (const v of [0.25, 0.75]) {
    for (const x of seq(joint + 0.044, length - 0.079, 29)) {
      const [, y, z] = hull(x, v, s)
      for (const d of [-0.018, 0.018]) p.disk('#29252180', x, transverse(y, z) + d, 0.0046)
    }
  }
  for (let i = 0; i < 350; i++) {
    const u = 18.61 + p.random() * 0.91,
      v = p.random() * 3.8
    line(i % 2 ? '#2d292724' : '#d7c6aa29', u, v, u + 0.17 + p.random() * 0.021, v, 0.003)
  }
  deposit(p, s, [
    [18.32, 1.893, 0.321, 0],
    [18.55, 1.943, 0.526, 0.15],
    [19.631, 1.984, 1.24, 0.511],
  ])
  return p.finish(0.235)
}

// Paint a swept strip across a sequence of ribs, using the exact same
// control-surface stations as the geometry and the relief.
function strip(lead: (z: number) => number, aft: (z: number) => number, ys: number[]) {
  const edge = (x: (z: number) => number, z: number) => x(z) + ' ' + z
  return (
    'M' +
    ys.map((z) => edge(lead, z)).join('L') +
    'L' +
    [...ys]
      .reverse()
      .map((z) => edge(aft, z))
      .join('L') +
    'Z'
  )
}

function bayDoors(p: Sheet) {
  // The main wheel folds inward across two covers. Use a single engraved
  // outline around the rounded wheel recess on each side.
  const path =
    'M3.262 .724H4.149L4.572 1.215L4.25 1.651L4.199 2.384L4.352 2.651H3.855L3.706 2.383L3.69 1.672L3.261 1.494Z'
  coat(p, '#bdc1c0', path, '#825fc5')
  const cut = new Path2D(path)
  for (const [ctx, c] of [
    [p.c, '#363a3c'],
    [p.metal, '#5b61b1'],
  ] as const) {
    ctx.strokeStyle = c
    ctx.lineWidth = 0.009
    ctx.stroke(cut)
  }
  seam(p, 3.271, 1.495, 4.249, 1.651, 0.01)
  seam(p, 3.308, 0.724, 3.31, 1.5)
  for (const z of [0.854, 1.113, 1.36]) seal(p, 3.366, z, 0.03)
  for (const z of [1.761, 2.117, 2.382]) studs(p, 3.764, z, 4.155, z, 0.058)
  runback(p, 4.39, 1.3, 1.25, 0.182)
}

export function thudWing(s: number, upper: boolean, stab = false) {
  const offset = stab ? 16 : 7.3
  const w = stab ? 3.6 : 8.5,
    h = stab ? 2.75 : 5.45
  const p = sheet(w, h, stab ? 286 : 215, 1964 + s + (upper ? 2 : 0) + (stab ? 10 : 0))
  const { profile, random, wear } = p
  bare(p, w, h)
  const rows = stab ? tail : wing
  const le = (z: number) => section(rows, z)[0] - offset
  const te = (z: number) => section(rows, z)[1] - offset
  const spar = (z: number) => (stab ? le(z) + 0.21 * (te(z) - le(z)) : droop(z) - offset)
  const rear = (z: number) => (stab ? le(z) + 0.79 * (te(z) - le(z)) : flap(z) - offset)
  const split = (z: number) => spoiler(z) - offset
  const stations = stab
    ? seq(0.556, tailTip - 0.09, 9)
    : [0.664, 0.92, 1.302, 1.67, 2.032, 2.437, 2.734, 2.94, 3.33, 3.7, 4.105, 4.464, 4.82, 5.03]
  const outer = stab ? stations : stations.filter((z) => z >= 2.032)
  const changes = ['#baa99025', '#c4c6bf46', '#6e819531', '#9b9f9e3b']
  const polishes = ['#8256af99', '#825bcc55', '#824fcd85', '#8268b177']
  const centre = (z: number) => (le(z) + te(z)) * 0.5
  const light = (z: number) => le(z) + 0.054
  const panels = [le, spar, centre, ...(!stab && upper ? [split] : []), rear, te]
  for (let i = 1; i < panels.length; i++) {
    const a = panels[i - 1],
      b = panels[i]
    profile.ribs(a, b, stations, 0.77)
    for (let j = 1; j < stations.length; j++) {
      const z = stations[j - 1],
        end = stations[j]
      const tint = Math.floor(random() * 4)
      coat(p, changes[tint], strip(a, b, [z, end]), polishes[tint])
      if (z > 1.55 || stab) studs(p, a(z), z, b(z), z, 0.043, 0.003)
    }
  }
  profile.knocks(le, outer[0], outer.at(-1)!, 18)
  profile.bruises(stab ? 0.65 : 2, 1, stab ? 1.7 : 3.9, stab ? 1.286 : 2.543, stab ? 9 : 23)
  coat(p, '#c7c9c4', strip(le, light, outer), '#824ada')
  for (const z of outer) {
    for (let i = 0; i < 5; i++) wear(le(z) + random() * 0.063, z + random() * 0.024, 0.61)
  }
  function jointAcross(fn: (z: number) => number, from: number, to: number, t = 0.004) {
    seam(p, fn(from), from, fn(to), to, t)
  }
  if (stab) {
    jointAcross(spar, 0.74, 2.423)
    jointAcross(rear, 0.74, 2.423)
    for (const z of [1.316, 2.023, 2.433]) seam(p, le(z), z, te(z), z)
    hatch(p, 0.929, 0.904, 0.204, 0.19)
    return p.finish(0.244)
  }

  // The intake shoulder shares this sheet with the wing. A narrow bright
  // strip folds around the forward-swept lip. The duct interior has its
  // own material, so the marks end on the metal exterior.
  coat(p, '#c7c9c4', 'M.361 1.445L1.508 .695H1.661L.467 1.461Z', '#824ada')
  seam(p, 0.46, 1.454, 1.637, 0.706)
  seam(p, 1.641, 0.71, 2.655, 0.71)
  seam(p, 1.424, 0.873, 1.424, 1.524)
  seam(p, 1.994, 0.706, 1.994, 1.625)
  seam(p, 2.643, 0.706, 2.643, 1.884)
  for (const z of [0.91, 1.237, 1.457]) studs(p, 1.45, z, 3.49, z, 0.046)
  hatch(p, 1.544, 1.099, 0.309, 0.239)
  if (upper) {
    hatch(p, 2.152, 0.831, 0.327, 0.137)
    footTraffic(p, s, 1.182, 0.923, 2.528, s > 0 ? 0.36 : 0.2)
  } else bayDoors(p)
  for (const z of [2.032, 3.7, 5.03]) seam(p, le(z), z, te(z), z)
  // Large USAF on the upper starboard and lower port panels, its U
  // inboard. The insignia on the opposite pair follows the half-chord.
  const sweep = Math.atan2(1, 0.87)
  if (s > 0 === upper) star(p, 13.073 - offset, 3.656, 0.381, sweep - Math.PI)
  else code(p, 'USAF', 12.751 - offset, 3.121, 2.558, 0.829, true, sweep - Math.PI)
  jointAcross(spar, 2.032, 5.03, 0.011)
  jointAcross(rear, 0.92, 5.03, 0.012)
  for (const z of [0.92, 3.7, 5.03]) seam(p, rear(z), z, te(z), z, 0.01)
  for (const z of [2.032, 5.03]) seam(p, le(z), z, spar(z), z, 0.009)
  if (upper) {
    jointAcross(split, 0.92, 4.82, 0.011)
    for (const z of [0.92, 1.67, 2.94, 3.7, 4.82]) seam(p, split(z), z, rear(z), z, 0.009)
    for (const z of [1.181, 1.865, 2.625, 3.221, 3.99, 4.51]) {
      seal(p, split(z) - 0.087, z, 0.024)
      p.text('NO STEP', rear(z) + 0.173, z, 0.026, ink, 0.88, s < 0)
    }
  } else {
    for (const z of [2.894, 3.393, 4.041, 4.801]) {
      const x = rear(z) - 0.182
      seal(p, x, z, 0.042)
      runback(p, x + 0.04, z, 0.461, 0.057)
    }
  }
  for (const z of [1.031, 1.816, 2.367, 3.461, 3.904, 4.833]) {
    const x = rear(z)
    p.rect('#858788', x - 0.053, z - 0.017, 0.12, 0.034)
    p.disk(ink, x - 0.027, z, 0.007)
    p.disk(ink, x + 0.039, z, 0.007)
    runback(p, x + 0.056, z, 0.316, 0.025)
  }
  return p.finish(0.238)
}

export function thudFin(s: number, lower = false) {
  if (lower) {
    const p = sheet(3.8, 0.8, 253, 642 + s)
    bare(p, 3.8, 0.8)
    const le = (v: number) => section(ventral, -0.7 - v)[0] - 14
    const te = (v: number) => section(ventral, -0.7 - v)[1] - 14
    p.profile.ribs(le, te, seq(0.05, 0.747, 5), 0.69)
    coat(p, ivory, 'M0 0H2.05V.8H0Z', dielectric)
    seam(p, 2.05, 0, 2.05, 0.8)
    seam(p, 2.16, 0.193, 3.32, 0.193)
    for (const x of [2.42, 2.758]) seam(p, x, 0, x, 0.618)
    return p.finish(0.142)
  }
  const p = sheet(5.4, 3.5, 322, 2342 + s)
  bare(p, 5.4, 3.5)
  const le = (v: number) => section(fin, 4 - v)[0] - 14
  const te = (v: number) => section(fin, 4 - v)[1] - 14
  const hinge = (v: number) => rudder(4 - v) - 14
  const rows = seq(0.93, 2.93, 10)
  p.profile.ribs(le, hinge, rows, 0.826)
  p.profile.ribs(hinge, te, rows, 0.632)
  for (const v of rows) studs(p, le(v), v, te(v), v, 0.046, 0.0029)
  for (const v of [0.449, 0.913, 1.803, 2.93]) seam(p, le(v), v, te(v), v, 0.0033)
  coat(p, '#a5a9ae36', strip(hinge, te, rows), '#8262ac85')
  seam(p, hinge(0.93), 0.93, hinge(2.93), 2.93, 0.012)
  for (const v of [0.93, 2.93]) seam(p, hinge(v), v, te(v), v, 0.01)
  for (const v of [1.07, 1.717, 2.322, 2.803]) {
    p.rect('#6a6f72', hinge(v) - 0.018, v - 0.019, 0.054, 0.038)
    runback(p, hinge(v) + 0.02, v, 0.21, 0.035)
  }
  for (const x of [1.873, 2.673, 3.217]) studs(p, x, 1.497, x, 3.171, 0.043)
  coat(p, ivory, 'M0 0H5.4V.392H0Z', dielectric)
  seam(p, le(0.392), 0.392, te(0.392), 0.392)
  // Aircraft s/n 62-4234 in USAF photo 060901-F-1234S-013. The remaining
  // five digits are centred below the shield and ahead of the rudder.
  code(p, '24234', 2.705, 2.426, 1.236, 0.284, s < 0)
  tacticalAirCommand(p, 3.512, 1.532)
  for (const [x, v] of [
    [3.5, 2.009],
    [3.593, 2.034],
    [2.16, 2.188],
  ]) {
    p.disk(ink, x, v, 0.017)
    p.disk('#73736f', x, v, 0.009)
  }
  return p.finish(0.204)
}
