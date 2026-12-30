import { loft } from './loft'
import { section } from './geometry'

// NASA CR-2484, Fig. 1. Datum through J85 thrust axes. On the enlarged
// drawing 1,559 px from probe to nozzles = 14.308 m, or 109 px per metre.
// The pointed nose and narrow intakes predate the F-5E's wider forebody.
export const length = 14.308
export const opening = [4.13, 6.72]
export const sill = [
  [4.13, 0.505],
  [4.4, 0.427],
  [5.12, 0.495],
  [6.24, 0.57],
  [6.72, 1.04],
]
// station, crown, keel, beam/2, upper exponent, waist, upper taper, lower exponent
export const body = [
  [0.61, -0.197, -0.233, 0.018, 1, -0.215, 1, 1],
  [0.96, -0.124, -0.278, 0.103, 1, -0.201, 1, 1],
  [1.32, -0.051, -0.32, 0.194, 1, -0.186, 1, 1],
  [1.81, 0.046, -0.37, 0.293, 0.98, -0.154, 1, 0.98],
  [2.26, 0.142, -0.41, 0.379, 0.98, -0.118, 1, 0.94],
  [2.93, 0.268, -0.448, 0.452, 0.94, -0.068, 1, 0.91],
  [3.36, 0.355, -0.462, 0.475, 0.91, -0.037, 1, 0.85],
  [3.94, 0.471, -0.47, 0.493, 0.82, 0.018, 0.98, 0.79],
  [4.13, 0.505, -0.47, 0.498, 0.8, 0.048, 0.99, 0.76],
  [4.4, 0.61, -0.476, 0.5, 0.75, 0.054, 1, 0.74],
  [5.12, 0.92, -0.488, 0.511, 0.78, 0.065, 1, 0.74],
  [5.78, 1.052, -0.486, 0.516, 0.78, 0.081, 1, 0.72],
  [6.24, 1.058, -0.474, 0.518, 0.77, 0.081, 0.97, 0.72],
  [6.72, 1.04, -0.462, 0.515, 0.78, 0.08, 0.92, 0.72],
  [7.28, 1.005, -0.458, 0.494, 0.83, 0.08, 0.84, 0.71],
  [8.36, 0.91, -0.416, 0.464, 0.88, 0.061, 0.74, 0.72],
  [9.47, 0.794, -0.405, 0.457, 0.92, 0.063, 0.61, 0.72],
  [10.47, 0.685, -0.424, 0.434, 0.96, 0.058, 0.52, 0.7],
  [10.97, 0.666, -0.423, 0.411, 0.98, 0.048, 0.49, 0.69],
  [11.77, 0.594, -0.401, 0.333, 0.92, 0.02, 0.4, 0.7],
  [12.74, 0.473, -0.37, 0.237, 0.93, 0, 0.4, 0.72],
  [13.35, 0.383, -0.308, 0.178, 0.81, 0, 0.5, 0.66],
  [13.94, 0.321, -0.247, 0.097, 0.72, 0, 0.68, 0.65],
]
export const { skin, hull, crownV, keelV, sideV } = loft(body, sill, opening, 1.5)

