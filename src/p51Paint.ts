import { section } from './geometry'
import { sheet } from './paint'
import { crownV, gunStations, keelV, sideV, wing } from './p51Details'
import { bare, seam, skins } from './mig21Paint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

type Sheet = ReturnType<typeof sheet>
const od = '#4a4629',
  red = '#b5232d',
  yellow = '#f4c433'
const blue = '#1b2b50',
  white = '#efeee8',
  black = '#161718'
const silver = '#b6bcc0',
  dope = '#b9bcbc'
// Physical channels for flush enamel over bare alloy, the flat anti-glare
// panel, aluminium lacquer on the filled wing and doped fabric.
const enamel = '#80681a',
  flat = '#80c808',
  lacquer = '#8070a0',
  fabric = '#7c7488'
const range = (a: number, b: number, n = 24) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
// Invasion stripes retained under the fuselage, 18 in. wide.
const stripes = [5.14, 5.585, 6.03, 6.475, 6.92, 7.365]

function shape(points: number[][]) {
  const s = new Path2D()
  for (const [x, y] of points) s.lineTo(x, y)
  s.closePath()
  return s
}
const box = (x: number, y: number, w: number, h: number) =>
  shape([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ])
function coat(p: Sheet, color: string, area: Path2D, physical = enamel) {
  p.c.fillStyle = color
  p.c.fill(area)
  p.metal.fillStyle = physical
  p.metal.fill(area)
}
// A band between two heights above the thrust line on the fuselage.
function band(x0: number, x1: number, top: (x: number) => number, bottom: (x: number) => number) {
  const xs = range(x0, x1, 24)
  return shape([...xs.map((x) => [x, top(x)]), ...[...xs].reverse().map((x) => [x, bottom(x)])])
}
// Lettering in both maps, so the enamel stays matt over polished metal.
function letters(
  p: Sheet,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  flip: boolean,
  sx = 1,
  style = 'bold',
) {
  for (const [ctx, fill] of [
    [p.c, color],
    [p.metal, enamel],
  ] as const) {
    ctx.save()
    ctx.translate(x, y + size / 2)
    ctx.scale(flip ? -sx : sx, 1)
    ctx.scale(size / 72, size / 72)
    ctx.font = `${style} 100px Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillStyle = fill
    ctx.fillText(str, 0, 0)
    ctx.restore()
  }
}
// The 1943 national insignia: white star and bars, insignia blue border.
// The star's upper point leads; the bars align with its upper arms.
function star(p: Sheet, x: number, y: number, r: number, angle = 0) {
  for (const [ctx, b, w] of [
    [p.c, blue, white],
    [p.metal, enamel, enamel],
  ] as const) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(r, r)
    ctx.fillStyle = b
    ctx.fillRect(-2.125, -0.434, 4.25, 0.75)
    ctx.beginPath()
    ctx.arc(0, 0, 1.125, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = w
    ctx.fillRect(-2, -0.309, 1.1, 0.5)
    ctx.fillRect(0.9, -0.309, 1.1, 0.5)
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5,
        s = i % 2 ? 0.382 : 1
      ctx.lineTo(s * Math.sin(t), -s * Math.cos(t))
    }
    ctx.fillStyle = w
    ctx.fill()
    ctx.restore()
  }
}
function trace(p: Sheet, points: number[][], t?: number) {
  for (let i = 1; i < points.length; i++)
    seam(p, points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], t)
}
// Fine panel lines on painted surfaces, without rivets.
function scribe(p: Sheet, points: number[][], t = 0.003) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i]
    p.line('#1b1d1f50', x, y, u, v, t)
    p.line('#f4f2ea2a', x + 0.004, y + 0.004, u + 0.004, v + 0.004, t * 0.6)
    p.metal.strokeStyle = '#5a6a9a'
    p.metal.lineWidth = t * 1.6
    p.metal.beginPath()
    p.metal.moveTo(x, y)
    p.metal.lineTo(u, v)
    p.metal.stroke()
  }
}
const outlineBox = (p: Sheet, x: number, y: number, w: number, h: number) => {
  p.profile.cover(x, y, w, h)
  scribe(p, [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x, y],
  ])
}
// Quick-release cowl fasteners along a panel edge.
function dzus(p: Sheet, points: number[][], pitch = 0.09) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i]
    const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / pitch))
    for (let k = 0; k < n; k++) {
      const px = x + ((u - x) * k) / n,
        py = y + ((v - y) * k) / n
      p.profile.fastener(px, py, 0.007)
      p.disk('#1c1e20a0', px, py, 0.007)
      p.disk('#e2e0d660', px - 0.0015, py - 0.0015, 0.0035)
      p.line('#14161890', px - 0.004, py, px + 0.004, py, 0.0012)
    }
  }
}

// Natural-metal fuselage of 44-14868 as photographed in the autumn of 1944:
// the 357th Fighter Group's red and yellow checks, olive drab anti-glare
// panel, codes C5-T of the 364th Fighter Squadron and the lower half of the
// invasion stripes. Paint X is aft of the spinner tip, Y down the girth.
export function p51Body(s: number) {
  const p = sheet(9.4, 2.1, 400, 1944 + s)
  const { random, stain, text } = p
  const flip = s < 0
  const at = (x: number, y: number): [number, number] => [x, sideV(x, y)]
  bare(p, 9.4, 2.1)
  // Change the alloy finish at the Dzus rows and aft lap joints. A
  // stringer can restrain the sheet without a change of alloy across it.
  const cowlTop = (x: number) => 0.31 + (x - 0.96) * 0.043
  const laps = [0.32, -0.22]
  const [upper, lower] = laps.map((y) => sideV(6.5, y))
  const frames = [5.8, 6.5, 7.2, 7.9, 8.55]
  skins(p, [0.66, 0.96, 1.75, 2.75], [0, sideV(1.75, cowlTop(1.75)), sideV(1.75, -0.28), 2.1])
  skins(p, [2.75, 3.31, 5.8], [0, upper, sideV(4.6, -0.3), 2.1])
  skins(p, [...frames, 9.4], [0, upper, lower, 2.1])
  p.profile.panels([3.31, 4.6, ...frames], range(upper, lower, 3), 0.74)
  // Broad, uneven polishing on the exposed alloy, strongest around the
  // removable cowling and below the sill. The enamel goes on over it.
  p.layer('paintWear', () => {
    const ctx = p.metal
    for (let i = 0; i < 420; i++) {
      const x = 0.98 + random() * (i < 155 ? 3.8 : 7.6)
      const y = sideV(x, random() * 0.95 - 0.49)
      const radius = 0.022 + 0.093 * random() ** 2
      const shade = random() < 0.52 ? '#8264bb' : '#823bd8'
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((random() - 0.5) * 0.62)
      ctx.scale(radius * (1.3 + random() * 2.7), radius)
      const rub = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      rub.addColorStop(0, shade + 'bf')
      rub.addColorStop(1, shade + '00')
      ctx.fillStyle = rub
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
  })
  p.profile.bruises(1.02, 0.52, 1.93, 1.07, 29)
  p.profile.bruises(3.35, 0.67, 1.68, 0.74, 13)
  p.profile.bruises(4.76, 0.36, 3.8, 1.18, 49)
  // Cowl panels with their fastener rows, the firewall and the frames.
  for (const x of [0.96, 1.75, 2.75])
    trace(p, [
      [x, crownV(x)],
      [x, keelV(x)],
    ])
  for (const row of [cowlTop, () => -0.28]) {
    const line = range(0.96, 2.75, 12).map((x) => at(x, row(x)))
    trace(p, line, 0.009)
    dzus(p, line)
  }
  for (const x of [0.96, 1.75, 2.75])
    dzus(
      p,
      range(sideV(x, 0.3), keelV(x) - 0.05, 8).map((v) => [x + 0.02, v]),
      0.1,
    )
  for (const x of [3.31, ...frames])
    trace(p, [
      [x, x > 3.4 && x < 5.8 ? sideV(x, 0.3) : crownV(x)],
      [x, keelV(x)],
    ])
  for (const y of laps)
    trace(
      p,
      range(5.8, 9.22, 12).map((x) => at(x, y)),
    )
  trace(
    p,
    range(2.75, 5.8, 10).map((x) => at(x, -0.3)),
  )
  // Tail wheel doors along the keel.
  for (const x of [7.95, 8.5])
    trace(p, [
      [x, keelV(x) - 0.09],
      [x, keelV(x) + 0.02],
    ])
  trace(
    p,
    range(7.95, 8.5, 4).map((x) => [x, keelV(x) - 0.09]),
    0.009,
  )
  // Air filter grille on the lower cowl.
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 5; j++) {
      const [x, y] = at(1.22 + i * 0.015, -0.47 - j * 0.016)
      p.disk('#151618c0', x, y, 0.005)
    }
  // Olive drab anti-glare panel ahead of the windscreen.
  coat(
    p,
    od,
    band(
      0.96,
      3.42,
      (x) => crownV(x) - 0.06,
      (x) => sideV(x, cowlTop(x)),
    ),
    flat,
  )
  // Dark exhaust recess.
  coat(
    p,
    '#2c2b28',
    band(
      1.1,
      2.15,
      (x) => sideV(x, 0.135),
      (x) => sideV(x, 0.015),
    ),
  )
  // Group checks of 0.1 m squares, alternating across the crown and keel.
  for (let i = 0; i < 3; i++) {
    const x = 0.66 + 0.1 * i,
      top = crownV(x + 0.05),
      bottom = keelV(x + 0.05)
    for (let j = 0; top + 0.1 * j < bottom; j++)
      coat(
        p,
        (i + j + (s < 0 ? 1 : 0)) % 2 ? yellow : red,
        box(x, top + 0.1 * j, 0.1, Math.min(0.1, bottom + 0.05 - top - 0.1 * j)),
      )
  }
  // Brushed stripes below the insignia, then the insignia and the codes.
  for (let k = 0; k < 5; k++)
    coat(
      p,
      k % 2 ? black : white,
      band(
        stripes[k],
        stripes[k + 1],
        (x) => sideV(x, -0.38 + 0.006 * Math.sin(x * 23 + k)),
        (x) => keelV(x) + 0.05,
      ),
    )
  star(p, 6.22, sideV(6.22, 0), 0.37)
  letters(p, 'C5', 4.97, sideV(4.97, 0), 0.58, black, flip, 0.62)
  letters(p, 'T', 7.31, sideV(7.31, 0), 0.58, black, flip, 0.62)
  if (s > 0) {
    // Name on the port cowl, the data block and the fuselage tank filler.
    const [nx, ny] = at(1.95, -0.15)
    letters(p, 'HURRY HOME HONEY', nx + 0.008, ny + 0.008, 0.15, black, false, 0.85, 'italic bold')
    letters(p, 'HURRY HOME HONEY', nx, ny, 0.15, red, false, 0.85, 'italic bold')
    for (const [k, line] of [
      'U.S. ARMY P-51D-15-NA',
      'A.A.F. SER. NO. 44-14868',
      'CREW WEIGHT 200 LBS.',
      'SERVICE WITH GRADE 100/130 FUEL',
    ].entries())
      text(line, 3.62, sideV(3.62, 0.1) + 0.04 * k, 0.022, black, 0.9)
    const [fx, fy] = at(5.9, 0.3)
    p.disk('#2a2c2c', fx, fy, 0.045)
    p.disk('#9c9e9a', fx, fy, 0.036)
    text('85 U.S. GAL.', fx, fy + 0.08, 0.02, black, 0.9)
  }
  // Exhaust soot along the cowl, oil from the cowl joints and belly grime.
  deposit(p, s, [
    [2.06, sideV(2.06, 0.075), 0.05, 0],
    [2.3, sideV(2.3, 0.075), 0.08, 0.62],
    [2.9, sideV(2.9, 0.07), 0.12, 0.46],
    [3.8, sideV(3.8, 0.06), 0.15, 0.24],
    [4.9, sideV(4.9, 0.05), 0.17, 0],
  ])
  for (const x of [1.1, 1.5, 1.9, 2.4]) runback(p, x, keelV(x) - 0.16, 0.7, 0.05)
  for (let i = 0; i < 90; i++) {
    const x = 0.8 + random() * 8.3
    stain(x, 0.3 + random() * 1.7, 0.4 * random(), 0.006 + 0.03 * random(), '#2a1f1420')
  }
  return p.finish(0.2)
}

const lead = (z: number) => section(wing, z)[0] - 2.5
const trail = (z: number) => section(wing, z)[1] - 2.5
const chord = (z: number) => trail(z) - lead(z)

// Filled and lacquered laminar-flow wing. X aft of station 2.5, Y spanwise.
export function p51Wing(s: number, upper: boolean) {
  const p = sheet(3, 5.7, 300, 5100 + s + (upper ? 0 : 4))
  const { random, stain, text } = p
  coat(p, silver, box(0, 0, 3, 5.7), lacquer)
  for (let i = 0; i < 80; i++)
    stain(
      random() * 3,
      random() * 5.7,
      0.1 + 0.3 * random(),
      0.05 + 0.2 * random(),
      random() > 0.5 ? '#cfd2d42a' : '#959ba024',
    )
  // Lacquer over filled skin stops at the ailerons, flaps and the
  // underside tank access panel. Leave these areas in natural metal.
  const metal = '#804ada'
  // Flaps and ailerons with their hinge lines.
  const hinge = (z: number) => trail(z) - 0.26 * chord(z)
  const movable = range(0.55, 5.3, 36)
  coat(
    p,
    '#c1c5c6',
    shape([...movable.map((z) => [hinge(z), z]), ...movable.reverse().map((z) => [trail(z) + 0.01, z])]),
    metal,
  )
  // Keep the filled leading section smooth. Relief on the removable
  // ammunition doors and hinged metalwork is much more pronounced.
  p.profile.ribs(lead, hinge, range(0.55, 5.3, 15), 0.19)
  p.profile.ribs(hinge, trail, range(0.55, 3, 9), 0.94)
  p.profile.ribs(hinge, trail, range(3.05, 5.3, 10), 0.69)
  p.profile.knocks(lead, 0.55, 5.3, 17)
  p.profile.knocks(hinge, 0.58, 2.9, 6)
  scribe(
    p,
    range(0.55, 3.0, 12).map((z) => [hinge(z), z]),
  )
  scribe(
    p,
    range(3.05, 5.3, 12).map((z) => [hinge(z), z]),
  )
  for (const z of [0.55, 3.0, 3.05, 5.3])
    scribe(p, [
      [hinge(z), z],
      [trail(z), z],
    ])
  if (upper) {
    p.profile.bruises(0.78, 0.51, 0.86, 0.55, s > 0 ? 14 : 4)
    // Gun and ammunition bays, the fuel filler and the walkway.
    outlineBox(p, lead(2.4) + 0.4, 1.9, 0.75, 1.0)
    outlineBox(p, lead(3.2) + 0.45, 2.95, 0.65, 0.7)
    for (const z of [1.92, 2.88, 2.97, 3.63])
      dzus(
        p,
        range(lead(z) + 0.45, lead(z) + 1.1, 6).map((x) => [x, z]),
        0.08,
      )
    p.disk('#2a2c2c', lead(1.3) + 0.7, 1.3, 0.05)
    p.disk('#a8acaf', lead(1.3) + 0.7, 1.3, 0.04)
    text('NO STEP', hinge(1.8) + 0.18, 1.8, 0.03, black, 0.8, s < 0)
    if (s > 0) {
      star(p, (lead(4.5) + trail(4.5)) / 2, 4.5, 0.36, -Math.PI / 2)
      footTraffic(p, s, 0.95, 0.5, 0.9, 0.5)
    }
  } else {
    // Wheel door with the angled leg cover running outboard to the hinge.
    // Station offsets on the underside drawing are measured aft of x=2.5.
    const door = [
      [0.25, 0.04],
      [0.25, 0.47],
      [0.38, 0.64],
      [0.44, 0.75],
      [0.44, 1.77],
      [0.59, 1.79],
      [0.63, 1.55],
      [0.75, 1.18],
      [0.94, 0.68],
      [1.06, 0.47],
      [1.06, 0.04],
      [0.25, 0.04],
    ]
    const cover = [
      [1.06, 0.4],
      [1.06, 1.86],
      [2.12, 1.86],
      [2.36, 0.4],
      [1.06, 0.4],
    ]
    for (const panel of [door, cover]) {
      coat(p, '#bfc4c7', shape(panel), metal)
      scribe(p, panel, 0.006)
    }
    scribe(
      p,
      [
        [0.44, 0.78],
        [0.9, 0.78],
      ],
      0.006,
    )
    dzus(p, cover, 0.095)
    // By October the invasion bands remain on the lower fuselage only.
    for (const z of gunStations) {
      coat(p, '#151617', box(lead(z) + 0.85, z - 0.024, 0.145, 0.048))
      coat(p, '#1e2022', box(lead(z) + 0.744, z - 0.018, 0.056, 0.036))
    }
    if (s < 0) star(p, (lead(4.42) + trail(4.42)) / 2, 4.42, 0.345, -Math.PI / 2)
    for (let i = 0; i < 6; i++) runback(p, 1.2 + random() * 0.6, 0.3 + random() * 1.4, 0.8, 0.04)
  }
  for (const z of gunStations) gunResidue(p, s, lead(z) + 0.02, z, 0.025, upper ? 0.35 : 0.5)
  for (let i = 0; i < (upper ? 50 : 14); i++)
    stain(random() * 2.9, 0.3 + random() * 5.2, random() * 0.35, 0.01 + random() * 0.03, '#251c121a')
  return p.finish(0.2)
}

// Metal fin and fabric rudder. X aft of station 7.2, Y down from 1.75 m.
export function p51Fin(s: number) {
  const p = sheet(2.7, 1.95, 420, 5170 + s)
  bare(p, 2.7, 1.95)
  skins(p, [0, 0.9, 1.45, 2.0], [0, 0.6, 1.1, 1.95])
  coat(p, dope, box(2.0, 0, 0.7, 1.95), fabric)
  p.profile.ribs(
    () => 2.02,
    () => 2.7,
    range(0.08, 1.88, 14),
    1,
    true,
  )
  for (const y of range(0.08, 1.88, 14)) {
    p.line('#d6d8d650', 2.02, y, 2.7, y, 0.022)
    p.metal.fillStyle = '#8a7a8a'
    p.metal.fillRect(2.02, y - 0.011, 0.68, 0.022)
  }
  trace(p, [
    [2.0, 0],
    [2.0, 1.95],
  ])
  for (const x of [1.0, 1.5])
    trace(p, [
      [x, 0.1],
      [x, 1.6],
    ])
  outlineBox(p, 2.24, 0.3, 0.3, 0.5)
  letters(p, '414868', 2.0, 1.75 - 0.67, 0.18, black, s < 0, 1.1)
  return p.finish(0.2)
}

// Metal stabiliser and fabric elevator. X aft of station 7.85, Y spanwise.
export function p51Tail(upper: boolean) {
  const p = sheet(1.4, 2.05, 420, upper ? 5181 : 5182)
  bare(p, 1.4, 2.05)
  skins(p, [0, 0.45, 0.92], [0, 0.7, 1.4, 2.05])
  coat(p, dope, box(0.92, 0, 0.48, 2.05), fabric)
  p.profile.ribs(
    () => 0.94,
    () => 1.4,
    range(0.1, 1.9, 16),
    1,
    true,
  )
  for (const z of range(0.1, 1.9, 16)) p.line('#d6d8d650', 0.94, z, 1.4, z, 0.02)
  trace(p, [
    [0.92, 0],
    [0.92, 2.05],
  ])
  trace(p, [
    [0.35, 0.05],
    [0.42, 1.9],
  ])
  outlineBox(p, 1.15, 0.25, 0.2, 0.62)
  return p.finish(0.2)
}

// Belly scoop in bare metal, striped where it passes under the bands.
// X aft of the intake lip, Y around the section from the starboard side.
export function p51Scoop() {
  const p = sheet(3, 1.8, 300, 5190)
  bare(p, 3, 1.8)
  skins(p, [0, 0.27, 0.9, 1.6, 2.3, 3], [0, 0.45, 0.9, 1.35, 1.8])
  for (const x of [0.04, 0.6, 1.37, 2.0])
    trace(p, [
      [x, 0],
      [x, 1.8],
    ])
  for (let k = 0; k < 5; k++)
    coat(p, k % 2 ? black : white, box(stripes[k] - 3.9, 0, stripes[k + 1] - stripes[k], 1.8))
  // Each door shares this skin. The dark surfaces are inside the ducts.
  for (const v of [1.25, 1.35, 1.45]) runback(p, 2.6, v, 0.4, 0.05)
  return p.finish(0.2)
}

// Gloss red and yellow spinner of the 357th, with its fastener ring.
export function p51Spinner(length: number) {
  const p = sheet(length, 1, 700, 5150)
  const { random, wear, stain } = p
  coat(p, red, box(0, 0, length, 1))
  coat(p, yellow, box(0.16, 0, 0.21, 1))
  p.line('#0b0d0c90', length - 0.012, 0, length - 0.012, 1, 0.003)
  p.rivets(length - 0.03, 0.01, length - 0.03, 0.99, 0.07, 0.003)
  for (let i = 0; i < 120; i++) {
    stain(random() * length, random(), 0.003 + 0.03 * random(), 0.03 + 0.15 * random(), '#3a2a2010')
    wear(length * (0.5 + 0.5 * random()), random(), 0.4)
  }
  const m = p.finish(0.3)
  m.clearcoat = 0.35
  m.clearcoatRoughness = 0.3
  return m
}

// Matt black Hamilton Standard paddle blade with yellow tips and the maker's
// transfer near the root. X runs out from 0.3 m radius.
export function hamiltonBlade() {
  const p = sheet(1.4, 0.64, 760, 5124)
  const { c, line, text, wear, random } = p
  coat(p, '#151617', box(0, 0, 1.4, 0.64), '#80941c')
  coat(p, yellow, box(1.3, 0, 0.1, 0.64))
  for (const v of [0.004, 0.319, 0.635]) {
    line('#8e8c8455', 0.1, v, 1.3, v, 0.004)
    for (let i = 0; i < 60; i++) wear(0.2 + random() * 1.1, v + (random() - 0.5) * 0.04, 0.5)
  }
  c.save()
  c.translate(0.3, 0.48)
  c.rotate(-Math.PI / 2)
  c.fillStyle = '#c9a74a'
  c.fillRect(-0.04, -0.016, 0.08, 0.028)
  text('HAMILTON', 0, -0.002, 0.009, black)
  text('STANDARD', 0, 0.009, 0.009, black)
  c.restore()
  const m = p.finish(0.4)
  m.roughness = 1
  m.clearcoat = 0.06
  m.clearcoatRoughness = 0.46
  return m
}
