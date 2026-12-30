import { sheet } from './paint'
import { deposit, footTraffic, gunResidue, runback } from './weathering'

// Early two-seat aircraft. Dimensions on each drawing are metres. Panelwork
// is concentrated on the armoured shell, detachable covers and centre section.
type Skin = ReturnType<typeof sheet>
const olive = '#626338',
  rubber = '#272a24',
  chalk = '#e8e4cf',
  crimson = '#bd281d',
  black = '#242825'
export const lowerBlue = '#839fae'
function sprayed(p: Skin, d: string) {
  const { c } = p
  const curve = new Path2D(d)
  c.save()
  c.fillStyle = black
  c.globalAlpha = 0.26
  for (let j = 0; j < 16; j++) {
    const t = j * 2.39996,
      r = 0.036 * (1 - j / 16)
    c.save()
    c.translate(r * Math.cos(t), r * Math.sin(t))
    c.fill(curve)
    c.restore()
  }
  c.restore()
}
function star(p: Skin, x: number, y: number, r: number, angle = 0) {
  const { c } = p
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  for (let j = 0; j < 10; j++) {
    const a = (Math.PI * j) / 5,
      d = j % 2 ? r * 0.382 : r
    c.lineTo(d * Math.sin(a), -d * Math.cos(a))
  }
  c.closePath()
  c.strokeStyle = '#241f1a'
  c.lineWidth = 0.016
  c.stroke()
  c.fillStyle = crimson
  c.fill()
  c.restore()
}
function varnish(p: Skin) {
  // The field finish scatters highlights more than the restored Spitfire.
  p.metal.save()
  p.metal.globalCompositeOperation = 'screen'
  p.metal.fillStyle = '#002900'
  p.metal.fillRect(0, 0, p.metal.canvas.width, p.metal.canvas.height)
  p.metal.restore()
  const m = p.finish()
  m.clearcoat = 0.052
  m.clearcoatRoughness = 0.58
  return m
}

// Each station gives x, the exhaust centre on the side drawing, radius,
// coverage, then the upper wing joint on both drawings (2.4 - y, |z|).
const plume = [
  [1.18, 2.221, 0.08, 0, 2.7, 0.48],
  [2.28, 2.221, 0.132, 0.84, 2.7, 0.5],
  [2.75, 2.232, 0.176, 0.8, 2.378, 0.549],
  [3, 2.244, 0.19, 0.78, 2.335, 0.563],
  [3.36, 2.251, 0.208, 0.74, 2.308, 0.574],
  [3.9, 2.268, 0.228, 0.665, 2.297, 0.552],
  [4.5, 2.28, 0.245, 0.4, 2.352, 0.546],
  [4.8, 2.286, 0.254, 0.24, 2.395, 0.542],
  [5.4, 2.29, 0.265, 0, 2.51, 0.528],
]

