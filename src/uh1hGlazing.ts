import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, type FlightKit } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import {
  blend,
  crown,
  doorWidth,
  front,
  header,
  join,
  mix,
  noseStation,
  roofStation,
  sideRail,
  sill,
  wind,
} from './uh1hShape'
import { bowPaint, doorPaint, drab, enamel, lacquer } from './uh1hPaint'

const { sin, PI, abs } = Math
const strip = (path: (t: number) => P, n = 28) => Array.from({ length: n + 1 }, (_, i) => path(i / n))

export function windows(root: T.Group, kit: FlightKit, identified = true) {
  const seal = paint('#201f1b', 0.84, 0.06)
  const frame = paint(drab, 0.69, 0.19)
  const rail = paint('#959485', 0.47, 0.66)
  const parts = new T.Group()
  const { mesh, tube, rod, block, oval } = workshop(parts)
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
    // Continue the narrow strip between the lower glazing and the hinge.
    mesh(
      grid(
        20,
        5,
        (u, v) => {
          const a = front(s, u * 0.48)
          const b: P = [noseStation, mix(sill, 1.06, u), doorWidth(a[1]) * s]
          return [...blend(a, b, v), 0.5 + s * (0.465 + v * 0.035), 1 - 0.48 * u]
        },
        s < 0,
      ),
      nose,
    )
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
    roofPatch(roofStation, 1.536, 0, 1, roof)
    roofPatch(1.536, 2.168, 0, 0.205, roof)
    roofPatch(1.536, 2.168, 0.205, 0.803, green)
    roofPatch(1.536, 2.168, 0.803, 1, roof)
    roofPatch(2.168, join, 0, 1, roof)
    for (const t of [0.205, 0.803])
      tube(
        strip((u) => crown(1.536 + 0.632 * u, s, t)),
        0.019,
        seal,
      )
    for (const x of [1.536, 2.168])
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
    // Front doors retain the triangular vent panes. Outer cargo panels
    // run along the rails aft of the entirely open troop doorway.
    const a = doorPaint(false, s, identified)
    const side = (x: number, y: number, d = 0): P => [x, y, s * (doorWidth(y) + d)]
    const back = 2.132
    function crewDoor(y0: number, y1: number, m: T.Material) {
      mesh(
        grid(
          18,
          16,
          (u, v) => {
            const y = mix(y0, y1, v),
              x = mix(sideRail(y), back, u)
            return [...side(x, y), (x - 0.912) / 1.26, (2.166 - y) / 1.49]
          },
          s < 0,
        ),
        m,
      )
    }
    crewDoor(sill, 1.232, a)
    crewDoor(1.232, 2.014, hood)
    crewDoor(2.014, header, a)
    for (const y of [sill, 1.232, 2.014, header]) {
      rod(side(sideRail(y), y), side(back, y), 0.024, frame)
      if (y !== header) rod(side(sideRail(y), y - 0.017), side(back, y - 0.017), 0.008, seal)
    }
    for (const x of [1.46, 2.031, back]) {
      const y0 = x === back ? sill : 1.232
      rod(side(x, y0), side(x, header), x === back ? 0.044 : 0.022, frame)
      rod(side(x - 0.022, y0), side(x - 0.022, 2.015), 0.009, seal)
    }
    // Trailing post and lower hinge, rather than glass behind the handle.
    mesh(
      grid(
        3,
        14,
        (u, v) => [...side(2.032 + 0.1 * u, 1.223 + 0.82 * v, 0.003), 0.91 + 0.07 * u, 0.65 - 0.55 * v],
        s < 0,
      ),
      a,
    )
    rod(side(noseStation, sill), side(noseStation, 1.244), 0.021, frame)
    for (const h of [0.81, 1.175]) {
      block(side(0.97, h, 0.013), [0.148, 0.044, 0.032], frame, 0.009)
      rod(side(0.957, h - 0.029, 0.034), side(0.957, h + 0.029, 0.034), 0.013, rail)
    }
    for (const [x, y, z] of [
      [1.978, 1.171, 1.11],
      [4.252, 1.19, 1.188],
    ]) {
      rod([x, y, s * (z - 0.03)], [x, y, s * (z + 0.028)], 0.031, frame)
      rod([x - 0.026, y, s * (z + 0.042)], [x + 0.106, y + 0.012, s * (z + 0.042)], 0.014, rail, 0.009)
      rod([x, y, s * z], [x, y, s * (z + 0.049)], 0.014, rail)
    }
    const b = doorPaint(true, s, identified)
    const slider = (u: number, v: number): P => [
      4.126 + 1.99 * u,
      0.705 + 1.422 * v,
      s * (1.17 - 0.066 * v + 0.022 * sin(v * PI) - 0.044 * u ** 3),
    ]
    function panel(x0: number, x1: number, y0: number, y1: number, m: T.Material) {
      mesh(
        grid(
          16,
          14,
          (u, v) => {
            const x = mix(x0, x1, u),
              y = mix(y0, y1, v)
            return [...slider(x, y), x, 1 - y]
          },
          s < 0,
        ),
        m,
      )
    }
    panel(0, 1, 0, 0.39, b)
    panel(0, 1, 0.844, 1, b)
    for (const [a, d] of [
      [0, 0.087],
      [0.467, 0.551],
      [0.913, 1],
    ])
      panel(a, d, 0.39, 0.844, b)
    for (const [a, d] of [
      [0.087, 0.467],
      [0.551, 0.913],
    ]) {
      panel(a, d, 0.39, 0.844, hood)
      const contour = strip((t) => {
        const h = 2 * PI * t,
          q = (v: number) => Math.sign(v) * abs(v) ** 0.185
        return slider(mix(a, d, 0.5 + q(Math.cos(h)) * 0.5), 0.617 + 0.227 * q(sin(h)))
      }, 56)
      tube(contour, 0.026, seal)
      for (const u of [a, d]) for (const v of [0.39, 0.844]) oval(slider(u, v), [0.041, 0.011, 0.036], frame)
    }
    // Inside edge of the sliding shell, bright roller end stops and
    // exposed latch bolts in the strip between the two door windows.
    for (const a of [0.04, 0.151, 0.277, 0.391, 0.59, 0.79, 0.911]) {
      const [x, y, z] = slider(0.509, a)
      rod([x, y, z], [x, y, z + s * 0.007], 0.005, rail, 0.004, 8)
    }
    for (const u of [0, 1])
      tube(
        strip((t) => slider(u, t)),
        0.024,
        frame,
      )
    for (const v of [0, 1])
      tube(
        strip((t) => slider(t, v)),
        0.025,
        frame,
      )
    for (const [y, z] of [
      [0.695, 1.116],
      [2.109, 1.075],
    ]) {
      rod([2.124, y, z * s], [5.886, y, z * s], 0.025, frame)
      rod([2.238, y + 0.016, (z + 0.009) * s], [5.875, y + 0.016, (z + 0.009) * s], 0.01, rail)
      for (const x of [4.21, 5.75]) {
        block([x, y, s * (z - 0.104)], [0.093, 0.053, 0.286], frame)
        rod([x, y, s * (z + 0.012)], [x, y, s * (z + 0.051)], 0.026, seal)
        rod([x, y, s * (z + 0.051)], [x, y, s * (z + 0.061)], 0.013, rail, 0.012, 6)
      }
    }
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
      for (const v of [0, 0.5, 1]) bar((u) => [u, v], v === 0.5 ? 0.036 : 0.046, drab)
    },
  )
  assemble(root, parts, 1)
}
