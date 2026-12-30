import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'
import { bodyUV, migBody, migFin, migKeel, migTail, migWing } from './mig21Paint'
import { cockpit, externalStores, fuselage, hull, sill, surface } from './mig21Details'

const tau = Math.PI * 2
const sides = [1, -1]

// Clipped 57 degree delta with two degrees of anhedral. Span from the
// centreline, leading and trailing edges, camber line and half thickness.
const wing = [
  [0.55, 4.877, 10.01, 0, 0.1077],
  [1.2, 5.878, 10.01, -0.0227, 0.0903],
  [2.4, 7.725, 10.01, -0.0646, 0.0536],
  [3.577, 9.537, 10.01, -0.1057, 0.0118],
]
// All-moving stabilator, root buried in the tail cone.
const tail = [
  [0.45, 10.878, 12.936, 0.1, 0.052],
  [0.55, 11.04, 13.02, 0.1, 0.05],
  [1.2, 12.093, 13.564, 0.1, 0.037],
  [1.84, 13.13, 14.1, 0.1, 0.025],
]
// Fin stations by height. The leading edge disappears into the dorsal spine.
const fin = [
  [0.45, 8.672, 12.807, 0, 0.075],
  [0.961, 9.795, 13.208, 0, 0.068],
  [1.5, 10.98, 13.631, 0, 0.056],
  [2, 12.079, 14.023, 0, 0.045],
  [2.3, 12.738, 14.259, 0, 0.037],
]
// Ventral fin by depth below the intake axis.
const keelFin = [
  [0.54, 9.52, 12.4, 0, 0.024],
  [0.6, 9.6, 12.15, 0, 0.023],
  [0.73, 9.787, 11.67, 0, 0.02],
  [0.83, 9.92, 11.17, 0, 0.018],
  [0.92, 10.03, 10.67, 0, 0.015],
  [0.94, 10.05, 10.2, 0, 0.012],
]
// Cosine spacing keeps a rolled leading edge and a sharp trailing edge.
function foil(u: number, rows: number[][], span: number, face: number) {
  const [front, back, y, thick] = section(rows, span)
  const t = (1 - Math.cos(Math.PI * u)) / 2
  return [front + t * (back - front), y + face * thick * 1.48 * Math.sin(u * Math.PI) * (1 - 0.91 * t)]
}

// Translating shock cone inside the round nose intake. The front of the
// cone is a dielectric radome over the RP-21 radar.
function intake(parent: T.Group) {
  const { mesh, oval } = workshop(parent)
  const duct = paint('#151918', 0.85, 0.12),
    radome = paint('#3f4740', 0.42, 0.12)
  const alloy = paint('#a3a6a2', 0.32, 0.8)
  const droop = Math.atan2(0.056, 1.03)
  const cone = [
    [0, 0],
    [0.06, 0.012],
    [0.35, 0.088],
    [0.62, 0.17],
    [0.78, 0.226],
    [1.03, 0.3],
    [1.25, 0.322],
    [1.7, 0.33],
  ]
  const axis = (d: number, r: number, a: number): P => [
    d * Math.cos(droop) - r * Math.cos(a) * Math.sin(droop),
    -0.056 + d * Math.sin(droop) + r * Math.cos(a) * Math.cos(droop),
    r * Math.sin(a),
  ]
  for (const [a, b, m] of [
    [0, 0.78, radome],
    [0.78, 1.7, alloy],
  ] as const) {
    mesh(
      grid(30, 48, (u, v) => {
        const d = a + (b - a) * u
        return [...axis(d, section(cone, d)[0], v * tau), u, v]
      }),
      m,
    ).name = m === radome ? 'Shock cone radome' : 'Shock cone'
  }
  // Thin lip, the dark duct and an engine face deep inside.
  const lip = mesh(new T.TorusGeometry(0.44, 0.009, 10, 72), alloy, [1.03, 0, 0])
  lip.rotation.y = Math.PI / 2
  mesh(
    grid(
      16,
      48,
      (u, v) => {
        const x = 1.03 + 1.4 * u
        const r = 0.436 - 0.05 * u * u
        return [x, r * Math.cos(v * tau), r * Math.sin(v * tau), u, v]
      },
      true,
    ),
    duct,
  )
  oval([2.4, 0, 0], [0.02, 0.4, 0.4], duct)
}

