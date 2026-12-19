import * as T from 'three'
import { aviator } from './pilot'
import { instruments } from './instruments'
import { grid, paint, section, workshop, type P } from './geometry'

// Stations of the windscreen, sliding hood and fixed rear light.
// Values are x, rail height, crown and half-width.
const hood = [
  [3.483, 0.35, 0.386, 0.216],
  [3.698, 0.313, 0.547, 0.298],
  [3.974, 0.279, 0.675, 0.322],
  [4.215, 0.283, 0.708, 0.34],
  [4.405, 0.284, 0.699, 0.34],
  [4.604, 0.285, 0.645, 0.317],
  [4.66, 0.286, 0.63, 0.304],
  [4.992, 0.309, 0.626, 0.254],
]
function pane(x: number, t: number): P {
  const [base, top, w] = section(hood, x)
  const angle = t * Math.PI
  // Flat front armoured pane, rolling smoothly into the curved hood.
  const front = 1 - T.MathUtils.smoothstep(x, 3.98, 4.07)
  const c = Math.cos(angle)
  const z = Math.sign(c) * Math.abs(c) ** 0.76
  const crown = Math.sin(angle) ** 0.81
  const flat = Math.min(crown / 0.894, 1)
  return [x, base + (top - base) * T.MathUtils.lerp(crown, flat, front), w * z]
}

// Close the fuselage over the engine but recess a well for the pilot.
export function sill(x: number, y: number, z: number) {
  if (x <= 3.48 || x >= 5.027 || y < 0) return y
  const [rail, , w] = section(hood, x)
  const inside = T.MathUtils.smoothstep(x, 3.67, 3.813) * (1 - T.MathUtils.smoothstep(x, 4.938, 5.027))
  const lip = 1 - T.MathUtils.smoothstep(Math.abs(z), w - 0.044, w - 0.005)
  return Math.min(y, rail + 0.012) - inside * lip * 0.24 * T.MathUtils.smoothstep(y, 0, 0.265)
}

