import { MathUtils } from 'three'
import { section, type P } from './geometry'

const { PI, cos, sin, sqrt, abs, sign } = Math
const { lerp: mix } = MathUtils

// FM 101-20 Fig 1-4, page imaged at 1800 px high. The nose and mast
// are x=334 and 582, 14 ft 4 in apart. The skid datum is y=1375.
// Top and side views independently scaled to the specified track and span.
// X, keel, lower longeron half breadth, sill/shoulder Y, corner exponent.
const pan = [
  [0.138, 1.012, 0.206, 1.162, 1],
  [0.245, 0.963, 0.257, 1.171, 0.91],
  [0.464, 0.876, 0.331, 1.221, 0.83],
  [0.697, 0.792, 0.374, 1.269, 0.73],
  [0.87, 0.747, 0.391, 1.306, 0.66],
  [1.207, 0.662, 0.417, 1.385, 0.58],
  [1.541, 0.581, 0.441, 1.466, 0.55],
  [1.938, 0.511, 0.453, 1.555, 0.525],
  [2.12, 0.477, 0.457, 1.59, 0.52],
  [2.54, 0.445, 0.46, 1.645, 0.52],
  [3.104, 0.438, 0.456, 1.737, 0.51],
  [3.26, 0.436, 0.456, 1.793, 0.51],
  [3.598, 0.434, 0.457, 2.034, 0.51],
  [4.1, 0.43, 0.461, 1.987, 0.53],
  [4.793, 0.426, 0.471, 1.79, 0.545],
  [5.465, 0.425, 0.467, 1.457, 0.643],
  [5.932, 0.426, 0.443, 1.128, 0.823],
  [6.339, 0.43, 0.397, 0.919, 1],
]
export const front = pan[0][0]
export const bow = 0.87
export const aft = 3.598
export const join = pan.at(-1)![0]
export function belly(x: number, s: number, t: number): P {
  const [low, w, shoulder, round] = section(pan, x)
  const a = (PI * t) / 2
  return [x, shoulder - (shoulder - low) * cos(a) ** round, s * w * sin(a) ** round]
}

// Interpolate the height of the canopy along its centreline. The cockpit
// openings end on the same station curves as the forward and aft decks.
const roof = [
  [front, 1.314],
  [0.284, 1.387],
  [0.507, 1.499],
  [0.689, 1.597],
  [1.323, 2.053],
  [1.593, 2.199],
  [1.829, 2.254],
  [2.25, 2.323],
  [2.888, 2.395],
  [3.29, 2.406],
  [aft, 2.381],
  [3.95, 2.29],
  [4.63, 2.22],
  [5.4, 1.992],
  [5.89, 1.768],
  [6.128, 1.66],
  [join, 1.408],
]
const sectionTop = [
  // Section fraction, width relative to sill, height. Flat windshield
  // with curved side doors which actually bulge beyond the 36 in waist.
  [0, 0, 1],
  [0.305, 0.453, 0.994],
  [0.354, 0.526, 0.987],
  [0.5, 0.765, 0.9],
  [0.633, 0.922, 0.727],
  [0.77, 1.036, 0.45],
  [0.868, 1.056, 0.265],
  [1, 1, 0],
]
function arch(base: number, t: number, s: number): P {
  const [w, h] = section(sectionTop, t)
  const [, y, z] = belly(base, s, 1)
  const top = section(
    [
      [bow, 0.689],
      [2.12, 1.78],
      [3.22, 2.926],
      [aft, aft],
    ],
    base,
  )[0]
  return [mix(base, top, h), mix(y, section(roof, top)[0], h), z * w]
}

export function pane(u: number, v: number): P {
  const a = 2 * v - 1
  return arch(mix(bow, aft, u), abs(a), sign(a))
}

export function deck(x: number, s: number, t: number): P {
  const [, y, z] = belly(x, s, 1)
  const a = (t * PI) / 2
  const [w, h] = section(sectionTop, t)
  if (x <= bow) {
    const rail = arch(bow, t, s)
    const b = (x - front) / (bow - front)
    const k = 1 - (1 - b) ** 1.85
    // Glare shield runs tangent to the front glazing all round the rim.
    return [
      mix(front, rail[0], b),
      mix(y, section(roof, mix(front, 0.689, b))[0], mix(cos(a), h, k)),
      z * mix(sin(a), w, k),
    ]
  }
  const [high] = section(roof, x)
  const k = ((join - x) / (join - aft)) ** 2
  return [x, mix(y, high, mix(cos(a), h, k)), z * mix(sin(a), w, k)]
}

// NASA TM 102280 Appendix B (NTRS 19910004960). One full section,
// varying continuously from a 30%-thick NACA root to a 24% tip.
export function foil(u: number) {
  return 5 * (0.2969 * sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4)
}
export const tip = 1.5748
export function wingSurface(z: number, u: number, upper: boolean): P {
  const k = MathUtils.clamp((abs(z) - 0.457) / (tip - 0.457), 0, 1)
  const c = mix(2.89, 2.04, k) * 0.3048
  const a = (14 * PI) / 180
  const h = (upper ? 1 : -1) * foil(u) * mix(0.3, 0.24, k) * c
  const x = 3.92 + (abs(z) - 0.457) * Math.tan((15.2 * PI) / 180)
  return [x + c * u * cos(a) + h * sin(a), 1.24 + (0.5 - u) * c * sin(a) + h * cos(a), z]
}