function nozzle(parent: T.Group) {
  const { mesh, rod } = workshop(parent)
  const heated = paint('#5d554e', 0.46, 0.8),
    soot = paint('#24211f', 0.72, 0.5)
  const steel = paint('#6f6a63', 0.38, 0.86),
    blue = paint('#4c4d58', 0.42, 0.82)
  const ring = (x: number, r: number, t: number): P => [x, 0.005 + r * Math.cos(t), r * Math.sin(t)]
  // Afterburner shroud, then the convergent petals inside the lip.
  mesh(
    grid(10, 72, (u, v) => [...ring(12.86 + 0.16 * u, 0.452 - 0.012 * u, v * tau), u, v], true),
    heated,
  )
  for (let i = 0; i < 18; i++) {
    const t = (i * tau) / 18
    mesh(
      grid(5, 4, (u, v) => {
        const r = 0.432 - 0.055 * u + 0.006 * Math.sin(Math.PI * v)
        return [...ring(13.0 - 0.34 * u, r, t + v * 0.33), u, v]
      }),
      i % 2 ? blue : steel,
    )
  }
  mesh(
    grid(8, 64, (u, v) => [...ring(12.66 - 0.9 * u, 0.375 - 0.03 * u, v * tau), u, v], true),
    soot,
  )
  for (const [x, r] of [
    [12.1, 0.3],
    [12.1, 0.18],
  ]) {
    const band = mesh(new T.TorusGeometry(r, 0.014, 7, 48), heated, [x, 0.005, 0])
    band.rotation.y = Math.PI / 2
  }
  for (let i = 0; i < 8; i++) {
    const t = (i * tau) / 8
    rod(ring(12.1, 0.06, t), ring(12.1, 0.33, t), 0.009, heated, 0.009, 6)
  }
  rod([11.72, 0.005, 0], [11.76, 0.005, 0], 0.36, paint('#0f0d0c', 0.9), 0.36, 48)
  rod([11.76, 0.005, 0], [11.98, 0.005, 0], 0.08, soot, 0.03)
}

// The PF three-view shows two pairs of forward-facing cooling scoops.
// The large ones sit just aft of the wing. The shorter pair sits higher
// on the taper of the hot section, above the stabilator roots.
function coolingScoops(root: T.Group, alloy: T.Material) {
  const { mesh } = workshop(root)
  const shadow = paint('#282926', 0.77, 0.14)
  for (const [front, length, angle, radius] of [
    [10.14, 0.74, 0.93, 0.074],
    [11.69, 0.29, 0.6, 0.046],
  ]) {
    for (const s of sides) {
      // Follow each local hull section so both edges run into the skin.
      function arch(x: number, r: number, v: number): P {
        const z = section(fuselage, x)[2] * Math.sin(angle)
        const y = surface(x, z)
        const a = angle + (v - 0.5) * Math.PI
        return [
          x,
          y + r * Math.cos(a) - radius * 0.13 * Math.cos(angle),
          s * (z + r * Math.sin(a) - radius * 0.13 * Math.sin(angle)),
        ]
      }
      mesh(
        grid(24, 18, (u, v) => [...arch(front + length * u, radius * Math.sqrt(1 - u ** 3), v), u, v], s > 0),
        alloy,
      ).name = 'Afterburner cooling scoop'
      mesh(
        grid(1, 18, (u, v) => [...arch(front, radius * (1 - 0.14 * u), v), u, v], s < 0),
        alloy,
      )
      mesh(
        grid(1, 18, (u, v) => [...arch(front + u * radius, radius * 0.86 * (1 - u), v), u, v], s < 0),
        shadow,
      ).name = 'Cooling inlet throat'
    }
  }
}

