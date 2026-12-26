import { section } from './geometry'
import { loft } from './loft'

// Mk I three-view (Wikimedia Commons, CC0), 1658 x 1260. At 98.3 px/m the
// side elevation has its thrust line at row 942 and rudder at column 965.
// All stations are metres aft of the Rotol spinner. See README for sources.
export const length = 9.576
export const span = 6.096 // semi-span
export const guns = [1.89, 2.06, 2.24, 2.42]

// Crown, keel, half breadth, upper exponent, widest waterline, spine taper,
// lower exponent. Slab sides below the longerons, rounded Merlin cowling,
// then the narrow stringered turtledeck behind the sliding canopy.
export const body = [
  [0.51, 0.304, -0.304, 0.305, 1, 0, 1, 1],
  [0.6, 0.337, -0.36, 0.338, 0.97, 0, 1, 0.99],
  [0.78, 0.385, -0.485, 0.387, 0.88, 0.01, 0.98, 0.99],
  [1.04, 0.425, -0.615, 0.42, 0.8, 0.006, 0.96, 0.94],
  [1.4, 0.457, -0.724, 0.455, 0.79, 0, 0.93, 0.91],
  [1.9, 0.474, -0.807, 0.48, 0.8, -0.014, 0.92, 0.85],
  [2.4, 0.494, -0.757, 0.503, 0.86, -0.025, 0.91, 0.81],
  [2.98, 0.525, -0.754, 0.515, 0.93, -0.04, 0.92, 0.78],
  [3.25, 0.581, -0.783, 0.517, 0.93, -0.05, 0.94, 0.76],
  [3.72, 0.616, -0.83, 0.509, 0.93, -0.058, 0.87, 0.75],
  [4.18, 0.675, -0.846, 0.492, 0.96, -0.06, 0.79, 0.75],
  [4.42, 0.735, -0.867, 0.481, 0.97, -0.065, 0.74, 0.75],
  [4.64, 0.772, -0.856, 0.469, 0.98, -0.066, 0.69, 0.75],
  [4.94, 0.723, -0.847, 0.445, 0.97, -0.075, 0.68, 0.76],
  [5.4, 0.628, -0.822, 0.407, 0.96, -0.087, 0.66, 0.78],
  [6.1, 0.468, -0.776, 0.347, 0.95, -0.116, 0.65, 0.8],
  [6.9, 0.319, -0.708, 0.273, 0.94, -0.137, 0.7, 0.82],
  [7.6, 0.224, -0.642, 0.202, 0.94, -0.148, 0.78, 0.85],
  [8.14, 0.18, -0.59, 0.149, 0.96, -0.166, 0.82, 0.92],
  [8.57, 0.143, -0.535, 0.102, 0.98, -0.17, 0.89, 0.97],
  [8.89, 0.099, -0.476, 0.061, 1, -0.18, 1, 1],
]
export const sill = [
  [2.98, 0.525],
  [3.07, 0.456],
  [3.25, 0.408],
  [4.18, 0.39],
  [4.64, 0.386],
]
export const opening = [2.98, 4.64]
export const { hull, skin, sideV, bodyV, crownV, keelV } = loft(body, sill, opening, 1.3)

// Span station, leading edge, trailing edge, datum, half thickness.
// Level centre section. Outer panel dihedral 3°30', sweep at LE ~5°.
// Thickness/chord falls from 19% at the root to 12.2% near the tip.
export const wing = [
  [0, 2.073, 4.59, -0.615, 0.239],
  [0.74, 2.073, 4.59, -0.615, 0.239],
  [1.43, 2.073, 4.485, -0.615, 0.229],
  [1.6, 2.089, 4.456, -0.605, 0.221],
  [2.5, 2.172, 4.303, -0.55, 0.181],
  [3.24, 2.241, 4.177, -0.504, 0.152],
  [4.4, 2.348, 3.98, -0.433, 0.111],
  [5.14, 2.417, 3.854, -0.388, 0.091],
  [5.59, 2.459, 3.728, -0.361, 0.0775],
  [5.8, 2.535, 3.612, -0.348, 0.064],
  [5.99, 2.71, 3.426, -0.336, 0.043],
  [6.07, 2.864, 3.264, -0.331, 0.025],
  [span, 3.052, 3.052, -0.329, 0],
]

// Small reflex at the trailing edge. Clark YH ordinates (UIUC database),
// interpolated in sqrt(x) through the nose. Keep camber relative to the
// straight chord while scaling thickness for Hawker's modified section.
const yh = [
  [0, 0.041, 0.041],
  [0.025, 0.068, 0.0185],
  [0.05, 0.081, 0.012],
  [0.075, 0.09, 0.007],
  [0.1, 0.098, 0.0045],
  [0.15, 0.108, 0],
  [0.2, 0.113, 0],
  [0.3, 0.119, 0],
  [0.4, 0.1145, 0],
  [0.5, 0.105, 0],
  [0.6, 0.091, 0],
  [0.7, 0.0755, 0],
  [0.8, 0.056, 0.004],
  [0.9, 0.037, 0.01],
  [0.95, 0.0285, 0.0137],
  [1, 0.0205, 0.0205],
].map(([x, high, low]) => [Math.sqrt(x), (high + low) / 2 - (0.041 - 0.0205 * x), (high - low) / 0.119])

export function wingPoint(t: number, z: number, face: number) {
  const [le, te, mid, h] = section(wing, z)
  const [camber, thickness] = section(yh, Math.sqrt(t))
  const chord = te - le
  const y = mid - 0.048 + (camber - (t - 0.25) * Math.tan(Math.PI / 90)) * chord + face * thickness * h
  return [le + chord * t, y]
}

// Balanced elevators and the characteristic notch either side of the rudder.
export const tail = [
  [0, 7.88, 8.69, 0.087, 0.067],
  [0.11, 7.884, 8.69, 0.087, 0.067],
  [0.16, 7.893, 8.78, 0.087, 0.067],
  [0.38, 7.932, 9.135, 0.087, 0.066],
  [0.8, 8.009, 9.09, 0.087, 0.062],
  [1.28, 8.098, 9.012, 0.087, 0.055],
  [1.46, 8.17, 8.93, 0.087, 0.046],
  [1.59, 8.32, 8.78, 0.087, 0.031],
  [1.64, 8.445, 8.662, 0.087, 0.017],
  [1.652, 8.55, 8.55, 0.087, 0],
]
// The lower horn of the rudder lines up with the ventral anti-spin strake.
export const fin = [
  [-0.598, 8.868, 8.877, 0, 0.008],
  [-0.55, 8.852, 9.07, 0, 0.043],
  [-0.47, 8.852, 9.327, 0, 0.058],
  [-0.365, 8.852, 9.492, 0, 0.064],
  [-0.19, 8.852, 9.567, 0, 0.065],
  [0.04, 8.852, 9.576, 0, 0.066],
  [0.092, 8.515, 9.576, 0, 0.069],
  [0.136, 8.216, 9.576, 0, 0.071],
  [0.165, 7.995, 9.576, 0, 0.08],
  [0.208, 7.675, 9.576, 0, 0.087],
  [0.37, 7.775, 9.569, 0, 0.09],
  [0.62, 7.95, 9.552, 0, 0.084],
  [0.85, 8.125, 9.5, 0, 0.075],
  [1.06, 8.323, 9.415, 0, 0.065],
  [1.21, 8.514, 9.298, 0, 0.052],
  [1.3, 8.664, 9.164, 0, 0.038],
  [1.329, 8.76, 9.061, 0, 0.025],
  [1.34, 8.903, 8.903, 0, 0],
]
