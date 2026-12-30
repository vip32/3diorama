import { section, type P } from './geometry'

// NAVAIR 00-110AF8-5 (July 1967), p. 4. WL 100 is y=0. Rescale the
// three-view separately in profile (96.45 px/m along x, 105.4 px/m up)
// and plan (89.8 px/m across the span) on the 2200 px drawing.
export const length = 16.606
export const opening = [1.212, 3.994]
// Gun fairing start and centre height on each cheek.
export const guns = [
  [2.8, -0.413],
  [2.98, -0.181],
]
// NAVWEPS 01-45HHD-1, Fig. 1-2 and Catapult Provisions. The pin
// locations are estimates. The aft socket sits to port of the hook.
export const sockets = [
  { name: 'Catapult pin', x: 5.593, z: 0 },
  { name: 'Holdback pin', x: 11.449, z: 0.238 },
]
const rails = [
  [1.212, 0.245],
  [1.56, 0.26],
  [2.143, 0.311],
  [2.24, 0.322],
  [3.1, 0.425],
  [3.73, 0.491],
  [3.994, 0.514],
]
export const sill = (x: number) => section(rails, x)[0]

// x, crown, keel, half beam, top exponent, waist, upper taper, lower exponent.
// The broad, shallow intake becomes a deep slab-sided fuselage at the
// cannon bays. The keel rises sharply aft of the speed brake and hook bay.
export const body = [
  [1.055, 0.33, -0.608, 0.446, 0.94, -0.122, 0.87, 0.91],
  [1.212, 0.365, -0.63, 0.464, 0.89, -0.128, 0.88, 0.86],
  [1.56, 0.526, -0.66, 0.483, 0.87, -0.135, 0.846, 0.82],
  [1.95, 0.708, -0.679, 0.51, 0.86, -0.137, 0.764, 0.78],
  [2.26, 0.842, -0.685, 0.538, 0.84, -0.141, 0.74, 0.746],
  [2.65, 0.91, -0.693, 0.565, 0.82, -0.143, 0.74, 0.724],
  [3.1, 0.955, -0.7, 0.591, 0.81, -0.135, 0.74, 0.693],
  [3.54, 0.947, -0.701, 0.63, 0.801, -0.115, 0.815, 0.684],
  [3.994, 0.935, -0.705, 0.675, 0.803, -0.105, 0.897, 0.679],
  [4.85, 0.927, -0.702, 0.702, 0.8, -0.102, 0.892, 0.66],
  [5.82, 0.925, -0.694, 0.719, 0.797, -0.091, 0.909, 0.66],
  [6.38, 0.912, -0.692, 0.727, 0.791, -0.076, 0.944, 0.66],
  [7.28, 0.884, -0.691, 0.731, 0.747, -0.071, 0.978, 0.674],
  [8.36, 0.849, -0.688, 0.732, 0.728, -0.05, 0.992, 0.699],
  [9.56, 0.847, -0.685, 0.743, 0.728, -0.042, 0.996, 0.735],
  [10.47, 0.847, -0.682, 0.777, 0.747, -0.034, 1, 0.762],
  [10.84, 0.85, -0.677, 0.78, 0.793, -0.015, 1, 0.8],
  [11.378, 0.869, -0.629, 0.769, 0.861, 0.035, 1, 0.863],
  [12.69, 0.881, -0.522, 0.715, 0.956, 0.139, 1, 0.959],
  [13.68, 0.846, -0.448, 0.647, 0.99, 0.198, 1, 0.99],
  [14.55, 0.786, -0.381, 0.584, 1, 0.2025, 1, 1],
  [15.33, 0.75, -0.318, 0.534, 1, 0.216, 1, 1],
  [15.56, 0.738, -0.305, 0.5215, 1, 0.2165, 1, 1],
  [16.01, 0.703, -0.276, 0.4895, 1, 0.2135, 1, 1],
]
const { sin, cos, acos, abs, sign, PI } = Math
function at(x: number, theta: number, s: number): P {
  const [top, bottom, width, k, waist, taper, low] = section(body, x)
  const c = cos(theta),
    h = sin(theta)
  const high = c >= 0
  const p = high ? k : low
  const v = abs(c) ** p
  return [
    x,
    waist + ((high ? top : bottom) - waist) * v,
    s * width * sign(h) * abs(h) ** p * (high ? 1 - (1 - taper) * v : 1),
  ]
}
function angle(x: number, y: number) {
  const [top, bottom, , k, waist, , low] = section(body, x)
  return y >= waist
    ? acos(Math.min(1, (y - waist) / (top - waist)) ** (1 / k))
    : acos(-(Math.min(1, (waist - y) / (waist - bottom)) ** (1 / low)))
}
export function hull(x: number, v: number, s: number): P {
  return at(x, PI * v, s)
}
export function skin(x: number, y: number) {
  return at(x, angle(x, y), 1)[2]
}
export function canopy(x: number, v: number): P {
  return at(x, angle(x, sill(x)) * (2 * v - 1), 1)
}
export function belly(x: number, z: number) {
  const [, bottom, width, , waist, , low] = section(body, x)
  return waist + (bottom - waist) * (1 - (abs(z) / width) ** (2 / low)) ** (low / 2)
}
export function shell(x: number, v: number, s: number, open: boolean): P {
  const start = open ? angle(x, sill(x)) : 0
  const p = at(x, start + (PI - start) * v, s)
  // Carry the underlying skin behind the new cheek and belly recesses.
  if (open) {
    for (const [front, cy] of guns) {
      const d = ((x - front - 0.191) / 0.145) ** 2 + ((p[1] - cy) / 0.044) ** 2
      p[2] -= s * 0.027 * Math.min(1, Math.max(0, 1.32 - d))
    }
  } else if (p[1] < -0.5) {
    for (const socket of sockets) {
      const d = ((x - socket.x) / 0.123) ** 4 + ((p[2] - socket.z) / 0.068) ** 4
      p[1] += 0.05 * Math.min(1, Math.max(0, 1.55 - d))
    }
  }
  return p
}