function exhaust(p: Skin, side: number, wing: boolean) {
  // Continue just the lower fringe over the curved fillet. The plume is
  // well above the wing at the leading edge and spreads across the top aft.
  const spread = 1.77
  deposit(
    p,
    side,
    plume.map(([x, centre, radius, alpha, joint, z]) =>
      wing ? [x, z - (joint - centre) * spread, radius * spread, alpha] : [x, centre, radius, alpha],
    ),
    {
      offset: wing ? 2.02 : 0,
      bounds: wing ? [2.48, 5.4, 0.42, 1.05] : [1.18, 5.4, 1.96, 2.62],
      colour: [30, 26, 22],
    },
  )
}
function cap(p: Skin, x: number, y: number, r: number) {
  p.disk('#151710', x, y, r)
  p.disk('#606050', x, y, r * 0.89)
  p.line('#282b23', x - r * 0.6, y - r * 0.13, x + r * 0.6, y + r * 0.13, 0.006)
  for (let i = 0; i < 6; i++)
    p.disk(
      '#bbb9a5',
      x + r * 0.75 * Math.sin((i * Math.PI) / 3),
      y + r * 0.75 * Math.cos((i * Math.PI) / 3),
      0.003,
    )
}
export function armouredShell(s: number) {
  const p = sheet(11.6, 3.4, 348, 1943 + s)
  const { rect, stain, path, rivets, text, joint, line, panel, random, wear, disk } = p
  rect(olive, 0, 0, 11.6, 3.4)
  sprayed(
    p,
    'M0 0 H2.62 Q1.98 1.94 2.37 2.4 T1.87 3.4 H0Z M6 0 L5.3 1.66 C4.83 2.52 5.86 2.7 5.73 3.4 H7.76 C7.56 2.68 7.98 2.04 7.14 1.48Z M9 .18 H11.56 L11 .92 Q10.39 1.32 10.77 2.02 L10.44 2.7 L10 2.43 Q10.41 1.64 9 .18Z',
  )
  path(
    lowerBlue,
    'M0 2.734 L2.15 2.823 Q2.55 2.735 3.19 2.612 L5.85 2.801 Q7.25 2.596 8.44 2.508 Q8.83 2.49 8.93 2.191 L11.6 2.084 V3.4 H0Z',
  )
  // The broken white arrow is painted nose-forward on both sides.
  path(
    chalk,
    'M6.4 1.998 L6.625 1.895 L6.592 1.956 L7.53 1.928 L7.424 2.034 L8.452 1.966 L8.52 1.91 H8.64 L8.595 1.992 L8.634 2.079 L8.5 2.079 L8.452 2.029 L7.235 2.109 L7.344 1.992 L6.594 2.022 L6.625 2.083Z',
  )
  rect(chalk, 9.21, 0, 2.38, 0.361)
  star(p, 10.36, 0.897, 0.538)
  joint(10.36, 0.267, 10.36, 1.763, 0.017)
  joint(10.36, 1.754, 11.458, 1.754, 0.014)
  p.layer('base', () => {
    for (let y = 0.45; y < 1.7; y += 0.174) {
      line('#c5c6ae61', 10.389, y, 11.4, y, 0.007)
      stain(10.913, y + 0.021, 0.631, 0.051, '#0b0c08a9')
    }
  })
  line('#151912', 11.064, 1.298, 11.177, 1.757, 0.014)
  line('#151912', 11.064, 1.298, 11.306, 1.298, 0.009)
  // Keep the wooden rear shell clear of metal ripples.
  p.profile.panels([0.66, 1.124, 2.299, 2.815, 3.507], [1.568, 2.023, 2.459, 2.674, 3.3], 0.65)
  p.profile.ribs(
    () => 10.389,
    () => 11.4,
    Array.from({ length: 8 }, (_, i) => 0.45 + i * 0.174),
    1,
    true,
  )
  p.profile.bruises(0.74, 1.7, 1.83, 0.8, 14)
  // Removable cowl doors, engine rail fasteners and armour bolts.
  for (const x of [0.66, 1.124, 2.299, 2.815, 3.507, 3.944, 4.675, 5.199, 5.742, 6.284]) {
    joint(x, 1.568, x, 3.3, 0.005)
    rivets(x + 0.026, 1.708, x + 0.026, 3.11, 0.157, 0.01)
  }
  for (const v of [2.023, 2.459, 2.674]) {
    joint(0.643, v, 3.634, v, 0.005)
    rivets(0.68, v + 0.021, 3.25, v + 0.021, 0.136, 0.009)
  }
  joint(2.777, 1.735, 3.486, 1.735)
  joint(3.486, 1.735, 3.838, 1.964)
  joint(3.838, 1.964, 6.28, 1.964)
  rivets(3.904, 1.914, 6.209, 1.914, 0.1, 0.009)
  panel(2.38, 1.842, 0.327, 0.138)
  panel(3.04, 1.861, 0.307, 0.232)
  panel(5.434, 2.009, 0.202, 0.215)
  cap(p, 6.016, 2.132, 0.084)
  cap(p, 0.913, 2.257, 0.051)
  disk('#141811', 6.014, 2.132, 0.033)
  text('МАСЛО', 2.55, 1.933, 0.031, chalk, 0.8, s < 0)
  text('Ил-2', 5.97, 2.305, 0.046, chalk, 0.89, s < 0)
  text('НЕ ВСТАВАТЬ', 4.538, 2.034, 0.028, chalk, 0.86, s < 0)
  for (let i = 0; i < 13; i++) line('#b9bca39b', 4.309 + i * 0.038, 1.765, 4.309 + i * 0.038, 1.835, 0.003)
  // Fine, warm ash trails over the darker carbon at the stacks.
  exhaust(p, s, false)
  p.layer('exhaustSoot', () => {
    for (let i = 0; i < 90; i++) {
      const t = random(),
        x = 1.73 + t * 2.12
      stain(
        x,
        2.221 + t * 0.025 + (random() - 0.5) * (0.1 + 0.158 * t),
        0.12 + random() * 0.46,
        0.003 + random() * 0.025,
        i % 4 === 0 ? '#ab896520' : '#120e0c27',
      )
    }
  })
  runback(p, 2.7, 1.973, 0.34, 0.034)
  runback(p, 1.15, 2.472, 0.61, 0.046)
  runback(p, 3.35, 2.088, 0.45, 0.035)
  for (let j = 0; j < 360; j++) {
    const x = random() < 0.6 ? 0.623 + random() ** 3 * 0.317 : 3.72 + random() * 1.97
    wear(x, x < 1 ? 1.91 + random() * 0.87 : 1.946 + random() ** 3 * 0.22, 0.83)
  }
  for (let i = 0; i < 75; i++)
    stain(
      6.42 + random() * 4.42,
      1.52 + random() * 1.02,
      0.124 + random() * 0.24,
      0.004 + random() * 0.028,
      '#c7b67514',
    )
  return varnish(p)
}

