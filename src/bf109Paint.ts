import { section } from './geometry'
import { sheet } from './paint'
import { crownV, keelV, sideV, wing } from './bf109Details'
import { balkenkreuz, hakenkreuz, luftwaffeFinish, mottle, rlm } from './luftwaffe'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

export { spinner70, vdmBlade } from './luftwaffe'

type Sheet = ReturnType<typeof sheet>
const { black, white, yellow, grey74, grey75, blue76 } = rlm

// Height above the thrust line of the soft 75/74 spine demarcation.
const demarcation = [
  [0.45, 0.22],
  [1.5, 0.28],
  [2.5, 0.36],
  [2.9, 0.4],
  [4.3, 0.56],
  [5.5, 0.52],
  [7, 0.46],
  [8, 0.42],
  [8.95, 0.32],
]
const edge = (x: number) => sideV(x, section(demarcation, x)[0]) + 0.012 * Math.sin(x * 7.3)

function polygon(p: Sheet, color: string, points: number[][]) {
  p.c.beginPath()
  for (const [x, y] of points) p.c.lineTo(x, y)
  p.c.closePath()
  p.c.fillStyle = color
  p.c.fill()
}
function polyline(p: Sheet, points: number[][], t?: number) {
  for (let i = 1; i < points.length; i++)
    p.joint(...(points[i - 1] as [number, number]), ...(points[i] as [number, number]), t)
}
const range = (a: number, b: number, n = 24) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// Staffel number in the blocky Luftwaffe style, white with a thin black edge.
function staffelNumber(p: Sheet, digits: string, x: number, y: number, h: number, mirror: boolean) {
  const { c } = p
  const t = h * 0.17
  const widths: Record<string, number> = { '1': 0.42 * h, '0': 0.6 * h }
  const gap = 0.12 * h
  const total = [...digits].reduce((sum, d) => sum + widths[d], 0) + gap * (digits.length - 1)
  const glyphs = new Path2D()
  let left = -total / 2
  for (const d of digits) {
    const w = widths[d],
      top = -h / 2
    if (d === '1') {
      glyphs.rect(left + w - t, top, t, h)
      glyphs.moveTo(left + w - t, top)
      glyphs.lineTo(left + w - t, top + 1.1 * t)
      glyphs.lineTo(left, top + 0.22 * h + t)
      glyphs.lineTo(left, top + 0.22 * h)
      glyphs.closePath()
    } else {
      const r = w / 2,
        cx = left + r
      glyphs.moveTo(left, top + r)
      glyphs.arc(cx, top + r, r, Math.PI, 0)
      glyphs.lineTo(left + w, -top - r)
      glyphs.arc(cx, -top - r, r, 0, Math.PI)
      glyphs.closePath()
      const q = r - t
      glyphs.moveTo(left + t, top + r)
      glyphs.lineTo(left + t, -top - r)
      glyphs.arc(cx, -top - r, q, Math.PI, 0, true)
      glyphs.lineTo(left + w - t, top + r)
      glyphs.arc(cx, top + r, q, 0, Math.PI, true)
      glyphs.closePath()
    }
    left += w + gap
  }
  c.save()
  c.translate(x, y)
  if (mirror) c.scale(-1, 1)
  c.lineJoin = 'miter'
  c.lineWidth = h * 0.05
  c.strokeStyle = black
  c.stroke(glyphs)
  c.fillStyle = white
  c.fill(glyphs, 'nonzero')
  c.restore()
}

