import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { bodyUV, phantomBody, phantomFin, phantomTail, phantomWing } from './phantomPaint'
import { crewStations, externalStores, glazing, hoodSteps, front, back } from './phantomDetails'
import { clearWells, sparrowWells } from './phantomWells'

const tau = Math.PI * 2
const sides = [1, -1]
const signed = (a: number, exponent: number) => Math.sign(a) * Math.abs(a) ** exponent

// F-4C short nose. Metres from the radome tip, with the centre of the
// stabilator pivot just above our datum. Sections follow the USAF three-view.
// x, crown (sill through the cockpits), keel, half breadth, corner exponent.
const fuselage = [
  [0, -0.377, -0.407, 0.015, 1],
  [0.08, -0.315, -0.46, 0.079, 1],
  [0.48, -0.115, -0.63, 0.254, 1],
  [1.1, 0.135, -0.761, 0.426, 1],
  [1.65, 0.276, -0.81, 0.493, 1],
  [2.28, 0.361, -0.766, 0.54, 0.91],
  [2.53, 0.407, -0.72, 0.563, 0.88],
  [3.32, 0.462, -0.64, 0.602, 0.8],
  [3.63, 0.453, -0.635, 0.624, 0.76],
  [4.15, 0.514, -0.643, 0.662, 0.705],
  [5.3, 0.683, -0.701, 0.68, 0.67],
  [5.82, 0.741, -0.71, 0.686, 0.672],
  [6.01, 0.807, -0.71, 0.689, 0.69],
  [6.18, 1.187, -0.711, 0.69, 0.73],
  [6.65, 1.174, -0.712, 0.726, 0.78],
  [7.54, 1.158, -0.716, 0.843, 0.83],
  [9.28, 1.155, -0.72, 1.03, 0.86],
  [10.8, 1.155, -0.75, 1.079, 0.9],
  [11.74, 1.15, -0.755, 0.95, 0.89],
  [12.84, 1.15, -0.69, 0.706, 0.843],
  [13.28, 1.14, -0.508, 0.55, 0.72],
  [13.93, 1.136, -0.192, 0.498, 0.784],
  [14.68, 1.123, 0.192, 0.455, 0.78],
  [16, 1.104, 0.478, 0.34, 0.92],
  [17.31, 0.982, 0.674, 0.183, 0.81],
  [17.57, 0.907, 0.74, 0.142, 0.87],
  [17.63, 0.851, 0.806, 0.047, 1],
]

// A shoulder sweeps out from the nose to the lower canopy rail, then
// blends back into the spine. The cover above it stops at each bulkhead.
function shoulder(x: number) {
  const [, low, w] = section(glazing, x)
  const amount = T.MathUtils.smoothstep(x, 2.14, front) * (1 - T.MathUtils.smoothstep(x, back, 6.65))
  return { low: low - 0.025, width: (w + 0.049) * amount, amount }
}

