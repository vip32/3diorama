import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { assemble } from './flightKit'
import { belly, body, canopy, guns, hull, length, opening, shell, sill, skin, sockets } from './f8eShape'
import { bodyUV, chalk, crusaderBody, gull, ink } from './f8ePaint'
import { surfaces } from './f8eSurfaces'
import { cockpit } from './f8eDetails'
import { sidewinders } from './f8eStores'
import { tailpipe } from './f8eEngine'

const { PI, cos, sin, abs, sqrt } = Math
const tau = PI * 2
const sides = [1, -1]

// The E's rounded radar nose overhangs the upper centre of the chin inlet.
// The duct runs back under the pilot. Its roof dips below the radar bay.
function nose(root: T.Group) {
  const { mesh, rod, oval } = workshop(root)
  const rubber = paint('#181a1d', 0.54, 0.08)
  const seal = paint('#292929', 0.77)
  const metal = paint('#828483', 0.38, 0.67)
  const black = paint('#111214', 0.79)
  const radome = [
    [0.191, 0.006, 0.003],
    [0.25, 0.008, 0.038],
    [0.39, 0.012, 0.112],
    [0.58, 0.015, 0.19],
    [0.789, 0.023, 0.255],
    [0.939, 0.031, 0.286],
    [1.055, 0.035, 0.301],
    [1.133, 0.033, 0.301],
  ]
  mesh(
    grid(
      52,
      80,
      (u, v) => {
        const x = 0.191 + 0.942 * u
        const [c, r] = section(radome, x)
        return [x, c + r * cos(tau * v), r * sin(tau * v), u, v]
      },
      true,
    ),
    rubber,
  ).name = 'APQ-94 radome'
  rod([0, 0.006, 0], [0.2, 0.006, 0], 0.003, metal, 0.009)
  rod([0.138, 0.006, 0], [0.204, 0.006, 0], 0.008, seal, 0.013)
  rod([1.028, 0.034, 0], [1.048, 0.035, 0], 0.298, seal, 0.302, 80)
  rod([1.119, 0.034, 0], [1.136, 0.033, 0], 0.301, seal, 0.301, 80)
  // The IR search head is a separate, forward-looking dark glass dome.
  // Cut the rear of the housing on the slant of the windscreen. The
  // underside ends on the solid brow, just ahead of the front glass.
  mesh(
    grid(
      16,
      48,
      (u, v) => {
        const a = tau * v
        const radius = 0.073 + 0.008 * u
        const y = 0.416 + radius * cos(a)
        const z = radius * sin(a)
        const rear = 1.219 + (y - 0.365) / 0.46 + 1.76 * z * z
        return [1.081 + (rear - 1.081) * u, y, z, u, v]
      },
      true,
    ),
    rubber,
  )
  mesh(
    grid(
      18,
      34,
      (u, v) => {
        const x = 1.212 + 0.345 * u
        const [, y, z] = canopy(x, 0.5 + 0.186 * (2 * v - 1) * sqrt(1 - u * u))
        return [x, y - 0.003, z, u, v]
      },
      true,
    ),
    rubber,
  )
  rod([1.066, 0.416, 0], [1.101, 0.416, 0], 0.074, seal, 0.075, 40)
  oval([1.068, 0.416, 0], [0.076, 0.071, 0.071], paint('#281e23', 0.1, 0.39)).name = 'Infrared search sensor'
  oval([1.202, 0.345, 0], [0.155, 0.044, 0.064], rubber)
  const lip = paint('#a8a6a0', 0.32, 0.68)
  const throat = paint('#404440', 0.71, 0.13)
  const shade = paint('#282b2a', 0.81)
  const mouth = (v: number, s: number, t: number): P => {
    const a = PI * v,
      h = cos(a)
    const z = sin(a) * (0.416 - 0.043 * t) * (1 - 0.105 * h)
    const y = -0.223 + 0.019 * t + (0.342 - 0.024 * t) * h - 0.292 * Math.max(0, h) ** 3 * (1 - 0.53 * t)
    return [1.075 + 1.577 * t, y, s * z]
  }
  for (const s of sides) {
    mesh(
      grid(
        14,
        72,
        (u, v) => {
          const [, y, z] = hull(1.055, v, s)
          const [, iy, iz] = mouth(v, s, 0)
          const f = 0.5 - 0.5 * cos(PI * u)
          return [1.055 + 0.02 * f - 0.037 * sin(PI * u), y + (iy - y) * f, z + (iz - z) * f, u, v]
        },
        s < 0,
      ),
      lip,
    ).name = 'Rolled intake lip'
    for (const [a, b, mat] of [
      [0, 0.21, throat],
      [0.21, 1, shade],
    ] as const) {
      mesh(
        grid(26, 72, (u, v) => [...mouth(v, s, a + u * (b - a)), u, v], s < 0),
        mat,
      ).name = 'Inlet duct'
    }
    mesh(
      grid(
        2,
        72,
        (u, v) => {
          const [x, y, z] = mouth(v, s, 1)
          return [x, y, z * u, u, v]
        },
        s < 0,
      ),
      black,
    )
  }
}

