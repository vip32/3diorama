import * as T from 'three'
import { grid, paint, section, type P } from './geometry'
import { enamel, lacquer } from './uh1hPaint'
import { deposit, runback } from './weathering'
import { kit, lerp, line, olive, type Finish } from './ch47aShape'

const { cos, sin, PI, pow, abs } = Math
// TM fig 2-1. From above both pylons fair to a point at the trailing edge.
// The early aft shell lacks the squared-off trailing face of the B and C.
// Heights account for the difference between deck and parked ground lines.
const forward = [
  [2.91, 1.2, 3.8, 0.544],
  [3.22, 1.16, 3.725, 0.564],
  [3.722, 1.18, 3.691, 0.568],
  [3.82, 1.193, 3.67, 0.536],
  [3.925, 1.268, 3.347, 0.498],
  [4.01, 1.63, 2.964, 0.39],
  [4.045, 1.948, 2.447, 0.214],
  [4.05, 2.082, 2.173, 0.05],
]
const rear = [
  [3.14, 10.718, 15.542, 0.834],
  [3.46, 10.831, 15.475, 0.827],
  [4.363, 11.169, 15.314, 0.752],
  [4.733, 11.37, 15.233, 0.724],
  [4.97, 11.668, 15.186, 0.702],
  [5.122, 12.29, 15.121, 0.672],
  [5.243, 12.982, 14.894, 0.611],
  [5.316, 13.329, 14.546, 0.463],
  [5.347, 13.642, 14.022, 0.214],
  [5.352, 13.786, 13.87, 0.057],
]
function shell(back: boolean, s: number, u: number, v: number): P {
  const rows = back ? rear : forward
  const y = lerp(rows[0][0], rows.at(-1)![0], v)
  const [nose, tail, w] = section(rows, y)
  const t = (1 - cos(u * PI)) / 2
  const opening = back ? 0.209 : 0.222
  const breadth = section(
    [
      [0, 0],
      [0.008, 0.34],
      [0.041, 0.713],
      [0.108, 0.932],
      [opening, 1],
      [0.47, 0.949],
      [0.69, 0.75],
      [0.846, 0.452],
      [1, 0],
    ],
    t,
  )[0]
  return [lerp(nose, tail, t), y, w * s * breadth]
}
function pylonPaint(back: boolean, s: number) {
  const w = back ? 4.95 : 2.81,
    h = back ? 2.31 : 1.26
  const p = lacquer(w, h, 396, 47 + s + (back ? 400 : 0), olive)
  const { joint, panel, rect, line, text } = p
  const x0 = back ? 10.665 : 1.08
  for (let x = 0.312; x < w; x += 0.517) joint(x, 0, x, h)
  for (const y of back ? [0.337, 0.982, 1.527, 2.04] : [0.25, 0.693, 0.996]) joint(0.048, y, w - 0.02, y)
  if (back) {
    panel(0.911, 0.614, 0.698, 0.534, 0.036)
    panel(1.742, 0.463, 0.534, 0.941)
    panel(2.372, 1.145, 0.598, 0.537, 0.049)
    for (let i = 0; i < 16; i++) {
      const x = 0.964 + i * 0.039
      line('#1e211ad9', x, 0.663, x, 0.944, 0.027)
      line('#a2a2839c', x + 0.014, 0.663, x + 0.014, 0.944, 0.006)
    }
    for (const a of [1.514, 2.106, 3.748]) {
      p.disk('#24261e', a, 1.923, 0.085)
      p.disk('#464a3b', a, 1.923, 0.063)
      runback(p, a + 0.061, 1.95, 0.685, 0.035)
    }
    // Five light checks aft and above the powerplant. Proportions estimated
    // from AWM CRO/68/0063/VN and John MacDonald, 110 Sig Sqn, album 60-8.
    // Serial not resolved in either the Coral profile or delivery photograph.
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [0, 0],
      [-1, 1],
      [1, 1],
    ]) {
      const x = 3.45 + 0.189 * a,
        y = 0.71 + 0.189 * b
      rect('#d9d8bd', x - 0.094, y - 0.094, 0.188, 0.188)
      for (let i = 0; i < 9; i++) p.wear(x + 0.171 * (p.random() - 0.5), y + 0.173 * (p.random() - 0.5), 0.72)
    }
    text('U.S. ARMY', 3.511, 1.271, 0.112, '#1c1e19', 0.91, s < 0)
    deposit(
      p,
      s,
      [
        [13.334, 1.869, 0.14, 0],
        [13.691, 1.85, 0.247, 0.322],
        [14.12, 1.831, 0.388, 0.573],
        [15.605, 1.756, 0.693, 0.36],
      ],
      { offset: x0 },
    )
  } else {
    panel(0.813, 0.332, 0.517, 0.457, 0.03)
    panel(1.404, 0.338, 0.956, 0.442, 0.032)
    for (let i = 0; i < 32; i++) {
      const x = 1.465 + i * 0.025
      line('#262820db', x, 0.398, x - 0.021, 0.711, 0.013)
      line('#aaa9885e', x + 0.008, 0.398, x - 0.013, 0.711, 0.004)
    }
    rect('#292b24', 0.451, 0.523, 0.136, 0.074)
    text('CAUTION', 0.517, 0.568, 0.018, '#d7c698', 1, s < 0)
    runback(p, 0.297, 0.149, 1.27, 0.089)
  }
  return enamel(p, (back ? 'Aft' : 'Forward') + ' pylon skins')
}