// Port and starboard 71 splinters over 02, in wing sheet coordinates (chord
// aft of station 1.9, span out from the centreline). Angular, unequal panels
// after the standard 1940 pattern, which differs between the two wings.
const splinters: Record<number, number[][][]> = {
  1: [
    [
      [-0.1, -0.1],
      [1.25, -0.1],
      [2.6, 0.35],
      [2.6, 0.95],
      [1.05, 0.62],
      [-0.1, 1.35],
    ],
    [
      [-0.1, 2.55],
      [1.15, 2.78],
      [2.6, 1.95],
      [2.6, 3.95],
      [1.3, 3.55],
      [-0.1, 3.3],
    ],
    [
      [-0.1, 4.35],
      [1.0, 4.62],
      [2.6, 4.45],
      [2.6, 5.1],
      [-0.1, 5.1],
    ],
  ],
  [-1]: [
    [
      [-0.1, 0.4],
      [0.9, 0.95],
      [2.6, 1.7],
      [2.6, -0.1],
      [1.9, -0.1],
      [0.95, 0.3],
      [-0.1, -0.1],
    ],
    [
      [-0.1, 1.95],
      [1.4, 2.25],
      [2.6, 2.85],
      [2.6, 3.5],
      [1.1, 3.7],
      [-0.1, 2.95],
    ],
    [
      [-0.1, 4.05],
      [1.25, 4.3],
      [2.6, 4.9],
      [2.6, 5.1],
      [-0.1, 5.1],
    ],
  ],
}

// 7./JG 54, summer 1941. The White 10 photograph shows the winged clog
// on the engine cover, the III. Gruppe shield below the windscreen and
// the white, black-edged Wellenlinie straddling the yellow band.
function whiteTen(p: Sheet) {
  const { c, rect } = p
  c.save()
  c.translate(1.29, sideV(1.29, 0.145))
  c.scale(0.005, 0.005)
  c.lineJoin = 'round'
  c.lineWidth = 1.6
  c.fillStyle = white
  c.strokeStyle = black
  for (const shape of [
    'M-2 2 Q12 -16 29 -15 L41 -6 Q20 -9 9 6Z',
    'M0 4 Q-16 -5 -43 1 L-30 20 Q-18 7 0 7Z',
    'M-11 -26 Q-3 -17 11 -9 L8 0 Q28 13 14 15 Q3 17 -2 6 L-8 7 L-9 0 L-5 -2 Q-13 -13 -11 -26Z',
  ]) {
    const part = new Path2D(shape)
    c.stroke(part)
    c.fill(part)
  }
  c.lineWidth = 0.8
  c.stroke(new Path2D('M-34 2 l8 10 M-26 2 l6 7 M-18 2 l4 5 M26 -13 l7 5 M18 -11 l6 4 M-5 -15 l8 8'))
  c.restore()

  c.save()
  c.translate(3.21, sideV(3.21, 0.335))
  const shield = new Path2D('M-.113 0 H.113 Q.11 .18 0 .243 Q-.11 .18 -.113 0Z')
  c.fillStyle = '#b42622'
  c.fill(shield)
  c.clip(shield)
  for (const [color, w] of [
    [white, 0.071],
    [black, 0.05],
  ] as const) {
    rect(color, -w / 2, 0, w, 0.25)
    rect(color, -0.12, 0.096 - w / 2, 0.24, w)
  }
  for (const x of [-0.067, 0, 0.067]) {
    rect(white, x - 0.003, 0.057, 0.006, 0.054)
    rect(white, x - 0.028, 0.076, 0.056, 0.008)
    rect(white, x - 0.011, 0.104, 0.022, 0.005)
  }
  c.restore()

  const wave = new Path2D()
  for (const x of range(6.055, 6.735, 54)) {
    const y = 0.245 + 0.085 * Math.sin((3 * Math.PI * (x - 6.055)) / 0.68)
    wave.lineTo(x, sideV(x, y))
  }
  c.save()
  for (const [color, w] of [
    [black, 0.092],
    [white, 0.061],
  ] as const) {
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke(wave)
  }
  c.restore()
}

