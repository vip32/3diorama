import * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import { fittedSleeve, flightCollar, shirtFront, sleevePocket, twill } from './crewUniform'
import { isJet, type FlightKit } from './flightKit'
import { helicopterCrew, type CrewStation } from './crew'
import { armyEquipment } from './armyAircrew'
import { jetEquipment } from './jetAircrew'
import { navyEquipment } from './navyAircrew'
import { sovietEquipment, pressureSleeve, pressureFront } from './sovietAircrew'

const { sin, cos, PI, abs } = Math
const tau = 2 * PI
const power = (n: number, p: number) => Math.sign(n) * abs(n) ** p
const curve = (points: P[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))

// RAF 22C/55, 1932 pattern. The linen fronts join the kapok rolls under
// the Sutton harness. The oral inflation tube stows on the left breast.
function hurricaneWaistcoat(parts: T.Group, kit: FlightKit) {
  const { mesh, rod, tube, block } = workshop(parts)
  const bone = kit.helmet.clone()
  bone.name = 'Bone waistcoat buttons'
  bone.color.set('#c7b998')
  const outline = [
    [95, -145, 79],
    [150, -150, 101],
    [217, -147, 118],
    [250, -135, 123],
    [299, -99, 135],
  ]
  function front(y: number, z: number, offset = 0): P {
    const [x, width] = section(outline, y)
    return [x - offset + 13 * (z / width) ** 2 + 1.4 * sin(y * 0.18 + z * 0.055), y, z]
  }
  for (const s of [-1, 1]) {
    const seam = (y: number) => -7 + 0.015 * Math.max(0, y - 225) ** 2
    mesh(
      grid(
        26,
        12,
        (u, v) => {
          const y = 95 + 204 * u
          const z = s * T.MathUtils.lerp(seam(y), section(outline, y)[1], v)
          return [...front(y, z, s === 1 ? 2 : 0), ...twill(kit, y, z)]
        },
        s > 0,
      ),
      kit.vest,
    )
    tube(
      Array.from({ length: 24 }, (_, i): P => {
        const y = 95 + (204 * i) / 23
        return front(y, s * seam(y), s === 1 ? 2 : 0)
      }),
      1.5,
      kit.vest,
    )
  }
  for (const y of [122, 175, 226]) {
    rod(front(y, 0, 1), front(y, 0, 5), 8, bone, 7, 18)
    for (const z of [-2, 2]) rod(front(y, z, 5), front(y, z, 5.6), 1, kit.dark, 1, 6)
  }
  for (const y of [146, 201]) {
    mesh(
      grid(4, 20, (u, v) => [...front(y + 13 * u, 156 * v - 78, 5), u, v]),
      kit.web,
    )
    block(front(y + 6, 21, 6), [4, 19, 17], kit.brass, 1)
    block(front(y + 6, 21, 8), [2, 12, 10], kit.web, 1)
  }
  tube(
    [
      [-109, 285, 79],
      [-151, 249, 61],
      [-166, 216, 49],
      [-163, 180, 38],
    ],
    6,
    kit.rubber,
  )
  block([-160, 213, 50], [15, 49, 22], kit.vest, 5).rotation.x = 0.25
  rod([-163, 185, 39], [-163, 170, 35], 7, kit.brass, 6)
  rod([-163, 171, 35], [-164, 164, 33], 7, kit.rubber, 7)
}

// A fitted glove can solve its wrist from the actual control and elbow.
type FitHand = (side: number, elbow: T.Vector3) => { wrist: T.Vector3; palm: T.Vector3 }

