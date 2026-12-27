import { MathUtils } from 'three'
import { section } from './geometry'
import { body, sideV, crownV, keelV, wing, tail, guns, outerStations } from './a1hShape'
import { insignia } from './phantomPaint'
import { sheet } from './paint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const sequence = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
export const gull = '#b7b6ac',
  chalk = '#efefe7'
const ink = '#1c2021',
  orange = '#dc4123',
  yellow = '#ffc646'

// The octagonal corners of the Navy's numbers are important at side-view
// scale. Draw the modex in paint metres to avoid platform font substitution.
function number(
  p: Sheet,
  value: string,
  x: number,
  y: number,
  h: number,
  flip: boolean,
  angle = 0,
  aspect = 1,
) {
  const shapes: Record<string, string> = {
    '3': 'M0 .54L.54 0H2.81L3.35 .54V2.11L2.95 2.5L3.35 2.89V4.46L2.81 5H.54L0 4.46V3.9H.73V4.14L.9 4.31H2.45L2.62 4.14V3.02L2.4 2.82H1.16V2.15H2.4L2.62 1.94V.86L2.45 .69H.9L.73 .86V1.07H0Z',
    '5': 'M0 0H3.35V.69H.73V2.03H2.81L3.35 2.57V4.46L2.81 5H.54L0 4.46V3.88H.73V4.14L.9 4.31H2.45L2.62 4.14V2.89L2.45 2.72H0Z',
    '7': 'M0 0H3.35V.69L1.23 5H.39L2.54 .69H.73V1.28H0Z',
    '4': 'M2 0H3V3.3H3.5V4H3V5H2.25V4H0V3.25ZM2.25 1L.86 3.3H2.25Z',
    '0': 'M.54 0H2.81L3.35 .54V4.46L2.81 5H.54L0 4.46V.54ZM.9 .69L.73 .86V4.14L.9 4.31H2.45L2.62 4.14V.86L2.45 .69Z',
    '9': 'M.54 0H2.81L3.35 .54V4.46L2.81 5H.54L0 4.46V3.84H.73V4.14L.9 4.31H2.45L2.62 4.14V2.96H.54L0 2.42V.54ZM.9 .69L.73 .86V2.1L.9 2.27H2.62V.86L2.45 .69Z',
    A: 'M0 5L1.33 0H2.28L3.68 5H2.94L2.56 3.62H1.05L.69 5ZM1.8 .86L1.22 2.96H2.4Z',
    K: 'M0 0H.69V2.47L2.7 0H3.56L1.94 2.05L3.62 5H2.81L1.47 2.62L.69 3.53V5H0Z',
  }
  const c = p.c
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(((flip ? -1 : 1) * h * aspect) / 5, h / 5)
  c.translate(0.31 - 2 * value.length, -2.5)
  c.fillStyle = ink
  for (const a of value) {
    if (shapes[a]) c.fill(new Path2D(shapes[a]), 'evenodd')
    c.translate(4, 0)
  }
  c.restore()
}

// VA-176's bumblebee faces aft, driving its sting along the spine towards
// the cockpit. The lightning flash continues across the dorsal fillet.
function bee(p: Sheet) {
  const { c, path, disk } = p
  c.save()
  c.translate(8.42, sideV(8.42, 0.619))
  c.scale(0.01, 0.01)
  path(orange, 'M9 -11Q46 1 98 -34L87 -18L119 -26L99 3L85 6L94 -4Q54 13 14 9L24 15L5 12Z')
  path(ink, 'M-27 4L-171 -32L-58 -15C-28 -27 -17 -11 -8 -9L-4 9Q-19 29 -48 14Z')
  path(yellow, 'M-75 -17Q-63 -15 -63 -7L-42 0Q-50 -7 -47 -17Q-61 -20 -75 -17Z')
  path(yellow, 'M-42 -16Q-34 2 -47 14L-32 16Q-18 1 -31 -13Z')
  path(yellow, 'M-24 -11Q-14 3 -23 15L-11 13L-3 -5Z')
  path(ink, 'M-15 -4Q-70 -28 -94 -55Q-66 -49 -18 -21L-54 -38L-49 -27L-8 -14Z')
  path(chalk, 'M-20 -13L-83 -49Q-68 -34 -20 -13')
  disk(ink, -8, -13, 13)
  disk(yellow, -8, -13, 12)
  disk(chalk, -1, -17, 5.1)
  disk(ink, 1, -17, 2.1)
  path(
    ink,
    'M-20 -24L7 -19L4 -16L-15 -19ZM-18 -14Q-39 -35 -44 -36Q-33 -36 -18 -18ZM4 1Q-1 19 24 11L16 17Q-10 26 -6 3Z',
  )
  path(yellow, 'M5 8Q34 7 32 17Q25 23 0 16L17 14Z')
  c.restore()
}

