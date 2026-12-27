import * as T from 'three'
import { canopyFrames } from './canopy'
import { consoleDetails } from './consoleDetails'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { aviator } from './pilot'
import { instruments, rake, topEdge } from './f105dPanel'
import { canopy, opening, sill } from './f105dShape'

const { PI, cos, sin } = Math
const { lerp } = T.MathUtils
const tau = PI * 2
const sides = [-1, 1]
const [front, back] = opening
const seatX = 6.665,
  seatY = 0.53
const panelX = 6.225,
  panelY = 0.776
const silver = '#b7b7b2'
const graphite = '#282b2a'

// The fixed bow leans forward at the crown while the rear arch sweeps
// back towards the long spine. Measure the silvery sill on 62-4234.
const bow = (v: number) => 6.202 - 0.177 * sin(PI * v)
const arch = (v: number) => 7.062 + 0.222 * sin(PI * v)
const rail = (x: number) => canopy(x, 1)[2]

function glazing(root: T.Group, kit: FlightKit) {
  const glass = new T.MeshPhysicalMaterial({
    name: 'Thunderchief canopy',
    color: '#a1b5b6',
    transparent: true,
    opacity: 0.17,
    roughness: 0.078,
    metalness: 0.095,
    clearcoat: 1,
    clearcoatRoughness: 0.061,
    depthWrite: false,
  })
  workshop(root).mesh(
    grid(104, 72, (u, v) => [...canopy(lerp(front, arch(v), u), v), u, v], true),
    glass,
  ).name = 'Perspex hood'
  const parts = new T.Group()
  const { mesh, tube, rod, block } = workshop(parts)
  const { rubber, steel, dark } = kit
  const alloy = kit.helmet.clone()
  alloy.name = 'Canopy flange'
  alloy.color.set(silver)
  alloy.metalness = 0.61
  const lining = paint(graphite, 0.64, 0.21)
  mesh(
    grid(16, 54, (u, v) => [...canopy(lerp(arch(v), back, u), v), u, v], true),
    alloy,
  )
  // Wide lower hood rails with a black rubber bed under the glass.
  for (const s of sides) {
    for (const fixed of [true, false]) {
      mesh(
        grid(
          44,
          8,
          (u, t) => {
            const dv = t * (fixed ? 0.043 : 0.067)
            const v = s < 0 ? dv : 1 - dv
            const x = fixed ? lerp(front, bow(v), u) : lerp(bow(v), arch(v), u)
            const [, y, z] = canopy(x, v)
            return [x, y, z + s * 0.0015, u, t]
          },
          s < 0,
        ),
        alloy,
      )
    }
    const edge = (x: number, offset: number): P => [x, sill(x) + 0.01, s * (rail(x) + offset)]
    tube(
      Array.from({ length: 45 }, (_, i) => edge(lerp(6.225, back, i / 44), -0.005)),
      0.012,
      rubber,
    )
    for (const x of [6.283, 6.476, 6.685, 6.88, 7.067]) {
      rod(edge(x - 0.038, -0.023), edge(x + 0.038, -0.023), 0.008, steel)
      const [, y, z] = edge(x, -0.02)
      block([x, y - 0.012, z], [0.04, 0.034, 0.032], dark, 0.003)
    }
    const y = sill(7.13) + 0.042,
      z = s * rail(7.13)
    rod([7.13, y, z - 0.055 * s], [7.13, y, z - 0.007 * s], 0.018, dark, 0.018, 16)
    rod([7.13, y, z - 0.007 * s], [7.13, y, z - 0.005 * s], 0.012, steel, 0.012, 8)
    // The aft hinge arms extend underneath the metal rear arch.
    for (const v of [0.5 + 0.19 * s, 0.5 + 0.36 * s]) {
      const [x, y, z] = canopy(arch(v), v)
      rod([x, y, z], [x - 0.021, y - 0.052, z - 0.027 * s], 0.013, lining)
      rod([x - 0.021, y - 0.052, z - 0.027 * s], [7.255, 0.704, 0.19 * s], 0.008, steel)
    }
  }

  canopyFrames(root, kit, canopy, (bar) => {
    bar((v) => [front, v], 0.017, graphite)
    bar((v) => [bow(v) - 0.025, v], 0.029, silver)
    bar((v) => [bow(v) + 0.024, v], 0.018, silver)
    bar((v) => [arch(v), v], 0.022, silver)
    for (const s of sides) {
      const v = s > 0 ? 0.964 : 0.036
      const aft = s > 0 ? 0.938 : 0.062
      bar((u) => [lerp(front, bow(v), u), v], 0.012, graphite)
      bar((u) => [lerp(bow(aft), arch(aft), u), aft], 0.015, silver)
      // Dark seals outlining the armoured centre windscreen.
      bar(
        (u) => {
          const v = 0.5 + s * (0.186 + 0.102 * (1 - u))
          return [lerp(front, bow(v) - 0.02, u), v]
        },
        0.011,
        graphite,
      )
    }
  })
  // Padded inner arch and the twin angled mirrors in the USAF cockpit photograph.
  tube(
    Array.from({ length: 51 }, (_, i) => {
      const v = i / 50
      const [x, y, z] = canopy(bow(v), v)
      return [x, y - 0.022 * sin(v * PI), z + 0.02 * cos(v * PI)]
    }),
    0.025,
    rubber,
  )
  const mirror = paint('#929ea1', 0.065, 0.92)
  for (const s of sides) {
    const v = 0.5 + 0.275 * s
    const [x, y, z] = canopy(bow(v), v)
    const centre: P = [x + 0.016, y - 0.072, z - 0.04 * s]
    rod([x, y, z], centre, 0.006, dark)
    block(centre, [0.015, 0.058, 0.128], rubber, 0.007).rotation.set(s * 0.84, -0.21 * s, 0.08)
    block(
      [centre[0] + 0.008, centre[1], centre[2] + s * 0.002],
      [0.003, 0.049, 0.119],
      mirror,
      0.001,
    ).rotation.set(s * 0.84, -0.21 * s, 0.08)
  }
  assemble(root, parts, 1)
}