export function cockpit(model: T.Group) {
  const { block, rod, mesh, oval, tube } = workshop(model)
  const black = paint('#111514', 0.64, 0.15),
    steel = paint('#848983', 0.36, 0.74)
  const frame = paint('#424b38', 0.49, 0.2),
    liner = paint('#283025', 0.8, 0.03)
  const bakelite = paint('#46271a', 0.58, 0.08),
    brass = paint('#96703d', 0.5, 0.55)
  block([4.34, 0.113, 0], [1.14, 0.11, 0.524], black)
  block([4.48, 0.326, 0], [0.061, 0.375, 0.385], bakelite, 0.049).rotation.z = -0.143
  block([4.537, 0.378, 0], [0.041, 0.442, 0.34], liner).rotation.z = -0.123
  block([4.476, 0.534, 0], [0.09, 0.118, 0.145], bakelite, 0.041)
  // Aft support hoop and twin compressed-air cylinders behind the seat.
  tube(
    Array.from({ length: 25 }, (_, i) => pane(4.581, i / 24)),
    0.018,
    liner,
  )
  for (const s of [-1, 1]) {
    block([4.31, 0.246, 0.288 * s], [0.868, 0.113, 0.052], liner)
    rod([4.033, 0.273, 0.333 * s], [4.951, 0.292, 0.293 * s], 0.012, steel)
    rod([4.033, 0.26, 0.333 * s], [4.951, 0.28, 0.293 * s], 0.009, black)
    rod([4.626, 0.263, 0.206 * s], [4.763, 0.508, 0.147 * s], 0.012, frame)
    rod([4.841, 0.19, 0.084 * s], [4.676, 0.442, 0.084 * s], 0.066, liner)
    oval([4.675, 0.441, 0.084 * s], [0.064, 0.051, 0.064], liner)
    rod([4.674, 0.456, 0.084 * s], [4.637, 0.496, 0.084 * s], 0.013, brass)
    tube(
      [
        [4.64, 0.494, 0.084 * s],
        [4.711, 0.512, 0.125 * s],
        [4.888, 0.28, 0.181 * s],
      ],
      0.005,
      steel,
    )
  }
  instruments(model)
  const glass = new T.MeshPhysicalMaterial({
    color: '#a5c1c5',
    roughness: 0.088,
    transparent: true,
    opacity: 0.22,
    metalness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.057,
    depthWrite: false,
    envMapIntensity: 1.75,
  })
  aviator(model)
  // Parametrisation winds outward. Render only the first interface for clear views inside.
  mesh(
    grid(92, 64, (u, v) => [...pane(3.483 + 1.509 * u, v), u, v], false),
    glass,
  ).name = 'Perspex hood'
  for (const [x, width] of [
    [3.516, 0.02],
    [3.974, 0.018],
    [4.012, 0.007],
    [4.603, 0.014],
    [4.645, 0.012],
    [4.977, 0.022],
  ]) {
    const points = Array.from({ length: 41 }, (_, i) => pane(x, i / 40))
    // Flush metal straps and a separate recessed rubber glazing seal.
    tube(points, width * 0.56, black)
    mesh(
      grid(4, 48, (u, v) => {
        const [a, y, z] = pane(x + (u - 0.5) * width * 2, v)
        return [a, y + Math.sin(v * Math.PI) * width * 0.59, z + Math.cos(v * Math.PI) * width * 0.59, u, v]
      }),
      frame,
    )
    for (let i = 0; i <= 12; i++) {
      const [a, y, z] = pane(x, i / 12)
      const angle = (Math.PI * i) / 12
      rod(
        [a, y, z],
        [a, y + Math.sin(angle) * (width * 0.64 + 0.001), z + Math.cos(angle) * (width * 0.64 + 0.001)],
        0.0036,
        steel,
        0.0036,
        8,
      )
    }
  }
  for (const v of [0, 0.333, 0.667, 1]) {
    const end = v === 0 || v === 1 ? 4.99 : 3.98
    tube(
      Array.from({ length: 31 }, (_, i) => pane(3.49 + ((end - 3.49) * i) / 30, v)),
      0.0105,
      frame,
    )
  }
  for (const s of [-1, 1]) {
    rod([3.933, 0.65, s * 0.043], [3.977, 0.727, s * 0.033], 0.009, black)
    rod([3.974, 0.656, s * 0.043], [3.982, 0.726, s * 0.031], 0.0095, frame)
  }
  oval([3.979, 0.756, 0], [0.022, 0.054, 0.07], frame)
  rod([3.966, 0.756, 0], [3.99, 0.756, 0], 0.056, frame, 0.056, 40)
  // Rear-view mirror and interior windscreen release.
  mesh(new T.TorusGeometry(0.051, 0.004, 8, 42), black, [3.997, 0.756, 0]).rotation.y = Math.PI / 2
  for (const s of [-1, 1]) {
    const [, , z] = pane(4.363, s > 0 ? 0 : 1)
    rod([4.304, 0.293, z], [4.419, 0.293, z], 0.006, steel)
    block([4.3, 0.292, z], [0.024, 0.027, 0.014], frame, 0.003)
    rod([4.01, 0.587, s * 0.19], [4.037, 0.59, s * 0.168], 0.006, steel)
  }
  tube(
    [
      [4.024, 0.589, 0.179],
      [4.028, 0.621, 0],
      [4.024, 0.589, -0.179],
    ],
    0.0033,
    liner,
  )
  oval([3.998, 0.756, 0], [0.006, 0.049, 0.049], paint('#aac0cf', 0.08, 0.96))
  for (const v of [0, 1]) {
    const s = v === 0 ? 1 : -1
    for (let i = 0; i < 12; i++) {
      const [x, y, z] = pane(4.022 + i * 0.051, v)
      oval([x, y, z + s * 0.011], [0.004, 0.004, 0.004], steel)
    }
  }
}
