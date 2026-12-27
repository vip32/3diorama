import { section } from './geometry'
import { od, gray, white } from './p38Paint'
import { crownV, keelV, sideV } from './p38Shape'
import { sheet } from './paint'
import { gunResidue, runback, footTraffic } from './weathering'

type Sheet = ReturnType<typeof sheet>
const black = '#17191a'
const range = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// The first Jeanne carried an angled script name and a short, dark score
// panel. The later unpainted KI-N had upright lettering and a longer tally.
function nameAndMissions(p: Sheet) {
  const { c } = p
  c.save()
  c.translate(0.855, sideV(0.855, -0.225))
  c.rotate(-0.27)
  c.scale(0.00165, 0.00165)
  // Hand-lettered J, then a linked cursive e-a-n-n-e.
  const strokes = new Path2D(
    'M10 4 C-18 17 10 54 35 15 C48 -6 21 -49 22 -83 C23 -113 44 -126 55 -114 C65 -99 33 -73 19 -68 M34 -13 Q52 -24 70 -44 ' +
      'C100 -76 100 -36 66 -32 C56 -6 76 -3 102 -30 C124 -62 137 -54 139 -47 C119 -66 91 -8 112 -12 Q127 -16 142 -52 Q122 -2 144 -16 Q156 -26 167 -54 L153 -14 Q201 -82 185 -43 Q164 -2 188 -18 Q204 -35 211 -52 L198 -14 Q245 -84 230 -41 Q210 -3 234 -16 Q245 -27 261 -43 C279 -67 291 -35 255 -31 C243 -5 272 -6 292 -34',
  )
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = '#282020'
  c.lineWidth = 10
  c.stroke(strokes)
  c.strokeStyle = '#8c342d'
  c.lineWidth = 6
  c.stroke(strokes)
  c.restore()

  const x = 1.96,
    y = sideV(2.28, -0.04)
  p.rect('#1b1e20', x, y, 0.718, 0.256)
  p.rect('#282b28', x + 0.324, y - 0.113, 0.39, 0.113)
  p.text('CAPT. ROY M. SCRUTCHFIELD', x + 0.516, y - 0.073, 0.016, white, 0.84)
  p.text('PILOT', x + 0.513, y - 0.034, 0.015, white, 0.9)
  // Top hats for escort, umbrellas for cover, brooms for sweeps.
  for (let i = 0; i < 12; i++) {
    c.save()
    c.translate(x + 0.047 + 0.0565 * i, y + 0.054)
    c.rotate(0.28)
    p.rect(white, -0.011, -0.014, 0.022, 0.025)
    p.rect(white, -0.017, 0.01, 0.034, 0.005)
    c.restore()
  }
  for (const u of [x + 0.051, x + 0.106]) {
    c.beginPath()
    c.arc(u, y + 0.13, 0.018, Math.PI, 2 * Math.PI)
    c.fillStyle = white
    c.fill()
    p.line(white, u, y + 0.13, u, y + 0.153, 0.004)
    p.line(white, u, y + 0.153, u - 0.008, y + 0.15, 0.004)
  }
  for (let i = 0; i < 3; i++) {
    const u = x + 0.048 + 0.052 * i
    p.line(white, u, y + 0.217, u + 0.02, y + 0.181, 0.004)
    p.line(white, u, y + 0.217, u + 0.008, y + 0.206, 0.012)
  }
  const py = sideV(2.13, -0.343)
  for (const [i, t] of [
    'U.S. ARMY P-38J-10-LO',
    'A.A.F. SERIAL NO. 42-67505',
    'SERVICE WITH GRADE 100/130 FUEL',
  ].entries())
    p.text(t, 2.127, py + 0.025 * i, 0.016, black, 0.78)
}

const boundary = [
  [0.06, -0.278],
  [0.31, -0.34],
  [0.78, -0.356],
  [1.11, -0.288],
  [1.58, -0.38],
  [2.12, -0.264],
  [2.59, -0.34],
  [2.89, -0.524],
  [3.3, -0.396],
  [4.3, -0.27],
  [5.3, -0.178],
  [5.96, -0.154],
]

