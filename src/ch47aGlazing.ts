import * as T from 'three'
import { canopyFrames } from './canopy'
import { assemble, type FlightKit } from './flightKit'
import { grid, section, workshop, type P } from './geometry'
import { enamel, lacquer } from './uh1hPaint'
import { chine, kit, lerp, line, mix, olive, rail, roof, seam, wall, type Finish } from './ch47aShape'

// Front view in fig 2-2. The nose projects forward of the lower edge
// of the three windscreens. The two chin lights sweep under the cheeks,
// well below the flight deck. Stations give centre and outboard edges,
// half-width and a shape exponent for the nearly flat upper panes.
const bow = [
  [0, 1.66, chine, 1.66, 0.68, 1.103, 0.73],
  [0.1, 0.716, 0.776, 0.807, 0.89, 1.061, 0.61],
  [0.17, 0.375, 0.891, 0.666, 1.012, 1.031, 0.54],
  [0.235, 0.197, 1.035, 0.614, 1.103, 1.006, 0.49],
  [0.39, 0.0, 1.412, 0.749, 1.45, 1.001, 0.41],
  [0.49, 0.068, 1.64, 0.833, 1.667, 1.013, 0.42],
  [0.57, 0.252, 1.828, 0.91, 1.856, 1.02, 0.47],
  [0.635, 0.567, 1.998, 0.963, 2.005, 1.025, 0.65],
  [0.9, 1.046, 2.726, 1.273, 2.721, 1.015, 0.72],
  [1, 1.216, 2.965, 1.377, 2.843, 0.983, 0.85],
]
// The near vertical inner posts frame a narrow centre windscreen.
// Outboard panes fold back at the corner to meet the two escape hatches.
function front(t: number, a: number, s: number): P {
  const [x, y, edge, h, w, k] = section(bow, t)
  const u = T.MathUtils.smoothstep(t, 0.49, 0.635)
  const curve = 1 - Math.max(0, Math.cos((a * Math.PI) / 2)) ** k
  const slope = Math.max(0, (a - 0.265) / 0.735)
  const z = lerp(Math.sin((a * Math.PI) / 2), a, u)
  return [lerp(x, edge, lerp(curve, slope, u)), lerp(y, h, curve), s * w * z]
}
function side(t: number, b: number, s: number): P {
  const a = front(t, 1, s)
  const [, y, z] = a
  const p = wall(seam, Math.min(y, rail), s)
  if (y > rail) {
    p[1] = y
    p[2] -= s * 0.454 * (1 - Math.sqrt(1 - ((y - rail) / 0.497) ** 2))
  }
  const result = mix(a, p, b)
  result[2] = lerp(z, p[2], b) + s * 0.041 * Math.sin(Math.PI * b)
  return result
}
function paintBow() {
  const p = lacquer(4.75, 2.98, 460, 4701, olive)
  for (const x of [0.61, 1.18, 1.426, 2.282, 2.468, 3.324, 3.57, 4.14]) p.joint(x, 0.045, x, 2.98)
  for (const y of [0.64, 1.03, 1.875, 2.362, 2.734]) p.joint(0, y, 4.75, y)
  p.panel(1.988, 1.19, 0.774, 0.76, 0.176)
  p.panel(2.121, 2.088, 0.508, 0.272, 0.05)
  for (const s of [-1, 1]) {
    const x = 2.375 + 1.81 * s
    p.panel(x - 0.279, 2.499, 0.558, 0.2)
    p.text('U.S. ARMY', x, 2.554, 0.027)
    p.text('CH-47A', x, 2.61, 0.024)
    p.rivets(x - 0.332, 1.073, x - 0.332, 2.497, 0.033)
    p.rect('#ba9235', x - 0.089, 1.318, 0.177, 0.045)
    p.text('RESCUE', x, 1.35, 0.023)
    for (let i = 0; i < 53; i++) p.wear(x - 0.324 + p.random() * 0.65, 2.7 + p.random() * 0.075, 0.62)
  }
  return enamel(p, 'Cockpit access panels and cheek glazing surrounds')
}
export function chinookGlazing(root: T.Group, k: Finish, crew: FlightKit) {
  const { drab, seal, glass, dark, silver, cabin, steel } = k
  const { mesh, tube, rod, box, block, finish } = kit(
    root,
    'Flight deck frames, escape panels and nose fittings',
  )
  const panes = new T.Group()
  const clear = workshop(panes)
  const enamelBow = paintBow()
  const tint = glass.clone()
  tint.name = 'Overhead tinted panels'
  tint.color.set('#24473a')
  tint.opacity = 0.66
  // All adjacent panels use exactly the same boundaries. No opaque
  // underlay behind the knee windows or the upper emergency exits.
  const band = (
    at: (u: number, v: number) => P,
    s: number,
    mat: T.Material,
    reverse: boolean,
    n = 15,
    m = 11,
  ) => {
    const geo = grid(
      n,
      m,
      (u, v) => {
        const p = at(u, v)
        const [x, y, z] = p
        const w = T.MathUtils.smoothstep(Math.abs(z), 0, 1.052)
        const b = (0.63 * Math.abs(z) + x * w * 0.656) / 2.375
        return [...p, 0.5 + s * 0.5 * b, (3.39 - y) / 2.98]
      },
      reverse,
    )
    if (mat === glass) clear.mesh(geo, mat)
    else mesh(geo, mat)
  }
  for (const s of [-1, 1]) {
    const border = (at: (u: number) => P, r = 0.021, fore = false) => {
      const curve = line(12, at)
      tube(curve, r, seal)
      tube(
        curve.map(([x, y, z]) => [x - (fore ? 0.011 : 0.003), y + 0.002, z + s * (fore ? 0.005 : 0.012)]),
        r * 0.69,
        drab,
      )
    }
    const patch = (start: number, end: number, left: number, right: number, mat: T.Material, at = front) => {
      band((u, v) => at(lerp(start, end, v), lerp(left, right, u), s), s, mat, s < 0)
    }
    patch(0, 0.17, 0, 1, enamelBow)
    patch(0.17, 0.635, 0, 0.162, enamelBow)
    // Triangular, curved chin window wrapping around the avionics lid.
    const inside = (t: number) => {
      // The inner border sweeps diagonally outboard past the pilots'
      // toes, then turns up to meet the windshield close to the post.
      const z = section(
        [
          [0.17, 0.302],
          [0.237, 0.332],
          [0.38, 0.592],
          [0.506, 0.812],
          [0.578, 0.854],
          [0.635, 0.854],
        ],
        t,
      )[0]
      const q = T.MathUtils.smoothstep(t, 0.49, 0.635)
      return lerp((2 * Math.asin(z)) / Math.PI, z, q)
    }
    const chin = (u: number, v: number) => {
      const t = lerp(0.17, 0.635, v)
      return front(t, lerp(inside(t), 0.978, u), s)
    }
    band(
      (u, v) => {
        const t = lerp(0.17, 0.635, v)
        return front(t, lerp(0.162, inside(t), u), s)
      },
      s,
      enamelBow,
      s < 0,
    )
    band(chin, s, glass, s < 0, 21, 24)
    patch(0.17, 0.635, 0.978, 1, enamelBow)
    for (const edge of [0, 1]) {
      border((t) => chin(t, edge), 0.024, true)
      border((t) => chin(edge, t), 0.024, true)
    }
    for (const [a, b] of [
      [0, 0.265],
      [0.265, 1],
    ])
      patch(0.635, 0.9, a, b, glass)
    patch(0.9, 1, 0, 1, enamelBow)
    border((u) => front(0.635 + 0.265 * u, 1, s), 0.027, true)

    // Slanted forward and aft edges of the two-piece pilot escape door.
    const right = (t: number) =>
      section(
        [
          [0.235, 0.604],
          [0.635, 0.839],
          [0.789, 0.953],
          [0.9, 0.754],
        ],
        t,
      )[0]
    const panel = (
      a: number,
      b: number,
      left: (t: number) => number,
      right: (t: number) => number,
      mat: T.Material,
    ) => {
      band(
        (u, v) => {
          const t = lerp(a, b, v)
          return side(t, lerp(left(t), right(t), u), s)
        },
        s,
        mat,
        s < 0,
      )
    }
    patch(0, 0.235, 0, 1, enamelBow, side)
    const start = () => 0.045
    panel(0.235, 0.9, () => 0, start, enamelBow)
    panel(0.235, 0.635, start, right, glass)
    panel(0.635, 0.9, start, right, glass)
    panel(0.235, 0.9, right, () => 1, enamelBow)
    patch(0.9, 1, 0, 1, enamelBow, side)
    for (const t of [0.235, 0.635, 0.9]) border((u) => side(t, lerp(0.045, right(t), u), s), 0.028)
    for (const f of [start, right])
      border((u) => {
        const t = lerp(0.235, 0.9, u)
        return side(t, f(t), s)
      }, 0.03)
    border((u) => side(0.635 + 0.265 * u, 0.659, s), 0.012)
    const [x, y, z] = side(0.621, 0.891, s)
    rod([x, y, 0.96 * z], [x, y, z + 0.031 * s], 0.041, dark, 0.034)
    box([x - 0.056, y, z + 0.035 * s], [0.141, 0.028, 0.027], silver).rotation.z = 0.15
    const bandY = front(1, 1, s)[1]
    const t0 = Math.asin((bandY - rail) / 0.497) / ((1.72 * Math.PI) / 2)
    const roofLine = (t: number) => roof(seam, lerp(1, t0, t), s)
    // Roof skin bridges the sloping brow to the rectangular cabin. A
    // central opaque spine continues aft into the transmission housing.
    const visor = (u: number, v: number): P => {
      const p = mix(front(1, u, s), roofLine(u), v)
      const r = side(1, v, s)
      p[1] += 0.083 * Math.sin(v * Math.PI) * (1 - u)
      p[2] += u * s * 0.041 * Math.sin(v * Math.PI)
      if (u === 1) return r
      return p
    }
    // Hang the electrical box from the opaque centre spine, following
    // the changing roof height. The feet overlap the top of the case.
    for (const v of [0.32, 0.71]) {
      const [x, y, z] = visor(0.116, v)
      const base = 3.015
      box([x, (base + y) / 2, z], [0.048, y - base, 0.027], dark)
      box([x, base + 0.009, z], [0.091, 0.014, 0.047], steel)
      for (const dx of [-0.034, 0.034])
        rod([x + dx, base + 0.013, z], [x + dx, base + 0.021, z], 0.006, dark, 0.006, 6)
    }
    for (const [a, b, mat] of [
      [0, 0.47, enamelBow],
      [0.47, 0.94, tint],
      [0.94, 1, enamelBow],
    ] as const)
      band((u, v) => visor(lerp(a, b, u), v), s, mat, s < 0)
    for (const a of [0.47, 0.94]) border((t) => visor(a, t), 0.019)
    for (const a of [0, 1]) border((t) => visor(lerp(0.47, 0.94, t), a), 0.017)
    // Exposed access bolts along the upper and lower cockpit doorway.
    for (const t of [0.217, 0.934]) {
      for (let i = 0; i < 9; i++) {
        const [x, y, z] = side(t, 0.099 + i * 0.087, s)
        rod([x, y, s * Math.abs(z) - 0.006 * s], [x, y, z + 0.007 * s], 0.008, steel, 0.007, 6)
      }
    }
    // Belly cap and the small triangular fillet into the cabin chine.
    band(
      (u, v) => [lerp(1.66, seam, v), chine, s * u * lerp(1.103, wall(seam, chine, 1)[2], v)],
      s,
      enamelBow,
      s > 0,
      9,
      3,
    )
    // Paired AN/ARC homing aerials high on the bulbous avionics nose.
    const base = front(0.49, 0.224, s)
    const tip: P = [-0.373, 1.707, 0.461 * s]
    rod(base, tip, 0.017, steel, 0.011)
    rod(base, mix(base, tip, 0.19), 0.056, dark, 0.041)
    rod(mix(base, tip, 0.19), mix(base, tip, 0.42), 0.023, silver, 0.017)
    rod(mix(base, tip, 0.93), tip, 0.014, seal, 0.017)
    // Wiper pivots, parallel arms and rubber blade with short carrier.
    const wind = (t: number, a: number, d = 0.034): P => {
      const [x, y, z] = front(t, a, s)
      return [x - d, y + 0.006, z + d * s * 0.35]
    }
    const pivot = wind(0.895, 0.624)
    rod(wind(0.895, 0.624, -0.012), pivot, 0.03, dark)
    rod(pivot, wind(0.763, 0.485), 0.01, dark, 0.009, 8)
    rod(wind(0.89, 0.65), wind(0.763, 0.51), 0.007, silver, 0.006, 8)
    rod(wind(0.677, 0.437, 0.018), wind(0.846, 0.558, 0.018), 0.012, seal, 0.012, 8)
    rod(wind(0.726, 0.475), wind(0.811, 0.528), 0.009, dark, 0.009, 8)
    for (const t of [0.712, 0.791]) {
      rod(wind(t, t - 0.25, 0.031), wind(t, t - 0.25, 0.018), 0.01, steel)
    }
    // Step down into the cargo bay and the clipped flight deck bulkhead.
    block([2.179, 2.306, s * 0.741], [0.097, 1.55, 0.878], cabin, 0.032)
    box([2.23, 1.279, s * 0.582], [0.054, 0.459, 1.17], dark)
    box([2.174, 3.001, s * 0.163], [0.103, 0.126, 0.31], cabin)
    box([1.422, 1.532, s * 0.475], [1.588, 0.046, 0.95], dark)
    box([1.54, 1.494, s * 0.95], [1.348, 0.042, 0.148], cabin)
    block([0.563, 1.509, s * 0.434], [0.191, 0.079, 0.692], dark, 0.027)
    // Keep the sloping footwell, deck beams and wiring visible through
    // the chin windows. Close the centre keel between the two wells.
    box([1.414, 1.222, 0.086 * s], [1.592, 0.579, 0.172], cabin)
    box([1.809, 1.153, 0.516 * s], [0.708, 0.692, 0.876], dark)
    box([1.563, 1.431, 0.927 * s], [1.156, 0.116, 0.067], cabin)
    for (const a of [0.338, 0.771]) {
      const z = a * s
      rod([0.548, 1.485, z], [0.861, 1.041, z], 0.024, dark, 0.024, 9)
      rod([0.857, 1.047, z], [1.646, 0.916, z], 0.025, dark, 0.025, 9)
      rod([0.839, 1.078, z], [1.129, 1.524, z], 0.018, steel, 0.021, 8)
      for (const x of [0.882, 1.112, 1.339]) {
        box([x, 1.473, z], [0.065, 0.077, 0.102], dark)
        rod([x, 1.471, z - 0.056], [x, 1.471, z + 0.056], 0.015, steel, 0.015, 7)
      }
    }
    for (const a of [0.492, 0.537, 0.581]) {
      tube(
        [
          [0.471, 1.596, s * a],
          [0.477, 1.449, s * a],
          [0.581, 1.311, s * a],
          [0.861, 1.151, s * a],
          [1.489, 1.103, s * a],
        ],
        0.012,
        seal,
      )
    }
    box([1.355, 1.332, s * 0.546], [0.217, 0.311, 0.591], cabin)
    for (let i = 0; i < 8; i++) {
      box([1.311, 1.229 + 0.031 * i, s * 0.848], [0.081, 0.013, 0.012], seal)
    }
    // Armoured side panels inboard of the hatch hinges, with captive
    // screws on the removable cover and an intercom loom up the jamb.
    box([1.779, 1.152, s * 0.959], [0.593, 0.556, 0.037], cabin)
    box([1.769, 1.162, s * 0.981], [0.508, 0.437, 0.012], dark)
    for (const x of [1.546, 1.744, 1.986])
      for (const y of [0.976, 1.342]) {
        rod([x, y, s * 0.984], [x, y, s * 0.995], 0.012, steel, 0.011, 7)
      }
    tube(
      [
        [1.288, 1.417, s * 0.949],
        [1.558, 1.398, s * 0.996],
        [1.957, 1.399, s * 0.987],
        [2.075, 1.559, s * 1.061],
        [2.139, 2.033, s * 1.132],
      ],
      0.012,
      seal,
    )
    box([2.101, 1.295, s * 0.547], [0.043, 0.602, 1.044], dark)
    for (const t of [0.411, 0.721]) {
      const [x, y, z] = side(t, right(t), s)
      box([x - 0.009, y, z + s * 0.034], [0.053, 0.091, 0.022], dark).rotation.z = -0.307
      rod(
        [x - 0.019, y - 0.045, z + 0.046 * s],
        [x + 0.014, y + 0.048, z + 0.046 * s],
        0.013,
        steel,
        0.013,
        8,
      )
    }
  }
  box([2.299, 1.304, 0], [0.202, 0.042, 0.53], dark)
  box([2.376, 1.309, 0], [0.043, 0.05, 0.535], steel)
  finish()
  // One reflection mesh for all curved panes, matching the pilot and
  // instrument camera contract used by the UH-1H.
  assemble(root, panes, 1)
  canopyFrames(
    root,
    crew,
    (t, v) => front(0.635 + 0.265 * t, Math.abs(2 * v - 1), v < 0.5 ? -1 : 1),
    (bar) => {
      for (const t of [0, 1]) bar((u) => [t, u], 0.028, olive)
      for (const v of [0.3675, 0.6325]) bar((t) => [t, v], 0.024, olive)
    },
  )
}
