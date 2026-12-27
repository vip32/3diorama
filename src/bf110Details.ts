import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { back, front, sillY, sillZ, skin } from './bf110Shape'
import { rlm70 } from './bf110Paint'

const sides = [1, -1]
export const pilotX = 2.595
export const operatorX = 4.018
// The narrow flat windscreen flares out into the pilot's two opening
// roof panels. The last three panes taper back down to the MG 15 socket.
const roof = [
  [front, 0.84, 0.0],
  [1.745, 0.886, 0.152],
  [1.917, 1.016, 0.172],
  [2.12, 1.092, 0.194],
  [2.405, 1.118, 0.211],
  [2.871, 1.131, 0.217],
  [3.636, 1.135, 0.22],
  [4.25, 1.131, 0.217],
  [4.368, 1.111, 0.182],
  [4.782, 1.076, 0.164],
  [4.866, 1.059, 0.121],
  [5.016, 0.997, 0.053],
  [back, 0.963, 0],
]
// Parameter runs from the port rail to the starboard rail. Separate
// changes of slope at the shoulder and overhead longeron keep the facets.
export function pane(x: number, v: number): P {
  x = T.MathUtils.clamp(x, front, back)
  const [cap, topWidth] = section(roof, x)
  const edge = sillY(x),
    width = sillZ(x)
  const t = Math.min(v, 1 - v),
    side = v < 0.5 ? 1 : -1
  const shoulder = width * 0.81 + Math.min(width, topWidth) * 0.06
  const height = Math.max(0, cap - edge)
  const y =
    edge +
    height *
      (t < 0.22
        ? (t / 0.22) * 0.697
        : t < 0.32
          ? 0.697 + (t - 0.22) * 2.89
          : 0.986 + ((t - 0.32) * 0.014) / 0.18)
  const z =
    t < 0.22
      ? width + ((shoulder - width) * t) / 0.22
      : t < 0.32
        ? shoulder + (topWidth - shoulder) * (t - 0.22) * 10
        : (topWidth * (0.5 - t)) / 0.18
  return [x, y, z * side]
}