export function podPaint(s: number) {
  const p = sheet(6, 2.5, 458, 6705 + s)
  const { c, joint, rect, panel, rivets, wear, stain, line, random, profile } = p
  rect(od, 0, 0, 6, 2.5)
  // Soft-edged Olive Drab over Neutral Gray. The wavy line dips in
  // front of the wing fillet and breaks behind the name.
  for (let k = 0; k < 8; k++) {
    c.beginPath()
    c.moveTo(0, 2.5)
    for (const x of range(0.063, 5.96, 155)) {
      const y = section(boundary, x)[0] + 0.007 * Math.sin(x * 18)
      c.lineTo(x, sideV(x, y) + 0.006 * (k - 4))
    }
    c.lineTo(6, 2.5)
    c.closePath()
    c.fillStyle = gray + (k === 7 ? 'ff' : '63')
    c.fill()
  }
  const fade = c.createLinearGradient(0, 0.1, 0, 1.53)
  fade.addColorStop(0, '#e1cf9960')
  fade.addColorStop(0.58, '#b3a56a12')
  fade.addColorStop(1, '#60453300')
  c.fillStyle = fade
  c.fillRect(0, 0, 6, 2.5)
  // Rib stations, riveted joins, the hinge along the crown and access
  // panels for guns and ammunition. Keep fasteners out of the name.
  const posts = [0.337, 0.738, 1.34, 1.902, 2.476, 2.824, 3.184, 3.537, 3.91, 4.37, 4.73, 5.132, 5.514, 5.82]
  for (const [i, x] of posts.entries()) {
    const top = crownV(x)
    const bottom = keelV(x)
    if (i === 2 && s > 0) {
      joint(x, top, x, sideV(x, 0.058))
      joint(x, sideV(x, -0.367), x, bottom)
    } else if (i === 3 || i === 5 || i === 7 || i === 9 || i === 12) {
      rivets(x, top, x, bottom, 0.04, 0.0038)
    } else joint(x, top, x, bottom)
    if (i)
      profile.ribs(
        () => posts[i - 1],
        () => x,
        [0.33, 0.68, 0.99, 1.279, 1.643, 1.975, 2.224],
        0.36,
      )
  }
  for (const h of [0.202, -0.463]) {
    let prev: number[] | undefined
    for (const x of range(h > 0 ? 0.731 : 0.338, h > 0 ? 2.82 : 4.7, 30)) {
      const y = sideV(x, h)
      if (prev) joint(prev[0], prev[1], x, y, 0.0038)
      prev = [x, y]
    }
  }
  for (const x of range(0.824, 2.399, 10)) {
    const y = crownV(x) + 0.036
    p.disk('#23251b', x, y, 0.008)
    p.disk('#c7bc8f', x - 0.001, y - 0.001, 0.005)
    line(black, x - 0.003, y, x + 0.004, y, 0.002)
  }
  panel(1.386, 0.593, 0.452, 0.293, 0.029)
  panel(2.023, 0.545, 0.392, 0.349, 0.017)
  panel(2.858, sideV(2.86, 0.307), 0.187, 0.085, 0.014)
  panel(3.28, sideV(3.28, -0.236), 0.287, 0.123, 0.018)
  panel(4.022, sideV(4.02, -0.25), 0.221, 0.105, 0.018)
  for (const [x, y] of [
    [0.85, 0.13],
    [1.835, 0.13],
    [2.427, 0.13],
    [2.66, 0.08],
  ]) {
    const t = sideV(x, y)
    p.disk('#25251c', x, t, 0.017)
    p.disk('#837f67', x, t, 0.013)
    line(black, x - 0.008, t, x + 0.008, t, 0.004)
  }
  for (const x of [1.476, 2.168]) {
    const y = sideV(x, -0.58)
    rect('#383b3c', x - 0.055, y - 0.027, 0.122, 0.061)
    rect('#121415', x - 0.049, y - 0.019, 0.11, 0.041)
    runback(p, x + 0.054, y, 0.43, 0.031)
  }
  // Developed half width of the nose gear cover, with the jog at the
  // wheel recess and a separate aft panel for the three recognition lamps.
  const door = [
    [1.267, 0.135],
    [1.36, 0.15],
    [1.53, 0.152],
    [1.852, 0.231],
    [3.642, 0.232],
    [3.7, 0.227],
  ]
  for (const [a, b] of [
    [1.267, 3.7],
    [4.603, 5.51],
  ]) {
    let prev: number[] | undefined
    for (const x of range(a, b, 24)) {
      const y = keelV(x) - (a < 2 ? section(door, x)[0] : 0.137)
      if (prev) joint(prev[0], prev[1], x, y, 0.0064)
      prev = [x, y]
      if (x === a || Math.abs(x - b) < 0.001) joint(x, y, x, keelV(x), 0.0064)
    }
  }
  for (const x of [1.355, 1.86, 2.43, 3.06, 3.62]) {
    const y = keelV(x) - section(door, x)[0]
    line('#333536', x - 0.044, y, x + 0.044, y, 0.014)
    line('#aaacab', x - 0.041, y + 0.001, x + 0.041, y + 0.001, 0.007)
  }
  if (s > 0) nameAndMissions(p)
  for (let i = 0; i < 190; i++) {
    const x = 0.21 + random() * 5.38
    stain(
      x,
      random() * 2.5,
      0.031 + 0.24 * random(),
      0.011 + 0.13 * random(),
      i % 3 ? '#3b34221b' : '#b0a9741b',
    )
  }
  for (let i = 0; i < 140; i++) wear(0.21 + random() ** 2 * 0.65, 0.82 + random() * 0.72, 0.46)
  profile.bruises(0.79, 0.598, 1.54, 0.48, 8)
  for (const [x, h] of [
    [0.53, 0.125],
    [0.69, 0.035],
    [0.182, -0.041],
  ])
    gunResidue(p, s, x, sideV(x, h), 0.058, 0.42)
  for (let i = 0; i < 9; i++) runback(p, 1.36 + random() * 2.35, 1.861 + random() * 0.37, 0.51, 0.025)
  if (s > 0) footTraffic(p, s, 3.92, 0.833, 0.65, 0.36)
  return p.finish(0.53)
}
