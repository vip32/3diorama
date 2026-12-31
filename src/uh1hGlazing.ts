import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, type FlightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { blend, crown, crewBack, front, join, mix, roofStation, wind } from './uh1hShape'
import { bowPaint, drab, enamel, lacquer } from './uh1hPaint'

import { crewDoor } from './uh1hCrewDoors'
import { cabinFrame, openSliders } from './uh1hCargoDoors'
const strip = (path: (t: number) => P, n = 28) => Array.from({ length: n + 1 }, (_, i) => path(i / n))

export function windows(root: T.Group, kit: FlightKit, identified = true) {
  const seal = paint('#201f1b', 0.84, 0.06)
  const frame = paint(drab, 0.69, 0.19)
  const rail = paint('#959485', 0.47, 0.66)
  const parts = new T.Group()
  const { mesh, tube, rod, block } = workshop(parts)
  const hood = new T.MeshPhysicalMaterial({
    color: '#acc3c5',
    roughness: 0.083,
    metalness: 0.065,
    clearcoat: 1,
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
    side: T.DoubleSide,
  })
  hood.name = identified ? 'Perspex hood' : 'Recovery airframe glazing'
  const green = new T.MeshPhysicalMaterial({
    color: '#0d604d',
    roughness: 0.14,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
    depthWrite: false,
    clearcoat: 0.77,
  })
  green.name = 'Green overhead sun panels'
  const nose = bowPaint(identified)
  const top = lacquer(3.12, 2.4, 524, 4823)
  for (const x of [0.21, 0.946, 1.52, 2.14, 2.74]) top.joint(x, 0, x, 2.4)
  for (const y of [0.22, 0.794, 1.2, 1.606, 2.18]) top.joint(0.15, y, 3.11, y)
  const roof = enamel(top, 'Roof panel and eyebrow surrounds')
  // Transparent areas are cut out of the metal skins. All clear panes
  // share one indexed reflection mesh, including the two lower bubbles.
  for (const s of [-1, 1]) {
    const bowPatch = (a: number, b: number, c: number, d: number, glazed = false) => {
      mesh(
        grid(
          Math.ceil((b - a) * 60),
          Math.ceil((d - c) * 58),
          (u, v) => {
            const t = mix(c, d, v),
              k = s * mix(a, b, u)
            return [...front(k, t), 0.5 + 0.5 * k, 1 - t]
          },
          s < 0,
        ),
        glazed ? hood : nose,
      )
    }
    bowPatch(0, 1, 0, 0.165)
    bowPatch(0, 0.222, 0.165, 0.49)
    bowPatch(0.222, 0.962, 0.165, 0.49, true)
    bowPatch(0.962, 1, 0.165, 0.49)
    bowPatch(0, 1, 0.49, 1)
    const rim = (f: (t: number) => P, r = 0.022) => {
      tube(strip(f), r, seal)
      tube(
        strip((t) => {
          const [x, y, z] = f(t)
          return [x - 0.008, y, z + s * 0.007]
        }),
        r * 0.68,
        frame,
      )
    }
    for (const a of [0.222, 0.962]) rim((t) => front(a * s, 0.165 + t * 0.325))
    for (const h of [0.165, 0.49]) rim((t) => front((0.222 + t * 0.74) * s, h))
    mesh(
      grid(
        38,
        13,
        (u, v) => [
          ...blend(wind(1, s * u), crown(roofStation, s, u), v),
          0.03 + 0.048 * v,
          0.5 + 0.48 * s * u,
        ],
        s > 0,
      ),
      roof,
    )
    function roofPatch(a: number, b: number, c: number, d: number, m: T.Material) {
      mesh(
        grid(
          14,
          22,
          (u, v) => {
            const x = mix(a, b, u),
              t = mix(c, d, v)
            return [...crown(x, s, t), (x - 1.22) / 3.12, 0.5 + 0.5 * s * t]
          },
          s > 0,
        ),
        m,
      )
    }
    roofPatch(roofStation, 1.41, 0, 1, roof)
    roofPatch(1.41, crewBack, 0, 0.205, roof)
    roofPatch(1.41, crewBack, 0.205, 0.803, green)
    roofPatch(1.41, crewBack, 0.803, 1, roof)
    roofPatch(crewBack, join, 0, 1, roof)
    for (const t of [0.205, 0.803])
      tube(
        strip((u) => crown(1.41 + (crewBack - 1.41) * u, s, t)),
        0.019,
        seal,
      )
    for (const x of [1.41, crewBack])
      tube(
        strip((u) => crown(x, s, 0.205 + 0.598 * u)),
        0.019,
        seal,
      )
    mesh(
      grid(48, 24, (u, v) => [...wind(v, s * u), 0.5 + s * u * 0.5, v], s < 0),
      hood,
    )
    // The D Troop photos show the paired arms reaching in from the
    // outer roof corners. Park the blades across the top of each pane.
    function wiper(t: number, a: number, d = 0.025): P {
      const [x, y, z] = wind(t, s * a)
      return [x - d, y + d * 0.55, z + d * s * a * 0.78]
    }
    block(wiper(0.982, 0.624, -0.074), [0.113, 0.089, 0.147], seal, 0.022)
    rod(wiper(0.98, 0.624, -0.058), wiper(0.98, 0.624, 0.059), 0.021, seal)
    const blade = (t: number, d: number) => wiper(0.851 + 0.035 * t, 0.048 + 0.368 * t, d)
    for (const off of [-0.009, 0.009])
      rod(wiper(0.98 + off, 0.624, 0.054), wiper(0.868 + off, 0.232, 0.058), 0.006, seal)
    tube(
      strip((u) => blade(u, 0.009), 16),
      0.01,
      seal,
    )
    for (const end of [0.102, 0.898]) rod(blade(end, 0.014), blade(0.5, 0.036), 0.007, seal)
    rod(blade(0.5, 0.025), blade(0.5, 0.068), 0.014, seal)
    rod(blade(0.5, 0.068), blade(0.5, 0.072), 0.008, rail, 0.008, 6)
    crewDoor(parts, hood, s, identified)
    cabinFrame(parts, s)
  }
  // Top-centre free-air temperature probe, TM 55-1520-210-10, 2-81.
  const [x, y] = wind(0.949, 0)
  rod([x + 0.057, y - 0.034, 0], [x - 0.039, y + 0.025, 0], 0.035, frame, 0.024)
  rod([x - 0.036, y + 0.023, 0], [x - 0.113, y + 0.071, 0], 0.012, rail, 0.01)
  rod([x - 0.109, y + 0.069, 0], [x - 0.119, y + 0.075, 0], 0.011, seal)
  canopyFrames(
    root,
    kit,
    (t, v) => wind(t, 2 * v - 1),
    (bar) => {
      for (const t of [0, 1]) bar((u) => [t, u], 0.036, drab)
      for (const v of [0, 0.5, 1]) bar((u) => [u, v], v === 0.5 ? 0.036 : 0.031, drab)
    },
  )
  assemble(root, parts, 1)
  openSliders(root, hood, identified)
}
