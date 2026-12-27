import { loft } from './loft'

// The C's short DB 601 A cowling and full-depth mainwheel bay.
// Calibrated against the C three-view (about 65 px/m) and the separate
// engine profile in the Eduard C/D stencil drawing. The chin bath has
// its own open intake and exit and is not included in the keel line.
export const shaft = 2.3
export const front = 1.367
export const rear = 5.534
export const sheetLength = 5.62
export const sheetDepth = 2.13
export const bf110Prop = { x: 1.23, radius: 1.55, blades: 3, yellowTips: false }

// x, crown, keel, half-width, upper exponent, waist, taper, lower exponent.
const stations = [
  [front, 0.348, -0.348, 0.348, 1, 0, 1, 1],
  [1.451, 0.392, -0.387, 0.379, 0.972, -0.027, 1, 0.96],
  [1.617, 0.46, -0.43, 0.416, 0.94, -0.057, 1, 0.91],
  [1.81, 0.514, -0.46, 0.436, 0.916, -0.083, 0.98, 0.89],
  [2.023, 0.545, -0.464, 0.444, 0.91, -0.1, 0.974, 0.868],
  [2.32, 0.575, -0.496, 0.449, 0.89, -0.106, 0.975, 0.829],
  [2.532, 0.581, -0.564, 0.452, 0.89, -0.112, 0.973, 0.825],
  [2.729, 0.581, -0.653, 0.456, 0.907, -0.114, 0.972, 0.837],
  [2.96, 0.577, -0.702, 0.469, 0.91, -0.123, 0.962, 0.899],
  [3.132, 0.569, -0.723, 0.479, 0.92, -0.133, 0.95, 0.922],
  [3.409, 0.543, -0.739, 0.489, 0.956, -0.145, 0.947, 0.903],
  [3.744, 0.476, -0.748, 0.502, 0.972, -0.151, 0.9, 0.912],
  [3.92, 0.407, -0.75, 0.49, 1, -0.145, 0.87, 0.91],
  [4.215, 0.317, -0.74, 0.462, 1, -0.151, 0.808, 0.91],
  [4.512, 0.251, -0.724, 0.441, 1, -0.164, 0.785, 0.922],
  [4.795, 0.178, -0.668, 0.412, 1, -0.176, 0.742, 0.947],
  [4.926, 0.138, -0.615, 0.389, 1, -0.18, 0.727, 0.968],
  [5.054, 0.068, -0.538, 0.345, 1, -0.182, 0.721, 1],
  [5.216, -0.04, -0.404, 0.269, 1, -0.186, 0.76, 1],
  [5.332, -0.055, -0.266, 0.166, 1, -0.149, 0.807, 1],
  [5.451, -0.063, -0.144, 0.091, 1, -0.108, 0.935, 1],
  [rear, -0.071, -0.084, 0.006, 1, -0.078, 0.99, 1],
]
export const { hull, crownV, keelV, sideV, skin } = loft(stations, [], [], 1.005)

// Seam of the split doors, with the turn at the rear of the wheel pocket.
// Parameter along each half of the section, zero at the crown.
export const doorFront = 2.978
export const doorBack = 4.888
export function doorV(x: number) {
  const corner = Math.max(0, (x - 4.474) / (doorBack - 4.474))
  return 0.685 + 0.315 * (1 - Math.sqrt(Math.max(0, 1 - corner * corner)))
}
