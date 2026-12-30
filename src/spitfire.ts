import { wing } from './wing'
import * as T from 'three'
import { cockpit, sill } from './cockpit'
import { pistonPort } from './pistonPower'
import {
  belly,
  grey,
  sky,
  bladePaint,
  cannonCover,
  exhaustSteel,
  stackUV,
  radiatorPaint,
  spinnerPaint,
  fuselagePaint,
  elevatorTab,
  rudderTab,
  wingPaint,
  stabilizerPaint,
} from './paint'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'

// Metres from spinner tip, relative to prop shaft. Port is positive Z.
// [station, dorsal contour, ventral contour, half-breadth, section exponent]
const body = [
  [0.609, 0.308, -0.307, 0.309, 1],
  [0.71, 0.328, -0.39, 0.337, 0.93],
  [0.915, 0.374, -0.537, 0.375, 0.84],
  [1.41, 0.412, -0.69, 0.404, 0.78],
  [2.4, 0.419, -0.761, 0.436, 0.77],
  [3.23, 0.42, -0.782, 0.453, 0.81],
  [3.58, 0.453, -0.791, 0.454, 0.84],
  [3.86, 0.517, -0.789, 0.449, 0.86],
  [4.1, 0.535, -0.795, 0.446, 0.88],
  [4.58, 0.565, -0.793, 0.432, 0.89],
  [4.764, 0.6, -0.779, 0.41, 0.92],
  [4.995, 0.628, -0.751, 0.397, 0.94],
  [5.1, 0.63, -0.743, 0.39, 0.946],
  [5.865, 0.587, -0.664, 0.336, 0.963],
  [7.28, 0.49, -0.464, 0.228, 0.98],
  [8.134, 0.452, -0.33, 0.16, 1],
  [8.705, 0.397, -0.254, 0.073, 1],
  [9.1, 0.353, -0.208, 0.037, 1],
  [9.342, 0.278, -0.119, 0.022, 1],
  [9.47, 0.262, 0.245, 0.002, 1],
]
const fin = [
  [7.82, 0.411, -0.351, 0.145],
  [8.04, 0.465, -0.321, 0.135],
  [8.242, 0.59, -0.309, 0.119],
  [8.45, 0.983, -0.292, 0.101],
  [8.675, 1.259, -0.262, 0.086],
  [8.93, 1.371, -0.229, 0.073],
  [9.074, 1.351, -0.215, 0.065],
  [9.264, 1.207, -0.157, 0.054],
  [9.392, 0.94, -0.039, 0.039],
  [9.46, 0.635, 0.143, 0.022],
  [9.47, 0.431, 0.349, 0.001],
]
function shapePow(x: number, n: number) {
  return Math.sign(x) * Math.abs(x) ** n
}
const charcoal = '#202126'
const sides = [1, -1]
const TAU = Math.PI * 2