export function stormWing(side: number, top: boolean, leadingEdge: (z: number) => number) {
  const p = sheet(4.4, 7.3, 338, 2056 + side + (top ? 0 : 4))
  const { rect, stain, line, panel, joint, rivets, wear, random, text, disk } = p
  rect(top ? olive : lowerBlue, 0, 0, 4.4, 7.3)
  if (top) {
    sprayed(
      p,
      side > 0
        ? 'M0 .16 C1.4 .84 1.9 .34 4.4 1.27 L4.4 2.4 Q1.05 2.11 0 1.39Z M0 3.63 Q2.25 3.32 4.4 2.41 V4.73 Q2.08 4.38 3.188 6.44 C2.654 7.44 1.985 7.39 .73 7.66 Q.639 5.51 0 3.63Z'
        : 'M0 .04 Q1.62 -.3 2.453 1.073 T4.4 1.93 V3.042 Q1.865 3.67 0 2.278Z M0 3.43 Q2.852 4.05 2.09 5.473 Q1.769 6.807 3.148 7.822 L1.93 7.641 C1.698 6.606 1.425 5.26 0 4.36Z',
    )
  } else star(p, 2.025, 5.31, 0.854, -Math.PI / 2)
  const ribs = [0.61, 1.102, 1.429, 2.052, 2.135, 2.521, 2.937, 3.225]
  p.profile.panels([0.165, 0.997, 1.36, 2.327, 3.148, 4.198], ribs)
  p.profile.knocks((z) => leadingEdge(z) - 2.02, 0.65, 3.2, 12)
  const edge = (z: number) => 3.366 - (z - 3.896) * 0.174
  p.profile.ribs(
    (z) => edge(z) - 0.312,
    edge,
    Array.from({ length: 16 }, (_, i) => 3.896 + i * 0.186),
    1,
    true,
  )
  for (const z of ribs) {
    joint(0.165, z, 4.198, z)
    rivets(0.293, z + 0.02, 4.058, z + 0.02, 0.05, 0.004)
    p.layer('base', () => stain(2.18, z, 1.63, 0.023, '#20170747'))
  }
  for (const x of [0.997, 1.36, 2.327, 3.148]) joint(x, 0.448, x, 3.168)
  for (const z of [1.01, 1.336, 1.94, 2.215, 3.093, 4.008, 6.038]) cap(p, 1.203 + z * 0.088, z, 0.054)
  panel(0.69, 2.51, 0.508, 0.388)
  panel(1.371, 2.531, 0.301, 0.346)
  panel(1.859, 2.49, 0.288, 0.443)
  panel(1.678, 3.009, 0.233, 0.158)
  panel(2.465, 2.069, 0.318, 0.24)
  // Fabric ribs and aileron trim, subtler on the laminated outer panels.
  p.layer('base', () => {
    for (let i = 0; i < 16; i++) {
      const z = 3.896 + i * 0.186,
        x = 3.366 - (z - 3.896) * 0.174
      stain(x - 0.133, z, 0.234, 0.053, '#0f120f4f')
      line('#d8d8c133', x - 0.312, z, x + 0.031, z, 0.012)
    }
    for (let z = 3.303; z < 6.79; z += 0.294) stain(2.08, z, 1.342, 0.038, '#b1aa8c16')
  })
  joint(3.158, 3.895, 3.045, 4.462, 0.011)
  if (top) {
    for (let j = 0; j < 8; j++) {
      const z = 0.734 + j * 0.032
      line(rubber, 1.29, z, 3.882, z, 0.026)
      line('#83827091', 1.31, z + 0.005, 3.84, z + 0.005, 0.004)
    }
    exhaust(p, side, true)
    footTraffic(p, side, 1.27, 0.839, 2.59, side > 0 ? 1 : 0.64)
    text('НЕ СТАНОВИТЬСЯ', 2.372, 1.051, 0.039, chalk, 0.88, side < 0)
    line('#b23523', 1.299, 0.998, 3.934, 0.998, 0.012)
  } else {
    for (const z of [0.636, 1.135]) panel(1.655, z, 1.38, 0.435, 0.009)
    if (side > 0) {
      // Adjustment below the port light, bulb access inboard by rib 10.
      // Hatch sizes and spacing are estimates.
      panel(0.965, 3.951, 0.164, 0.151, 0.014)
      panel(0.977, 3.806, 0.137, 0.119, 0.011)
    }
    joint(3.305, 0.47, 2.926, 3.805, 0.009)
    for (const z of [2.53, 2.86, 3.278, 3.78]) {
      rect(rubber, 1.893, z, 0.046, 0.179)
      runback(p, 1.933, z + 0.089, 0.57 + random() * 0.56, 0.14)
    }
  }
  p.layer('paintWear', () => {
    for (let i = 0; i < 378; i++) {
      const z = 0.51 + random() * 6.68
      const x = leadingEdge(z) - 2.02 + random() ** 3 * 0.141
      if (z < 3.225) wear(x, z, random() * 0.97)
      else line('#c5ad7863', x, z, x + random() * 0.015, z + 0.001, 0.002)
    }
  })
  // Residue is aligned with the actual fairings in ilyushin.ts.
  gunResidue(p, side, 2.433 - 2.02, 2.304, 0.093, 0.69)
  gunResidue(p, side, 2.37 - 2.02, 2.756, 0.147, 0.92)
  return varnish(p)
}

