import { section } from './geometry'
import { crownV, keelV, sideV, wing, tail, guns } from './hurricaneShape'
import { sheet } from './paint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const sequence = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n))

// Temperate Land Scheme, before the June 1940 change to Sky.
export const night = '#20232a',
  white = '#e9e9df',
  earth = '#795c40',
  green = '#424d36'
const red = '#b1352b',
  blue = '#172d56',
  yellow = '#eeb02c'
const underside = (s: number) => (s > 0 ? night : white)
const inch = 0.0254

// Type B (2:5), A (1:3:5) and A1 (1:3:5:7). These predate the narrow
// white and yellow rings of the Spitfire IX in this collection.
function roundel(p: Sheet, x: number, y: number, inches: number, type: 'B' | 'A' | 'A1') {
  const r = (inches * inch) / 2
  if (type === 'A1') p.disk(yellow, x, y, r)
  const outer = type === 'A1' ? (r * 5) / 7 : r
  p.disk(blue, x, y, outer)
  if (type !== 'B') p.disk(white, x, y, (outer * 3) / 5)
  p.disk(red, x, y, (outer * (type === 'B' ? 2 : 1)) / 5)
  p.metal.fillStyle = '#80680985'
  p.metal.beginPath()
  p.metal.arc(x, y, r, 0, Math.PI * 2)
  p.metal.fill()
}

// Angular lettering and the square-cornered serial seen on P2902.
// Keep the R forward on both sides. Reading from the tail on starboard
// gives DX • R, with the final 2 of the serial overlapping the D.
function identity(p: Sheet, s: number) {
  const shapes = {
    D: 'M0 0 H22 Q30 0 30 9 V51 Q30 60 22 60 H0 Z M7 7 V53 H20 Q23 53 23 50 V10 Q23 7 20 7 Z',
    X: 'M0 0 H8 L18 22 L28 0 H36 L22 30 L36 60 H28 L18 38 L8 60 H0 L14 30 Z',
    R: 'M0 0 H22 Q30 0 30 9 V23 Q30 31 21 32 L31 60 H23 L13 32 H7 V60 H0 Z M7 7 V25 H20 Q23 25 23 22 V10 Q23 7 20 7 Z',
    P: 'M0 0 H25 L31 6 V26 L25 32 H6 V60 H0 Z M6 6 V26 H22 L25 23 V9 L22 6 Z',
    '2': 'M0 6 L6 0 H25 L31 6 V19 L6 46 V54 H31 V60 H0 V44 L25 17 V9 L22 6 H9 L6 9 V15 H0 Z',
    '9': 'M0 6 L6 0 H25 L31 6 V54 L25 60 H6 L0 54 V48 H6 V51 L9 54 H22 L25 51 V33 H6 L0 27 Z M6 9 V24 L9 27 H25 V9 L22 6 H9 Z',
    '0': 'M0 6 L6 0 H25 L31 6 V54 L25 60 H6 L0 54 Z M6 9 V51 L9 54 H22 L25 51 V9 L22 6 H9 Z',
  }
  function letter(glyph: keyof typeof shapes, x: number, y: number, h: number, colour: string) {
    p.c.save()
    p.c.translate(x, sideV(x, y))
    p.c.scale((s * h) / 60, h / 60)
    p.c.translate(glyph === 'X' ? -18 : -15, -30)
    p.c.fillStyle = colour
    p.c.fill(new Path2D(shapes[glyph]), 'evenodd')
    p.c.restore()
  }
  roundel(p, 5.79, sideV(5.79, -0.247), 36, 'A1')
  letter('R', 5.055, -0.166, 30 * inch, '#a3a6a4')
  letter('D', s > 0 ? 6.55 : 7.07, -0.166, 30 * inch, '#a3a6a4')
  letter('X', s > 0 ? 7.05 : 6.56, -0.166, 30 * inch, '#a3a6a4')
  const serial = ['P', '2', '9', '0', '2'] as const
  serial.forEach((g, i) => letter(g, 7.49 + s * (i - 2) * 0.152, -0.203, 8 * inch, '#141514'))
}