export function buildSpitfire() {
  const model = new T.Group()
  model.name = 'Supermarine Spitfire Mk IX • MH434'
  const { mesh, block, oval, rod, tube } = workshop(model)
  const dull = paint(charcoal, 0.51, 0.56),
    black = paint('#101115'),
    rim = paint('#777c78', 0.32, 0.82)
  const frame = paint('#374035', 0.47, 0.42),
    ocean = paint(grey),
    light = paint(belly)
  const exhaust = exhaustSteel(),
    oxide = paint('#514940', 0.63, 0.42),
    rubber = paint('#1a1918', 0.8, 0.07)
  const brass = paint('#b68038', 0.39, 0.76)
  const tailPaint = stabilizerPaint(),
    tailBelly = stabilizerPaint(false),
    radiator = radiatorPaint()
  const spinner = spinnerPaint()
  const propeller = bladePaint(),
    tips = paint('#ffc21c', 0.48, 0.21)
  function airframe(rows: number[][], side: number, mat: T.Material, segments: number) {
    const start = rows[0][0],
      end = rows[rows.length - 1][0]
    mesh(
      grid(
        segments,
        48,
        (u, v) => {
          const x = start + u * (end - start),
            [h, l, b, k = 0.84] = section(rows, x)
          const theta = Math.PI * v
          const y = (h + l) * 0.5 + (h - l) * 0.5 * shapePow(Math.cos(theta), k)
          const z = side * b * shapePow(Math.sin(theta), k)
          // Correct the roundel and serial projection around the curved cross section.
          const arc = (0.5 - v) * Math.PI * (h - l) * 0.475 + (h + l) * 0.5
          const adjust = T.MathUtils.smoothstep(x, 4.78, 5.36) * (1 - T.MathUtils.smoothstep(x, 7.52, 7.87))
          const decalY = T.MathUtils.lerp(y, arc, 0.47 * adjust)
          return [x, sill(x, y, z), z, x / 9.6, (1.5 - decalY) / 2.4]
        },
        side > 0,
      ),
      mat,
    ).name = rows === fin ? 'Fin and rudder' : 'Fuselage'
  }
  const tailEdges = [
    [0, 7.916, 9.278],
    [0.63, 7.998, 9.243],
    [1.185, 8.14, 9.136],
    [1.423, 8.247, 8.984],
    [1.575, 8.452, 8.758],
    [1.6, 8.61, 8.611],
  ]
  function tailHeight(x: number, z: number) {
    const [front, back] = section(tailEdges, z)
    const t = T.MathUtils.clamp((x - front) / (back - front), 0, 1)
    return 0.059 * (back - front) * Math.sin(Math.PI * t) ** 0.66
  }
  // Fit each shroud and its fasteners to the local fabric. The pin on
  // the tab sits over its hinge so the rod clears the moving surface.
  function trim(name: string, hinge: number, at: (x: number, offset: number, cross?: number) => P) {
    const from = hinge - 0.208,
      exit = hinge - 0.077
    mesh(
      grid(16, 12, (u, v) => {
        const a = Math.PI * v
        return [
          ...at(
            from + (exit - from) * u,
            (0.004 + 0.023 * u) * Math.sin(a),
            (0.012 + 0.006 * u) * Math.cos(a),
          ),
          u,
          v,
        ]
      }),
      frame,
    ).name = name + ' trim shroud'
    for (const sign of sides) {
      for (let i = 0; i < 5; i++) {
        const x = from + 0.014 + i * 0.026,
          cross = sign * (0.01 + 0.001 * i)
        rod(at(x, 0, cross), at(x, 0.006, cross), 0.0025, rim, 0.002, 8)
      }
    }
    const pin = at(hinge, 0.046)
    rod(at(hinge + 0.024, -0.004), pin, 0.012, frame, 0.006).name = name + ' trim horn'
    rod(at(hinge, 0.046, -0.01), at(hinge, 0.046, 0.01), 0.005, rim, 0.005, 8)
    rod(at(exit - 0.02, 0.015), pin, 0.0045, rim).name = name + ' trim pushrod'
  }
  const trimY = 0.366
  trim('Rudder', rudderTab(trimY), (x, offset, cross = 0) => {
    const [high, low, b, k = 0.84] = section(fin, x),
      y = trimY + cross
    const t = Math.abs((2 * y - high - low) / (high - low))
    return [x, y, -b * (1 - t ** (2 / k)) ** (k / 2) - offset]
  })
  for (const s of sides) {
    const skin = fuselagePaint(s)
    airframe(body, s, skin, 280)
    airframe(fin, s, skin, 112)
    wing(model, s, wingPaint(s, true), wingPaint(s, false), cannonCover(s))
    for (const upper of [true, false]) {
      mesh(
        grid(
          48,
          26,
          (u, v) => {
            const z = 1.6 * Math.sin(Math.PI * u * 0.5),
              [front, back] = section(tailEdges, z)
            const t = 0.5 - 0.5 * Math.cos(Math.PI * v),
              x = front + (back - front) * t
            const y = 0.212 + (upper ? 1 : -1) * tailHeight(x, z)
            return [x, y, z * s, (x - 7.65) / 2, z / 2]
          },
          upper !== s > 0,
        ),
        upper ? tailPaint : tailBelly,
      ).name = 'Horizontal stabilizer'
    }
    const trimZ = 0.644
    trim(s > 0 ? 'Port elevator' : 'Starboard elevator', elevatorTab(trimZ), (x, offset, cross = 0) => [
      x,
      0.212 + tailHeight(x, trimZ + cross) + offset,
      s * (trimZ + cross),
    ])
    // Paired rudder controls below the tailplane, ahead of the trim tab.
    oval([9.063, 0.073, s * 0.092], [0.047, 0.015, 0.045], ocean).name = 'Rudder horn'
    rod([8.481, 0.071, s * 0.086], [9.059, 0.073, s * 0.126], 0.0055, rim).name = 'Rudder pushrod'
    rod([9.059, 0.063, s * 0.126], [9.059, 0.085, s * 0.126], 0.006, dull, 0.006, 8)
    const nav = new T.MeshPhysicalMaterial({
      color: s === 1 ? '#bd1c13' : '#047d47',
      roughness: 0.13,
      metalness: 0.36,
      clearcoat: 1,
    })
    oval([3.059, -0.075, s * 5.577], [0.088, 0.032, 0.038], nav)
    oval([3.046, -0.06, s * 5.601], [0.036, 0.016, 0.014], rim)

    // Paired radiator baths and vanes, underwing covers and cannon fairings.
    const z = s * 0.943
    const bath = [
      [3.18, -0.641, -1.017, 0.31],
      [3.29, -0.578, -1.056, 0.346],
      [3.689, -0.572, -1.058, 0.353],
      [4.155, -0.565, -1.004, 0.342],
      [4.402, -0.568, -0.955, 0.299],
    ]
    mesh(
      grid(37, 52, (u, v) => {
        const x = 3.18 + u * 1.222,
          [h, l, w] = section(bath, x)
        const y = (h + l) * 0.5 + (h - l) * 0.5 * shapePow(Math.sin(TAU * v), 0.34)
        const dz = shapePow(Math.cos(TAU * v), 0.34)
        const dy = shapePow(Math.sin(TAU * v), 0.34)
        // Unwrap the broad bottom face by lateral distance, avoiding
        // a singularity where the superellipse is almost flat.
        const developed =
          Math.abs(dz) > Math.abs(dy)
            ? dz > 0
              ? (v > 0.5 ? 1 : 0) + dy * 0.085
              : 0.5 - dy * 0.085
            : dy > 0
              ? 0.25 - dz * 0.165
              : 0.75 + dz * 0.165
        return [x, y, z + w * dz, u, developed]
      }),
      radiator,
    ).name = 'Coolant radiator bath'
    // Recess both cores behind a rolled lip. Keep the grille in shadow
    // and angle the outlet flap relative to the shallow rear throat.
    const edge = (x: number, t: number): P => {
      const [h, l, w] = section(bath, x)
      return [
        x,
        (h + l) * 0.5 + (h - l) * 0.5 * shapePow(Math.sin(t), 0.34),
        z + w * shapePow(Math.cos(t), 0.34),
      ]
    }
    for (const x of [3.18, 4.402]) {
      tube(
        Array.from({ length: 65 }, (_, i) => edge(x, (i * TAU) / 64)),
        0.009,
        light,
      )
    }
    block([3.37, -0.862, z], [0.065, 0.36, 0.673], black, 0.041)
    block([4.229, -0.79, z], [0.074, 0.34, 0.64], dull, 0.033)
    for (let i = 0; i < 20; i++)
      rod(
        [3.32, -1.018 + 0.016 * i, z - 0.306],
        [3.32, -1.018 + 0.016 * i, z + 0.306],
        0.0037,
        dull,
        0.0037,
        6,
      )
    for (let i = -9; i <= 9; i++)
      rod([3.319, -1.017, z + 0.033 * i], [3.319, -0.704, z + 0.033 * i], 0.0037, rim, 0.0037, 6)
    rod([3.272, -1.038, z], [3.272, -0.676, z], 0.012, light)
    block([4.331, -0.97, z], [0.378, 0.021, 0.625], light, 0.007).rotation.z = 0.081
    rod([4.15, -0.994, z - 0.314], [4.15, -0.994, z + 0.314], 0.011, dull)
    for (const side of [-1, 1]) {
      rod([4.231, -0.829, z + side * 0.255], [4.425, -0.954, z + side * 0.255], 0.011, rim)
      tube(
        [
          edge(3.256, side > 0 ? 5.38 : 4.04),
          edge(3.622, side > 0 ? 5.38 : 4.04),
          edge(4.137, side > 0 ? 5.38 : 4.04),
        ],
        0.0046,
        rim,
      )
    }
    // Follow the cowl here. A flat slab projecting from the engine
    // sliced through the inboard part of each rolled lip.
    const skinPoint = (x: number, y: number) => {
      const [high, low, z, k] = section(body, x)
      const v = Math.abs((2 * y - high - low) / (high - low))
      return new T.Vector3(x, y, s * z * Math.max(0, 1 - v ** (2 / k)) ** (k / 2))
    }
    mesh(
      grid(
        36,
        8,
        (u, v) => {
          const p = skinPoint(0.923 + 0.985 * u, 0.158 - 0.126 * v)
          return [p.x, p.y, p.z + 0.0025 * s, u, v]
        },
        s > 0,
      ),
      black,
    ).name = 'Manifold slot'
    for (let j = 0; j < 6; j++) {
      // The early Mk IX fishtail changes from a round elbow to a tall,
      // narrow slot. The two sides of the elbow flatten before the flare.
      const x = 0.986 + 0.155 * j
      const w = section(body, x)[2] - 0.026
      const bend = (t: number) => 0.31 + 0.952 * t
      const pipe = (t: number, a: number, r: number): P => {
        const angle = bend(t)
        const shift = 0.06 * t * t + 0.031 * t
        const z = w + 0.128 * t - 0.045 * t * t
        const flare = T.MathUtils.smoothstep(t, 0.36, 1)
        const round = (q: number) => Math.sign(q) * Math.abs(q) ** (1 - 0.35 * flare)
        const across = r * round(Math.cos(a)) * (1 - 0.54 * T.MathUtils.smoothstep(t, 0.06, 0.98))
        const rise = r * round(Math.sin(a)) * (0.78 + 0.39 * flare)
        return [
          x + shift - across * Math.cos(angle),
          0.092 + 0.012 * t * t + rise,
          s * (z + across * Math.sin(angle)),
        ]
      }
      const stack = mesh(
        grid(14, 32, (t, v) => [...pipe(t, v * TAU, 0.058 - 0.008 * t), t, v], s < 0),
        exhaust,
      )
      stack.name = 'Exhaust stack'
      stackUV(stack.geometry, j, s)
      const turn = bend(1)
      pistonPort(stack, pipe(1, 0, 0), 0.035, [Math.sin(turn), 0, s * Math.cos(turn)], {
        aspect: 1.17 / 0.46,
      })
      // Oxide ring and the welded seam behind the lip of each stack.
      mesh(
        grid(4, 32, (u, v) => [...pipe(0.84 + u * 0.14, v * TAU, 0.0519 - 0.001 * u), u, v], s < 0),
        oxide,
      )
      mesh(
        grid(3, 32, (u, v) => [...pipe(1, v * TAU, 0.05 - u * 0.005), u, v], s < 0),
        rim,
      )
      mesh(
        grid(
          8,
          32,
          (u, v) => {
            const d = Math.min((u * 8) / 7, 1)
            return [...pipe(1 - d * 0.46, v * TAU, u === 1 ? 0 : 0.045 + 0.0037 * d), u, v]
          },
          s > 0,
        ),
        black,
      ).name = 'Exhaust bore'
      tube(
        [pipe(0, Math.PI / 2, 0.058), pipe(0.46, Math.PI / 2, 0.055), pipe(0.98, Math.PI / 2, 0.05)],
        0.0019,
        oxide,
      )
      tube(
        Array.from({ length: 25 }, (_, k) => pipe(1, (k * TAU) / 24, 0.049)),
        0.0028,
        rim,
      )
    }
    // Set the split fasteners normal to the skin, including the curved front ring.
    const fastener = (x: number, y: number) => {
      const p = skinPoint(x, y)
      const a = skinPoint(x + 0.003, y)
        .sub(p)
        .normalize()
      const b = skinPoint(x, y + 0.003)
        .sub(p)
        .normalize()
      const normal = new T.Vector3().crossVectors(a, b).normalize().multiplyScalar(s)
      const angle = Math.sin(100 * x + 355 * y) * Math.PI
      const axis = a.multiplyScalar(0.009 * Math.cos(angle)).addScaledVector(b, 0.009 * Math.sin(angle))
      const q = p.clone().addScaledVector(normal, 0.0027)
      rod(p.clone().addScaledVector(normal, -0.004).toArray(), q.toArray(), 0.015, rim, 0.0115, 16)
      rod(q.clone().sub(axis).toArray(), q.clone().add(axis).toArray(), 0.0016, dull, 0.0016, 6)
    }
    for (let i = 0; i < 11; i++) fastener(0.68 + i * 0.199, 0.18)
    for (let i = 0; i < 7; i++) fastener(0.702, 0.257 - i * 0.09)
    for (let i = 0; i < 9; i++) fastener(2.65, 0.334 - i * 0.097)
    for (let i = 0; i < 7; i++) fastener(2.778 + i * 0.18, -0.008)
    for (let i = 0; i < 4; i++) fastener(1.953 + 0.173 * i, 0.127)
    for (let i = 0; i < 3; i++) fastener(1.958 + 0.173 * i, 0.079)
    // MH434 has the generator scoop below the port stacks and a longer
    // intake above the rear of the starboard bank. Both open forward.
    const [start, length, centre, radius, depth] =
      s > 0 ? [1.097, 0.216, -0.118, 0.031, 0.042] : [1.862, 0.313, 0.271, 0.037, 0.047]
    const scoop = (u: number, v: number, scale = 1): P => {
      const x = start + length * u
      const y = centre + radius * Math.cos(Math.PI * v) * (1 - 0.58 * u * u)
      const rise = depth * Math.sin(Math.PI * v) * (1 - u * u) * scale
      return [x, y, skinPoint(x, y).z + s * (rise - 0.0015)]
    }
    mesh(
      grid(
        20,
        20,
        (u, v) => {
          const [x, y, z] = scoop(u, v)
          return [x, y, z, x / 9.6, (1.5 - y) / 2.4]
        },
        s > 0,
      ),
      skin,
    ).name = s > 0 ? 'Port generator scoop' : 'Starboard upper cowl scoop'
    mesh(
      grid(1, 20, (u, v) => [...scoop(0.022, v, u), u, v], s > 0),
      black,
    )
    tube(
      Array.from({ length: 25 }, (_, i) => scoop(0, i / 24)),
      0.0025,
      ocean,
    )
  }

  const lid = (x: number, y: number, r: number, m: T.Material) => {
    rod([x, y - 0.009, 0], [x, y, 0], r, m, r, 40)
  }
  lid(2.932, 0.43, 0.076, dull)
  lid(2.932, 0.433, 0.064, rim)
  lid(2.932, 0.434, 0.057, ocean)
  block([2.932, 0.437, 0], [0.023, 0.008, 0.075], rim, 0.003).rotation.y = 0.52
  // Spinner with separate backing ring and four variable-pitch, tapered blades.
  const nose = [
    [0, 0.001],
    [0.038, 0.08],
    [0.119, 0.148],
    [0.237, 0.217],
    [0.395, 0.274],
    [0.54, 0.299],
    [0.612, 0.304],
  ]
  mesh(
    grid(64, spinnerSides, (u, v) => {
      const x = u * 0.612,
        r = section(nose, x)[0]
      return [x, r * Math.sin(v * TAU), r * Math.cos(v * TAU), u, v]
    }),
    spinner,
  ).name = 'Spinner'
  const ring = (x: number, r: number, depth: number, m: T.Material) =>
    rod([x, 0, 0], [x + depth, 0, 0], r, m, r, 80)
  ring(0.599, 0.304, 0.024, dull)
  ring(0.625, 0.316, 0.025, paint(sky, 0.36, 0.15))
  for (let i = 0; i < 24; i++) {
    const a = (TAU * (i + 0.33)) / 24
    oval([0.573, Math.cos(a) * 0.3, Math.sin(a) * 0.3], [0.006, 0.005, 0.005], rim)
  }
  const bladeStart = model.children.length
  const blade = [
    [0.245, 0.073, 0.052, 0],
    [0.38, 0.074, 0.051, 0.003],
    [0.636, 0.119, 0.039, 0.014],
    [0.979, 0.137, 0.029, 0.026],
    [1.333, 0.119, 0.019, 0.016],
    [1.554, 0.086, 0.012, 0],
    [1.625, 0.058, 0.008, -0.014],
    [1.644, 0.002, 0.001, -0.017],
  ]
  for (let i = 0; i < 4; i++) {
    const a = TAU * (i / 4 + 0.077),
      sn = Math.sin(a),
      cs = Math.cos(a)
    const pt = (x: number, y: number, z: number): P => [x, y * cs - z * sn, z * cs + y * sn]
    rod(pt(0.477, 0.237, 0), pt(0.477, 0.316, 0), 0.089, black, 0.087, 40)
    rod(pt(0.477, 0.312, 0), pt(0.477, 0.352, 0), 0.079, dull)
    for (const [lo, hi, mat] of [
      [0.267, 1.538, propeller],
      [1.538, 1.644, tips],
    ] as const) {
      mesh(
        grid(
          32,
          32,
          (u, v) => {
            const r = lo + u * (hi - lo),
              [width, h, d] = section(blade, r)
            const pitch = 0.72 - 0.328 * r,
              q = width * Math.cos(TAU * v),
              n = h * Math.sin(TAU * v)
            return [
              ...pt(
                0.477 + q * Math.sin(pitch) + n * Math.cos(pitch),
                r,
                d + q * Math.cos(pitch) - n * Math.sin(pitch),
              ),
              u,
              v,
            ]
          },
          true,
        ),
        mat,
      ).name = mat === tips ? 'Yellow blade tip' : 'Propeller blade'
    }
  }

  const prop = new T.Group()
  prop.name = 'Propeller'
  prop.add(...model.children.slice(bladeStart))
  model.add(prop)

  // Carburettor intake, tail wheel and fairing.
  const intake = [
    [1.457, -0.778, 0.098, 0.146],
    [1.488, -0.778, 0.123, 0.173],
    [1.948, -0.781, 0.161, 0.219],
    [2.43, -0.761, 0.12, 0.233],
    [2.94, -0.758, 0.012, 0.125],
  ]
  mesh(
    grid(48, 52, (u, v) => {
      const x = 1.457 + 1.483 * u,
        [y, h, w] = section(intake, x)
      return [x, y + h * Math.sin(v * TAU), w * Math.cos(v * TAU), u, v]
    }),
    light,
  )
  tube(
    Array.from({ length: 53 }, (_, i) => [
      1.457,
      -0.778 + 0.097 * Math.sin((TAU * i) / 52),
      0.145 * Math.cos((TAU * i) / 52),
    ]),
    0.0062,
    light,
  )
  mesh(
    grid(
      8,
      52,
      (u, v) => [
        1.458 + u * 0.212,
        -0.778 + (0.092 - 0.012 * u) * Math.sin(TAU * v),
        (0.14 - 0.01 * u) * Math.cos(TAU * v),
        u,
        v,
      ],
      true,
    ),
    dull,
  ).name = 'Air intake throat'
  oval([1.663, -0.778, 0], [0.018, 0.085, 0.133], black)
  for (const side of [-1, 1]) {
    tube(
      Array.from({ length: 27 }, (_, i) => {
        const x = 1.48 + (1.414 * i) / 26,
          [y, h, w] = section(intake, x)
        return [x, y - 0.359 * h, side * 0.934 * w]
      }),
      0.0035,
      rim,
    )
  }
  rod([8.5, -0.22, 0], [8.819, -0.495, 0], 0.061, light, 0.041)
  rod([8.642, -0.26, 0], [8.799, -0.499, 0], 0.033, rim)
  mesh(new T.TorusGeometry(0.098, 0.044, 16, 42), rubber, [8.817, -0.499, 0])
  rod([8.817, -0.499, -0.055], [8.817, -0.499, 0.055], 0.064, rim)
  rod([8.817, -0.499, -0.061], [8.817, -0.499, 0.061], 0.024, dull)
  // The white tail lamp projects from a streamlined rudder fairing.
  oval([9.398, 0.219, 0], [0.063, 0.029, 0.032], ocean)
  rod([9.44, 0.219, 0], [9.457, 0.219, 0], 0.024, rim, 0.022, 24)
  oval([9.453, 0.219, 0], [0.017, 0.021, 0.021], paint('#ebe4ce', 0.15, 0.18)).name = 'Tail light'

  cockpit(model)
  rod([5.19, 0.565, 0], [5.225, 1.343, 0], 0.042, frame, 0.012)
  oval([5.189, 0.624, 0], [0.106, 0.027, 0.063], frame)
  // VHF mast with redundant wire lugs. The thin whip aft of this mast
  // in modern photographs of MH434 belongs to its civilian fit.
  for (const y of [1.177, 1.222]) {
    const x = 5.19 + ((y - 0.565) * 0.035) / 0.778
    block([x + 0.023, y, 0], [0.024, 0.017, 0.01], frame, 0.003)
    mesh(new T.TorusGeometry(0.006, 0.004, 7, 16), frame, [x + 0.04, y, 0])
  }
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * TAU) / 8
      rod(
        [8.817 + Math.cos(angle) * 0.041, -0.499 + Math.sin(angle) * 0.041, s * 0.054],
        [8.817 + Math.cos(angle) * 0.041, -0.499 + Math.sin(angle) * 0.041, s * 0.059],
        0.005,
        brass,
        0.005,
        6,
      )
    }
    rod([8.717, -0.394, 0.032 * s], [8.817, -0.499, 0.066 * s], 0.021, light, 0.026)
  }
  // Wingleader's LF IXc photographs (MJ271 and MK177) show the
  // camera in the starboard root and Mk III IFF rod below that wing.
  // The lens sits only just ahead of the leading-edge skin.
  rod([2.145, -0.573, -0.593], [2.123, -0.573, -0.593], 0.05, ocean, 0.044, 32)
  rod([2.124, -0.573, -0.593], [2.121, -0.573, -0.593], 0.036, black, 0.034, 32)
  oval([2.121, -0.573, -0.593], [0.004, 0.025, 0.025], paint('#23313b', 0.12, 0.37)).name = 'G.45 camera port'
  oval([3.163, -0.384, -3.38], [0.051, 0.014, 0.037], light)
  rod([3.163, -0.392, -3.38], [3.163, -0.417, -3.383], 0.022, dull, 0.013)
  rod([3.163, -0.414, -3.383], [3.163, -0.735, -3.416], 0.007, rim, 0.004, 10).name = 'IFF Mk III aerial'

  // The port pressure head has a flattened strut, socket and open tip.
  oval([3.232, -0.255, 4.327], [0.074, 0.017, 0.039], light)
  rod([3.255, -0.596, 4.363], [3.232, -0.251, 4.327], 0.028, light, 0.047).scale.z = 0.39
  rod([3.289, -0.596, 4.363], [3.171, -0.596, 4.363], 0.019, light, 0.02)
  rod([3.175, -0.596, 4.363], [2.996, -0.596, 4.363], 0.014, rim, 0.01)
  rod([2.996, -0.596, 4.363], [2.93, -0.596, 4.363], 0.008, rim)
  rod([2.931, -0.596, 4.363], [2.929, -0.596, 4.363], 0.005, black)

  // Amber identification lamp in the centre panel below the cockpit.
  const lampX = 4.12
  const keel = section(body, lampX)[1]
  rod([lampX, keel + 0.012, 0], [lampX, keel - 0.002, 0], 0.083, dull, 0.08, 40)
  rod([lampX, keel - 0.002, 0], [lampX, keel - 0.005, 0], 0.077, light, 0.074, 40)
  oval([lampX, keel - 0.005, 0], [0.058, 0.007, 0.058], paint('#d68724', 0.17, 0.22)).name =
    'Downward identification lamp'
  model.position.x = -4.25
  return model
}
