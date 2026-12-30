import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { assemble, type FlightKit } from './flightKit'
import { belly } from './ah1gShape'
import { airman, armouredSeat, armyKit, flightControls } from './uh1hCrew'
import { collectivePlate } from './uh1hPanel'
import { cobraPanels, sightGrip } from './ah1gPanel'

const sides = [-1, 1]
const lerp = T.MathUtils.lerp

// Bow instrument shelf, raised pilot floor and the two inner sill rails
// follow the airframe. The two armoured seats are 240 mm apart in height.
function tub(root: T.Group, k: FlightKit) {
  const parts = new T.Group()
  const { mesh, block, rod, tube } = workshop(parts)
  const liner = k.helmet.clone()
  liner.name = 'Cobra cockpit enamel'
  liner.color.set('#59605a')
  block([1.54, 0.87, 0], [1.01, 0.03, 0.655], liner, 0.006)
  block([0.926, 0.87, 0], [0.243, 0.03, 0.565], liner, 0.006)
  block([2.77, 1.108, 0], [1.51, 0.034, 0.79], liner, 0.006)
  block([2.016, 1.297, 0], [0.042, 0.85, 0.788], liner, 0.008)
  block([0.825, 1.135, 0], [0.043, 0.512, 0.598], liner, 0.014)
  block([3.472, 1.633, 0], [0.077, 1.026, 0.766], liner, 0.021)
  block([3.48, 2.185, 0], [0.078, 0.168, 0.59], liner, 0.03)
  for (const s of sides) {
    const rail = (u: number, d: number): P => {
      const x = lerp(0.9, 3.54, u)
      const [, y, z] = belly(x, s, 1)
      return [x, y - 0.032, z - s * d]
    }
    mesh(
      grid(52, 2, (u, v) => [...rail(u, 0.005 + v * 0.055), u, v], s < 0),
      liner,
    )
    tube(
      Array.from({ length: 34 }, (_, i) => rail(i / 33, 0.016)),
      0.012,
      k.rubber,
    )
    for (let i = 0; i < 18; i++) {
      const [x, y, z] = rail((i + 0.5) / 18, 0.042)
      rod([x, y - 0.002, z], [x, y + 0.004, z], 0.005, k.steel, 0.004, 6)
    }
    for (const [x, y, z] of [
      [1.946, 1.675, 0.301],
      [3.233, 1.877, 0.331],
    ]) {
      // Air duct, flexible elbow and swivelling outlet behind each seat.
      tube(
        [
          [x + 0.045, y - 0.326, z * s],
          [x + 0.035, y - 0.086, z * s],
          [x, y - 0.025, z * s],
          [x - 0.057, y, z * s],
        ],
        0.03,
        k.rubber,
      )
      rod([x - 0.055, y, z * s], [x - 0.092, y + 0.014, (z - 0.01) * s], 0.036, liner, 0.041)
      rod([x - 0.091, y + 0.014, (z - 0.01) * s], [x - 0.101, y + 0.018, (z - 0.013) * s], 0.033, k.dark)
      for (let i = 0; i < 5; i++) {
        const h = y - 0.1 - i * 0.042
        rod([x + 0.04, h, z * s], [x + 0.04, h + 0.009, z * s], 0.032, liner)
      }
    }
    block([2.054, 1.31, s * 0.35], [0.07, 0.398, 0.081], k.rubber, 0.011)
    rod([2.067, 1.254, s * 0.32], [2.125, 1.746, s * 0.361], 0.015, k.dark)
    // The pilot's switch boxes slope aft. Seat two flanged webs under
    // each box without closing the inboard recess beside the seat.
    for (const x of [2.545, 3.04]) {
      const top = 1.534 - (x - 2.49) * Math.tan(0.084) - 0.31 / Math.cos(0.084)
      const foot = 1.125,
        z = 0.342 * s
      block([x, foot + 0.004, z], [0.073, 0.01, 0.094], k.dark, 0.003)
      block([x, (top + foot) / 2, z], [0.024, top - foot, 0.086], liner, 0.004)
      block([x, top, z], [0.076, 0.013, 0.099], k.dark, 0.003).rotation.z = -0.084
      for (const dx of [-0.027, 0.027])
        rod([x + dx, foot, z], [x + dx, foot + 0.015, z], 0.007, k.steel, 0.007, 6)
    }
    // Paired lugs and padded upper edge on the back of the forward tub.
    block([2.006, 1.712, s * 0.253], [0.052, 0.051, 0.055], k.dark, 0.006)
    rod([2.012, 1.716, s * 0.253], [2.045, 1.716, s * 0.253], 0.009, k.steel, 0.009, 6)
  }
  rod([2.013, 1.722, -0.36], [2.013, 1.722, 0.36], 0.017, k.rubber)
  // Instrument support and the avionics rack aft of the pilot.
  block([1.061, 1.26, 0], [0.21, 0.42, 0.197], k.dark, 0.014)
  block([2.284, 1.502, 0], [0.174, 0.274, 0.379], k.dark, 0.009)
  block([3.355, 1.645, 0], [0.19, 0.767, 0.553], k.dark, 0.018)
  for (const z of [-0.152, 0.152]) {
    block([3.377, 2.058, z], [0.148, 0.118, 0.203], liner, 0.012)
    for (let i = 0; i < 7; i++)
      rod([3.31 + i * 0.019, 2.117, z - 0.08], [3.31 + i * 0.019, 2.117, z + 0.08], 0.004, k.dark, 0.004, 7)
    tube(
      [
        [3.304, 2.061, z],
        [3.261, 2.066, z],
        [3.243, 2.014, z + 0.026],
        [3.262, 1.922, z + 0.104],
      ],
      0.008,
      k.rubber,
    )
  }
  const group = new T.Group()
  group.name = 'Stepped tandem cockpit and ventilation'
  root.add(group)
  assemble(group, parts, 1)
}