// Quarter-turn fasteners, larger and more widely spaced than flush rivets.
function catches(p: Sheet, x: number, y: number, u: number, v: number, pitch = 0.114) {
  const n = Math.round(Math.hypot(u - x, v - y) / pitch)
  for (const t of sequence(0, 1, Math.max(1, n))) {
    const a = x + (u - x) * t,
      b = y + (v - y) * t
    p.profile.fastener(a, b, 0.01)
    p.disk('#171815aa', a, b, 0.012)
    p.disk('#b6ae97ac', a, b, 0.009)
    p.line('#151914', a - 0.007, b + 0.002, a + 0.007, b - 0.002, 0.0027)
  }
}

// Raised linen tape over the stitched ribs on the control surfaces. No
// exposed aluminium at the edges, even at full weathering.
function tape(p: Sheet, x: number, y: number, u: number, v: number, width = 0.027) {
  p.line('#e4e0cc21', x, y, u, v, width)
  p.line('#1e160e33', x, y + width / 2, u, v + width / 2, 0.003)
  p.metal.strokeStyle = '#918305'
  p.metal.lineWidth = width
  p.metal.beginPath()
  p.metal.moveTo(x, y)
  p.metal.lineTo(u, v)
  p.metal.stroke()
}

// The rear fuselage is doped fabric over longitudinal stringers. Carry
// their shallow ridges through the painted codes, converging with the
// developed girth towards the sternpost. No rows of skin rivets here.
function turtledeck(p: Sheet) {
  const stations = sequence(4.79, 8.86, 28).map((x) => [x, crownV(x), keelV(x)])
  p.metal.fillStyle = '#80830497'
  p.metal.fillRect(4.79, 0, 4.1, 2.6)
  for (let i = 1; i < 17; i++) {
    const ridge = new Path2D()
    for (const [x, top, bottom] of stations) ridge.lineTo(x, top + ((bottom - top) * i) / 17)
    for (const [width, level] of [
      [0.052, '#89840950'],
      [0.026, '#8e810690'],
      [0.011, '#967907'],
    ] as const) {
      p.metal.strokeStyle = level
      p.metal.lineWidth = width
      p.metal.stroke(ridge)
    }
    p.c.strokeStyle = '#d1c9a60e'
    p.c.lineWidth = 0.013
    p.c.stroke(ridge)
  }
}

