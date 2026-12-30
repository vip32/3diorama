import * as T from 'three'
import { grid, paint, section, spinnerSides, workshop, type P } from './geometry'
import { exhaustSteel, sheet, stackUV } from './paint'
import {
  body,
  crownV,
  fin,
  hull,
  keelV,
  length,
  sideV,
  skin,
  span,
  tail,
  wing,
  wingPoint,
} from './hurricaneShape'
import {
  hurricaneBody,
  hurricaneFin,
  hurricaneRadiator,
  hurricaneTail,
  hurricaneWing,
  night,
  white,
  green,
} from './hurricanePaint'
import { cockpit } from './hurricaneDetails'
import { bayEnd, hurricaneWheel } from './hurricaneWheel'
import { pistonPort } from './pistonPower'

const { PI, sin, cos, abs, sqrt } = Math
const tau = 2 * PI
const sides = [1, -1]
const cosine = (t: number) => (1 - cos(PI * t)) / 2
const belly = (s: number) => paint(s > 0 ? night : white, 0.63, 0.09)
const power = (v: number, k: number) => Math.sign(v) * abs(v) ** k
// Span limits, spanwise subdivisions and cut-back as a fraction of chord.
const landingWindow = [2.875, 3.125, 8, 0.073] as const
const tipWindow = [5.908, 6.014, 8, 0.144] as const

