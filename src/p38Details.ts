import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, flightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { crewStation, instruments } from './instruments'
import { back, front, pane, skin } from './p38Shape'

export const seatAt: P = [3.51, 0.115, 0]
const sides = [1, -1]
const floor = -0.2
const wall = 2.67
const bulkhead = 3.885

// With the canopy closed the curved roof hatch sits between two
// transverse bows. Both roll-down side lights have diagonal stiffeners.
function hood(parent: T.Group, kit: ReturnType<typeof flightKit>) {
  const { mesh } = workshop(parent)
  const glass = new T.MeshPhysicalMaterial({
    color: '#a7bcc0',
    roughness: 0.065,
    metalness: 0.21,
    transparent: true,
    opacity: 0.178,
    clearcoat: 1,
    depthWrite: false,
  })
  mesh(
    grid(140, 72, (u, v) => [...pane(front + (back - front) * u, v), u, v]),
    glass,
  ).name = 'Perspex hood'
  canopyFrames(parent, kit, pane, (bar) => {
    for (const v of [0, 1]) {
      const inward = v ? -1 : 1
      bar((u) => [front + 0.003 + (back - front - 0.006) * u, v], 0.016)
      bar((u) => [front + 0.012 + (3.2 - front - 0.012) * u, v + 0.246 * inward], 0.014)
      bar((u) => [3.2 + 0.717 * u, v + 0.246 * inward], 0.012)
      for (const q of [0, 1]) {
        bar((u) => [3.254 + 0.615 * u, v + inward * (0.011 + 0.224 * (q ? u : 1 - u))], 0.0065, '#746e53')
      }
    }
    for (const x of [3.2, 3.239, 3.89, 3.927]) bar((u) => [x, u], 0.014)
    // Narrow retaining strip across the top hatch, then the metal spine
    // supporting the feed-through insulator on the fixed rear hood.
    bar((u) => [3.55, 0.246 + 0.508 * u], 0.007, '#6d704d')
    bar((u) => [3.927 + 0.797 * u, 0.5], 0.017)
  })
}