// The gunner has emergency flight controls by his forearms, leaving the
// space between his knees clear for the articulated sight.
function sideControls(station: T.Group, k: FlightKit) {
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
  const { dark, rubber, steel } = k
  block([-228, -43, -299], [115, 164, 66], dark, 9)
  rod([-229, 25, -299], [-229, 87, -299], 18, steel)
  for (let i = 0; i < 4; i++)
    rod([-229, 27 + i * 10, -299], [-229, 37 + i * 10, -299], 28 - i * 3, rubber, 22 - i * 3, 12)
  rod([-229, 85, -299], [-205, 175, -299], 16, rubber, 15)
  block([-208, 178, -299], [48, 37, 42], rubber, 8)
  rod([-195, 191, -300], [-195, 203, -300], 8, k.stripe)
  tube(
    [
      [41, -163, 262],
      [-29, -39, 260],
      [-161, 67, 255],
      [-246, 89, 255],
    ],
    15,
    dark,
  )
  rod([-187, 74, 255], [-295, 101, 255], 19, rubber, 17)
  block([-310, 105, 255], [53, 44, 55], dark, 6)
  for (const z of [239, 271]) rod([-314, 123, z], [-308, 135, z], 4, steel, 4, 8)
  assemble(station, parts)
}

export function cobraCrew(root: T.Group) {
  const k = armyKit('ah1g')
  tub(root, k)
  for (const gunner of [false, true]) {
    const station = new T.Group()
    station.name = gunner ? 'Gunner station' : 'Pilot station'
    station.position.set(gunner ? 1.69 : 2.96, gunner ? 1.31 : 1.55, 0)
    root.add(station)
    armouredSeat(station, k, gunner ? 1 : -1)
    flightControls(station, k, gunner ? undefined : collectivePlate())
    if (gunner) sideControls(station, k)
    cobraPanels(station, k, gunner)
    airman(station, k, false, gunner ? 'Gunner' : 'Pilot', gunner ? sightGrip : undefined)
  }
  return k
}
