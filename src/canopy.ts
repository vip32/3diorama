import * as T from 'three'
import { assemble, isJet, type FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'
import { sheet } from './paint'

// Unwrap a metre of painted extrusion. The seams of the two faces meet at
// the edges, where a sliding hood rubs through paint and exposes metal.
function framePaint(colour: string) {
  const p = sheet(1, 0.112, 1536, parseInt(colour.slice(1), 16))
  p.rect(colour, 0, 0, 1, 0.112)
  p.metal.fillStyle = '#82a62b'
  p.metal.fillRect(0, 0, 1, 0.112)
  for (const y of [0, 0.056, 0.112]) {
    p.line('#120f0c77', 0, y, 1, y, 0.008)
    for (const sign of [-1, 1]) {
      const t = y + sign * 0.005
      p.line('#dcdcc240', 0, t, 1, t, 0.0015)
      for (let i = 0; i < 38; i++)
        p.wear(p.random(), t + (p.random() - 0.5) * 0.008, 0.35 + p.random() * 0.61)
    }
  }
  for (let i = 0; i < 165; i++) {
    const x = p.random(),
      y = p.random() * 0.112
    p.stain(
      x,
      y,
      0.008 + p.random() ** 2 * 0.095,
      0.002 + p.random() * 0.025,
      i % 3 ? '#110e0d39' : '#e0d4bc30',
    )
    if (i % 4 === 0) p.wear(x, y, 0.45)
  }
  const m = p.finish()
  m.name = 'Worn canopy enamel'
  m.bumpScale = 0.06
  return m
}

function fastener() {
  const p = sheet(1, 1, 80)
  p.rect('#262622', 0, 0, 1, 1)
  p.disk('#67665c', 0.5, 0.5, 0.443)
  p.disk('#a6a698', 0.5, 0.5, 0.389)
  p.line('#dadacf', 0.14, 0.55, 0.86, 0.55, 0.05)
  p.line('#21211d', 0.13, 0.495, 0.87, 0.495, 0.092)
  p.metal.fillStyle = '#8857bd'
  p.metal.fillRect(0, 0, 1, 1)
  p.metal.fillStyle = '#31bc39'
  p.metal.fillRect(0.13, 0.43, 0.74, 0.12)
  const m = p.finish()
  m.name = 'Slotted canopy fasteners'
  return m
}

type Pane = (x: number, v: number) => P
type Bar = (path: (u: number) => [number, number], radius: number, colour?: string) => void

// Follow the local surface normal, including the swept Phantom windscreen.
// Assemble all the separate bars and fasteners in a handful of draw calls.
export function canopyFrames(parent: T.Group, kit: FlightKit, pane: Pane, layout: (bar: Bar) => void) {
  const parts = new T.Group()
  const { mesh } = workshop(parts)
  const colours = new Map<string, T.Material>()
  const screw = fastener()
  const base = {
    raf: '#4c5541',
    luftwaffe: '#444e44',
    vvs: '#60653f',
    usaf: '#53583d',
    vpaf: '#8f938f',
    bf109: '#3d483b',
    bf110: '#38402f',
    fw190: '#545c59',
    p51: '#4c5546',
    p38: '#59583b',
  }[kit.cockpit]
  const at = (x: number, v: number) => new T.Vector3(...pane(x, T.MathUtils.clamp(v, 0, 1)))
  const tau = Math.PI * 2
  const flatten = (q: number) => Math.sign(q) * Math.abs(q) ** 0.38
  let phase = 0
  layout((path, r, colour = base) => {
    if (!colours.has(colour)) colours.set(colour, framePaint(colour))
    const [start, a] = path(0),
      [end, b] = path(1)
    const n = Math.max(12, Math.ceil(Math.abs(end - start) * 17 + Math.abs(a - b) * 54))
    const points = Array.from({ length: n + 1 }, (_, i) => at(...path(i / n)))
    let distance = 0
    const frames = points.map((point, i) => {
      const [x, t] = path(i / n)
      const dx = at(x + 0.002, t).sub(at(x - 0.002, t))
      const dv = at(x, t + 0.002).sub(at(x, t - 0.002))
      const out = dx.cross(dv)
      // Jet glazing runs from starboard to port around the hood.
      if (isJet(kit.cockpit)) out.negate()
      const tangent = points[Math.min(n, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize()
      const side = new T.Vector3().crossVectors(tangent, out).normalize()
      const normal = new T.Vector3().crossVectors(side, tangent)
      if (i) distance += point.distanceTo(points[i - 1])
      return { point, side, normal, distance }
    })
    phase = (phase + 0.382) % 1
    function rail(width: number, height: number, depth: number, material: T.Material) {
      mesh(
        grid(n, 16, (u, v) => {
          const { point, side, normal, distance: d } = frames[Math.round(u * n)]
          const q = point
            .clone()
            .addScaledVector(side, width * flatten(Math.cos(tau * v)))
            .addScaledVector(normal, depth + height * flatten(Math.sin(tau * v)))
          return [q.x, q.y, q.z, (phase + d) / (1 + distance), v]
        }),
        material,
      )
    }
    const thick = Math.min(0.012, 0.003 + r * 0.2)
    rail(r + 0.0035, thick + 0.001, 0, kit.rubber)
    rail(r, thick * 0.72, thick * 1.38, colours.get(colour)!)
    let next = 0.052
    for (const { point, normal, side, distance: d } of frames) {
      if (d < next || distance - d < 0.028) continue
      next = d + (r > 0.02 ? 0.099 : 0.131)
      const radius = Math.min(0.006, r * 0.32)
      const axis = side.clone().applyAxisAngle(normal, d * 51 + phase * tau)
      const across = new T.Vector3().crossVectors(normal, axis)
      mesh(
        grid(
          10,
          2,
          (u, v) => {
            const s = Math.max(0.001, v)
            const x = s * Math.cos(u * tau),
              y = s * Math.sin(u * tau)
            const q = point
              .clone()
              .addScaledVector(normal, thick * 2.1 + radius * (0.37 - 0.4 * s * s))
              .addScaledVector(axis, x * radius)
              .addScaledVector(across, y * radius)
            return [q.x, q.y, q.z, 0.5 + 0.5 * x, 0.5 + 0.5 * y]
          },
          true,
        ),
        screw,
      )
    }
  })
  assemble(parent, parts, 1)
}
