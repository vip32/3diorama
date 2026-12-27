import * as T from 'three'
import { canopyFrames } from './canopy'
import { consoleDetails } from './consoleDetails'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { aviator } from './pilot'
import { flightSeat } from './seat'
import { instruments, topEdge } from './f8ePanel'
import { canopy, opening, sill } from './f8eShape'

const { PI, sin, cos } = Math
const { lerp } = T.MathUtils
const [front, back] = opening
const seatX = 2.69,
  seatY = 0.203
const panelX = 2.256,
  panelY = 0.404
const sides = [-1, 1]
const gull = '#b7b6ac',
  ink = '#1c2021'

// In profile the windshield bow inclines forward and the clamshell's
// trailing arch slopes aft. Their projections also curve in plan view.
const bow = (v: number) => 2.268 - 0.177 * sin(PI * v)
const arch = (v: number) => 3.324 + 0.198 * sin(PI * v)
const rail = (x: number) => canopy(x, 1)[2]

function glazing(root: T.Group, kit: FlightKit) {
  const { mesh } = workshop(root)
  const glass = new T.MeshPhysicalMaterial({
    name: 'Crusader canopy',
    color: '#a0b8bd',
    transparent: true,
    opacity: 0.18,
    roughness: 0.073,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  })
  mesh(
    grid(104, 72, (u, v) => [...canopy(lerp(front, arch(v), u), v), u, v], true),
    glass,
  ).name = 'Perspex hood'
  const parts = new T.Group()
  const w = workshop(parts)
  const enamel = kit.helmet.clone()
  enamel.name = 'Canopy fairing'
  enamel.color.set(gull)
  enamel.metalness = 0.19
  const seal = paint(ink, 0.52, 0.11)
  const { rubber, steel, dark } = kit
  // Sheet metal behind the glazing runs back over the hinge arms.
  w.mesh(
    grid(24, 72, (u, v) => [...canopy(lerp(arch(v), back, u), v), u, v], true),
    enamel,
  )
  // Mask the base rail under the clear shell. The fixed screen has
  // a narrow black border and the hood carries a wider painted flange.
  for (const s of sides) {
    for (const fixed of [true, false]) {
      w.mesh(
        grid(
          34,
          7,
          (u, t) => {
            const v = s < 0 ? t * 0.055 : 1 - t * 0.055
            const x = fixed ? lerp(front, bow(v), u) : lerp(bow(v), arch(v), u)
            const [, y, z] = canopy(x, v)
            return [x, y, z + s * 0.001, u, t]
          },
          s < 0,
        ),
        fixed ? seal : enamel,
      )
    }
  }

  canopyFrames(root, kit, canopy, (bar) => {
    bar((v) => [front, v], 0.018, ink)
    bar((v) => [bow(v) - 0.018, v], 0.019, ink)
    bar((v) => [bow(v) + 0.028, v], 0.025, gull)
    bar((v) => [arch(v), v], 0.024, gull)
    for (const v of [0.043, 0.957]) {
      bar((u) => [lerp(front, bow(v), u), v], 0.015, ink)
      bar((u) => [lerp(bow(v), arch(v), u), v], 0.017, gull)
    }
    // The central windscreen is bounded by an oval, not by two straight
    // bars. Trace it from the IR sensor fairing to just ahead of the bow.
    for (const s of sides) {
      bar((u) => [1.65 - 0.394 * cos(PI * u), 0.5 + s * 0.166 * sin(PI * u)], 0.014, ink)
    }
  })
  for (const s of sides) {
    const end = s > 0 ? 1 : 0
    const edge = (x: number, offset: number): P => {
      const [, y, z] = canopy(x, end)
      return [x, y + 0.01, z + s * offset]
    }
    w.tube(
      Array.from({ length: 42 }, (_, i) => edge(lerp(2.27, back, i / 41), -0.003)),
      0.011,
      rubber,
    )
    for (const x of [2.302, 2.644, 2.96, 3.257, 3.518, 3.877]) {
      w.rod(edge(x - 0.036, -0.02), edge(x + 0.036, -0.02), 0.008, steel)
      const [, y, z] = edge(x, -0.018)
      w.block([x, y - 0.017, z], [0.042, 0.036, 0.031], dark, 0.003)
    }
    const [, y, z] = edge(3.83, -0.005)
    w.rod([3.829, y + 0.026, z], [3.829, y + 0.026, z + s * 0.011], 0.017, dark, 0.017, 16)
    w.rod([3.829, y + 0.026, z + s * 0.01], [3.829, y + 0.026, z + s * 0.013], 0.012, steel, 0.012, 8)
  }
  // Three small rear-view mirrors attached to the inside of the forward
  // canopy bow. Reflective metal uses the same environment as the glazing.
  const silver = paint('#929ea1', 0.084, 0.94)
  for (const s of [-1, 0, 1]) {
    const v = 0.5 + 0.236 * s
    const [x, y, z] = canopy(bow(v) + 0.023, v)
    const centre: P = [x + 0.027, y - 0.048, z - 0.035 * s]
    w.rod([x, y, z], centre, 0.006, dark)
    const width = s ? 0.103 : 0.134
    w.block(centre, [0.017, 0.049, width], rubber, 0.008).rotation.set(0.6 * s, -0.26 * s, 0.13)
    w.block(
      [centre[0] + 0.009, centre[1] + 0.001, centre[2] + s * 0.002],
      [0.003, 0.041, width - 0.009],
      silver,
      0.001,
    ).rotation.set(0.6 * s, -0.26 * s, 0.13)
  }
  // External canopy release inset in the port flange, Fig. 1-19.
  for (const [offset, r, m] of [
    [0.003, 0.013, dark],
    [0.012, 0.008, steel],
  ] as const) {
    w.tube(
      Array.from({ length: 13 }, (_, i) => {
        const [x, y, z] = canopy(2.52 + (0.19 * i) / 12, 0.977)
        return [x, y, z + offset]
      }),
      r,
      m,
    )
  }
  const [x, y, z] = canopy(2.527, 0.977)
  w.rod([x, y, z], [x, y, z + 0.015], 0.014, rubber, 0.014, 14)
  assemble(root, parts, 1)
}