export function bf109Body(s: number) {
  const p = sheet(9, 1.9, 400, 109 + s)
  const { c, rect, joint, rivets, panel, text, random, stain } = p
  const mirror = s < 0
  rect(blue76, 0, 0, 9, 1.9)
  // Upper colours confined to the spine, splintered in transverse wedges so
  // the two sheets meet on the centreline.
  const xs = range(0.4, 9, 172)
  const spine = new Path2D()
  for (const x of xs) spine.lineTo(x, crownV(x) - 0.04)
  for (const x of [...xs].reverse()) spine.lineTo(x, edge(x))
  spine.closePath()
  c.fillStyle = grey75
  c.fill(spine)
  c.save()
  c.clip(spine)
  const cuts = [0.4, 1.25, 2.15, 4.45, 5.35, 6.3, 7.3, 8.25, 9.1]
  const lean = (i: number) => (i % 2 ? 0.38 : -0.3)
  for (let i = 0; i < cuts.length - 1; i += 2) {
    const [a, b] = [cuts[i], cuts[i + 1]]
    polygon(p, grey74, [
      [a, crownV(a) - 0.1],
      [b, crownV(b) - 0.1],
      [b + lean(i + 1), 1.6],
      [a + lean(i), 1.6],
    ])
  }
  c.restore()
  // Softly sprayed edge and the side mottle over 76.
  for (const x of range(0.5, 8.9, 140))
    p.layer('base', () => stain(x, edge(x) + 0.01, 0.06, 0.025, '#77767a66'))
  mottle(
    p,
    210,
    () => {
      const x = 0.6 + random() * 8.2
      return [x, edge(x) + 0.02 + random() ** 2.2 * 0.38, 0.05 + 0.08 * random()]
    },
    ['#77767a70', '#59625f40', '#77767a58'],
  )
  // White 10: narrow Eastern Front band beneath the first arch of the wave.
  const band = [6.035, 6.325]
  polygon(p, yellow, [
    [band[0], crownV(band[0]) - 0.05],
    [band[1], crownV(band[1]) - 0.05],
    [band[1], keelV(band[1]) + 0.05],
    [band[0], keelV(band[0]) + 0.05],
  ])
  // Cowling panels, fasteners and the MG 17 troughs.
  polyline(
    p,
    range(0.5, 2.86, 16).map((x) => [x, sideV(x, 0.27)]),
  )
  polyline(
    p,
    range(0.5, 2.0, 12).map((x) => [x, sideV(x, -0.11)]),
  )
  joint(0.5, crownV(0.5), 0.5, keelV(0.5))
  joint(2.0, sideV(2, 0.27), 2.0, keelV(2.0))
  for (const x of [0.92, 1.38, 1.84, 2.3])
    rivets(x, sideV(x, 0.27) + 0.012, x, sideV(x, 0.27) + 0.012, 1, 0.009)
  const trough = range(0.55, 1.95, 24)
  polygon(p, '#2b302c', [
    ...trough.map((x) => [x, crownV(x) + 0.07]),
    ...[...trough].reverse().map((x) => [x, crownV(x) + 0.1]),
  ])
  polyline(
    p,
    trough.map((x) => [x, crownV(x) + 0.103]),
    0.0025,
  )
  // Sample the cowl and aft lap joints on their respective developed girths.
  const frames = [4.4, 4.85, 5.3, 5.75, 6.2, 6.65, 7.1, 7.55, 8, 8.45]
  const laps = [0.45, 0.12, -0.2]
  const cowlBays = [0.2, sideV(1.5, 0.27), sideV(1.5, -0.11), 1.74]
  p.profile.panels([0.5, 2, 2.86], cowlBays)
  p.profile.panels([2.86, 4.4], cowlBays, 0.55)
  p.profile.panels(frames, [0.08, ...laps.map((y) => sideV(5.75, y)), 1.57])
  p.profile.bruises(0.6, 0.55, 2.1, 0.91, 18)
  // Fuselage frames and lap joints, the radio hatch and the fuel filler.
  for (const x of frames)
    polyline(p, [
      [x, crownV(x)],
      [x, sideV(x, 0.2)],
      [x, keelV(x)],
    ])
  for (const y of laps) {
    const run = range(4.3, y > 0.4 ? 8.4 : 7.6 + y, 20)
    polyline(
      p,
      run.map((x) => [x, sideV(x, y)]),
    )
  }
  joint(2.86, crownV(2.86), 2.86, sideV(2.86, 0.27))
  if (s > 0) {
    panel(5.0, sideV(5, 0.5), 0.36, 0.3)
    const fx = 4.55,
      fy = sideV(fx, 0.5)
    p.disk('#303431', fx, fy, 0.04)
    p.disk('#606660', fx, fy, 0.03)
    p.path(yellow, `M${fx - 0.06} ${fy + 0.06} h.12 l-.06 .1Z`)
    text('C3', fx, fy + 0.11, 0.03, black)
  }
  // Markings. The white number reads forward of the cross on both sides.
  whiteTen(p)
  const yc = sideV(5.62, 0.24)
  balkenkreuz(p, 5.62, yc, 0.68)
  staffelNumber(p, '10', 4.92, yc + 0.01, 0.42, mirror)
  // Exhaust, gun and oil traces.
  deposit(p, s, [
    [1.0, sideV(1, -0.05), 0.03, 0],
    [1.2, sideV(1.2, -0.05), 0.05, 0.35],
    [1.75, sideV(1.75, -0.05), 0.07, 0.6],
    [2.4, sideV(2.4, -0.04), 0.1, 0.5],
    [3.2, sideV(3.2, -0.02), 0.13, 0.32],
    [4.0, sideV(4, 0), 0.15, 0],
  ])
  gunResidue(p, s, 0.7, crownV(0.7) + 0.085, 0.03, 0.55)
  for (const x of [1.1, 1.5, 1.9, 2.3]) runback(p, x, keelV(x) - 0.12, 0.7, 0.06)
  for (let i = 0; i < 80; i++) {
    const x = 0.6 + random() * 8
    stain(x, 0.3 + random() * 1.4, 0.4 * random(), 0.006 + 0.03 * random(), '#2a1f1420')
  }
  return luftwaffeFinish(p)
}

