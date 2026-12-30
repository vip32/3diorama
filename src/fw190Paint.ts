import { section } from './geometry'
import { sheet } from './paint'
import { crownV, fuelAccess, keelV, sideV, wing } from './fw190Details'
import { balkenkreuz, hakenkreuz, luftwaffeFinish, mottle, rlm } from './luftwaffe'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

export { spinner70, vdmBlade } from './luftwaffe'

type Sheet = ReturnType<typeof sheet>
const { black, white, grey74, grey75, blue76 } = rlm

// Height above the thrust line of the soft 74/75 demarcation on the sides.
const demarcation = [
  [0.5, 0.3],
  [0.9, 0.36],
  [1.8, 0.42],
  [2.5, 0.5],
  [2.9, 0.55],
  [3.4, 0.46],
  [4.4, 0.5],
  [4.8, 0.55],
  [5.5, 0.42],
  [6.5, 0.36],
  [7.5, 0.32],
  [8.35, 0.28],
]
const edge = (x: number) => sideV(x, section(demarcation, x)[0]) + 0.012 * Math.sin(x * 7.3)
const sideMottle = ['#77767a3a', '#59625f2c', '#8183733a']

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

// Black command and Gruppe symbols with a white border and a fine black
// edge, stroked so the border follows the arms.
function emblem(p: Sheet, draw: (c: Sheet['c']) => void, width: number) {
  const { c } = p
  c.save()
  c.lineJoin = 'miter'
  c.lineCap = 'butt'
  for (const [color, w] of [
    [black, width + 0.07],
    [white, width + 0.056],
    [black, width],
  ] as const) {
    c.beginPath()
    draw(c)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  c.restore()
}
// Gruppenkommandeur's double chevron, pointing forward.
function doubleChevron(p: Sheet, x: number, y: number, h: number) {
  const reach = 0.24,
    arm = 0.1
  emblem(
    p,
    (c) => {
      for (const dx of [0, 0.2]) {
        c.moveTo(x + dx + reach, y - h / 2)
        c.lineTo(x + dx, y)
        c.lineTo(x + dx + reach, y + h / 2)
      }
    },
    arm,
  )
}
// Horizontal bar of the II. Gruppe, aft of the cross.
function gruppeBar(p: Sheet, x: number, y: number, length: number) {
  emblem(
    p,
    (c) => {
      c.moveTo(x, y)
      c.lineTo(x + length, y)
    },
    0.1,
  )
}

// 74 splinters over 75 on each upper wing, in wing sheet coordinates (chord
// aft of station 1.55, span from the centreline), after the 1941 pattern.
const splinters: Record<number, number[][][]> = {
  1: [
    [
      [-0.1, -0.1],
      [1.1, -0.1],
      [2.9, 0.5],
      [2.9, 1.25],
      [1.2, 0.85],
      [-0.1, 1.5],
    ],
    [
      [-0.1, 2.6],
      [1.05, 2.85],
      [2.9, 2.05],
      [2.9, 3.85],
      [1.35, 3.6],
      [-0.1, 3.45],
    ],
    [
      [-0.1, 4.45],
      [1.0, 4.7],
      [2.9, 4.5],
      [2.9, 5.4],
      [-0.1, 5.4],
    ],
  ],
  [-1]: [
    [
      [-0.1, 0.5],
      [0.95, 1.05],
      [2.9, 1.8],
      [2.9, -0.1],
      [2.0, -0.1],
      [1.0, 0.35],
      [-0.1, -0.1],
    ],
    [
      [-0.1, 2.05],
      [1.45, 2.35],
      [2.9, 2.95],
      [2.9, 3.6],
      [1.15, 3.8],
      [-0.1, 3.05],
    ],
    [
      [-0.1, 4.15],
      [1.3, 4.4],
      [2.9, 4.95],
      [2.9, 5.4],
      [-0.1, 5.4],
    ],
  ],
}

// X along the airframe, Y the developed girth from above the crown.
export function fw190Body(s: number) {
  const p = sheet(9, 2.15, 400, 190 + s)
  const { c, rect, joint, rivets, panel, text, random, stain } = p
  rect(blue76, 0, 0, 9, 2.15)
  // Upper colours confined to the spine, splintered in transverse wedges so
  // the two sheets meet on the centreline.
  const xs = range(0.5, 8.4, 160)
  const spine = new Path2D()
  for (const x of xs) spine.lineTo(x, crownV(x) - 0.04)
  for (const x of [...xs].reverse()) spine.lineTo(x, edge(x))
  spine.closePath()
  c.fillStyle = grey75
  c.fill(spine)
  c.save()
  c.clip(spine)
  const cuts = [0.4, 1.15, 2.05, 2.95, 4.7, 5.6, 6.5, 7.45, 8.4]
  const lean = (i: number) => (i % 2 ? 0.34 : -0.28)
  for (let i = 0; i < cuts.length - 1; i += 2) {
    const [a, b] = [cuts[i], cuts[i + 1]]
    polygon(p, grey74, [
      [a, crownV(a) - 0.1],
      [b, crownV(b) - 0.1],
      [b + lean(i + 1), 1.8],
      [a + lean(i), 1.8],
    ])
  }
  c.restore()
  // Softly sprayed edge and the side mottle over 76.
  for (const x of range(0.55, 8.35, 140))
    p.layer('base', () => stain(x, edge(x) + 0.01, 0.06, 0.025, '#77767a66'))
  mottle(
    p,
    150,
    () => {
      const x = 0.6 + random() * 7.7
      return [x, edge(x) + 0.03 + random() ** 1.6 * 0.42, 0.09 + 0.09 * random()]
    },
    sideMottle,
  )
  // Armoured cowl ring, the hinged side panels and the bulged fairings.
  for (const x of [0.57, 0.9, 1.8]) joint(x, crownV(x), x, keelV(x))
  polyline(
    p,
    range(0.9, 1.8, 12).map((x) => [x, sideV(x, 0.32)]),
  )
  polyline(
    p,
    range(0.9, 1.8, 12).map((x) => [x, sideV(x, -0.34)]),
  )
  for (const x of range(0.62, 0.86, 3)) rivets(x, crownV(x) + 0.05, x, keelV(x) - 0.05, 0.12, 0.006)
  for (const sign of [1, -1]) {
    const outline = range(0.96, 1.78, 20).map((x) => {
      const front = x < 1.2 ? Math.sqrt(Math.max(0, 1 - ((1.2 - x) / 0.25) ** 2)) : 1
      const rear = x > 1.55 ? (1.79 - x) / 0.24 : 1
      return [x, sideV(x, -0.135 + sign * 0.125 * Math.min(front, rear))]
    })
    polyline(p, outline)
  }
  // Hinged gun deck behind the formed MG 17 channels.
  polyline(
    p,
    range(1.8, 2.9, 12).map((x) => [x, sideV(x, 0.45)]),
  )
  joint(2.9, sideV(2.9, 0.45), 2.9, crownV(2.9))
  // The early A-1 has plain metal behind the pipes. Confine the
  // deep shadow to the openings at the back edge of the cowl.
  const recess = range(1.802, 1.94, 8)
  polygon(p, '#222423', [
    ...recess.map((x) => [x, sideV(x, 0.355)]),
    ...[...recess].reverse().map((x) => [x, sideV(x, 0)]),
  ])
  polygon(p, '#222423', [
    ...recess.map((x) => [x, keelV(x) - 0.203]),
    ...[...recess].reverse().map((x) => [x, keelV(x) + 0.01]),
  ])
  p.layer('base', () => stain(2.0, sideV(2.0, 0.2), 0.16, 0.14, '#1a1b1a80'))
  // The armoured ring stays stiff. The hinged panels behind it can buckle.
  const cowl = [0.04, sideV(1.35, 0.32), sideV(1.35, -0.34), 2.12]
  p.profile.panels([0.57, 0.9], cowl, 0.2)
  p.profile.panels([0.9, 1.8], cowl)
  p.profile.panels([1.8, 2.9], [0.04, sideV(2.4, 0.45), sideV(2.4, 0), 1.46, 2.12])
  const laps = [0.15, -0.2]
  const aft = [0.2, ...laps.map((y) => sideV(5.75, y)), 1.8]
  p.profile.panels([2.9, 4.95], aft, 0.55)
  p.profile.panels([4.95, 5.3, 5.8, 6.35, 6.8, 7.25], aft)
  p.profile.bruises(0.96, 0.44, 1.8, 1.17, 21)
  // Fuselage frames, lap joints and the tail joint.
  for (const x of [4.95, 6.35, 7.25])
    polyline(p, [
      [x, crownV(x)],
      [x, sideV(x, 0.15)],
      [x, keelV(x)],
    ])
  for (const y of laps)
    polyline(
      p,
      range(4.63, 7.25, 18).map((x) => [x, sideV(x, y)]),
    )
  for (const x of [5.3, 5.8, 6.8]) rivets(x, crownV(x) + 0.04, x, keelV(x) - 0.04, 0.05, 0.003)
  if (s > 0) {
    // Keep the radio access on the port side.
    const top = sideV(4.95, 0.08)
    panel(4.95, top, 0.45, sideV(4.95, -0.3) - top, 0.03)
  } else {
    for (const { x, y, litres } of fuelAccess) {
      const bottom = sideV(x, y + 0.077)
      const triangle = (colour: string, w: number, inset: number) => {
        polygon(p, colour, [
          [x - w, bottom - inset],
          [x + w, bottom - inset],
          [x, bottom - inset - w * 1.72],
        ])
      }
      triangle(white, 0.066, 0)
      triangle('#425b72', 0.06, 0.003)
      triangle(rlm.yellow, 0.049, 0.009)
      text('87', x, bottom - 0.018, 0.031, black, 0.85, true)
      text(litres + ' l', x, bottom + 0.021, 0.016, black, 0.9, true)
    }
  }
  // Markings: the Kommandeur's double chevron, the cross and the bar of
  // the II. Gruppe, reading the same way on both sides.
  const yc = sideV(5.75, 0.12)
  doubleChevron(p, 4.78, yc, 0.56)
  balkenkreuz(p, 5.75, yc, 0.8)
  gruppeBar(p, 6.27, yc, 0.56)
  // Exhaust, gun and oil traces.
  deposit(p, s, [
    [1.87, sideV(1.87, 0.17), 0.14, 0],
    [1.98, sideV(1.98, 0.17), 0.145, 0.8],
    [2.32, sideV(2.32, 0.17), 0.145, 0.62],
    [2.8, sideV(2.8, 0.15), 0.11, 0.48],
    [3.5, sideV(3.5, 0.11), 0.14, 0.26],
    [4.4, sideV(4.4, 0.07), 0.16, 0],
  ])
  deposit(p, s, [
    [1.87, keelV(1.87) - 0.081, 0.11, 0],
    [1.99, keelV(1.99) - 0.081, 0.12, 0.72],
    [2.28, keelV(2.28) - 0.09, 0.135, 0.48],
    [3.15, keelV(3.15) - 0.1, 0.16, 0],
  ])
  gunResidue(p, s, 1.622, crownV(1.622) + 0.116, 0.025, 0.5)
  for (const x of [1.0, 1.3, 1.6]) runback(p, x, keelV(x) - 0.14, 0.6, 0.05)
  for (let i = 0; i < 80; i++) {
    const x = 0.6 + random() * 7.7
    stain(x, 0.3 + random() * 1.6, 0.4 * random(), 0.006 + 0.03 * random(), '#2a1f1420')
  }
  return luftwaffeFinish(p)
}

const lead = (z: number) => section(wing, z)[0] - 1.55
const trail = (z: number) => section(wing, z)[1] - 1.55

export function fw190Wing(s: number, upper: boolean) {
  // X aft of station 1.55, Y spanwise from the centreline.
  const p = sheet(2.8, 5.3, 300, 1905 + s + (upper ? 0 : 4))
  const { rect, joint, rivets, text, random, stain, panel } = p
  rect(upper ? grey75 : blue76, 0, 0, 2.8, 5.3)
  if (upper) for (const shape of splinters[s]) polygon(p, grey74, shape)
  // Frise ailerons, split flaps, the spar line and the gun bays.
  const aileron = (z: number) => trail(z) - 0.3
  const flap = (z: number) => trail(z) - 0.33
  const aileronRibs = range(3.3, 5, 10)
  polyline(
    p,
    aileronRibs.map((z) => [aileron(z), z]),
    0.006,
  )
  for (const z of [3.3, 5.0]) joint(aileron(z), z, trail(z), z, 0.006)
  polyline(
    p,
    range(0.62, 3.3, 12).map((z) => [flap(z), z]),
    0.006,
  )
  for (const z of [0.62, 1.9, 3.3]) joint(flap(z), z, trail(z), z, 0.006)
  const ribs = range(1.1, 4.9, 12)
  const spar = (z: number) => lead(z) + 0.3 * (trail(z) - lead(z))
  p.profile.ribs(lead, spar, ribs, 0.58)
  p.profile.ribs(spar, (z) => trail(z) - 0.36, ribs, 0.9)
  // The metal flap stops at the aileron. Leave the leading strip rigid.
  for (const bays of [range(0.62, 1.9, 4), range(1.9, 3.3, 4)]) p.profile.ribs(flap, trail, bays, 0.54)
  p.profile.ribs((z) => aileron(z) + 0.03, trail, aileronRibs, 0.52, true)
  p.profile.knocks(lead, ribs[0], ribs.at(-1)!, 15)
  for (const z of ribs) rivets(lead(z) + 0.06, z, trail(z) - 0.36, z, 0.05, 0.003)
  polyline(
    p,
    range(0.6, 5.0, 14).map((z) => [spar(z), z]),
  )
  balkenkreuz(p, (lead(3.8) + trail(3.8)) / 2, 3.8, 0.9)
  if (upper) {
    // Fillet seam and the wing-root MG 17 access cover.
    polyline(
      p,
      range(0.25, 2.6, 14).map((x) => [x, 1.05]),
    )
    panel(lead(0.94) + 0.25, 0.8, 0.42, 0.28, 0.03)
    text('NICHT BETRETEN', trail(1.4) - 0.17, 1.4, 0.026, black, 0.8, s < 0)
    gunResidue(p, s, lead(0.94) + 0.02, 0.94, 0.025, 0.42)
    if (s > 0) footTraffic(p, s, 1.35, 0.8, 0.8, 0.5)
  } else {
    // Main gear leg and wheel covers, closed in flight.
    panel(lead(1.2) + 0.2, 0.55, 0.32, 1.15, 0.04)
    p.disk('#00000010', lead(0.6) + 0.55, 0.62, 0.32)
    for (const a of range(0, Math.PI * 2, 32))
      rivets(
        lead(0.6) + 0.55 + 0.33 * Math.cos(a),
        0.62 + 0.33 * Math.sin(a),
        lead(0.6) + 0.55 + 0.33 * Math.cos(a),
        0.62 + 0.33 * Math.sin(a),
        1,
        0.003,
      )
    deposit(p, s, [
      [0.33, 0.42, 0.04, 0],
      [0.48, 0.43, 0.07, 0.62],
      [1.0, 0.45, 0.1, 0.42],
      [1.8, 0.48, 0.13, 0.16],
      [2.6, 0.5, 0.15, 0],
    ])
    for (let i = 0; i < 4; i++) runback(p, 0.75 + random() * 0.5, 0.5 + random() * 1.1, 0.7, 0.04)
  }
  for (let i = 0; i < (upper ? 60 : 12); i++)
    stain(
      random() * 2.7,
      0.3 + random() * 4.9,
      random() * 0.35,
      0.01 + random() * 0.03,
      upper ? '#251c1220' : '#251c1214',
    )
  return luftwaffeFinish(p)
}

export function fw190Fin(s: number) {
  // X aft of station 6.9, Y down from 1.55 m above the thrust line.
  const p = sheet(2, 1.75, 420, 1901 + s)
  const { rect, joint, random } = p
  rect(blue76, 0, 0, 2, 1.75)
  mottle(p, 70, () => [0.1 + random() * 1.85, 0.05 + random() * 1.4, 0.07 + 0.07 * random()], sideMottle)
  joint(1.32, 0.06, 1.32, 1.72, 0.006)
  for (const y of [0.83, 1.21]) joint(1.72, y, 1.88, y)
  joint(1.72, 0.83, 1.72, 1.21)
  // Keep the trim tab flat and draw the fabric in between the ribs.
  p.profile.ribs(
    () => 1.36,
    (y) => (y >= 0.83 && y <= 1.21 ? 1.72 : Math.min(1.85, 1.59 + y * 0.5, 3.24 - y)),
    [...range(0.1, 0.83, 4), 1.02, 1.21, 1.41, 1.6],
    0.5,
    true,
  )
  hakenkreuz(p, 0.99, 0.6, 0.35, s < 0)
  return luftwaffeFinish(p)
}

export function fw190Tail(upper: boolean) {
  // X aft of station 7.15, Y out from the centreline.
  const p = sheet(1.05, 1.9, 420, upper ? 7151 : 7152)
  const { rect } = p
  rect(upper ? grey75 : blue76, 0, 0, 1.05, 1.9)
  if (upper)
    polygon(p, grey74, [
      [0, 0.35],
      [0, 1.1],
      [1.05, 0.7],
      [1.05, 0],
      [0.6, 0],
    ])
  const hinge = (z: number) => 0.66 - 0.02 * z
  const ribs = range(0.05, 1.75, 10)
  polyline(
    p,
    ribs.map((z) => [hinge(z), z]),
    0.006,
  )
  p.profile.ribs(
    (z) => hinge(z) + 0.03,
    (z) => Math.min(0.96, 1.66 - 0.5 * z),
    ribs,
    0.52,
    true,
  )
  return luftwaffeFinish(p)
}