function hood(root: T.Group, kit: FlightKit) {
  const glass = new T.MeshPhysicalMaterial({
    color: '#a1bbb9',
    roughness: 0.069,
    metalness: 0.18,
    transparent: true,
    opacity: 0.158,
    clearcoat: 1,
    depthWrite: false,
  })
  const { mesh } = workshop(root)
  mesh(
    grid(202, 50, (u, v) => [...pane(front + (back - front) * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  canopyFrames(root, kit, pane, (bar) => {
    for (const s of sides) {
      const onSide = (t: number) => (s > 0 ? t : 1 - t)
      const length = (a: number, b: number, v: number, r: number) =>
        bar((u) => [a + (b - a) * u, onSide(v)], r)
      length(front + 0.001, back - 0.001, 0.0, 0.016)
      length(2.108, 4.256, 0.22, 0.012)
      length(1.746, 4.26, 0.32, 0.012)
      length(4.333, 4.84, 0.32, 0.01)
      bar((u) => [1.751 + 0.349 * u, onSide(0.318 - 0.303 * u)], 0.016)
      bar((u) => [4.246 + 0.59 * u, onSide(0.31 * (1 - u))], 0.014)
      bar((u) => [4.313 + 0.155 * u, onSide(0.304 * (1 - u))], 0.012)
      for (const x of [2.52, 3.167, 3.445, 3.982]) {
        bar((u) => [x, onSide(0.222 * u)], 0.009)
        bar((u) => [x + 0.012, onSide(0.22 + 0.279 * u)], 0.009)
      }
      length(2.164, 2.833, 0.016, 0.009)
      length(2.164, 2.833, 0.204, 0.008)
    }
    for (const x of [2.116, 2.854, 2.902, 3.715, 4.251]) bar((u) => [x, u], x === 2.902 ? 0.02 : 0.014)
    for (const x of [1.745, 4.85]) bar((u) => [x, 0.009 + 0.982 * u], 0.014)
    bar((u) => [2.111 + 2.139 * u, 0.5], 0.01)
    bar((u) => [4.294 + 0.53 * u, 0.5], 0.011)
  })
}

function fittings(root: T.Group) {
  const parts = new T.Group()
  const { rod, block, tube, mesh, oval } = workshop(parts)
  const primer = paint('#717767', 0.66, 0.25),
    dark = paint('#191c1b', 0.68, 0.22),
    frame = paint(rlm70, 0.51, 0.22)
  const aluminium = paint('#9e9a86', 0.41, 0.63),
    pad = paint('#473228', 0.75, 0.09),
    rubber = paint('#21211d', 0.87, 0.08)
  const isolator = paint('#ded6bf', 0.22, 0.13),
    red = paint('#aa3923', 0.57, 0.14),
    black = paint('#2d3232', 0.54, 0.29)
  const wood = paint('#825939', 0.64, 0.15),
    steel = paint('#535553', 0.44, 0.52)
  primer.name = 'RLM 02 cockpit structure'
  dark.name = 'Switch housings'
  aluminium.name = 'Aluminium rail hardware'
  block([2.954, 0.847, 0], [0.045, 0.157, 0.29], pad, 0.02)
  pad.name = 'Padded head rests'
  frame.name = 'Sliding side panes'
  const floor = 0.057
  // Rails, lower tub, raised gun deck and cockpit cable runs.
  for (const s of sides) {
    mesh(
      grid(
        74,
        8,
        (u, v) => {
          const x = 1.799 + u * 3.154,
            y = floor + v * (sillY(x) - floor)
          return [x, y, s * (skin(x, y) - 0.009), u, v]
        },
        s > 0,
      ),
      primer,
    )
    const rail = (x: number, dy = 0): P => [x, sillY(x) + dy, s * (sillZ(x) - 0.012)]
    tube(
      [1.764, 1.82, 2.12, 2.43, 2.89, 3.4, 3.74, 4.26, 4.72, 4.82, 5.01].map((x) => rail(x)),
      0.014,
      frame,
    )
    for (const x of [2.128, 2.87, 3.163, 3.724, 4.246, 4.659]) {
      rod(rail(x), [x, floor, s * 0.382], 0.012, primer)
      block(rail(x, -0.018), [0.048, 0.052, 0.025], primer, 0.004)
      rod([x, 0.674, s * 0.397], [x, 0.674, s * 0.43], 0.007, aluminium, 0.007, 7)
    }
    for (const x of [2.32, 2.718, 3.044, 3.933]) {
      const [, y, z] = pane(x, s > 0 ? 0.317 : 0.683)
      rod([x - 0.056, y, z], [x + 0.056, y, z], 0.011, frame)
      rod([x - 0.039, y, z], [x + 0.039, y, z], 0.012, aluminium)
      const [, h, b] = pane(x, s > 0 ? 0.175 : 0.825)
      rod([x - 0.017, h, b], [x + 0.017, h, b], 0.006, aluminium)
    }
    const sign = s > 0 ? 0 : 1
    for (const x of [2.97, 3.013]) {
      const [a, y, z] = pane(x, sign + 0.09 * s)
      block([a, y, z], [0.051, 0.229, 0.017], frame, 0.008).rotation.x = -s * 0.18
      for (const h of [-0.058, 0.031])
        rod([a, y + h, z - s * 0.022], [a, y + h, z + s * 0.025], 0.013, aluminium)
    }
    for (let i = 0; i < 3; i++) {
      const z = s * (0.38 - 0.01 * i)
      tube(
        [
          [2.194, 0.47, z],
          [2.614, 0.371 + i * 0.012, z],
          [3.504, 0.386 + i * 0.012, z],
          [4.59, 0.248 + i * 0.021, z],
        ],
        0.006,
        rubber,
      )
    }
    for (const x of [2.903, 3.71]) {
      const corners = [0.006, 0.22, 0.32, 0.5].map((t) => pane(x, s > 0 ? t : 1 - t))
      for (let j = 1; j < corners.length; j++) rod(corners[j - 1], corners[j], 0.014, primer)
    }
  }
  block([3.372, floor, 0], [3.14, 0.033, 0.748], primer)
  for (const x of [1.887, 4.904]) block([x, 0.399, 0], [0.024, 0.742, 0.735], primer)
  block([1.938, 0.77, 0], [0.352, 0.058, 0.704], black, 0.018)
  for (const s of sides)
    block([2.109, 0.283, s * 0.112], [0.039, 0.042, 0.137], aluminium, 0.007).rotation.z = 0.28
  // Central control column, trigger and paired power levers at the pilot's gloves.
  const hand: P = [pilotX - 0.231, 0.642, -0.022]
  tube([[2.406, 0.09, 0], [2.416, 0.335, 0], [2.338, 0.5, -0.02], hand], 0.016, steel)
  rod([2.358, 0.568, -0.022], [2.366, 0.678, -0.022], 0.022, rubber)
  block([2.36, 0.698, -0.022], [0.044, 0.045, 0.059], black, 0.008)
  rod([2.383, 0.697, -0.022], [2.39, 0.697, -0.022], 0.011, red)
  for (const z of [0.245, 0.276]) {
    rod([2.341, 0.562, z], [2.376, 0.64, z], 0.005, steel)
    rod([2.376, 0.64, z - 0.014], [2.376, 0.64, z + 0.014], 0.019, rubber)
  }
  // Ammunition bins between the two seats. Ribbed twin drums on
  // the shelf above the FuG set face the rear gunner.
  for (const s of sides) {
    block([3.306, 0.228, s * 0.294], [0.586, 0.29, 0.135], primer, 0.009)
    for (let i = 0; i < 3; i++) {
      const x = 3.102 + 0.196 * i
      rod([x, 0.454, 0.261 * s], [x, 0.454, 0.344 * s], 0.093, black, 0.093, 32)
      rod([x, 0.454, 0.255 * s], [x, 0.454, 0.262 * s], 0.072, steel, 0.072, 32)
      rod([x, 0.454, 0.25 * s], [x, 0.454, 0.258 * s], 0.019, aluminium)
    }
  }
  block([3.322, 0.421, 0], [0.561, 0.117, 0.344], dark, 0.015)
  for (let i = 0; i < 8; i++) block([3.092 + i * 0.066, 0.484, 0], [0.034, 0.009, 0.286], steel, 0.003)
  block([4.788, 0.453, 0], [0.208, 0.448, 0.613], primer, 0.013)
  for (const s of [-1, 0, 1]) {
    const z = s * 0.194
    for (let row = 0; row < 2; row++) {
      const y = 0.365 + row * 0.177
      block([4.658, y, z], [0.084, 0.166, 0.183], black, 0.006)
      block([4.611, y + 0.039, z], [0.014, 0.042, 0.136], dark, 0.002)
      block([4.603, y + 0.038, z], [0.007, 0.021, 0.083], isolator, 0.001)
      for (const k of [-1, 1]) {
        const b = z + k * 0.044
        rod([4.616, y - 0.031, b], [4.598, y - 0.031, b], 0.025, steel)
        rod([4.597, y - 0.031, b], [4.583, y - 0.031, b], 0.017, dark, 0.019, 12)
      }
    }
  }
  block([4.704, 0.684, 0], [0.334, 0.016, 0.644], primer, 0.004)
  for (const x of [4.613, 4.77])
    for (let i = -1; i <= 1; i++)
      for (const dz of [-0.04, 0.04]) {
        const z = 0.183 * i + dz
        rod([x - 0.061, 0.734, z], [x + 0.061, 0.734, z], 0.039, black, 0.039, 18)
        rod([x - 0.067, 0.734, z], [x - 0.059, 0.734, z], 0.034, steel)
        rod([x - 0.07, 0.734, z], [x - 0.062, 0.734, z], 0.007, aluminium)
      }
  // Single flexible MG 15 with saddle magazine, perforated barrel jacket,
  // rear ring and bead sight. The muzzle passes over the turtledeck.
  const at = (x: number, dh = 0, z = 0): P => [x, 1.004 + (x - 5.01) * 0.285 + dh, z]
  const gun = (x: number, xx: number, r: number, m: T.Material, d = 0) =>
    rod(at(x, 0, d), at(xx, 0, d), r, m, r, 20)
  gun(4.433, 4.864, 0.036, black)
  gun(4.829, 5.046, 0.028, rubber)
  for (const z of [-0.054, 0.054]) {
    gun(4.58, 4.772, 0.053, steel, z)
    gun(4.58, 4.607, 0.054, black, z)
    gun(4.767, 4.779, 0.054, black, z)
  }
  // The aft-facing operator's starboard glove wraps the stock. The
  // other hand steadies the cradle under the receiver.
  rod(at(4.521), [4.317, 0.668, 0.087], 0.021, wood)
  rod([4.317, 0.668, 0.087], [4.253, 0.587, 0.099], 0.019, wood)
  rod([4.29, 0.631, 0.084], [4.307, 0.64, 0.049], 0.005, steel)
  rod([4.193, 0.548, -0.093], [4.356, 0.647, -0.093], 0.016, primer)
  rod([4.232, 0.601, -0.092], [4.346, 0.653, -0.092], 0.018, rubber)
  rod([4.356, 0.647, -0.093], at(4.57, -0.028), 0.012, steel)
  block([5.014, 1.002, 0], [0.109, 0.119, 0.172], frame, 0.027)
  oval([5.067, 1.023, 0], [0.049, 0.057, 0.063], rubber)
  gun(5.028, 5.598, 0.02, steel)
  for (let j = 0; j < 14; j++)
    for (const s of sides) {
      const x = 5.118 + 0.032 * j
      rod(at(x, 0, s * 0.018), at(x, 0, s * 0.0206), 0.0077, dark, 0.0077, 8)
    }
  gun(5.586, 5.622, 0.025, black)
  gun(5.622, 5.623, 0.015, dark)
  rod(at(5.482), at(5.482, 0.059), 0.003, steel)
  rod(at(5.174), at(5.174, 0.055), 0.004, steel)
  mesh(new T.TorusGeometry(0.025, 0.002, 6, 24), black, at(5.174, 0.073)).rotation.y = Math.PI / 2
  for (const s of sides) rod(at(5.174, 0.05, 0.009 * s), at(5.174, 0.095, -0.009 * s), 0.001, steel)
  assemble(root, parts, 1)
}

export function cockpit(root: T.Group) {
  const kit = flightKit('luftwaffe', 'bf110', true)
  hood(root, kit)
  const pilot = crewStation(root, kit)
  pilot.position.set(pilotX, 0.422, 0)
  instruments(root, kit, [2.206, 0.605, 0])
  const operator = crewStation(root, kit, true)
  operator.position.set(operatorX, 0.383, 0)
  operator.rotation.y = Math.PI
  fittings(root)
}