export function hurricaneBody(s: number) {
  const p = sheet(9.6, 2.6, 420, 2902 + s)
  const { rect, path, disk, text, joint, rivets, profile } = p
  const port = s > 0
  // B pattern. The patches on opposite sides have common break points
  // over the crown but sweep in different directions below it.
  rect(earth, 0, 0, 9.6, 2.6)
  path(
    green,
    port
      ? 'M.67 0 H1.47 V.65 C1.46 .92 2.32 .51 1.91 1.4 S1.83 1.91 1.72 2.3 H1.04 C1.05 1.8 .54 1.5 .66 1.29 S.58 .95 .67 .73 Z M2.62 0 H4.53 V.44 C4.88 .85 4.57 1.06 5.37 1.32 S5.41 1.84 6.14 2.1 V2.5 H4.39 C4.75 1.96 4.38 1.35 4.52 1.19 C3.97 1.22 3.03 1.44 2.68 .74 Z M6.63 0 H8.33 V1.19 C8.03 1.51 8.27 1.75 8.05 2.01 H7.1 C7.38 1.72 7.01 1.63 6.63 .94 Z'
      : 'M.67 0 H1.47 V.65 C1.13 .71 1.32 .94 .94 1.02 S.86 1.28 .61 1.42 Z M2.62 0 H4.53 V.44 C4.97 .77 4.51 1.1 4.92 1.41 S4.32 1.85 4.65 2.32 H1.57 C1.65 1.96 1.14 1.91 1.61 1.63 S1.65 1.36 2.04 1.23 S2.51 .72 2.62 .56 Z M6.63 0 H8.33 V1.19 C7.93 1.57 7.04 1.47 7.09 1.75 S6.83 2.02 6.92 2.18 H5.25 Q5.66 1.97 5.64 1.71 T6.26 1.25 Q6.61 1.17 6.63 .92 Z',
  )
  const boundary = [
    [0.51, -0.137],
    [0.79, -0.355],
    [1.41, -0.625],
    [1.93, -0.729],
    [2.76, -0.77],
    [4.51, -0.791],
    [5.1, -0.787],
    [5.8, -0.724],
    [8.87, -0.443],
  ]
  const edge = (x: number) => sideV(x, section(boundary, x)[0])
  p.c.beginPath()
  for (const x of sequence(0.5, 8.9, 120)) p.c.lineTo(x, edge(x))
  p.c.lineTo(8.9, 2.6)
  p.c.lineTo(0.5, 2.6)
  p.c.fillStyle = underside(s)
  p.c.fill()
  identity(p, s)
  turtledeck(p)

  // Detachable Merlin cowling, tank bay, longeron and cockpit side panels.
  const stations = [0.57, 0.835, 1.92, 2.99, 4.017, 4.79]
  profile.panels(stations, [0.49, 1.153, 1.8, 2.36], 0.69)
  profile.bruises(0.89, 0.8, 1.0, 0.95, 6)
  for (const x of stations) {
    const y = x > 3 ? 1.29 : crownV(x)
    joint(x, y, x, keelV(x), 0.005)
    catches(p, x - 0.021, y + 0.034, x - 0.021, Math.min(edge(x), 1.83), 0.124)
  }
  joint(0.82, 1.15, 1.92, 1.15, 0.004)
  joint(1.92, 1.15, 2.99, 1.18, 0.004)
  joint(2.99, 1.29, 4.79, 1.29, 0.005)
  joint(0.84, 1.74, 2.14, 2.065, 0.005)
  joint(4.02, 1.706, 4.79, 1.892, 0.004)
  catches(p, 1.974, 1.14, 2.95, 1.167)
  catches(p, 0.87, 1.729, 2.075, 2.033)
  catches(p, 3.051, 1.318, 4.718, 1.318, 0.163)
  rivets(0.688, 0.67, 0.688, 1.774, 0.027, 0.0032)
  rivets(1.941, 0.6, 1.941, 1.953, 0.031, 0.0032)
  rivets(2.994, 1.278, 4.775, 1.278, 0.036, 0.0032)
  // Access to the step release and the spring-loaded pilot's handhold,
  // both on the boarding side. The break-out panel is on starboard.
  if (port) {
    p.panel(3.797, 1.352, 0.125, 0.095, 0.013)
    p.panel(4.596, 1.192, 0.15, 0.062, 0.015)
    rect('#161713', 4.612, 1.21, 0.117, 0.023)
  } else {
    joint(3.157, 0.882, 3.235, 1.279)
    joint(3.235, 1.279, 3.873, 1.279)
    joint(3.873, 1.279, 3.934, 0.9)
  }
  text('TRESTLE HERE', 7.46, edge(7.46) - 0.044, 0.027, '#141711', 0.87, !port)
  disk('#131415', 7.46, edge(7.46), 0.029)
  disk('#3c362d', 7.46, edge(7.46), 0.021)
  disk('#191e18b2', 1.398, 1.85, 0.034)
  disk('#131617', 1.398, 1.85, 0.025)
  disk('#201e1baa', 5.185, 0.77, 0.063)
  disk(earth, 5.185, 0.77, 0.056)
  text('W/T', 3.594, 1.174, 0.032, '#171814bb', 0.93, !port)
  // P2902 had flown only eight hours. Suggest initial staining behind
  // the paired outlets and slight weeping at the lower cowl catches.
  deposit(
    p,
    s,
    [
      [1.32, 1.213, 0.051, 0],
      [1.85, 1.213, 0.087, 0.33],
      [2.09, 1.217, 0.107, 0.26],
      [2.67, 1.237, 0.142, 0.11],
      [3.57, 1.247, 0.184, 0],
    ],
    { colour: [47, 38, 31] },
  )
  for (const x of [1.397, 1.92]) runback(p, x, edge(x) - 0.042, 0.28, 0.021)
  return p.finish(0.14)
}

