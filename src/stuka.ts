import { flightKit } from './flightKit'
import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { canopyFrames } from './canopy'
import { crewStation, instruments } from './instruments'
import { stukaBody, stukaWing, winterPart } from './winter'

const tau = 2 * Math.PI
const signed = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k
const sides = [1, -1]

// Each half is lofted from the top seam to the rolled edge around the tyre.
// The unnumbered inner skins share a sheet. The outer skins have handed paint.
function wheelFairing(root: T.Group, side: number, inner: T.Material, rim: T.Material) {
  const { mesh, tube } = workshop(root)
  const stations = [
    [2.455, -1.788, -1.788, 0],
    [2.479, -1.717, -1.859, 0.051],
    [2.566, -1.535, -1.967, 0.159],
    [2.901, -1.389, -1.978, 0.231],
    [3.27, -1.392, -1.929, 0.209],
    [3.925, -1.562, -1.705, 0.074],
    [4.036, -1.619, -1.659, 0.013],
    [4.052, -1.639, -1.639, 0],
  ]
  const centre = 2.949,
    length = 0.422
  const arc = (a: number, b: number, count: number) =>
    Array.from({ length: count }, (_, i) => a + ((b - a) * (1 - Math.cos((Math.PI * i) / count))) / 2)
  const rows = [
    ...arc(2.455, centre - length, 8),
    ...arc(centre - length, centre + length, 42),
    ...arc(centre + length, 4.052, 20),
    4.052,
  ].map((x) => {
    const [high, low, w] = section(stations, x)
    const cut = Math.max(0, 1 - ((x - centre) / length) ** 2)
    const gap = 0.142 * cut ** 0.25
    const stop = Math.PI - (w ? Math.asin((gap / w) ** (1 / 0.721)) : 0)
    return { x, high, low, w, stop }
  })
  for (const face of sides) {
    const point = (i: number, v: number): P => {
      const { x, high, low, w, stop } = rows[i]
      const angle = stop * v
      return [
        x,
        (high + low + (high - low) * signed(Math.cos(angle), 0.75)) / 2,
        side * 1.491 + face * w * Math.sin(angle) ** 0.721,
      ]
    }
    mesh(
      grid(
        rows.length - 1,
        25,
        (u, v) => {
          const [x, y, z] = point(Math.round((rows.length - 1) * u), v)
          return [x, y, z, (x - 2.405) / 1.7, -y - 1.25]
        },
        face > 0,
      ),
      face === side ? winterPart('tyre', side) : inner,
    ).name = 'Wheel fairing'
    tube(
      Array.from({ length: 43 }, (_, i) => point(8 + i, 1)),
      0.006,
      rim,
    ).name = 'Wheel opening lip'
  }
}

// Side elevation in metres from the spinner. Rows give the station, upper
// and lower ordinates, half-breadth and roundness of the cross-section.
const fuselage = [
  [0.68, 0.37, -0.37, 0.37, 1],
  [0.81, 0.427, -0.457, 0.412, 0.94],
  [1.13, 0.492, -0.528, 0.432, 0.74],
  [1.71, 0.56, -0.581, 0.45, 0.69],
  [2.48, 0.634, -0.658, 0.476, 0.72],
  [3.25, 0.78, -0.684, 0.489, 0.72],
  [3.38, 0.571, -0.694, 0.49, 0.59],
  [3.74, 0.474, -0.685, 0.493, 0.58],
  [4.42, 0.451, -0.65, 0.484, 0.57],
  [5.55, 0.44, -0.572, 0.46, 0.54],
  [5.87, 0.578, -0.543, 0.444, 0.68],
  [6.21, 0.542, -0.512, 0.418, 0.78],
  [7.655, 0.458, -0.39, 0.317, 0.83],
  [8.46, 0.44, -0.317, 0.234, 0.87],
  [9.55, 0.466, -0.24, 0.148, 0.85],
  [10.405, 0.389, -0.186, 0.097, 0.87],
  [10.911, 0.195, -0.04, 0.04, 0.89],
  [11, 0.066, 0.037, 0.005, 0.9],
]
const fin = [
  [8.44, 0.433, 0.32, 0.05, 1],
  [8.95, 0.681, 0.193, 0.094, 0.72],
  [9.61, 1.77, 0.018, 0.116, 0.74],
  [9.774, 1.835, -0.087, 0.114, 0.74],
  [10.51, 1.828, -0.098, 0.091, 0.7],
  [10.74, 1.746, -0.055, 0.066, 0.71],
  [10.837, 1.49, -0.032, 0.05, 0.79],
  [10.971, 0.511, 0.014, 0.025, 0.78],
  [11, 0.128, 0.067, 0.004, 0.95],
]

