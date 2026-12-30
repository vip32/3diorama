import * as T from 'three'
import { canopyFrames } from './canopy'
import { flightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { loft } from './loft'

const { abs, min, max } = Math

// Fw 190 A fuselage in metres aft of the spinner tip, measured on the
// dimensioned A-3 three-view (272.7 px/m), which shares the A-1 airframe.
// x, crown, keel, half breadth, upper exponent, waist height, upper taper
// and lower exponent. The BMW 801 cowl is round. Behind it the gun deck
// narrows into the high, tapered spine. Under the glazing the crown is an
// unseen continuation, solved so the sill lines match the front view.
export const body = [
  [0.55, 0.44, -0.44, 0.455, 1, 0, 1, 1],
  [0.6, 0.47, -0.47, 0.485, 1, 0, 1, 1],
  [0.7, 0.535, -0.535, 0.55, 1, 0, 1, 1],
  [0.8, 0.585, -0.585, 0.605, 1, 0, 1, 1],
  [0.9, 0.615, -0.623, 0.63, 1, -0.004, 1, 1],
  [1, 0.632, -0.634, 0.64, 1, -0.001, 1, 1],
  [1.2, 0.645, -0.642, 0.642, 1, 0.002, 1, 1],
  [1.4, 0.66, -0.642, 0.645, 1, 0.009, 1, 1],
  [1.6, 0.675, -0.642, 0.645, 1, 0.016, 1, 1],
  [1.8, 0.704, -0.656, 0.65, 1, 0.024, 1, 1],
  [2, 0.725, -0.64, 0.67, 0.85, -0.03, 0.75, 1],
  [2.2, 0.744, -0.62, 0.668, 0.72, -0.065, 0.66, 1],
  [2.6, 0.752, -0.605, 0.665, 0.6, -0.1, 0.58, 1],
  [2.9, 0.766, -0.594, 0.65, 0.6, -0.1, 0.58, 1],
  [3.2, 0.78, -0.583, 0.625, 0.6, -0.1, 0.58, 1],
  [3.6, 0.79, -0.561, 0.59, 0.6, -0.1, 0.58, 1],
  [4, 0.8, -0.539, 0.528, 0.6, -0.1, 0.58, 1],
  [4.4, 0.8, -0.517, 0.433, 0.6, -0.1, 0.58, 1],
  [4.63, 0.806, -0.505, 0.41, 0.75, -0.06, 0.64, 1],
  [4.8, 0.781, -0.491, 0.396, 0.9, -0.02, 0.7, 1],
  [5, 0.741, -0.477, 0.38, 0.9, 0, 0.7, 1],
  [5.2, 0.7, -0.466, 0.357, 0.9, 0.01, 0.7, 1],
  [5.6, 0.62, -0.436, 0.317, 0.9, 0.02, 0.7, 1],
  [6, 0.546, -0.403, 0.28, 0.9, 0.02, 0.7, 1],
  [6.4, 0.484, -0.37, 0.24, 0.9, 0.01, 0.7, 1],
  [6.8, 0.462, -0.337, 0.2, 0.9, 0.015, 0.7, 1],
  [7.2, 0.445, -0.297, 0.165, 0.9, 0.024, 0.7, 1],
  [7.6, 0.42, -0.245, 0.125, 0.9, 0.037, 0.7, 1],
  [8, 0.37, -0.19, 0.08, 0.9, 0.04, 0.7, 1],
  [8.2, 0.33, -0.158, 0.05, 0.9, 0.036, 0.7, 1],
  [8.3, 0.31, -0.15, 0.012, 0.9, 0.03, 0.7, 1],
]
// Straight-tapered wing with rounded tips and 5 degrees of dihedral. Span
// from the centreline, leading and trailing edges, mid height and half
// thickness, from the three-view and the 10.51 m span.
export const wing = [
  [0, 1.6, 4.3, -0.44, 0.17],
  [0.5, 1.65, 4.09, -0.39, 0.17],
  [1, 1.698, 3.84, -0.335, 0.16],
  [1.5, 1.746, 3.781, -0.28, 0.148],
  [2, 1.795, 3.726, -0.23, 0.135],
  [2.5, 1.845, 3.667, -0.18, 0.12],
  [3, 1.892, 3.612, -0.125, 0.105],
  [3.5, 1.944, 3.553, -0.07, 0.092],
  [4, 1.991, 3.495, -0.02, 0.08],
  [4.5, 2.039, 3.436, 0.03, 0.068],
  [4.8, 2.068, 3.399, 0.06, 0.06],
  [5, 2.09, 3.311, 0.085, 0.052],
  [5.1, 2.116, 3.205, 0.095, 0.042],
  [5.2, 2.255, 3.007, 0.105, 0.026],
  [5.255, 2.494, 2.761, 0.11, 0.004],
]
export const semispan = 5.255
// Lower edge of the glazing. The windscreen base runs down the gun deck,
// the hood rails are nearly level and the rear edge is a straight diagonal.
const sill = [
  [2.9, 0.766],
  [3, 0.7],
  [3.1, 0.64],
  [3.2, 0.585],
  [3.3, 0.53],
  [3.37, 0.5],
  [3.5, 0.51],
  [4, 0.535],
  [4.4, 0.555],
  [4.45, 0.6096],
  [4.5, 0.6642],
  [4.55, 0.7188],
  [4.6, 0.7733],
  [4.63, 0.806],
]
// Top of the blown hood. Ahead of 3.35 the line is the armoured front panel.
const roof = [
  [3.35, 0.977],
  [3.4, 1],
  [3.6, 1.011],
  [3.8, 0.975],
  [4, 0.94],
  [4.2, 0.9],
  [4.4, 0.86],
  [4.6, 0.815],
  [4.63, 0.806],
]
// The A-1 service sheet identifies the side and grade. Positions of the
// two hand holes are estimated from the early short-nose A-2 stencil plan.
export const fuelAccess = [
  { x: 2.532, y: 0.275, litres: 232 },
  { x: 4.109, y: 0.316, litres: 292 },
]

export const opening = [2.9, 4.63]
export const length = 8.8

export const { bodyV, crownV, keelV, sideV, hull, skin } = loft(body, sill, opening, 1.1)

const roofHeight = (x: number) => (x < 3.35 ? 0.766 + (x - 2.9) * 0.4689 : section(roof, x)[0])

// One side of the glazing: the sill, the top corner and the flat top's
// half width. The sides lean in at about 25 degrees, as in the front view.
export function glazing(x: number) {
  const low = section(sill, x)[0]
  const out = skin(x, low)
  const top = max(roofHeight(x), low)
  const corner = top - min(0.02, (top - low) / 2)
  const w = max(0, min(0.147, out - 0.466 * (corner - low), 0.8 * out))
  return { low, out, top, corner, w }
}
// Half breadth of the glass at a height above the sill.
export function glassHalf(x: number, y: number) {
  const { low, out, corner, w } = glazing(x)
  return out + ((w - out) * (y - low)) / max(0.001, corner - low)
}

// Rounded trapezoid from port (v = 0) to starboard: straight raked sides,
// tight corners and a gently arched top. The same section carries the
// fixed windscreen and the sliding hood as one sheet of glass.
export function pane(x: number, v: number): P {
  const { low, out, top, corner: yc, w } = glazing(x)
  const side = (t: number): [number, number] => [low + (yc - low) * t, out + (w - out) * t]
  const over = (t: number): [number, number] => {
    const z = w * (1 - t)
    return [top - (top - yc) * (w > 0 ? (z / w) ** 2 : 0), z]
  }
  const q = v > 0.5 ? 1 - v : v
  const corner = 0.36,
    e = 0.035
  const at = (q: number) => (q < corner ? side(q / corner) : over((q - corner) / (0.5 - corner)))
  let [y, z] = at(q)
  if (abs(q - corner) < e) {
    const a = at(corner - e),
      b = at(corner + e)
    const t = (q - corner + e) / (2 * e)
    y = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * yc + t * t * b[0]
    z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * w + t * t * b[1]
  }
  return [x, y, v > 0.5 ? -z : z]
}

// Seat reference point, floor and grips in the frame of the seat group.
export const seatAt: P = [3.7, 0.3, 0]
const floor = 0

// Fixed armoured windscreen and the sliding blown hood, the head armour on
// the hood, the coaming over the gun breeches and the RLM 66 tub.
export function cockpit(parent: T.Group) {
  const { mesh, rod, block, tube } = workshop(parent)
  const interior = paint('#383a3a', 0.74, 0.14),
    dark = paint('#262a29', 0.66, 0.2)
  const rubber = paint('#1a1918', 0.8, 0.04),
    armour = paint('#3a3e3d', 0.52, 0.42)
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
    grid(130, 56, (u, v) => [...pane(front + (back - front) * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  const kit = flightKit('jagd', 'fw190', true)
  canopyFrames(parent, kit, pane, (bar) => {
    for (const v of [0, 1]) bar((u) => [front + 0.004 + (back - front - 0.008) * u, v], 0.022)
    for (const v of [0.36, 0.64]) bar((u) => [2.906 + (3.35 - 2.906) * u, v], 0.014)
    bar((u) => [2.912, u], 0.016)
    bar((u) => [3.35, u], 0.02)
    bar((u) => [3.4, u], 0.026)
  })
  // Hood rails along both sills and the crank housing to starboard.
  for (const s of [1, -1]) {
    const [, y, z] = pane(3.9, s > 0 ? 0 : 1)
    rod([3.42, y - 0.012, z - s * 0.006], [4.38, y - 0.002, z - s * 0.006], 0.008, steel)
  }
  block([3.55, 0.46, -0.33], [0.1, 0.06, 0.05], dark, 0.01)
  // Shaped head armour carried on the hood.
  mesh(
    grid(16, 30, (u, v) => {
      const [, y, z] = pane(3.93, 0.24 + 0.52 * v)
      const top = y - 0.03
      return [3.93 - 0.012 * u, 0.5 + u * (top - 0.5), z * 0.92, u, v]
    }),
    armour,
  ).name = 'Head armour'
  // Tub walls inside the sill, floor, rear bulkhead and the shelf behind it.
  for (const s of [-1, 1]) {
    mesh(
      grid(40, 6, (u, v) => {
        const x = 3.0 + 0.98 * u
        const [, y, z] = pane(x, s > 0 ? 0 : 1)
        const top = y - 0.008
        return [x, top - v * (top - floor), z - s * 0.014, u, v]
      }),
      interior,
    )
  }
  mesh(
    grid(30, 6, (u, v) => {
      const x = 3.0 + 0.98 * u
      const z = abs(pane(x, 0)[2]) - 0.014
      return [x, floor, (2 * v - 1) * z, u, v]
    }),
    dark,
  )
  mesh(
    grid(1, 40, (u, v) => {
      const [, y, z] = pane(3.98, v)
      const top = min(y, 0.53)
      return [3.98, floor + u * (top - floor), z * 0.96, u, v]
    }),
    interior,
  )
  mesh(
    grid(16, 10, (u, v) => {
      const x = 3.98 + (back - 3.98 - 0.01) * u
      const low = section(sill, x)[0] - 0.006
      return [x, low, (2 * v - 1) * skin(x, low) * 0.97, u, v]
    }),
    dark,
  )
  // Coaming deck over the gun breeches, inside the windscreen.
  const deck = 0.685
  mesh(
    grid(20, 16, (u, v) => {
      const x = 2.905 + (3.24 - 2.905) * u
      const half = glazing(x).low > deck ? skin(x, deck) : glassHalf(x, deck)
      return [x, deck, (2 * v - 1) * (half - 0.012), u, v]
    }),
    dark,
  )
  const seat = new T.Group()
  seat.name = 'Cockpit'
  seat.position.set(...seatAt)
  parent.add(seat)
  const w = workshop(seat)
  crewStation(seat, kit)
  const base = floor - seatAt[1]
  // Central stick and the throttle quadrant on the port wall.
  const [stick, throttle] = [
    [-0.234, 0.192, -0.026],
    [-0.206, 0.212, 0.214],
  ]
  {
    const [x, h, z] = stick
    w.rod([x - 0.04, base, z], [x, h - 0.04, z], 0.014, dark)
    w.rod([x, h - 0.045, z], [x, h + 0.05, z], 0.017, rubber)
    w.rod([x, h + 0.05, z], [x - 0.012, h + 0.062, z], 0.007, red)
  }
  {
    const [x, h, z] = throttle
    w.block([x + 0.03, h - 0.12, z + 0.03], [0.26, 0.05, 0.034], dark, 0.008)
    w.rod([x + 0.04, h - 0.1, z + 0.012], [x, h, z], 0.007, steel)
    w.rod([x, h - 0.01, z - 0.012], [x, h + 0.035, z - 0.012], 0.017, rubber)
  }
  instruments(seat, kit, [-0.33, 0.22, 0])
  // Oxygen hose along the starboard wall to the regulator.
  tube(
    [
      [3.5, 0.36, -0.34],
      [3.68, 0.4, -0.34],
      [3.86, 0.38, -0.32],
    ],
    0.012,
    rubber,
  )
  block([3.46, 0.34, -0.34], [0.08, 0.06, 0.03], dark, 0.008)
}