// Inward-retracting undercarriage. A crescent of each tyre remains
// visible beside the diagonal inboard edge of the retracted leg fairing.
function wheel(p: Sheet, s: number) {
  const x = 1.126,
    z = 0.376
  const { disk, line, c, metal } = p
  disk('#131417', x, z, 0.372)
  disk('#47484a', x, z, 0.353)
  disk('#202024', x, z, 0.339)
  disk('#29292a', x, z, 0.285)
  disk('#171818', x, z, 0.184)
  disk('#8d8e89', x, z, 0.153)
  disk('#bac0b9', x, z, 0.123)
  disk('#646760', x, z, 0.062)
  for (const a of sequence(0, Math.PI * 2, 16))
    disk('#393b37', x + Math.cos(a) * 0.097, z + Math.sin(a) * 0.097, 0.007)
  metal.fillStyle = '#82b506'
  metal.beginPath()
  metal.arc(x, z, 0.365, 0, Math.PI * 2)
  metal.fill()
  const door = new Path2D(
    'M.761 .213 Q.777 .423 .737 .72 L.72 1.326 H.917 L1.118 .773 Q1.15 .713 1.239 .706 Q1.358 .696 1.457 .566 Q1.149 .366 .761 .213Z',
  )
  for (const ctx of [c, metal]) {
    ctx.fillStyle = ctx === c ? underside(s) : '#826014'
    ctx.fill(door)
    ctx.lineWidth = 0.009
    ctx.strokeStyle = ctx === c ? '#121312bd' : '#42a60c'
    ctx.stroke(door)
  }
  p.profile.cover(0.78, 0.393, 0.176, 0.862)
  line('#11151280', 0.734, 1.26, 0.934, 1.26, 0.004)
  p.rivets(0.743, 0.574, 0.743, 1.237, 0.063, 0.0034)
  disk('#13171885', 0.921, 1.01, 0.047)
  disk(underside(s), 0.921, 1.01, 0.041)
  p.panel(1.194, 0.761, 0.53, 0.555, 0.025)
  for (const y of [0.873, 1.219]) {
    line('#1a1b1840', 1.267, y, 1.668, y, 0.047)
    line('#ece7dc40', 1.268, y - 0.003, 1.664, y - 0.003, 0.029)
  }
  runback(p, 1.38, 0.615, 0.39, 0.021)
}

function gunBay(p: Sheet) {
  // Mk I removable covers between the spars. The two outboard doors
  // flank the hexagonal central lid. All screws stay inside their panel.
  const path = new Path2D(
    'M1.05 1.6 H1.36 V1.78 L1.66 1.91 V2.56 L1.36 2.69 V2.85 H1.05 Z M1.05 1.91 L1.36 1.78 M1.05 2.56 L1.36 2.69',
  )
  p.profile.cover(1.05, 1.91, 0.61, 0.65)
  for (const ctx of [p.c, p.metal]) {
    ctx.strokeStyle = ctx === p.c ? '#151712b0' : '#4a7f1b'
    ctx.lineWidth = 0.005
    ctx.stroke(path)
    ctx.fillStyle = ctx === p.c ? '#d2c49b0b' : '#8266195c'
    ctx.fill(path)
  }
  p.rivets(1.07, 1.619, 1.07, 2.833, 0.044, 0.0041)
  catches(p, 1.635, 1.928, 1.635, 2.539, 0.081)
  catches(p, 1.334, 1.629, 1.334, 1.749)
  catches(p, 1.334, 2.718, 1.334, 2.826)
  for (const y of [2.068, 2.399]) p.rivets(1.134, y, 1.569, y, 0.043, 0.0033)
}

