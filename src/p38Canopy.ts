import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canopyFrames } from './canopy'
import type { FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'
import { back, bow, channel, front, hinge, pane, quarterX, screenEdge, windshieldX } from './p38Shape'

// The mirror looks aft through a clear blister moulded into the hatch.
// Raise the glass itself so the reflection and rain follow the fairing.
function hatch(x: number, v: number): P {
  const p = pane(x, v)
  const t = (x - 3.218) / 0.16
  if (t <= 0 || t >= 1) return p
  const h = Math.min(t / 0.84, 1)
  const shape = Math.min(1, (1 - t) / 0.16)
  const width = 0.09 * Math.sqrt(h * (2 - h))
  const across = p[2] / width
  if (Math.abs(across) < 1) p[1] += 0.075 * h * (2 - h) * Math.sqrt(shape * (2 - shape) * (1 - across ** 2))
  return p
}

export function hood(parent: T.Group, kit: FlightKit) {
  const glass = new T.MeshPhysicalMaterial({
    color: '#a7bcc0',
    roughness: 0.065,
    metalness: 0.21,
    transparent: true,
    opacity: 0.178,
    clearcoat: 1,
    depthWrite: false,
  })
  // Separate normals at the edges of the laminated flat, continuous
  // rail-to-rail UVs on the single Perspex mesh used by the optics pass.
  const windshield = (a: number, b: number, n: number) =>
    grid(32, n, (u, t) => {
      const x = windshieldX(u),
        v = a + (b - a) * t
      return [...pane(x, v), (x - front) / (back - front), v]
    })
  const glazing = mergeGeometries([
    windshield(0, screenEdge, 30),
    windshield(screenEdge, 1 - screenEdge, 20),
    windshield(1 - screenEdge, 1, 30),
    grid(56, 80, (u, v) => {
      // Spend the finer longitudinal rows on the mirror recess.
      const x = u <= 0.5 ? bow + 0.38 * u : 3.39 + (hinge - 3.39) * (2 * u - 1)
      return [...hatch(x, v), (x - front) / (back - front), v]
    }),
    grid(32, 80, (u, v) => {
      const x = quarterX(u)
      return [...pane(x, v), (x - front) / (back - front), v]
    }),
  ])
  workshop(parent).mesh(glazing, glass).name = 'Perspex hood'
  canopyFrames(parent, kit, pane, (bar) => {
    // Sweep each return as one piece through the centreline. Sample the
    // normal just inside each tip where the glass still has finite width.
    const edge = (u: number) => (u === 0.5 ? 0.5 : Math.round(u))
    bar((u) => [Math.max(front + 0.00001, windshieldX(Math.abs(2 * u - 1))), edge(u)], 0.015)
    bar((u) => [Math.min(back - 0.00001, quarterX(1 - Math.abs(2 * u - 1))), edge(u)], 0.015)
    // Close the foot of the flat across the curved nose flange.
    const foot = 2.553
    bar((u) => [foot, 0.365 + 0.27 * u], 0.014)
    for (const v of [0, 1]) {
      const inward = v ? -1 : 1
      bar((u) => [bow + (hinge - bow) * u, v], 0.015)
      bar((u) => [foot + 0.006 + (bow - foot - 0.006) * u, v + inward * screenEdge], 0.012)
      bar((u) => [bow + (hinge - bow) * u, v + inward * channel], 0.018)
    }
    bar((u) => [bow, u], 0.023)
    bar((u) => [hinge, u], 0.025)
    bar((u) => [3.555, channel + (1 - 2 * channel) * u], 0.006)
    // The radio enclosure splits along a spine carrying the aerial lead.
    bar((u) => [hinge + (back - hinge - 0.004) * u, 0.5], 0.014)
  })
}

export function hatchHardware(parts: T.Group, frame: T.Material, metal: T.Material, black: T.Material) {
  const { mesh, block, rod, oval } = workshop(parts)
  // The bedding flange bridges the flat lower edge and the rounded lip.
  mesh(
    grid(8, 24, (u, v) => {
      const [x, y, z] = pane(front + 0.023 * u, v)
      return [x, y + 0.003, z, u, v]
    }),
    frame,
  )
  // Thin, bolted olive-drab strips on the outside of each roll-down
  // window. Follow the curved glass without the gasket of a fixed post.
  for (const s of [1, -1]) {
    for (const direction of [1, -1]) {
      const strip = (u: number, offset: number, depth: number): P => {
        const x = bow + 0.024 + (hinge - bow - 0.048) * u
        const q = channel * (0.5 + direction * 0.93 * (u - 0.5) + offset / 0.385)
        const [, y, z] = pane(x, q)
        return [x, y, s * (z + depth)]
      }
      const lift = direction > 0 ? 0.003 : 0.005
      mesh(
        grid(
          24,
          4,
          (u, v) => {
            const angle = 2 * Math.PI * v + Math.PI / 4
            return [...strip(u, 0.009 * Math.cos(angle), lift + 0.0016 * Math.sin(angle)), u, v]
          },
          s > 0,
        ),
        frame,
      )
      for (const u of [0.018, 0.25, 0.5, 0.75, 0.982]) {
        if (u === 0.5 && direction > 0) continue
        rod(strip(u, 0, lift), strip(u, 0, lift + 0.0025), 0.0036, metal, 0.003, 8)
      }
    }
  }

  // Rear hinge knuckles, front latch and silvered mirror face.
  const pivot = pane(hinge, 0.5)[1]
  for (const s of [1, -1]) {
    rod([hinge, pivot + 0.015, s * 0.016], [hinge, pivot + 0.01, s * 0.088], 0.009, frame)
    rod([hinge, pivot + 0.014, s * 0.04], [hinge, pivot + 0.012, s * 0.061], 0.0098, metal)
    block([bow, 0.782, s * 0.056], [0.052, 0.025, 0.018], frame, 0.004)
  }
  rod([bow, 0.772, -0.063], [bow, 0.772, 0.063], 0.007, black)
  const mirror = pane(3.35, 0.5)[1] + 0.031
  for (const s of [1, -1]) {
    block([3.35, mirror - 0.03, s * 0.048], [0.026, 0.024, 0.01], frame, 0.003)
    rod([3.33, mirror - 0.027, s * 0.048], [3.365, mirror - 0.027, s * 0.048], 0.004, metal)
  }
  oval([3.347, mirror, 0], [0.012, 0.034, 0.078], frame)
  oval([3.355, mirror, 0], [0.006, 0.032, 0.074], black)
  oval([3.36, mirror, 0], [0.003, 0.029, 0.071], metal)
}
