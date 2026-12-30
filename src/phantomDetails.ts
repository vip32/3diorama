import { canopyFrames } from './canopy'
import { crewStation, instruments } from './instruments'
import { flightKit } from './flightKit'
import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'
import { runback } from './weathering'

const tau = Math.PI * 2
const sides = [-1, 1]

// Front windscreen, two hinged hoods and the rear fixed fairing.
// Stations hold crown height, rail height and half width.
export const glazing = [
  [2.4, 0.42, 0.394, 0.071],
  [2.65, 0.558, 0.406, 0.236],
  [3.16, 0.842, 0.455, 0.379],
  [3.39, 0.964, 0.472, 0.407],
  [3.8, 1.118, 0.505, 0.426],
  [4.327, 1.223, 0.565, 0.438],
  [4.604, 1.239, 0.614, 0.434],
  [4.73, 1.235, 0.629, 0.435],
  [5.532, 1.254, 0.724, 0.434],
  [5.901, 1.225, 0.793, 0.424],
  [6.201, 1.179, 0.855, 0.441],
]
export function pane(x: number, v: number): P {
  const [high, low, width] = section(glazing, x)
  const angle = (v - 0.5) * Math.PI
  return [x, low + (high - low) * Math.cos(angle) ** 0.76, width * Math.sin(angle)]
}
// The hood, cockpit lining and outer shoulder all terminate on these
// stations. Keep all three at the same resolution across the sill.
export const front = glazing[0][0]
export const back = glazing.at(-1)![0]
export const hoodSteps = 104

export function cockpitTub(parent: T.Group, dark: T.Material, silver: T.Material) {
  const { mesh, rod, block, tube } = workshop(parent)
  const wall = paint('#353b3b', 0.68, 0.18)
  const deck = paint('#282b29', 0.73, 0.14)
  const floor = (x: number) => 0.094 + 0.109 * T.MathUtils.smoothstep(x, 4.36, 4.54)
  for (const s of sides) {
    // A folded return under each canopy rail and the inside wall down
    // to the stepped floor. The front and rear footrests sit on the steps.
    mesh(
      grid(
        hoodSteps,
        4,
        (u, v) => {
          const x = front + (back - front) * u
          const [, low, w] = section(glazing, x)
          return [x, low - 0.025 + 0.016 * Math.sin(v * Math.PI), s * (w + 0.049 - v * 0.085), u, v]
        },
        s < 0,
      ),
      dark,
    ).name = 'Sill return'
    mesh(
      grid(
        hoodSteps,
        5,
        (u, v) => {
          const x = front + (back - front) * u
          const [, low, w] = section(glazing, x)
          return [x, low - 0.025 + (floor(x) - low + 0.025) * v, s * (w - 0.036), u, v]
        },
        s < 0,
      ),
      wall,
    ).name = 'Cockpit side wall'
  }
  mesh(
    grid(
      hoodSteps,
      6,
      (u, v) => {
        const x = front + (back - front) * u
        const w = section(glazing, x)[2]
        return [x, floor(x), (w - 0.036) * (2 * v - 1), u, v]
      },
      true,
    ),
    deck,
  ).name = 'Stepped cockpit floor'
  for (const x of [front, back]) {
    mesh(
      grid(
        46,
        8,
        (u, v) => {
          const [, y, z] = pane(x, u)
          return [x, floor(x) + (y - floor(x)) * v, z, u, v]
        },
        x === front,
      ),
      dark,
    ).name = 'Cockpit bulkhead'
  }
  // Shelves close only the dead space ahead of the instruments and
  // behind the aft seat. The occupants sit in open wells between them.
  for (const [x0, x1] of [
    [front, 3.212],
    [5.59, back],
  ]) {
    mesh(
      grid(
        28,
        6,
        (u, v) => {
          const x = x0 + (x1 - x0) * u
          const [, low, w] = section(glazing, x)
          return [x, low - 0.031, (w - 0.035) * (2 * v - 1), u, v]
        },
        true,
      ),
      dark,
    )
    const end = x0 === front ? x1 : x0
    const [, low, w] = section(glazing, end)
    block([end, (low - 0.024 + floor(end)) / 2, 0], [0.033, low - 0.024 - floor(end), 2 * w - 0.065], wall)
  }
  // Supports for the instrument housings and the console banks that
  // were previously hidden below the single sheet spanning both tubs.
  for (const [x, y] of [
    [3.887, 0.412],
    [5.283, 0.527],
  ]) {
    const base = floor(x)
    block([x - 0.52, y + 0.092, 0], [0.18, 0.042, 0.52], dark, 0.01)
    for (const s of sides) {
      block([x - 0.52, (base + y + 0.09) / 2, 0.228 * s], [0.16, y + 0.09 - base, 0.06], wall)
      block([x - 0.092, (base + y + 0.124) / 2, s * 0.31], [0.554, y + 0.124 - base, 0.138], wall)
      block([x + 0.186, (base + y + 0.125) / 2, 0.149 * s], [0.089, y + 0.125 - base, 0.048], dark, 0.012)
      block([x - 0.204, base + 0.024, 0.162 * s], [0.703, 0.048, 0.064], wall, 0.012)
    }
  }
  // The aft of the two arches leans towards the pilot. Its centre
  // post and diagonal stays bear on the full-width shear web below.
  const base = floor(4.59)
  block([4.592, (base + 0.608) / 2, 0], [0.137, 0.608 - base, 0.848], wall).name = 'Cockpit dividing web'
  block([4.592, 0.589, 0], [0.158, 0.04, 0.847], dark)
  block([4.592, 0.906, 0], [0.103, 0.638, 0.182], dark).name = 'Centre canopy post'
  const arch = (u: number): P => {
    const [x, y, z] = pane(4.67 - 0.053 * Math.sin(Math.PI * u), u)
    return [x, y - 0.012, z * 0.979]
  }
  tube(
    Array.from({ length: 47 }, (_, i) => arch(i / 46)),
    0.016,
    dark,
  ).name = 'Arch tie'
  for (const s of sides) {
    rod([4.608, 0.589, 0.352 * s], [4.604, 0.814, 0.081 * s], 0.017, dark)
    rod([4.606, 0.596, 0.365 * s], [4.661, 0.613, 0.427 * s], 0.026, dark)
    for (const y of [0.633, 1.173]) rod([4.64, y, s * 0.065], [4.648, y, s * 0.065], 0.008, silver)
  }
}

