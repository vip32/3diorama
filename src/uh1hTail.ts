import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { boomPaint, elevatorPaint, tailUV } from './uh1hTailPaint'

const { PI, cos, sin, sqrt, abs } = Math
const sides = [1, -1]
const mix = T.MathUtils.lerp

// UH-1D/H principal dimensions, fig. 1-60. Scale the profile between
// the nose and the 40 ft 7 3/32 in station. The 42-degree gearbox sits
// just forward of the deep, curved tailcone and its spring guard.
const boom = [
  // x, crown, keel, half breadth
  [6.57, 1.892, 0.928, 0.515],
  [11.34, 1.9733, 1.5441, 0.2182],
  [11.44, 1.975, 1.557, 0.212],
  [11.58, 1.978, 1.574, 0.193],
  [11.705, 1.98, 1.623, 0.155],
  [11.837, 1.98, 1.731, 0.114],
  [11.958, 1.963, 1.892, 0.054],
  [11.977, 1.939, 1.939, 0],
]
const fin = [
  // y, leading and trailing edges, half thickness
  [1.617, 11.44, 11.628, 0.021],
  [1.73, 11.291, 11.837, 0.087],
  [1.883, 10.965, 11.949, 0.116],
  [2.002, 10.835, 12.031, 0.124],
  [2.099, 10.892, 12.097, 0.124],
  [2.19, 11.023, 12.16, 0.117],
  [2.671, 11.664, 12.56, 0.093],
  [2.904, 11.985, 12.726, 0.079],
  [2.97, 12.08, 12.762, 0.075],
  [3.022, 12.148, 12.767, 0.071],
  [3.055, 12.193, 12.742, 0.056],
  [3.071, 12.254, 12.664, 0.037],
  [3.075, 12.55, 12.55, 0],
]

function point(x: number, y: number, z: number): [number, number, number, number, number] {
  return [x, y, z, ...tailUV(x, y)]
}
function skin(parts: T.Group, s: number, identified: boolean) {
  const { mesh } = workshop(parts)
  const mat = boomPaint(s, identified)
  function cone(x: number, v: number, extra = 0) {
    const [top, keel, half] = section(boom, x)
    return point(
      x,
      (top + keel) / 2 + cos(PI * v) * ((top - keel) / 2 + extra),
      s * sin(PI * v) * (half + extra),
    )
  }
  // Roll the outer skin over the taper. Densify the curve at the skid.
  mesh(
    grid(92, 36, (u, v) => cone(mix(6.552, 11.977, sin((PI * u) / 2)), v), s > 0),
    mat,
  )
  for (const [x, w, h] of [
    [6.565, 0.096, 0.013],
    [11.436, 0.041, 0.007],
  ]) {
    mesh(
      grid(8, 36, (u, v) => cone(x + w * (u - 0.5), v, h * Math.min(1, u * 7, (1 - u) * 7)), s > 0),
      mat,
    )
  }
  // The drive shaft cover is a shallow inverted trough with lapped joints.
  for (const x of [6.561, 6.704, 8.114, 9.524, 10.934]) {
    const end = x < 6.7 ? 6.704 : Math.min(x + 1.41, 11.204)
    mesh(
      grid(
        12,
        14,
        (u, v) => {
          const station = mix(x, end, u)
          const [top] = section(boom, station)
          const lip = 0.007 * Math.max(0, 1 - abs(12 * u - 11))
          const a = v * PI * 0.68
          const h =
            top +
            0.026 +
            (0.102 + lip) * Math.sign(cos(a)) * abs(cos(a)) ** 0.72 -
            0.162 * Math.max(0, 1 - (station - 6.561) / 0.07)
          return point(station, h, s * (0.092 + lip) * sin(a) ** 0.72)
        },
        s > 0,
      ),
      mat,
    )
  }
  // Broad leading-edge shaft fairing, a shallow crease at the lip and
  // a thinner sheet-metal trailing edge. The fin has no movable rudder.
  mesh(
    grid(
      46,
      49,
      (u, v) => {
        const y = mix(1.617, 3.075, (1 - cos(PI * v)) * 0.5)
        const [le, te, h] = section(fin, y)
        const t = (1 - cos(PI * u)) * 0.5
        const width = t < 0.24 ? sqrt(1 - (1 - t / 0.24) ** 2) : 1 - ((t - 0.24) / 0.76) ** 1.39
        return point(mix(le, te, t), y, s * h * width)
      },
      s < 0,
    ),
    mat,
  )
}