function surfaces(root: T.Group) {
  const { mesh, rod, oval } = workshop(root)
  const stab = [migTail(true), migTail(false)]
  const dielectric = paint('#3f4a3f', 0.5, 0.1),
    steel = paint('#8e908b', 0.34, 0.76)
  const rudder = [migFin(1), migFin(-1)]
  for (const [i, s] of sides.entries()) {
    mesh(
      grid(
        50,
        48,
        (u, v) => {
          const y = 0.45 + 1.85 * v
          const [x, z] = foil(u, fin, y, s)
          return [x, y, z, (x - 8.6) / 5.8, (2.4 - y) / 2]
        },
        s < 0,
      ),
      rudder[i],
    ).name = 'Fin and rudder'
    const keel = migKeel(s)
    const panel = (u: number, depth: number, face: number): [number, number, number, number, number] => {
      const [x, z] = foil(u, keelFin, depth, face)
      return [x, -depth, z, (x - 9.46) / 3, (depth - 0.48) / 0.5]
    }
    mesh(
      grid(30, 16, (u, v) => panel(u, 0.54 + 0.4 * v, s), s > 0),
      keel,
    ).name = 'Ventral fin'
    // The aft fuselage rises above the nominal root plane. Continue the
    // flanks into the belly and close the short bottom edge with a shoe.
    mesh(
      grid(30, 1, (u, v) => panel(u, 0.5 + 0.04 * v, s), s > 0),
      keel,
    )
    if (s > 0)
      mesh(
        grid(30, 4, (u, v) => {
          const pt = panel(u, 0.94, 2 * v - 1)
          pt[1] -= 0.007 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
          pt[4] += v * 0.035
          return pt
        }),
        keel,
      )
    for (const face of [1, -1]) {
      const skin = migWing(s, face > 0)
      mesh(
        grid(
          64,
          52,
          (u, v) => {
            const z = 0.55 + 3.027 * v
            const [x, y] = foil(u, wing, z, face)
            return [x, y, s * z, (x - 4.8) / 5.3, z / 3.6]
          },
          s * face > 0,
        ),
        skin,
      ).name = 'Delta wing'
      mesh(
        grid(
          40,
          24,
          (u, v) => {
            const z = 0.45 + 1.39 * v
            const [x, y] = foil(u, tail, z, face)
            return [x, y, s * z, (x - 10.8) / 3.4, z / 1.9]
          },
          s * face > 0,
        ),
        stab[face > 0 ? 0 : 1],
      ).name = 'All-moving stabilator'
    }
    for (const [rows, v, mat] of [
      [wing, 3.577, migWing(s, true)],
      [tail, 1.84, stab[0]],
    ] as const) {
      mesh(
        grid(
          42,
          1,
          (u, t) => {
            const [x, h] = foil(u, rows, v, t * 2 - 1)
            return [x, h, s * v, u, 0.99]
          },
          s < 0,
        ),
        mat,
      )
    }
    // Boundary layer fences on the upper surface.
    for (const [z, a, b] of [
      [2.9, 8.5, 9.54],
      [1.93, 9.08, 9.86],
    ]) {
      const [front, back] = section(wing, z)
      mesh(
        grid(16, 2, (u, t) => {
          const x = a + (b - a) * u
          const [, y] = foil(Math.acos(1 - (2 * (x - front)) / (back - front)) / Math.PI, wing, z, 1)
          const h = 0.05 * Math.sin(Math.min(1, u * 4) * (Math.PI / 2))
          return [x, y - 0.004 + t * h, s * z, u, t]
        }),
        steel,
      )
    }
    // Anti-flutter weights on the stabilator tips.
    rod([12.7, 0.1, s * 1.84], [13.62, 0.1, s * 1.84], 0.03, steel, 0.022, 14)
    oval([12.7, 0.1, s * 1.84], [0.07, 0.03, 0.03], steel)
    const nav = paint(s > 0 ? '#b02520' : '#178060', 0.18, 0.27)
    nav.emissive.copy(nav.color).multiplyScalar(0.4)
    oval([9.7, -0.105, s * 3.58], [0.06, 0.012, 0.012], nav)
  }
  mesh(
    grid(42, 1, (u, t) => {
      const [x, h] = foil(u, fin, 2.3, t * 2 - 1)
      return [x, 2.3, h, u, 0.01]
    }),
    rudder[0],
  )
  // Dielectric cap and the RSIU aerial fairing running aft off the fin tip.
  const cap = [
    [12.7, 0],
    [12.95, 0.018],
    [13.6, 0.034],
    [13.95, 0.045],
    [14.3, 0.04],
    [14.51, 0.006],
  ]
  mesh(
    grid(
      44,
      20,
      (u, v) => {
        const x = 12.7 + 1.81 * u
        const r = section(cap, x)[0]
        return [x, 2.3 + 0.75 * r + 0.9 * r * Math.cos(v * tau), r * Math.sin(v * tau), u, v]
      },
      true,
    ),
    dielectric,
  ).name = 'Fin tip dielectric'
  // SRO-2 rods on the fin tip and under the nose.
  for (const [x, y, h] of [
    [13.45, 2.33, 0.11],
    [13.6, 2.33, 0.11],
    [13.75, 2.33, 0.11],
    [1.66, -0.47, -0.1],
    [1.74, -0.475, -0.1],
    [1.82, -0.48, -0.1],
  ]) {
    rod([x, y, 0], [x + 0.012, y + h, 0], 0.005, steel, 0.004, 6)
  }
}