function centreSection(root: T.Group, s: number, mat: T.Material) {
  const { mesh, rod } = workshop(root)
  // The folded-away wing jack is covered in flight. A rounded avionics
  // fairing spans the central wing box and merges into the dorsal fillet.
  const saddle = [
    [5.77, 0.924, 0.193, 0.862],
    [6.26, 0.993, 0.372, 0.748],
    [6.62, 1.027, 0.61, 0.669],
    [7.28, 1.062, 0.682, 0.657],
    [8.65, 1.039, 0.693, 0.664],
    [9.61, 0.989, 0.692, 0.668],
    [10.33, 0.977, 0.504, 0.702],
    [10.98, 0.939, 0.445, 0.712],
    [11.28, 0.863, 0.29, 0.727],
  ]
  const back = (u: number, v: number): P => {
    const x = 5.77 + 5.51 * u
    const [top, w, lower] = section(saddle, x)
    const a = v * PI * 0.5
    return [x, lower + (top - lower) * cos(a) ** 0.72, s * w * sin(a) ** 0.8]
  }
  mesh(
    grid(
      96,
      28,
      (u, v) => {
        const p = back(u, v)
        return [...p, ...bodyUV(...p)]
      },
      s > 0,
    ),
    mat,
  ).name = 'Wing centre fairing'
  const seam = paint('#555952', 0.54, 0.31)
  for (const x of [6.472, 7.44, 9.443, 10.837]) {
    const u = (x - 5.77) / 5.51
    for (let j = 0; j < 4; j++) {
      const p = back(u, 0.345 + j * 0.159)
      rod(p, [x, p[1] + 0.0025, p[2] + s * 0.0025], 0.009, seam, 0.009, 8)
    }
  }
}

