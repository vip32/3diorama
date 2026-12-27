import { section, type P } from './geometry'

// USAF Standard Aircraft Characteristics, F-105D, June 1970.
// On the 570 px profile the pitot is at (17,849), the nozzle at (551,841).
// Use the exhaust axis at y=841 as the datum, with 27.2 px per metre.
export const length = 19.634
export const joint = 18.257
export const opening = [4.88, 7.33]
// FH-217 and 58-1173 show a short, almost rectangular blast trough
// about level with the buzz number on the port side.
export const muzzle = { front: 2.85, rear: 3.405, y: -0.212, half: 0.065 }
const rails = [
  [4.88, 0.603],
  [5.26, 0.604],
  [6.067, 0.61],
  [7.03, 0.623],
  [7.33, 0.655],
]
export const sill = (x: number) => section(rails, x)[0]

// x, crown, keel, half beam, upper exponent, waist, upper taper, lower exponent.
// The radome sits below the jet axis. The nearly round section narrows at
// the wing, then expands around the J75 before the tailpipe fairing.
export const body = [
  [1.0, -0.245, -0.336, 0.043, 1, -0.2905, 1, 1],
  [1.15, -0.194, -0.385, 0.094, 1, -0.29, 1, 1],
  [1.59, -0.046, -0.518, 0.229, 1, -0.282, 1, 1],
  [2.12, 0.105, -0.637, 0.357, 1, -0.266, 1, 1],
  [2.61, 0.217, -0.727, 0.458, 1, -0.255, 1, 1],
  [3.42, 0.389, -0.816, 0.555, 1, -0.213, 0.992, 0.98],
  [4.14, 0.506, -0.877, 0.617, 0.978, -0.18, 0.965, 0.954],
  [4.88, 0.639, -0.917, 0.651, 0.98, -0.13, 0.891, 0.932],
  [5.32, 0.858, -0.944, 0.664, 1, -0.104, 0.778, 0.913],
  [5.96, 1.168, -0.958, 0.671, 1.07, -0.082, 0.623, 0.897],
  [6.24, 1.249, -0.968, 0.674, 1.08, -0.07, 0.618, 0.892],
  [6.62, 1.273, -0.979, 0.678, 1.08, -0.069, 0.613, 0.89],
  [7.2, 1.267, -0.99, 0.681, 1.08, -0.07, 0.618, 0.887],
  [7.55, 1.26, -0.997, 0.68, 1.083, -0.072, 0.614, 0.879],
  [8.52, 1.23, -1.032, 0.667, 1.12, -0.065, 0.621, 0.883],
  [9.18, 1.204, -1.045, 0.659, 1.16, -0.06, 0.659, 0.893],
  [10.5, 1.133, -1.048, 0.655, 1.185, -0.036, 0.693, 0.908],
  [11.77, 1.039, -1.045, 0.692, 1.12, -0.016, 0.811, 0.93],
  [12.42, 1.006, -1.042, 0.739, 1.068, 0, 0.919, 0.96],
  [13.35, 1.01, -1.037, 0.8, 1.006, 0, 0.998, 0.995],
  [14.44, 1.018, -1.023, 0.839, 1, 0, 1, 1],
  [15.39, 0.994, -1.002, 0.846, 1, 0, 1, 1],
  [16.14, 0.959, -0.966, 0.84, 1, 0, 1, 1],
  [17.075, 0.89, -0.887, 0.814, 1, 0, 1, 1],
  [17.92, 0.785, -0.78, 0.765, 1, 0, 1, 1],
  [18.63, 0.669, -0.669, 0.662, 1, 0, 1, 1],
  [19.634, 0.463, -0.463, 0.463, 1, 0, 1, 1],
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
export function shell(x: number, v: number, s: number, open: boolean): P {
  const start = open ? angle(x, sill(x)) : 0
  const p = at(x, start + (PI - start) * v, s)
  if (s > 0 && x > muzzle.front && x < muzzle.rear) {
    // Press the channel into the actual skin. The trough gets deeper
    // towards the aft wall and leaves the painted fastener rows flush.
    const u = (x - muzzle.front) / (muzzle.rear - muzzle.front)
    const lip = Math.max(0, 1 - (abs(p[1] - muzzle.y) / muzzle.half) ** 4)
    p[2] -= 0.071 * lip * Math.min(u, (1 - u) * 11)
  }
  return p
}