export function cockpit(parent: T.Group) {
  const kit = flightKit('usaaf', 'p38', true)
  hood(parent, kit)
  const seat = new T.Group()
  seat.name = 'Cockpit'
  seat.position.set(...seatAt)
  parent.add(seat)
  crewStation(seat, kit)
  instruments(seat, kit, [-0.39, 0.21, 0])

  const parts = new T.Group()
  const { mesh, block, rod, oval, tube } = workshop(parts)
  const interior = paint('#515938', 0.73, 0.14),
    black = paint('#161819', 0.74, 0.19),
    radio = paint('#303234', 0.68, 0.22)
  const metal = paint('#a5a598', 0.41, 0.63),
    pad = paint('#2c241f', 0.78, 0.09),
    white = paint('#d7cfad', 0.48, 0.21)
  const brass = paint('#9a8151', 0.44, 0.48),
    red = paint('#a63025', 0.57, 0.14),
    frame = paint('#5d6046', 0.56, 0.31)
  interior.name = 'Cockpit green'
  black.name = 'Bakelite and rubber'
  radio.name = 'Command radio'
  frame.name = 'Canopy fittings'
  pad.name = 'Crash padding'
  metal.name = 'Aluminium hardware'
  white.name = 'Insulators'
  brass.name = 'Cable ferrules'
  red.name = 'Cut-off levers'

  // Armour, sill channels and the tub. At the rear of the seat the
  // nacelle shell closes onto a raised shelf carrying the command set.
  const rail = (x: number, s: number): P => {
    const [, y, z] = pane(x, s > 0 ? 0 : 1)
    return [x, y - 0.006, z - s * 0.012]
  }
  for (const s of sides) {
    mesh(
      grid(
        54,
        4,
        (u, v) => {
          const x = wall + (bulkhead - wall) * u
          const [, y, z] = rail(x, s)
          return [x, y + v * (floor - y), z, u, v]
        },
        s < 0,
      ),
      interior,
    )
    tube(
      [2.68, 2.94, 3.22, 3.5, 3.84, 4.07, 4.28, 4.48, 4.63].map((x) => rail(x, s)),
      0.009,
      metal,
    )
    for (const x of [3.03, 3.25, 3.865]) {
      const [, y, z] = rail(x, s)
      rod([x, y - 0.016, z], [x, floor, z], 0.011, frame)
      block([x, y - 0.025, z - 0.012 * s], [0.064, 0.042, 0.024], interior, 0.005)
      rod([x, y - 0.024, z - 0.022 * s], [x, y - 0.024, z - 0.027 * s], 0.007, metal, 0.007, 6)
    }
    for (const x of [3.275, 3.823]) {
      const [a, b, c] = pane(x, s > 0 ? 0.245 : 0.755)
      rod([a - 0.029, b, c], [a + 0.029, b, c], 0.015, frame)
      rod([a - 0.017, b, c], [a + 0.017, b, c], 0.016, metal)
    }
  }
  mesh(
    grid(18, 1, (u, v) => {
      const x = wall + (bulkhead - wall) * u
      return [x, floor, rail(x, 1)[2] * (1 - 2 * v), u, v]
    }),
    interior,
  )
  for (const x of [wall, bulkhead]) {
    const [, y, z] = rail(x, 1)
    block([x, (floor + y) / 2, 0], [0.016, y - floor, 2 * z], interior, 0.004)
  }
  mesh(
    grid(38, 8, (u, v) => {
      const x = bulkhead + (back - bulkhead - 0.002) * u
      const [, y, z] = rail(x, 1)
      return [x, y, z * (1 - 2 * v), u, v]
    }),
    interior,
  )
  // Coaming reaches beneath the sight, but stops short of the panel face.
  mesh(
    grid(28, 6, (u, v) => {
      const x = front + 0.008 + 0.558 * u
      const y = 0.454 + 0.025 * u
      const z = Math.min(skin(x, Math.min(y, 0.444)), pane(x, 0.053)[2])
      return [x, y, z * (1 - 2 * v), u, v]
    }),
    black,
  )
  block([3.78, 0.539, 0], [0.021, 0.39, 0.353], interior, 0.01).rotation.z = -0.064
  block([3.758, 0.637, 0], [0.038, 0.169, 0.241], pad, 0.017)
  for (const s of sides) {
    for (const y of [0.5, 0.694]) rod([3.754, y, 0.144 * s], [3.778, y, 0.144 * s], 0.007, metal, 0.007, 6)
  }

  // Distinctive two-grip control wheel. The right glove wraps the
  // starboard grip while the port hand rests on the paired throttles.
  const ax = seatAt[0] - 0.245,
    ay = seatAt[1] + 0.185
  rod([ax - 0.094, floor, 0], [ax - 0.027, ay - 0.042, 0], 0.024, interior, 0.016)
  rod([ax - 0.035, ay - 0.04, 0], [ax + 0.014, ay - 0.04, 0], 0.031, black, 0.028)
  rod([ax + 0.012, ay - 0.04, 0], [ax + 0.017, ay - 0.04, 0], 0.019, metal)
  for (const s of sides) {
    const z = 0.123 * s
    tube(
      [
        [ax, ay - 0.041, 0],
        [ax, ay - 0.054, 0.084 * s],
        [ax, ay - 0.044, z],
        [ax, ay + 0.036, z],
      ],
      0.011,
      black,
    )
    rod([ax, ay - 0.032, z], [ax, ay + 0.05, z], 0.017, black, 0.018)
    rod([ax, ay + 0.045, z], [ax, ay + 0.055, z], 0.012, metal)
    rod([ax, ay + 0.052, z], [ax, ay + 0.059, z], 0.007, red)
  }
  const q = seatAt[0] - 0.214
  block([q + 0.034, 0.202, 0.298], [0.285, 0.117, 0.127], interior, 0.012)
  for (const [i, z] of [0.226, 0.25, 0.28, 0.298, 0.33, 0.346].entries()) {
    const top = 0.333 - 0.014 * Math.floor(i / 2)
    const x = q + 0.041 * Math.floor(i / 2)
    const m = i < 2 ? black : i < 4 ? white : red
    block([q + 0.024, 0.26, z], [0.155, 0.008, 0.01], black, 0.003)
    rod([q + 0.067, 0.196, z], [x, top, z], 0.006, metal)
    oval([x, top, z], [0.018, 0.021, 0.011], m)
  }
  block([3.36, 0.268, -0.33], [0.137, 0.082, 0.054], black, 0.009)
  tube(
    [
      [3.421, 0.26, -0.304],
      [3.598, 0.161, -0.294],
      [3.63, 0.085, -0.275],
      [3.55, 0.03, -0.254],
    ],
    0.013,
    pad,
  )
  // Rear equipment shelf. Paired transmitters alongside a bank of three
  // receivers with terminal blocks, top access covers and connecting leads.
  for (const s of sides) block([4.107, 0.449, 0.13 * s], [0.466, 0.034, 0.025], metal, 0.003)
  for (const [x, count, width, length, height] of [
    [4.005, 2, 0.157, 0.211, 0.184],
    [4.228, 3, 0.104, 0.196, 0.146],
  ]) {
    const top = 0.466 + height
    for (let i = 0; i < count; i++) {
      const z = width * (i - (count - 1) / 2)
      block([x, 0.466 + height / 2, z], [length, height, width - 0.004], radio, 0.005)
      block([x, top, z], [length - 0.005, 0.006, width - 0.013], metal, 0.002)
      block([x, top + 0.004, z], [length * 0.7, 0.006, width * 0.68], radio, 0.002)
      block([x + 0.01, top + 0.007, z], [0.047, 0.003, 0.026], white, 0.001)
      const face = x + length / 2
      rod([face - 0.001, top - 0.065, z], [face + 0.009, top - 0.065, z], 0.026, metal)
      rod([face + 0.006, top - 0.065, z], [face + 0.017, top - 0.065, z], 0.017, black)
      for (let j = 0; j < 4; j++)
        block([x - 0.056 + 0.012 * j, top + 0.008, z], [0.006, 0.002, width * 0.49], black, 0.001)
      if (count === 3)
        tube(
          [
            [face + 0.012, top - 0.064, z],
            [4.378, top - 0.06, z],
            [4.415, 0.478, z],
            [4.37, 0.424, z],
          ],
          0.004,
          pad,
        )
    }
  }
  for (const s of sides) {
    for (const x of [3.93, 4.066, 4.15, 4.292]) {
      block([x, 0.502, 0.159 * s], [0.014, 0.098, 0.012], metal, 0.003)
      rod([x, 0.541, 0.16 * s], [x, 0.541, 0.171 * s], 0.006, brass, 0.006, 6)
    }
  }
  // Mirror fairing on the hatch, silvered face towards the pilot.
  const hoodY = pane(3.432, 0.5)[1]
  oval([3.43, hoodY + 0.017, 0], [0.077, 0.059, 0.095], frame)
  oval([3.474, hoodY + 0.033, 0], [0.033, 0.043, 0.081], black)
  oval([3.483, hoodY + 0.034, 0], [0.026, 0.038, 0.073], metal)
  // Tension tube behind the hinge, porcelain IN-88, lead-in through
  // the centre spine of the two-piece fixed hood and down to the set.
  const y = pane(3.96, 0.5)[1]
  block([3.962, y + 0.024, 0], [0.061, 0.046, 0.039], frame, 0.006)
  rod([3.957, y + 0.024, 0], [3.983, 0.876, 0], 0.011, metal)
  rod([3.975, 0.873, 0], [4.295, 0.887, 0], 0.0127, metal, 0.011)
  rod([4.29, 0.887, 0], [4.452, 0.895, 0], 0.0025, black)
  rod([4.35, 0.89, 0], [4.422, 0.894, 0], 0.0125, white)
  for (const x of [4.354, 4.382, 4.415]) rod([x, 0.892, 0], [x + 0.007, 0.893, 0], 0.015, white)
  const gland = pane(4.39, 0.5)[1]
  rod([4.39, gland - 0.008, 0], [4.39, gland + 0.025, 0], 0.014, black, 0.009)
  tube(
    [
      [4.45, 0.895, 0],
      [4.427, 0.804, 0],
      [4.39, gland + 0.024, 0],
      [4.39, gland - 0.012, 0],
      [4.296, 0.602, 0],
    ],
    0.002,
    black,
  )
  assemble(parent, parts, 1)
}