function rearStick(parent: T.Group, dark: T.Material, rubber: T.Material, silver: T.Material) {
  // The F-4C had dual flight controls (T.O. 1F-4C-1, Fig. 1-5).
  // Keep the observer's hands on the existing side controls.
  const stick = new T.Group()
  stick.name = 'Rear flight control stick'
  parent.add(stick)
  const { rod, block, oval } = workshop(stick)
  block([5.051, 0.237, 0], [0.128, 0.077, 0.125], dark)
  rod([5.036, 0.266, 0], [5.036, 0.292, 0], 0.058, silver, 0.054)
  for (let i = 0; i < 5; i++) {
    const y = 0.286 + 0.014 * i
    const r = 0.055 - i * 0.006
    rod([5.036, y, 0], [5.036, y + 0.014, 0], r, rubber, r - 0.01)
  }
  rod([5.036, 0.34, 0], [5.01, 0.616, 0], 0.018, dark, 0.014)
  rod([5.01, 0.59, 0], [5.01, 0.608, 0], 0.026, silver, 0.024)
  rod([5.01, 0.607, 0], [5.023, 0.699, 0], 0.021, rubber, 0.023, 22)
  block([5.019, 0.705, 0], [0.056, 0.041, 0.06], rubber)
  block([4.99, 0.668, 0], [0.014, 0.049, 0.016], silver, 0.006).rotation.z = -0.16
  rod([5.046, 0.707, -0.01], [5.054, 0.707, -0.01], 0.011, silver)
  oval([5.054, 0.707, -0.01], [0.006, 0.009, 0.009], rubber)
  oval([5.02, 0.725, 0.014], [0.009, 0.007, 0.009], paint('#91372c'))
}