function elevators(root: T.Group) {
  // 9 ft 4 in span by 2 ft 6 1/2 in. Each half rotates on the common
  // torque tube. A narrow uncovered gap remains either side of the boom.
  const spar = paint('#454735', 0.61, 0.27)
  spar.name = 'Synchronized elevator torque tube'
  const upper = elevatorPaint(true),
    lower = elevatorPaint(false)
  const { mesh, rod } = workshop(root)
  const axis = 9.477,
    height = 1.573
  rod([axis, height, -0.384], [axis, height, 0.384], 0.033, spar)
  for (const s of sides) {
    rod([axis, height, s * 0.266], [axis, height, s * 0.341], 0.067, spar, 0.048, 24)
    const shape = (u: number, z: number, face: number): [number, number, number, number, number] => {
      const t = (1 - cos(PI * u)) * 0.5
      const tip = Math.max(0, 1 - (1.4224 - z) / 0.034)
      const x = 9.246 + 0.7747 * t + 0.009 * tip * tip * (1 - 2 * t)
      const thickness =
        0.061 *
          (1 - 0.22 * tip ** 2) *
          (2.969 * sqrt(t) - 1.26 * t - 3.516 * t * t + 2.843 * t ** 3 - 1.015 * t ** 4) +
        0.0015
      const y = height + 0.048 * (x - axis) - 0.011 * sin(PI * t) + face * thickness
      return [x, y, s * z, (x - 9.215) / 0.84, z / 1.45]
    }
    for (const face of sides) {
      mesh(
        grid(40, 18, (u, v) => shape(u, mix(0.338, 1.4224, sin((v * PI) / 2)), face), s * face > 0),
        face > 0 ? upper : lower,
      )
      mesh(
        grid(40, 1, (u, v) => shape(u, face > 0 ? 1.4224 : 0.338, 2 * v - 1), s * face < 0),
        lower,
      )
      mesh(
        grid(
          1,
          18,
          (u, v) => shape(face > 0 ? 1 : 0, mix(0.338, 1.4224, sin((v * PI) / 2)), 2 * u - 1),
          s * face < 0,
        ),
        lower,
      )
    }
  }
}

