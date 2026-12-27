import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { drab, hullH, hullW } from './ah1gPaint'
import { lacquer, enamel } from './uh1hPaint'

const { PI, sin, cos, abs, sign } = Math
const mix = T.MathUtils.lerp

// Oval single-engine housing. The scoop lips project beyond the flat
// shell, unlike the two engine tunnels of a later SeaCobra.
const cowl = [
  [3.604, 2.358, 1.968, 0.262, 0.67],
  [3.971, 2.365, 1.775, 0.416, 0.691],
  [4.38, 2.366, 1.651, 0.464, 0.68],
  [4.726, 2.381, 1.592, 0.536, 0.72],
  [4.812, 2.38, 1.571, 0.596, 0.61],
  [5.131, 2.371, 1.56, 0.607, 0.62],
  [5.381, 2.35, 1.555, 0.557, 0.77],
  [5.844, 2.313, 1.553, 0.497, 0.862],
  [6.044, 2.275, 1.557, 0.463, 0.91],
  [6.334, 2.252, 1.618, 0.392, 0.955],
  [6.58, 2.217, 1.687, 0.297, 1],
  [6.698, 2.226, 1.726, 0.25, 1],
]
function station(x: number, t: number, s: number, d = 0): P {
  const [hi, low, w, e] = section(cowl, x)
  const a = PI * t
  return [
    x,
    (hi + low) * 0.5 + ((hi - low) * 0.5 + d) * sign(cos(a)) * abs(cos(a)) ** e,
    s * (w + d) * sin(a) ** e,
  ]
}
const uv = ([x, y, z]: P): [number, number, number, number, number] => [x, y, z, x / hullW, 1 - y / hullH]