export function crewStations(parent: T.Group) {
  const { mesh, tube, rod, oval } = workshop(parent)
  const dark = paint('#1c2221', 0.56),
    rubber = paint('#1a1918', 0.8, 0.04)
  const silver = paint('#9a988b', 0.32, 0.68),
    yellow = paint('#eeaa26', 0.49, 0.22)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x9caeb1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.2,
  })
  const hood = mesh(
    grid(hoodSteps, 46, (u, v) => [...pane(front + (back - front) * u, v), u, v], true),
    glass,
  )
  hood.name = 'Perspex hood'
  const kit = flightKit('usaf')
  canopyFrames(parent, kit, pane, (bar) => {
    for (const [x, w] of [
      [3.285, 0.033],
      [4.529, 0.041],
      [4.67, 0.039],
      [5.967, 0.049],
      [6.087, 0.052],
      [6.184, 0.046],
    ]) {
      bar((u) => [x - 0.053 * Math.sin(Math.PI * u), u], w, x < 3.5 ? '#303432' : undefined)
    }
    for (const s of sides) {
      bar((u) => [2.4 + 3.8 * u, (s + 1) / 2], 0.041)
      bar((u) => [2.424 + 0.828 * u, 0.5 + s * (0.242 - 0.116 * u)], 0.014, '#303432')
    }
  })
  for (const s of sides) {
    const rail = Array.from({ length: 44 }, (_, i) => pane(2.4 + (3.8 * i) / 43, (s + 1) / 2))
    tube(
      rail.map(([x, y, z]) => [x, y - 0.025, z + s * 0.049] as P),
      0.01,
      silver,
    )
    for (const x of [3.43, 4.27, 4.85, 5.75]) {
      const [, y, z] = pane(x, (s + 1) / 2)
      rod([x, y + 0.015, z], [x + 0.128, y + 0.036, z], 0.024, silver)
    }
  }
  cockpitTub(parent, dark, silver)
  rearStick(parent, dark, rubber, silver)
  for (const [x, y] of [
    [3.887, 0.862],
    [5.283, 0.99],
  ]) {
    const rear = x > 4
    const seat = new T.Group()
    seat.name = rear ? 'Rear cockpit' : 'Forward cockpit'
    seat.position.set(x, y, 0)
    parent.add(seat)
    const w = workshop(seat)
    const crew = crewStation(seat, kit, rear)
    crew.position.y = rear ? -0.463 : -0.45
    // The front pilot holds the stick and throttle. The observer's hands
    // are at the two side consoles under the instrument hood.
    const grips = rear
      ? [
          [-0.303, 0.173, -0.204],
          [-0.303, 0.173, 0.204],
        ]
      : [
          [-0.287, 0.173, -0.032],
          [-0.28, 0.18, 0.215],
        ]
    for (const [x, h, z] of grips) {
      const centre = h + crew.position.y
      w.rod([x - 0.032, centre - 0.131, z], [x, centre, z], 0.014, dark)
      w.rod([x, centre - 0.041, z], [x, centre + 0.052, z], 0.016, rubber)
      w.rod([x, centre + 0.052, z], [x, centre + 0.056, z], 0.008, yellow)
    }
    instruments(seat, kit, [-0.354, -0.216, 0], rear)
  }
  for (const s of sides) oval([3.316, 0.776, s * 0.238], [0.014, 0.042, 0.076], silver)
}