const lead = (z: number) => section(wing, z)[0] - 1.9
const trail = (z: number) => section(wing, z)[1] - 1.9

export function bf109Wing(s: number, upper: boolean) {
  // X aft of station 1.9, Y spanwise from the centreline.
  const p = sheet(2.45, 5, 300, 1909 + s + (upper ? 0 : 4))
  const { rect, joint, rivets, text, random, stain, disk } = p
  rect(upper ? grey75 : blue76, 0, 0, 2.45, 5)
  if (upper) for (const shape of splinters[s]) polygon(p, grey74, shape)
  else
    polygon(p, yellow, [
      [0, 4.12],
      [2.45, 4.12],
      [2.45, 5],
      [0, 5],
    ])
  // Automatic slats, Frise ailerons and the split landing flaps.
  const slat = (z: number) => lead(z) + 0.17
  const aileron = (z: number) => trail(z) - 0.28
  const flap = (z: number) => trail(z) - 0.3
  const aileronRibs = range(2.85, 4.5, 10)
  polyline(
    p,
    range(2.2, 4.45, 10).map((z) => [slat(z), z]),
  )
  for (const z of [2.2, 4.45]) joint(lead(z), z, slat(z), z)
  polyline(
    p,
    aileronRibs.map((z) => [aileron(z), z]),
    0.006,
  )
  for (const z of [2.85, 4.5]) joint(aileron(z), z, trail(z), z, 0.006)
  polyline(
    p,
    range(0.42, 2.82, 10).map((z) => [flap(z), z]),
    0.006,
  )
  for (const z of [0.42, 1.6, 2.82]) joint(flap(z), z, trail(z), z, 0.006)
  const ribs = range(0.75, 4.35, 10)
  const spar = (z: number) => lead(z) + 0.38 * (trail(z) - lead(z))
  // The removable slat takes its own knocks and does not bow with the wing.
  const outer = [2.2, ...ribs.filter((z) => z > 2.2), 4.45]
  p.profile.ribs(
    lead,
    spar,
    ribs.filter((z) => z < 2.2),
    0.58,
  )
  p.profile.ribs(lead, slat, outer, 0.32)
  p.profile.ribs(slat, spar, outer, 0.58)
  p.profile.ribs(spar, (z) => trail(z) - 0.32, ribs, 0.9)
  // Report No. 110 distinguishes the metal flap from the fabric aileron.
  for (const bays of [range(0.42, 1.6, 4), range(1.6, 2.82, 4)]) p.profile.ribs(flap, trail, bays, 0.54)
  p.profile.ribs((z) => aileron(z) + 0.025, trail, aileronRibs, 0.52, true)
  p.profile.knocks(lead, ribs[0], ribs.at(-1)!, 15)
  for (const z of ribs) rivets(lead(z) + 0.05, z, trail(z) - 0.32, z, 0.05, 0.003)
  polyline(
    p,
    range(0.4, 4.6, 12).map((z) => [spar(z), z]),
  )
  balkenkreuz(p, (lead(3.45) + trail(3.45)) / 2, 3.45, 0.92)
  if (upper) {
    text('NICHT BETRETEN', trail(1.0) - 0.16, 1.0, 0.026, black, 0.8, s < 0)
    deposit(p, s, [
      [0, 0.42, 0.08, 0],
      [0.4, 0.46, 0.13, 0.25],
      [1.4, 0.52, 0.18, 0.1],
      [2.3, 0.6, 0.2, 0],
    ])
    if (s > 0) footTraffic(p, s, 1.45, 0.62, 0.8, 0.55)
  } else {
    // Open wheel well with the tyre lying flat, and the flush leg cover.
    disk('#272b29', 0.62, 1.1, 0.34)
    disk('#181918', 0.62, 1.1, 0.315)
    disk('#45494a', 0.62, 1.1, 0.17)
    disk('#2a2d2c', 0.62, 1.1, 0.05)
    p.panel(0.53, 0.42, 0.19, 0.38, 0.03)
    for (let i = 0; i < 4; i++) runback(p, 0.75 + random() * 0.5, 0.5 + random() * 1.1, 0.7, 0.04)
  }
  for (let i = 0; i < (upper ? 60 : 24); i++)
    stain(random() * 2.4, 0.3 + random() * 4.6, random() * 0.35, 0.01 + random() * 0.03, '#251c1220')
  return luftwaffeFinish(p)
}

