import { flightKit } from './flightKit'
import * as T from 'three'
import { canopyFrames } from './canopy'
import { crewStation, instruments } from './instruments'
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
  const brass = paint('#96703d', 0.5, 0.55)
  block([4.34, 0.113, 0], [1.14, 0.11, 0.524], black)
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
  const kit = flightKit('raf')
  instruments(model, kit, [3.962, 0.297, 0])
  spitfireControls(model)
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
  crewStation(model, kit).position.x = 4.265
  // Parametrisation winds outward. Render only the first interface for clear views inside.
  mesh(
    grid(92, 64, (u, v) => [...pane(3.483 + 1.509 * u, v), u, v], false),
    glass,
  ).name = 'Perspex hood'
  canopyFrames(model, kit, pane, (bar) => {
    for (const [x, width] of [
      [3.516, 0.02],
      [3.974, 0.018],
      [4.012, 0.007],
      [4.603, 0.014],
      [4.645, 0.012],
      [4.977, 0.022],
    ]) {
      bar((u) => [x, u], width)
    }
    for (const v of [0, 0.333, 0.667, 1]) {
      const end = v === 0 || v === 1 ? 4.99 : 3.98
      bar((u) => [3.49 + (end - 3.49) * u, v], 0.0105)
    }
  })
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
}

function spitfireControls(model: T.Group) {
  const { mesh, tube, rod, block } = workshop(model)
  const black = paint('#151718', 0.52, 0.23),
    steel = paint('#91938c', 0.4, 0.74),
    liner = paint('#454b39', 0.53, 0.1)
  for (const s of [-1, 1]) {
    rod([4.055, 0.277, 0.268 * s], [4.418, 0.277, 0.27 * s], 0.006, black)
    tube(
      [
        [3.934, 0.288, 0.245 * s],
        [4.095, 0.272, 0.252 * s],
        [4.336, 0.24, 0.247 * s],
      ],
      0.0054,
      steel,
    )
  }
  // Spade grip and port throttle quadrant.
  rod([4.031, 0.126, 0], [4.061, 0.196, 0], 0.014, liner)
  mesh(new T.TorusGeometry(0.051, 0.008, 8, 36), black, [4.061, 0.229, 0]).rotation.y = Math.PI / 2
  block([4.063, 0.279, 0], [0.026, 0.018, 0.036], black)
  rod([4.074, 0.28, 0], [4.081, 0.28, 0], 0.007, paint('#a43216'))
  block([4.117, 0.181, 0.224], [0.15, 0.049, 0.043], black)
  rod([4.137, 0.167, 0.223], [4.087, 0.232, 0.221], 0.0055, steel)
  rod([4.087, 0.232, 0.22], [4.087, 0.232, 0.183], 0.011, black)
}
