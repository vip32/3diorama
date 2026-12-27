import { section } from './geometry'

// USAF, F-105D-31 Standard Aircraft Characteristics, June 1970. Average the
// two outlines on the 570 px drawing, 27.2 px/m aft and 27.17 px/m abeam.
// Use the USAF museum's 34 ft 11 in span. Heights refer to the J75 axis.
export const tip = 5.321
export const tailTip = 2.652
export const finTip = 3.925

// NACA RM SL57I30, Table I and RM SL56E07a, Table I. The D shares the
// single-seat B's thin sections and 3½° anhedral. Intake lips and the
// reversed leading edge ahead of station 80 belong to the duct fairing.
function panel(z: number, le: number, te: number, roll = 1) {
  const ratio = 0.055 - 0.018 * Math.max(0, (z - 2.032) / (tip - 2.032))
  return [z, le, te, (tip - z) * Math.tan((3.5 * Math.PI) / 180), roll * ratio * (te - le) * 0.5]
}

// Semispan, leading and trailing edges, chord plane, maximum half thickness.
export const wing = [
  panel(0.55, 9.43, 13.087),
  panel(0.93, 9.445, 13.19),
  panel(1.462, 9.527, 13.379),
  panel(1.879, 9.976, 13.601),
  panel(2.032, 10.14, 13.7),
  panel(2.58, 10.742, 14.053),
  panel(3.701, 11.97, 14.78),
  panel(4.41, 12.748, 15.236),
  panel(4.945, 13.335, 15.58),
  panel(5.036, 13.443, 15.619),
  panel(5.108, 13.53, 15.47, 0.97),
  panel(5.2, 13.731, 15.148, 0.92),
  panel(5.283, 14.051, 14.839, 0.89),
  panel(5.314, 14.259, 14.61, 0.68),
  panel(tip, 14.36, 14.472, 0.38),
]

// The leading flap, spoilers and short outer aileron follow separate axes.
export const droop = (z: number) => 8.149 + 1.135 * z
export const spoiler = (z: number) => 11.144 + 0.758 * z
export const flap = (z: number) => 11.562 + 0.718 * z
export const rudder = (y: number) => 16.743 + 0.535 * y

// All-moving 17.4 ft horizontal tail. NACA 65A006 to 65A004, no dihedral.
export const tail = [
  [0.48, 16.128, 18.187, -0.46, 0.06],
  [0.82, 16.493, 18.4, -0.46, 0.051],
  [1.315, 17.04, 18.707, -0.46, 0.042],
  [2.023, 17.808, 19.131, -0.46, 0.03],
  [2.433, 18.235, 19.385, -0.46, 0.024],
  [2.541, 18.394, 19.452, -0.46, 0.021],
  [2.604, 18.569, 19.426, -0.46, 0.015],
  [2.64, 18.781, 19.353, -0.46, 0.01],
  [tailTip, 18.964, 19.186, -0.46, 0.003],
]

// Height, leading and trailing edges, half thickness. Original short D fin,
// with rounded cap, long dorsal fillet and no later warning receiver pods.
export const fin = [
  [0.55, 14.02, 17.948, 0.166],
  [0.845, 14.247, 17.976, 0.165],
  [1.021, 14.604, 17.912, 0.138],
  [1.206, 14.936, 17.943, 0.107],
  [1.412, 15.243, 18.045, 0.091],
  [1.59, 15.536, 18.14, 0.078],
  [1.789, 15.868, 18.245, 0.067],
  [2.347, 16.525, 18.549, 0.048],
  [3.085, 17.376, 18.941, 0.034],
  [3.544, 17.899, 19.188, 0.027],
  [3.726, 18.13, 19.286, 0.023],
  [3.835, 18.315, 19.163, 0.019],
  [3.907, 18.505, 18.904, 0.01],
  [finTip, 18.652, 18.769, 0.003],
]

export const ventral = [
  [-1.455, 15.116, 15.284, 0.006],
  [-1.419, 14.957, 15.51, 0.027],
  [-1.342, 14.762, 15.8, 0.037],
  [-1.191, 14.438, 16.371, 0.047],
  [-1.043, 14.187, 16.978, 0.053],
  [-0.921, 14.122, 17.404, 0.057],
  [-0.75, 14.08, 17.594, 0.061],
]

// Normalised NACA 65A006 half ordinates (Table I, NASA 19930086619). Interpolate
// against the square root of the chord fraction for the rounded nose.
const heights = [
  [0, 0],
  [0.005, 0.464],
  [0.0125, 0.718],
  [0.025, 0.981],
  [0.05, 1.313],
  [0.075, 1.591],
  [0.1, 1.824],
  [0.15, 2.194],
  [0.2, 2.474],
  [0.25, 2.687],
  [0.3, 2.842],
  [0.35, 2.945],
  [0.4, 2.996],
  [0.45, 2.992],
  [0.5, 2.925],
  [0.55, 2.793],
  [0.6, 2.602],
  [0.65, 2.364],
  [0.7, 2.087],
  [0.75, 1.775],
  [0.8, 1.437],
  [0.85, 1.083],
  [0.9, 0.727],
  [0.95, 0.37],
  [1, 0],
].map(([x, h]) => [Math.sqrt(x), h / 3])

export function thickness(t: number) {
  return section(heights, Math.sqrt(Math.min(1, Math.max(0, t))))[0]
}

export function wingHeight(x: number, z: number, face: number) {
  const [le, te, datum, half] = section(wing, Math.abs(z))
  return datum + face * half * thickness((x - le) / (te - le))
}
