import * as T from 'three'
import { assemble, type FlightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { airman, armouredSeat, armyKit, flightControls } from './uh1hCrew'
import { doorStation, machineGun } from './uh1hDoors'
import { chinookConsoles, chinookPanel, thrustPlate } from './ch47aPanel'
import { floor } from './ch47aShape'
import type { Grip } from './crewContacts'

const sides = [-1, 1]
const bayX = 3.05
const waist = 0.93,
  reach = 0.849

// Two real crew positions, not seats: crew chief at the right window,
// door gunner on the left. Both face outboard, feet on the cabin deck.
// The M24 pintle axes sit on short brackets forward of the cross tubes.
function windowStation(root: T.Group, k: FlightKit, s: number) {
  const person = airman(root, k, true, s > 0 ? 'Door gunner' : 'Crew chief')
  person.rotation.y = (s * Math.PI) / 2
  person.position.set(bayX, floor + waist, reach * s)
  const harness = workshop(person)
  harness.tube(
    [
      [0.164, 0.164, 0.119],
      [0.223, 0.013, 0.31],
      [0.162, 0.246, 0.42],
      [0.088, 0.734, 0.48],
      [0.009, 1.035, 0.48],
    ],
    0.0056,
    k.rubber,
  ).name = 'Interphone extension'
  const tether = new T.CatmullRomCurve3([
    new T.Vector3(0.117, 0.123, -0.09),
    new T.Vector3(0.246, 0.18, -0.268),
    new T.Vector3(0.248, 0.499, -0.327),
    new T.Vector3(0.148, 1.034, -0.38),
  ])
  harness.mesh(
    grid(22, 2, (u, v) => {
      const p = tether.getPoint(u)
      return [p.x, p.y, p.z + 0.042 * (v - 0.5), u, v]
    }),
    k.web,
  ).name = 'Safety tether'
  const parts = new T.Group()
  const { block, rod, tube, mesh } = workshop(parts)
  const olive = paint('#61634d', 0.79, 0.16)
  const parker = paint('#393c3a', 0.49, 0.53)
  const dark = paint('#222623', 0.6, 0.34)
  const fabric = paint('#6d6a53', 0.91, 0.03)
  const { steel } = k
  // Work in the same local M60D coordinates as the M23 body. Only
  // the gun itself and the hand contacts are shared with the Huey.
  const mount = new T.Group()
  mount.name = (s > 0 ? 'Port' : 'Starboard') + ' M24 window mount and M60D'
  const [, y, z] = doorStation.position(1)
  mount.position.set(bayX, floor + waist - y, (reach - z) * s)
  mount.rotation.y = s > 0 ? 0 : Math.PI
  root.add(mount)
  machineGun(parts, parker, dark, steel)
  // TM 55-1520-209-10 figs 4-3 and 4-4. Cross tube, quick-release
  // pins, welded extension, clevis, ammo can and soft ejection bag.
  for (const a of sides) {
    block([a * 0.441, 1.07, 1.154], [0.056, 0.182, 0.098], olive, 0.007)
    rod([a * 0.397, 1.072, 1.143], [a * 0.457, 1.072, 1.143], 0.035, parker)
    rod([a * 0.422, 1.031, 1.143], [a * 0.422, 1.145, 1.143], 0.009, steel)
    tube(
      [
        [a * 0.422, 1.14, 1.143],
        [a * 0.379, 1.185, 1.144],
        [a * 0.36, 1.108, 1.153],
        [a * 0.411, 1.067, 1.16],
      ],
      0.0026,
      dark,
    )
    rod([a * 0.22, 1.072, 1.143], [a * 0.399, 1.072, 1.143], 0.027, olive)
    block([0.048 * a, 1.247, 1.465], [0.014, 0.084, 0.064], parker, 0.005)
    rod([a * 0.025, 1.272, 1.465], [a * 0.061, 1.272, 1.465], 0.013, steel, 0.012, 8)
    block([a * 0.447, 2.139, 0.671], [0.119, 0.097, 0.142], olive, 0.012)
    rod([a * 0.447, 2.118, 0.613], [a * 0.447, 2.118, 0.766], 0.023, parker)
  }
  rod([-0.417, 1.072, 1.143], [0.417, 1.072, 1.143], 0.024, parker)
  block([0, 1.081, 1.299], [0.051, 0.042, 0.342], olive, 0.009)
  rod([0, 1.073, 1.465], [0, 1.216, 1.465], 0.026, steel)
  for (const h of [1.093, 1.188]) rod([0, h, 1.465], [0, h + 0.024, 1.465], 0.034, parker)
  block([0, 1.213, 1.465], [0.117, 0.019, 0.066], parker, 0.005)
  block([0.137, 1.21, 1.447], [0.146, 0.18, 0.312], olive, 0.012)
  block([0.137, 1.304, 1.447], [0.151, 0.015, 0.321], parker, 0.004)
  for (const z of [1.327, 1.555]) block([0.207, 1.208, z], [0.013, 0.165, 0.026], parker, 0.002)
  block([0.051, 1.294, 1.437], [0.039, 0.057, 0.213], parker, 0.005)
  for (let i = 0; i < 9; i++) {
    const u = i / 8,
      x = 0.041 + u * 0.106,
      y = 1.348 + 0.029 * Math.sin(Math.PI * u) - 0.031 * u
    rod([x, y, 1.364], [x, y, 1.423], 0.005, k.brass, 0.004, 7)
    rod([x, y, 1.39], [x, y, 1.407], 0.006, dark, 0.006, 7)
  }
  const bag = (u: number, v: number): P => {
    const a = 2 * Math.PI * u
    const wrinkle = 0.005 * Math.sin(a * 4 + v * 15) + 0.003 * Math.cos(v * 32 - a * 6)
    const rounded = (n: number) => Math.sign(n) * Math.abs(n) ** 0.4
    return [
      -0.134 + (0.076 + wrinkle) * rounded(Math.cos(a)),
      1.099 + 0.199 * v + 0.014 * Math.sin(a) * v,
      1.452 + (0.14 + wrinkle) * rounded(Math.sin(a)),
    ]
  }
  mesh(
    grid(34, 12, (u, v) => [...bag(u, v), u, v], true),
    fabric,
  )
  for (const v of [0, 1]) {
    const center: P = [-0.134, v ? 1.328 : 1.074, 1.452]
    mesh(
      grid(
        34,
        3,
        (u, f) => {
          const [x, y, z] = bag(u, v)
          return [x + (center[0] - x) * f, y + (center[1] - y) * f, z + (center[2] - z) * f, u, f]
        },
        !!v,
      ),
      fabric,
    )
    tube(
      Array.from({ length: 35 }, (_, i) => bag(i / 34, v)),
      0.004,
      olive,
    )
  }
  tube(
    [
      [-0.037, 1.333, 1.373],
      [-0.146, 1.335, 1.318],
      [-0.211, 1.304, 1.436],
      [-0.186, 1.327, 1.585],
      [-0.041, 1.313, 1.55],
    ],
    0.007,
    parker,
  )
  tube(
    [
      [-0.16, 1.139, 1.316],
      [-0.167, 1.19, 1.306],
      [-0.162, 1.232, 1.302],
      [-0.183, 1.303, 1.341],
    ],
    0.004,
    dark,
  )
  assemble(mount, parts, 1)
}

// The flight engineer lies aft of the hatch, watching the sling through
// the opening in the floor. Local forward (-X) is now down. The heels
// and trouser knees are extended, with fingers braced on the side rails.
function engineer(root: T.Group, k: FlightKit) {
  const grip = (s: number): Grip => ({
    start: [-0.117, 0.263, s * 0.347],
    end: [-0.117, 0.368, s * 0.347],
    radius: 0.014,
  })
  const station = new T.Group()
  station.name = 'Load hatch observer'
  station.position.set(7.79, floor + 0.174, 0.01)
  station.rotation.z = Math.PI / 2
  root.add(station)
  const person = airman(station, k, true, 'Flight engineer', grip)
  const fixtures = workshop(station)
  for (const s of sides) {
    const { start, end } = grip(s)
    fixtures.rod(start, end, 0.014, k.dark)
    for (const point of [start, end]) {
      fixtures.rod([-0.174, point[1], point[2]], point, 0.013, k.steel)
      fixtures.block([-0.173, point[1], point[2]], [0.013, 0.044, 0.044], k.dark, 0.007)
    }
  }
  fixtures.block([0.156, 0.35, 1.14], [0.091, 0.085, 0.143], k.dark, 0.008)
  fixtures.rod([0.156, 0.35, 1.089], [0.156, 0.35, 1.064], 0.014, k.steel)
  workshop(person).tube(
    [
      [0.164, 0.164, 0.119],
      [0.125, -0.079, 0.307],
      [0.027, -0.16, 0.42],
      [0.02, -0.01, 0.84],
      [0.156, 0.35, 1.075],
    ],
    0.005,
    k.rubber,
  ).name = 'Interphone extension'
}

export function chinookCrew(root: T.Group) {
  const k = armyKit('ch47a')
  k.helmet.color.set('#52583e')
  const legend = thrustPlate()
  for (const s of sides) {
    const station = new T.Group()
    station.name = s < 0 ? 'Pilot station' : 'Copilot station'
    station.position.set(1.61, 1.98, 0.57 * s)
    root.add(station)
    armouredSeat(station, k, s)
    flightControls(station, k, legend)
    airman(station, k, false, s < 0 ? 'Pilot' : 'Copilot')
    if (s < 0) chinookConsoles(station, k)
  }
  chinookPanel(root, k)
  for (const s of sides) windowStation(root, k, s)
  engineer(root, k)
  return k
}
