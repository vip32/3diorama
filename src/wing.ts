import * as T from 'three'
import { grid, paint, section, workshop, type P } from './geometry'

// Stations measured from the drawing with span set to 11.23 m.
// |Z|, leading edge, trailing edge. The fillet runs aft of the root chord.
const outline = [
  [0, 2.117, 5.48],
  [0.34, 2.117, 5.21],
  [0.46, 2.12, 4.918],
  [0.58, 2.126, 4.691],
  [0.76, 2.13, 4.622],
  [1.14, 2.14, 4.585],
  [2.08, 2.184, 4.506],
  [2.8, 2.227, 4.397],
  [3.7, 2.309, 4.199],
  [4.4, 2.407, 3.936],
  [4.886, 2.504, 3.72],
  [5.232, 2.62, 3.496],
  [5.49, 2.757, 3.287],
  [5.596, 2.91, 3.145],
  [5.615, 3.034, 3.035],
]
export const wingFront = (z: number) => section(outline, z)[0]
const hinge = (z: number) => 4.006 - (z - 2.8) * 0.21
const datum = (z: number) => -0.612 + Math.max(0, z - 0.46) * 0.104
const tau = Math.PI * 2
const { smoothstep, lerp, clamp } = T.MathUtils
// Upper and lower skins share their edges, incidence, washout and spar relief.
function height(x: number, z: number, upper: boolean) {
  const [lead, rear] = section(outline, z),
    chord = rear - lead
  const t = clamp((x - lead) / chord, 0, 1)
  const thickness =
    (0.132 - (0.049 * z) / 5.615) *
    5 *
    chord *
    (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4)
  const relief = 0.00083 * Math.sin(11.9 * (z - 0.6)) ** 2 * Math.sin(6.7 * t * chord) ** 2
  const mean = datum(z) + chord * ((0.028 - z * 0.0064) * (0.4 - t) + 0.041 * t * (1 - t))
  const dip =
    0.006 *
    Math.exp(-(((hinge(z) - x) / 0.025) ** 2)) *
    smoothstep(z, 2.77, 2.82) *
    (1 - smoothstep(z, 4.86, 4.91))
  return mean + (upper ? 1 : -1) * (thickness + (relief - dip) * Math.sin(t * Math.PI))
}

const wheelX = 3.158,
  wheelZ = 1.601,
  radius = 0.343
