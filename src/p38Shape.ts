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
  [2.62, 0.454, -0.873, 0.512, 0.83, -0.02, 1, 0.85],
  [2.82, 0.448, -0.875, 0.518, 0.91, 0, 1, 0.85],
  [3.2, 0.449, -0.867, 0.524, 1, 0.02, 1, 0.84],
  [3.57, 0.452, -0.824, 0.515, 1, 0.035, 1, 0.84],
  [3.91, 0.475, -0.759, 0.496, 1, 0.046, 1, 0.85],
  [4.23, 0.477, -0.699, 0.468, 0.96, 0.052, 1, 0.88],
  [4.52, 0.465, -0.628, 0.437, 0.9, 0.07, 1, 0.89],
  [4.73, 0.461, -0.554, 0.405, 0.8, 0.07, 1, 0.9],
  [4.91, 0.388, -0.495, 0.375, 0.77, 0.06, 1, 0.91],
  [5.24, 0.218, -0.39, 0.304, 0.79, 0.0, 1, 0.92],
  [5.59, 0.036, -0.289, 0.187, 0.82, -0.116, 1, 0.92],
  [5.83, -0.092, -0.206, 0.081, 0.85, -0.149, 1, 0.95],
  [5.96, -0.152, -0.157, 0.005, 0.93, -0.154, 1, 1],
]

// The roll-down lights run between the bows at Lockheed stations 126
// and 154. The sill dives below the nose decking to the window channels.
export const front = 2.53,
  bow = 3.2,
  hinge = 3.91,
  back = 4.73
const sillY = 0.285,
  sillZ = 0.412
const screenY = 0.796,
  hingeY = 0.818
const sill = [
  [front, 0.455],
  [2.62, 0.405],
  [2.82, 0.326],
  [bow, sillY],
  [hinge, sillY],
  [4.23, 0.295],
  [4.52, 0.349],
  [4.65, 0.408],
  [back, 0.461],
]
const crown = [
  [bow, screenY],
  [3.35, 0.836],
  [3.52, 0.849],
  [3.69, 0.842],
  [hinge, hingeY],
  [4.15, 0.757],
  [4.4, 0.659],
  [4.61, 0.546],
  [back, 0.461],
]
export const { hull, skin, sideV, crownV, keelV } = loft(podSections, sill, [front, back], 1.19)

// Concentrate rings at both tight returns of the sill. The nacelle and
// the glazing must sample the same curves or the lip cuts across the glass.
export const windshieldX = (t: number) => front + (bow - front) * t ** 2
export const quarterX = (t: number) => back - (back - hinge) * (1 - t) ** 2

// v runs port sill to starboard sill. A side window has a shallow
// transverse radius but slides in parallel guides. Its straight upper
// channel is independent of the two converging windscreen posts.
export const channel = 0.25,
  screenEdge = 0.375
const railY = 0.67,
  railZ = 0.28
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function pane(x: number, v: number): P {
  const low = section(sill, x)[0]
  const half = skin(x, low)
  const q = Math.min(v, 1 - v)
  const point = (y: number, z: number): P => [x, y, v > 0.5 ? -z : z]
  const side = Math.min(1, q / channel)
  const roof = Math.max(0, (q - channel) / (0.5 - channel))

  // Common bow section. The cheek turns under the armoured flat at
  // screenEdge, well above the intersection with the horizontal rail.
  const height = mix(sillY, railY, side)
  const width = mix(sillZ, railZ, side) + 0.06 * side * (1 - side)
  const shoulder = Math.max(0, 1 - 2 * roof) ** 2
  const span = width * (1 - roof)
  if (x <= bow) {
    const t = (x - front) / (bow - front)
    const top = mix(sill[0][1], screenY, t)
    const edge = Math.min(half * 0.96, mix(0.181, railZ / 2, t))
    if (q >= screenEdge) return point(top, (edge * (0.5 - q)) / (0.5 - screenEdge))
    const head = height + (screenY - railY) * (1 - shoulder)
    return point(
      mix(low, top, (head - sillY) / (screenY - sillY)),
      mix(edge, half, (span - railZ / 2) / (sillZ - railZ / 2)),
    )
  }

  // The hatch rounds out above the pilot. Only the crown transitions
  // from the flat header. The fixed radio cover closes in an oval aft.
  const top = section(crown, x)[0]
  const t = Math.min(1, (x - bow) / 0.27)
  const roundness = t * (2 - t)
  const rise = 1 - mix(shoulder, (1 - roof) ** 2, roundness)
  const z = span + 0.11 * roof * (1 - roof) * (1 - 2 * roof) * roundness
  if (x <= hinge) {
    // Take up the last millimetres of shell curvature inside the sill seal.
    return point(height + (top - railY) * rise, z + (half - sillZ) * (1 - side) ** 8)
  }
  const aft = (x - hinge) / (back - hinge)
  const round = aft * (2 - aft)
  const h = height + (hingeY - railY) * rise
  return point(
    mix(low, top, mix((h - sillY) / (hingeY - sillY), Math.sin(Math.PI * q), round)),
    half * mix(z / sillZ, Math.cos(Math.PI * q), round),
  )
}