function tankPaint() {
  const p = sheet(6.26, 1.98, 229)
  p.rect('#bfc3bb', 0, 0, 6.26, 1.98)
  p.rect('#53563f', 0, 0, 6.26, 0.905)
  for (const x of [1.01, 1.41, 2.77, 3.54, 4.82, 5.09]) {
    p.joint(x, 0, x, 1.98, 0.006)
    p.rivets(x + 0.022, 0, x + 0.022, 1.98, 0.049, 0.004)
    p.stain(x, 1, 0.082, 1.6, '#25160e45')
  }
  p.joint(0.1, 0.983, 6.24, 0.983, 0.009)
  p.text('NO STEP', 2.08, 0.84, 0.042)
  p.panel(3.21, 1.17, 0.23, 0.184, 0.042)
  runback(p, 3.39, 1.3, 1.08, 0.091)
  return p.finish()
}
function bombPaint() {
  const p = sheet(2.18, 1.3, 286)
  p.rect('#545336', 0, 0, 2.18, 1.3)
  p.rect('#e7b53c', 0.266, 0, 0.082, 1.3)
  p.rect('#b58427', 0.343, 0, 0.008, 1.3)
  for (const x of [0.087, 1.45, 1.516, 1.79, 2.07]) p.joint(x, 0, x, 1.3, 0.006)
  // The aft and circumferential axes both reverse on the far face.
  for (const s of sides) {
    p.c.save()
    p.c.translate(0.805, s > 0 ? 0.22 : 1.08)
    if (s < 0) p.c.rotate(Math.PI)
    p.text('750 LB', 0.005, 0, 0.05, '#e1ba64')
    p.text('M117', -0.01, 0.074, 0.052, '#e1ba64')
    p.line('#cfb26b', -0.141, 0.106, 0.14, 0.106, 0.008)
    p.c.restore()
  }
  return p.finish()
}

function pylonPaint() {
  const p = sheet(2.42, 0.74, 355)
  p.rect('#a8aca3', 0, 0, 2.42, 0.74)
  for (const x of [0.28, 0.5, 0.94, 1.53, 1.94, 2.18]) {
    p.joint(x, 0, x, 0.74, 0.005)
    p.panel(x + 0.018, 0.292, 0.147, 0.175)
    runback(p, x, 0.49, 0.5, 0.066)
  }
  for (const y of [0.105, 0.56, 0.617]) p.joint(0, y, 2.42, y, 0.007)
  p.stain(1.46, 0.105, 1.98, 0.22, '#1c130a9e')
  p.text('CAUTION', 0.81, 0.397, 0.036)
  p.rect('#2c2f2c', 1.18, 0.34, 0.241, 0.096)
  p.text('RELEASE', 1.3, 0.409, 0.037, '#e6e2d9')
  return p.finish()
}