function engineFinish() {
  const p = lacquer(2.235, 2.887, 414, 55247, olive)
  for (const x of [0.109, 0.323, 0.958, 1.315, 1.815, 2.063]) p.joint(x, 0, x, 2.887, 0.0045)
  for (const y of [0.242, 0.715, 1.205, 1.658, 2.067, 2.629]) p.joint(0, y, 2.235, y)
  for (const y of [0.312, 2.159]) {
    p.panel(0.463, y, 0.424, 0.336)
    p.panel(1.44, y, 0.311, 0.302)
    for (let i = 0; i < 9; i++) {
      p.line('#1d2019', 1.479 + i * 0.027, y + 0.069, 1.462 + i * 0.027, y + 0.241, 0.018)
      p.line('#9d9b866f', 1.488 + i * 0.027, y + 0.069, 1.471 + i * 0.027, y + 0.241, 0.007)
    }
    runback(p, 1.739, y + 0.133, 0.469, 0.074)
  }
  for (const x of [0.211, 0.82, 1.194, 1.678]) {
    p.rect('#33342a', x, 0.754, 0.071, 0.089)
    p.line('#9a9981', x + 0.015, 0.8, x + 0.056, 0.8, 0.013)
    runback(p, x + 0.06, 0.84, 0.21, 0.03)
  }
  for (let i = 0; i < 170; i++) p.wear(0.103 + p.random() * 0.227, p.random() * 2.887, 0.73)
  return enamel(p, 'T55 clam-shell engine doors')
}

function exhaustFinish() {
  const p = lacquer(0.52, 1.76, 474, 147, '#857462')
  p.metal.fillStyle = '#8276ad'
  p.metal.fillRect(0, 0, 0.52, 1.76)
  for (let i = 0; i < 132; i++)
    p.stain(0.06 + 0.452 * p.random(), 1.76 * p.random(), 0.069, 0.226, i % 2 ? '#414a7154' : '#9d692a4c')
  for (const x of [0.012, 0.071, 0.433, 0.497]) p.joint(x, 0, x, 1.76, 0.006)
  deposit(p, 1, [
    [0.073, 0.82, 1.81, 0],
    [0.294, 0.854, 1.93, 0.144],
    [0.526, 0.874, 2.3, 0.81],
  ])
  return enamel(p, 'Oxidised exhaust bells')
}