function airframe(root: T.Group) {
  const { mesh } = workshop(root)
  const skins = sides.map(hurricaneBody)
  // The aft fairing is taut fabric over stringers. Set the shallow valleys
  // in developed coordinates so they taper with the painted ridges.
  const stations = Array.from({ length: 351 }, (_, i) => {
    const x = 0.51 + ((8.89 - 0.51) * i) / 350
    const top = crownV(x),
      girth = keelV(x) - top
    const sag =
      0.0011 * girth * T.MathUtils.smoothstep(x, 4.79, 4.98) * (1 - T.MathUtils.smoothstep(x, 8.52, 8.89))
    return { x, top, girth, sag }
  })
  for (const [i, s] of sides.entries()) {
    // Terminate the two open edges directly on the windscreen and hood.
    // The aft coaming closes the change in section at the end of the rails.
    mesh(
      grid(
        350,
        96,
        (u, v) => {
          const { x, top, girth, sag } = stations[Math.round(350 * u)]
          const [p, y] = hull(x, v, s)
          // Local recess into the centre section above each retracted tyre.
          if (p[1] < -0.5 && x > 2.34 && x < 3.2) {
            const r = Math.hypot(x - 2.776, abs(p[2]) - 0.376)
            p[1] +=
              0.18 * (1 - T.MathUtils.smoothstep(r, 0.33, 0.41)) * T.MathUtils.smoothstep(-p[1], 0.5, 0.73)
          }
          const depression = sag * sin((17 * PI * (y - top)) / girth) ** 2
          p[1] -= depression * cos(PI * v)
          p[2] -= s * depression * sin(PI * v)
          return [...p, x / 9.6, y / 2.6]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Fuselage'
    // Round off the sternpost under the rudder hinge.
    mesh(
      grid(
        5,
        48,
        (u, v) => {
          const [[x, y, z], q] = hull(8.89, v, s)
          return [x + 0.008 * sin((u * PI) / 2), y, z * cos((u * PI) / 2), x / 9.6, q / 2.6]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Sternpost'
    const upper = hurricaneWing(s, true),
      lower = hurricaneWing(s, false)
    hurricaneWheel(root, s, lower)
    for (const face of sides) {
      const mat = face > 0 ? upper : lower
      // Share the edge samples of both openings with the clear covers.
      for (const [a, b, n, start] of [
        [face > 0 ? 0 : bayEnd, landingWindow[0], face > 0 ? 45 : 34, 0],
        landingWindow,
        [landingWindow[1], tipWindow[0], 50, 0],
        tipWindow,
        [tipWindow[1], span, 10, 0],
      ]) {
        mesh(
          grid(
            78,
            n,
            (u, v) => {
              const z = a + (b - a) * (b === span ? sin((v * PI) / 2) : v)
              const [x, y] = wingPoint(start + (1 - start) * cosine(u), z, face)
              return [x, y, s * z, (x - 1.65) / 3.3, z / 6.1]
            },
            face * s > 0,
          ),
          mat,
        ).name = 'Wing'
      }
    }
    // Concave root fairings. The arc grows aft of the rear spar and runs
    // out into a slender point aft of the flaps.
    for (const face of sides) {
      mesh(
        grid(
          94,
          16,
          (u, v) => {
            const start = face > 0 ? 2.073 : 4.28
            const x = start + (4.913 - start) * cosine(u)
            const t = Math.min(1, (x - 2.073) / (4.59 - 2.073))
            const fade = Math.sqrt(
              Math.min(1, Math.max(0, (x - start) / 0.18), Math.max(0, (4.913 - x) / 0.57)),
            )
            const y = wingPoint(t, 0.74, face)[1] - 0.043 * Math.max(0, x - 4.59)
            const height = (face > 0 ? 0.116 + 0.108 * t : -0.062) * fade
            const h = y + height * (1 - sin((v * PI) / 2))
            const width = (0.173 + 0.323 * t) * fade
            const z = Math.max(0, skin(x, h) - 0.008) + width * (1 - cos((v * PI) / 2))
            return [x, h, s * z, (x - 1.65) / 3.3, z / 6.1]
          },
          face * s > 0,
        ),
        face > 0 ? upper : lower,
      ).name = 'Wing fillet'
    }
    wingLights(root, s)
    // Symmetric tail sections, including the cut-back at the elevator roots.
    function foil(rows: number[][], at: number, u: number, face: number) {
      const [a, b, h, w] = section(rows, at),
        t = cosine(u)
      return [a + (b - a) * t, h + face * w * 1.48 * sin(PI * u) * (1 - 0.91 * t)]
    }
    for (const face of sides) {
      mesh(
        grid(
          49,
          44,
          (u, v) => {
            const z = 1.652 * sin((v * PI) / 2)
            const [x, y] = foil(tail, z, u, face)
            return [x, y, s * z, (x - 7.6) / 2, z / 1.7]
          },
          face * s > 0,
        ),
        hurricaneTail(face > 0, s),
      ).name = 'Tailplane and elevator'
    }
    mesh(
      grid(
        68,
        92,
        (u, v) => {
          const y = -0.598 + 1.938 * cosine(v)
          const [x, z] = foil(fin, y, u, s)
          return [x, y, z, (x - 7.5) / 2.1, (1.4 - y) / 2.2]
        },
        s < 0,
      ),
      hurricaneFin(s),
    ).name = 'Fin and rudder'
  }
  return skins
}

function wingLights(root: T.Group, s: number) {
  const { mesh, rod, block, tube, oval } = workshop(root)
  const housing = paint('#1c2221', 0.58, 0.4)
  const silver = paint('#c4c0ac', 0.21, 0.78)
  const clear = paint('#bcced3', 0.13, 0.14)
  clear.transparent = true
  clear.opacity = 0.2
  clear.depthWrite = false
  for (const window of [landingWindow, tipWindow]) {
    const [a, b, n, depth] = window
    const tip = window === tipWindow
    const cover = (u: number, z: number): P => {
      const [x, y] = wingPoint(depth * u * u, z, u < 0 ? -1 : 1)
      return [x, y, s * z]
    }
    mesh(
      grid(24, n, (u, v) => [...cover(u * 2 - 1, a + (b - a) * v), u, v], s < 0),
      clear,
    ).name = tip ? 'Navigation light cover' : 'Landing light cover'
    for (const z of [a, b]) {
      tube(
        Array.from({ length: 25 }, (_, j) => cover(j / 12 - 1, z)),
        tip ? 0.0025 : 0.005,
        housing,
      )
      mesh(
        grid(14, 2, (u, v) => {
          const [x, h] = wingPoint(depth * u * u, z, 1)
          const low = wingPoint(depth * u * u, z, -1)[1]
          return [x, low + (h - low) * v, s * z, u, v]
        }),
        housing,
      )
    }
    if (tip) {
      // The coloured bulb sits inside the clear leading-edge fairing.
      mesh(
        grid(1, n, (u, v) => {
          const z = a + (b - a) * v
          const [x, high] = wingPoint(depth, z, 1)
          const low = wingPoint(depth, z, -1)[1]
          return [x, low + (high - low) * u, s * z, u, v]
        }),
        housing,
      )
      const z = (a + b) / 2
      const [x, y] = wingPoint(0, z, 1)
      const nav = paint(s > 0 ? '#aa2119' : '#10745b', 0.15, 0.17)
      nav.emissive.copy(nav.color).multiplyScalar(0.38)
      rod([x + 0.116, y + 0.009, s * z], [x + 0.065, y + 0.009, s * z], 0.021, silver, 0.019)
      oval([x + 0.055, y + 0.009, s * z], [0.026, 0.021, 0.021], nav).name = 'Navigation light'
    }
  }
  const [le] = section(wing, 3)
  const yc = wingPoint(0, 3, 1)[1] + 0.018
  block([le + 0.146, yc, s * 3], [0.022, 0.193, 0.249], housing, 0.008)
  mesh(
    grid(
      10,
      36,
      (u, v) => {
        const r = 0.076 * u
        return [le + 0.13 - 0.044 * u * u, yc + r * cos(tau * v), s * 3 + r * sin(tau * v), u, v]
      },
      true,
    ),
    silver,
  ).name = 'Landing light reflector'
  oval([le + 0.08, yc, s * 3], [0.026, 0.021, 0.021], paint('#e9e4cb', 0.18, 0.44))
  rod([le + 0.08, yc - 0.076, s * 3], [le + 0.08, yc + 0.076, s * 3], 0.003, housing)
}

// The three exhausts on each side collect pairs of cylinders. The outlets
// flare aft, with recessed black interiors and a rolled edge on each lip.
function merlin(root: T.Group, skins: T.Material[]) {
  const { mesh, oval, tube } = workshop(root)
  const stack = exhaustSteel(),
    dark = paint('#141313', 0.92, 0.1),
    oxide = paint('#554843', 0.57, 0.48)
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        24,
        6,
        (u, v) => {
          const x = 0.86 + 1.019 * u,
            y = 0.088 + (0.5 - v) * 0.133
          return [x, y, s * (skin(x, y) + 0.003), u, v]
        },
        s > 0,
      ),
      dark,
    ).name = 'Manifold slot'
    for (let j = 0; j < 3; j++) {
      // Keep the downstream end clear of the root of the next pair.
      const origin = 1.006 + j * 0.317
      const pipe = (t: number, a: number, k = 1): P => {
        const turn = 0.22 + 1.24 * sin(t * 1.52)
        const w = 0.103 - 0.052 * sin(PI * t) + 0.002 * t
        const x = origin + 0.235 * t - w * cos(a) * cos(turn) * k
        const y = 0.094 - 0.006 * t + (0.054 - 0.02 * t + 0.013 * t ** 4) * k * sin(a)
        return [
          x,
          y,
          s *
            (skin(origin + 0.2 * t, 0.094) -
              0.044 +
              0.144 * (1 - (1 - t) ** 3) +
              w * k * cos(a) * sin(turn) * 0.7),
        ]
      }
      const shell = mesh(
        grid(22, 32, (u, v) => [...pipe(u, tau * v), u, v], s < 0),
        stack,
      )
      shell.name = 'Exhaust stack'
      stackUV(shell.geometry, j, s)
      // The angled mouth is elliptical. Use the actual plane of the
      // rolled edge and the open area inside it for the efflux.
      const turn = 0.22 + 1.24 * sin(1.52)
      const width = 0.105 * Math.hypot(cos(turn), 0.7 * sin(turn))
      pistonPort(shell, pipe(1, 0, 0), 0.93 * sqrt(width * 0.047), [0.7 * sin(turn), 0, s * cos(turn)], {
        aspect: 0.047 / width,
      })
      mesh(
        grid(
          9,
          32,
          (u, v) => {
            // Return from the outer lip into a continuous, recessed bore.
            const d = Math.min(1, Math.max(0, (u * 9 - 1) / 7))
            const r = u === 0 ? 1 : u === 1 ? 0 : 0.93 - 0.27 * d
            return [...pipe(1 - 0.35 * d, tau * v, r), u, v]
          },
          s > 0,
        ),
        dark,
      ).name = 'Exhaust bore'
      tube(
        Array.from({ length: 33 }, (_, k) => pipe(1, (k * tau) / 32)),
        0.0034,
        oxide,
      )
      tube([pipe(0, PI / 2), pipe(0.39, PI / 2), pipe(0.81, PI / 2), pipe(1, PI / 2)], 0.0019, oxide)
    }
    // Teardrop fairings over the forward cylinder heads pick up the
    // surrounding camouflage at their actual developed station.
    mesh(
      grid(
        30,
        18,
        (u, v) => {
          const x = 0.82 + 0.292 * u
          const a = v * PI
          const h = sin(PI * u) ** 0.65
          const y = 0.322 + 0.025 * u + 0.042 * h * cos(a)
          const z = skin(x, y) + 0.026 * h * sin(a) - 0.002
          return [x, y, s * z, x / 9.6, sideV(x, y) / 2.6]
        },
        s > 0,
      ),
      skins[i],
    ).name = 'Rocker cover blister'
    oval([1.028, -0.176, s * skin(1.028, -0.176)], [0.061, 0.026, 0.018], paint(green, 0.6, 0.16))
  }
}
// The central radiator is an oval intake feeding a deeper, squarer bath.
// Model both the curved duct and its exit gate. Split the shell at the
// centreline so the recognition colours run all the way around the lip.
function cooling(root: T.Group) {
  const { mesh, rod, block, tube } = workshop(root)
  const black = paint('#151919', 0.87, 0.15),
    fin = paint('#4e514c', 0.48, 0.61),
    steel = paint('#797b75', 0.41, 0.63)
  const bath = [
    [3.24, -0.829, -1.167, 0.402, 0.84],
    [3.325, -0.765, -1.217, 0.436, 0.67],
    [3.46, -0.73, -1.245, 0.458, 0.53],
    [3.78, -0.705, -1.261, 0.46, 0.49],
    [4.15, -0.694, -1.229, 0.431, 0.48],
    [4.37, -0.69, -1.174, 0.402, 0.46],
    [4.52, -0.712, -1.12, 0.374, 0.47],
  ]
  const intake = [
    [2.057, -0.859, -0.976, 0.149, 0.48],
    [2.17, -0.794, -0.977, 0.156, 0.52],
    [2.279, -0.715, -0.921, 0.156, 0.53],
    [2.396, -0.697, -0.764, 0.142, 0.64],
  ]
  function contour(rows: number[][], x: number, v: number, s: number): P {
    const [top, low, w, k] = section(rows, x)
    return [x, (top + low) / 2 + (power(cos(PI * v), k) * (top - low)) / 2, s * w * power(sin(PI * v), k)]
  }
  for (const s of sides) {
    const colour = belly(s)
    for (const rows of [bath, intake]) {
      const x0 = rows[0][0],
        x1 = rows.at(-1)![0]
      mesh(
        grid(
          38,
          42,
          (u, v) => {
            const [x, y, z] = contour(rows, x0 + (x1 - x0) * u, v, s)
            const bottom = v > 0.5 ? 0.68 * (section(rows, x)[2] - abs(z)) : 0
            return [x, y, z, (x - 3.1) / 1.6, -y - 0.6 + bottom]
          },
          s > 0,
        ),
        rows === bath ? hurricaneRadiator(s) : colour,
      ).name = rows === bath ? 'Radiator bath' : 'Carburettor intake'
      for (const x of [x0, x1])
        tube(
          Array.from({ length: 35 }, (_, i) => contour(rows, x, i / 34, s)),
          rows === bath ? 0.009 : 0.006,
          colour,
        )
    }
    block([4.391, -1.167, s * 0.186], [0.337, 0.014, 0.369], colour, 0.005).rotation.z = 0.182
    rod([4.236, -1.185, 0], [4.236, -1.185, s * 0.369], 0.01, steel)
    rod([4.265, -0.907, s * 0.32], [4.46, -1.149, s * 0.32], 0.008, steel)
  }
  block([2.112, -0.912, 0], [0.021, 0.116, 0.287], black, 0.018)
  for (let i = -6; i <= 6; i++)
    rod([2.099, -0.962, i * 0.02], [2.099, -0.858, i * 0.02], 0.002, fin, 0.002, 6)
  block([3.56, -1.006, 0], [0.111, 0.416, 0.844], black, 0.054).name = 'Radiator matrix'
  // Front grid and aft ribs seat in channels carried by the matrix.
  for (const x of [3.499, 3.62]) {
    for (const y of [-1.174, -0.855])
      block([x, y, 0], [0.029, 0.013, 0.795], steel, 0.003).name = 'Radiator grille channel'
    for (const side of sides) block([x, -1.014, side * 0.39], [0.029, 0.331, 0.012], steel, 0.003)
  }
  for (let i = 0; i < 21; i++) {
    const y = -1.178 + i * 0.016
    rod([3.498, y, -0.389], [3.498, y, 0.389], 0.0035, fin, 0.0035, 6)
  }
  for (let j = -9; j <= 9; j++) {
    rod([3.49, -1.179, j * 0.043], [3.49, -0.844, j * 0.043], 0.003, fin, 0.003, 6)
    rod([3.63, -1.179, j * 0.043], [3.63, -0.854, j * 0.043], 0.004, fin, 0.004, 6)
  }
  rod([3.253, -1.17, 0], [3.253, -0.824, 0], 0.01, steel)
  rod([3.474, -1.037, 0], [3.498, -1.037, 0], 0.128, fin, 0.128, 48).name = 'Oil cooler'
  rod([3.468, -1.037, 0], [3.478, -1.037, 0], 0.119, black, 0.119, 48)
  for (let k = -6; k <= 6; k++) {
    const z = sqrt(0.119 ** 2 - (k * 0.018) ** 2)
    rod([3.465, -1.037 + k * 0.018, -z], [3.465, -1.037 + k * 0.018, z], 0.003, fin, 0.003, 6)
  }
}

function propeller(root: T.Group) {
  const { mesh, rod } = workshop(root)
  const rim = paint('#262320', 0.45, 0.31)
  // Early broad Rotol spinner with a slight overhang at the cowling.
  const coat = sheet(0.509, 2.1, 560, 2902)
  coat.rect('#1b1b1e', 0, 0, 0.509, 2.1)
  for (const x of [0.181, 0.481]) {
    coat.line('#080a09', x, 0, x, 2.1, 0.003)
    coat.line('#6c695e', x + 0.002, 0, x + 0.002, 2.1, 0.0015)
    coat.rivets(x - 0.009, 0.03, x - 0.009, 2.065, 0.149, 0.004)
  }
  mesh(
    grid(52, spinnerSides, (u, v) => {
      const x = 0.509 * (1 - cos((u * PI) / 2)),
        r = 0.345 * sin((u * PI) / 2)
      return [x, r * sin(tau * v), r * cos(tau * v), x / 0.509, v]
    }),
    coat.finish(0.18),
  ).name = 'Spinner'
  rod([0.506, 0, 0], [0.517, 0, 0], 0.345, rim, 0.339, spinnerSides)
  const rotol = new T.Group()
  rotol.name = 'Propeller'
  root.add(rotol)
  const kit = workshop(rotol)
  const p = sheet(1.34, 0.66, 675, 245)
  p.rect('#202123', 0, 0, 1.34, 0.66)
  p.rect('#e7b734', 1.34 - 0.1016, 0, 0.1016, 0.66)
  for (const y of [0.002, 0.33, 0.658]) {
    p.line('#b19a7073', 0.103, y, 1.33, y, 0.006)
    for (let i = 0; i < 40; i++) p.wear(0.291 + p.random(), y + (p.random() - 0.5) * 0.021, 0.33)
  }
  p.disk('#b29251', 0.182, 0.494, 0.024)
  p.disk('#803127', 0.182, 0.494, 0.018)
  p.disk('#d3ae5e', 0.182, 0.494, 0.009)
  const coatBlade = p.finish(0.12)
  // Radius, half chord, half thickness, blade sweep, geometric pitch.
  const blade = [
    [0.298, 0.064, 0.061, 0, 0.91],
    [0.367, 0.081, 0.055, -0.002, 0.86],
    [0.471, 0.141, 0.044, -0.026, 0.755],
    [0.619, 0.167, 0.037, -0.031, 0.645],
    [0.889, 0.157, 0.028, -0.02, 0.52],
    [1.17, 0.134, 0.02, -0.008, 0.417],
    [1.435, 0.104, 0.013, 0.005, 0.35],
    [1.566, 0.076, 0.008, 0.016, 0.32],
    [1.621, 0.045, 0.006, 0.02, 0.312],
    [1.638, 0, 0, 0.021, 0.31],
  ]
  for (let i = 0; i < 3; i++) {
    const a = tau * (i / 3 + 0.108)
    const rotate = (x: number, r: number, q: number): P => [
      x,
      r * cos(a) - q * sin(a),
      q * cos(a) + r * sin(a),
    ]
    kit.rod(rotate(0.354, 0.241, 0), rotate(0.354, 0.364, 0), 0.074, rim, 0.067, 32)
    kit.mesh(
      grid(
        46,
        36,
        (u, v) => {
          const r = 0.298 + 1.34 * sin((u * PI) / 2)
          const [chord, h, offset, pitch] = section(blade, r)
          const d = chord * cos(v * tau),
            n = h * sin(v * tau)
          return [
            ...rotate(0.354 + d * sin(pitch) + n * cos(pitch), r, offset + d * cos(pitch) - n * sin(pitch)),
            (r - 0.298) / 1.34,
            v,
          ]
        },
        true,
      ),
      coatBlade,
    ).name = 'Rotol blade'
  }
}

function fittings(root: T.Group) {
  const { mesh, oval, rod, tube } = workshop(root)
  const alloy = paint('#a29d8d', 0.38, 0.67),
    dark = paint('#282923', 0.57, 0.32)
  const rubber = paint('#231f1e', 0.84, 0.05)
  // Ventral anti-spin fillet, interrupted for the fixed tailwheel fork.
  const keel = [
    [6.8, -0.716, 0.016],
    [7.35, -0.761, 0.073],
    [7.92, -0.778, 0.102],
    [7.984, -0.714, 0.091],
    [8.156, -0.686, 0.08],
    [8.264, -0.714, 0.079],
    [8.86, -0.595, 0.047],
  ]
  for (const s of sides) {
    mesh(
      grid(
        86,
        18,
        (u, v) => {
          const x = 6.8 + 2.06 * u
          const [end, width] = section(keel, x)
          const low = section(body, x)[1]
          return [
            x,
            low + 0.068 + (end - low - 0.068) * sin((v * PI) / 2),
            s * width * power(cos((v * PI) / 2), 0.73),
            u,
            v,
          ]
        },
        s > 0,
      ),
      belly(s),
    ).name = 'Ventral fin'
    rod([8.033, -0.655, s * 0.057], [8.166, -0.869, s * 0.052], 0.017, alloy, 0.022)
    rod([8.166, -0.869, s * 0.067], [8.166, -0.869, s * 0.051], 0.026, dark)
    rod([8.166, -0.869, s * 0.042], [8.166, -0.869, s * 0.049], 0.068, alloy, 0.059, 30)
    rod([8.166, -0.869, s * 0.049], [8.166, -0.869, s * 0.05], 0.046, dark, 0.046, 24)
    // Rudder trim tab linkage.
    rod([9.333, 0.183, s * 0.012], [9.481, 0.183, s * 0.043], 0.004, dark)
    rod([9.481, 0.183, s * 0.043], [9.48, 0.183, s * 0.006], 0.006, dark)
  }
  rod([8.018, -0.554, 0], [8.033, -0.723, 0], 0.043, dark, 0.033)
  rod([8.033, -0.68, -0.06], [8.033, -0.68, 0.06], 0.025, alloy)
  rod([8.166, -0.869, -0.042], [8.166, -0.869, 0.042], 0.097, rubber, 0.097, 42)
  mesh(new T.TorusGeometry(0.098, 0.044, 16, 48), rubber, [8.166, -0.869, 0]).name = 'Tail wheel'
  // Port pitot and its streamlined support below the outer panel.
  const [x, y] = wingPoint(0.48, 4.35, -1)
  rod([x, y + 0.01, 4.35], [x - 0.048, y - 0.316, 4.35], 0.018, dark, 0.012)
  rod([x - 0.297, y - 0.316, 4.35], [x + 0.024, y - 0.316, 4.35], 0.007, alloy, 0.012, 16).name = 'Pitot'
  rod([x - 0.373, y - 0.315, 4.35], [x - 0.292, y - 0.315, 4.35], 0.004, alloy)
  // P2902's downward identification lamp straddles the recognition
  // colours just behind the radiator. Seat its bezel against the keel.
  const lampX = 4.86
  const keelAt = (x: number) => section(body, x)[1]
  const angle = Math.atan((keelAt(lampX + 0.08) - keelAt(lampX - 0.08)) / 0.16)
  const lamp = new T.Group()
  lamp.name = 'Downward identification lamp'
  lamp.position.set(lampX, keelAt(lampX), 0)
  lamp.rotation.z = angle
  root.add(lamp)
  const fitting = workshop(lamp)
  fitting.rod([0, 0.008, 0], [0, -0.006, 0], 0.079, dark, 0.075, 36)
  fitting.rod([0, -0.006, 0], [0, -0.008, 0], 0.068, alloy, 0.066, 36)
  fitting.oval([0, -0.008, 0], [0.062, 0.009, 0.062], paint('#d48421', 0.16, 0.19)).name = 'Amber lens'

  const mast = paint('#815536', 0.69, 0.06)
  const post = rod([5.268, 0.614, 0], [5.29, 1.446, 0], 0.042, mast, 0.009)
  post.scale.z = 0.55
  // TR.9D HF fit. The feed descends from the triangular lug on the
  // trailing edge of the tapered mast to an insulated deck entry.
  const lug: P = [5.37, 1.249, 0]
  for (const y of [1.223, 1.275]) rod([5.287, y, 0], lug, 0.009, mast, 0.006, 8)
  const entry = section(body, 5.458)[0]
  oval([5.458, entry, 0], [0.032, 0.012, 0.025], dark)
  rod([5.458, entry, 0], [5.454, entry + 0.034, 0], 0.017, alloy, 0.011)
  rod(lug, [5.454, entry + 0.034, 0], 0.00155, dark).name = 'Aerial lead-in'
  rod([8.888, 1.317, 0], [8.888, 1.49, 0], 0.012, dark, 0.009)
  tube([lug, [7.01, 1.34, 0], [8.888, 1.48, 0]], 0.00155, dark).name = 'Aerial wire'
  rod([8.735, 1.468, 0], [8.788, 1.472, 0], 0.008, alloy)
  const crown = section(body, 4.98)[0]
  oval([4.98, crown - 0.006, 0], [0.069, 0.026, 0.046], dark)
  oval([4.98, crown + 0.008, 0], [0.048, 0.025, 0.032], paint('#e2d6a5', 0.16, 0.22))
  oval([9.554, 0.426, 0], [0.022, 0.025, 0.027], paint('#efdfc3', 0.15, 0.22))
}

export function buildHurricane() {
  const root = new T.Group()
  root.name = 'Hawker Hurricane Mk I • P2902 • No. 245 Squadron'
  root.position.x = -length / 2
  const skins = airframe(root)
  merlin(root, skins)
  cooling(root)
  propeller(root)
  fittings(root)
  cockpit(root, skins)
  return root
}