export function buildStuka() {
  const model = new T.Group()
  model.name = 'Junkers Ju 87 D-3 · Winter'
  model.position.x = -4.5
  const { mesh, rod, block, tube, oval, fairing } = workshop(model)
  const enamel = paint('#c5c6b8', 0.56, 0.16),
    ash = paint('#959c95'),
    slate = paint('#849397'),
    green = paint('#3c453d', 0.62, 0.15),
    black = paint('#131818', 0.59, 0.23),
    rubber = paint('#1c1b19', 0.87, 0.01),
    steel = paint('#737270', 0.34, 0.83),
    iron = paint('#332c24', 0.49, 0.62),
    red = paint('#902f24')
  const innerSpat = winterPart('tyre'),
    tail = winterPart('tail')
  function loft(rows: number[][], side: number, m: T.Material, name: string, steps = 96) {
    const first = rows[0][0],
      len = rows.at(-1)![0] - first
    mesh(
      grid(
        steps,
        34,
        (u, v) => {
          const x = first + u * len,
            [hi, lo, w, k] = section(rows, x),
            a = v * Math.PI
          const y = (hi + lo + (hi - lo) * signed(Math.cos(a), k)) / 2,
            z = side * w * Math.sin(a) ** k
          // Recess only the hidden crown under the cockpit sill.
          const well = rows === fuselage && x > 3.55 && x < 5.72 && v < 0.5 && Math.abs(z) < 0.27
          return [x, well ? -0.02 : y, z, x / 11, (2 - y) / 2.85]
        },
        side > 0,
      ),
      m,
    ).name = name
  }
  // Long Jumo cowling and chin oil cooler.
  const chin = [
    [1.51, -0.467, -0.779, 0.289, 0.58],
    [1.582, -0.423, -0.833, 0.329, 0.51],
    [2.24, -0.463, -0.812, 0.355, 0.49],
    [2.572, -0.581, -0.639, 0.24, 0.89],
  ]
  block([1.51, -0.646, 0], [0.019, 0.275, 0.565], black)
  for (let j = -13; j <= 13; j++) rod([1.495, -0.533, j * 0.02], [1.495, -0.761, j * 0.02], 0.0044, steel)
  for (const y of [-0.57, -0.693, -0.752]) rod([1.495, y, -0.269], [1.495, y, 0.269], 0.0054, ash)
  block([2.35, -0.797, 0], [0.355, 0.032, 0.609], slate).rotation.z = -0.106
  rod([0.65, 0, 0], [0.739, 0, 0], 0.379, black, 0.385, 72)
  for (const s of sides) {
    const m = stukaBody(s)
    loft(fuselage, s, m, 'Fuselage', 239)
    loft(fin, s, m, 'Fin and rudder')
    loft(chin, s, m, 'Oil cooler', 34)
    for (const y of [0.458, 1.082, 1.648]) block([10.386, y, 0.082 * s], [0.064, 0.058, 0.024], green)
    block([1.573, -0.134, 0.45 * s], [1.253, 0.159, 0.043], black).rotation.y = -s * 0.036
    block([1.529, -0.032, 0.469 * s], [1.323, 0.023, 0.091], ash).rotation.y = -s * 0.035
    for (let i = 0; i < 6; i++) {
      const x = 1.035 + i * 0.196,
        z = (0.434 + i * 0.006) * s
      const exhaust: P[] = [
        [x, -0.135, z],
        [x + 0.017, -0.138, z + 0.059 * s],
        [x + 0.137, -0.134, z + 0.113 * s],
      ]
      tube(exhaust, 0.062, iron).scale.y = 1.04
      const tip = exhaust[2]
      const end: P = [tip[0] + 0.018, -0.141, tip[2] + s * 0.007]
      rod(tip, end, 0.064, steel, 0.067, 24)
      rod(end, [end[0] + 0.002, end[1], end[2] + s * 0.001], 0.055, black, 0.056, 24)
    }
    for (let j = 0; j < 4; j++)
      block([2.316 + j * 0.058, 0.259, 0.462 * s], [0.031, 0.127, 0.022], iron, 0.009).rotation.z = -0.16
    oval([2.814, -0.374, 0.433 * s], [0.113, 0.088, 0.083], slate)
    tube(
      [
        [2.46, 0.447, s * 0.351],
        [2.03, 0.389, s * 0.345],
        [1.284, 0.284, s * 0.36],
      ],
      0.01,
      ash,
    )
  }
  oval([1.897, 0.318, -0.441], [0.537, 0.135, 0.146], enamel)
  rod([1.378, 0.304, -0.493], [1.5, 0.304, -0.486], 0.125, ash, 0.14, 36)
  rod([1.372, 0.304, -0.493], [1.383, 0.304, -0.493], 0.11, black)

  // The D-series three-view shows a forward-facing step either side of
  // the belly, clear of the inboard flaps, and a short ventral aerial.
  for (const s of sides) {
    const z = 0.427 * s
    rod([6.5, -0.357, 0.236 * s], [6.5, -0.39, z], 0.044, slate, 0.033)
    rod([6.5, -0.39, z], [6.5, -0.665, z], 0.029, slate, 0.024)
    block([6.429, -0.656, z], [0.186, 0.027, 0.099], iron, 0.006).name = 'Crew step'
    for (let i = 0; i < 5; i++) block([6.352 + i * 0.027, -0.642, z], [0.009, 0.005, 0.094], steel, 0.002)
  }
  oval([7.24, -0.425, 0], [0.064, 0.038, 0.045], slate)
  rod([7.24, -0.442, 0], [7.25, -0.503, 0], 0.023, black, 0.015)
  rod([7.25, -0.494, 0], [7.28, -0.851, 0], 0.009, iron, 0.004).name = 'Ventral aerial'

  // The bend directly above each wheel divides the negative-dihedral centre
  // section from the tapered outer panels. Keep a real slot ahead of the flaps.
  const plan = [
    [0, 2.935, 6.225, -0.262, 0.502],
    [0.6, 2.96, 6.207, -0.364, 0.493],
    [1.41, 2.984, 6.004, -0.554, 0.426],
    [1.5, 2.99, 5.984, -0.558, 0.42],
    [1.603, 2.996, 5.961, -0.544, 0.41],
    [4.09, 3.126, 5.342, -0.138, 0.284],
    [6.56, 3.278, 4.234, 0.252, 0.117],
    [6.73, 3.301, 4.123, 0.276, 0.106],
    [6.853, 3.409, 3.981, 0.294, 0.083],
    [6.9, 3.647, 3.701, 0.302, 0.017],
  ]
  const profile = (u: number) =>
    5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4)
  const tailPlan = [
    [0, 9.23, 10.744],
    [0.45, 9.308, 10.73],
    [2.26, 9.457, 10.677],
    [2.425, 9.518, 10.652],
    [2.476, 9.602, 10.415],
  ]
  function tailHeight(u: number, z: number, face: number) {
    return 0.583 + face * profile(u) * (0.196 - 0.037 * z) * (1 - T.MathUtils.smoothstep(z, 2.38, 2.476))
  }
  function surface(z: number, t: number, face: number, flap = false): P {
    const [le, te, y, root] = section(plan, z)
    const thick = root * (1 - T.MathUtils.smoothstep(z, 6.815, 6.9))
    const chord = te - le
    const span =
      z <= 6.68
        ? chord - Math.min(0.344, chord * 0.164)
        : chord * (0.836 + 0.164 * T.MathUtils.smoothstep(z, 6.68, 6.88))
    if (flap)
      return [
        le + span + 0.038 + (chord - span - 0.038) * t,
        y - 0.067 - 0.037 * t + face * profile(t) * 0.052,
        z,
      ]
    return [le + span * t, y + thick * (face * profile(t) + 0.097 * Math.sin(Math.PI * t)) - 0.043 * t, z]
  }
  // The D-series drawing puts the pitot 4.85 m to starboard, projecting
  // 1.10 m from the wing. The port lamp is visible in Bundesarchiv 101I-392-1334-04.
  const [le, height] = surface(4.85, 0, 1)
  const pitot = (d: number): P => [le - d, height, -4.85]
  rod(pitot(-0.035), pitot(0.055), 0.031, ash, 0.019)
  rod(pitot(0.054), pitot(0.813), 0.018, green, 0.012).name = 'Starboard pitot boom'
  rod(pitot(0.812), pitot(1.098), 0.008, steel, 0.006)

  // Share the span stations and the first eight chord samples between the
  // opening and its glazing so the cover follows the original airfoil.
  const lampZ = 2.82
  const inner = lampZ - 0.105
  const outer = lampZ + 0.105
  const chordAt = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u)
  const recessSteps = 8
  const rim = (u: number, z: number) => surface(z, chordAt((recessSteps * u) / 53), u < 0 ? -1 : 1)
  const glass = paint('#b9cbcf', 0.105, 0.1)
  glass.transparent = true
  glass.opacity = 0.2
  glass.depthWrite = false
  mesh(
    grid(16, 4, (u, v) => [...rim(2 * u - 1, inner + (outer - inner) * v), u, v], true),
    glass,
  ).name = 'Landing lamp cover'
  for (const z of [inner, outer]) {
    tube(
      Array.from({ length: 17 }, (_, i) => rim(i / 8 - 1, z)),
      0.005,
      green,
    )
    mesh(
      grid(
        8,
        2,
        (u, v) => {
          const [x, low] = rim(-u, z)
          return [x, low + (rim(u, z)[1] - low) * v, z, u, v]
        },
        z === outer,
      ),
      black,
    )
  }
  mesh(
    grid(
      2,
      4,
      (u, v) => {
        const z = inner + (outer - inner) * v
        const [x, low] = rim(-1, z)
        return [x, low + (rim(1, z)[1] - low) * u, z, u, v]
      },
      true,
    ),
    black,
  )
  const [lampX, lampY] = surface(lampZ, 0, 1)
  mesh(
    grid(
      9,
      32,
      (u, v) => {
        const r = 0.068 * u
        return [
          lampX + 0.107 - 0.042 * u * u,
          lampY + r * Math.cos(tau * v),
          lampZ + r * Math.sin(tau * v),
          u,
          v,
        ]
      },
      true,
    ),
    paint('#d7d2bd', 0.2, 0.74),
  ).name = 'Landing light reflector'
  oval([lampX + 0.076, lampY, lampZ], [0.033, 0.018, 0.018], enamel)
  for (const s of sides) {
    const upperWing = stukaWing(s, true)
    for (const face of sides) {
      const skin = face > 0 ? upperWing : stukaWing(s, false)
      function airfoil(lo: number, hi: number, flap: boolean, rows = 23, skip = 0) {
        const start = skip / 53
        mesh(
          grid(
            flap ? 18 : 53 - skip,
            rows,
            (u, v) => {
              const [x, y, z] = surface(lo + v * (hi - lo), chordAt(start + u * (1 - start)), face, flap)
              return [x, y, z * s, (x - 2.7) / 4, z / 7]
            },
            s === face,
          ),
          skin,
        ).name = flap ? 'Slotted flap and aileron' : 'Inverted gull wing'
      }
      if (s > 0) {
        airfoil(0.009, inner, false, 41)
        airfoil(inner, outer, false, 4, recessSteps)
        airfoil(outer, 6.9, false, 60)
      } else airfoil(0.009, 6.9, false, 104)
      for (const [a, b] of [
        [0.562, 1.468],
        [1.51, 4.064],
        [4.108, 6.648],
      ])
        airfoil(a, b, true)
      mesh(
        grid(
          36,
          38,
          (u, v) => {
            const z = 2.476 * (1 - (1 - v) ** 1.39),
              [a, b] = section(tailPlan, z)
            const x = a + u * (b - a)
            return [x, tailHeight(u, z, face), s * z, (x - 8.99) / 2, z / 2.6]
          },
          s === face,
        ),
        face > 0 ? tail : slate,
      ).name = 'Horizontal stabiliser'
    }
    // Trailing-edge hinges, slatted dive brake, wing radiator ducts.
    for (const z of [0.74, 1.329, 1.829, 2.879, 3.884, 4.289, 5.558, 6.45]) {
      const [x, y] = surface(z, 1, -1)
      rod([x - 0.238, y - 0.026, s * z], [x + 0.111, y - 0.094, s * z], 0.0145, green)
      rod([x + 0.11, y - 0.09, s * z], [x + 0.102, y - 0.041, s * z], 0.012, steel)
      oval([x + 0.105, y - 0.092, s * z], [0.037, 0.022, 0.028], iron)
    }
    for (const x of [3.479, 3.577, 3.675]) {
      rod([x, -0.884, 1.815 * s], [x, -0.478, 3.852 * s], 0.021, slate)
      const slat = block([x, -0.683, 2.833 * s], [0.077, 0.018, 2.077], ash, 0.006)
      slat.name = 'Dive brake slat'
      slat.rotation.x = -s * 0.196
    }
    // Five covers per side in the D underside drawing. Match the plate and
    // its rolled rim to the local camber, right out to each fastener.
    for (const station of [0.32, 0.72, 1.12, 1.52, 1.92]) {
      const cover = (a: number, r: number): P => {
        const x = 10.182 + 0.075 * r * Math.cos(a)
        const z = station + 0.045 * r * Math.sin(a)
        const [le, te] = section(tailPlan, z)
        return [x, tailHeight((x - le) / (te - le), z, -1) - 0.002 + 0.004 * r ** 12, s * z]
      }
      mesh(
        grid(24, 5, (u, v) => [...cover(tau * u, 1 - v), u, v], s < 0),
        ash,
      ).name = 'Tail inspection cover'
      for (const a of [0, Math.PI]) oval(cover(a, 0.82), [0.004, 0.002, 0.004], steel)
    }
    // Transverse hinge ribs connect all three slats to each stand-off.
    for (const z of [1.857, 2.691, 3.809]) {
      const y = surface(z, 0.241, -1)[1]
      const h = -0.884 + (z - 1.815) * (0.406 / 2.037)
      const rib = block([3.577, h + 0.02, z * s], [0.265, 0.028, 0.041], slate, 0.005)
      rib.name = 'Dive brake hinge rib'
      rib.rotation.x = -s * 0.196
      rod([3.56, y + 0.022, z * s], [3.56, h + 0.021, s * z], 0.017, iron)
      rod([3.56, h + 0.034, s * (z - 0.027)], [3.56, h + 0.044, s * (z + 0.027)], 0.019, steel)
      for (const x of [3.479, 3.577, 3.675]) rod([x, h - 0.018, s * z], [x, h - 0.025, s * z], 0.007, iron)
    }
    const bath = new T.Group()
    bath.position.set(4.843, -0.667, 0.961 * s)
    bath.rotation.x = 0.175 * s
    model.add(bath)
    const b = workshop(bath)
    b.block([0, 0, 0], [0.732, 0.267, 0.589], slate, 0.065)
    b.block([-0.37, -0.045, 0], [0.022, 0.127, 0.471], black)
    b.block([0.455, -0.103, 0], [0.311, 0.028, 0.556], ash).rotation.z = 0.193
    for (let j = -8; j <= 8; j++) b.block([-0.384, -0.049, j * 0.026], [0.007, 0.115, 0.008], steel)
    fairing([3.393, -0.319, 1.948 * s], [0.493, 0.114, 0.105], upperWing, [2.7, 4, 7]).rotation.z = 0.064
    rod([2.875, -0.435, 1.952 * s], [3.113, -0.435, 1.952 * s], 0.058, iron)
    rod([2.868, -0.435, 1.952 * s], [2.881, -0.435, 1.952 * s], 0.037, black)
    oval([3.987, -0.278, 4.17 * s], [0.572, 0.083, 0.162], slate)
    for (const z of [4.085, 4.261]) block([4.074, -0.344, z * s], [0.627, 0.102, 0.034], green)
    oval([3.663, 0.299, s * 6.864], [0.107, 0.046, 0.036], s > 0 ? red : paint('#2f695e'))
    // Broad chord, narrow in frontal view. The brace fairs into a shoe
    // on the fuselage and another against the underside of the tailplane.
    const brace = rod([9.598, -0.119, 0.09 * s], [9.793, 0.573, 1.291 * s], 0.033, ash, 0.026)
    brace.scale.x = 2.65
    oval([9.605, -0.091, 0.137 * s], [0.147, 0.068, 0.048], slate)
    oval([9.775, 0.509, 1.192 * s], [0.105, 0.038, 0.066], slate)
    // Fixed main gear. A fluted gaiter over the strut and a teardrop spat
    // open below the axle to expose the running surface of the wheel.
    const z = s * 1.491
    oval([3.323, -0.727, z], [0.547, 0.23, 0.204], slate)
    rod([3.348, -0.742, z], [3.139, -1.519, z], 0.159, ash, 0.112)
    for (let i = 0; i < 9; i++) {
      const f = i / 9,
        x = 3.302 - 0.124 * f,
        y = -0.918 - 0.434 * f
      rod([x, y, z], [x - 0.007, y - 0.03, z], 0.152 - f * 0.027, i < 2 ? iron : slate, 0.159 - f * 0.029, 32)
    }
    wheelFairing(model, s, innerSpat, ash)
    mesh(new T.TorusGeometry(0.279, 0.11, 24, 64), rubber, [2.949, -1.85, z]).name = 'Main tyre'
    rod([2.949, -1.85, z - 0.09], [2.949, -1.85, z + 0.09], 0.19, iron, 0.19, 36)
    for (const d of sides) {
      rod([2.949, -1.85, z + d * 0.09], [2.949, -1.85, z + d * 0.106], 0.128, slate, 0.116, 28)
    }
    rod([10.026, -0.166, 0.066 * s], [10.193, -0.546, 0.067 * s], 0.038, steel)
  }
  mesh(new T.TorusGeometry(0.117, 0.052, 16, 36), rubber, [10.184, -0.559, 0])
  rod([10.184, -0.559, -0.079], [10.184, -0.559, 0.079], 0.073, slate, 0.073, 24)
  rod([9.791, -0.176, 0], [10.117, -0.456, 0], 0.044, ash)
  // Two seats under a continuous faceted hood. The gunner faces the tail.
  // Keep the side ledges and radio shelf at sill height but open the
  // deck over the crew's legs, down to the two different floor levels.
  for (const s of sides) {
    block([4.637, 0.462, 0.31 * s], [2.189, 0.071, 0.12], black)
    block([4.637, 0.24, 0.26 * s], [2.189, 0.43, 0.02], black, 0.004)
  }
  block([4.671, 0.462, 0], [0.488, 0.071, 0.51], black)
  // Looking down between the pedals, the sliding shutter is closed just
  // below the glass. The external pane sits flush with the sloping keel.
  const viewX = 3.631
  for (const [a, b] of [
    [3.34, viewX - 0.09],
    [viewX + 0.09, 4.46],
  ])
    block([(a + b) / 2, 0.072, 0], [b - a, 0.02, 0.524], black, 0.003)
  for (const s of sides) {
    block([viewX, 0.072, s * 0.171], [0.18, 0.02, 0.182], black, 0.003)
    block([viewX, 0.081, s * 0.082], [0.202, 0.016, 0.016], green, 0.002)
    block([viewX + s * 0.093, 0.081, 0], [0.014, 0.016, 0.15], green, 0.002)
    for (const z of [-0.081, 0.081])
      rod([viewX + s * 0.092, 0.085, z], [viewX + s * 0.092, 0.09, z], 0.004, steel)
  }
  block([viewX, 0.055, 0], [0.201, 0.018, 0.176], green, 0.003).name = 'Floor window shutter'
  block([viewX, 0.068, 0], [0.184, 0.004, 0.163], glass, 0.001).name = 'Floor viewing window'
  rod([3.7, 0.077, -0.109], [3.7, 0.124, -0.109], 0.006, steel)
  rod([3.674, 0.124, -0.109], [3.716, 0.124, -0.109], 0.009, black)
  const windowAt = (u: number, v: number, offset = 0): P => {
    // The sightline slopes forward, clear of the bomb suspension lug.
    const x = 3.469 + 0.204 * (u - 0.5),
      z = 0.18 * (v - 0.5)
    const [hi, lo, w, k] = section(fuselage, x)
    const y = (hi + lo - (hi - lo) * (1 - (Math.abs(z) / w) ** (2 / k)) ** (k / 2)) / 2
    return [x, y - 0.004 - offset, z]
  }
  mesh(
    grid(8, 10, (u, v) => [...windowAt(u, v), u, v]),
    black,
  ).name = 'Viewing port lining'
  mesh(
    grid(8, 10, (u, v) => [...windowAt(u, v, 0.004), u, v]),
    glass,
  ).name = 'Belly viewing window'
  const along = Array.from({ length: 11 }, (_, i) => i / 10)
  for (const edge of [0, 1]) {
    tube(
      along.map((t) => windowAt(edge, t)),
      0.009,
      slate,
    )
    tube(
      along.map((t) => windowAt(t, edge)),
      0.009,
      slate,
    )
  }
  block([5.42, 0.007, 0], [1.06, 0.02, 0.524], black, 0.004)
  rod([3.761, 0.082, -0.029], [3.761, 0.485, -0.029], 0.014, iron)
  rod([3.767, 0.357, 0.223], [3.767, 0.485, 0.223], 0.014, iron)
  const kit = flightKit('luftwaffe')
  for (const x of [4.035, 5.313]) {
    const rear = x > 5
    const seated = crewStation(model, kit, rear)
    seated.position.set(x, rear ? 0.34 : 0.392, 0)
    if (rear) seated.rotation.y = Math.PI
    for (const s of sides) rod([x - 0.357, 0.488, s * 0.301], [x + 0.344, 0.491, s * 0.301], 0.028, green)
  }
  // Control column and throttle enter the palms just below the panel.
  for (const [x, h, z] of [
    [3.812, 0.59, -0.029],
    [3.818, 0.593, 0.223],
  ]) {
    rod([x - 0.051, 0.485, z], [x, h, z], 0.014, iron)
    rod([x, h - 0.041, z], [x, h + 0.046, z], 0.016, black)
    rod([x, h + 0.046, z], [x, h + 0.05, z], 0.007, steel)
  }
  instruments(model, kit, [3.733, 0.644, 0])
  block([4.679, 0.626, 0], [0.367, 0.282, 0.548], green)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) block([4.61, 0.547 + 0.044 * i, 0.279 * s], [0.159, 0.022, 0.03], black)
    rod([4.363, 0.537, 0.315 * s], [4.575, 0.962, 0], 0.022, green)
    const gunZ = s * 0.055
    rod([5.479, 0.615, gunZ], [6.278, 0.781, gunZ], 0.023, black, 0.016).name = 'Rear barrel'
    rod([6.249, 0.775, gunZ], [6.306, 0.787, gunZ], 0.022, steel, 0.024)
    block([5.712, 0.671, gunZ], [0.339, 0.08, 0.063], iron).rotation.z = 0.199
    rod([5.633, 0.69, gunZ], [5.562, 0.557, s * 0.14], 0.023, black)
    block([5.742, 0.678, s * 0.136], [0.09, 0.064, 0.125], green)
    mesh(new T.TorusGeometry(0.056, 0.003, 6, 36), iron, [5.877, 0.835, s * 0.112]).rotation.y = Math.PI / 2
    rod([5.873, 0.668, gunZ], [5.877, 0.837, s * 0.112], 0.006, black)
    // Paired collars on the rocking mount and the curved feed chutes on
    // either side of the receiver. D handbook 12A19, figures 16–17.
    const collar = (x: number): P => [x, 0.615 + ((x - 5.479) * 0.166) / 0.799, gunZ]
    rod(collar(5.844), collar(5.906), 0.052, green, 0.044, 24).name = 'Gunner mount collar'
    rod(collar(5.902), collar(5.914), 0.043, steel, 0.042, 24)
    rod(collar(5.913), collar(5.921), 0.035, rubber, 0.031, 24)
    block([5.712, 0.352, s * 0.237], [0.176, 0.154, 0.109], green)
    const feed = new T.CatmullRomCurve3([
      new T.Vector3(5.66, 0.676, gunZ),
      new T.Vector3(5.655, 0.637, s * 0.128),
      new T.Vector3(5.676, 0.55, s * 0.185),
      new T.Vector3(5.712, 0.42, s * 0.234),
    ])
    mesh(new T.TubeGeometry(feed, 32, 0.027, 12), iron)
    for (let i = 1; i < 16; i++) {
      rod(feed.getPointAt(i / 16 - 0.01).toArray(), feed.getPointAt(i / 16 + 0.01).toArray(), 0.029, steel)
    }
  }
  // Station profiles sweep over the roof from the port sill to starboard.
  const hood = [
    [3.25, 0.573, 0.789, 0.32],
    [3.45, 0.558, 0.954, 0.363],
    [3.676, 0.544, 1.094, 0.369],
    [3.819, 0.538, 1.118, 0.373],
    [4.241, 0.532, 1.113, 0.375],
    [4.61, 0.521, 1.089, 0.359],
    [4.858, 0.519, 1.053, 0.346],
    [5.125, 0.513, 1.023, 0.332],
    [5.493, 0.51, 0.967, 0.314],
    [5.719, 0.509, 0.888, 0.281],
    [5.955, 0.514, 0.609, 0.18],
  ]
  function pane(x: number, v: number): P {
    const [base, top, w] = section(hood, x),
      t = Math.min(v, 1 - v)
    const edge = [
      [0, 0, 1],
      [0.239, 0.79, 0.839],
      [0.33, 0.977, 0.59],
      [0.5, 1, 0],
    ]
    let i = 1
    while (edge[i][0] < t) i++
    const a = edge[i - 1],
      b = edge[i],
      k = (t - a[0]) / (b[0] - a[0])
    return [
      x,
      base + (top - base) * T.MathUtils.lerp(a[1], b[1], k),
      w * (v > 0.5 ? -1 : 1) * T.MathUtils.lerp(a[2], b[2], k),
    ]
  }
  const paneMat = new T.MeshPhysicalMaterial({
    color: '#8aadaf',
    transparent: true,
    opacity: 0.238,
    roughness: 0.088,
    metalness: 0.29,
    clearcoat: 1,
    depthWrite: false,
  })
  // The aft face of the hood has an open notch. Keep the two shoulders
  // part of the one glazing mesh used by the reflection pass.
  const glazing = grid(103, 48, (u, v) => [...pane(3.25 + 2.705 * u, v), u, v])
  const triangles = glazing.getIndex()!.array
  const kept: number[] = []
  const openingX = 3.25 + (2.705 * 97) / 103
  const shoulder = 16 / 48
  for (let i = 0; i < triangles.length; i += 6) {
    const row = Math.floor(triangles[i] / 49),
      col = triangles[i] % 49
    if (row < 97 || col < 16 || col >= 32) kept.push(...triangles.subarray(i, i + 6))
  }
  glazing.setIndex(kept)
  mesh(glazing, paneMat).name = 'Perspex hood'
  block([5.873, 0.647, 0], [0.042, 0.038, 0.246], green, 0.009)
  for (const s of sides) {
    const shoulderAt = (x: number) => pane(x, s > 0 ? shoulder : 1 - shoulder)
    rod([5.883, 0.695, s * 0.087], shoulderAt(5.88), 0.026, steel, 0.02)
    rod([5.884, 0.698, s * 0.1], [5.895, 0.624, s * 0.095], 0.021, green)
    rod([5.895, 0.633, s * 0.095], [5.935, 0.556, s * 0.092], 0.022, iron)
  }
  canopyFrames(model, kit, pane, (bar) => {
    bar((u) => [openingX, shoulder + (1 - 2 * shoulder) * u], 0.018)
    for (const x of [3.265, 3.664, 3.731, 3.989, 4.271, 4.586, 4.671, 5.082, 5.538, 5.603]) {
      const heavy = [3.664, 4.586, 5.082, 5.603].includes(x)
      bar((u) => [x, u], heavy ? 0.023 : 0.012, heavy ? '#989e96' : undefined)
    }
    for (const s of sides) {
      const f = (t: number) => (s > 0 ? t : 1 - t)
      bar((u) => [5.89, f(shoulder * u)], 0.014)
      bar((u) => [openingX + (5.955 - openingX) * u, f(shoulder)], 0.016)
      for (const v of [0, 0.156, 0.318])
        bar(
          (u) => [3.26 + (v === 0.318 ? openingX - 3.26 : 2.595) * u, f(v)],
          v === 0 ? 0.025 : 0.011,
          v === 0 ? '#cbcbbd' : undefined,
        )
      for (const [a, b] of [
        [4.274, 4.625],
        [5.084, 4.652],
        [5.591, 5.085],
      ]) {
        bar((u) => [a + (b - a) * u, f(0.325 * u)], 0.012)
      }
    }
  })
  for (const s of sides) {
    const f = (t: number) => (s > 0 ? t : 1 - t)
    mesh(
      grid(
        54,
        4,
        (u, v) => {
          const x = 3.331 + u * 2.479
          const [, base, z] = pane(x, f(0))
          return [x, base - 0.136 * v, s * (Math.abs(z) + 0.042 * v), x / 11, (2 - base + 0.136 * v) / 2.85]
        },
        s > 0,
      ),
      enamel,
    )
    tube(
      Array.from({ length: 37 }, (_, i) => {
        const [x, y, z] = pane(3.399 + (2.356 * i) / 36, f(0))
        return [x, y - 0.048, z + 0.031 * s]
      }),
      0.013,
      ash,
    )
    for (let j = 0; j < 20; j++) {
      const [x, y, z] = pane(3.57 + j * 0.109, f(0))
      oval([x, y - 0.048, z + 0.043 * s], [0.006, 0.006, 0.007], steel)
    }
  }
  rod([4.992, 1.016, 0], [5.015, 1.839, 0], 0.039, green, 0.014)
  rod([4.994, 1.058, 0], [4.997, 1.185, 0], 0.059, ash, 0.04)
  rod([5.015, 1.837, 0], [9.727, 1.827, 0], 0.0032, iron, 0.0032, 6)
  rod([5.277, 1.835, 0], [5.371, 0.971, 0], 0.0022, iron, 0.0022, 6)
  for (const x of [5.138, 9.443]) oval([x, 1.833, 0], [0.046, 0.01, 0.01], enamel)

  const spinner = [
    [0, 0.002],
    [0.042, 0.125],
    [0.164, 0.242],
    [0.324, 0.313],
    [0.535, 0.358],
    [0.68, 0.37],
  ]
  mesh(
    grid(48, spinnerSides, (u, v) => {
      const x = u * 0.68,
        r = section(spinner, x)[0]
      return [x, r * Math.sin(tau * v), r * Math.cos(tau * v), u, v]
    }),
    winterPart('spinner'),
  ).name = 'Spinner'
  const prop = new T.Group()
  prop.name = 'Propeller'
  model.add(prop)
  const blade = [
    [0.32, 0.081, 0.067],
    [0.495, 0.092, 0.057],
    [0.96, 0.144, 0.034],
    [1.274, 0.149, 0.025],
    [1.638, 0.125, 0.015],
    [1.792, 0.074, 0.008],
    [1.82, 0.002, 0.001],
  ]
  const w = workshop(prop)
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + 0.485,
      sn = Math.sin(a),
      cs = Math.cos(a)
    const local = (r: number, z = 0): P => [0.482, r * cs - z * sn, r * sn + z * cs]
    w.rod(local(0.292), local(0.398), 0.105, black, 0.091, 32)
    w.mesh(
      grid(
        40,
        28,
        (u, v) => {
          const r = 0.32 + 1.5 * u,
            [b, h] = section(blade, r)
          const q = b * Math.cos(tau * v),
            n = h * Math.sin(tau * v),
            angle = 0.756 - 0.307 * r
          const [x, y, z] = local(
            r,
            0.023 * Math.sin(u * Math.PI) + q * Math.cos(angle) - n * Math.sin(angle),
          )
          return [x + q * Math.sin(angle) + n * Math.cos(angle), y, z, u, v]
        },
        true,
      ),
      black,
    ).name = 'Propeller blade'
  }
  // A separate frozen subject, clear of the empty centreline rack.
  for (const s of sides) {
    rod([3.457, -0.618, 0.182 * s], [3.082, -1.067, s * 0.184], 0.025, green)
    rod([3.921, -0.614, 0.182 * s], [3.085, -1.064, s * 0.184], 0.016, steel)
  }
  rod([3.082, -1.067, -0.207], [3.082, -1.067, 0.207], 0.023, steel)
  const release = new T.Group()
  release.name = 'Released bomb'
  release.position.set(2.128, -3.285, 0)
  release.rotation.z = 0.274
  model.add(release)
  const bomb = workshop(release)
  const shell = [
    [0, 0.003],
    [0.06, 0.089],
    [0.257, 0.172],
    [0.456, 0.182],
    [1.011, 0.182],
    [1.423, 0.124],
    [1.849, 0.061],
  ]
  bomb.mesh(
    grid(44, 40, (u, v) => {
      const x = u * 1.849,
        r = section(shell, x)[0]
      return [x - 0.93, r * Math.sin(tau * v), r * Math.cos(tau * v), u, v]
    }),
    paint('#404337', 0.48, 0.43),
  )
  bomb.rod([-0.364, 0, 0], [-0.335, 0, 0], 0.184, paint('#aa8028'), 0.184, 44)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.785
    bomb.block(
      [0.797, 0.139 * Math.cos(a), 0.139 * Math.sin(a)],
      [0.548, 0.182, 0.009],
      green,
      0.003,
    ).rotation.x = a
  }
  bomb.mesh(new T.CylinderGeometry(0.231, 0.231, 0.059, 48, 1, true), iron, [1.016, 0, 0]).rotation.z =
    Math.PI / 2
  return model
}

// In the carried position the nose rests inside the swing arms. The
// suspension lug bridges the narrow gap between the case and the belly.
export function mountedStukaBomb(group: T.Group, aircraft: T.Group) {
  const bomb = aircraft.getObjectByName('Released bomb')!.clone()
  bomb.name = 'Centreline bomb'
  bomb.position.set(3.78, -0.886, 0)
  bomb.rotation.z = 0
  group.add(bomb)
  const { block, rod } = workshop(group)
  const steel = paint('#52534a', 0.47, 0.65)
  block([3.68, -0.7, 0], [0.151, 0.073, 0.068], steel, 0.012).name = 'Suspension lug'
  rod([3.68, -0.694, -0.053], [3.68, -0.694, 0.053], 0.014, steel)
}