export function cheeks(root: T.Group, s: number, mat: T.Material) {
  const { mesh, tube } = workshop(root)
  const alloy = paint('#888580', 0.43, 0.68),
    dark = paint('#31302d', 0.71, 0.19)
  // Refuelling probe stowed inside its asymmetric fairing on the port
  // cheek. Project the panel lines and weathering over the curved cover.
  if (s > 0) {
    mesh(
      grid(
        74,
        38,
        (u, v) => {
          const x = 3.45 + 2.67 * u
          const y = 0.305 + 0.244 * cos(PI * v) * sqrt(1 - (2 * u - 1) ** 6)
          const z = skin(x, y) + 0.133 * sin(PI * v) ** 0.84 * sin(PI * u) ** 0.43 - 0.002
          return [x, y, z, ...bodyUV(x, y, z)]
        },
        true,
      ),
      mat,
    ).name = 'Retracted refuelling probe cover'
  }
  // The cheeks meet the edges of a real elliptical opening. Carry their
  // finish continuously around the lip and recess the floor into the skin.
  for (const [front, cy] of guns) {
    function fairing(t: number, dy: number): P {
      const u = t / 1.094
      const half = 0.069 * sqrt(Math.max(0, 1 - (2 * u - 1) ** 6))
      const q = half > 0 ? dy / half : 0
      const h = 0.055 * sqrt(Math.max(0, 1 - q * q)) * sin(PI * u) ** 0.56
      return [front + t, cy + dy, s * (skin(front + t, cy + dy) + h - 0.001)]
    }
    for (const edge of sides) {
      for (const [a, b, count] of [
        [0, 0.046, 7],
        [0.046, 0.336, 26],
        [0.336, 1.094, 34],
      ]) {
        mesh(
          grid(
            count,
            12,
            (u, v) => {
              const t = a + ((b - a) * (1 - cos(u * PI))) / 2
              const gap = a === 0.046 ? 0.044 * sin(PI * u) : 0
              const half = 0.069 * sqrt(Math.max(0, 1 - ((2 * t) / 1.094 - 1) ** 6))
              const p = fairing(t, edge * (gap + (half - gap) * sin((v * PI) / 2)))
              return [...p, ...bodyUV(...p)]
            },
            edge * s < 0,
          ),
          mat,
        ).name = 'Cannon fairing'
      }
    }
    function lip(a: number) {
      return fairing(0.191 + 0.145 * cos(a), 0.044 * sin(a))
    }
    tube(
      Array.from({ length: 53 }, (_, i) => lip((i * tau) / 52)),
      0.003,
      alloy,
    )
    // The aft end turns down more steeply, in shadow behind the rolled lip.
    for (const [a, b, finish] of [
      [0, 0.15, alloy],
      [0.15, 0.86, dark],
      [0.86, 1, paint('#151516', 0.85)],
    ] as const) {
      mesh(
        grid(
          52,
          5,
          (u, v) => {
            const h = a + (b - a) * v
            const [x0, y0, z0] = lip(u * tau)
            const r = 1 - h ** 2.4
            const x = front + 0.247 + (x0 - front - 0.247) * r
            const y = cy + (y0 - cy) * r
            const height = (s * z0 - skin(x0, y0)) * (1 - h) - 0.012 * h
            return [x, y, s * (skin(x, y) + height), u, v]
          },
          s < 0,
        ),
        finish,
      ).name = 'Cannon trough'
    }
  }
}

// The two fittings below the windscreen are quite different. See
// NAVWEPS 01-45HHD-1, Inflight Refueling and the preflight A/A check.
function noseFittings(parts: T.Group, steel: T.Material, dark: T.Material, grey: T.Material) {
  const { mesh, rod, oval, block } = workshop(parts)
  // Four pressed louvres on each forward access panel. Sink the curved
  // returns into the skin and leave the aft-facing mouths open.
  for (const s of sides) {
    for (const front of [1.168, 1.235, 1.302, 1.369]) {
      const lip = (u: number, v: number): P => {
        const x = front + 0.051 * u - 0.013 * v
        const y = 0.052 + 0.127 * v
        return [x, y, s * (skin(x, y) + 0.015 * u * sin(PI * v) ** 0.42 - 0.001)]
      }
      mesh(
        grid(4, 10, (u, v) => [...lip(u, v), u, v], s < 0),
        grey,
      )
      mesh(
        grid(
          2,
          10,
          (u, v) => {
            const [x, y, z] = lip(1, v)
            return [x + 0.005 * u, y, z - s * 0.016 * u, u, v]
          },
          s < 0,
        ),
        dark,
      )
    }
  }
  // Starboard vane, carried on the short transverse pivot aft of the
  // emergency vent. In cruise the thin vane lies nearly edge-on.
  const x = 1.524,
    y = 0.083,
    z = -skin(x, y)
  const vane = paint('#6e6c63', 0.39, 0.71)
  vane.name = 'Starboard angle-of-attack vane'
  rod([x, y, z + 0.014], [x, y, z - 0.005], 0.034, grey, 0.03, 24)
  rod([x, y, z - 0.004], [x, y, z - 0.012], 0.024, dark, 0.021, 24)
  rod([x, y, z - 0.01], [x, y, z - 0.084], 0.012, steel, 0.008)
  block([x + 0.036, y, z - 0.055], [0.084, 0.006, 0.057], vane, 0.002).rotation.y = -0.21

  // The port probe illuminator is shielded from the pilot's eyes by
  // a projecting metal visor (see the close-up of BuNo 150920).
  const lampX = 2.035,
    lampY = 0.216,
    lampZ = skin(lampX, lampY)
  const lens = paint('#9d231c', 0.17, 0.24)
  lens.name = 'Port refuelling probe light'
  oval([lampX, lampY, lampZ], [0.035, 0.034, 0.012], dark).rotation.x = -0.36
  oval([lampX, lampY, lampZ + 0.008], [0.028, 0.027, 0.017], lens).rotation.x = -0.36
  block([lampX + 0.058, lampY + 0.016, lampZ + 0.001], [0.052, 0.036, 0.023], grey, 0.006)
  block([lampX + 0.022, lampY + 0.031, lampZ + 0.033], [0.105, 0.005, 0.114], grey, 0.002).rotation.set(
    -0.17,
    -0.389,
    -0.04,
  )
}

