import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'

const tau = Math.PI * 2
const signed = (x: number, p: number) => Math.sign(x) * Math.abs(x) ** p

// Stations describe height, the fore and aft silhouettes and the half breadth.
// Coordinates are relative to the centreline of the seat.
export function aviator(parent: T.Group, winter = false) {
  const pilot = new T.Group()
  pilot.name = 'Pilot'
  pilot.position.x = 4.265
  parent.add(pilot)
  const { mesh, tube, rod, block, oval } = workshop(pilot)
  const leather = paint('#472d21', 0.44, 0.05),
    piping = paint('#8a6441', 0.63, 0.02)
  const leatherEdge = paint('#271914', 0.45, 0.09)
  const cloth = paint(winter ? '#574e41' : '#27374d', 0.87, 0.01),
    canvas = paint('#9f8b65', 0.86, 0.015),
    vest = paint(winter ? '#7d7155' : '#b88a31', 0.81, 0.03)
  const rubber = paint('#242723', 0.76, 0.04),
    dark = paint('#161717', 0.45, 0.15),
    steel = paint('#a8a492', 0.32, 0.78)
  const mask = paint('#393c30', 0.65, 0.03),
    goggle = paint('#202835', 0.115, 0.75),
    glove = paint('#b19a78', 0.72, 0.02)
  const flesh = paint('#a1674b', 0.72, 0.02)
  const head = new T.Group()
  head.name = 'Flying helmet and oxygen mask'
  head.position.y = 0.478
  head.rotation.y = 0.175
  head.rotation.z = 0.049
  pilot.add(head)
  const h = workshop(head)

  function shell(rows: number[][], m: T.Material, p = 0.96) {
    const first = rows[0][0],
      last = rows[rows.length - 1][0]
    return h.mesh(
      grid(34, 48, (u, v) => {
        const y = first + u * (last - first)
        const [a, b, r] = section(rows, y)
        return [
          (a + b) * 0.5 + (b - a) * 0.5 * signed(Math.cos(tau * v), p),
          y,
          r * signed(Math.sin(tau * v), p),
          u,
          v,
        ]
      }),
      m,
    )
  }
  shell(
    [
      [-0.112, -0.083, 0.022, 0.028],
      [-0.086, -0.113, 0.065, 0.067],
      [-0.03, -0.125, 0.077, 0.087],
      [0.017, -0.119, 0.061, 0.084],
      [0.072, -0.106, 0.037, 0.071],
      [0.101, -0.053, 0.009, 0.025],
    ],
    flesh,
  )
  // Four-panel leather cap with a dropped nape and two rolled crown seams.
  const cap = [
    [-0.115, 0.028, 0.084, 0.035],
    [-0.072, -0.018, 0.116, 0.084],
    [-0.026, -0.058, 0.132, 0.099],
    [0.023, -0.082, 0.131, 0.104],
    [0.063, -0.118, 0.119, 0.099],
    [0.093, -0.104, 0.097, 0.083],
    [0.129, -0.056, 0.058, 0.048],
    [0.139, 0, 0.002, 0.001],
  ]
  shell(cap, leather).name = 'Type C flying helmet'
  h.tube(
    [
      [-0.114, 0.061, -0.026],
      [-0.112, 0.059, 0],
      [-0.114, 0.061, 0.026],
    ],
    0.0033,
    leatherEdge,
  )
  for (const s of [-1, 1]) {
    const crown: P[] = []
    for (let i = 0; i < 36; i++) {
      const y = 0.063 + (i / 35) * 0.069
      const [a, b, r] = section(cap, y)
      const x = (a + b) * 0.5,
        delta = (b - a) * 0.5 * Math.sqrt(Math.max(0, 1 - (0.034 / r) ** 2))
      crown.push([x - delta, y, s * 0.034])
    }
    const crest = crown.at(-1)!
    crown.push(
      [0, crest[1] + 0.001, 0.034 * s],
      [0.049, 0.126, 0.034 * s],
      [0.099, 0.089, 0.034 * s],
      [0.123, 0.023, 0.034 * s],
      [0.116, -0.037, 0.034 * s],
    )
    h.tube(crown, 0.0022, leatherEdge)
    h.tube(
      crown.map(([x, y, z]) => [x, y + 0.0005, z + 0.002 * s]),
      0.00123,
      piping,
    )
    // Earphone recess, retaining ring, dust cover, cable and press studs.
    h.oval([0.002, -0.031, s * 0.086], [0.057, 0.07, 0.027], leather)
    h.rod([0.002, -0.026, s * 0.093], [0.002, -0.026, s * 0.116], 0.049, dark, 0.045, 36)
    h.oval([0.002, -0.026, s * 0.113], [0.042, 0.044, 0.014], rubber)
    h.mesh(new T.TorusGeometry(0.041, 0.0032, 8, 36), dark, [0.002, -0.026, s * 0.118])
    h.oval([0.003, -0.03, s * 0.126], [0.019, 0.021, 0.003], leatherEdge)
    for (const a of [-1, 0, 1])
      h.rod(
        [-0.048, -0.038 + a * 0.015, s * 0.092],
        [-0.048, -0.038 + a * 0.015, s * 0.101],
        0.0042,
        steel,
        0.0042,
        8,
      )
    h.tube(
      [
        [0.017, -0.061, s * 0.103],
        [0.041, -0.086, s * 0.096],
        [0.085, -0.123, s * 0.11],
        [0.127, -0.198, s * 0.142],
      ],
      0.0035,
      dark,
    )
    h.tube(
      [
        [-0.109, -0.053, 0.064 * s],
        [-0.073, -0.044, 0.092 * s],
        [-0.044, -0.029, 0.108 * s],
      ],
      0.006,
      leatherEdge,
    )

    // The lenses are swept back towards the temples. The inner and outer
    // faces meet at a facet, surrounded by a metal rim and chamois cushion.
    const lens = (a: number, r: number, offset: number): P => {
      const lateral = signed(Math.cos(a), 0.69) * r
      const lift = signed(Math.sin(a), 0.72) * r
      const z = 0.052 + 0.046 * lateral
      return [
        -0.145 + 0.035 * Math.max(0, lateral) + 0.005 * lateral + offset,
        0.018 + 0.032 * lift + 0.004 * lateral,
        s * z,
      ]
    }
    for (const [size, depth, mat] of [
      [1.14, 0.011, leatherEdge],
      [1.08, 0.005, piping],
      [1, 0.001, steel],
      [0.91, 0, goggle],
    ] as const) {
      h.mesh(
        grid(5, 48, (u, v) => [...lens(tau * v, u * size, depth - 0.003 * (1 - u * u)), u, v], s < 0),
        mat,
      )
      h.mesh(
        grid(2, 48, (u, v) => [...lens(tau * v, size, depth + u * 0.013), u, v], s > 0),
        mat,
      )
    }
    h.tube(
      [lens(Math.PI * 0.5, 0.92, -0.001), lens(0, 0, -0.004), lens(Math.PI * 1.5, 0.92, -0.001)],
      0.00093,
      steel,
    )
    // Woven elastic strap and double slider.
    const strap = new T.CatmullRomCurve3(
      [
        [-0.101, 0.022, 0.101 * s],
        [-0.058, 0.027, 0.108 * s],
        [0.032, 0.032, 0.106 * s],
        [0.102, 0.035, 0.068 * s],
        [0.132, 0.034, 0],
      ].map((p) => new T.Vector3(...p)),
    )
    h.mesh(
      grid(
        40,
        5,
        (u, v) => {
          const p = strap.getPoint(u)
          return [p.x, p.y + (v - 0.5) * 0.021, p.z, u, v]
        },
        s < 0,
      ),
      canvas,
    )
    for (const i of [-1, 1]) {
      h.block([-0.072 + i * 0.008, 0.026, 0.107 * s], [0.003, 0.027, 0.004], steel, 0.001)
      h.block([-0.072, 0.026 + i * 0.012, 0.107 * s], [0.018, 0.003, 0.004], steel, 0.001)
    }
    h.block([0.055, 0.035, 0.103 * s], [0.015, 0.043, 0.005], leather, 0.002).rotation.y = 0.34 * s
    h.oval([0.055, 0.052, 0.103 * s], [0.0034, 0.0034, 0.0025], steel)
  }
  h.rod([-0.146, 0.024, -0.009], [-0.146, 0.024, 0.009], 0.0041, steel)
  shell(
    [
      [-0.117, -0.136, -0.079, 0.024],
      [-0.09, -0.167, -0.073, 0.053],
      [-0.062, -0.183, -0.085, 0.067],
      [-0.032, -0.165, -0.092, 0.062],
      [-0.01, -0.148, -0.105, 0.036],
      [0.008, -0.137, -0.124, 0.011],
    ],
    mask,
    0.8,
  )
  h.rod([-0.154, -0.06, 0], [-0.185, -0.06, 0], 0.035, rubber, 0.033, 32)
  h.rod([-0.185, -0.06, 0], [-0.188, -0.06, 0], 0.031, steel, 0.03, 32)
  h.rod([-0.188, -0.06, 0], [-0.191, -0.06, 0], 0.027, dark, 0.027, 32)
  for (let j = -3; j <= 3; j++)
    h.rod([-0.192, -0.06 + j * 0.005, -0.017], [-0.192, -0.06 + j * 0.005, 0.017], 0.0012, mask, 0.0012, 6)
  const hose = new T.CatmullRomCurve3(
    [
      [-0.132, -0.104, 0],
      [-0.144, -0.161, 0.018],
      [-0.128, -0.232, 0.101],
      [-0.073, -0.343, 0.138],
    ].map((p) => new T.Vector3(...p)),
  )
  const frames = hose.computeFrenetFrames(148, false)
  h.mesh(
    grid(
      148,
      18,
      (u, v) => {
        const i = Math.round(u * 148),
          a = v * tau
        const radius = 0.016 + 0.0019 * Math.cos(37 * tau * u)
        const p = hose
          .getPointAt(u)
          .addScaledVector(frames.normals[i], radius * Math.cos(a))
          .addScaledVector(frames.binormals[i], radius * Math.sin(a))
        return [p.x, p.y, p.z, u, v]
      },
      true,
    ),
    rubber,
  )
  // Seated torso, folded life preserver, cotton harness and gloves.
  oval([0.02, 0.16, 0], [0.15, 0.188, 0.211], cloth)
  oval([0.038, 0.344, 0], [0.085, 0.093, 0.092], leatherEdge)
  tube(
    [
      [0.006, 0.307, -0.122],
      [0.111, 0.32, -0.079],
      [0.113, 0.324, 0.069],
      [0.008, 0.306, 0.122],
    ],
    0.038,
    vest,
  )
  for (const s of [-1, 1]) {
    oval([-0.076, 0.238, 0.082 * s], [0.063, 0.093, 0.082], vest).rotation.z = 0.39
    oval([0.025, 0.217, 0.168 * s], [0.094, 0.088, 0.061], cloth)
    const wrist: P = s > 0 ? [-0.187, 0.209, 0.211] : [-0.177, 0.197, -0.037]
    const elbow: P = [0.012, 0.094, 0.195 * s]
    rod([0.016, 0.226, 0.173 * s], elbow, 0.067, cloth, 0.057)
    rod(elbow, wrist, 0.054, cloth, 0.037)
    oval(wrist, [0.047, 0.031, 0.029], glove)
    for (let i = 0; i < 4; i++)
      oval([wrist[0] - 0.028, wrist[1] + 0.024 - i * 0.013, wrist[2]], [0.018, 0.008, 0.021], glove)
    const web = new T.CatmullRomCurve3(
      [
        [0.155, 0.409, 0.06 * s],
        [0.076, 0.346, 0.113 * s],
        [-0.016, 0.319, 0.14 * s],
        [-0.097, 0.286, 0.14 * s],
        [-0.137, 0.191, 0.102 * s],
      ].map((p) => new T.Vector3(...p)),
    )
    mesh(
      grid(
        32,
        8,
        (u, v) => {
          const p = web.getPoint(u)
          return [p.x, p.y + 0.003 * Math.sin(v * Math.PI), p.z + (v - 0.5) * 0.049, u, v]
        },
        s > 0,
      ),
      canvas,
    )
    for (const dz of [-0.02, 0.02])
      tube(
        web.getPoints(20).map((p) => [p.x, p.y + 0.002, p.z + dz]),
        0.001,
        leatherEdge,
      )
    block([-0.069, 0.303, s * 0.14], [0.022, 0.008, 0.055], steel, 0.002).rotation.z = 0.36
    block([-0.069, 0.307, s * 0.14], [0.011, 0.005, 0.044], canvas, 0.002).rotation.z = 0.36
  }
  return pilot
}
