import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, flightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { loft } from './loft'

const { abs, min, max, sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep

// P-51D fuselage in metres aft of the spinner tip, measured on the North
// American three-view at 122.4 px/m and checked against the plan view.
// x, crown, keel, half breadth, upper exponent, waist height, upper taper
// and lower exponent. The Merlin cowl has flat sides over a deep chin.
// Under the bubble the crown is an unseen continuation of the spine, solved
// so the sill widths match the canopy in the plan view.
export const body = [
  [0.66, 0.37, -0.42, 0.36, 0.95, -0.03, 1, 0.95],
  [0.72, 0.376, -0.47, 0.376, 0.9, -0.04, 1, 0.9],
  [0.86, 0.384, -0.59, 0.398, 0.82, -0.06, 1, 0.82],
  [1.18, 0.429, -0.66, 0.418, 0.78, -0.06, 1, 0.8],
  [1.59, 0.474, -0.71, 0.452, 0.76, -0.06, 1, 0.8],
  [2, 0.502, -0.756, 0.462, 0.76, -0.05, 1, 0.8],
  [2.41, 0.535, -0.772, 0.486, 0.76, -0.04, 1, 0.8],
  [2.82, 0.551, -0.78, 0.49, 0.75, -0.02, 0.96, 0.8],
  [3.23, 0.568, -0.78, 0.49, 0.75, 0, 0.9, 0.8],
  [3.63, 0.6, -0.764, 0.486, 0.75, 0.03, 0.8, 0.8],
  [4.04, 0.62, -0.75, 0.478, 0.75, 0.05, 0.76, 0.8],
  [4.45, 0.63, -0.73, 0.466, 0.75, 0.05, 0.78, 0.82],
  [4.86, 0.63, -0.71, 0.45, 0.78, 0.05, 0.82, 0.84],
  [5.27, 0.632, -0.67, 0.43, 0.8, 0.05, 0.84, 0.86],
  [5.5, 0.628, -0.645, 0.416, 0.82, 0.05, 0.84, 0.86],
  [5.8, 0.59, -0.615, 0.398, 0.84, 0.05, 0.84, 0.88],
  [6.09, 0.576, -0.6, 0.377, 0.86, 0.05, 0.84, 0.88],
  [6.5, 0.551, -0.585, 0.344, 0.88, 0.05, 0.84, 0.9],
  [6.9, 0.535, -0.52, 0.316, 0.88, 0.05, 0.84, 0.9],
  [7.31, 0.543, -0.48, 0.283, 0.88, 0.05, 0.84, 0.9],
  [7.72, 0.535, -0.437, 0.247, 0.88, 0.05, 0.84, 0.9],
  [8.13, 0.52, -0.384, 0.206, 0.88, 0.05, 0.84, 0.9],
  [8.54, 0.46, -0.315, 0.166, 0.88, 0.05, 0.84, 0.9],
  [8.95, 0.38, -0.237, 0.125, 0.88, 0.05, 0.84, 0.9],
  [9.12, 0.32, -0.18, 0.09, 0.88, 0.05, 0.84, 0.9],
  [9.22, 0.29, -0.15, 0.035, 0.88, 0.05, 0.84, 0.9],
]
// Laminar-flow wing with 5.4 degrees of dihedral on the mid plane. Span
// from the centreline, leading and trailing edges, mid height and half
// thickness. The root chord includes the trailing edge extension.
export const wing = [
  [0, 2.55, 5.43, -0.559, 0.205],
  [0.54, 2.664, 5.377, -0.508, 0.193],
  [0.785, 2.737, 5.279, -0.484, 0.188],
  [1.19, 2.81, 5.206, -0.446, 0.18],
  [2, 2.887, 5.057, -0.369, 0.161],
  [2.81, 2.947, 4.907, -0.292, 0.14],
  [3.62, 3.012, 4.753, -0.216, 0.12],
  [4.43, 3.077, 4.607, -0.139, 0.101],
  [5, 3.12, 4.5, -0.085, 0.085],
  [5.24, 3.138, 4.457, -0.062, 0.076],
  [5.4, 3.15, 4.437, -0.047, 0.07],
  [5.48, 3.17, 4.3, -0.039, 0.062],
  [5.56, 3.219, 4.024, -0.032, 0.045],
  [5.62, 3.33, 3.75, -0.026, 0.02],
  [5.64, 3.48, 3.52, -0.024, 0.004],
]
export const semispan = 5.64
// Projected span stations on the D wing plan. The rack falls between
// the middle and outer pairs of shell/link ejection openings.
export const gunStations = [2, 2.2, 2.4]
export const rackStation = 2.3
// Lower edge of the glazing. The windscreen side panels run down from the
// deck to the canopy rail, which then climbs to meet the spine.
const sill = [
  [3.31, 0.572],
  [3.4, 0.48],
  [3.5, 0.395],
  [3.6, 0.335],
  [3.7, 0.31],
  [3.8, 0.295],
  [3.9, 0.3],
  [4.04, 0.31],
  [4.45, 0.35],
  [4.86, 0.41],
  [5.02, 0.44],
  [5.19, 0.465],
  [5.35, 0.5],
  [5.51, 0.54],
  [5.68, 0.572],
  [5.8, 0.59],
]
// Top of the sliding bubble behind the windscreen arch.
const roof = [
  [3.78, 0.872],
  [3.88, 0.885],
  [4.04, 0.9],
  [4.25, 0.905],
  [4.45, 0.903],
  [4.7, 0.893],
  [4.86, 0.87],
  [5.02, 0.815],
  [5.19, 0.77],
  [5.35, 0.72],
  [5.51, 0.66],
  [5.68, 0.612],
  [5.8, 0.59],
]
export const opening = [3.31, 5.8]
export const length = 9.83
export const arch = 3.78

export const { bodyV, crownV, keelV, sideV, hull, skin } = loft(body, sill, opening, 1)

// The flat armoured front panel rises from the deck to the arch.
const roofHeight = (x: number) => (x < arch ? 0.572 + (x - 3.31) * 0.638 : section(roof, x)[0])

export function glazing(x: number) {
  const low = section(sill, x)[0]
  const out = skin(x, low)
  const top = max(roofHeight(x), low)
  // Half width of the front panel and the blend from the faceted
  // windscreen into the round section of the bubble.
  const w = min(out, 0.2 - (x - 3.31) * 0.085)
  return { low, out, top, w, round: smooth(x, 3.42, 3.96) }
}

// One sheet of glass from port (v = 0) to starboard. The windscreen has
// flat raked side panels under the front panel. Behind the arch the bubble
// is a near-elliptical section standing on the rails.
export function pane(x: number, v: number): P {
  const { low, out, top, w, round } = glazing(x)
  const q = v > 0.5 ? 1 - v : v
  const corner = 0.3
  let y: number, z: number
  if (q < corner) {
    const t = q / corner
    y = low + (top - low) * t
    z = out + (w - out) * t
  } else {
    y = top
    z = w * (1 - (q - corner) / (0.5 - corner))
  }
  const phi = (q / 0.5) * (PI / 2)
  y += (low + (top - low) * sin(phi) - y) * round
  z += (out * cos(phi) ** 0.85 - z) * round
  return [x, y, v > 0.5 ? -z : z]
}
// Half breadth of the glass at a height above the sill.
export function glassHalf(x: number, y: number) {
  let z = 0
  for (let i = 0; i <= 50; i++) {
    const [, py, pz] = pane(x, i / 100)
    if (py <= y) z = pz
  }
  return z
}

// Seat reference point, floor and grips in the frame of the seat group.
export const seatAt: P = [4.22, 0.18, 0]
const floor = -0.14

// AN 01-60JE-1, Fig. 37. The SCR-522 and battery sit on separate
// cradles over the 85-gallon tank, visible through the aft bubble.
function radioEquipment(parent: T.Group) {
  const parts = new T.Group()
  const { block, rod, tube } = workshop(parts)
  const frame = paint('#67705a', 0.6, 0.34)
  const radio = paint('#262726', 0.71, 0.23)
  const battery = paint('#403c35', 0.58, 0.12)
  const hardware = paint('#a8a79a', 0.4, 0.68)
  const rubber = paint('#171616', 0.82, 0.02)
  frame.name = 'Radio rack'
  radio.name = 'SCR-522'
  battery.name = 'Battery case'
  hardware.name = 'Radio fittings'
  rubber.name = 'Insulated leads'
  for (const s of [-1, 1]) {
    const z = 0.145 * s
    block([4.812, 0.453, z], [0.44, 0.022, 0.022], frame, 0.002)
    for (const x of [4.625, 4.995]) {
      rod([x, 0.44, z], [x, 0.355, z], 0.009, frame)
      rod([x, 0.446, z], [x, 0.378, 0.216 * s], 0.007, frame)
    }
    block([5.15, 0.488, 0.098 * s], [0.28, 0.018, 0.02], frame, 0.002)
    rod([5.05, 0.435, 0.098 * s], [5.05, 0.482, 0.098 * s], 0.009, frame)
  }
  block([4.81, 0.566, 0], [0.386, 0.208, 0.325], radio, 0.009)
  block([4.81, 0.671, 0], [0.392, 0.016, 0.331], radio, 0.004)
  block([4.81, 0.68, 0], [0.12, 0.003, 0.076], hardware, 0.001)
  block([4.81, 0.682, 0], [0.112, 0.002, 0.068], rubber, 0.001)
  block([5.149, 0.566, 0], [0.205, 0.14, 0.238], battery, 0.006)
  block([5.149, 0.637, 0], [0.213, 0.014, 0.246], battery, 0.003)
  // Hold-down, threaded tie rods and terminals, with both leads dropping
  // down the port side of the installation.
  block([5.149, 0.647, 0], [0.236, 0.008, 0.019], frame, 0.002)
  for (const s of [-1, 1]) {
    const x = 5.149 + s * 0.112
    rod([x, 0.484, 0], [x, 0.656, 0], 0.004, hardware)
    rod([x, 0.65, 0], [x, 0.658, 0], 0.008, hardware, 0.008, 6)
    const z = 0.086 * s
    rod([5.085, 0.643, z], [5.085, 0.66, z], 0.01, hardware)
    tube(
      [
        [5.085, 0.66, z],
        [5.04, 0.676, z],
        [5.024, 0.625, 0.121 + z * 0.22],
        [5.012, 0.483, 0.192 + z * 0.21],
        [4.939, 0.414, 0.21],
      ],
      0.006,
      rubber,
    )
    for (const x of [4.657, 4.96]) {
      block([x, 0.635, 0.166 * s], [0.022, 0.049, 0.009], hardware, 0.002)
      rod([x, 0.626, 0.17 * s], [x, 0.626, 0.174 * s], 0.005, rubber)
    }
    for (let i = 0; i < 9; i++)
      block([4.73 + i * 0.019, 0.57, 0.162 * s], [0.009, 0.068, 0.004], rubber, 0.002)
    rod([4.689, 0.676, z], [4.689, 0.697, z], 0.012, hardware, 0.009)
    tube(
      [
        [4.689, 0.697, z],
        [4.628, 0.715, z],
        [4.565, 0.626, 0.138 * s],
        [4.57, 0.363, 0.176 * s],
      ],
      0.0055,
      rubber,
    )
  }
  const rack = new T.Group()
  rack.name = 'Fuselage tank equipment'
  assemble(rack, parts, 1)
  parent.add(rack)
}

// Windscreen and sliding bubble, the head armour on the seat back, the
// coaming and the interior green tub with the stick and throttle.
export function cockpit(parent: T.Group) {
  const { mesh, rod, block, tube } = workshop(parent)
  const interior = paint('#4f5a47', 0.76, 0.12),
    dark = paint('#2a2d2a', 0.68, 0.18)
  const rubber = paint('#1a1918', 0.8, 0.04),
    armour = paint('#3c4239', 0.52, 0.42)
  const black = paint('#151615', 0.6, 0.2),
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
    grid(150, 56, (u, v) => [...pane(front + (back - front) * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  const kit = flightKit('usaaf', 'p51', true)
  canopyFrames(parent, kit, pane, (bar) => {
    for (const v of [0, 1]) bar((u) => [front + 0.004 + (back - front - 0.008) * u, v], 0.018)
    for (const v of [0.3, 0.7]) bar((u) => [3.316 + (arch - 3.316) * u, v], 0.012)
    bar((u) => [3.318, u], 0.012)
    bar((u) => [arch, u], 0.024)
    bar((u) => [3.835, u], 0.014)
  })
  // Canopy rails along both sills, carrying the sliding hood.
  for (const s of [1, -1]) {
    const at = (x: number): P => {
      const [, y, z] = pane(x, s > 0 ? 0 : 1)
      return [x, y - 0.012, z - s * 0.004]
    }
    tube([3.84, 4.2, 4.6, 5.0, 5.4].map(at), 0.007, steel)
  }
  // Contoured head armour and its pad on the seat back.
  const plate = 4.49
  mesh(
    grid(16, 30, (u, v) => {
      const z = (v - 0.5) * 0.36
      const top = 0.72 - 0.1 * (2 * v - 1) ** 2
      return [plate - 0.012 * u, 0.3 + u * (top - 0.3), z, u, v]
    }),
    armour,
  ).name = 'Head armour'
  block([plate - 0.035, 0.63, 0], [0.05, 0.12, 0.2], rubber, 0.02).name = 'Headrest pad'
  // Tub walls inside the sills from the firewall, the floor over the wing
  // centre section, the bulkhead behind the seat and the rear shelf.
  const wall = 3.36
  for (const s of [-1, 1]) {
    mesh(
      grid(60, 6, (u, v) => {
        const x = wall + (4.56 - wall) * u
        const [, y, z] = pane(x, s > 0 ? 0 : 1)
        const top = y - 0.008
        return [x, top - v * (top - floor), z - s * 0.014, u, v]
      }),
      interior,
    ).name = s < 0 ? 'Starboard cockpit wall' : 'Port cockpit wall'
  }
  mesh(
    grid(45, 6, (u, v) => {
      const x = wall + (4.56 - wall) * u
      const z = abs(pane(x, 0)[2]) - 0.014
      return [x, floor, (2 * v - 1) * z, u, v]
    }),
    dark,
  )
  mesh(
    grid(6, 20, (u, v) => {
      const [, y, z] = pane(wall, 0)
      return [wall, y - u * (y - floor), (1 - 2 * v) * (z - 0.014), u, v]
    }),
    interior,
  ).name = 'Firewall'
  mesh(
    grid(1, 40, (u, v) => {
      const [, y, z] = pane(4.56, v)
      const top = min(y, 0.42)
      return [4.56, floor + u * (top - floor), z * 0.96, u, v]
    }),
    interior,
  )
  mesh(
    grid(24, 10, (u, v) => {
      const x = 4.56 + (back - 4.56 - 0.03) * u
      const low = min(0.42 + (x - 4.56) * 0.14, section(sill, x)[0] - 0.006)
      return [x, low, (2 * v - 1) * skin(x, low) * 0.95, u, v]
    }),
    dark,
  )
  radioEquipment(parent)
  // Coaming deck inside the windscreen, over the panel and the firewall.
  const deck = 0.57
  mesh(
    grid(20, 16, (u, v) => {
      const x = 3.315 + (3.86 - 3.315) * u
      const half = glazing(x).low > deck ? skin(x, deck) : glassHalf(x, deck)
      return [x, deck, (2 * v - 1) * max(0.02, half - 0.012), u, v]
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
    [-0.246, 0.194, -0.024],
    [-0.214, 0.218, 0.226],
  ]
  {
    const [x, h, z] = stick
    w.rod([x - 0.06, base, z], [x, h - 0.04, z], 0.014, dark)
    w.rod([x, h - 0.045, z], [x, h + 0.05, z], 0.018, black)
    w.rod([x, h + 0.04, z], [x - 0.014, h + 0.03, z], 0.006, steel)
  }
  {
    const [x, h, z] = throttle
    w.block([x + 0.04, h - 0.12, z + 0.035], [0.3, 0.05, 0.04], dark, 0.008)
    w.rod([x + 0.05, h - 0.1, z + 0.014], [x, h, z], 0.007, steel)
    w.rod([x, h - 0.01, z - 0.014], [x, h + 0.035, z - 0.014], 0.018, black)
  }
  instruments(seat, kit, [-0.38, 0.22, 0])
  // Regulator mounting plate follows the slope of the starboard sill.
  // Two folded channels stand it off the liner, with the hose in a clip.
  const bracket = pane(3.92, 1)[2] + 0.014
  const plateMount = block([3.92, 0.18, bracket + 0.002], [0.11, 0.087, 0.007], armour, 0.002)
  plateMount.name = 'Oxygen mounting plate'
  plateMount.rotation.y = -0.044
  for (const s of [-1, 1]) {
    const x = 3.92 + 0.031 * s
    block([x, 0.18, -0.383], [0.009, 0.063, 0.023], interior, 0.002).name = 'Oxygen mounting channel'
    for (const y of [0.147, 0.213]) {
      const z = bracket + 0.002 * s
      rod([3.92 + 0.045 * s, y, z], [3.92 + 0.045 * s, y, z + 0.009], 0.004, steel, 0.004, 6)
    }
  }
  block([3.92, 0.18, -0.36], [0.08, 0.06, 0.03], dark, 0.008).name = 'Oxygen regulator'
  rod([3.953, 0.197, -0.36], [3.975, 0.204, -0.36], 0.014, steel, 0.014, 8)
  rod([4.12, 0.24, pane(4.12, 1)[2] + 0.012], [4.12, 0.24, -0.371], 0.006, armour)
  rod([4.113, 0.24, -0.36], [4.127, 0.24, -0.36], 0.014, steel).name = 'Oxygen hose clip'
  tube(
    [
      [3.96, 0.2, -0.36],
      [4.12, 0.24, -0.36],
      [4.3, 0.22, -0.34],
    ],
    0.012,
    rubber,
  ).name = 'Oxygen supply hose'
  rod([4.0, floor, 0.3], [4.0, 0.25, 0.32], 0.004, steel)
}
