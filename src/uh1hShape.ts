import { section, type P } from './geometry'

// TM principal dimensions, fig 1-60. The archive scan stretches the
// side elevation vertically. Scale the skids, cabin and shaft separately
// from the longitudinal stations (57 px/m on a 1090 px side crop).
export const join = 4.12
export const width = 1.097
export const sill = 0.723
export const header = 2.071
export const noseStation = 0.958
export const roofStation = 1.464
const { sin, cos, PI, pow } = Math
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const blend = (a: P, b: P, t: number): P => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]

// In plan the forward shell is almost semicircular at the chin. Above
// the avionics door it flattens out into the two swept windshields.
// a goes from starboard -1 to port +1. t follows the section upwards.
const bow = [
  [0, 0.958, 0.502, 1.097, 0.723],
  [0.09, 0.39, 0.538, 0.949, 0.725],
  [0.21, 0.128, 0.704, 1.022, 0.76],
  [0.37, 0.016, 0.918, 1.076, 0.897],
  [0.48, 0, 1.067, 1.095, 1.06],
  [0.62, 0.067, 1.222, 1.097, 1.159],
  [0.82, 0.275, 1.395, 1.097, 1.201],
  [1, 0.511, 1.493, 1.097, 1.232],
]
export function front(a: number, t: number): P {
  const [x, y, w, edge] = section(bow, t)
  const q = (a * PI) / 2
  const z = sin(q)
  return [
    noseStation - (noseStation - x) * cos(q),
    mix(y, edge, 1 - pow(Math.max(0, cos(q)), 0.64 + 1.36 * Math.min(1, t / 0.2))),
    w * z,
  ]
}
export function wind(t: number, a: number): P {
  const low = front(a, 1)
  const q = (a * PI) / 2
  const high: P = [roofStation - 0.257 * cos(q), 2.146 - 0.075 * sin(q) ** 2, 1.045 * sin(q)]
  const pt = blend(low, high, t)
  pt[0] -= 0.032 * sin(PI * t) * (1 - a * a)
  return pt
}
export function sideRail(y: number) {
  return noseStation + (roofStation - noseStation) * Math.max(0, (y - 1.232) / (header - 1.232))
}
export function doorWidth(y: number) {
  return width - 0.052 * Math.max(0, (y - 1.232) / (header - 1.232))
}

// The passenger doorway is open. The floor pan and crown are complete
// surfaces running past the pillars into the rounded aft fuselage.
export function crown(x: number, s: number, t: number): P {
  const q = (t * PI) / 2
  return [
    x,
    header + (0.192 - 0.037 * Math.max(0, (2.3 - x) / 0.84)) * pow(Math.max(0, cos(q)), 0.62),
    s * 1.045 * sin(q),
  ]
}
export function pan(x: number, s: number, t: number): P {
  const q = (t * PI) / 2
  const depth = section(
    [
      [0.958, 0.221],
      [2, 0.286],
      [3.48, 0.323],
      [4.12, 0.311],
    ],
    x,
  )[0]
  return [x, sill - depth * pow(Math.max(0, cos(q)), 0.64), s * width * sin(q)]
}
// Increasing t goes from the cabin roof centre to the belly centre.
export function aft(x: number, s: number, t: number): P {
  const [top, low, w, round] = section(
    [
      [join, 2.263, 0.412, width, 0],
      [4.57, 2.265, 0.439, 1.108, 0.04],
      [5.06, 2.253, 0.51, 1.056, 0.17],
      [5.52, 2.184, 0.615, 0.934, 0.36],
      [5.99, 2.049, 0.736, 0.777, 0.713],
      [6.36, 1.954, 0.855, 0.592, 0.918],
      [6.57, 1.892, 0.928, 0.515, 1],
      [6.605, 1.887, 0.93, 0.512, 1],
    ],
    x,
  )
  const h = (top + low) / 2,
    r = (top - low) / 2
  const q = t * PI
  const ellipse: P = [x, h + r * cos(q), s * w * sin(q)]
  const pt =
    t <= 0.31
      ? crown(join, s, t / 0.31)
      : t >= 0.69
        ? pan(join, s, (1 - t) / 0.31)
        : blend(crown(join, s, 1), pan(join, s, 1), (t - 0.31) / 0.38)
  const y = low + ((pt[1] - 0.412) * (top - low)) / 1.851
  return blend([x, y, (pt[2] * w) / width], ellipse, round)
}