export function fittings(root: T.Group) {
  const parts = new T.Group()
  const { rod, oval, mesh, tube } = workshop(parts)
  const steel = paint('#929390', 0.38, 0.67),
    dark = paint('#313435', 0.64, 0.33)
  const enamel = paint(chalk, 0.4, 0.18),
    grey = paint(gull, 0.56, 0.18)
  const black = paint(ink, 0.55, 0.18),
    red = paint('#b32219', 0.16, 0.19)
  noseFittings(parts, steel, dark, grey)
  const keel = (x: number) => section(body, x)[1]
  // Only the fixed deck fittings stay with the aeroplane after launch.
  // Follow the curvature under the hook instead of copying the forward
  // fitting's horizontal mounting plane.
  for (const socket of sockets) {
    const point = (dx: number, dz: number, depth: number): P => {
      const x = socket.x + dx
      const z = socket.z + dz
      return [x, belly(x, z) + depth, z]
    }
    const corner = (v: number) => Math.sign(v) * Math.sqrt(abs(v))
    for (const [outer, inner, from, to, mat] of [
      [1.32, 1.21, 0.003, -0.006, grey],
      [1.21, 0.96, -0.006, -0.005, steel],
      [0.96, 0.905, -0.005, 0.038, steel],
      [0.905, 0, 0.038, 0.038, dark],
    ] as const) {
      mesh(
        grid(40, 4, (u, v) => {
          const r = outer + (inner - outer) * v
          const dx = 0.123 * r * corner(cos(u * tau))
          const dz = 0.068 * r * corner(sin(u * tau))
          return [...point(dx, dz, from + (to - from) * v), u, v]
        }),
        mat,
      )
    }
    const pin = paint('#777368', 0.38, 0.68)
    pin.name = socket.name
    rod(point(0, -0.073, 0.012), point(0, 0.073, 0.012), 0.018, pin, 0.018, 20)
    for (const s of sides) {
      rod(point(0, s * 0.048, 0.012), point(0, s * 0.062, 0.012), 0.023, steel, 0.025)
      for (const d of sides) {
        const p = point(0.103 * d, 0.055 * s, -0.006)
        rod(p, [p[0], p[1] - 0.002, p[2]], 0.006, dark, 0.006, 8)
      }
    }
  }
  // Stowed arresting gear between the two ventral fins. The hook shank
  // follows the rising keel and ends in a forged shoe behind the fairing.
  const hook = (u: number): P => [10.774 + 3.715 * u, -0.709 + 0.286 * u, 0]
  rod([10.79, -0.67, -0.124], [10.79, -0.67, 0.124], 0.073, steel)
  for (const s of sides) {
    rod([10.62, -0.651, s * 0.104], [10.868, -0.686, s * 0.104], 0.069, enamel, 0.059)
    oval([10.79, -0.67, s * 0.131], [0.037, 0.037, 0.008], dark)
    rod([10.817, -0.667, s * 0.079], hook(0.174), 0.031, steel, 0.025)
  }
  for (let i = 0; i < 20; i++)
    rod(
      hook(i / 20),
      hook((i + 1) / 20),
      0.047 - i * 0.00066,
      i % 2 ? enamel : black,
      0.047 - (i + 1) * 0.00066,
    )
  oval(hook(1), [0.089, 0.054, 0.062], steel)
  tube([hook(1), [14.502, -0.481, 0], [14.45, -0.515, 0], [14.327, -0.516, 0]], 0.03, dark)
  rod([14.455, -0.509, -0.07], [14.455, -0.509, 0.07], 0.033, steel)
  // Speed-brake perimeter and exposed hinges beneath the wing.
  for (const s of sides) {
    mesh(
      grid(
        52,
        12,
        (u, v) => {
          const x = 6.874 + 1.489 * u
          const p = hull(x, 1 - (0.035 + 0.087 * Math.min(1, u * 7)) * v, s)
          p[1] -= 0.009
          return [...p, u, v]
        },
        s < 0,
      ),
      enamel,
    )
    tube(
      Array.from({ length: 44 }, (_, i) => {
        const u = i / 43
        const p = hull(6.874 + 1.489 * u, 0.965 - 0.087 * Math.min(1, u * 7), s)
        p[1] -= 0.009
        return p
      }),
      0.005,
      steel,
    )
    for (const x of [6.982, 8.205]) {
      const p = hull(x, 0.94, s)
      oval(p, [0.089, 0.024, 0.026], steel)
    }
  }
  // The two red beacons and the flush formation lenses are separate
  // from the wingtip and tail position lamps (NATOPS, fig. 1-2).
  oval([6.55, 1.016, 0], [0.124, 0.024, 0.072], grey)
  oval([6.55, 1.032, 0], [0.09, 0.031, 0.048], red)
  oval([6.17, keel(6.17), 0], [0.116, 0.028, 0.072], steel)
  oval([6.17, keel(6.17) - 0.013, 0], [0.083, 0.035, 0.049], red)
  // Fuselage formation lights are amber strips. The aft pair sit
  // just ahead of NAVY, below the three vents at the wing trailing edge.
  const amber = paint('#b26620', 0.22, 0.21)
  amber.name = 'Amber fuselage formation strips'
  for (const s of sides) {
    for (const [x, y] of [
      [6.129, 0.522],
      [11.843, 0.178],
    ]) {
      for (const [w, h, depth, material] of [
        [0.098, 0.027, 0.003, grey],
        [0.076, 0.014, 0.005, amber],
      ] as const) {
        mesh(
          grid(
            8,
            4,
            (u, v) => {
              const a = x + w * (2 * u - 1),
                b = y + h * (2 * v - 1)
              return [a, b, s * (skin(a, b) + depth), u, v]
            },
            s < 0,
          ),
          material,
        )
      }
    }
  }
  const group = new T.Group()
  group.name = 'Deck fittings, brake and lights'
  assemble(group, parts, 1)
  root.add(group)
}