export function externalStores(parent: T.Group) {
  const { mesh, rod, block } = workshop(parent)
  const tank = tankPaint(),
    casing = bombPaint(),
    rack = pylonPaint()
  const dark = paint('#363829'),
    drab = paint('#515034', 0.62, 0.17),
    silver = paint('#82837b', 0.4, 0.71)
  const fair = paint('#b7bab1', 0.56, 0.22)
  const dropTank = [
    [0, 0.006],
    [0.163, 0.118],
    [0.638, 0.229],
    [1.51, 0.3],
    [2.88, 0.313],
    [4.34, 0.259],
    [5.71, 0.105],
    [6.23, 0.019],
  ]
  // Underslung outboard wing tanks, flush wedge pylons and inboard racks.
  for (const s of sides) {
    const z = s * 3.48
    mesh(
      grid(
        74,
        48,
        (u, v) => {
          const x = u * 6.23,
            r = section(dropTank, x)[0]
          return [
            7.167 + x,
            -1.013 + r * Math.cos(tau * v),
            z + r * Math.sin(tau * v),
            u,
            1 - Math.abs(2 * v - 1),
          ]
        },
        true,
      ),
      tank,
    ).name = 'Wing tank'
    rod([13.37, -1.013, z], [13.415, -1.013, z], 0.024, silver)
    const pylon = (x: number, y: number, z: number, length: number, depth: number) => {
      mesh(
        grid(
          30,
          22,
          (u, v) => {
            const h = (Math.cos(tau * v) * depth) / 2
            const corner = (1 - Math.cos(tau * v)) / 2
            const chord = length * u + 0.31 * corner * (1 - u) - 0.09 * corner * u
            return [
              x + chord,
              y + h,
              z + 0.075 * Math.sin(tau * v) * Math.sin(u * Math.PI) ** 0.37,
              chord / length,
              corner,
            ]
          },
          true,
        ),
        rack,
      )
    }
    pylon(8.97, -0.698, z, 2.42, 0.51)
    pylon(7.36, -0.793, s * 2.15, 2.35, 0.73)
    block([8.61, -1.107, s * 2.15], [1.854, 0.119, 0.153], silver)
    rod([7.76, -1.152, s * 2.15], [9.46, -1.152, s * 2.15], 0.046, dark)
    for (const x of [8.14, 9.12]) {
      rod([x, -1.05, s * 2.15], [x, -1.263, s * 2.355], 0.045, fair)
      rod([x, -1.05, s * 2.15], [x, -1.263, s * 1.945], 0.045, fair)
    }
  }
  block([9.07, -0.831, 0], [3.82, 0.269, 0.23], fair, 0.054)
  for (const s of sides) rod([7.29, -0.92, s * 0.098], [10.85, -0.92, s * 0.098], 0.034, silver)
  for (const x of [7.74, 8.52, 9.83, 10.6]) {
    block([x, -0.96, 0], [0.212, 0.177, 0.558], silver)
    for (const s of sides) rod([x, -0.945, s * 0.15], [x, -1.147, s * 0.323], 0.039, dark)
  }
  const body = [
    [0, 0.022],
    [0.043, 0.061],
    [0.186, 0.127],
    [0.39, 0.178],
    [0.639, 0.201],
    [1.067, 0.202],
    [1.39, 0.172],
    [1.54, 0.133],
    [2.127, 0.059],
  ]
  // Separate three-dimensional stores freeze a short interval of the release.
  // Pairs are staggered so each silhouette reads from the front quarter.
  function bomb(x: number, y: number, z: number, pitch: number, roll: number) {
    const group = new T.Group()
    group.name = 'M117 · released'
    group.position.set(x, y, z)
    group.rotation.set(roll, 0, pitch, 'ZXY')
    parent.add(group)
    const w = workshop(group)
    w.mesh(
      grid(
        38,
        28,
        (u, v) => {
          const r = section(body, u * 2.127)[0]
          return [u * 2.127 - 1.04, r * Math.cos(v * tau), r * Math.sin(v * tau), u, v]
        },
        true,
      ),
      casing,
    )
    w.rod([-1.142, 0, 0], [-1.011, 0, 0], 0.026, silver, 0.033)
    w.rod([1.066, 0, 0], [1.105, 0, 0], 0.061, dark)
    for (let i = 0; i < 4; i++) {
      const fin = w.mesh(
        grid(2, 2, (u, v) => [0.476 + u * 0.661 + v * 0.296 * (1 - u), 0.045 + v * 0.269, 0, u, v]),
        drab,
      )
      fin.rotation.x = (i * Math.PI) / 2 + Math.PI / 4
      const angle = fin.rotation.x
      w.rod(
        [0.711, 0.139 * Math.cos(angle), 0.139 * Math.sin(angle)],
        [1.099, 0.139 * Math.cos(angle), 0.139 * Math.sin(angle)],
        0.009,
        dark,
        0.009,
        6,
      )
    }
  }
  bomb(8.04, -2.06, 0.22, 0.022, 0.14)
  bomb(10.81, -2.91, -0.21, 0.041, -0.18)
  bomb(9.01, -4.126, 0.61, 0.077, 0.33)
  bomb(12.42, -5.61, -0.39, 0.121, -0.49)
}

// The same four stores before release. Leave the two wing tanks in place
// and seat the cases against the angled shoes on the centreline carrier.
export function mountedPhantomBombs(group: T.Group, aircraft: T.Group) {
  const store = aircraft.getObjectByName('M117 · released')!
  for (const x of [7.985, 10.335])
    for (const s of sides) {
      const bomb = store.clone()
      bomb.name = 'M117 · mounted'
      bomb.position.set(x, -1.26, s * 0.435)
      bomb.rotation.set(0, 0, 0)
      group.add(bomb)
    }
}