// The lower R-3350 plume turns up over the root, as on VA-176's 407.
// Each station gives x, centre on the developed hull, radius, opacity,
// then the same joint on both sheets (hull ordinate and wing |z|).
const lowerTrail = [
  [1.666, 1.999, 0.052, 0.25, 2.22, 0.6],
  [1.865, 1.999, 0.126, 1, 2.22, 0.6],
  [2.41, 2.048, 0.174, 0.96, 2.215, 0.604],
  [2.601, 2.048, 0.202, 0.94, 2.214, 0.616],
  [2.61, 2.047, 0.203, 0.94, 2.171, 0.633],
  [2.63, 2.043, 0.205, 0.94, 2.136, 0.647],
  [2.68, 2.033, 0.21, 0.93, 2.088, 0.665],
  [2.75, 2.014, 0.216, 0.92, 2.045, 0.68],
  [2.82, 1.989, 0.22, 0.91, 2.015, 0.69],
  [2.95, 1.939, 0.226, 0.89, 1.922, 0.714],
  [3.05, 1.901, 0.23, 0.86, 1.878, 0.724],
  [3.25, 1.845, 0.233, 0.81, 1.85, 0.735],
  [3.54, 1.809, 0.236, 0.75, 1.837, 0.745],
  [4, 1.815, 0.255, 0.65, 1.857, 0.748],
  [4.652, 1.877, 0.288, 0.5, 1.945, 0.725],
  [5.25, 1.95, 0.286, 0.312, 2.07, 0.657],
  [5.621, 1.998, 0.27, 0.189, 2.208, 0.587],
  [6.592, 2.085, 0.346, 0, 2.46, 0.5],
]

function lowerExhaust(p: Sheet, s: number, surface: 'body' | 'upper' | 'lower') {
  const hull = surface === 'body'
  const under = surface === 'lower'
  // Preserve the distance from the streak centre in units of plume radius.
  // This keeps the noise and coverage aligned as the stain fans out over the fillet.
  const spread = 1.88
  deposit(
    p,
    s,
    lowerTrail.map(([x, v, radius, opacity, joint, z]) =>
      hull ? [x, v, radius, opacity] : [x, z + (v - joint) * spread, radius * spread, opacity],
    ),
    {
      offset: hull ? 0 : 2.36,
      bounds: hull ? undefined : [2.56, under ? 2.74 : 5.94, 0.38, 1.36],
      // Just the lip catches soot underneath. Match both faces at the leading edge.
      fade: under ? (x, z) => 1 - MathUtils.smoothstep(x - section(wing, z)[0], 0, 0.032) : undefined,
    },
  )
}