export function bodyShell(parent: T.Group, s: number, skin: T.Material, black: T.Material) {
  const { mesh } = workshop(parent)
  for (const [a, b, n] of [
    [0, 1.65, 33],
    [1.65, 2.14, 12],
    [2.14, front, 10],
    [front, back, hoodSteps],
    [back, 6.65, 18],
    [6.65, 17.63, 171],
  ]) {
    const part = mesh(
      grid(
        n,
        72,
        (u, v) => {
          const x = a + u * (b - a)
          const [high, low, width, k] = section(fuselage, x)
          const rail = shoulder(x)
          const angle = Math.asin((rail.width / width) ** (1 / k))
          const theta = angle + v * (Math.PI - angle)
          const c = Math.cos(theta)
          // Squarer lower corners under the forward cockpit, where the
          // forward pair of recesses is pressed into the cheek skins.
          const flatten = T.MathUtils.smoothstep(x, 2.64, 3.54) * (1 - T.MathUtils.smoothstep(x, 4.84, 5.75))
          const exponent = c < 0 ? k + (0.47 - k) * flatten : k
          const edge = (high + low + (high - low) * Math.cos(angle) ** k) / 2
          const lift = (rail.low - edge) * rail.amount * (1 - T.MathUtils.smoothstep(theta - angle, 0, 0.66))
          const y = (high + low + (high - low) * signed(c, exponent)) / 2 + lift
          const z = s * width * signed(Math.sin(theta), exponent)
          return [x, clearWells(x, y, z), z, ...bodyUV(x, y, z)]
        },
        s > 0,
      ),
      a === 0 ? black : skin,
    )
    part.name = a === 0 ? 'Black radome' : 'Fuselage'
    if (b === front || a === back) {
      mesh(
        grid(
          n,
          24,
          (u, v) => {
            const x = a + u * (b - a)
            const rail = shoulder(x)
            const [high, low, width, k] = section(fuselage, x)
            const angle = Math.asin((rail.width / width) ** (1 / k))
            const uncut = (high + low + (high - low) * Math.cos(angle) ** k) / 2
            const base = uncut + (rail.low - uncut) * rail.amount
            const [peak] = section(glazing, x)
            const crown = high + (peak - high) * rail.amount
            const y = base + (crown - base) * Math.cos((v * Math.PI) / 2) ** 0.76
            const z = s * rail.width * Math.sin((v * Math.PI) / 2)
            return [x, y, z, ...bodyUV(x, y, z)]
          },
          s > 0,
        ),
        skin,
      ).name = 'Hood fairing'
    }
  }
}

// Half of the outer duct. A rounded D-shaped inlet blends into a circular
// engine fairing, leaving the forward fuselage visible behind the splitter.
const ducts = [
  [0, 0.82, -0.663, 0.717, 1.305, 0.684],
  [0.085, 0.836, -0.67, 0.698, 1.313, 0.683],
  [0.7, 0.851, -0.703, 0.568, 1.37, 0.68],
  [1.4, 0.829, -0.718, 0.405, 1.354, 0.64],
  [2.6, 0.797, -0.731, 0.324, 1.283, 0.658],
  [3.4, 0.754, -0.736, 0.29, 1.246, 0.66],
  [4.5, 0.712, -0.753, 0.315, 1.206, 0.713],
  [5.8, 0.669, -0.771, 0.366, 1.212, 0.749],
  [6.93, 0.634, -0.79, 0.366, 1.206, 0.788],
  [7.77, 0.496, -0.795, 0.49, 1.174, 0.93],
  [8.14, 0.381, -0.784, 0.56, 1.132, 1],
  [8.49, 0.309, -0.734, 0.612, 1.119, 1],
]
function duct(d: number, a: number, s: number): P {
  const [high, low, root, edge, k] = section(ducts, d)
  const cosine = signed(Math.cos(a), k)
  const x = 4.762 + d - 0.13 * cosine * Math.max(1 - d / 6, 0)
  const inner = cosine > 0 ? Math.max(root, shoulder(x).width) : root
  // The aft grooves run below the outer corners of the engine bays.
  // Keep the side full down to the wing root before rounding to the keel.
  const blend = T.MathUtils.smoothstep(x, 7.88, 8.94) * (1 - T.MathUtils.smoothstep(x, 12.12, 13.21))
  const lower = cosine < 0 ? k + (0.42 - k) * blend : k
  return [
    x,
    (high + low + (high - low) * signed(Math.cos(a), lower)) / 2,
    s * (inner + (edge - inner) * signed(Math.sin(a), lower)),
  ]
}

