import * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import { isJet, type Cockpit, type FlightKit } from './flightKit'

const { sin, cos, PI, abs } = Math
const tau = 2 * PI
const power = (n: number, p: number) => Math.sign(n) * abs(n) ** p
const curve = (points: P[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))

// Millimetres in the seat frame. Place the fingers on the actual grips.
// Negative Z is the pilot's right hand. Gunner coordinates face aft.
function grip(service: Cockpit, rear: boolean, s: number): P {
  if (isJet(service)) return rear ? [-303, 173, 204 * s] : s < 0 ? [-287, 173, -32] : [-280, 180, 215]
  if (service === 'luftwaffe')
    return rear ? [-283, 264, 103 * s] : s < 0 ? [-223, 198, -29] : [-217, 201, 223]
  if (service === 'vvs') return rear ? [-288, 193, 103 * s] : s < 0 ? [-198, 224, -36] : [-205, 209, 221]
  if (service === 'bf110') return rear ? [-264, 242, 92 * s] : s < 0 ? [-231, 220, -22] : [-219, 211, 251]
  if (service === 'bf109') return s < 0 ? [-226, 196, -24] : [-196, 214, 196]
  if (service === 'fw190') return s < 0 ? [-234, 192, -26] : [-206, 212, 214]
  if (service === 'p38') return s < 0 ? [-245, 185, -123] : [-214, 218, 226]
  if (service === 'p51') return s < 0 ? [-246, 194, -24] : [-214, 218, 226]
  return s < 0 ? [-204, 227, -51] : [-178, 231, 211]
}

// A continuous, creased shoulder and sleeve, meeting a bent forearm. The
// shoulder patch and seams follow the same folds as the underlying cloth.
function sleeves(parts: T.Group, arms: T.Group, k: FlightKit, rear: boolean, s: number) {
  const { mesh, tube, rod } = workshop(arms)
  const upper = workshop(parts)
  const [x, y, z] = grip(k.cockpit, rear, s)
  const elbow = new T.Vector3(rear ? -34 : 4, 89 + 9 * s, 207 * s)
  const wrist = new T.Vector3(x + 49, y - 13, z + 9 * s)
  const rows = [
    [42, 23, 26],
    [66, 51, 48],
    [94, 64, 58],
    [127, 60, 55],
    [178, 70, 62],
    [215, 79, 67],
    [247, 84, 66],
    [273, 73, 56],
    [295, 52, 40],
    [307, 21, 17],
    [310, 2, 2],
  ]
  function shoulder(u: number, v: number, extra = 0): P {
    const h = 42 + 268 * u
    const [a, b] = section(rows, h)
    const t = tau * v
    const bunch = 0.62 + 0.38 * cos(u * 5.2)
    const wrinkle =
      bunch * (4.4 * sin(u * 49 + 2.7 * sin(t * 2 + u * 5) + s) + 2.5 * sin(88 * u - 3.1 * cos(t)))
    const d = extra + (1 - T.MathUtils.smoothstep(u, 0.91, 1)) * (wrinkle + 1.6 * sin(5 * t + 7 * u))
    const cx = T.MathUtils.lerp(elbow.x, 6, T.MathUtils.smoothstep(u, 0.12, 0.89))
    const cz = T.MathUtils.lerp(207, 163, u * u)
    return [cx + (a + d) * cos(t), h, s * (cz + (b + d) * sin(t))]
  }
  upper.mesh(
    grid(52, 36, (u, v) => [...shoulder(u, v), 1.3 * v, 1 - u], s < 0),
    k.cloth,
  )
  for (const v of [0.135, 0.39]) {
    const seam = Array.from({ length: 27 }, (_, i) => shoulder(0.095 + i * 0.033, v + 0.016 * sin(i / 8), 1))
    upper.tube(seam, 1.35, k.cloth)
  }
  if (k.badge) {
    // Conform the embroidered disc to the folds, including its outline.
    upper.mesh(
      grid(
        16,
        48,
        (r, t) => {
          const u = 0.5 + 0.486 * r * cos(tau * t),
            v = 0.5 + 0.486 * r * sin(tau * t)
          const point = shoulder(0.852 - v * 0.319, 0.25 + s * (0.5 - u) * 0.193, 2.4)
          return [...point, u, v]
        },
        true,
      ),
      k.badge,
    )
  }
  const bend = elbow.clone().lerp(wrist, 0.42)
  bend.y -= 13
  bend.z += s * 13
  const arm = new T.CatmullRomCurve3([elbow, bend, wrist])
  const frames = arm.computeFrenetFrames(36, false)
  mesh(
    grid(
      36,
      24,
      (u, v) => {
        u *= 0.88
        const i = Math.round(36 * u),
          t = tau * v
        const r =
          56 -
          19 * u -
          16 * T.MathUtils.smoothstep(u, 0.68, 0.84) +
          4 * sin(9 * u) +
          5.5 * sin(33 * u + 2 * sin(t + u * 4)) +
          2.7 * sin(62 * u - 3 * cos(t))
        const p = arm
          .getPointAt(u)
          .addScaledVector(frames.normals[i], r * cos(t))
          .addScaledVector(frames.binormals[i], r * sin(t) * 0.91)
        return [p.x, p.y, p.z, u, v]
      },
      true,
    ),
    k.cloth,
  )
  const at = (u: number): P => arm.getPointAt(u).toArray()
  rod(at(0.77), at(1), 48, k.glove, 30, 24)
  rod(at(0.83), at(0.875), 46, k.edge, 44, 24)
  // Leather wrapped around the palm, a thumb and four hooked fingers.
  const hand = new T.SphereGeometry(1, 14, 10)
  mesh(hand, k.glove, [x + 27, y - 4, z + 14 * s]).scale.set(38, 40, 22)
  function finger(joints: P[], radius: number) {
    tube(joints, radius, k.glove)
    mesh(hand, k.glove, joints.at(-1)!).scale.setScalar(radius)
  }
  for (let i = 0; i < 4; i++) {
    const h = y + 26 - i * 17
    const a = 1.8 * Math.abs(i - 1)
    finger(
      [
        [x + 25, h - 4, z + s * 20],
        [x + a, h, z + 25 * s],
        [x - 20 + a, h, z + 15 * s],
        [x - 20 + a, h - 2, z - 6 * s],
        [x - 10 + a, h - 5, z - 15 * s],
      ],
      9.5 - i * 0.45,
    )
  }
  finger(
    [
      [x + 34, y + 1, z + 6 * s],
      [x + 22, y + 22, z - 13 * s],
      [x + 5, y + 20, z - 21 * s],
      [x - 3, y + 10, z - 21 * s],
    ],
    11.6,
  )
}