// A continuous, creased shoulder and sleeve, meeting a bent forearm. The
// shoulder patch and seams follow the same folds as the underlying cloth.
function sleeves(parts: T.Group, arms: T.Group, k: FlightKit, rear: boolean, s: number, fit: FitHand) {
  const upper = workshop(parts)
  const elbow = new T.Vector3(rear ? -34 : 4, 89 + 9 * s, 207 * s)
  const { wrist, palm } = fit(s, elbow)
  const fullness = k.service === 'vpaf' ? 0.53 : 1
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
    const d =
      extra + fullness * (1 - T.MathUtils.smoothstep(u, 0.91, 1)) * (wrinkle + 1.6 * sin(5 * t + 7 * u))
    const cx = T.MathUtils.lerp(elbow.x, 6, T.MathUtils.smoothstep(u, 0.12, 0.89))
    const cz = T.MathUtils.lerp(207, 163, u * u)
    return [cx + (a + d) * cos(t), h, s * (cz + (b + d) * sin(t))]
  }
  upper.mesh(
    grid(52, 36, (u, v) => [...shoulder(u, v), ...twill(k, 392 * v, 307 * u)], s < 0),
    k.cloth,
  )
  for (const v of [0.135, 0.39]) {
    const seam = Array.from({ length: 27 }, (_, i) => shoulder(0.095 + i * 0.033, v + 0.016 * sin(i / 8), 1))
    upper.tube(seam, 1.35, k.cloth)
  }
  if (k.service === 'usaf' && s > 0) sleevePocket(parts, k, shoulder)
  if (k.service === 'vpaf')
    pressureSleeve(
      parts,
      k,
      (u, v, d) => shoulder(0.124 + 0.772 * u, 0.215 + 0.022 * sin(u * 3.1) + 0.059 * v, d),
      s < 0,
    )
  if (k.badge && s < 0) {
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
  fittedSleeve(
    arms,
    k,
    arm,
    s,
    palm,
    k.service === 'vpaf' ? (panel) => pressureSleeve(arms, k, panel, true) : undefined,
  )
}