export function bf109Fin(s: number) {
  // X aft of station 7, Y down from 1.5 m above the thrust line.
  const p = sheet(2, 1.2, 420, 1971 + s)
  const { rect, joint, random } = p
  rect(blue76, 0, 0, 2, 1.2)
  mottle(p, 70, () => [0.2 + random() * 1.7, 0.1 + random() * 1.0, 0.03 + 0.05 * random()], [
    '#77767a58',
    '#59625f38',
  ])
  // Dark mottled rudder and four bars on the port face.
  rect(grey74, 1.25, 0, 0.75, 1.2)
  mottle(p, 28, () => [1.25 + random() * 0.62, random() * 1.1, 0.04 + random() * 0.07], ['#77767a94'])
  if (s > 0) for (let j = 0; j < 4; j++) rect(black, 1.298 + 0.035 * j, 0.37, 0.017, 0.115)
  joint(1.25, 0.09, 1.25, 1.16, 0.006)
  rect('#00000010', 1.62, 0.95, 0.18, 0.1)
  joint(1.62, 0.95, 1.8, 0.95)
  joint(1.62, 0.95, 1.62, 1.05)
  // End the fabric at the trim tab. Rib spacing and tension are estimates.
  p.profile.ribs(
    () => 1.28,
    (y) => (y >= 0.95 && y <= 1.05 ? 1.62 : Math.min(1.81, 1.37 + 0.72 * y)),
    [...range(0.13, 0.95, 6), 1.05, 1.15],
    0.56,
    true,
  )
  hakenkreuz(p, 0.97, 0.53, 0.3, s < 0)
  return luftwaffeFinish(p)
}

export function bf109Tail(upper: boolean) {
  // X aft of station 7.4, Y out from the centreline.
  const p = sheet(1.2, 1.4, 420, upper ? 7401 : 7402)
  const { rect, joint } = p
  rect(upper ? grey75 : blue76, 0, 0, 1.2, 1.4)
  if (upper)
    polygon(p, grey74, [
      [0, 0.3],
      [0, 0.95],
      [1.2, 0.55],
      [1.2, 0],
      [0.7, 0],
    ])
  const hinge = (z: number) => 0.75 - 0.02 * z
  const ribs = range(0.05, 1.25, 8)
  polyline(
    p,
    ribs.map((z) => [hinge(z), z]),
    0.006,
  )
  p.profile.ribs(
    (z) => hinge(z) + 0.025,
    (z) => 1.08 - 0.06 * z,
    ribs,
    0.52,
    true,
  )
  joint(0.92, 0.55, 1.08, 0.55)
  return luftwaffeFinish(p)
}