export function powerplant(root: T.Group, skins: T.Material[]) {
  const parts = new T.Group()
  const { mesh, tube, rod, block, oval } = workshop(parts)
  const dark = paint('#1c1e19', 0.77, 0.16)
  const face = paint('#484a3b', 0.64, 0.21)
  const steel = paint('#827665', 0.41, 0.63)
  const bolt = paint('#a8a796', 0.36, 0.63)
  const lip = paint(drab, 0.63, 0.24)
  const oxide = paint('#4e413a', 0.67, 0.37)
  const hot = paint('#292321', 0.76, 0.42)
  const top = lacquer(1.7, 0.74, 577, 170413, drab)
  for (const x of [0.283, 0.771, 1.187]) top.joint(x, 0.015, x, 0.723)
  for (const y of [0.064, 0.678]) top.rivets(0.263, y, 1.439, y, 0.061)
  top.panel(1.205, 0.203, 0.273, 0.337, 0.038)
  const lid = enamel(top, 'Transmission deck')
  for (const [index, s] of [-1, 1].entries()) {
    const skin = skins[index]
    // Model the rectangular intake as a real hole with a recessed duct,
    // a seven-blade grille, and a lip wrapped over the curved cowling.
    const bay = (x: number, b: number, t: number, e: number) => {
      mesh(
        grid(
          Math.ceil((b - x) * 32),
          Math.ceil((e - t) * 54),
          (u, v) => uv(station(mix(x, b, u), mix(t, e, v), s)),
          s > 0,
        ),
        skin,
      )
    }
    const a = 4.812,
      b = 5.157
    bay(3.604, a, 0, 1)
    bay(a, b, 0, 0.289)
    bay(a, b, 0.733, 1)
    bay(b, 6.698, 0, 1)
    const vent = (u: number, v: number, d = 0) => {
      // Space the vanes uniformly in height on the superellipse.
      const e = 0.615
      const ordinate = mix(cos(PI * 0.289) ** e, -(abs(cos(PI * 0.733)) ** e), v)
      const angle = Math.acos(sign(ordinate) * abs(ordinate) ** (1 / e))
      const p = station(mix(a, b, u), angle / PI, s)
      p[2] += s * d
      return p
    }
    mesh(
      grid(8, 22, (u, v) => [...vent(u, v, -0.015), u, v], s > 0),
      dark,
    )
    for (const k of [0, 1]) {
      mesh(
        grid(24, 2, (u, v) => [...vent(k, u, -0.097 * v), u, v]),
        face,
      )
      mesh(
        grid(12, 2, (u, v) => [...vent(u, k, -0.097 * v), u, v]),
        face,
      )
      tube(
        Array.from({ length: 18 }, (_, i) => vent(k, i / 17, 0.004)),
        0.011,
        lip,
      )
      tube(
        Array.from({ length: 10 }, (_, i) => vent(i / 9, k, 0.004)),
        0.011,
        lip,
      )
    }
    for (let i = 1; i <= 7; i++) {
      const v = i / 8
      mesh(
        grid(14, 3, (u, k) => [...vent(u, v - 0.043 * k, 0.017 - 0.038 * k), u, k]),
        face,
      )
      tube(
        Array.from({ length: 10 }, (_, j) => vent(j / 9, v, 0.017)),
        0.006,
        lip,
      )
    }
    // Smaller cooling aperture behind the intake.
    mesh(
      grid(8, 12, (u, v) => [...station(5.551 + 0.139 * u, 0.341 + 0.195 * v, s, 0.004), u, v], s > 0),
      dark,
    )
    for (const x of [5.551, 5.69]) {
      tube(
        Array.from({ length: 10 }, (_, i) => station(x, 0.34 + (0.195 * i) / 9, s, 0.006)),
        0.009,
        face,
      )
    }
    for (const x of [4.644, 5.351, 6.031, 6.528]) {
      tube(
        Array.from({ length: 30 }, (_, i) => station(x, i / 29, s, 0.002)),
        0.005,
        face,
      )
      for (const v of [0.212, 0.458, 0.702]) {
        rod(station(x, v, s, 0.003), station(x, v, s, 0.012), 0.009, steel, 0.008, 8)
      }
    }
    for (const x of [4.532, 5.197, 5.591, 6.003]) {
      const [u, h, z] = station(x, 0.711, s, 0.003)
      block([u, h, z], [0.079, 0.024, 0.021], dark, 0.004)
      rod([u - 0.031, h, z + s * 0.012], [u + 0.031, h, z + s * 0.012], 0.007, bolt)
    }
    // Tapered mast fairing. Sectioned across the blade axis so that its
    // front face rounds over at the top of the pilot's canopy.
    const hood = (u: number, v: number, over = 0): P => {
      const y = mix(2.181, 2.88, v)
      const nose = 3.595 + 0.492 * v,
        back = 6.222 - 0.611 * v
      const x = mix(nose - over, back + over, u)
      const scale = u < 0.245 ? sqrtEnds(u / 0.245) : u > 0.781 ? sqrtEnds((1 - u) / 0.219) : 1
      return [x, y, s * scale * (mix(0.433, 0.303, v) + over)]
    }
    mesh(
      grid(76, 20, (u, v) => uv(hood((1 - cos(u * PI)) * 0.5, v)), s < 0),
      skin,
    )
    const rim = (u: number, v: number): P => {
      const [x, y, z] = hood((1 - cos(u * PI)) * 0.5, 1, 0.05 - 0.009 * v)
      return [x, y - 0.017 + 0.04 * v, z]
    }
    mesh(
      grid(64, 2, (u, v) => [...rim(u, v), u, v], s < 0),
      face,
    )
    mesh(
      grid(
        64,
        4,
        (u, v) => {
          const [x, y, z] = rim(u, 1)
          return [x, y, z * v, (x - 4) / 1.7, 0.5 + (z * v) / 0.74]
        },
        s > 0,
      ),
      lid,
    )
    mesh(
      grid(
        64,
        2,
        (u, v) => {
          const [x, y, z] = rim(u, 0)
          return [x, y, z * v, u, v]
        },
        s < 0,
      ),
      face,
    )
    for (const u of [0.097, 0.205, 0.405, 0.609, 0.805, 0.914]) {
      const [x, y, z] = rim(u, 1)
      rod([x, y - 0.002, z * 0.925], [x, y + 0.006, z * 0.925], 0.008, steel, 0.007, 8)
    }
  }
  rod([4.423, 2.898, 0], [4.423, 2.913, 0], 0.152, dark, 0.143, 32)
  rod([4.423, 2.91, 0], [4.423, 2.923, 0], 0.135, face, 0.118, 32)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    const x = 4.423 + 0.126 * cos(a),
      z = 0.126 * sin(a)
    rod([x, 2.912, z], [x, 2.926, z], 0.007, bolt, 0.006, 6)
  }
  // Heat-affected tailpipe rolled over at the lip, black inner duct,
  // turbine cone and a short row of diffuser vanes deep inside.
  function pipe(x: number, b: number, r: number, q: number, m: T.Material, inside = false) {
    mesh(
      grid(
        4,
        48,
        (u, v) => {
          const a = 2 * PI * v
          return [mix(x, b, u), 1.976 + cos(a) * mix(r, q, u), sin(a) * mix(r, q, u), u, v]
        },
        !inside,
      ),
      m,
    )
  }
  pipe(6.682, 6.819, 0.251, 0.254, steel)
  pipe(6.702, 6.723, 0.256, 0.256, oxide)
  pipe(6.794, 6.821, 0.259, 0.26, steel)
  pipe(6.821, 6.825, 0.26, 0.243, bolt)
  pipe(6.435, 6.825, 0.215, 0.243, hot, true)
  pipe(6.801, 6.825, 0.241, 0.243, oxide, true)
  rod([6.419, 1.976, 0], [6.44, 1.976, 0], 0.223, dark, 0.223, 38)
  rod([6.432, 1.976, 0], [6.674, 1.976, 0], 0.11, oxide, 0.035, 32)
  for (let i = 0; i < 18; i++) {
    const a = (PI * i) / 9
    const vane = block([6.465, 1.976 + 0.156 * cos(a), 0.156 * sin(a)], [0.045, 0.135, 0.008], hot, 0.003)
    vane.rotation.set(a, 0.31, 0, 'XYZ')
  }
  // Rotating red anti-collision beacon aft of the mast on the doghouse.
  const red = paint('#b83221', 0.198, 0.113)
  red.name = 'Anti-collision beacon'
  rod([4.945, 2.89, 0], [4.945, 2.972, 0], 0.104, face, 0.068)
  rod([4.945, 2.955, 0], [4.945, 2.993, 0], 0.069, dark, 0.063)
  rod([4.945, 2.988, 0], [4.945, 3.054, 0], 0.058, red, 0.051, 24)
  oval([4.945, 3.049, 0], [0.052, 0.029, 0.052], red)
  const group = new T.Group()
  group.name = 'T53-L-13 • intake louvers, transmission pylon and exhaust'
  assemble(group, parts, 1)
  root.add(group)
}
function sqrtEnds(t: number) {
  return Math.sqrt(Math.max(0, 1 - (1 - t) ** 2))
}
