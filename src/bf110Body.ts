import * as T from 'three'
import { assemble } from './flightKit'
import { grid, paint, workshop, type P } from './geometry'
import { bodyPaint } from './bf110BodyPaint'
import { rlm65, rlm70 } from './bf110Paint'
import { back, front, hull, keel, skin } from './bf110Shape'

const { sin, cos, PI } = Math
const turns = 2 * PI
const end = 11.941
const sides = [1, -1]
const rings = 54
const noseStart = 0.049
const noseEnd = 0.85

// Two MG 17s project from the upper nose. The outer pair and both
// MG FFs fire through deep oval openings. The gun axes are parallel
// to the long axis of the aeroplane and cut the curved nose obliquely.
const ports = [
  // Height, half spacing, clearance radius, first and last skin rows.
  [0.486, 0.096, 0.039, 0, 12],
  [0.392, 0.229, 0.039, 12, 33],
  [-0.109, 0.084, 0.054, 33, rings],
]

function noseX(y: number, z: number) {
  let a = 0,
    b = noseEnd
  for (let i = 0; i < 20; i++) {
    const x = (a + b) / 2
    if (skin(x, y) > Math.abs(z)) b = x
    else a = x
  }
  return (a + b) / 2
}

// Lay a ring of vertices around each actual opening. Each radial
// strip terminates at the same stations as its neighbour, so neither
// the skin nor the painted seams jump across the joins.
function aperture(parts: T.Group, surface: T.Material, index: number, dark: T.Material, lip: T.Material) {
  const { mesh } = workshop(parts)
  const [cy, cz, r, first, last] = ports[index]
  const x0 = noseX(cy, cz)
  let a = first / rings,
    b = last / rings
  for (let i = 0; i < 16; i++) {
    const v = (a + b) / 2
    if (hull(x0, v, 1)[0][1] > cy) a = v
    else b = v
  }
  const v0 = (a + b) / 2
  const n = 24,
    m = last - first
  const around = 2 * (n + m)
  const rays = Array.from({ length: around }, (_, i) => {
    const tx = i < n ? i / n : i < n + m ? 1 : i < 2 * n + m ? (2 * n + m - i) / n : 0
    const tv = i < n ? first : i < n + m ? first + i - n : i < 2 * n + m ? last : first + around - i
    const dx = noseStart + (noseEnd - noseStart) * tx - x0,
      dv = tv / rings - v0
    let l = 0,
      h = 1
    for (let k = 0; k < 16; k++) {
      const t = (l + h) / 2
      const [, y, z] = hull(x0 + dx * t, v0 + dv * t, 1)[0]
      if (Math.hypot(y - cy, z - cz) < r) l = t
      else h = t
    }
    const p = hull(x0 + dx * h, v0 + dv * h, 1)[0]
    return { dx, dv, h, p }
  })
  const ray = (u: number) => rays[Math.round(u * around) % around]
  mesh(
    grid(around, 15, (u, v) => {
      const { dx, dv, h } = ray(u)
      const t = h + (1 - h) * v
      const x = x0 + dx * t
      const [p, y] = hull(x, v0 + dv * t, 1)
      return [...p, x / 12, y / 2.06]
    }),
    surface,
  )
  const depth = index === 2 ? 0.71 : 0.594
  // Return the metal edge into the opening, with a darker sleeve inside.
  for (const [from, to, mat] of [
    [0, 0.012, lip],
    [0.012, 1, dark],
  ] as const) {
    mesh(
      grid(
        around,
        2,
        (u, v) => {
          const [x, y, z] = ray(u).p
          const t = from + (to - from) * v
          return [x + t * (depth - x), y, z, u, v]
        },
        true,
      ),
      mat,
    )
  }
}

function muzzleAt(
  parts: T.Group,
  s: number,
  index: number,
  dark: T.Material,
  steel: T.Material,
  lip: T.Material,
) {
  const { rod } = workshop(parts)
  const [cy, cz, r] = ports[index]
  const x0 = noseX(cy, cz)
  const depth = index === 2 ? 0.71 : 0.594
  const z = s * cz
  rod([depth + 0.004, cy, z], [depth - 0.006, cy, z], r + 0.003, dark, r + 0.003, 36)
  const muzzle = index === 0 ? (s > 0 ? -0.09 : 0.028) : index === 1 ? 0.396 : 0.526
  const radius = index === 2 ? 0.026 : 0.016
  const x = muzzle + 0.053
  rod([depth, cy, z], [x, cy, z], radius, steel, radius, 24)
  rod([x, cy, z], [muzzle, cy, z], radius * 0.96, steel, radius * 1.12, 24)
  rod([muzzle + 0.002, cy, z], [muzzle - 0.001, cy, z], radius * 0.76, dark, radius * 0.76, 24)
  if (index !== 0) return
  rod([x + 0.01, cy, z], [x, cy, z], 0.0188, lip, 0.0188, 24)
  for (let k = 0; k < 6; k++) {
    const theta = (k * PI) / 3
    const py = cos(theta),
      pz = sin(theta)
    for (let u = x + 0.017 + (k % 2) * 0.012; u < x0 - 0.056; u += 0.026) {
      rod(
        [u, cy + 0.014 * py, z + 0.014 * pz],
        [u, cy + 0.0164 * py, z + 0.0164 * pz],
        0.0042,
        dark,
        0.0042,
        8,
      )
    }
  }
}