// Paired D-shaped ducts, the pinched waist at the wing and the increasing
// fullness of the afterburner shrouds. Outer edge and waterlines are read
// independently of the cockpit/spine. Inner lip stands clear of the splitter.
export const duct = [
  // x,inside,outside,top,bottom,D to oval
  [6.08, 0.586, 0.875, 0.202, -0.24, 0],
  [6.43, 0.57, 0.89, 0.241, -0.26, 0.02],
  [6.77, 0.43, 0.897, 0.266, -0.36, 0.15],
  [7.34, 0.234, 0.86, 0.302, -0.427, 0.34],
  [8.28, 0.071, 0.746, 0.346, -0.462, 0.53],
  [9.08, 0.04, 0.69, 0.383, -0.437, 0.63],
  [9.56, 0.022, 0.7, 0.39, -0.44, 0.72],
  [10.65, 0.006, 0.764, 0.406, -0.46, 0.8],
  [11.48, 0.004, 0.773, 0.413, -0.463, 0.92],
  [12.33, 0.008, 0.742, 0.399, -0.436, 0.96],
  [13.03, 0.012, 0.671, 0.355, -0.371, 1],
  [13.73, 0.014, 0.615, 0.311, -0.314, 1],
  [13.94, 0.017, 0.599, 0.293, -0.293, 1],
]
// Span, leading/trailing stations, height. Keep the small
// triangular fillet forward of the 31° leading edge. Basic span 7.696 m.
export const wing = [
  [0.58, 6.41, 10.36, -0.154],
  [0.835, 6.72, 10.35, -0.154],
  [1.24, 7.777, 10.32, -0.154],
  [1.32, 7.82, 10.314, -0.154],
  [2.155, 8.322, 10.267, -0.154],
  [3.1, 8.89, 10.21, -0.154],
  [3.848, 9.34, 10.167, -0.154],
]
export const tail = [
  [0.49, 11.72, 13.334, -0.15],
  [0.79, 11.905, 13.325, -0.169],
  [1.65, 12.46, 13.283, -0.23],
  [2.159, 12.79, 13.257, -0.265],
]
export const fin = [
  [0.296, 10.44, 13.64, 0, 0.093],
  [0.593, 10.45, 13.566, 0, 0.092],
  [0.676, 10.55, 13.54, 0, 0.09],
  [0.72, 10.829, 13.53, 0, 0.089],
  [0.886, 11.092, 13.48, 0, 0.087],
  [1.71, 11.68, 13.27, 0, 0.064],
  [2.56, 12.29, 13.034, 0, 0.038],
  [2.585, 12.319, 13.016, 0, 0.03],
]
// NACA RM L57G29, table II. 65A004 half-ordinates in percent chord.
// Interpolate in sqrt(x/c) at the round nose and close the final 0.009%
// at the trailing edge. The fin retains its independent section.
const ordinates = [
  [0, 0],
  [0.5, 0.311],
  [0.75, 0.378],
  [1.25, 0.481],
  [2.5, 0.656],
  [5, 0.877],
  [7.5, 1.062],
  [10, 1.216],
  [15, 1.463],
  [20, 1.649],
  [25, 1.79],
  [30, 1.894],
  [35, 1.962],
  [40, 1.996],
  [42.5, 2],
  [45, 1.996],
  [50, 1.952],
  [55, 1.867],
  [60, 1.742],
  [65, 1.584],
  [70, 1.4],
  [75, 1.193],
  [80, 0.966],
  [85, 0.728],
  [90, 0.49],
  [95, 0.249],
  [100, 0],
].map(([q, h]) => [Math.sqrt(q / 100), h / 100])

// Northrop, NASA CR-2484 pp. 12–14. The modified 65A004.8 follows the
// 004.8-64 aft cubic from 40% to 66.6% chord (D0=.01t, D1=1.575t),
// then joins a straight 7° wedge with continuous slope and curvature.
const wingNose = ordinates
  .filter(([q]) => q < Math.sqrt(0.4))
  .concat([
    [Math.sqrt(0.4), 0.02],
    [Math.sqrt(0.45), 0.02],
  ])
function wingHalf(q: number) {
  if (q < 0.4) return section(wingNose, Math.sqrt(q))[0] * 1.2
  const d = 1 - q
  const straight = d * Math.tan((3.5 * Math.PI) / 180)
  if (q >= 0.82) return straight
  const cubic = 0.048 * (0.01 + d * (1.575 - d * (7 / 6 + (d * 35) / 216)))
  if (q <= 0.666) return cubic
  const u = (q - 0.666) / (0.82 - 0.666)
  return cubic + (straight - cubic) * u ** 3 * (10 + u * (6 * u - 15))
}

export function foil(rows: number[][], z: number, t: number, side: number) {
  const [le, te, h, w] = section(rows, z)
  const q = (1 - Math.cos(t * Math.PI)) * 0.5
  const chord = te - le
  const x = le + q * chord
  if (rows === fin) return [x, h + side * w * 1.35 * Math.sin(t * Math.PI) * (1 - 0.79 * q)]
  if (rows === tail) return [x, h + side * chord * section(ordinates, Math.sqrt(q))[0]]
  // With the straight part of the NACA (.65) 50 line in the chord
  // plane only the forward cubic remains, dropping 1% at the nose.
  const mean = -0.01 * Math.max(0, 1 - q / 0.391) ** 3
  return [x, h + chord * (mean + side * wingHalf(q))]
}
