import * as T from 'three'
import { grid, paint, section, type P } from './geometry'
import { kit, width, type Finish } from './ch47aShape'

const { cos, sin, PI } = Math
// TM fig 2-2, post 63-7922 dimensions, 22 ft 5.9 in wheelbase and
// 11 ft 11 in over the forward tyres. Forward fixed twin wheels and
// two fully swivelling aft legs, shown here extended in trail.
export function undercarriage(root: T.Group, k: Finish) {
  const { seal, steel, dark, drab, silver } = k
  const { mesh, tube, rod, box, block, oval, finish } = kit(
    root,
    'Landing gear, landing lights and belly aerials',
  )
  const tyre = paint('#252522', 0.88, 0.03)
  tyre.name = 'Six circumferentially grooved tyres'
  const rubber = paint('#141516', 0.8, 0.04)
  const fill = paint('#625c4e', 0.52, 0.47)
  function wheel(x: number, z: number, r: number, w: number) {
    // Section through the tyre bead, sidewall, tread shoulder and crown.
    // Narrow circumferential grooves are cut in the profile.
    const profile = [
      [0, 0.543, -0.693],
      [0.1, 0.635, -0.959],
      [0.2, 0.796, -1],
      [0.29, 0.934, -0.783],
      [0.336, 0.98, -0.582],
      [0.4, 0.997, -0.343],
      [0.416, 0.977, -0.295],
      [0.43, 0.999, -0.251],
      [0.484, 1, -0.052],
      [0.5, 0.981, 0],
      [0.516, 1, 0.052],
      [0.57, 0.999, 0.251],
      [0.584, 0.977, 0.295],
      [0.6, 0.997, 0.343],
      [0.664, 0.98, 0.582],
      [0.71, 0.934, 0.783],
      [0.8, 0.796, 1],
      [0.9, 0.635, 0.959],
      [1, 0.543, 0.693],
    ]
    mesh(
      grid(34, 40, (u, v) => {
        const [a, b] = section(profile, v)
        return [x + r * a * cos(2 * PI * u), r + r * a * sin(2 * PI * u), z + b * w, u, v]
      }),
      tyre,
    )
    const part = (from: number, to: number, r0: number, m: T.Material, r1 = r0, n = 24) =>
      rod([x, r, z + from * w], [x, r, z + to * w], r * r0, m, r * r1, n)
    part(-0.77, 0.77, 0.58, fill)
    for (const s of [-1, 1]) {
      part(0.764 * s, 0.814 * s, 0.571, dark, 0.579)
      part(0.817 * s, 0.827 * s, 0.504, seal, 0.497)
      part(0.828 * s, 0.844 * s, 0.442, steel)
      part(0.84 * s, 1.19 * s, 0.241, dark, 0.194)
      part(1.195 * s, 1.211 * s, 0.169, silver, 0.163, 12)
      part(1.211 * s, 1.255 * s, 0.107, fill, 0.096, 6)
      for (let i = 0; i < 8; i++) {
        const a = (i / 4) * PI
        const at = (d: number): P => [x + r * 0.348 * cos(a), r + r * 0.348 * sin(a), z + s * d * w]
        rod(at(0.832), at(0.877), r * 0.066, rubber, r * 0.068, 8)
        rod(at(0.876), at(0.924), r * 0.044, silver, r * 0.042, 6)
      }
    }
  }
  for (const s of [-1, 1]) {
    const forward = 5.623,
      aft = forward + 269.9 * 0.0254
    const z = s * 1.584
    wheel(forward, z - 0.133, 0.326, 0.099)
    wheel(forward, z + 0.133, 0.326, 0.099)
    rod([forward, 0.326, z - 0.261], [forward, 0.326, z + 0.261], 0.046, steel)
    // Upper barrel canted aft from the axle to its socket on the tank.
    const offset = (u: number): P => [forward + 0.163 * u, 0.326 + 0.49 * u, z]
    rod(offset(0), offset(0.86), 0.059, silver)
    rod(offset(0.553), offset(1.03), 0.088, dark, 0.092)
    rod(offset(0.52), offset(0.593), 0.096, steel)
    rod(offset(0.79), offset(0.896), 0.119, drab, 0.116)
    rod(offset(0.91), [forward + 0.186, 0.812, s * 1.221], 0.085, drab, 0.114)
    block([forward + 0.142, 0.722, z], [0.291, 0.164, 0.338], drab, 0.046)
    rod(offset(0.111), [forward + 0.233, 0.496, z], 0.024, dark, 0.018, 8)
    rod([forward + 0.233, 0.496, z], offset(0.728), 0.023, steel, 0.033, 9)
    rod([forward + 0.233, 0.496, z - 0.053], [forward + 0.233, 0.496, z + 0.053], 0.024, silver, 0.022, 10)
    // Single rear caster forks attach underneath the taper of the cells.
    const za = s * 1.317
    wheel(aft, za, 0.263, 0.093)
    block([aft - 0.117, 0.841, za], [0.283, 0.166, 0.237], drab, 0.039)
    rod([aft - 0.137, 0.522, za], [aft - 0.137, 0.853, za], 0.057, silver, 0.057, 12)
    rod([aft - 0.137, 0.587, za], [aft - 0.137, 0.822, za], 0.083, drab, 0.094, 16)
    rod([aft - 0.137, 0.548, za], [aft - 0.137, 0.63, za], 0.092, steel)
    rod([aft - 0.137, 0.46, za], [aft - 0.137, 0.531, za], 0.097, dark)
    rod([aft - 0.137, 0.517, za - 0.143], [aft - 0.137, 0.517, za + 0.143], 0.052, dark)
    for (const side of [-0.135, 0.135]) {
      rod([aft, 0.263, za + side], [aft - 0.137, 0.519, za + side], 0.039, drab, 0.052, 9)
      rod([aft, 0.263, za + side * 1.11], [aft, 0.263, za + side * 0.811], 0.047, steel, 0.045, 10)
    }
    for (const [a, b, c] of [
      [forward, 0.326, z],
      [aft, 0.263, za],
    ]) {
      tube(
        [
          [a, b, c - 0.036 * s],
          [a + 0.08, b + 0.082, c - 0.036 * s],
          [a + 0.057, b + 0.29, c - 0.083 * s],
          [a + 0.068, 0.77, c - 0.105 * s],
        ],
        0.009,
        seal,
      )
    }
    // The two landing/search lights sit in recesses under the chin.
    const lens = paint('#e7dec7', 0.18, 0.34)
    rod([1.028, 0.815, 0.553 * s], [1.028, 0.694, 0.553 * s], 0.108, drab, 0.133, 28)
    rod([1.028, 0.695, 0.553 * s], [1.028, 0.682, 0.553 * s], 0.124, dark, 0.124, 28)
    oval([1.028, 0.684, 0.553 * s], [0.105, 0.023, 0.105], lens)
    const pos = paint(s > 0 ? '#971f1a' : '#24614a', 0.18, 0.21)
    oval([4.858, 1.089, s * 1.885], [0.117, 0.067, 0.041], dark)
    oval([4.829, 1.089, s * 1.912], [0.066, 0.042, 0.044], pos)
  }
  // FM, UHF, IFF blade and marker beacon fittings. The HF lead is
  // supported on standoffs above the port tank (TM fig 3-5).
  for (const [x, y, z, sz] of [
    [1.528, 0.688, 0, 0.123],
    [2.116, 0.68, 0.282, 0.242],
    [3.58, 0.68, -0.52, 0.228],
    [9.235, 0.68, 0.144, 0.171],
  ]) {
    block([x, y, z], [0.168, 0.064, 0.083], dark)
    box([x + 0.031, y - sz * 0.5, z], [0.114, sz, 0.024], drab).rotation.z = 0.193
  }
  const start: P = [2.19, 1.773, 1.245]
  let last = start
  for (const [x, y] of [
    [2.294, 1.656],
    [5.712, 1.785],
    [6.534, 2.414],
    [8.033, 2.424],
    [10.082, 2.424],
    [11.718, 2.424],
    [12.186, 2.532],
  ]) {
    const z = width(x)
    rod([x, y, z - 0.05], [x, y, z + 0.03], 0.035, dark, 0.029, 9)
    rod([x, y, z + 0.021], [x, y, z + 0.146], 0.013, silver, 0.012, 8)
    rod([x, y, z + 0.115], [x, y, z + 0.162], 0.023, dark, 0.022, 8)
    const next: P = [x, y, z + 0.151]
    rod(last, next, 0.004, seal, 0.004, 6)
    last = next
  }
  for (const s of [-1, 1]) {
    const z = 1.35 * s
    for (const x of [7.782, 8.263])
      rod([x, 1.75, z - 0.051 * s], [x, 1.75, z + 0.12 * s], 0.021, drab, 0.019, 10)
    tube(
      [
        [7.782, 1.75, z + 0.069 * s],
        [7.817, 1.75, z + 0.143 * s],
        [8.216, 1.75, z + 0.143 * s],
        [8.263, 1.75, z + 0.069 * s],
      ],
      0.017,
      dark,
    )
  }
  rod([2.672, 0.681, -0.441], [2.672, 0.516, -0.441], 0.019, steel, 0.012)
  rod([2.672, 0.516, -0.441], [1.876, 0.453, -0.441], 0.009, seal, 0.008)
  oval([4.332, 0.68, 0], [0.224, 0.073, 0.207], drab)
  box([4.068, 0.667, -0.498], [0.391, 0.044, 0.194], dark)
  oval([6.927, 0.655, 0.566], [0.094, 0.056, 0.091], dark)
  oval([6.927, 0.607, 0.566], [0.071, 0.058, 0.071], paint('#ae2520', 0.23, 0.23))
  finish()
}

