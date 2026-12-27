import { section, type P } from './geometry'
import { loft } from './loft'

// Central nacelle stations measured on the Lockheed dimensioned plan and
// elevation. Coordinates in metres relative to the nose and thrust line.
// The 41.25-inch beam sits above the nose wheel bay. The crown between
// the hoods is virtual and controls the breadth at the cockpit sill.
// x, crown, keel, half breadth, upper exponent, waist, taper, lower exponent.
export const podSections = [
  [0.063, -0.233, -0.237, 0.002, 1, -0.235, 1, 1],
  [0.081, -0.169, -0.302, 0.064, 1, -0.235, 1, 1],
  [0.125, -0.106, -0.364, 0.114, 1, -0.231, 1, 1],
  [0.214, -0.015, -0.452, 0.174, 1, -0.212, 1, 1],
  [0.342, 0.079, -0.541, 0.226, 0.98, -0.195, 1, 1],
  [0.57, 0.187, -0.63, 0.297, 0.96, -0.177, 1, 1],
  [0.87, 0.292, -0.707, 0.365, 0.94, -0.151, 1, 1],
  [1.32, 0.377, -0.785, 0.425, 0.91, -0.119, 1, 0.94],
  [1.89, 0.428, -0.834, 0.474, 0.83, -0.079, 1, 0.9],
  [2.28, 0.448, -0.861, 0.498, 0.77, -0.047, 1, 0.88],
  [2.53, 0.455, -0.872, 0.507, 0.71, -0.031, 1, 0.86],
  [2.62, 0.481, -0.873, 0.512, 0.67, -0.02, 1, 0.85],
  [2.82, 0.55, -0.875, 0.518, 0.665, 0, 1, 0.85],
  [3.18, 0.623, -0.867, 0.524, 0.67, 0.02, 1, 0.84],
  [3.57, 0.649, -0.824, 0.515, 0.67, 0.035, 1, 0.84],
  [3.92, 0.641, -0.759, 0.496, 0.67, 0.046, 1, 0.85],
  [4.23, 0.596, -0.699, 0.468, 0.69, 0.052, 1, 0.88],
  [4.52, 0.536, -0.628, 0.437, 0.7, 0.07, 1, 0.89],
  [4.73, 0.461, -0.554, 0.405, 0.74, 0.07, 1, 0.9],
  [4.91, 0.388, -0.495, 0.375, 0.77, 0.06, 1, 0.91],
  [5.24, 0.218, -0.39, 0.304, 0.79, 0.0, 1, 0.92],
  [5.59, 0.036, -0.289, 0.187, 0.82, -0.116, 1, 0.92],
  [5.83, -0.092, -0.206, 0.081, 0.85, -0.149, 1, 0.95],
  [5.96, -0.152, -0.157, 0.005, 0.93, -0.154, 1, 1],
]
const sill = [
  [2.53, 0.455],
  [2.65, 0.442],
  [2.98, 0.433],
  [3.2, 0.432],
  [3.91, 0.434],
  [4.32, 0.437],
  [4.61, 0.452],
  [4.73, 0.461],
]
const crown = [
  [2.53, 0.455],
  [2.84, 0.611],
  [3.2, 0.792],
  [3.33, 0.845],
  [3.46, 0.866],
  [3.67, 0.855],
  [3.91, 0.813],
  [4.15, 0.748],
  [4.4, 0.654],
  [4.61, 0.546],
  [4.73, 0.461],
]
export const front = 2.53
export const back = 4.73
export const { hull, skin, sideV, crownV, keelV } = loft(podSections, sill, [front, back], 1.19)

// The J's flat, armoured screen tapers towards the roof. Behind the
// windscreen a straight roll-down window meets the arch of the roof hatch.
// v=0 at the port canopy rail, 0.5 at the crown, 1 at starboard.
export function pane(x: number, v: number): P {
  const low = section(sill, x)[0]
  const half = skin(x, low)
  const top = section(crown, x)[0]
  const q = Math.min(v, 1 - v)
  const side = 0.246
  const t = Math.min(q / side, 1)
  const u = Math.max(0, (q - side) / (0.5 - side))
  const arch = Math.min(1, Math.max(0, (x - 3.2) / 0.147))
  const width = Math.min(half, 0.203 - (x - 2.53) * 0.073)
  const frontY = low + t * (top - low)
  const frontZ = q < side ? half + (width - half) * t : width * (1 - u)
  const bend = Math.max(0, Math.min(1, (x - 3.91) / 0.5))
  const drop = (0.44 + 0.16 * bend) * (top - low)
  const roofWidth = half * (0.814 - 0.144 * bend)
  const archedY = q < side ? low + t * (top - low - drop) : top - drop * (1 - Math.sin((u * Math.PI) / 2))
  const archedZ = q < side ? half + (roofWidth - half) * t : roofWidth * Math.cos((u * Math.PI) / 2)
  return [x, frontY + (archedY - frontY) * arch, (v > 0.5 ? -1 : 1) * (frontZ + (archedZ - frontZ) * arch)]
}