function tub(root: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, block, rod, tube } = workshop(parts)
  const { rubber, dark, steel } = kit
  const lining = kit.helmet.clone()
  lining.name = 'Cockpit sidewalls'
  lining.color.set('#737c7c')
  const cover = kit.cloth.clone()
  cover.name = 'Glare shield canvas'
  cover.color.set('#282c2a')
  // Fabric boot over the instrument shroud. The edge follows every
  // step in the board, including the raised centre over the radar.
  const deck = (u: number, v: number): P => {
    const x = lerp(front, panelX, v)
    const w = Math.min(0.305, rail(x) * 0.94)
    const z = (1 - 2 * u) * w
    const y = sill(x) - 0.006
    const crease = 0.003 * sin(67 * u + 5 * v) * sin(PI * v)
    return [x, lerp(y, panelY + topEdge(z), v ** 2.5) + crease, z]
  }
  mesh(
    grid(104, 42, (u, v) => [...deck(u, v), u, v]),
    cover,
  )
  const floor = 0.019
  const bulkhead = 3.155
  for (const s of sides) {
    mesh(
      grid(
        38,
        5,
        (u, v) => {
          const [x, y, z] = deck(s > 0 ? 0 : 1, u)
          return [x, lerp(y, sill(x), v), lerp(z, s * rail(x), v), u, v]
        },
        s > 0,
      ),
      rubber,
    )
    mesh(
      grid(
        74,
        7,
        (u, v) => {
          const x = lerp(panelX, bulkhead, u)
          return [x, lerp(sill(x), floor, v), s * lerp(rail(x), 0.398, v), u, v]
        },
        s > 0,
      ),
      lining,
    )
    // Hydraulic actuator and wiring under the aft shelf.
    rod([3.02, 0.428, s * 0.252], [3.223, 0.794, s * 0.179], 0.017, dark, 0.019, 14)
    const hinge = 0.5 + s * 0.1
    rod([3.223, 0.794, s * 0.179], canopy(arch(hinge), hinge), 0.009, steel)
    tube(
      [
        [2.994, 0.327, s * 0.189],
        [3.065, 0.51, s * 0.214],
        [3.087, 0.519, s * 0.274],
        [3.17, 0.476, s * 0.332],
      ],
      0.008,
      rubber,
    )
    block([3.093, 0.445, 0.272 * s], [0.217, 0.057, 0.127], dark, 0.01)
    block([3.081, 0.249, 0.265 * s], [0.159, 0.459, 0.067], lining, 0.013)
    for (const x of [3.01, 3.119]) rod([x, 0.471, s * 0.27], [x, 0.48, s * 0.27], 0.008, steel)
  }
  block([(panelX + bulkhead) * 0.5, floor, 0], [bulkhead - panelX, 0.016, 0.8], rubber, 0.004)
  // Lower footwell wall, aft pressure bulkhead and equipment shelf. Close
  // the top behind the seat with an arch matching the clamshell.
  for (const x of [panelX - 0.012, bulkhead]) {
    mesh(
      grid(
        29,
        6,
        (u, v) => {
          const top = x < panelX ? sill(x) : sill(bulkhead)
          return [x, lerp(floor, top, v), (2 * u - 1) * lerp(0.398, rail(x), v), u, v]
        },
        x < panelX,
      ),
      dark,
    )
  }
  mesh(
    grid(72, 10, (u, v) => {
      const [x, y, z] = canopy(arch(u), u)
      return [
        lerp(bulkhead, x, v),
        lerp(sill(bulkhead), y, v),
        lerp((2 * u - 1) * rail(bulkhead), z, v),
        u,
        v,
      ]
    }),
    rubber,
  )
  for (const s of sides) {
    mesh(
      grid(14, 3, (u, v) => {
        const x = lerp(bulkhead, arch(0), u)
        return [x, lerp(sill(bulkhead), sill(x), v), s * lerp(rail(bulkhead), rail(x), v), u, v]
      }),
      dark,
    )
  }
  assemble(root, parts, 1)
}