export function powerplant(root: T.Group, k: Finish) {
  const { drab, dark, seal, silver, steel } = k
  const { mesh, tube, rod, box, block, oval, finish } = kit(
    root,
    'Transmission housings, drive tunnel and T55 engines',
  )
  const casing = engineFinish(),
    exhaust = exhaustFinish()
  const iron = paint('#443934', 0.41, 0.63)
  const shadow = paint('#141413', 0.86, 0.08)
  const anti = paint('#b11e18', 0.24, 0.26)
  const white = paint('#ded6bf', 0.22, 0.19)
  for (const back of [false, true]) {
    const rows = back ? rear : forward
    const h = rows.at(-1)![0]
    const base = back ? 10.665 : 1.08
    const range = back ? 4.95 : 2.81
    const mid = back ? 13.819 : 2.126
    for (const s of [-1, 1]) {
      mesh(
        grid(
          61,
          47,
          (u, v) => {
            const p = shell(back, s, u, v)
            return [...p, (p[0] - base) / range, (h + 0.058 - p[1]) / (back ? 2.31 : 1.26)]
          },
          s < 0,
        ),
        pylonPaint(back, s),
      )
      for (const y of back ? [0.122, 0.872] : [0.249, 0.86]) {
        tube(
          line(31, (t) => shell(back, s, t, y)),
          0.008,
          dark,
        )
      }
      if (!back) {
        // A pitot on either side of the forward transmission.
        const p = shell(false, s, 0.194, 0.497)
        rod(p, [1.044, 3.52, s * 0.577], 0.022, steel, 0.016)
        rod([1.051, 3.52, s * 0.577], [0.837, 3.52, s * 0.577], 0.014, silver, 0.01)
        rod([0.842, 3.52, s * 0.577], [0.824, 3.52, s * 0.577], 0.011, seal, 0.011)
        for (const [u, v] of [
          [0.101, 0.294],
          [0.142, 0.657],
        ]) {
          const [a, b, c] = shell(false, s, u, v)
          rod([a, b, c], [a - 0.008, b, c + 0.019 * s], 0.025, dark, 0.023)
        }
      }
    }
    oval([mid, h - 0.002, 0], [0.077, 0.009, 0.067], drab)
  }
  // Main shaft cover with separable lengths and over-centre catches.
  block([7.238, 3.272, 0], [8.143, 0.164, 0.327], drab, 0.078)
  for (let i = 0; i <= 13; i++) {
    const x = 3.554 + i * 0.565
    tube(
      [
        [x, 3.265, -0.179],
        [x, 3.339, -0.112],
        [x, 3.355, 0],
        [x, 3.339, 0.112],
        [x, 3.265, 0.179],
      ],
      0.008,
      dark,
    )
    for (const s of [-1, 1]) box([x + 0.065, 3.296, s * 0.161], [0.104, 0.021, 0.023], steel)
  }
  for (const s of [-1, 1]) {
    // One T55 external to each side. Annular intake behind the rounded
    // gearbox fairing, a duct with guide vanes and an open exhaust bell.
    const z = s * 1.345
    const center = (x: number): P => [x, 3.54, z]
    const along = (x: number, a: number, r: number): P => [x, 3.54 + r * cos(a), z + s * r * sin(a)]
    const skin = (shape: number[][], m: T.Material, reverse = false) => {
      const nose = shape[0][0],
        tail = shape.at(-1)![0]
      mesh(
        grid(
          42,
          54,
          (u, v) => {
            const x = lerp(nose, tail, u)
            const [r] = section(shape, x)
            return [...along(x, v * PI * 2, r), u, v]
          },
          s > 0 !== reverse,
        ),
        m,
      )
    }
    rod([11.361, 3.54, 0.522 * s], [11.361, 3.54, z], 0.209, drab, 0.172, 23)
    rod([11.381, 3.54, 0.829 * s], [11.381, 3.54, 1.193 * s], 0.193, dark, 0.183, 24)
    block([12.281, 3.471, s * 0.813], [1.624, 0.264, 0.571], drab, 0.084)
    skin(
      [
        [10.66, 0.018],
        [10.688, 0.084],
        [10.744, 0.139],
        [10.886, 0.207],
        [11.018, 0.229],
        [11.298, 0.228],
        [11.59, 0.204],
      ],
      dark,
    )
    oval([10.665, 3.54, z], [0.011, 0.033, 0.033], dark)
    for (const [x, r] of [
      [10.891, 0.208],
      [11.063, 0.236],
    ])
      mesh(new T.TorusGeometry(r, 0.008, 6, 36), steel, center(x)).rotation.y = PI / 2
    skin(
      [
        [10.951, 0.221],
        [11.026, 0.234],
        [11.343, 0.235],
        [11.483, 0.219],
      ],
      drab,
    )
    skin(
      [
        [11.059, 0.398],
        [11.089, 0.431],
        [11.216, 0.449],
        [11.605, 0.457],
        [12.197, 0.448],
        [12.752, 0.397],
        [13.248, 0.323],
      ],
      casing,
    )
    skin(
      [
        [11.059, 0.398],
        [11.116, 0.363],
        [11.382, 0.346],
      ],
      iron,
      true,
    )
    rod(center(11.359), center(11.458), 0.357, shadow, 0.371, 40)
    for (let i = 0; i < 24; i++) {
      const a = (2 * PI * i) / 24
      rod(along(11.339, a, 0.209), along(11.312, a + 0.093, 0.357), 0.008, steel, 0.012, 6)
    }
    for (const [x, r, m] of [
      [11.103, 0.429, dark],
      [11.293, 0.45, steel],
      [13.209, 0.331, dark],
      [13.682, 0.279, steel],
    ] as const) {
      mesh(new T.TorusGeometry(r, 0.009, 7, 48), m, center(x)).rotation.y = PI / 2
    }
    for (const angle of [1.538, 4.745]) {
      tube(
        [
          [11.129, 0.443],
          [11.636, 0.459],
          [12.21, 0.447],
          [12.762, 0.396],
          [13.234, 0.324],
        ].map(([x, r]) => along(x, angle, r)),
        0.011,
        dark,
      )
      for (const [x, r] of [
        [11.478, 0.457],
        [12.116, 0.452],
        [12.764, 0.399],
      ])
        box(along(x, angle, r), [0.108, 0.048, 0.025], steel)
    }
    skin(
      [
        [13.172, 0.306],
        [13.323, 0.293],
        [13.549, 0.283],
        [13.69, 0.275],
      ],
      exhaust,
    )
    skin(
      [
        [13.131, 0.26],
        [13.503, 0.263],
        [13.69, 0.267],
      ],
      iron,
      true,
    )
    rod(center(13.089), center(13.145), 0.314, shadow, 0.305, 32)
    rod(center(13.133), center(13.404), 0.126, iron, 0.043, 24)
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * PI * 2
      rod(along(13.151, a, 0.12), along(13.178, a - 0.123, 0.273), 0.014, dark, 0.019, 7)
    }
    mesh(new T.TorusGeometry(0.271, 0.006, 6, 56), steel, center(13.69)).rotation.y = PI / 2
    box([5.543, 3.282, s * 0.534], [0.243, 0.032, 0.096], dark)
    box([5.543, 3.303, s * 0.534], [0.229, 0.016, 0.076], white)
    box([14.806, 5.221, s * 0.11], [0.21, 0.043, 0.058], dark).rotation.z = -0.171
    box([14.811, 5.246, s * 0.11], [0.197, 0.015, 0.044], white).rotation.z = -0.171
  }
  box([4.391, 3.365, 0], [0.228, 0.022, 0.085], white)
  rod([14.493, 5.259, 0], [14.493, 5.385, 0], 0.083, dark, 0.07, 24)
  oval([14.493, 5.396, 0], [0.063, 0.061, 0.063], anti)
  oval([15.521, 3.249, 0], [0.082, 0.071, 0.071], dark)
  oval([15.577, 3.249, 0], [0.053, 0.046, 0.046], white)
  finish()
}