function tub(root: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, rod, tube, block } = workshop(parts)
  const { dark, rubber, steel } = kit
  const lining = kit.helmet.clone()
  lining.name = 'Cockpit sidewalls'
  lining.color.set('#737876')
  const cover = kit.cloth.clone()
  cover.name = 'Glare shield'
  cover.color.set('#282928')
  const floor = seatY - 0.214
  const bulkhead = 7.082
  // Follow the raked panel's upper lip. The cloth lies below the sill
  // at the base of the windscreen, tight against its curved lower edge.
  const shroud = (u: number, v: number): P => {
    const z = (1 - 2 * u) * 0.3
    const edge = topEdge(z)
    const x = lerp(front, panelX - edge * sin(rake), v)
    const crease = 0.0025 * sin(69 * u + v * 5) * sin(v * PI)
    return [
      x,
      lerp(sill(x) - 0.009, panelY + edge * cos(rake), v ** 2.62) + crease,
      (1 - 2 * u) * Math.min(0.3, rail(x) * 0.97),
    ]
  }
  mesh(
    grid(94, 41, (u, v) => [...shroud(u, v), u, v]),
    cover,
  )
  for (const s of sides) {
    mesh(
      grid(
        32,
        5,
        (u, v) => {
          const [x, y, z] = shroud(s > 0 ? 0 : 1, u)
          return [x, lerp(y, sill(x), v), lerp(z, s * rail(x), v), u, v]
        },
        s > 0,
      ),
      rubber,
    )
    mesh(
      grid(
        48,
        6,
        (u, v) => {
          const x = lerp(panelX - 0.014, bulkhead, u)
          return [x, lerp(sill(x), floor, v), s * lerp(rail(x), 0.415, v), u, v]
        },
        s > 0,
      ),
      lining,
    )
    const z = s * 0.36
    block([6.641, 0.483, z], [0.797, 0.276, 0.112], dark, 0.012)
    block([6.925, 0.497, 0.286 * s], [0.237, 0.343, 0.1], lining, 0.009)
    // Cockpit wall loom, rib and canopy actuator behind the seat.
    tube(
      [
        [6.843, 0.608, z],
        [6.951, 0.639, z * 0.85],
        [7.013, 0.694, z * 0.6],
        [7.02, 0.82, z * 0.53],
      ],
      0.009,
      rubber,
    )
    rod([7.028, 0.452, s * 0.245], [7.086, 0.893, s * 0.178], 0.018, dark)
    const v = 0.5 + 0.137 * s
    rod([7.086, 0.893, s * 0.178], canopy(arch(v), v), 0.009, steel)
    block([7.011, 0.585, s * 0.304], [0.065, 0.151, 0.037], dark, 0.007)
  }
  block([(panelX + bulkhead) * 0.5, floor, 0], [bulkhead - panelX, 0.017, 0.834], rubber, 0.004)
  for (const x of [panelX - 0.014, bulkhead]) {
    mesh(
      grid(
        32,
        6,
        (u, v) => [x, lerp(floor, sill(x), v), (2 * u - 1) * lerp(0.415, rail(x), v), u, v],
        x < panelX,
      ),
      dark,
    )
  }
  // Rear pressure bulkhead rises into the spine behind the headrest.
  mesh(
    grid(64, 12, (u, v) => {
      const [x, y, z] = canopy(arch(u), u)
      return [
        lerp(bulkhead, x, v),
        lerp(sill(bulkhead), y, v),
        lerp((2 * u - 1) * rail(bulkhead), z, v),
        u,
        v,
      ]
    }),
    lining,
  )
  assemble(root, parts, 1)
}