function gunCamera(parts: T.Group, dark: T.Material) {
  const { mesh } = workshop(parts)
  const y0 = 0.238
  // The round camera aperture was usually blanked off with a cover.
  for (const [a, b, d, mat] of [
    [0.055, 0.064, 0.003, paint('#666960')],
    [0.048, 0.055, 0.003, dark],
    [0, 0.048, 0.002, paint(rlm70)],
  ] as const) {
    mesh(
      grid(48, 6, (u, v) => {
        const r = a + (b - a) * v
        const y = y0 + r * cos(turns * u),
          z = r * sin(turns * u)
        return [noseX(y, z) - d, y, z, u, v]
      }),
      mat,
    )
  }
}

function shell(parts: T.Group, surface: T.Material) {
  const { mesh } = workshop(parts)
  const span = (stations: number[]) => {
    mesh(
      grid(
        stations.length - 1,
        rings,
        (u, v) => {
          const x = stations[Math.round(u * (stations.length - 1))]
          const [p, t] = hull(x, v, 1)
          return [...p, x / 12, t / 2.06]
        },
        true,
      ),
      surface,
    )
  }
  span(Array.from({ length: 15 }, (_, i) => noseStart * (i / 14) ** 2))
  const xs: number[] = []
  for (const [a, b, n] of [
    [noseEnd, front, 25],
    [front, 1.71, 10],
    [1.71, 1.76, 8],
    [1.76, 4.82, 61],
    [4.82, 5.08, 20],
    [5.08, back, 10],
    [back, 10.54, 80],
    [10.54, 11.67, 21],
    [11.67, 11.921, 12],
    [11.921, end, 7],
  ])
    for (let i = 0; i < n; i++) xs.push(a + ((b - a) * i) / n)
  xs.push(end)
  span(xs)
}

// The MG 17 belts and cases stayed in the nose. Only the two staggered
// MG FF chutes pierce the long removable panel on the underside.
function underside(parts: T.Group, dark: T.Material) {
  const { mesh, rod, block } = workshop(parts)
  const lower = paint(rlm65, 0.55, 0.18),
    edge = paint('#667577', 0.57, 0.32)
  for (const s of sides) {
    const x = s > 0 ? 2.894 : 3.181
    const z = s * 0.089
    const y = keel(x) + 0.002
    block([x, y - 0.006, z], [0.246, 0.017, 0.058], edge, 0.008)
    block([x, y - 0.011, z], [0.226, 0.009, 0.038], dark, 0.004)
    block([x - 0.12, y - 0.013, z], [0.025, 0.018, 0.056], lower, 0.005).rotation.z = -0.42
    const h = keel(2.16 - s * 0.14)
    block([2.16 - s * 0.14, h - 0.003, z], [0.157, 0.016, 0.099], lower, 0.006)
  }
  // Protected cable run below the rear fuselage. Model the clamp bands
  // separately so their shadows follow the rising keel.
  const path = (x: number): P => [x, keel(x) - 0.039, 0]
  for (const x of [7.23, 7.66, 8.1, 8.54, 8.98, 9.21]) {
    const [a, y] = path(x)
    block([x, y + 0.022, 0], [0.019, 0.063, 0.071], edge, 0.005).rotation.z = 0.066
    rod([a - 0.01, y, 0], [a + 0.01, y + 0.001, 0], 0.034, lower, 0.034, 20)
  }
  rod(path(7.23), path(9.21), 0.029, lower, 0.029, 24)
  for (const [x, k] of [
    [7.23, -1],
    [9.21, 1],
  ]) {
    rod(path(x), [x + 0.092 * k, keel(x + 0.092 * k) + 0.005, 0], 0.029, lower, 0.017)
  }
  // Small blister over the crew entry step on the port belly.
  mesh(new T.SphereGeometry(1, 24, 16), lower, [5.59, keel(5.59) + 0.076, 0.277]).scale.set(
    0.174,
    0.057,
    0.091,
  )
}