// The Mk F5 family has a double face curtain and a horseshoe parachute
// pack. Fit the shared Martin-Baker guides and restraint anchors with the
// Crusader's drogue container, seat pan and leg restraints (Fig. 1-20).
function seat(station: T.Group, kit: FlightKit) {
  flightSeat(station, kit)
  const parts = new T.Group()
  const { mesh, block, rod, tube } = workshop(parts)
  const { rubber, steel, web, dark } = kit
  const olive = kit.vest.clone()
  olive.name = 'Parachute pack'
  olive.color.set('#737158')
  const yellow = paint('#e5b027', 0.51, 0.21)
  block([9, -27, 0], [356, 59, 407], dark, 15)
  block([5, 12, 0], [345, 41, 367], olive, 14)
  block([14, -118, 0], [268, 146, 320], dark, 11)
  // Drogue gun, telescoping centre rail, braided withdrawal line.
  rod([281, 5, 0], [347, 608, 0], 24, dark, 21)
  rod([325, 398, 0], [349, 620, 0], 13, steel, 13, 16)
  block([260, 606, 0], [151, 40, 232], olive, 15)
  tube(
    [
      [325, 591, -85],
      [308, 624, -70],
      [280, 630, -40],
      [249, 627, -41],
      [239, 621, -71],
    ],
    4,
    web,
  )
  block([260, 626, 27], [63, 7, 28], dark, 3)
  rod([238, 626, 22], [238, 626, 33], 4, steel)
  rod([280, 626, 17], [280, 626, 39], 5, steel)
  for (const s of sides) {
    block([15, 44, s * 193], [341, 114, 19], dark, 8)
    block([130, -149, s * 321], [410, 62, 81], dark, 9)
    block([-100, -50, s * 321], [476, 201, 83], dark, 8)
    block([201, 459, 139 * s], [76, 211, 38], olive, 16).rotation.z = -0.106
    rod([297, 319, s * 180], [319, 558, s * 180], 13, dark, 16, 14)
    rod([308, 441, s * 180], [310, 459, s * 180], 16, steel, 16, 12)
    tube(
      [
        [319, 555, s * 180],
        [333, 592, s * 163],
        [318, 614, s * 126],
        [299, 622, s * 103],
      ],
      5,
      rubber,
    )
    for (const x of [-113, -34, 82]) rod([x, 56, s * 199], [x, 56, s * 207], 5, steel, 5, 6)
    // The pair of webbing loops pass outside the headrest and under
    // the pack flap. Sloped guide rails keep the face curtain clear.
    mesh(
      grid(
        24,
        5,
        (u, v) => {
          const h = 365 + u * 204
          return [
            144 + 24 * u - 6 * sin(u * PI),
            h,
            s * (137 + 11 * sin(u * PI)) + 29 * (v - 0.5),
            u,
            v * 0.22,
          ]
        },
        true,
      ),
      web,
    )
    block([155, 439, s * 144], [11, 29, 39], steel, 4)
    block([149, 439, s * 144], [4, 21, 30], olive, 1)
    rod([-137, 60, 205 * s], [-131, 83, 205 * s], 5, steel)
    rod([-132, 83, 205 * s], [-96, 91, 205 * s], 7, yellow, 7, 10)
  }
  assemble(station, parts)
}