// Republic's own seat. Reference the exposed channel guides, pressed
// side plates, armrest grips and scooped red head pad in the Tyler seat.
function seat(station: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, rod, tube, block } = workshop(parts)
  const { dark, rubber, steel, web, vest } = kit
  const frame = kit.helmet.clone()
  frame.name = 'Seat frame'
  frame.color.set('#666d6d')
  frame.metalness = 0.36
  const pad = kit.leather.clone()
  pad.name = 'Headrest hide'
  pad.color.set('#9c3327')
  const yellow = paint('#d7a327', 0.61, 0.12)
  const rakeBack = (y: number) => 196 + 0.138 * (y - 330)
  block([12, -37, 0], [390, 54, 422], frame, 14)
  block([2, 4, 0], [378, 43, 393], vest, 14)
  block([20, -132, 0], [251, 145, 339], dark, 12)
  block([211, 215, 0], [39, 400, 398], frame, 11).rotation.z = -0.137
  for (const z of [-134, -67, 0, 67, 134]) block([175, 216, z], [52, 327, 68], vest, 19).rotation.z = -0.137
  rod([190, 351, -197], [190, 351, 197], 9, dark)
  rod([247, -117, 0], [339, 592, 0], 34, dark, 31, 18)
  rod([336, 576, 0], [343, 611, 0], 19, steel, 19, 14)
  block([246, 520, 0], [65, 193, 248], frame, 18).rotation.z = -0.137

  // Wrap a single grained cushion over the retaining plate. The front
  // has an indentation and a rounded welt following its perimeter.
  const contour = (t: number, d: number): P => {
    const power = (x: number) => Math.sign(x) * Math.abs(x) ** 0.4
    const y = 517 + 92 * power(cos(t)) * d
    const z = (101 - 0.09 * (y - 517)) * power(sin(t)) * d
    const x = rakeBack(y) - 36 - 26 * (z / 104) ** 2 + 15 * d ** 8
    return [x, y, z]
  }
  mesh(
    grid(52, 14, (u, v) => {
      const [x, y, z] = contour(tau * u, 0.001 + 0.999 * v)
      return [x, y, z, 0.5 + z / 270, 0.5 + (y - 517) / 260]
    }),
    pad,
  )
  mesh(
    grid(52, 6, (u, v) => {
      const [x, y, z] = contour(tau * u, 1)
      return [lerp(x, rakeBack(y) + 27, v), y, z, u * 2, v * 0.41]
    }),
    pad,
  )
  tube(
    Array.from({ length: 53 }, (_, i) => contour((tau * i) / 52, 0.98)),
    2.28,
    pad,
  )
  block([190, 409, 0], [19, 48, 35], web, 5).rotation.z = -0.134
  block([208, 416, 0], [54, 18, 47], dark, 6)
  block([290, 590, 0], [71, 24, 112], frame, 8)

  for (const s of sides) {
    const z = s * 195
    // Rollers in the channel, top pivot, lightening holes and retaining bolts.
    block([276, 286, s * 97], [37, 637, 34], frame, 5).rotation.z = -0.137
    block([296, 286, s * 97], [8, 622, 21], dark, 2).rotation.z = -0.137
    block([238, 510, s * 124], [58, 175, 8], frame, 2).rotation.z = -0.137
    for (const y of [451, 523, 568]) {
      const x = rakeBack(y) + 16
      rod([x, y, s * 126], [x, y, s * 129], 14, dark, 14, 16)
      rod([x, y, s * 129], [x, y, s * 134], 7, steel, 6, 6)
    }
    block([183, 230, z], [80, 352, 17], frame, 7).rotation.z = -0.137
    block([21, 49, z], [382, 130, 19], frame, 7)
    for (const x of [-139, -42, 45, 103, 167]) rod([x, 63, z], [x, 63, z + s * 16], 5, steel, 4.5, 8)
    // Keep the armrests outboard of the pilot's sleeves and tie the
    // pivot shafts back into the pan just behind the elbows.
    block([20, 181, s * 284], [262, 16, 36], frame, 5).rotation.z = 0.092
    block([16, 191, s * 284], [249, 8, 31], pad, 3).rotation.z = 0.092
    rod([130, 104, s * 201], [143, 192, s * 278], 13, frame)
    rod([134, 191, s * 274], [134, 191, s * 308], 13, steel, 12, 8)
    tube(
      [
        [-101, 163, s * 293],
        [-75, 159, s * 307],
        [33, 174, s * 310],
        [85, 189, s * 299],
      ],
      5,
      rubber,
    )
    // Yellow side loops at the pan and the narrow restraint straps.
    tube(
      [
        [-147, 46, s * 204],
        [-159, 56, s * 216],
        [-137, 123, s * 214],
        [-93, 129, s * 213],
        [-55, 105, s * 204],
      ],
      5,
      yellow,
    )
    rod([-148, 55, s * 208], [-132, 91, s * 215], 6, dark)
    tube(
      [
        [185, 311, s * 176],
        [221, 413, s * 162],
        [239, 552, s * 143],
        [264, 589, s * 133],
        [302, 591, s * 105],
      ],
      4,
      steel,
    )
    tube(
      [
        [204, 289, s * 162],
        [229, 434, s * 157],
        [253, 511, s * 138],
        [284, 569, s * 125],
        [310, 587, s * 89],
      ],
      5,
      rubber,
    )
    mesh(
      grid(
        17,
        4,
        (u, v) => {
          const y = 295 + 105 * u
          const x = rakeBack(y) - 34 - 6 * sin(u * PI)
          return [x, y, s * (110 + 19 * sin(PI * u)) + 39 * (v - 0.5), u * 0.54, v * 0.21]
        },
        true,
      ),
      web,
    )
    block([158, 362, s * 128], [13, 26, 54], steel, 4)
    block([151, 362, s * 128], [4, 18, 44], dark, 1)
  }
  assemble(station, parts)
}

