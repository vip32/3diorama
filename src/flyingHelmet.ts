import * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import { assemble, type FlightKit } from './flightKit'

const { sin, cos, PI, abs } = Math
const tau = PI * 2
const signed = (v: number, p: number) => Math.sign(v) * abs(v) ** p
const curve = (points: P[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))

// Millimetres in the head frame. Batch small fittings by finish before baking.
export function flyingHelmet(
  head: T.Group,
  k: FlightKit,
  service: 'raf' | 'luftwaffe' | 'jagd' | 'vvs' | 'usaaf',
  rear: boolean,
): P {
  // German goggles, straps and fittings, with a fleece hem only in winter.
  // The US A-11 has a narrow brow, B-8 goggles and an A-14 demand mask.
  const raf = service === 'raf',
    winter = service === 'luftwaffe',
    german = winter || service === 'jagd',
    us = service === 'usaaf'
  const parts = new T.Group()
  const { mesh, rod } = workshop(parts)
  const hardware = raf ? k.brass : k.steel
  function cord(points: P[], radius: number, m: T.Material, n = points.length * 2, sides = 6) {
    mesh(new T.TubeGeometry(curve(points), n, radius, sides), m)
  }
  function snap(point: P, normal: P, r = 4) {
    const outside = (d: number): P =>
      new T.Vector3(...point).addScaledVector(new T.Vector3(...normal), d).toArray()
    rod(outside(-2), outside(0.6), r, k.dark, r, 12)
    rod(outside(0.6), outside(1.6), r * 0.84, hardware, r * 0.64, 12)
  }
  // Loft the face and the molded rubber shell along the jaw to the nose.
  function loft(rows: number[][], m: T.Material, p: number) {
    mesh(
      grid(28, 44, (u, v) => {
        const y = T.MathUtils.lerp(rows[0][0], rows.at(-1)![0], u)
        const [a, b, r] = section(rows, y)
        return [(a + b + (b - a) * signed(cos(tau * v), p)) * 0.5, y, r * signed(sin(tau * v), p), v, u]
      }),
      m,
    )
  }
  loft(
    [
      [-115, -76, 24, 17],
      [-104, -100, 41, 48],
      [-82, -109, 65, 68],
      [-54, -115, 76, 80],
      [-26, -120, 82, 87],
      [-11, -122, 85, 87],
      [12, -116, 85, 84],
      [42, -108, 81, 77],
      [68, -90, 72, 65],
      [103, -48, 49, 30],
    ],
    k.skin,
    rear ? 0.85 : 0.91,
  )

  // A cutaway at the temples drops into ear flaps and a close nape.
  // Vary the fullness of the leather along the seams and at the elastic.
  const hem = [
    [0, 60],
    [0.32, 62],
    [0.68, 49],
    [0.98, 2],
    [1.16, -70],
    [1.44, -104],
    [1.98, -97],
    [2.46, -88],
    [PI, -95],
  ]
  const limit = (a: number) => Math.acos((section(hem, Math.acos(cos(a)))[0] - 4) / 131)
  function cap(a: number, b: number, lift = 0): P {
    const y = 4 + 131 * cos(b),
      r = sin(b)
    const crease = sin(39 * b + 3 * sin(6 * a)) + 0.6 * sin(55 * b - 4 * cos(7 * a))
    const fold = (0.45 + 1.03 * Math.exp(-((y - 28) ** 2) / 980)) * crease + 0.74 * sin(23 * a + 7 * b)
    const d = r * (1 + (fold * r) / 101)
    return [3 - (118 * d + lift * sin(b)) * cos(a), y + lift * cos(b), (100 * d + lift * sin(b)) * sin(a)]
  }
  mesh(
    grid(88, 42, (u, v) => {
      const polar = limit(u * tau) * (1 - v) + 0.0001
      return [...cap(u * tau, polar), u * 2, polar / PI]
    }),
    k.leather,
  )
  // Leather brow reinforcement follows the binding, wider on the VVS cap.
  const padWidth = raf ? 9 : german ? 14 : us ? 12 : 22
  mesh(
    grid(52, 8, (u, v) => {
      const a = 1.02 * (2 * u - 1),
        taper = 1 - 0.76 * abs(2 * u - 1) ** 3
      return [...cap(a, limit(a) - (v * padWidth * taper) / 131, 0.6 + (raf ? 1.7 : 3.6) * sin(v * PI)), u, v]
    }),
    raf ? k.leather : k.edge,
  )
  const hemPath = Array.from({ length: 111 }, (_, i) => {
    const a = (tau * i) / 110
    return cap(a, limit(a))
  })
  cord(hemPath, winter ? 5.4 : 3.3, winter ? k.lining : k.edge, 136)
  if (winter)
    cord(
      hemPath.map(([x, y, z]) => [x, y + 4, z]),
      2.8,
      k.leather,
      130,
    )

  // Narrow leather welts and individual thread passes running over the crown.
  function seam(path: (t: number, offset: number) => P, n: number, reverse: boolean) {
    cord(
      Array.from({ length: n + 1 }, (_, i) => path(i / n, 0)),
      1.8,
      k.edge,
      n * 2,
    )
    for (let i = 0; i < n; i++) {
      mesh(
        grid(2, 1, (u, v) => [...path((i + 0.12 + 0.72 * u) / n, 3.2 + v), u, v], reverse),
        k.stitch,
      )
    }
  }
  for (const s of [-1, 1]) {
    // Follow two longitudinal cap panels from the brow to the neck.
    const z0 = raf ? 0.33 : german ? 0.4 : us ? 0.36 : 0.29
    seam(
      (t, offset) => {
        const h = T.MathUtils.lerp(-1.04, 2.38, t)
        const z = z0 + offset / 100,
          d = Math.sqrt(1 - z * z)
        const a = s * Math.atan2(z, -d * sin(h)),
          b = Math.acos(d * cos(h))
        return cap(a, Math.min(limit(a), b), offset ? 1.23 : 0.25)
      },
      59,
      s > 0,
    )

    // Reinforcement panels over the temples.
    const sideSeam = (t: number, offset: number) => {
      const a = s * (0.99 + 1.35 * t)
      const b = 1.51 - (raf ? 0.62 : 0.8) * sin(PI * t) + offset / 126
      return cap(a, Math.min(limit(a), b), offset ? 1.36 : 0.46)
    }
    seam(sideSeam, 34, s > 0)
    // The ear pad rolls in towards a recessed radio receiver. RAF Type C
    // has exposed rubber sockets, LKpW 101 has leather-covered receivers.
    function ear(profile: number[][], m: T.Material) {
      mesh(
        grid(
          40,
          profile.length - 1,
          (u, v) => {
            const a = tau * u,
              [r, z] = profile[Math.round(v * (profile.length - 1))]
            return [6 + r * cos(a), -27 + r * sin(a) * (raf ? 1.02 : 1.13), s * z, u, v]
          },
          s < 0,
        ),
        m,
      )
    }
    ear(
      [
        [0.1, 65],
        [48, 70],
        [57, 80],
        [57, 94],
        [54, 102],
        [49, 108],
        [40, 111],
        [0.1, 110],
      ],
      k.leather,
    )
    ear(
      [
        [49, 101],
        [49, 109],
        [46, 114],
        [43, 114],
        [41, 111],
        [0.1, 111],
      ],
      raf ? k.rubber : k.edge,
    )
    ear(
      [
        [42, 110],
        [41, 116],
        [38, 120],
        [34, 121],
        [32, 118],
        [0.1, 118],
      ],
      raf ? k.dark : k.leather,
    )
    ear(
      [
        [34, 117],
        [32, 121],
        [27, 123],
        [20, 124],
        [0.1, 125],
      ],
      raf ? k.rubber : k.leather,
    )
    // Piped receiver pocket with a row of individual lock stitches.
    const pocket = (a: number, r: number, z: number): P => [
      6 + r * cos(a),
      -27 + r * sin(a) * (raf ? 1.02 : 1.13),
      s * z,
    ]
    cord(
      Array.from({ length: 41 }, (_, i) => pocket((tau * i) / 40, 50, 107)),
      1.6,
      k.edge,
      48,
    )
    for (let i = 0; i < 48; i++) {
      mesh(
        grid(2, 1, (u, v) => [...pocket((tau * (i + 0.73 * u)) / 48, 52.2 + v, 105.5 - v), u, v], s > 0),
        k.stitch,
      )
    }
    if (raf) {
      ear(
        [
          [22, 123],
          [21, 125],
          [18, 126],
          [16, 125],
          [0.1, 125.5],
        ],
        k.edge,
      )
      snap([6, -27, s * 125], [0, 0, s], 5)
    } else {
      const dip = german ? 11 : 0
      cord(
        [
          [-35, -21 + dip, 114 * s],
          [-17, -18 + dip, 123 * s],
          [7, -14 + dip, 125 * s],
          [36, -11 + dip, 120 * s],
          [47, -13 + dip, 113 * s],
        ],
        2.45,
        k.edge,
        14,
      )
    }
    cord(
      [
        [21, -50, 118 * s],
        [26, -76, 106 * s],
        [47, -87, 86 * s],
        [72, -87, 58 * s],
        [63, -95, 29 * s],
        [42, -101, 16 * s],
      ],
      3.2,
      k.rubber,
      22,
    )
    rod([21, -50, 119 * s], [24, -65, 113 * s], 5, k.dark, 4.7, 12)

    // Mk VIII's two-plane glazing meets at a vertical facet. The other
    // frames are more oval with continuously curved glass.
    const lens = (a: number, r: number, depth: number): P => {
      const w = signed(cos(a), raf ? 0.71 : german ? 0.85 : us ? 0.9 : 0.95) * r
      const h = signed(sin(a), raf ? 0.74 : us ? 0.82 : 0.88) * r
      const sweep = raf ? Math.max(0, w - 0.12) * 33 : 16 * w + 12 * w * w
      return [
        -149 + 5 * w + sweep + 3 * h * h + depth,
        19 + 32 * h + 4 * w + 5 * Math.max(0, -w) * Math.max(0, -h),
        s * (53 + 44 * w),
      ]
    }
    function rim(profile: number[][], m: T.Material) {
      mesh(
        grid(
          48,
          profile.length - 1,
          (u, v) => {
            const [r, d] = profile[Math.round(v * (profile.length - 1))]
            return [...lens(u * tau, r, d), u, v]
          },
          s > 0,
        ),
        m,
      )
    }
    rim(
      [
        [0.001, -1],
        [0.3, -0.93],
        [0.64, -0.65],
        [0.9, 0],
        [0.95, 0.5],
      ],
      k.visor,
    )
    rim(
      [
        [0.9, 3],
        [0.9, -1],
        [0.93, -2],
        [0.98, -2],
        [1, 1],
        [1, 8],
      ],
      raf ? k.dark : k.steel,
    )
    rim(
      [
        [0.98, 1],
        [1.01, 1],
        [1.024, 3],
        [1.02, 6],
        [1.01, 7],
      ],
      raf ? k.steel : k.dark,
    )
    rim(
      [
        [0.88, 5],
        [1, 5],
        [1.075, 7],
        [1.11, 14],
        [1.1, 22],
        [1.03, 29],
        [0.8, 43],
        [0.001, 47],
      ],
      k.edge,
    )
    rim(
      [
        [1.085, 12],
        [1.12, 13],
        [1.13, 16],
        [1.11, 19],
        [1.09, 20],
      ],
      raf ? k.leather : k.rubber,
    )
    if (raf)
      cord(
        [
          [-145.6, 48, s * 58],
          [-149.8, 36, s * 58],
          [-150.3, 19, s * 58],
          [-149.8, 2, s * 58],
          [-145.6, -10, s * 58],
        ],
        0.82,
        k.steel,
        10,
      )
    // Slotted hinges, woven headband and adjustment slides.
    rod([-108, 10, s * 99], [-104, 36, s * 99], 3.7, k.dark, 3.7, 12)
    snap([-105, 24, 102 * s], [0, 0, s], 3.8)
    const band = curve([
      [-107, 23, 99 * s],
      [-81, 25, 103 * s],
      [-56, 26, 105 * s],
      [-27, 30, 108 * s],
      [6, 33, 105 * s],
      [40, 34, 96 * s],
      [80, 31, 77 * s],
      [108, 28, 50 * s],
      [118, 26, 23 * s],
      [122, 26, 0],
    ])
    const along = (t: number, dy: number, d: number): P => {
      const p = band.getPoint(t),
        dir = band.getTangent(t)
      return [p.x - s * d * dir.z, p.y + dy, p.z + s * d * dir.x]
    }
    mesh(
      grid(48, 4, (u, v) => [...along(u, 21 * (v - 0.5), 1.3 * sin(PI * v)), u, v], s < 0),
      german ? k.rubber : k.web,
    )
    for (const side of [-1, 1]) {
      cord(
        Array.from({ length: 33 }, (_, i) => along(i / 32, side * 10, 0)),
        1.05,
        german ? k.edge : k.stitch,
        38,
      )
      rod([-82, 25 + side * 12, s * 106], [-63, 26 + side * 12, s * 107], 1.6, hardware, 1.6, 8)
    }
    for (const x of [-82, -72, -63]) rod([x, 13, s * 106], [x, 38, s * 107], 1.7, hardware, 1.7, 8)
    for (const t of raf ? [0.31, 0.69] : [0.67]) {
      const length = raf ? 42 : german ? 46 : us ? 52 : 63
      mesh(
        grid(
          5,
          12,
          (u, v) => {
            const dy = length * (v - 0.5),
              d = 4 - (v - 0.5) ** 2 * 39
            return [...along(t + 0.039 * (u - 0.5), dy, d), u, v]
          },
          s < 0,
        ),
        k.leather,
      )
      const normal = band.getTangent(t)
      snap(along(t, length * 0.32, 0.6), [-s * normal.z, 0, s * normal.x], 4.6)
    }
    // Chin web passes under the cheek and behind the facepiece.
    const chin = curve([
      [-25, -53, s * 100],
      [-46, -77, s * 84],
      [-64, -95, s * 64],
      [-75, -107, s * 45],
      [-86, -113, s * 23],
      [-92, -114, 0],
    ])
    mesh(
      grid(
        26,
        4,
        (u, v) => {
          const p = chin.getPoint(u),
            d = (v - 0.5) * 18
          return [p.x + d, p.y - d * (1 - u) * 0.52 - 2 * sin(v * PI), p.z, u, v]
        },
        s < 0,
      ),
      k.edge,
    )
    // A shaped cheek seal and two tension straps terminate in press studs.
    cord(
      [
        [-135, 2, s * 13],
        [-124, -12, s * 35],
        [-112, -28, s * 58],
        [-103, -50, s * 66],
        [-99, -76, s * 61],
        [-96, -98, s * 44],
        [-99, -110, s * 22],
        [-111, -113, 0],
      ],
      3.5,
      k.rubber,
      25,
    )
    for (const j of [-1, 1]) {
      const strap = curve([
        [-151, -53 + j * 12, s * 48],
        [-125, -50 + j * 15, s * 66],
        [-93, -46 + j * 14, s * 72],
        [-69, -41 + j * 12, s * 84],
        [-48, -37 + j * 11, s * 103],
      ])
      mesh(
        grid(
          18,
          4,
          (u, v) => {
            const p = strap.getPoint(u)
            return [p.x, p.y + (v - 0.5) * 14, p.z + s * 1.6 * sin(v * PI), u, v]
          },
          s < 0,
        ),
        raf ? k.web : k.edge,
      )
      snap([-51, -38 + j * 11, s * 103], [-0.4, 0, 0.92 * s], 4.7)
      rod([-86, -51 + j * 14, 77 * s], [-86, -36 + j * 14, 77 * s], 1.95, k.steel, 1.95, 8)
      snap([-132, -51 + j * 13, s * 67], [-0.38, 0, s * 0.92], 4.7)
      for (const h of [-1, 1]) {
        const y = -44 + j * 14 + h * 7.7
        rod([-99, y, s * 73], [-86, y, s * 77], 1.45, k.steel, 1.45, 8)
      }
      rod([-99, -52 + j * 14, s * 73], [-99, -36 + j * 14, s * 73], 1.45, k.steel, 1.45, 8)
    }
    // Raised molded edges and the tension plate on each cheek.
    cord(
      [
        [-147, -5, s * 13],
        [-150, -20, s * 37],
        [-143, -36, s * 58],
        [-140, -61, s * 66],
        [-135, -83, s * 57],
        [-127, -99, s * 48],
        [-117, -110, s * 33],
      ],
      2.2,
      k.rubber,
      20,
    )
    rod([-131, -70, s * 65], [-133, -34, s * 65], 3.7, k.mask, 3.8, 12)
    if (raf) for (const y of [-70, -12]) snap([-49, y, s * (y < -50 ? 89 : 98)], [-0.3, 0, s])
  }
  // The fit adjuster cinches the nape, below the goggle elastic.
  const beltPoint = (t: number, d: number, lift: number): P =>
    cap(PI + (t - 0.5) * 1.78, 1.94 + d / 127, lift)
  mesh(
    grid(36, 5, (u, v) => [...beltPoint(u, (v - 0.5) * 17, 1.8 + 1.6 * sin(v * PI)), u, v], true),
    k.edge,
  )
  for (const s of [-1, 1]) {
    rod(beltPoint(0.44, s * 10, 5), beltPoint(0.56, s * 10, 5), 1.85, hardware, 1.85, 8)
    const t = 0.5 + s * 0.06
    rod(beltPoint(t, -10, 5), beltPoint(t, 10, 5), 1.85, hardware, 1.85, 8)
    snap(beltPoint(0.5 + s * 0.43, 0, 4), [0.7, 0, -s * 0.7], 4)
  }
  // Bridge and hinge barrel sit proud of the face seal.
  rod([-155, 24, -12], [-155, 24, 12], 3.3, k.steel, 3.3, 16)
  rod([-155, 24, -5], [-155, 24, 5], 4.2, k.dark, 4.2, 16)
  loft(
    [
      [-119, -133, -127, 2],
      [-115, -146, -98, 21],
      [-102, -155, -83, 46],
      [-83, -171, -81, 59],
      [-60, -177, -87, 67],
      [-38, -168, -92, 64],
      [-20, -161, -97, 49],
      [-6, -153, -108, 28],
      [10, -140, -116, 11],
      [13, -134, -126, 2],
    ],
    k.mask,
    0.78,
  )
  // Microphone housing and recessed grille.
  const mic = raf ? 32 : german ? 27 : us ? 21 : 23
  const disc = (a: number, b: number, r: number, m: T.Material, r2 = r) =>
    rod([-a, -60, 0], [-b, -60, 0], r, m, r2, 32)
  disc(151, 177, mic + 6, k.rubber, mic + 3)
  disc(177, 181, mic + 3, k.mask, mic + 1)
  disc(181, 185, mic, k.dark)
  disc(185, 187, mic - 0.5, hardware, mic - 2)
  disc(187, 190, mic - 3, k.dark, mic - 4)
  disc(190, 191, mic - 7, k.rubber)
  for (let i = -3; i <= 3; i++) {
    const y = (i * (mic - 9)) / 3.6,
      z = Math.sqrt((mic - 8) ** 2 - y * y)
    rod([-191, -60 + y, -z], [-191, -60 + y, z], 1.25, raf ? k.mask : k.dark, 1.25, 8)
  }
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * PI) / 2
    snap([-190, -60 + (mic - 5) * cos(a), (mic - 5) * sin(a)], [-1, 0, 0], 2.2)
  }
  rod([-135, -94, 0], [-136, -117, 0], 23, k.rubber, 19, 24)
  rod([-136, -114, 0], [-136, -120, 0], 20, k.dark, 20, 24)
  rod([-136, -116, 0], [-136, -118, 0], 20.5, k.steel, 20.5, 24)
  assemble(head, parts)
  return [-0.136, -0.119, 0]
}