export function flightSuit(
  parts: T.Group,
  arms: T.Group,
  k: FlightKit,
  rear: boolean,
  station: CrewStation,
  fit: FitHand,
) {
  const { mesh, rod, tube } = workshop(parts)
  const raf = k.service === 'raf',
    winter = k.service === 'luftwaffe'
  function loft(rows: number[][], mat: T.Material, fold: number) {
    const point = (u: number, v: number, rise = 0): P => {
      const h = T.MathUtils.lerp(rows[0][0], rows.at(-1)![0], u)
      const [a, b, r] = section(rows, h)
      const t = tau * v
      const d =
        rise +
        fold *
          (sin(u * 32 + 4 * cos(t * 2 + 1.8 * u)) +
            0.53 * sin(u * 51 - 3 * sin(t - 0.8)) +
            0.6 * cos(9 * t + 4 * u))
      return [(a + b) * 0.5 + ((b - a) * 0.5 + d) * power(cos(t), 0.84), h, (r + d) * power(sin(t), 0.84)]
    }
    const shirt = mat === k.cloth
    mesh(
      grid(36, 48, (u, v) =>
        shirt ? [...point(u, v), ...twill(k, 980 * v, 374 * u)] : [...point(u, v), v, u],
      ),
      mat,
    )
    if (shirt && k.service === 'usaf') shirtFront(parts, k, point)
    if (shirt && k.service === 'vpaf') pressureFront(parts, k, point)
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
    k.service === 'vpaf' ? 1.8 : 3.8,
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
  function dressArm(s: number) {
    const start = parts.children.length
    sleeves(parts, arms, k, rear, s, fit)
    // Keep shoulder panels and their fittings on the same weights.
    for (const piece of parts.children.slice(start)) piece.userData.upperSleeve = true
  }
  if (isJet(k.service)) {
    for (const side of [-1, 1]) dressArm(side)
    flightCollar(parts, k)
    if (helicopterCrew(k.aircraft)) armyEquipment(parts, k, station)
    else if (k.service === 'vpaf') sovietEquipment(parts, k)
    else if (k.aircraft === 'f8e' || k.aircraft === 'a1h') navyEquipment(parts, k)
    else jetEquipment(parts, k, rear)
    return
  }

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
  const earlyRAF = k.aircraft === 'hurricane'
  if (earlyRAF) hurricaneWaistcoat(parts, k)
  for (const s of [-1, 1]) {
    dressArm(s)
    // A continuous padded stole curves over the shoulder and down the chest.
    const padded = raf || k.lifeVest
    // Pad and webbing share a centreline from the seat back to the lap.
    const path = curve([
      [113, 215, 110 * s],
      [98, 287, 135 * s],
      [53, 314, 141 * s],
      [-17, 319, 140 * s],
      [-86, 302, 129 * s],
      [-130, 248, 108 * s],
      [-145, 171, 86 * s],
      [-142, 116, 64 * s],
      [-113, 74, 35 * s],
    ])
    const panel = (u: number, v: number, offset = 0): P => {
      const t = tau * v
      const p = path.getPointAt(u)
      const w = T.MathUtils.smoothstep(u, 0.15, 0.8)
      // Tension flattens the folds under the shoulder straps.
      const compression = 1 - 0.92 * T.MathUtils.smoothstep(-sin(t), 0.4, 0.79)
      const ripple = compression * (2.3 * sin(33 * u + 3 * sin(3 * t)) + 1.8 * sin(64 * u - 2.7 * cos(t)))
      const a = (padded ? 42 + w * 7 : 31 + w * 3) + ripple + offset
      const b = (padded ? 27 : 16) + ripple + offset
      // Orient the pad's broad face along the chest, with the smaller
      // dimension normal to the body on both sides of the collar.
      const tangent = path.getTangentAt(u)
      const normal = new T.Vector3().crossVectors(tangent, new T.Vector3(0, 0, 1))
      normal.normalize()
      const across = new T.Vector3().crossVectors(tangent, normal).normalize()
      return p
        .addScaledVector(across, a * power(cos(t), 0.68))
        .addScaledVector(normal, -b * power(sin(t), 0.68))
        .toArray()
    }
    mesh(
      grid(40, 24, (u, v) => [...panel(u, v), ...twill(k, path.getLength() * u, 243 * v)], true),
      k.vest,
    )
    for (const v of [0.018, 0.487])
      tube(
        Array.from({ length: 40 }, (_, i) => panel(i / 40, v, 0.6)),
        1.6,
        k.vest,
      )
    // The selvedges and metal adjuster follow the bend of the webbing.
    const belt = path
    const ribbon = (u: number, v: number, thickness: number): P => {
      const point = belt.getPointAt(u),
        tangent = belt.getTangentAt(u)
      const across = new T.Vector3(0, 0, 1)
      const normal = new T.Vector3().crossVectors(tangent, across).normalize()
      across.crossVectors(normal, tangent)
      const crown = (padded ? 29.8 : 18.8) - 0.001 * v * v
      const buckle = 9 * s * T.MathUtils.smoothstep(u, 0.8, 1)
      return point
        .addScaledVector(across, v - buckle)
        .addScaledVector(normal, thickness + crown)
        .toArray()
    }
    mesh(
      grid(44, 8, (u, v) => [...ribbon(u, (v - 0.5) * 51, 0), (u * belt.getLength()) / 276, v]),
      k.web,
    )
    const stitches = 44
    for (const edge of [-25, 25])
      tube(
        Array.from({ length: stitches + 1 }, (_, i) => ribbon(i / stitches, edge, -0.5)),
        1.45,
        k.web,
      )
    const mid = 0.5 + 0.022 * s
    for (const i of [-1, 1]) {
      const u = mid + i * 0.029
      rod(ribbon(u, -29, 3), ribbon(u, 29, 3), 3.7, k.steel, 3.7, 10)
      rod(ribbon(mid - 0.03, 28 * i, 3), ribbon(mid + 0.03, 28 * i, 3), 3.3, k.steel, 3.3, 10)
    }
    rod(ribbon(mid, -28, 3), ribbon(mid, 28, 3), 4, k.steel, 4, 12)
    rod(ribbon(mid, -22, 3), ribbon(mid, 22, 3), 5, k.web, 5, 12)
    for (const u of [0.613, 0.666, 0.719]) {
      rod(ribbon(u, 0, -1), ribbon(u, 0, 2.7), 5.7, k.brass, 5.7, 14)
      rod(ribbon(u, 0, 2.7), ribbon(u, 0, 3.3), 3.3, k.dark, 3.3, 12)
    }
    if (raf && !earlyRAF && s === 1) {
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
