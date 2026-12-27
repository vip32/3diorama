import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'

const { PI, cos, sin, sqrt } = Math
const deg = PI / 180

// NASA NTRS 19770024231, table 2: 24.13 ft radius, 2.75° precone,
// 5° forward mast. The D/H plan rounds the rotor diameter to 48 ft.
// NASA TM 83274 gives the main blade's linear washout from the rotor axis.
const main = { radius: 7.355, chord: 0.5334, root: 0.5, thickness: 0.12, twist: -10.9, pitch: 14.5 }
const tail = { radius: 1.2954, chord: 0.21336, root: 0.136, thickness: 0.15, twist: 0, pitch: -8 }
type Rotor = typeof main

// Jack Nemeyer, Centaurs 217 on the line (photo 056). Both rotors have
// yellow tips. Widths estimated from the photo. The upper and lower surfaces
// meet halfway down the atlas so erosion rolls continuously around the nose.
function bladeFinish(spec: Rotor) {
  const { radius: r, chord: c } = spec
  const p = sheet(r, 2 * c, spec === main ? 320 : 700, 16237)
  const { rect, metal, random, line, wear, layer, rivets, disk } = p
  metal.fillStyle = '#82a607'
  metal.fillRect(0, 0, r, 2 * c)
  rect(spec === main ? '#56543b' : '#343632', 0, 0, r, c)
  rect('#26272a', 0, c, r, c)
  rect('#eeb933', r - (spec === main ? 0.1524 : 0.1016), 0, 0.16, 2 * c)
  const mount = spec === main ? 0.79 : 0.28
  rect('#373a37', 0, 0, mount, 2 * c)
  for (const s of [-1, 1]) {
    const y = c + s * 0.24 * c
    line('#1a181990', mount, y, r, y, 0.003)
    line('#eee9bb55', mount, y + 0.003, r, y + 0.003, 0.0019)
    line('#1515129a', mount, c + s * 0.14 * c, mount, c + s * 0.96 * c, 0.004)
    line('#1d1b1888', r - 0.029, c, r - 0.029, c + s * c, 0.003)
    rivets(r - 0.019, c, r - 0.019, c + s * c, 0.051, 0.003)
    for (let i = 0; i < 5; i++) {
      const x = mount - 0.043 - i * c * 0.033
      const end = c + s * (0.49 * c + i * 0.072 * c)
      disk('#202120', x, end, 0.006)
      disk('#a8a28f', x, end, 0.0036)
    }
    const block = c * 0.136
    rect('#1a1d1d', mount + c * 0.075, c + s * 0.44 * c - block / 2, c * 0.28, block)
    for (let i = -2; i <= 2; i++)
      line(
        '#ccc9b8',
        mount + c * 0.095,
        c + s * 0.44 * c + i * block * 0.16,
        mount + c * (0.29 - 0.02 * (i % 2)),
        c + s * 0.44 * c + i * block * 0.16,
        0.002,
      )
    // The scarfed doublers follow the transition out of the grip.
    line('#e1dcbc39', mount, c + s * 0.88 * c, mount + 0.35 * c, c + s * 0.35 * c, 0.004)
    line('#29271eac', mount, c + s * 0.873 * c, mount + 0.35 * c, c + s * 0.343 * c, 0.003)
  }
  layer('paintWear', () => {
    for (let i = 0; i < 480 * r; i++) {
      const span = random()
      const x = mount + (r - mount) * span
      const width = (0.02 + 0.18 * span ** 2) * c
      const y = c + (random() - 0.5) * width
      const length = (0.01 + random() * 0.2) * span
      line(random() < 0.5 ? '#b3a68a45' : '#726f6652', x, y, x + length, y + 0.002, 0.001 + random() * 0.007)
      metal.strokeStyle = '#8379a660'
      metal.lineWidth = 0.004
      metal.beginPath()
      metal.moveTo(x, y)
      metal.lineTo(x + length, y + 0.002)
      metal.stroke()
      if (random() < 0.12) wear(x, y, 0.5)
    }
  })
  const mat = p.finish(0.42)
  mat.clearcoat = 0.065
  mat.name = spec === main ? 'Main rotor enamel' : 'Tail rotor enamel'
  return mat
}