export function intake(parent: T.Group, s: number, skin: T.Material) {
  const { mesh, tube, rod } = workshop(parent)
  const carbon = paint('#151918', 0.8, 0.15),
    steel = paint('#767570', 0.41, 0.7)
  const foil = paint('#515642', 0.54, 0.34)
  mesh(
    grid(
      161,
      78,
      (u, v) => {
        const [x, y, z] = duct(u * 8.49, v * Math.PI, s)
        return [x, clearWells(x, y, z), z, ...bodyUV(x, y, z)]
      },
      s > 0,
    ),
    skin,
  ).name = 'Variable intake and engine fairing'
  // Mouth lip, recessed throat, ramp, and shadowed space behind the lip.
  const lip = (v: number) => duct(0, Math.PI * v, s)
  const throat = (u: number, v: number): P => {
    const [x, y, z] = lip(v)
    return [x + 0.92 * u, y * (1 - 0.28 * u), z * (1 - 0.14 * u)]
  }
  mesh(
    grid(8, 48, (u, v) => [...throat(u, v), u, v], s < 0),
    carbon,
  )
  mesh(
    grid(
      5,
      48,
      (u, v) => {
        const [x, y, z] = throat(1, v)
        return [x, y, s * 0.622 + u * (z - s * 0.622), u, v]
      },
      s > 0,
    ),
    paint('#080b0c'),
  )
  const edge = Array.from({ length: 49 }, (_, i) => lip(i / 48))
  tube(edge, 0.023, foil)
  tube(
    edge.map(([x, y, z]) => [x - 0.02, y, z] as P),
    0.005,
    steel,
  )
  // The perforated splitter stands clear of the cheek and angles back into the inlet.
  function plate(x: number, y: number): P {
    return [4.09 + x + 0.143 * (1 - y), -0.681 + 1.452 * y, s * (0.727 + 0.036 * Math.min(x, 1))]
  }
  const screen = mesh(
    grid(
      18,
      20,
      (u, v) => {
        const [x, y, z] = plate(1.43 * u, v)
        return [x, y, z, ...bodyUV(x, y, z)]
      },
      s < 0,
    ),
    skin,
  )
  screen.name = 'Boundary layer splitter'
  rod(plate(0, 0), plate(0, 1), 0.012, steel)
  for (const t of [0, 1]) {
    rod(plate(0, t), plate(1.46, t), 0.016, foil)
    for (const x of [0.16, 0.44])
      rod(plate(x, t), [4.27 + x, t === 1 ? 0.49 : -0.366, s * (t === 1 ? 0.419 : 0.61)], 0.021, foil)
  }
  rod(plate(0.44, 0), plate(0.44, 1), 0.006, carbon)
  for (let i = 0; i < 36; i++) {
    const v = 0.07 + i * 0.024
    const a = plate(0.054, v),
      b = plate(0.37, v)
    mesh(
      grid(1, 1, (u, t) => [
        a[0] + u * (b[0] - a[0]),
        a[1] + 0.01 * t,
        a[2] + u * (b[2] - a[2]) + s * 0.002,
        u,
        t,
      ]),
      carbon,
    )
  }
  // Upper shoulder fairing and bottom return close the duct into the spine.
  for (const a of [0, Math.PI]) {
    mesh(
      grid(
        161,
        a === 0 ? 16 : 36,
        (u, v) => {
          const [x, y, z] = duct(8.49 * u, a, s)
          const [top, base] = section(fuselage, x)
          const tail = Math.max(0, (x - 11) / 2.252)
          const rail = shoulder(x)
          const yy = a === 0 ? top * 0.85 * (1 - rail.amount) + rail.low * rail.amount : base + 0.05
          const h = y + v * (yy - y) - tail * v * (1 - v) * 0.74
          const span = z * (1 - v) + (a === 0 ? s * rail.width * v : 0)
          return [x, clearWells(x, h, span), span, ...bodyUV(x, h, span)]
        },
        a === 0 ? s < 0 : s > 0,
      ),
      skin,
    )
  }
}