function bonding(p: Sheet, x: number, z: number, s: number, upper: boolean) {
  // British radio bonding inspection stamp on separately built units.
  p.c.save()
  p.c.translate(x, z)
  p.c.rotate(((upper ? -s : s) * Math.PI) / 2)
  const ink = !upper && s > 0 ? '#dcd7bdd0' : '#171813bd'
  p.line(ink, -0.05, -0.05, 0.05, 0.05, 0.004)
  p.line(ink, -0.05, 0.05, 0.05, -0.05, 0.004)
  p.c.strokeStyle = ink
  p.c.lineWidth = 0.003
  p.c.beginPath()
  p.c.rect(-0.05, -0.05, 0.1, 0.1)
  p.c.stroke()
  p.text('W', 0, -0.021, 0.02, ink)
  p.text('T', 0, 0.042, 0.02, ink)
  p.c.restore()
}

export function hurricaneWing(s: number, upper: boolean) {
  const p = sheet(3.3, 6.1, 396, 3105 + s + (upper ? 0 : 7))
  const { rect, path, line, rivets, joint, profile, disk } = p
  const lead = (z: number) => section(wing, z)[0] - 1.65
  const trail = (z: number) => section(wing, z)[1] - 1.65
  const frontSpar = (z: number) => 0.757 + Math.max(0, z - 1.43) * 0.054
  const rearSpar = (z: number) => 1.907 - Math.max(0, z - 1.43) * 0.056
  const hinge = (z: number) => 2.14 - 0.111 * (z - 3.24)

  rect(upper ? earth : underside(s), 0, 0, 3.3, 6.1)
  if (upper) {
    // Unequal masks to port and starboard on a B-scheme machine.
    path(
      green,
      s > 0
        ? 'M0 .6 C.95 .86 1.18 1.23 1.71 1.05 S1.94 1.73 2.17 1.79 C2.41 1.88 1.66 2.2 2.79 2.32 V3.74 C1.86 3.94 1.94 3.47 1.65 3.73 S1.22 4.77 0 5.34 V3.56 C.95 3.76 .8 3.08 1.25 2.99 S1.8 2.05 1.36 2.06 S.92 1.84 0 1.79 Z M0 6.2 V5.88 C1.13 5.71 .96 5.28 1.61 5.41 Q1.94 5.46 2.27 4.9 V6.2 Z'
        : 'M0 0 H2.34 C2.45 .79 1.83 .95 2.05 1.31 S1.5 1.55 1.44 1.98 C1.36 2.56 .73 1.63 .59 2.08 Q.41 2.62 0 2.6 Z M0 4.43 C.98 4.87 1.09 4.28 1.42 3.61 S2.05 2.44 2.84 2.17 V3.77 Q1.92 3.87 1.96 4.06 C2.12 4.62 1.52 4.9 2.23 5.35 V6.2 H0 Z',
    )
  }
  roundel(p, 1.385, 4.064, upper ? 49 : 46, upper ? 'B' : 'A')

  // Metal-skinned centre section and detachable outer panels. Restrain
  // the skin at each spar and stop rib rivets at the fabric ailerons.
  const bays = sequence(1.45, 5.584, 18)
  profile.ribs(lead, frontSpar, bays, 0.48)
  profile.ribs(frontSpar, rearSpar, bays, 0.71)
  profile.ribs(rearSpar, trail, sequence(1.45, 3.24, 8), 0.54)
  profile.ribs(hinge, trail, sequence(3.24, 5.59, 14), 0.7, true)
  profile.knocks(lead, 1.49, 5.55, 7)
  for (const z of bays) {
    rivets(lead(z) + 0.048, z, z > 3.24 ? hinge(z) - 0.037 : rearSpar(z) - 0.012, z, 0.033, 0.0032)
  }
  for (const spar of [frontSpar, rearSpar]) {
    joint(spar(1.45), 1.45, spar(5.59), 5.59)
    rivets(spar(1.45) + 0.012, 1.45, spar(5.59) + 0.012, 5.59, 0.033, 0.0034)
  }
  for (const z of [1.328, 1.45, 5.587]) joint(lead(z) - 0.01, z, trail(z) + 0.01, z, 0.0052)
  for (const z of [1.69, 2.684, 3.24, 4.125, 5.124]) joint(lead(z), z, frontSpar(z), z, 0.0028)
  for (const z of sequence(3.31, 5.535, 13)) tape(p, hinge(z) + 0.012, z, trail(z), z, 0.023)
  joint(hinge(3.24), 3.24, hinge(5.59), 5.59, 0.011)
  joint(hinge(3.24), 3.24, trail(3.24), 3.24, 0.011)
  for (const z of [3.49, 4.27, 5.29]) rect('#151712b2', hinge(z), z - 0.019, 0.031, 0.038)
  if (upper) {
    // Root fuel tank, ports, separate dark non-slip pads and foot traffic.
    p.panel(0.77, 0.743, 1.121, 0.563, 0.028)
    for (const z of [0.77, 1.279]) catches(p, 0.805, z, 1.847, z, 0.138)
    disk('#1f211b', 1.127, 1.132, 0.065)
    disk('#585742', 1.127, 1.132, 0.058)
    line('#1b1b16', 1.082, 1.132, 1.172, 1.132, 0.01)
    gunBay(p)
    rect('#2b2925', 1.923, 0.738, 0.836, 0.206)
    p.metal.fillStyle = '#80b304'
    p.metal.fillRect(1.923, 0.738, 0.836, 0.206)
    footTraffic(p, s, 1.836, 0.824, 0.998, s > 0 ? 0.35 : 0.076)
  } else {
    joint(1.827, 0, 1.827, 1.328, 0.009)
    joint(rearSpar(1.45), 1.45, rearSpar(3.24), 3.24, 0.01)
    for (const z of [0.706, 1.45, 3.24]) joint(rearSpar(z), z, trail(z), z, 0.009)
    wheel(p, s)
    for (const [i, z] of guns.entries()) {
      const x = 1.342 - 0.031 * i
      rect('#101112', x, z - 0.023, 0.095, 0.046)
      line('#c4bea781', x, z - 0.022, x + 0.095, z - 0.022, 0.003)
      p.metal.fillStyle = '#3aba06'
      p.metal.fillRect(x, z - 0.023, 0.095, 0.046)
      runback(p, x + 0.093, z, 0.24, 0.027)
    }
    bonding(p, 1.932, 3.341, s, upper)
    bonding(p, 1.301, 5.721, s, upper)
  }

  // Red doped fabric across each bank of four Brownings. The patches
  // are intact for departure. Restrict residue to the vicinity of the
  // muzzles and leave the clean cloth in the topmost layer.
  const start = guns[0] - 0.083,
    end = guns.at(-1)! + 0.083
  for (const z of guns) gunResidue(p, s, lead(z), z, 0.048, upper ? 0.139 : 0.17)
  const strip = new Path2D()
  strip.moveTo(lead(start) - 0.025, start)
  strip.lineTo(lead(start) + 0.063, start)
  strip.lineTo(lead(end) + 0.063, end)
  strip.lineTo(lead(end) - 0.025, end)
  p.c.fillStyle = '#a03629'
  p.c.fill(strip)
  p.metal.fillStyle = '#8a9807'
  p.metal.fill(strip)
  return p.finish(0.13)
}