function hardware(parts: T.Group) {
  const { rod, oval, tube, block } = workshop(parts)
  const olive = paint('#4e513d', 0.58, 0.18)
  const cap = paint('#363933', 0.54, 0.3)
  const steel = paint('#797769', 0.39, 0.61)
  const dark = paint('#23251e', 0.68, 0.16)
  const lens = paint('#e9e3cb', 0.23, 0.15)
  lens.emissive.set('#6c5e40')
  // Vented cover over the intermediate gearbox and the pair of handling
  // grips aft of the synchronized elevators.
  for (const s of sides) {
    const handle: P[] = []
    for (const x of [10.51, 10.981]) {
      const [top, bottom, r] = section(boom, x)
      const y = 1.577 + (x - 10.51) * 0.057
      const z = s * r * sqrt(1 - ((2 * y - top - bottom) / (top - bottom)) ** 2)
      rod([x, y, z - s * 0.027], [x, y, z + s * 0.013], 0.043, olive)
      rod([x, y, z], [x, y, z + s * 0.059], 0.017, cap, 0.013)
      const direction = x === 10.51 ? 1 : -1
      const bend: P[] = [
        [x, y, z + s * 0.044],
        [x + direction * 0.012, y, z + s * 0.075],
        [x + direction * 0.046, y, z + s * 0.084],
      ]
      handle.push(...(direction > 0 ? bend : bend.reverse()))
    }
    tube(handle, 0.014, olive)
    for (let i = 0; i < 3; i++) {
      const y = 2.026 + i * 0.045
      const [le, te, h] = section(fin, y)
      for (const f of [0.184, 0.319]) {
        const x = mix(le, te, f)
        const z = s * (h - 0.009)
        const vent = block([x, y, z], [0.124, 0.021, 0.026], dark, 0.006)
        vent.rotation.z = 0.14
        vent.rotation.y = s * (f < 0.24 ? -0.14 : 0.077)
        const lip = block([x, y + 0.011, z + s * 0.005], [0.136, 0.014, 0.026], olive, 0.006)
        lip.rotation.z = 0.14
        lip.rotation.y = vent.rotation.y
      }
    }
  }
  // Gearcase and pylon cap, with the port face accepting the tail rotor shaft.
  rod([12.154, 2.964, 0], [12.374, 3.11, 0], 0.113, cap, 0.089, 28)
  rod([12.374, 3.11, -0.115], [12.374, 3.11, 0.115], 0.089, cap, 0.092, 28)
  rod([12.374, 3.11, -0.126], [12.374, 3.11, -0.109], 0.079, steel, 0.084, 24)
  rod([12.374, 3.11, -0.136], [12.374, 3.11, -0.122], 0.058, dark, 0.061, 24)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    const x = 12.374 + cos(a) * 0.071,
      y = 3.11 + sin(a) * 0.071
    rod([x, y, -0.13], [x, y, -0.124], 0.007, cap, 0.007, 6)
  }
  rod([12.366, 3.193, 0], [12.366, 3.227, 0], 0.022, steel, 0.017)
  // Tail FM whip at the aft corner of the fin, clear of the port rotor disc.
  rod([12.603, 3.04, -0.011], [12.609, 3.088, -0.011], 0.031, olive, 0.02)
  rod([12.609, 3.088, -0.011], [12.621, 3.174, -0.011], 0.014, dark, 0.009)
  rod([12.621, 3.174, -0.011], [12.862, 4.267, -0.011], 0.0058, cap, 0.0033, 10)
  // Clear position lamp on the trailing edge, with a metal socket and gasket.
  rod([11.91, 2.05, 0], [12.164, 2.05, 0], 0.057, olive, 0.034)
  rod([12.161, 2.05, 0], [12.177, 2.05, 0], 0.035, dark)
  oval([12.176, 2.05, 0], [0.036, 0.031, 0.031], lens)
  // The spring guard sweeps down and then up at its polished free end.
  rod([11.48, 1.605, 0], [11.76, 1.545, 0], 0.063, olive, 0.028)
  tube(
    [
      [11.722, 1.553, 0],
      [12.38, 1.442, 0],
      [12.606, 1.413, 0],
      [12.681, 1.418, 0],
      [12.741, 1.455, 0],
    ],
    0.017,
    cap,
  )
  rod([12.692, 1.423, 0], [12.743, 1.456, 0], 0.018, steel, 0.015)
}

// Bell 205 narrow pylon and single synchronized elevator, prior to the
// later wire-strike equipment and post-war antenna changes.
export function tail(root: T.Group, identified = true) {
  const group = new T.Group()
  group.name = 'Tail boom and vertical pylon'
  root.add(group)
  const parts = new T.Group()
  for (const s of sides) skin(parts, s, identified)
  hardware(parts)
  assemble(group, parts, 1)
  const surfaces = new T.Group()
  const elevator = new T.Group()
  elevator.name = 'Synchronized elevator'
  elevators(surfaces)
  assemble(elevator, surfaces, 1)
  group.add(elevator)
}