export function flightSuit(parts: T.Group, arms: T.Group, k: FlightKit, rear: boolean) {
  const { mesh, rod, tube } = workshop(parts)
  const raf = k.service === 'raf',
    winter = k.service === 'luftwaffe',
    jet = isJet(k.service)
  function loft(rows: number[][], mat: T.Material, fold: number) {
    mesh(
      grid(36, 48, (u, v) => {
        const h = T.MathUtils.lerp(rows[0][0], rows.at(-1)![0], u)
        const [a, b, r] = section(rows, h)
        const t = tau * v
        const d =
          fold *
          (sin(u * 32 + 4 * cos(t * 2 + 1.8 * u)) +
            0.53 * sin(u * 51 - 3 * sin(t - 0.8)) +
            0.6 * cos(9 * t + 4 * u))
        return [
          (a + b) * 0.5 + ((b - a) * 0.5 + d) * power(cos(t), 0.84),
          h,
          (r + d) * power(sin(t), 0.84),
          v,
          u,
        ]
      }),
      mat,
    )
  }
  loft(
    [
      [22, -111, 117, 155],
      [138, -132, 135, 171],
      [217, -136, 130, 185],
      [274, -107, 123, 192],
      [306, -86, 107, 148],
      [329, -69, 95, 91],
      [345, -64, 73, 60],
    ],
    k.cloth,
    3.8,
  )
  loft(
    [
      [284, -65, 86, 80],
      [336, -76, 78, 78],
      [380, -79, 61, 65],
      [421, -61, 62, 60],
    ],
    k.skin,
    0.6,
  )
  // Raised collar, woollen roll on the winter crew and a folded neck cloth.
  loft(
    [
      [298, -94, 103, 103],
      [332, -95, 112, 106],
      [351, -92, 102, 100],
      [366, -87, 94, 93],
      [winter ? 387 : 373, -82, 80, 83],
    ],
    k.lining,
    winter ? 4.7 : 2.9,
  )
  rod([-115, 79, 0], [-155, 79, 0], 36, k.dark, 34, 32)
  rod([-155, 79, 0], [-162, 79, 0], 25, k.steel, 24, 32)
  rod([-162, 79, 0], [-164, 79, 0], 17, k.dark, 17, 28)
  for (const s of [-1, 1]) {
    sleeves(parts, arms, k, rear, s)
    // A continuous padded stole curves over the shoulder and down the chest.
    // Soviet-trained crews wear a much narrower turned-down collar.
    const padded = raf || k.service === 'usaf' || k.lifeVest
    const path = curve([
      [106, 325, -6 * s],
      [83, 333, 76 * s],
      [-6, 333, 103 * s],
      [-98, 290, 92 * s],
      [-132, 213, 81 * s],
      [-138, 119, 62 * s],
      [-89, 59, 53 * s],
    ])

    const panel = (u: number, v: number, offset = 0): P => {
      const t = tau * v
      const p = path.getPointAt(u)
      const w = T.MathUtils.smoothstep(u, 0.15, 0.8)
      const ripple = 2.3 * sin(33 * u + 3 * sin(3 * t)) + 1.8 * sin(64 * u - 2.7 * cos(t))
      const a = (padded ? 33 : 24) + w * (padded ? 19 : 3) + ripple + offset
      const b = (padded ? 27 : 16) + ripple + offset
      // Orient the pad's broad face along the chest, with the smaller
      // dimension normal to the body on both sides of the collar.
      const tangent = path.getTangentAt(u)
      const normal = new T.Vector3().crossVectors(tangent, new T.Vector3(0, 0, 1))
      normal.lerp(new T.Vector3(0, 1, 0), 1 - T.MathUtils.smoothstep(u, 0.12, 0.37)).normalize()
      const across = new T.Vector3().crossVectors(tangent, normal).normalize()
      return p
        .addScaledVector(across, a * power(cos(t), 0.68))
        .addScaledVector(normal, -b * power(sin(t), 0.68))
        .toArray()
    }
    mesh(
      grid(40, 24, (u, v) => [...panel(u, v), u, v], true),
      k.vest,
    )
    for (const v of [0.018, 0.487])
      tube(
        Array.from({ length: 40 }, (_, i) => panel(i / 40, v, 0.6)),
        1.6,
        k.vest,
      )
    // The selvedges and metal adjuster follow the bend of the webbing.
    const belt = curve([
      [raf ? 211 : jet ? 197 : 166, 331, 94 * s],
      [104, 347, 116 * s],
      [28, padded ? 354 : 337, 127 * s],
      [-41, padded ? 342 : 324, 129 * s],
      [-103, padded ? 319 : 293, 126 * s],
      [-139, padded ? 277 : 252, 120 * s],
      [-165, 205, 98 * s],
      [-167, 131, 72 * s],
      [-139, 75, 29 * s],
      [-95, 58, 18 * s],
    ])
    const ribbon = (u: number, v: number, thickness: number): P => {
      const point = belt.getPointAt(u),
        tangent = belt.getTangentAt(u)
      const across = new T.Vector3(0, 0, 1)
      const normal = new T.Vector3().crossVectors(tangent, across).normalize()
      across.crossVectors(normal, tangent)
      return point
        .addScaledVector(across, v)
        .addScaledVector(normal, thickness + 1.8 * cos((v * PI) / 54))
        .toArray()
    }
    mesh(
      grid(44, 8, (u, v) => [...ribbon(u, (v - 0.5) * 51, 0), u, v]),
      k.web,
    )
    for (const edge of [-25, 25])
      tube(
        Array.from({ length: 27 }, (_, i) => ribbon(i / 26, edge, -0.5)),
        1.45,
        k.web,
      )
    const mid = 0.405 + 0.031 * s
    for (const i of [-1, 1]) {
      const u = mid + i * 0.029
      rod(ribbon(u, -29, 3), ribbon(u, 29, 3), 3.7, k.steel, 3.7, 10)
      rod(ribbon(mid - 0.03, 28 * i, 3), ribbon(mid + 0.03, 28 * i, 3), 3.3, k.steel, 3.3, 10)
    }
    rod(ribbon(mid, -28, 3), ribbon(mid, 28, 3), 4, k.steel, 4, 12)
    rod(ribbon(mid, -22, 3), ribbon(mid, 22, 3), 5, k.web, 5, 12)
    for (const u of [0.512, 0.565, 0.618]) {
      rod(ribbon(u, 0, -1), ribbon(u, 0, 2.7), 5.7, k.brass, 5.7, 14)
      rod(ribbon(u, 0, 2.7), ribbon(u, 0, 3.3), 3.3, k.dark, 3.3, 12)
    }
    if (raf && s === 1) {
      tube(
        [
          [-112, 282, 81],
          [-152, 265, 90],
          [-172, 237, 85],
          [-172, 189, 78],
        ],
        6.5,
        k.rubber,
      )
      rod([-172, 202, 79], [-171, 181, 77], 9, k.brass, 8)
    }
  }
}