// Work in a right-handed local frame on both heads. +Z points out along
// blade one, +X along its motion. The pitch axis is at quarter chord.
function blade(spec: Rotor) {
  const { radius, chord, root, thickness, pitch, twist } = spec
  const big = spec === main
  const foil = new T.Group()
  foil.name = big ? 'Main rotor blade' : 'Tail rotor blade'
  const { mesh } = workshop(foil)
  const surface = bladeFinish(spec)
  const rootPlan = big
    ? [
        [root, 0.105, -0.099],
        [0.644, 0.12, -0.136],
        [0.734, 0.128, -0.232],
        [0.826, 0.132, -0.326],
        [0.965, chord / 4, -0.75 * chord],
      ]
    : [
        [root, 0.044, -0.043],
        [0.21, 0.05, -0.067],
        [0.285, chord / 4, -0.75 * chord],
      ]
  function point(r: number, k: number, side: number): P {
    const span = r / radius
    const [leading, trailing] = section(rootPlan, r)
    const x = leading + (trailing - leading) * k
    // Closed trailing edge NACA 0012 and 0015 with solid built-up roots.
    const naca =
      5 *
      thickness *
      chord *
      (0.2969 * sqrt(k) - 0.126 * k - 0.3516 * k * k + 0.2843 * k ** 3 - 0.1036 * k ** 4)
    const y = side * naca
    const a = deg * (pitch + twist * span)
    const rise = big ? Math.tan(2.75 * deg) * r + 0.028 * span ** 3 : 0
    return [x * cos(a) - y * sin(a), rise + x * sin(a) + y * cos(a), r]
  }
  // Denser samples in the blade root and around the curved leading edge.
  const stations = big ? 18 : 12
  const end = rootPlan[rootPlan.length - 1][0]
  mesh(
    grid(stations + 20, 48, (u, v) => {
      const t = u * (stations + 20)
      const r =
        t <= stations ? root + ((end - root) * t) / stations : end + ((radius - end) * (t - stations)) / 20
      const k = (1 + cos(2 * PI * v)) * 0.5
      return [...point(r, k, v < 0.5 ? 1 : -1), r / radius, v]
    }),
    surface,
  )
  for (const r of [root, radius]) {
    mesh(
      grid(
        24,
        1,
        (v, b) => {
          const k = (1 + cos(PI * v)) * 0.5
          return [
            ...point(r, k, 2 * b - 1),
            (r + (r === root ? 1 : -1) * (0.005 + 0.017 * b)) / radius,
            0.09 + 0.38 * v,
          ]
        },
        r === root,
      ),
      surface,
    )
  }
  if (big) {
    // Short, separately bent trim tab along the trailing edge.
    mesh(
      grid(7, 1, (u, v) => {
        const pointOnEdge = point(6.14 + 0.305 * u, 1, 0)
        pointOnEdge[0] += 0.004 - 0.055 * v
        pointOnEdge[1] += 0.0006 - 0.008 * v
        return [...pointOnEdge, u, v]
      }),
      paint('#3f4136', 0.63, 0.32),
    )
  }
  return foil
}