export function buildCrusader() {
  const root = new T.Group()
  root.name = 'Vought F-8E Crusader • VF-211 • NP 110'
  root.position.x = -length / 2
  const { mesh } = workshop(root)
  const [front, rear] = opening
  const edges = [1.055, front, rear, 15.56]
  const bulkhead = paint('#252623', 0.78)
  for (const s of sides) {
    const mat = crusaderBody(s)
    for (let j = 0; j < 3; j++) {
      const a = edges[j],
        b = edges[j + 1]
      // Resolve the small recessed fittings under the last few degrees
      // of the belly arc and the cannon channels below the cockpit.
      const rows = [72, 112, 112][j]
      const columns = Math.ceil((b - a) * 22)
      const xs = Array.from({ length: columns + 1 }, (_, i) => a + (i / columns) * (b - a))
      if (j === 1) {
        for (let k = 0; k < 30; k++) xs.push(2.79 + k * 0.019)
      }
      if (j === 2) {
        for (const { x } of sockets) for (let k = -12; k <= 12; k++) xs.push(x + k * 0.014)
      }
      xs.sort((l, r) => l - r)
      mesh(
        grid(
          xs.length - 1,
          rows,
          (u, v) => {
            const arc = j === 2 ? (v < 0.5 ? v * 1.65 : 0.825 + (v - 0.5) * 0.35) : v
            const p = shell(xs[Math.round(u * (xs.length - 1))], arc, s, j === 1)
            return [...p, ...bodyUV(...p)]
          },
          s > 0,
        ),
        mat,
      ).name = 'Crusader fuselage'
    }
    cheeks(root, s, mat)
    centreSection(root, s, mat)
  }
  for (const x of opening) {
    mesh(
      grid(
        6,
        64,
        (u, v) => {
          const [, y, z] = canopy(x, v)
          return [x, sill(x) + (y - sill(x)) * u, z, u, v]
        },
        x === rear,
      ),
      bulkhead,
    )
  }
  nose(root)
  tailpipe(root)
  surfaces(root)
  fittings(root)
  sidewinders(root)
  cockpit(root)
  return root
}