export function hurricaneTail(upper: boolean, s: number) {
  const p = sheet(2, 1.7, 452, 2450 + s + (upper ? 0 : 7))
  const lead = (z: number) => section(tail, z)[0] - 7.6
  const trail = (z: number) => section(tail, z)[1] - 7.6
  p.rect(upper ? earth : underside(s), 0, 0, 2, 1.7)
  if (upper)
    p.path(
      green,
      s > 0 ? 'M0 0 H1.87 V1.19 Q1.41 .956 1.03 .872 T0 .736Z' : 'M0 .53 Q.63 .64 .97 .81 T2 1.01 V1.7 H0 Z',
    )
  p.profile.ribs(lead, () => 1.064, sequence(0.19, 1.28, 7), 0.53)
  p.profile.ribs(() => 1.064, trail, sequence(0.257, 1.277, 8), 0.64, true)
  p.joint(0.39, 0.14, 0.575, 1.28)
  p.joint(0.515, 1.28, 1.33, 1.28)
  for (const z of sequence(0.278, 1.209, 7)) {
    p.rivets(lead(z) + 0.055, z, 1.043, z, 0.035, 0.0033)
    tape(p, 1.075, z, trail(z), z)
  }
  p.joint(1.071, 0.066, 1.071, 1.173, 0.01)
  p.joint(1.071, 1.173, 1.148, 1.173, 0.009)
  p.joint(1.148, 1.173, 1.148, 1.28, 0.009)
  // Separate elevator trim tabs.
  p.joint(1.453, 0.442, 1.378, 0.989, 0.005)
  for (const z of [0.442, 0.989]) p.joint(z < 0.5 ? 1.453 : 1.378, z, trail(z), z, 0.005)
  if (!upper) bonding(p, 0.88, 1.429, s, upper)
  return p.finish(0.11)
}