// Single A-model hook, TM 55-1520-209-10 fig 4-24. A curved beam
// carries the ram and latch between the tracks in the rescue hatch.
// The sling eye encircles the 40 mm crossbar at [7.23, .245, 0].
export function cargoHook(root: T.Group, k: Finish) {
  const { tube, rod, box, finish } = kit(root, 'Centre cargo hook')
  const { steel, dark, silver, seal } = k
  const x = 7.23
  for (const s of [-1, 1]) {
    box([x, 0.861, s * 0.301], [0.597, 0.176, 0.038], steel)
    rod([x - 0.236, 0.81, s * 0.315], [x - 0.236, 0.81, s * 0.233], 0.059, dark)
    rod([x + 0.216, 0.81, s * 0.315], [x + 0.216, 0.81, s * 0.233], 0.053, dark)
    tube(
      [
        [x + 0.188, 0.811, 0.299 * s],
        [x + 0.101, 0.807, 0.132 * s],
        [x + 0.026, 0.779, 0.06 * s],
        [x, 0.695, 0.035 * s],
        [x, 0.553, 0.035 * s],
      ],
      0.029,
      steel,
    )
    rod([x, 0.483, s * 0.052], [x, 0.655, s * 0.061], 0.044, dark, 0.041, 10)
    rod([x, 0.469, s * 0.052], [x, 0.65, s * 0.043], 0.032, silver, 0.03, 10)
    box([x, 0.447, s * 0.039], [0.197, 0.171, 0.035], steel)
    for (const dx of [-0.071, 0.064])
      rod([x + dx, 0.421, 0], [x + dx, 0.421, s * 0.069], 0.021, dark, 0.021, 8)
  }
  rod([x - 0.103, 0.438, 0], [x + 0.107, 0.438, 0], 0.06, dark)
  rod([x + 0.108, 0.41, -0.047], [x + 0.108, 0.41, 0.047], 0.065, steel)
  tube(
    [
      [x + 0.067, 0.415, 0],
      [x + 0.091, 0.317, 0],
      [x + 0.064, 0.252, 0],
      [x, 0.245, 0],
      [x - 0.077, 0.257, 0],
      [x - 0.083, 0.306, 0],
    ],
    0.02,
    steel,
  )
  rod([x - 0.069, 0.412, 0], [x - 0.083, 0.304, 0], 0.013, silver)
  tube(
    [
      [x + 0.144, 0.489, 0],
      [x + 0.178, 0.597, 0.033],
      [x + 0.179, 0.78, 0.195],
      [x + 0.146, 0.881, 0.332],
    ],
    0.009,
    seal,
  )
  finish()
}