function turbines(parent: T.Group, s: number) {
  const { mesh, rod } = workshop(parent)
  const alloy = paint('#686459', 0.54, 0.8),
    heated = paint('#574e48', 0.48, 0.78)
  const soot = paint('#232126', 0.68, 0.54),
    steel = paint('#655e58', 0.39, 0.87)
  const y = -0.213,
    z = s * 0.612
  function ring(x: number, r: number, t: number): P {
    return [x, y + r * Math.cos(t), z + r * Math.sin(t)]
  }
  // Short J79 cans with a dark, recessed flame holder and individual petals.
  const shroud = [
    [12.7, 0.58],
    [13.165, 0.544],
    [13.195, 0.552],
    [13.252, 0.545],
    [13.288, 0.506],
    [13.38, 0.503],
    [13.8, 0.451],
  ]
  mesh(
    grid(
      39,
      72,
      (u, v) => {
        const x = 12.7 + 1.1 * u
        return [...ring(x, section(shroud, x)[0], v * tau), u, v]
      },
      true,
    ),
    heated,
  )
  mesh(
    grid(9, 72, (u, v) => [...ring(13.806 - 0.565 * u, 0.414 + 0.031 * u, v * tau), u, v], true),
    soot,
  )
  rod([13.247, y, z], [13.268, y, z], 0.448, paint('#100e0e', 0.86), 0.448, 64)
  for (let i = 0; i < 24; i++) {
    const t = (i * tau) / 24
    mesh(
      grid(
        6,
        5,
        (u, v) => {
          const r = 0.525 - 0.061 * u + 0.014 * Math.sin(Math.PI * v)
          return [...ring(13.303 + 0.512 * u, r, t + v * 0.253), u, v]
        },
        true,
      ),
      i % 3 === 0 ? steel : heated,
    )
    rod(ring(13.31, 0.529, t), ring(13.77, 0.476, t), 0.009, alloy, 0.005, 7)
    rod(ring(13.265, 0.082, t), ring(13.281, 0.388, t + 0.12), 0.009, heated, 0.016, 7)
  }
  for (const [x, r, m] of [
    [13.185, 0.551, alloy],
    [13.28, 0.529, steel],
    [13.347, 0.54, alloy],
    [13.81, 0.452, soot],
    [13.29, 0.315, heated],
    [13.29, 0.164, heated],
  ] as const) {
    const band = mesh(new T.TorusGeometry(r, 0.012, 7, 64), m, [x, y, z])
    band.rotation.y = Math.PI / 2
  }
  rod([13.238, y, z], [13.356, y, z], 0.11, soot, 0.06)
}

const wing = [
  // distance from centre, leading and trailing edges, camber line, half thickness
  [1.01, 5.91, 12.01, -0.435, 0.222],
  [1.32, 6.23, 12.06, -0.447, 0.202],
  [2.64, 7.86, 12.363, -0.473, 0.151],
  [4.204, 9.792, 12.735, -0.495, 0.087],
  // Break at the fold, including the dogtooth on the leading edge.
  [4.205, 9.499, 12.735, -0.495, 0.088],
  [4.36, 9.716, 12.77, -0.46, 0.087],
  [5.616, 11.616, 13.07, -0.195, 0.069],
  [5.803, 11.89, 13.114, -0.16, 0.038],
  [5.855, 12.283, 13.08, -0.151, 0.011],
]
const tail = [
  [0.217, 14.61, 17.1, 0.686, 0.118],
  [0.51, 14.99, 17.138, 0.551, 0.113],
  [1.82, 16.33, 17.371, -0.036, 0.072],
  [2.476, 16.968, 17.462, -0.342, 0.04],
  [2.5, 17.014, 17.436, -0.354, 0.014],
]
const fin = [
  [0.88, 12.51, 17.47, 0, 0.128],
  [1.132, 12.707, 17.474, 0, 0.136],
  [1.49, 13.522, 17.497, 0, 0.117],
  [2.32, 15.306, 17.518, 0, 0.079],
  [2.711, 16.189, 17.529, 0, 0.061],
  [2.83, 16.634, 17.531, 0, 0.05],
  [2.856, 16.852, 17.473, 0, 0.025],
]
// Cosine spacing keeps a rolled leading edge and a sharp trailing edge.
function foil(u: number, rows: number[][], span: number, face: number) {
  const [front, back, y, thick] = section(rows, span)
  const t = (1 - Math.cos(Math.PI * u)) / 2
  return [front + t * (back - front), y + face * thick * 1.48 * Math.sin(u * Math.PI) * (1 - 0.91 * t)]
}