function hardware() {
  const parts = new T.Group()
  const { mesh, rod, block } = workshop(parts)
  const alloy = paint('#929181', 0.47, 0.65)
  const steel = paint('#c4c0af', 0.33, 0.75)
  const casting = paint('#595b52', 0.49, 0.52)
  const hard = paint('#363936', 0.51, 0.49)
  const rubber = paint('#1e1d1d', 0.87, 0.02)
  const bronze = paint('#ae8956', 0.44, 0.63)
  const marker = paint('#a5392c', 0.68, 0.09)
  // Side elevations of the forged linkages. Bevel only the exposed edge.
  function plate(shape: number[][], z: number, depth: number, material: T.Material) {
    const path = new T.Shape(shape.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(path, {
      steps: 1,
      depth,
      bevelSegments: 1,
      bevelSize: 0.0015,
      bevelThickness: 0.0015,
    })
    return mesh(geo.translate(0, 0, z - depth / 2), material)
  }
  function stack(a: number, b: number, r: number, m: T.Material, r2 = r, sides = 28) {
    return rod([0, a, 0], [0, b, 0], r, m, r2, sides)
  }
  function pivot([x, y, z]: P, r: number, half: number) {
    rod([x, y, z - half], [x, y, z + half], r, casting)
    for (const s of [-1, 1]) {
      const at = (d: number): P => [x, y, z + s * (half + r * d)]
      rod(at(-0.1), at(0.16), r * 1.14, bronze, r * 1.14, 12)
      rod(at(0.16), at(0.52), r * 0.78, steel, r * 0.78, 6)
    }
  }
  return { parts, rod, block, alloy, steel, casting, hard, rubber, bronze, marker, plate, stack, pivot }
}

function mast(head: T.Group) {
  const { parts, rod, stack, alloy, steel, casting, hard, rubber, bronze } = hardware()
  stack(-0.95, -0.84, 0.151, hard, 0.112)
  stack(-0.89, -0.878, 0.16, casting)
  stack(-0.84, -0.738, 0.094, alloy)
  stack(-0.756, -0.716, 0.178, hard, 0.18)
  stack(-0.718, -0.705, 0.188, rubber)
  stack(-0.705, -0.665, 0.18, casting, 0.166)
  stack(-0.665, -0.649, 0.137, alloy)
  stack(-0.666, -0.514, 0.089, casting)
  stack(-0.554, -0.494, 0.119, alloy)
  stack(-0.503, -0.359, 0.054, rubber, 0.044)
  // Concentric pleats of the dust boot and the polished section of mast.
  for (let i = 0; i < 9; i++) {
    const y = -0.495 + i * 0.015
    const r = 0.068 - i * 0.0018
    stack(y, y + 0.007, r - 0.012, rubber, r)
    stack(y + 0.007, y + 0.015, r, rubber, r - 0.012)
  }
  stack(-0.365, 0.086, 0.045, steel)
  stack(0.162, 0.185, 0.054, casting, 0.05)
  stack(0.185, 0.2, 0.043, steel, 0.04, 8)
  stack(0.2, 0.206, 0.029, hard)
  stack(-0.37, -0.36, 0.049, alloy)
  stack(-0.266, -0.195, 0.067, hard)
  stack(-0.269, -0.26, 0.07, bronze)
  stack(-0.196, -0.189, 0.068, alloy)
  for (let i = 0; i < 12; i++) {
    const a = (2 * PI * i) / 12
    const x = 0.148 * cos(a),
      z = 0.148 * sin(a)
    rod([x, -0.676, z], [x, -0.658, z], 0.007, steel, 0.007, 6)
    if (i % 3 === 0) {
      const on = (r: number, h: number): P => [cos(a) * r, h, sin(a) * r]
      rod(on(0.1, -0.757), on(0.217, -0.771), 0.036, hard, 0.023)
      rod(on(0.217, -0.767), on(0.226, -1), 0.011, steel)
      rod(on(0.223, -0.827), on(0.227, -1), 0.016, casting)
      rod(on(0.216, -0.755), on(0.217, -0.785), 0.018, bronze)
    }
  }
  assemble(head, parts, 1)
}

// UH-1H assembly details follow the mast in Burkhard Domke's 0552,
// the common Bell 205 trunnion and grip in 3697 and the tail hub in 6492.
function mainFittings() {
  const { parts, rod, block, plate, pivot, alloy, steel, casting, hard, rubber, bronze, marker } = hardware()
  // Underslung yoke, trunnion bearings and the split blade grip.
  rod([0, 0, 0], [0, 0.007, 0.155], 0.096, hard)
  rod([0, 0.007, 0.13], [0, 0.022, 0.447], 0.089, alloy, 0.084, 24)
  for (const z of [0.152, 0.191, 0.352, 0.403])
    rod([0, 0.048 * z, z], [0, 0.048 * z, z + 0.011], 0.094, casting, 0.094, 22)
  plate(
    [
      [-0.1, -0.068],
      [-0.118, 0.019],
      [-0.059, 0.124],
      [0.059, 0.124],
      [0.116, 0.02],
      [0.094, -0.068],
    ],
    0.084,
    0.072,
    casting,
  )
  rod([0, 0.084, 0], [0.149, 0.084, 0], 0.047, alloy)
  rod([0.136, 0.084, 0], [0.159, 0.084, 0], 0.04, steel, 0.037)
  rod([0.159, 0.084, 0], [0.174, 0.084, 0], 0.014, bronze, 0.014, 6)
  const pitch = deg * (main.pitch + (main.twist * 0.58) / main.radius)
  const grip = (h: number, z: number): P => [-h * sin(pitch), 0.048 * z + h * cos(pitch), z]
  for (const s of [-1, 1]) {
    const lug = block(grip(0.054 * s, 0.501), [0.158, 0.036, 0.305], alloy, 0.016)
    lug.rotation.set(-2.75 * deg, 0, pitch)
    rod(grip(0.057 * s, 0.597), grip(0.078 * s, 0.597), 0.076, alloy, 0.074, 24)
    rod(grip(0.077 * s, 0.597), grip(0.085 * s, 0.597), 0.055, hard, 0.055, 24)
    rod(grip(0.085 * s, 0.597), grip(0.09 * s, 0.597), 0.043, bronze)
    rod(grip(0.09 * s, 0.597), grip(0.111 * s, 0.597), 0.036, steel, 0.036, 6)
    rod(grip(0.111 * s, 0.597), grip(0.116 * s, 0.597), 0.023, casting)
    rod(grip(0.061 * s, 0.411), grip(0.098 * s, 0.411), 0.013, steel, 0.014, 6)
  }
  rod(grip(-0.074, 0.597), grip(0.075, 0.597), 0.033, steel)
  // Pitch horn tied back to the trailing edge of the blade by a drag brace.
  plate(
    [
      [-0.044, 0.076],
      [-0.036, -0.059],
      [-0.237, -0.064],
      [-0.256, -0.024],
      [-0.21, 0.004],
    ],
    0.278,
    0.053,
    casting,
  )
  pivot([-0.21, -0.032, 0.278], 0.021, 0.034)
  rod([-0.21, -0.032, 0.308], [-0.252, -0.017, 0.784], 0.016, alloy)
  for (const z of [0.394, 0.668]) {
    const x = -0.21 - 0.089 * (z - 0.308)
    const y = -0.032 + 0.032 * (z - 0.308)
    rod([x, y, z], [x - 0.006, y + 0.002, z + 0.066], 0.021, steel, 0.021, 8)
    rod([x, y, z], [x - 0.001, y, z + 0.016], 0.022, marker)
  }
  for (const s of [-1, 1]) {
    rod([-0.252, -0.017, 0.772], [-0.254, -0.017 + s * 0.021, 0.844], 0.02, casting)
    rod([-0.254, -0.017, 0.844], [-0.254, -0.017 + s * 0.035, 0.844], 0.016, steel)
    rod([-0.254, -0.017 + s * 0.031, 0.844], [-0.254, -0.017 + s * 0.042, 0.844], 0.024, alloy, 0.024, 8)
  }
  rod([-0.21, -0.032, 0.252], [-0.2, 0.087, 0.014], 0.0145, alloy)
  rod([-0.21, -0.032, 0.252], [-0.208, -0.008, 0.204], 0.019, steel, 0.019, 8)
  pivot([-0.2, 0.087, 0.018], 0.017, 0.032)
  // Rotating scissors, feathering link, dampers and their rod ends.
  plate(
    [
      [0.055, -0.52],
      [0.1, -0.508],
      [0.144, -0.668],
      [0.115, -0.704],
      [0.098, -0.693],
      [0.075, -0.587],
    ],
    0,
    0.056,
    alloy,
  )
  pivot([0.123, -0.68, 0], 0.019, 0.043)
  pivot([0.091, -0.528, 0], 0.017, 0.043)
  plate(
    [
      [0.069, -0.537],
      [0.087, -0.506],
      [0.159, -0.53],
      [0.161, -0.563],
      [0.125, -0.573],
    ],
    0,
    0.052,
    casting,
  )
  pivot([0.149, -0.546, 0], 0.017, 0.032)
  rod([0.149, -0.545, 0], [0.247, 0.15, 0], 0.012, alloy)
  rod([0.149, -0.545, 0], [0.162, -0.455, 0], 0.015, steel, 0.014, 8)
  rod([0.234, 0.061, 0], [0.247, 0.15, 0], 0.015, steel, 0.016, 8)
  rod([0.161, -0.46, 0], [0.162, -0.448, 0], 0.015, marker)
  rod([0.052, -0.23, 0], [0.14, -0.23, 0], 0.033, hard, 0.026)
  rod([0.088, -0.23, 0], [0.123, -0.23, 0], 0.034, bronze)
  pivot([0.135, -0.23, 0], 0.02, 0.042)
  rod([0.135, -0.23, 0.032], [0.158, 0.149, 0.032], 0.009, alloy)
  rod([0.135, -0.23, 0.032], [0.149, -0.015, 0.032], 0.014, casting)
  rod([0.149, -0.015, 0.032], [0.15, -0.002, 0.032], 0.016, steel)
  plate(
    [
      [0.151, 0.179],
      [0.165, 0.104],
      [0.042, 0.006],
      [0.057, -0.039],
      [0.186, 0.062],
      [0.259, 0.128],
      [0.255, 0.165],
    ],
    0,
    0.026,
    hard,
  )
  pivot([0.157, 0.143, 0.016], 0.017, 0.03)
  pivot([0.247, 0.15, 0], 0.018, 0.032)
  // Stabilizer bar at right angles to the blades. 9 ft 1 3/32 in overall.
  plate(
    [
      [0, 0.109],
      [0, 0.176],
      [0.136, 0.199],
      [0.382, 0.19],
      [0.405, 0.137],
      [0.25, 0.122],
      [0.148, 0.137],
      [0.061, 0.082],
    ],
    0,
    0.043,
    alloy,
  )
  for (const s of [-1, 1]) {
    plate(
      [
        [0.167, 0.151],
        [0.18, 0.181],
        [0.342, 0.174],
        [0.35, 0.145],
      ],
      s * 0.023,
      0.001,
      casting,
    )
    for (const x of [0.066, 0.114, 0.366, 0.385])
      rod([x, 0.161, s * 0.021], [x, 0.161, s * 0.032], 0.007, steel, 0.007, 6)
  }
  rod([0.352, 0.163, 0], [1.285, 0.163, 0], 0.016, alloy, 0.012, 20)
  for (const x of [0.403, 0.422, 1.055, 1.313]) rod([x, 0.163, 0], [x + 0.013, 0.163, 0], 0.022, casting)
  rod([1.043, 0.163, 0], [1.332, 0.163, 0], 0.026, steel, 0.031, 20)
  rod([1.317, 0.163, 0], [1.367, 0.163, 0], 0.031, casting, 0.039, 20)
  rod([1.367, 0.163, 0], [1.3855, 0.163, 0], 0.039, alloy, 0.027, 20)
  rod([1.354, 0.163, 0], [1.363, 0.163, 0], 0.039, rubber)
  return parts
}

function tailFittings() {
  const { parts, rod, plate, pivot, alloy, steel, casting, hard, bronze, marker } = hardware()
  // Two-bolt roots in opposed feathering grips. The star and both links
  // are on the outside of the disc, visible from the aircraft's left.
  rod([0, 0, 0], [0, 0, 0.137], 0.045, bronze, 0.04, 24)
  rod([0, 0, 0.083], [0, 0, 0.138], 0.05, casting, 0.052, 24)
  for (const s of [-1, 1]) {
    const tab = plate(
      [
        [-0.043, 0.086],
        [0.043, 0.086],
        [0.06, 0.165],
        [0.039, 0.212],
        [-0.038, 0.212],
        [-0.062, 0.165],
      ],
      s * -0.024,
      0.017,
      alloy,
    )
    tab.rotation.set(PI / 2, 0, -8 * deg, 'ZXY')
    for (const x of [-0.032, 0.032]) {
      const at = (d: number): P => [x + s * 0.14 * d, -x * 0.14 + d * s, 0.173]
      rod(at(0), at(0.036), 0.009, hard)
      rod(at(0.032), at(0.041), 0.016, bronze)
      rod(at(0.041), at(0.053), 0.01, steel, 0.01, 6)
    }
  }
  plate(
    [
      [0.015, 0],
      [0.042, -0.028],
      [0.124, -0.026],
      [0.136, 0.004],
      [0.046, 0.029],
    ],
    0.095,
    0.019,
    bronze,
  )
  pivot([0.118, -0.01, 0.095], 0.011, 0.016)
  plate(
    [
      [-0.007, 0.106],
      [0.009, 0.143],
      [0.139, 0.148],
      [0.146, 0.121],
      [0.098, 0.114],
    ],
    0,
    0.025,
    alloy,
  )
  pivot([0.134, 0.135, 0], 0.011, 0.016)
  rod([0.118, -0.01, 0.095], [0.134, 0.135, 0.015], 0.007, steel)
  rod([0.123, 0.042, 0.067], [0.129, 0.09, 0.04], 0.011, bronze, 0.011, 8)
  rod([0, 0, 0.062], [0, 0, 0.074], 0.046, marker, 0.046, 24)
  return parts
}

function pair(head: T.Group, spec: Rotor, parts: T.Group) {
  const half = new T.Group()
  assemble(half, parts, 1)
  half.add(blade(spec))
  const opposite = half.clone()
  opposite.rotation.y = PI
  head.add(half, opposite)
}

// NASA 19830024247, table I. Sample the actual blade sections during
// each shutter interval. The mast, gearbox and swashplate stay fixed.
// The phase comes from the centre of the exposure, never elapsed time.
export function rotorExposure(root: T.Group, tailRpm = 1655) {
  const elements = [
    { name: 'Main rotor blade', rpm: 324 },
    { name: 'Tail rotor blade', rpm: tailRpm },
  ].flatMap(({ name, rpm }) =>
    root.getObjectsByProperty('name', name).map((blade) => {
      const pair = blade.parent!
      return { pair, phase: pair.rotation.y, omega: (rpm * PI) / 30 }
    }),
  )
  const moving = new Set<T.Mesh>()
  for (const { pair } of elements) {
    pair.traverse((part) => {
      if (part instanceof T.Mesh) moving.add(part)
    })
  }
  function pose(seconds: number) {
    for (const { pair, phase, omega } of elements) {
      pair.rotation.y = phase + seconds * omega
      if (seconds === 0) pair.updateMatrixWorld(true)
    }
  }
  return { moving, pose }
}

export function rotors(root: T.Group) {
  const hub = new T.Group()
  hub.name = 'Main rotor'
  hub.position.set(3.58, 3.6, 0)
  hub.rotation.set(0, -61 * deg, 5 * deg, 'ZYX')
  mast(hub)
  pair(hub, main, mainFittings())
  const antiTorque = new T.Group()
  antiTorque.name = 'Tail rotor'
  antiTorque.position.set(12.374, 3.11, 0.36)
  antiTorque.rotation.set(PI / 2, 0, 33 * deg, 'ZYX')
  bellTailRotor(antiTorque)
  root.add(hub, antiTorque)
}

// 8 ft 6 in two-bladed assembly shared with the early AH-1G.
export function bellTailRotor(antiTorque: T.Group) {
  const { parts, stack, alloy, hard, steel, bronze } = hardware()
  stack(-0.265, -0.228, 0.079, hard, 0.069)
  stack(-0.228, -0.21, 0.07, alloy, 0.056)
  stack(-0.21, -0.019, 0.034, steel)
  stack(-0.086, -0.043, 0.043, hard, 0.055)
  stack(-0.05, 0.049, 0.048, bronze)
  stack(0.046, 0.089, 0.023, steel)
  stack(0.083, 0.1, 0.041, hard, 0.04)
  stack(0.098, 0.147, 0.03, alloy, 0.022, 8)
  stack(0.145, 0.158, 0.016, steel, 0.015, 6)
  assemble(antiTorque, parts, 1)
  pair(antiTorque, tail, tailFittings())
}