function tailwheel(parts: T.Group, dark: T.Material, steel: T.Material) {
  const { mesh, rod, block } = workshop(parts)
  const rubber = paint('#292a28', 0.88, 0.025),
    tyre = paint('#22231f', 0.89, 0.021)
  const fork = paint('#737868', 0.49, 0.32),
    hub = paint('#3f443d', 0.5, 0.51)
  const axle = 11.286,
    y = -0.154
  // Offset cast fork and corrugated gaiter on the permanently exposed leg.
  rod([10.96, 0.171, 0], [11.004, 0.088, 0], 0.061, fork, 0.052, 24)
  rod([11, 0.112, 0], [11.047, -0.034, 0], 0.046, steel, 0.037)
  for (let i = 0; i < 6; i++) {
    const x = 11.003 + i * 0.0066,
      h = 0.09 - i * 0.0206
    rod([x, h, 0], [x + 0.003, h - 0.01, 0], 0.052, rubber, 0.062, 24)
    rod([x + 0.003, h - 0.01, 0], [x + 0.0066, h - 0.0206, 0], 0.062, rubber, 0.052, 24)
  }
  rod([11.045, -0.027, -0.085], [11.045, -0.027, 0.085], 0.037, fork, 0.037, 20)
  rod([axle, y, -0.089], [axle, y, 0.089], 0.036, steel)
  mesh(
    grid(52, 26, (u, v) => {
      const r = 0.139 + 0.052 * cos(turns * v)
      return [axle + cos(turns * u) * r, y + sin(turns * u) * r, 0.062 * sin(turns * v), u, v]
    }),
    tyre,
  )
  rod([axle, y, -0.046], [axle, y, 0.046], 0.106, hub, 0.106, 36)
  for (const s of sides) {
    for (const [r, w, mat] of [
      [0.101, 0.048, fork],
      [0.093, 0.049, dark],
      [0.082, 0.05, hub],
      [0.049, 0.057, fork],
      [0.041, 0.062, steel],
    ] as const) {
      rod([axle, y, 0.043 * s], [axle, y, w * s], r, mat, r, 32)
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5,
        x = axle + 0.066 * cos(a),
        h = y + 0.066 * sin(a)
      rod([x, h, 0.047 * s], [x, h, 0.053 * s], 0.006, steel, 0.006, 8)
    }
    block([11.168, -0.094, 0.076 * s], [0.285, 0.061, 0.021], fork, 0.008).rotation.z = -0.474
    rod([axle, y, 0.077 * s], [axle, y, 0.092 * s], 0.028, fork)
    rod([axle, y, 0.091 * s], [axle, y, 0.1 * s], 0.018, steel, 0.018, 6)
    const x = 11.072,
      h = 0.298
    const z = skin(x, h)
    rod([x, h, (z - 0.009) * s], [x, h, (z + 0.004) * s], 0.051, fork, 0.051, 24)
    rod([x, h, z * s], [x, h, (z + 0.005) * s], 0.039, dark, 0.039, 24)
  }
}

// Keep the large airframe sheets together and batch the small, fixed
// fittings in metres. Only the canopy and the interior use the crew units.
export function body(root: T.Group) {
  const parts = new T.Group()
  const dark = paint('#11130f', 0.75, 0.081),
    steel = paint('#3a3b36', 0.439, 0.598),
    lip = paint('#51544b', 0.48, 0.481)
  dark.name = 'Gun recesses'
  steel.name = 'Blued metal'
  lip.name = 'Gun collars'
  const port = bodyPaint(1),
    starboard = bodyPaint(-1)
  port.name = 'Port fuselage'
  starboard.name = 'Starboard fuselage'
  shell(parts, port)
  for (let i = 0; i < ports.length; i++) aperture(parts, port, i, dark, lip)
  // The pierced skin has identical geometry on both sides. Compute its
  // developed girth only once, then reflect and rewind the second half.
  const { mesh } = workshop(parts)
  for (const part of [...parts.children]) {
    if (!(part instanceof T.Mesh)) continue
    const g = part.geometry.clone().scale(1, 1, -1)
    const indices = g.index!.array
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]
      indices[i] = indices[i + 1]
      indices[i + 1] = a
    }
    mesh(g, part.material === port ? starboard : part.material)
  }
  for (const s of sides) for (let i = 0; i < ports.length; i++) muzzleAt(parts, s, i, dark, steel, lip)
  gunCamera(parts, dark)
  underside(parts, dark)
  tailwheel(parts, dark, steel)
  const assembly = new T.Group()
  assembly.name = 'Bf 110 C fuselage'
  assemble(assembly, parts, 1)
  root.add(assembly)
}