function controls(station: T.Group, kit: FlightKit) {
  // The D's console tops rise twenty degrees to the outside, with a
  // short upsweep under the front row. Work on this seat's fresh meshes.
  const consoles = new T.Group()
  consoleDetails(consoles, kit)
  for (const child of consoles.children) {
    if (!(child instanceof T.Mesh)) continue
    const p = child.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const dz = Math.abs(p.getZ(i)) - 0.288
      const rise = 0.049 * T.MathUtils.smoothstep(-p.getX(i), 0.192, 0.349)
      p.setY(i, p.getY(i) + dz * Math.tan(PI / 9) + rise - 0.059)
    }
    child.geometry.computeVertexNormals()
  }
  station.add(consoles)
  const parts = new T.Group()
  const { block, rod, tube } = workshop(parts)
  const { dark, rubber, steel } = kit
  // Cranked stick, ribbed boot, collar and trim cap. The single throttle
  // and grip meet the shared jet pilot's two gauntlets.
  block([-304, -134, 0], [86, 152, 91], dark, 8)
  for (let i = 0; i < 5; i++)
    rod([-307, -62 + 14 * i, -i * 2], [-308, -48 + 14 * i, -2 - i * 2], 39 - 3 * i, rubber, 35 - 3 * i, 16)
  rod([-308, 0, -10], [-312, 77, -10], 19, kit.helmet, 16)
  rod([-312, 73, -10], [-293, 137, -32], 17, kit.helmet, 14)
  rod([-294, 118, -32], [-293, 147, -32], 18, steel, 17)
  rod([-293, 137, -32], [-284, 217, -32], 16, dark, 18)
  block([-286, 217, -32], [44, 34, 52], dark, 11)
  rod([-282, 232, -33], [-280, 244, -33], 8, rubber, 10, 9)
  rod([-267, 220, -39], [-259, 220, -39], 7, kit.stripe)
  rod([-305, 218, -32], [-316, 200, -32], 5, steel, 3)
  block([-246, 76, 237], [195, 48, 79], dark, 7)
  block([-252, 101, 220], [151, 4, 19], rubber, 1)
  rod([-245, 87, 220], [-280, 181, 218], 7, steel)
  block([-279, 180, 224], [44, 35, 69], rubber, 11)
  rod([-275, 195, 245], [-275, 201, 245], 6, kit.stripe)
  tube(
    [
      [-262, 154, 255],
      [-265, 188, 265],
      [-288, 199, 265],
      [-303, 190, 258],
    ],
    4,
    steel,
  )
  assemble(station, parts)
}