// The dogtooth changes the chord abruptly at the fold. Each half
// of the hinge leaf follows its own panel, including the thin aft end.
export function foldHinges(root: T.Group, s: number, hinge: T.Material) {
  const { mesh, rod } = workshop(root)
  function height(x: number, z: number) {
    const [le, te] = section(wing, z)
    return foil(Math.acos(1 - (2 * (x - le)) / (te - le)) / Math.PI, wing, z, 1)[1]
  }
  for (const x of [9.98, 10.36, 11.42, 12.04, 12.4]) {
    const axis = (at: number): P => [at, height(at, 4.205) + 0.01, 4.205 * s]
    rod(axis(x), axis(x + 0.142), 0.025, hinge).name = 'Wing fold knuckle'
    for (const side of sides) {
      mesh(
        grid(
          10,
          6,
          (u, v) => {
            const z = (side > 0 ? 4.205 : 4.204) + side * v * 0.058
            const at = x - 0.013 + u * 0.168
            const rise = 0.011 * Math.min(1, 8 * u, 8 * (1 - u), 5 * (1 - v)) - 0.003
            return [at, height(at, z) + rise, s * z, u, v]
          },
          s * side > 0,
        ),
        hinge,
      ).name = 'Hinge leaf'
    }
  }
}

export function wingPanel(a: number, b: number, n: number, s: number, face: number) {
  return grid(
    64,
    n,
    (u, v) => {
      const z = a + (b - a) * v
      const [x, y] = foil(u, wing, z, face)
      return [x, face < 0 ? clearWells(x, y, z) : y, s * z, (x - 5) / 8.3, z / 5.9]
    },
    s * face > 0,
  )
}

function surfaces(root: T.Group) {
  const { mesh, rod, oval } = workshop(root)
  const stab = phantomTail(),
    hinge = paint('#645f54', 0.65, 0.51),
    fairing = paint('#a7a89c', 0.66, 0.22)
  for (const s of sides) {
    const rudder = phantomFin(s)
    mesh(
      grid(
        52,
        56,
        (u, v) => {
          const y = 0.88 + 1.976 * v
          const [x, z] = foil(u, fin, y, s)
          return [x, y, z, (x - 12.31) / 5.4, (2.885 - y) / 2.25]
        },
        s < 0,
      ),
      rudder,
    ).name = 'Swept fin and rudder'
    for (const face of sides) {
      const skin = phantomWing(s, face > 0)
      for (const [a, b, n] of [
        [1.01, 4.204, 48],
        [4.204, 4.205, 1],
        [4.205, 5.855, 32],
      ]) {
        mesh(wingPanel(a, b, n, s, face), skin).name = a === 1.01 ? 'Inner wing' : 'Upswept outer wing'
      }
      mesh(
        grid(
          46,
          45,
          (u, v) => {
            const z = 0.217 + v * 2.283
            const [x, y] = foil(u, tail, z, face)
            return [x, y, s * z, (x - 14.54) / 3.2, z / 2.6]
          },
          s * face > 0,
        ),
        stab,
      ).name = 'All-moving stabilator'
    }
    for (const [rows, v, mat] of [
      [wing, 5.855, hinge],
      [tail, 2.5, stab],
      [fin, 2.856, rudder],
    ] as const) {
      if (rows === fin && s < 0) continue
      mesh(
        grid(
          42,
          1,
          (u, t) => {
            const [x, h] = foil(u, rows, v, t * 2 - 1)
            return rows === fin ? [x, v, h, u, 0.014] : [x, h, s * v, u, 0.968]
          },
          s < 0,
        ),
        mat,
      )
    }
    // Small fairings, hinge knuckles, fences, lamps and static wicks.
    foldHinges(root, s, hinge)
    for (const z of [1.68, 2.55, 3.98]) {
      const x = 11 + 0.25 * z
      oval([x, -0.541, s * z], [0.362, 0.055, 0.057], fairing)
    }
    const nav = paint(s > 0 ? '#ab211f' : '#16765b', 0.18, 0.27)
    nav.emissive.copy(nav.color).multiplyScalar(0.5)
    oval([12.166, -0.147, 5.824 * s], [0.111, 0.031, 0.029], nav)
    // The aft-facing join-up lens repeats the colour of the forward position lamp.
    const [, aft, height] = section(wing, 5.823)
    oval([aft - 0.038, height, s * 5.823], [0.074, 0.019, 0.026], hinge)
    oval([aft + 0.023, height, s * 5.823], [0.026, 0.015, 0.021], nav).name = 'Wingtip join-up light'
    for (const z of [5.13, 5.46, 5.7]) {
      const [, x, h] = section(wing, z)
      rod([x - 0.05, h, z * s], [x + 0.176, h, z * s], 0.006, hinge, 0.003, 6)
    }
  }
}