export function fuselage(s: number) {
  const p = sheet(12, 3.38, 266, 1966 + s)
  const { rect, profile, joint, rivets, text, line, panel, path } = p
  const flip = s < 0
  rect(gull, 0, 0, 12, 3.38)
  // Curved white lower demarcation follows the tailpost.
  for (const x of sequence(0.22, 11.24, 640)) {
    const [, keel] = section(body, x)
    const edge = sideV(x, keel * 0.56)
    rect(chalk, x - 0.011, edge, 0.024, 3.38 - edge)
  }
  // Outline of the retracted tailwheel bay follows the taper at the keel.
  const ends = [8.674, 9.532]
  for (const x of ends) joint(x, keelV(x) - 0.127, x, keelV(x), 0.008)
  for (const y of [0.004, 0.127]) {
    for (const x of sequence(ends[0], ends[1], 16).slice(1)) {
      const start = x - (ends[1] - ends[0]) / 16
      line('#463f39b8', start, keelV(start) - y, x, keelV(x) - y, 0.006)
    }
  }
  // The anti-glare panel narrows either side of the windscreen. Follow
  // the developed surface so the painted edge stays level alongside it.
  for (const x of sequence(0.234, 4.724, 469)) {
    const [roof] = section(body, x)
    const depth = section(
      [
        [0.234, 0.008],
        [0.68, 0.041],
        [1.44, 0.05],
        [1.794, 0.073],
        [2.312, 0.137],
        [3.38, 0.231],
        [4.148, 0.178],
        [4.724, 0],
      ],
      x,
    )[0]
    rect(ink, x - 0.006, 0, 0.013, sideV(x, roof - depth))
  }
  // Navy aircraft on deck with stern code AK and modex 409. Positions
  // checked against VA-176's 1966 photograph in DANAS, volume 1.
  number(p, '409', 0.892, 1.666, 0.442, flip)
  insignia(p, 6.69, sideV(6.69, 0.097), 0.426)
  text('NAVY', 8.343, sideV(8.343, 0.001), 0.278, ink, 1.02, flip)
  text('USS INTREPID', 8.343, sideV(8.343, 0.321), 0.083, ink, 1.11, flip)
  text('VA-176', 8.343, sideV(8.343, -0.178), 0.127, ink, 1.1, flip)
  text('E', 5.827, sideV(5.827, 0.56), 0.276, orange, 1, flip)
  bee(p)
  const frames = [
    0.244, 0.633, 1.447, 1.73, 2.18, 2.937, 3.74, 4.92, 5.44, 6.145, 7.303, 8.805, 9.521, 10.29, 11.01,
  ]
  const stringers = [0.61, 0.948, 1.241, 1.652, 1.94, 2.23, 2.525]
  profile.panels(frames, stringers, 0.76)
  for (const x of frames) {
    const top = crownV(x),
      end = keelV(x)
    if (x < 2.8 || x > 4.5) joint(x, top, x, end)
    rivets(x + 0.024, top, x + 0.024, end, 0.04, 0.0034)
  }
  for (const v of stringers) {
    rivets(0.27, v, 10.41, v, 0.042, 0.003)
    if (v !== 1.652) line('#17171735', 1.72, v, 9.73, v, 0.0031)
  }
  for (const x of sequence(1.93, 9.1, 26)) rivets(x, 0.964, x, 2.28, 0.042, 0.0033)
  for (const y of [0.853, 1.301, 2.028, 2.452]) joint(0.34, y, 1.446, y)
  for (const x of [0.659, 1.406]) rivets(x, 0.58, x, 2.73, 0.112, 0.009)
  // Ring of louvres and recesses at the cowl, armour plates and dive brakes.
  for (const y of [1.052, 1.273, 1.542, 1.796, 2.023, 2.255]) joint(1.46, y, 1.785, y, 0.009)
  panel(2.287, 1.821, 0.577, 0.178)
  panel(3.045, 1.184, 1.191, 0.615, 0.054)
  panel(4.412, 1.297, 0.394, 0.326)
  path('#86877938', 'M4.771 1.215H5.921L6.066 2.326H4.852Z')
  for (const [a, b, x, y] of [
    [4.77, 1.215, 5.921, 1.215],
    [5.921, 1.215, 6.066, 2.326],
    [6.066, 2.326, 4.852, 2.326],
    [4.852, 2.326, 4.77, 1.215],
  ])
    joint(a, b, x, y, 0.008)
  for (const v of [1.35, 2.152]) rect('#515351', 4.77, v, 0.088, 0.035)
  for (const x of [3.83, 4.25, 4.52]) text('NO STEP', x, 1.135, 0.038, ink, 0.91, flip)
  text('A-1H   137543', 2.508, 1.358, 0.053, ink, 0.91, flip)
  text('RESCUE', 3.24, 1.233, 0.051, '#9b341f', 1, flip)
  line(ink, 2.805, 1.27, 2.805, 1.829, 0.018)
  for (const x of [2.78, 4.77, 5.966, 7.684, 7.995, 8.548, 8.846, 9.018]) {
    const y = sideV(x, -0.245)
    runback(p, x, y, 0.223, 0.022)
    p.layer('grime', () => {
      for (let i = 0; i < 5; i++) {
        const q = x + p.random() * 0.067
        line(
          '#33281835',
          q,
          y - 0.011,
          q + p.random() * 0.086,
          y + 0.081 + p.random() * 0.314,
          0.004 + p.random() * 0.007,
        )
      }
    })
  }
  // The upper stack stays clear of the root.
  deposit(p, s, [
    [1.666, 1.483, 0.052, 0.25],
    [1.865, 1.483, 0.126, 1],
    [2.655, 1.449, 0.163, 0.94],
    [3.54, 1.466, 0.219, 0.74],
    [4.652, 1.509, 0.288, 0.5],
    [5.621, 1.549, 0.27, 0.189],
    [6.592, 1.569, 0.346, 0],
  ])
  lowerExhaust(p, s, 'body')
  for (const lower of [false, true]) {
    for (let i = 0; i < 17; i++) {
      const x = 1.952 + p.random() * 3.52
      const v = lower ? section(lowerTrail, x)[0] : 1.483
      p.layer('grime', () =>
        line(
          '#311c0bb5',
          x,
          v + 0.046,
          x + p.random() * 0.045,
          v + 0.07 + p.random() * 0.311,
          0.003 + p.random() * 0.007,
        ),
      )
    }
  }
  for (const x of [1.922, 3.46, 4.87]) runback(p, x, 2.509, 0.88, 0.045)
  return p.finish(0.53)
}