export function cockpit(root: T.Group) {
  const kit = flightKit('usaf')
  kit.badge = undefined
  kit.cloth.color.set('#737d64')
  kit.vest.color.set('#616648')
  kit.web.color.set('#a4ac8e')
  const station = new T.Group()
  station.name = 'Pilot station'
  root.add(station)
  station.position.set(seatX, seatY, 0)
  seat(station, kit)
  controls(station, kit)
  // 62-4234 in the USAF load photograph carries a plain white helmet.
  const pilot = aviator(station, { ...kit, stripe: kit.helmet })
  const knees = new T.Group()
  const { rod, block, tube } = workshop(knees)
  for (const s of sides) {
    const thigh = rod([-53, 79, 91 * s], [-294, 87, 108 * s], 73, kit.cloth, 69, 26)
    thigh.scale.z = 0.87
    block([-300, 83, 110 * s], [112, 129, 115], kit.cloth, 42)
    tube(
      [
        [-143, -39, 77 * s],
        [-176, 16, 80 * s],
        [-217, 18, 119 * s],
        [-284, 9, 142 * s],
      ],
      4,
      kit.web,
    )
  }
  assemble(pilot, knees)
  instruments(root, kit, panelX, panelY)
  tub(root, kit)
  glazing(root, kit)
}