export function buildPhantom() {
  const root = new T.Group()
  root.name = 'McDonnell F-4C Phantom II'
  root.position.x = -8.72
  const { mesh, rod, oval } = workshop(root)
  const black = paint('#1c2021', 0.58, 0.08),
    metal = paint('#898880', 0.42, 0.77),
    olive = paint('#50533b')
  const white = paint('#dddcd0', 0.17, 0.19)
  const skins = sides.map(phantomBody)
  for (const [i, s] of sides.entries()) {
    const skin = skins[i]
    bodyShell(root, s, skin, black)
    sparrowWells(root, s, skin)
    intake(root, s, skin)
    turbines(root, s)
    // Semi-flush fuselage lights under the ducts, with a third behind the rear hood.
    const [x, y, z] = duct(0.76, Math.PI - 0.21, s)
    oval([x, y, z], [0.082, 0.015, 0.064], metal).rotation.x = -s * 0.3
    const lens = oval([x, y - 0.009, z + s * 0.003], [0.069, 0.017, 0.052], white)
    lens.rotation.x = -s * 0.3
    lens.name = 'Intake underside light'
    rod([2.31, -0.117, s * 0.525], [2.084, -0.127, s * 0.65], 0.021, metal, 0.013)
    rod([2.084, -0.127, s * 0.65], [1.864, -0.127, s * 0.65], 0.012, metal, 0.008)
    oval([6.97, 0.8, s * 0.392], [0.48, 0.102, 0.164], olive)
  }
  // Fairing beneath the short radome, spine fittings and fin probes.
  rod([0.393, -0.704, 0], [1.726, -0.72, 0], 0.109, black, 0.158, 32)
  oval([0.396, -0.704, 0], [0.124, 0.111, 0.111], black)
  rod([0.504, -0.708, 0], [0.54, -0.711, 0], 0.123, metal, 0.125, 32)
  const roof = section(fuselage, 6.449)[0]
  oval([6.449, roof, 0], [0.094, 0.016, 0.076], metal)
  oval([6.449, roof + 0.011, 0], [0.08, 0.018, 0.062], white).name = 'Dorsal fuselage light'
  oval([8.18, 1.144, 0], [0.39, 0.044, 0.229], olive)
  oval([10.08, 1.153, 0], [0.656, 0.021, 0.24], metal)
  oval([10.08, 1.16, 0], [0.568, 0.021, 0.197], olive)
  for (const [x, y] of [
    [14.51, 1.93],
    [15.81, 2.521],
  ]) {
    rod([x - 0.49, y, 0], [x - 0.16, y, 0], 0.009, metal, 0.018)
    rod([x - 0.2, y, 0], [x + 0.18, y, 0], 0.036, olive, 0.058)
  }
  // T.O. 1F-4C-1, exterior lighting. The red lens follows the fin sweep
  // below both probes. The white position light faces aft at the fin tip.
  const [leading] = section(fin, 1.687)
  const slope = Math.atan2(0.02, section(fin, 1.697)[0] - section(fin, 1.677)[0])
  oval([leading, 1.687, 0], [0.111, 0.039, 0.046], olive).rotation.z = slope
  const beacon = oval([leading - 0.014, 1.715, 0], [0.082, 0.038, 0.036], paint('#ae1916', 0.19, 0.21))
  beacon.rotation.z = slope
  beacon.name = 'Fin anti-collision light'
  const [, aft] = section(fin, 2.757)
  oval([aft - 0.039, 2.757, 0], [0.087, 0.036, 0.033], olive)
  oval([aft + 0.039, 2.757, 0], [0.032, 0.027, 0.025], white).name = 'Tail position light'
  rod([17.395, 0.805, 0], [17.73, 0.805, 0], 0.12, metal, 0.053, 28)
  rod([13.54, -0.292, 0], [15.99, 0.414, 0], 0.055, metal, 0.063)
  rod([15.964, 0.399, -0.14], [15.964, 0.399, 0.14], 0.072, black)
  surfaces(root)
  crewStations(root)
  externalStores(root)
  return root
}