export function buildMig21() {
  const root = new T.Group()
  root.name = 'Mikoyan-Gurevich MiG-21PF'
  root.position.x = -7.05
  const { mesh, rod, oval } = workshop(root)
  const steel = paint('#8c8f8a', 0.34, 0.78)
  const skins = sides.map(migBody)
  const [front, back] = sill
  for (const [i, s] of sides.entries()) {
    for (const [a, b, n, open] of [
      [1.03, front, 36, false],
      [front, back, 40, true],
      [back, 13.02, 210, false],
    ] as const) {
      mesh(
        grid(
          n,
          open ? 40 : 60,
          (u, v) => {
            const [x, y, z] = hull(a + u * (b - a), v, s, open)
            return [x, y, z, ...bodyUV(x, y, z)]
          },
          s > 0,
        ),
        skins[i],
      ).name = 'Fuselage'
    }
    // Standby pressure head on a short stand-off on the starboard cheek.
    if (s < 0) {
      oval([2.77, 0.22, -0.5], [0.087, 0.035, 0.023], steel).name = 'Standby pitot base'
      rod([2.77, 0.22, -0.508], [2.77, 0.22, -0.6], 0.022, steel, 0.013)
      rod([2.55, 0.22, -0.6], [2.786, 0.22, -0.6], 0.008, steel, 0.013).name = 'Standby pitot'
    }
  }
  intake(root)
  nozzle(root)
  coolingScoops(root, steel)
  // PVD-5 pitot boom with its yaw and pitch vanes, offset above the intake.
  rod([-0.42, 0.42, 0], [-0.12, 0.437, 0], 0.005, steel, 0.008, 10)
  rod([-0.12, 0.437, 0], [1.3, 0.522, 0], 0.012, steel, 0.026, 14)
  oval([1.44, 0.515, 0], [0.24, 0.045, 0.04], steel)
  for (const a of [0, Math.PI / 2]) {
    const vane = mesh(
      grid(1, 1, (u, v) => [0.05 + u * 0.05 - v * 0.02, 0, v * 0.075 - 0.0375, u, v]),
      steel,
      [0, 0.445, 0],
    )
    vane.rotation.x = a
  }
  // Raked aerial mast on the spine and the belly anti-collision lamp.
  for (const s of sides) {
    mesh(
      grid(
        8,
        4,
        (u, v) => {
          const x = 7.17 + 0.4 * v + (0.16 - 0.05 * v) * u
          const t = 0.011 * (1 - 0.5 * v) * Math.sin(Math.PI * Math.min(1, u * 1.6))
          return [x, surface(7.25, 0) - 0.03 + 0.47 * v, s * t, u, v]
        },
        s > 0,
      ),
      steel,
    )
  }
  oval([9.2, -0.575, 0], [0.06, 0.02, 0.03], paint('#8a2a22', 0.3, 0.2))
  surfaces(root)
  cockpit(root)
  externalStores(root)
  return root
}