export function wing(
  model: T.Group,
  s: number,
  upperMat: T.Material,
  lowerMat: T.Material,
  cannonMat: T.Material,
) {
  const { mesh, tube, rod, oval } = workshop(model)
  const name = s > 0 ? 'Port' : 'Starboard'
  const skin = (x: number, z: number, upper: boolean): [number, number, number, number, number] => [
    x,
    height(x, z, upper),
    z * s,
    (x - 1.8) / 4,
    z / 5.7,
  ]
  const onSkin = (x: number, z: number, upper: boolean, depth = 0): P => [
    x,
    height(x, z, upper) + depth,
    s * z,
  ]
  const metal = paint('#828586', 0.32, 0.68),
    gap = paint('#171815', 0.64, 0.12)
  const enamel = paint('#a0abaa', 0.41, 0.2)
  // Leading edge sampling is denser to keep the nose radius smooth. The lower
  // skin has a square opening, filled by a radial transition to the circular well.
  const a = wheelZ - 0.505,
    b = wheelZ + 0.505,
    front = wheelX - 0.505,
    back = wheelX + 0.505
  const chordAt = (z: number, v: number) => {
    const [l, h] = section(outline, z)
    const w = 1 - smoothstep(z, b, 3.7)
    const f = lerp(l + (h - l) * 0.21, front, w),
      g = lerp(l + (h - l) * 0.66, back, w)
    if (v < 0.25) return lerp(l, f, (4 * v) ** 2)
    if (v <= 0.65) return lerp(f, g, (v - 0.25) / 0.4)
    return lerp(g, h, (v - 0.65) / 0.35)
  }
  for (const upper of [true, false]) {
    const coat = upper ? upperMat : lowerMat
    const patch = (n: number, m: number, zAt: (u: number) => number, v0 = 0, v1 = 1) => {
      const geo = grid(
        n,
        m,
        (u, v) => {
          const z = zAt(u)
          return skin(chordAt(z, lerp(v0, v1, v)), z, upper)
        },
        upper !== s > 0,
      )
      mesh(geo, coat).name = name + ' wing ' + (upper ? 'upper' : 'lower')
    }
    patch(38, 80, (u) => u * a)
    patch(121, 80, (u) => b + (5.615 - b) * Math.sin((u * Math.PI) / 2))
    if (upper) patch(32, 80, (u) => lerp(a, b, u))
    else {
      patch(32, 20, (u) => lerp(a, b, u), 0, 0.25)
      patch(32, 28, (u) => lerp(a, b, u), 0.65, 1)
      // Square perimeter samples coincide with the neighbouring patch vertices.
      mesh(
        grid(
          128,
          8,
          (u, v) => {
            const q = u * 4,
              dx = clamp(2 * Math.abs(q - 2.5) - 2, -1, 1),
              dz = clamp(2 - 2 * Math.abs(q - 1.5), -1, 1)
            const k = lerp(radius / Math.hypot(dx, dz), 0.505, v)
            return skin(wheelX + dx * k, wheelZ + dz * k, false)
          },
          s > 0,
        ),
        lowerMat,
      ).name = name + ' wheel bay surround'
    }
    // A narrow bevel along the moving skin and the three hinge knuckles.
    const lip = (x: number, z: number) => onSkin(x, z, upper, upper ? 0.0008 : -0.0008)
    tube(
      Array.from({ length: 65 }, (_, i) => {
        const z = lerp(2.8, 4.88, i / 64)
        return lip(hinge(z), z)
      }),
      0.0063,
      gap,
    )
    for (const z of [2.8, 4.88]) {
      const end = section(outline, z)[1]
      tube(
        Array.from({ length: 12 }, (_, i) => lip(lerp(hinge(z), end, i / 11), z)),
        0.0044,
        gap,
      )
    }
    for (const z of [2.89, 3.754, 4.721]) {
      rod(lip(hinge(z), z), lip(hinge(z + 0.083), z + 0.083), 0.0105, metal, 0.0105, 10)
    }
  }
  // The swept fairing remains tangent to the wing outboard, curving up
  // sharply against the fuselage. Continue it over the inboard trailing edge.
  mesh(
    grid(
      108,
      24,
      (u, v) => {
        const x = 2.134 + 2.812 * u
        const fade = Math.sin(Math.PI * u) ** 0.52
        const end = smoothstep(x, 4.21, 4.88)
        const z = lerp(0.3, 0.438 + 0.385 * fade - 0.315 * end, v)
        const p = skin(Math.min(x, section(outline, z)[1] - 0.001), z, true)
        p[1] += 0.273 * fade * (1 - v) ** 3 - 0.0025
        return p
      },
      s > 0,
    ),
    upperMat,
  ).name = name + ' wing fillet'

  const tyre = paint('#252422', 0.81, 0.02),
    rubber = paint('#141515', 0.72, 0.03),
    well = paint('#44483d', 0.61, 0.3)
  const around = (angle: number, r: number, dy: number): P =>
    onSkin(wheelX + r * Math.cos(angle), wheelZ + r * Math.sin(angle), false, dy)
  mesh(
    grid(96, 4, (u, v) => [...around(tau * u, radius - 0.006 * v, 0.204 * v), u, v], s < 0),
    well,
  ).name = name + ' wheel well liner'
  tube(
    Array.from({ length: 81 }, (_, i) => around((tau * i) / 80, radius, 0.001)),
    0.006,
    enamel,
  )
  // Plane of the wheel follows wing dihedral. The tyre and rim are recessed
  // relative to the skin, with sidewall rings, axle, spokes and a curved door.
  const assembly = new T.Group()
  assembly.name = name + ' retracted main wheel'
  assembly.position.set(wheelX, height(wheelX, wheelZ, false) + 0.111, s * wheelZ)
  assembly.rotation.x = -s * 0.12
  model.add(assembly)
  const parts = workshop(assembly)
  const torus = (r: number, t: number, y: number, m: T.Material) => {
    parts.mesh(new T.TorusGeometry(r, t, 14, 64), m, [0, y, 0]).rotation.x = Math.PI / 2
  }
  torus(0.237, 0.084, 0, tyre)
  torus(0.213, 0.079, -0.002, tyre)
  for (const r of [0.194, 0.25, 0.263]) torus(r, 0.0022, -Math.sqrt(0.084 ** 2 - (r - 0.237) ** 2), rubber)
  parts.rod([0, 0.086, 0], [0, 0.099, 0], 0.334, well, 0.334, 64)
  parts.rod([0, 0.054, 0], [0, -0.045, 0], 0.161, gap, 0.161, 48)
  torus(0.147, 0.014, -0.056, metal)
  for (let i = 0; i < 5; i++) {
    const t = (i * tau) / 5
    parts.rod([0, -0.055, 0], [Math.cos(t) * 0.145, -0.057, Math.sin(t) * 0.145], 0.026, metal, 0.016)
  }
  parts.rod([0, -0.04, 0], [0, -0.079, 0], 0.058, metal, 0.043, 28)
  parts.rod([0, -0.078, 0], [0, -0.086, 0], 0.027, gap)
  const door = (u: number, v: number): P => {
    const x = lerp(2.816 + 0.347 * u, 2.927 + 0.454 * u, v)
    const z = lerp(0.55, 1.42 - 0.052 * u, v)
    return onSkin(x, z, false, -0.008 - 0.011 * Math.sin(Math.PI * u))
  }
  const cover = (u: number, v: number): P => {
    const a = (u - 0.5) * Math.PI
    const t = Math.sin(a) * 0.333,
      d = Math.cos(a) * 0.333 * v
    return onSkin(
      wheelX + 0.745 * t - 0.667 * d,
      wheelZ - 0.667 * t - 0.745 * d,
      false,
      -0.023 - 0.004 * (1 - v),
    )
  }
  for (const sheet of [door, cover]) {
    mesh(
      grid(
        32,
        12,
        (u, v) => {
          const [x, y, z] = sheet(u, v)
          return [x, y, z, (x - 1.8) / 4, Math.abs(z) / 5.7]
        },
        s > 0 === (sheet === cover),
      ),
      lowerMat,
    ).name = name + ' inner gear door'
  }
  for (const e of [0, 1]) {
    tube(
      Array.from({ length: 25 }, (_, i) => door(e, i / 24)),
      0.005,
      gap,
    )
    tube(
      Array.from({ length: 45 }, (_, i) => cover(i / 44, e)),
      0.005,
      e ? gap : metal,
    )
  }
  for (const u of [0.057, 0.943])
    for (let i = 1; i <= 7; i++) {
      const [x, y, z] = door(u, i / 8)
      oval([x, y - 0.001, z], [0.006, 0.0025, 0.006], metal)
    }

  // Tapered cannon fairing with a dark bore and a pressed blister above
  // the bay. Carry the wing paint over the blister without a decal seam.
  const z = 2.064,
    x = wingFront(z),
    y = datum(z) + 0.017
  const profile = [
    [0, 0.019],
    [0.061, 0.026],
    [0.67, 0.061],
    [0.928, 0.073],
    [1, 0.066],
  ]
  mesh(
    grid(
      48,
      32,
      (u, v) => {
        const r = section(profile, u)[0]
        return [
          x - 0.947 + u * 1.012,
          y + 0.019 * (1 - u) + r * Math.sin(v * tau),
          s * (z + r * Math.cos(v * tau)),
          u,
          v,
        ]
      },
      s < 0,
    ),
    cannonMat,
  ).name = 'Tapered fairing'
  rod([x - 0.974, y + 0.019, z * s], [x - 0.94, y + 0.019, z * s], 0.016, gap, 0.019)
  rod(
    [x - 0.051, y + 0.001, z * s],
    [x + 0.032, y + 0.001, z * s],
    0.073,
    paint('#585951', 0.53, 0.44),
    0.073,
    32,
  )
  mesh(
    grid(
      48,
      24,
      (u, v) => {
        const xx = 2.822 + 0.934 * u
        const w = Math.sin(u * Math.PI) ** 0.62 * (1.17 - 0.43 * u)
        const p = skin(xx, z + 0.098 * w * Math.cos(v * Math.PI), true)
        p[1] += 0.083 * Math.sin(v * Math.PI) * w - 0.0015
        return p
      },
      s < 0,
    ),
    upperMat,
  ).name = 'Pressed access cover'
}