export function stabiliser(top: boolean) {
  const p = sheet(3, 2.55, 376)
  p.rect(top ? olive : lowerBlue, 0, 0, 3, 2.55)
  if (top) sprayed(p, 'M0 .18 Q.932 1.57 1.456 2.63 L2.448 2.61 Q1.63 .908 1.551 .11Z')
  p.joint(1.858, 0, 1.858, 2.5, 0.014)
  p.panel(2.317, 0.442, 0.165, 0.712)
  p.layer('base', () => {
    for (let z = 0.26; z < 2.541; z += 0.18) {
      p.line('#12140f94', 1.877, z, 2.893, z, 0.007)
      p.stain(2.223, z, 0.513, 0.043, '#b5b39948')
    }
  })
  p.rivets(1.075, 0.228, 1.65, 2.103)
  return varnish(p)
}
export function nacelle() {
  const p = sheet(3.11, 1.2, 414)
  p.rect(lowerBlue, 0, 0, 3.11, 1.2)
  p.rect('#454932', 0, 0, 3.11, 0.464)
  p.rivets(0.286, 0.1, 0.286, 0.632, 0.075, 0.006)
  p.rivets(0.372, 0.1, 0.372, 0.714, 0.069, 0.005)
  p.joint(0.45, 0, 0.45, 1.181, 0.006)
  p.joint(0.593, 0.497, 2.954, 0.566)
  p.joint(0.936, 0, 0.936, 1.19)
  p.panel(1.208, 0.599, 1.003, 0.216)
  p.rivets(1.25, 0.857, 2.255, 0.857, 0.119, 0.008)
  for (let j = 0; j < 74; j++)
    p.stain(
      0.76 + p.random() * 1.677,
      0.55 + p.random() * 0.342,
      0.065 + p.random() * 0.384,
      0.016,
      '#37292022',
    )
  return varnish(p)
}
export function ilSpinner() {
  const p = sheet(0.62, 2.34, 612)
  p.rect('#282925', 0, 0, 0.62, 2.34)
  p.rect('#ae241d', 0.54, 0, 0.055, 2.34)
  p.rivets(0.522, 0.051, 0.522, 2.32, 0.132, 0.007)
  for (let j = 0; j < 250; j++) p.wear(p.random() ** 3 * 0.525, p.random() * 2.34, 0.68)
  return varnish(p)
}

export function intake() {
  const p = sheet(2.608, 1.05, 510)
  p.rect('#262a26', 0, 0, 2.608, 1.05)
  p.rect('#383b32', 0.012, 0, 0.052, 1.05)
  for (const x of [0.073, 0.801, 1.733, 2.406]) {
    p.joint(x, 0, x, 1.05)
    p.rivets(x + 0.026, 0, x + 0.026, 1.05, 0.121, 0.005)
  }
  for (const v of [0.262, 0.764]) p.joint(0.073, v, 2.607, v)
  for (let j = 0; j < 175; j++) p.wear(0.016 + p.random() ** 3 * 0.102, p.random(), p.random() * 0.866)
  return varnish(p)
}
