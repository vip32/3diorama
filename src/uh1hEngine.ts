import * as T from 'three'
import { paint, grid, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { drab, enamel, lacquer } from './uh1hPaint'
import { crown } from './uh1hShape'
import { deposit } from './weathering'

const { PI, cos, sin, abs } = Math
// Pylon leading edge, transmission deck, screened engine doors and
// exhaust collector. The aft lip stays open all the way to the turbine.
const cowl = [
  [2.67, 2.214, 2.19, 0.168],
  [2.83, 2.424, 2.16, 0.362],
  [3.11, 2.572, 2.143, 0.48],
  [3.43, 2.665, 2.119, 0.533],
  [3.74, 2.689, 2.113, 0.558],
  [4.1, 2.705, 2.12, 0.562],
  [4.44, 2.714, 2.079, 0.535],
  [4.87, 2.716, 2.067, 0.508],
  [5.311, 2.702, 2.028, 0.474],
  [5.65, 2.663, 2.006, 0.415],
  [5.864, 2.567, 2.029, 0.332],
  [5.935, 2.515, 2.04, 0.255],
]
function skin(x: number, t: number, s: number): P {
  const [h, l, w] = section(cowl, x)
  const round = 0.665 + 0.3 * Math.max(0, (x - 5.31) / 0.625)
  const y = cos(t * PI)
  return [x, (h + l) / 2 + ((h - l) / 2) * Math.sign(y) * abs(y) ** round, s * w * abs(sin(t * PI)) ** round]
}

function hood() {
  const p = lacquer(3.35, 1.42, 867, 174)
  for (const x of [0.386, 0.867, 1.142, 1.47, 1.771, 2.296, 2.79, 3.019]) p.joint(x, 0.004, x, 1.11)
  for (const y of [0.15, 0.702, 0.905]) p.joint(0, y, 3.34, y)
  p.panel(0.524, 0.379, 0.461, 0.373, 0.046)
  for (const [x, w] of [
    [1.184, 0.233],
    [1.505, 0.201],
    [1.822, 0.411],
    [2.354, 0.377],
    [2.838, 0.116],
  ]) {
    const h = x < 1.78 ? 0.321 : 0.359,
      y = 0.285
    p.panel(x - 0.027, y - 0.026, w + 0.053, h + 0.051, 0.051)
    const { c } = p
    c.save()
    c.beginPath()
    c.roundRect(x, y, w, h, 0.032)
    c.clip()
    p.rect('#191b17', x, y, w, h)
    for (let q = x - h; q < x + w + h; q += 0.009) {
      p.line('#827b6389', q, y, q + h, y + h, 0.0024)
      p.line('#b8ab961f', q, y, q - h, y + h, 0.0025)
    }
    c.restore()
  }
  p.text('NO STEP', 0.75, 0.315, 0.026)
  deposit(p, 1, [
    [2.29, 0.457, 0.072, 0],
    [2.9, 0.452, 0.256, 0.41],
    [3.32, 0.483, 0.39, 0.78],
  ])
  return enamel(p, 'T53 cowling screens and hinges')
}

export function powerplant(root: T.Group) {
  const parts = new T.Group()
  const { mesh, block, rod, oval, tube } = workshop(parts)
  const panel = hood(),
    edge = paint('#444832', 0.64, 0.25)
  const steel = paint('#766356', 0.39, 0.65),
    brass = paint('#9d917b', 0.42, 0.59)
  const lip = paint('#908c81', 0.38, 0.68),
    black = paint('#161613', 0.87, 0.09)
  const cap = paint(drab, 0.65, 0.25)
  for (const s of [-1, 1]) {
    mesh(
      grid(92, 48, (u, v) => [...skin(2.67 + u * 3.265, v, s), (u * 3.265) / 3.35, v], s > 0),
      panel,
    )
    const profile = (x: number, t: number, d = 0.009): P => {
      const [a, y, z] = skin(x, t, s)
      return [a, y + d * cos(PI * t), z + d * s * sin(PI * t)]
    }
    for (const x of [3.826, 4.417, 5.448]) {
      tube(
        Array.from({ length: 15 }, (_, j) => profile(x, 0.067 + j * 0.052, 0.002)),
        0.012,
        edge,
      )
      for (const t of [0.21, 0.642]) block(profile(x, t), [0.062, 0.021, 0.036], brass, 0.005)
    }
    for (let j = 0; j < 6; j++) {
      tube(
        Array.from({ length: 7 }, (_, i) => profile(3.875 + i * 0.034, 0.237 + j * 0.038)),
        0.012,
        edge,
      )
    }
    for (const x of [4.214, 4.61, 4.8, 5.115, 5.318]) {
      block(profile(x, 0.481), [0.078, 0.034, 0.023], cap, 0.005)
      block(profile(x, 0.481, 0.021), [0.043, 0.014, 0.009], brass, 0.002)
    }
    tube(
      [profile(5.604, 0.168), profile(5.626, 0.16, 0.058), profile(5.75, 0.165, 0.058), profile(5.79, 0.188)],
      0.011,
      edge,
    )
    // Four roof ventilators (TM 55-1520-210-10, 2-52). Narrow scoops
    // ahead of the green panes, double outlets over the troop seats.
    for (const [x, y, z, width, height, length] of [
      [1.328, 2.177, 0.209, 0.07, 0.059, 0.206],
      [3.508, crown(3.508, s, 0.57)[1], 0.815, 0.108, 0.084, 0.268],
    ]) {
      const arch = (u: number, v: number): P => {
        const a = (v - 0.5) * PI
        return [
          x + u * length,
          y +
            height * (cos(a) * (1 - 0.92 * u ** 1.8) - 0.46 * u - 0.12) -
            (x > 3 ? 0.021 : 0.002) * s * sin(a),
          s * z + width * sin(a) * (1 - 0.49 * u * u),
        ]
      }
      mesh(
        grid(9, 20, (u, v) => [...arch(u, v), u, v], true),
        cap,
      )
      tube(
        Array.from({ length: 19 }, (_, j) => arch(0, j / 18)),
        0.006,
        edge,
      )
      mesh(
        grid(1, 20, (u, v) => {
          const [a, b, c] = arch(0.054, v)
          return [a, b - (b - y + 0.043) * u, c, u, v]
        }),
        black,
      )
      if (x > 3) rod([x, y - 0.015, s * z], arch(0, 0.5), 0.005, edge)
    }
  }
  rod([3.661, 2.574, 0], [3.661, 2.695, 0], 0.321, cap, 0.264, 60)
  rod([3.66, 2.684, 0], [3.66, 2.704, 0], 0.265, edge, 0.251, 60)
  for (let i = 0; i < 14; i++) {
    const a = (PI * i) / 7
    rod(
      [3.66 + 0.23 * cos(a), 2.693, 0.23 * sin(a)],
      [3.66 + 0.23 * cos(a), 2.712, 0.23 * sin(a)],
      0.011,
      brass,
      0.01,
      6,
    )
  }
  // Heat discolouration around the mouth and rolled rings inside the pipe.
  const skinSheet = lacquer(0.43, 1.87, 651, 256, '#796457')
  for (const x of [0.075, 0.151, 0.208, 0.219, 0.352, 0.392]) skinSheet.joint(x, 0, x, 1.87)
  deposit(skinSheet, 1, [
    [0, 0.96, 2, 0.09],
    [0.27, 0.91, 2, 0.67],
    [0.41, 0.92, 2, 0.96],
  ])
  const heat = enamel(skinSheet, 'Heat-stained exhaust')
  const pipe = (x: number, r: number, end: number, r2: number, m: T.Material, inward = false) => {
    mesh(
      grid(
        6,
        66,
        (u, v) => {
          const a = 2 * PI * v,
            q = r + (r2 - r) * u,
            d = x + u * (end - x)
          return [
            d - 0.142 * cos(a) * q,
            2.365 - 0.1 * (d - 5.93) + cos(a) * q,
            q * sin(a),
            Math.max(0, (d - 5.685) / 0.43),
            v,
          ]
        },
        !inward,
      ),
      m,
    )
  }
  pipe(5.704, 0.322, 5.94, 0.294, heat)
  pipe(5.938, 0.295, 6.09, 0.282, heat)
  pipe(6.09, 0.282, 6.097, 0.273, lip)
  pipe(6.097, 0.273, 5.953, 0.259, black, true)
  pipe(5.954, 0.26, 5.945, 0.001, black)
  pipe(5.975, 0.241, 5.97, 0.233, steel)
  for (const [x, r] of [
    [5.773, 0.317],
    [5.926, 0.302],
    [5.954, 0.302],
    [6.071, 0.288],
  ])
    pipe(x, r, x + 0.015, r - 0.002, x === 5.773 ? brass : steel)
  // Beacon on the aft fairing, blade aerial and roof pitot on the H.
  rod([5.576, 2.646, 0], [5.576, 2.714, 0], 0.078, edge, 0.063)
  const red = paint('#b11e16', 0.19, 0.17)
  rod([5.576, 2.702, 0], [5.576, 2.776, 0], 0.056, red, 0.051, 24)
  oval([5.576, 2.772, 0], [0.051, 0.019, 0.051], red)
  // The pitot and radio blade have separate mounting feet. The tall
  // blade has a straight leading edge and tapers toward the trailing edge.
  block([1.857, 2.244, 0], [0.25, 0.047, 0.123], cap)
  const blade = (u: number, a: number): P => {
    const t = (1 - cos(a)) / 2
    return [1.748 + t * (0.198 - 0.07 * u), 2.255 + 0.325 * u, 0.022 * sin(a) * (1 - 0.44 * t)]
  }
  mesh(
    grid(8, 24, (u, v) => [...blade(u, 2 * PI * v), u, v], true),
    edge,
  )
  mesh(
    grid(12, 1, (u, v) => [...blade(1, (1 - 2 * v) * PI * u), u, v]),
    edge,
  )
  rod([1.607, 2.207, 0], [1.607, 2.251, 0], 0.067, cap, 0.043, 20)
  tube(
    [
      [1.607, 2.239, 0],
      [1.607, 2.369, 0],
      [1.592, 2.406, 0],
      [1.553, 2.423, 0],
      [1.426, 2.423, 0],
    ],
    0.022,
    black,
  )
  rod([1.448, 2.423, 0], [1.241, 2.423, 0], 0.017, lip, 0.009)
  rod([1.321, 2.423, 0], [1.339, 2.473, 0], 0.007, lip, 0.005)
  rod([1.242, 2.423, 0], [1.239, 2.423, 0], 0.006, black)
  // Transverse FM homing aerial directly ahead of the pylon, visible on 224.
  for (const s of [-1, 1]) {
    rod([2.531, 2.235, s * 0.477], [2.531, 2.269, s * 0.477], 0.043, cap, 0.036)
    tube(
      [
        [2.531, 2.264, s * 0.477],
        [2.531, 2.35, s * 0.477],
        [2.531, 2.372, s * 0.468],
        [2.531, 2.381, s * 0.443],
        [2.531, 2.381, s * 0.388],
      ],
      0.012,
      edge,
    )
  }
  rod([2.531, 2.381, -0.39], [2.531, 2.381, 0.39], 0.012, edge)
  oval([2.484, 2.268, 0], [0.182, 0.034, 0.095], edge)
  const group = new T.Group()
  group.name = 'T53-L-13, mast fairing and roof aerials'
  assemble(group, parts, 1)
  root.add(group)
}
