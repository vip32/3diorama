import * as T from 'three'
import { canopyFrames } from './canopy'
import { flightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { loft } from './loft'

const { abs } = Math
const smooth = T.MathUtils.smoothstep

// Bf 109 F-2 fuselage in metres aft of the spinner tip, measured from the
// dimensioned three-view (406 px/m along the axis, 440 px/m vertically).
// x, crown, keel, half breadth, section exponent. Under the glazing the crown
// is an unseen continuation, solved so the canopy sill sits 0.30 m out at
// 0.40 m, as in the front view. The keel between the roots is the wing.
export const body = [
  [0.48, 0.318, -0.318, 0.318, 1],
  [0.6, 0.357, -0.345, 0.322, 0.97],
  [0.8, 0.398, -0.375, 0.355, 0.93],
  [1, 0.427, -0.402, 0.385, 0.9],
  [1.2, 0.455, -0.425, 0.393, 0.88],
  [1.6, 0.498, -0.44, 0.4, 0.87],
  [2, 0.532, -0.475, 0.4, 0.87],
  [2.4, 0.564, -0.53, 0.396, 0.88],
  [2.86, 0.582, -0.535, 0.385, 0.9],
  [3, 0.595, -0.535, 0.38, 0.92],
  [3.4, 0.605, -0.535, 0.37, 0.95],
  [3.8, 0.615, -0.525, 0.352, 0.96],
  [3.95, 0.635, -0.51, 0.346, 0.96],
  [4.1, 0.7, -0.485, 0.34, 0.95],
  [4.27, 0.785, -0.455, 0.332, 0.94],
  [4.4, 0.78, -0.432, 0.326, 0.94],
  [4.8, 0.761, -0.391, 0.307, 0.95],
  [5.2, 0.743, -0.345, 0.292, 0.96],
  [5.6, 0.72, -0.293, 0.272, 0.97],
  [6, 0.698, -0.234, 0.245, 0.98],
  [6.4, 0.673, -0.17, 0.214, 0.98],
  [6.8, 0.645, -0.102, 0.185, 0.99],
  [7.2, 0.616, -0.027, 0.152, 1],
  [7.6, 0.585, 0.052, 0.118, 1],
  [8, 0.55, 0.13, 0.085, 1],
  [8.4, 0.5, 0.2, 0.052, 1],
  [8.75, 0.42, 0.27, 0.022, 1],
  [8.9, 0.34, 0.3, 0.004, 1],
]
// Elliptical-tipped wing with 6.5 degrees of dihedral on the lower surface.
// Span from the centreline, leading and trailing edges, mid height and half
// thickness, from the three-view and the 9.92 m span.
export const wing = [
  [0, 1.95, 4.26, -0.393, 0.157],
  [0.4, 1.974, 4.158, -0.393, 0.155],
  [1, 2.016, 3.997, -0.35, 0.137],
  [2, 2.08, 3.81, -0.278, 0.114],
  [3, 2.147, 3.625, -0.206, 0.093],
  [4, 2.211, 3.47, -0.134, 0.075],
  [4.5, 2.24, 3.355, -0.098, 0.065],
  [4.85, 2.378, 3.06, -0.073, 0.039],
  [4.935, 2.543, 2.84, -0.066, 0.017],
  [4.958, 2.69, 2.7, -0.064, 0.003],
]
// Lower edge of the glazing. The windscreen base runs down the cowl and the
// fixed rear light climbs to the spine behind the hinged hood.
const sill = [
  [2.86, 0.582],
  [3, 0.5],
  [3.2, 0.42],
  [3.4, 0.405],
  [3.89, 0.4],
  [3.95, 0.42],
  [4.27, 0.785],
]
// Half width of the flat roof panel.
const roof = [
  [2.86, 0.1],
  [3.047, 0.135],
  [3.2, 0.14],
  [3.89, 0.14],
  [4.27, 0.004],
]
export const opening = [2.86, 4.27]
export const length = 8.9

export const { bodyV, crownV, keelV, sideV, hull, skin } = loft(body, sill, opening)

function roofHeight(x: number) {
  return x < 3.047 ? 0.582 + (x - 2.86) * 1.048 : 0.778 + 0.012 * smooth(x, 3.047, 3.6)
}
// Angular glazing: flat side panels raked inwards and a flat roof, with
// tight radii at the corner frames. Runs from port (v = 0) to starboard.
export function pane(x: number, v: number): P {
  const low = section(sill, x)[0]
  const out = skin(x, low)
  const top = Math.max(roofHeight(x), low)
  const w = Math.min(section(roof, x)[0], out + 0.02)
  const side = (t: number): [number, number] => [low + (top - low) * t, out + (w - out) * t]
  const over = (t: number): [number, number] => [top, w * (1 - t)]
  const q = v > 0.5 ? 1 - v : v
  const corner = 0.3,
    e = 0.03
  const at = (q: number) => (q < corner ? side(q / corner) : over((q - corner) / (0.5 - corner)))
  let [y, z] = at(q)
  if (abs(q - corner) < e) {
    const a = at(corner - e),
      b = at(corner + e)
    const t = (q - corner + e) / (2 * e)
    y = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * top + t * t * b[0]
    z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * w + t * t * b[1]
  }
  return [x, y, v > 0.5 ? -z : z]
}

// Side-hinged hood with fixed windscreen and rear light, the head armour on
// the hood frame, the low seat and the cramped RLM 66 tub.
export function cockpit(parent: T.Group) {
  const { mesh, rod, block, tube } = workshop(parent)
  const interior = paint('#393c3b', 0.74, 0.14),
    dark = paint('#262a29', 0.66, 0.2)
  const rubber = paint('#1a1918', 0.8, 0.04),
    armour = paint('#3c403e', 0.52, 0.42)
  const red = paint('#8e2a20', 0.5, 0.2),
    steel = paint('#8a8d88', 0.36, 0.74)
  const glass = new T.MeshPhysicalMaterial({
    color: '#a7b9b6',
    roughness: 0.08,
    transparent: true,
    opacity: 0.2,
    metalness: 0.2,
    clearcoat: 1,
    depthWrite: false,
  })
  const [front, back] = opening
  mesh(
    grid(110, 48, (u, v) => [...pane(front + (back - front) * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  const kit = flightKit('jagd', 'bf109')
  canopyFrames(parent, kit, pane, (bar) => {
    for (const v of [0, 1]) bar((u) => [front + 0.004 + (back - front - 0.008) * u, v], 0.024)
    for (const v of [0.3, 0.7]) bar((u) => [front + 0.01 + (back - front - 0.02) * u, v], 0.017)
    bar((u) => [3.047, 0.3 + 0.4 * u], 0.02)
    bar((u) => [3.2, u], 0.026)
    bar((u) => [3.53, u], 0.012)
    bar((u) => [3.89, u], 0.026)
  })
  // Hinges along the starboard sill and the latch handle to port.
  for (const x of [3.3, 3.75]) {
    const [, y, z] = pane(x, 1)
    rod([x - 0.04, y - 0.01, z - 0.012], [x + 0.04, y - 0.01, z - 0.012], 0.011, steel)
  }
  {
    const [, y, z] = pane(3.6, 0)
    block([3.6, y + 0.03, z - 0.02], [0.09, 0.022, 0.016], dark, 0.006)
  }
  // Curved head armour carried on the hood's rear frame.
  mesh(
    grid(16, 30, (u, v) => {
      const [, y, z] = pane(3.865, 0.12 + 0.76 * v)
      const top = y - 0.022
      return [3.865 - 0.01 * u, 0.47 + u * (top - 0.47), z * 0.93, u, v]
    }),
    armour,
  ).name = 'Head armour'
  // Tub walls inside the sill, floor, coaming deck and the rear bulkhead.
  // Recess the floor below the rudder bar and heel troughs.
  const floor = -0.21
  for (const s of [-1, 1]) {
    mesh(
      grid(40, 6, (u, v) => {
        const x = 3.0 + 0.93 * u
        const [, y, z] = pane(x, s > 0 ? 0 : 1)
        const top = Math.min(y - 0.008, 0.56)
        return [x, top - v * (top - floor), z - s * 0.014, u, v]
      }),
      interior,
    )
  }
  mesh(
    grid(30, 6, (u, v) => {
      const x = 3.0 + 0.93 * u
      const z = abs(pane(x, 0)[2]) - 0.014
      return [x, floor, (2 * v - 1) * z, u, v]
    }),
    dark,
  )
  const deck = 0.552
  mesh(
    grid(20, 16, (u, v) => {
      const x = 2.93 + 0.37 * u
      const low = section(sill, x)[0]
      let half
      if (low > deck) half = skin(x, deck)
      else {
        const [, , out] = pane(x, 0)
        const [, top, w] = pane(x, 0.3)
        half = out + ((w - out) * (deck - low)) / Math.max(0.01, top - low)
      }
      return [x, deck, (2 * v - 1) * (half - 0.012), u, v]
    }),
    dark,
  )
  mesh(
    grid(1, 40, (u, v) => {
      const [, y, z] = pane(3.93, v)
      const top = Math.min(y, 0.44)
      return [3.93, floor + u * (top - floor), z * 0.96, u, v]
    }),
    interior,
  )
  mesh(
    grid(16, 10, (u, v) => {
      const x = 3.93 + (back - 3.93 - 0.01) * u
      const low = section(sill, x)[0] - 0.006
      return [x, low, (2 * v - 1) * skin(x, low) * 0.97, u, v]
    }),
    dark,
  )
  const seat = new T.Group()
  seat.name = 'Cockpit'
  seat.position.set(3.62, 0.11, 0)
  parent.add(seat)
  const w = workshop(seat)
  crewStation(seat, kit)
  // Central stick and the throttle lever on the port wall.
  const [stick, throttle] = [
    [-0.226, 0.196, -0.024],
    [-0.196, 0.214, 0.196],
  ]
  {
    const [x, h, z] = stick
    w.rod([x - 0.03, floor - 0.11, z], [x, h - 0.04, z], 0.013, dark)
    w.rod([x, h - 0.045, z], [x, h + 0.05, z], 0.017, rubber)
    w.rod([x, h + 0.05, z], [x - 0.012, h + 0.062, z], 0.007, red)
  }
  {
    const [x, h, z] = throttle
    w.block([x + 0.02, h - 0.12, z + 0.025], [0.24, 0.05, 0.03], dark, 0.008)
    w.rod([x + 0.03, h - 0.1, z + 0.01], [x, h, z], 0.007, steel)
    w.rod([x, h - 0.01, z - 0.012], [x, h + 0.035, z - 0.012], 0.016, rubber)
  }
  instruments(seat, kit, [-0.32, 0.32, 0])
  // Fuel priming pump and the oxygen hose run on the starboard wall.
  tube(
    [
      [3.45, 0.32, -0.27],
      [3.62, 0.36, -0.27],
      [3.8, 0.33, -0.25],
    ],
    0.012,
    rubber,
  )
  block([3.4, 0.3, -0.27], [0.08, 0.06, 0.03], dark, 0.008)
}