export function hurricaneFin(s: number) {
  const p = sheet(2.1, 2.2, 454, 1940 + s)
  const { rect, path, line } = p
  rect(earth, 0, 0, 2.1, 2.2)
  path(
    green,
    s > 0
      ? 'M0 .98 Q1.31 .41 1.68 .78 C2.04 1.07 1.82 .54 2.2 .69 V1.6 Q1.8 1.9 1.59 1.51 T0 2Z'
      : 'M.43 0 H2.1 V.88 Q1.91 .71 1.71 .53 T.21 1.08 Z',
  )
  // Full-height early flash up to the rudder balance. White and blue
  // are each ~9 inches. Red extends to the curved leading edge.
  rect(red, 0, 0.156, 1.355, 1.069)
  rect(white, 0.897, 0.156, 0.229, 1.069)
  rect(blue, 1.126, 0.156, 0.229, 1.069)
  p.metal.fillStyle = '#8087059f'
  p.metal.fillRect(0, 0, 2.1, 2.2)
  const ribs = [0.277, 0.441, 0.642, 0.845, 1.056, 1.258, 1.462, 1.657, 1.8]
  p.profile.ribs(
    () => 1.38,
    () => 2.107,
    ribs,
    0.75,
    true,
  )
  p.profile.ribs(
    () => 0.16,
    () => 1.35,
    ribs.slice(0, 6),
    0.54,
    true,
  )
  for (const y of ribs) {
    if (y < 1.225) tape(p, 0.143, y, 1.343, y)
    tape(p, 1.376, y, 2.1, y)
  }
  // Hinge and rudder mass balance. A second fine slot separates the tab.
  line('#111311a3', 1.355, 0.155, 1.355, 2.05, 0.011)
  line('#111311a3', 0.98, 0.155, 1.355, 0.155, 0.01)
  for (const y of [0.29, 0.995, 1.487]) rect('#151719c5', 1.347, y, 0.026, 0.037)
  line('#181b18ad', 1.963, 1.04, 1.963, 1.47, 0.007)
  for (const y of [1.04, 1.47]) line('#181b18ad', 1.963, y, 2.099, y, 0.007)
  return p.finish(0.12)
}

export function hurricaneRadiator(s: number) {
  const p = sheet(1.6, 1, 580, 3140 + s)
  p.rect(underside(s), 0, 0, 1.6, 1)
  p.profile.panels([0.139, 0.258, 0.658, 1.04, 1.426], [0.184, 0.412, 0.81], 0.6)
  for (const x of [0.167, 0.244, 1.041]) p.joint(x, 0.194, x, 0.982, 0.0034)
  p.rivets(0.177, 0.421, 1.336, 0.421, 0.041, 0.003)
  p.rivets(0.181, 0.591, 1.136, 0.591, 0.039, 0.003)
  if (s < 0) {
    // Photograph of P2902, starboard bath. Coolant stencil reads from
    // the tail, so the lettering needs reversing in paint coordinates.
    for (const [i, row] of ['COOLANT MIXTURE', 'GLYCOL    WATER', '30%       70%'].entries())
      p.text(row, 0.493, 0.318 + i * 0.047, 0.029, '#181917', 1.04, true)
  }
  for (const v of [0.593, 0.686, 0.733, 0.81]) runback(p, 1.038, v, 0.38, 0.023)
  return p.finish(0.15)
}