export function rudder(s: number) {
  const p = sheet(4.8, 3.5, 367, 4245 + s)
  const { path, rect, joint, rivets, profile, line } = p
  // Local sheet x starts at station 7.2, ordinate descends from +3.22.
  rect(gull, 0, 0, 4.8, 3.5)
  // The white horn balance projects forward over the top of the hinge.
  path(chalk, 'M3.724 0H4.8V3.5H3.991L3.91 2.52V.649H3.724Z')
  path(
    orange,
    'M1.59 2.46L2.312 2.25L2.121 2.423Q2.865 2.191 3.118 1.79L2.955 1.831L3.541 1.332L3.355 1.342L3.911 .277L3.775 .981L3.929 .839L3.606 1.499L3.865 1.434L3.208 1.989L3.406 1.975Q2.924 2.413 1.756 2.664Z',
  )
  // Starboard deck view, 137543 aboard Intrepid. The AK straddles the
  // hinge and the wider bureau number extends onto the fixed fin.
  number(p, 'AK', 3.905, 1.368, 0.853, s < 0)
  number(p, '37543', 3.72, 2.025, 0.294, s < 0, 0, 1.29)
  number(p, '09', 4.258, 0.459, 0.157, s < 0)
  if (s < 0) {
    line(ink, 2.572, 2.183, 2.713, 2.305, 0.026)
    line(ink, 2.572, 2.305, 2.713, 2.183, 0.026)
  }
  for (const x of [3.267, 3.477, 3.938, 4.423]) rivets(x, 0.15, x, 2.831, 0.035, 0.003)
  for (const y of sequence(0.261, 2.953, 10)) rivets(2.915, y, 4.78, y, 0.029, 0.003)
  joint(3.724, 0.08, 3.724, 0.649, 0.012)
  joint(3.724, 0.649, 4.099, 0.649, 0.011)
  joint(3.91, 0.649, 3.91, 2.52, 0.012)
  joint(3.91, 2.52, 3.991, 3.342, 0.009)
  // Two distinct tabs on the rudder trailing edge.
  for (const [a, b, x] of [
    [0.643, 1.329, 4.412],
    [1.369, 2.349, 4.461],
  ]) {
    joint(x, a, x + 0.045, b, 0.007)
    line(ink, x, a, 4.763, a, 0.006)
    line(ink, x + 0.045, b, 4.763, b, 0.006)
  }
  profile.panels([2.655, 3.49, 3.94, 4.38, 4.62], [0.15, 0.84, 1.59, 2.02, 2.51, 2.95], 0.73)
  return p.finish(0.293)
}