// Map the red checks on the visor housing and twin crown stripes in
// helmet-local coordinates, from the VF-211 officers' photograph of 1966.
function helmetPaint(pilot: T.Group, kit: FlightKit) {
  const head = pilot.getObjectByName('Flight helmet and sun visor')!
  const shell = head.getObjectByName(kit.helmet.name) as T.Mesh
  const material = kit.helmet.clone()
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d')!
  c.drawImage(kit.helmet.map!.image as HTMLCanvasElement, 0, 0, 512, 1024)
  c.globalCompositeOperation = 'multiply'
  c.fillStyle = '#bd3329'
  // Map across the helmet in millimetres and over the crown in radians.
  c.translate(256, 256)
  c.scale(2, 512 / PI)
  // End the checks at the raised black trim of the visor housing.
  c.save()
  c.beginPath()
  c.moveTo(-100, 0)
  c.lineTo(-100, 0.7)
  c.lineTo(0, 1.08)
  c.lineTo(100, 0.7)
  c.lineTo(100, 0)
  c.closePath()
  c.clip()
  for (let i = -5; i <= 5; i++) {
    for (let j = 0; j < 5; j++) {
      if ((i + j) % 2 === 0) c.fillRect(18 * i - 9, 0.14 + j * 0.17, 18, 0.17)
    }
  }
  c.restore()
  for (const z of [-18, 6]) c.fillRect(z, 0.99, 12, 2.38)
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  material.map = map
  shell.material = material
  const { position, uv } = shell.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const a = Math.atan2(position.getY(i) - 0.016, 0.009 - position.getX(i))
    uv.setXY(i, 0.5 + position.getZ(i) / 0.256, 0.25 + (a < -0.5 * PI ? a + 2 * PI : a) / (2 * PI))
  }
}

function crew(station: T.Group, kit: FlightKit) {
  const pilot = aviator(station, { ...kit, stripe: kit.helmet })
  helmetPaint(pilot, kit)
  // Keep the knees with the pilot so the interior view can hide them
  // while retaining both hands on the controls.
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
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
  assemble(pilot, parts)
}

function controls(station: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
  const { dark, rubber, steel } = kit
  const yellow = paint('#e9b33a', 0.54, 0.18)
  // Centre stick and single throttle in the US jet pilot's grip frame.
  block([-304, -112, 0], [92, 138, 88], dark, 9)
  rod([-311, -45, 0], [-295, 56, -17], 31, rubber, 21)
  rod([-299, 29, -15], [-291, 151, -32], 13, dark)
  rod([-292, 126, -32], [-284, 214, -32], 15, rubber, 18)
  block([-286, 217, -32], [46, 38, 53], rubber, 12)
  rod([-282, 232, -33], [-280, 244, -33], 8, dark, 10, 9)
  rod([-267, 220, -39], [-259, 220, -39], 7, kit.stripe)
  rod([-305, 218, -32], [-316, 200, -32], 5, steel, 3)
  block([-266, 89, 231], [155, 57, 79], dark, 8)
  block([-267, 117, 220], [121, 4, 19], rubber, 1)
  rod([-248, 90, 220], [-280, 181, 218], 7, steel)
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
  // Wing incidence handle and its downlock, inboard of the port rail.
  block([-181, 144, 368], [114, 40, 43], dark, 4)
  rod([-214, 158, 358], [-183, 217, 339], 5, steel)
  block([-182, 217, 338], [56, 20, 19], yellow, 4).rotation.z = -0.073
  rod([-168, 160, 346], [-141, 190, 336], 6, dark)
  block([-139, 193, 335], [28, 18, 15], kit.stripe, 4)
  assemble(station, parts)
}

export function cockpit(root: T.Group) {
  const kit = flightKit('usaf')
  kit.badge = undefined
  kit.stripe.color.set('#b63027')
  kit.cloth.color.set('#70745b')
  kit.vest.color.set('#656444')
  kit.web.color.set('#a8ac90')
  const station = new T.Group()
  station.name = 'Pilot station'
  root.add(station)
  station.position.set(seatX, seatY, 0)
  seat(station, kit)
  consoleDetails(station, kit)
  crew(station, kit)
  controls(station, kit)
  instruments(root, kit, panelX, panelY)
  tub(root, kit)
  glazing(root, kit)
}