export function wingSkin(s: number, upper: boolean) {
  const p = sheet(3.84, 7.66, 306, 875 + s + (upper ? 7 : 0))
  const { path, profile, rivets, rect, joint, disk, panel, text } = p
  const le = (z: number) => section(wing, z)[0] - 2.36
  const te = (z: number) => section(wing, z)[1] - 2.36
  const spar = (z: number) => le(z) + 0.25 * (te(z) - le(z))
  const hinge = (z: number) => te(z) - 0.502 + 0.035 * z
  rect(upper ? gull : chalk, 0, 0, 3.84, 7.66)
  path(chalk, 'M2.757 3.87L2.475 7.185L2.476 7.47H3.84V3.87Z')
  if (upper) {
    path('#343432', 'M.682 .716H3.632V1.087L.625 1.101Z')
    text('WALKWAY', 1.656, 0.932, 0.048, '#9b9b91', 0.965, s < 0)
    footTraffic(p, s, 1.3, 0.882, 1.91, s > 0 ? 0.873 : 0.29)
  }
  if ((upper && s > 0) || (!upper && s < 0)) insignia(p, 1.521, upper ? 5.828 : 6.617, 0.379, -Math.PI / 2)
  if (upper && s < 0) {
    number(p, '409', 1.538, 4.745, 0.456, true, -Math.PI / 2)
    number(p, 'AK', 1.535, 5.984, 0.739, true, -Math.PI / 2)
  }
  const ribs = sequence(0.705, 7.257, 20)
  profile.ribs(le, spar, ribs, 0.56)
  profile.ribs(spar, hinge, ribs, 0.82)
  profile.ribs(hinge, te, ribs, 0.523)
  profile.knocks(le, 1.03, 7.37, 10)
  for (const z of ribs) {
    rivets(le(z) + 0.05, z, te(z) - 0.015, z, 0.037, 0.003)
    rivets(spar(z), z + 0.018, hinge(z) - 0.02, z + 0.018, 0.035, 0.003)
  }
  for (const z of [1.32, 2.573, 3.588, 4.795, 5.999, 7.215])
    joint(le(z), z, te(z), z, z === 3.588 ? 0.017 : 0.003)
  for (const f of [le, spar, hinge]) {
    const a = f === le ? 0.066 : 0
    joint(f(0.76) + a, 0.76, f(7.23) + a, 7.23, f === hinge ? 0.011 : 0.0035)
  }
  for (const z of [1.231, 2.738, 3.722, 5.467, 6.886])
    rect('#44423e', hinge(z) - 0.016, z - 0.04, 0.065, 0.08)
  joint(hinge(3.87), 3.87, te(3.87), 3.87, 0.01)
  if (upper) {
    panel(1.032, 2.697, 1.236, 0.836, 0.013)
    joint(1.027, 3.126, 2.26, 3.126)
    for (const z of guns) {
      disk(ink, 1.752, z, 0.057)
      disk('#9e2b20', 1.752, z, 0.048)
    }
  } else {
    // Wheel doors, ammunition access and ejection ports.
    panel(0.417, 1.407, 1.798, 1.069, 0.184)
    joint(0.478, 1.941, 2.093, 1.941, 0.009)
    for (const z of guns) {
      rect('#171b19', 1.606, z - 0.023, 0.137, 0.049)
      runback(p, 1.742, z, 0.338, 0.036)
    }
    for (const z of outerStations) {
      panel(1.313, z - 0.112, 0.198, 0.224)
      panel(1.815, z - 0.086, 0.155, 0.172)
    }
  }
  for (const z of guns) gunResidue(p, s, le(z), z, 0.077, upper ? 0.51 : 0.663)
  for (const z of [1.113, 2.579, 5.423, 6.975]) {
    disk('#3e4144', 1.173, z, 0.058)
    disk('#b3b0a7', 1.173, z, 0.052)
    rivets(1.147, z, 1.199, z, 0.026, 0.004)
  }
  lowerExhaust(p, s, upper ? 'upper' : 'lower')
  return p.finish(0.355)
}

export function stabilizer(upper: boolean) {
  const p = sheet(2.03, 3.118, 357, 6710)
  p.rect(upper ? gull : chalk, 0, 0, 2.03, 3.118)
  p.rect(chalk, 1.474, 0, 0.573, 3.118)
  const rib = (z: number) => section(tail, z)[0] - 9.156
  const ys = sequence(0.18, 2.927, 12)
  for (const z of ys) p.rivets(rib(z), z, 1.86, z, 0.031, 0.003)
  p.profile.ribs(rib, () => 1.473, ys, 0.66)
  p.profile.ribs(
    () => 1.487,
    () => 1.861,
    ys,
    0.528,
  )
  p.joint(1.475, 0.1, 1.475, 3.116, 0.01)
  p.joint(0.5, 0.2, 1.212, 2.993)
  p.panel(1.655, 0.385, 0.265, 1.377, 0.003)
  return p.finish(0.27)
}

export function bladePaint() {
  const p = sheet(0.334, 2.061, 536, 782)
  p.rect('#272829', 0, 0, 0.334, 2.061)
  p.rect('#938879', 0, 0, 0.334, 0.296)
  p.rect(chalk, 0, 1.828, 0.334, 0.234)
  p.rect('#c13625', 0, 1.905, 0.334, 0.077)
  p.rect('#aaa895', 0.002, 0.38, 0.016, 1.44)
  p.disk('#d39e39', 0.167, 0.694, 0.035)
  p.disk('#882f26', 0.167, 0.694, 0.027)
  p.rect('#dab43d', 0.149, 0.687, 0.036, 0.014)
  for (let i = 0; i < 80; i++) p.wear(0.009 + 0.021 * p.random(), 0.66 + 1.371 * p.random(), 0.56)
  return p.finish(0.18)
}
