import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { twill, zip, type Surface } from './crewUniform'
import type { FlightKit } from './flightKit'

const { PI } = Math
const curve = (points: P[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))

// The 921st's early green pressure garments. Following the VKK-4 pattern,
// entry is at the shoulders. The centre of the chest is sized by lacing.
export function pressureFront(parts: T.Group, k: FlightKit, chest: Surface) {
  const { mesh, tube, rod } = workshop(parts)
  const front = (u: number, mm: number, d = 0) =>
    chest(0.13 + 0.716 * u, 0.5 - (Math.sign(mm) * (Math.abs(mm) / 160) ** (1 / 0.84)) / (2 * PI), d)
  mesh(
    grid(32, 6, (u, v) => [...front(u, 25 * (2 * v - 1), 2), ...twill(k, 243 * u, 50 * v)], true),
    k.lining,
  )
  for (const s of [-1, 1]) {
    const rail = (u: number, v: number) => front(u, s * (10 + 14 * v), 5)
    mesh(
      grid(32, 3, (u, v) => [...rail(u, v), ...twill(k, 243 * u, 14 * v)], s > 0),
      k.cloth,
    )
    tube(
      Array.from({ length: 25 }, (_, i) => rail(i / 24, 0)),
      1.6,
      k.lining,
    )
    // Double pass through the tape. Each crossing spans just one pair
    // of loops, so the two cords can pass above and below one another.
    for (let i = 0; i < 16; i++) {
      const u = i / 16
      const a = front(u, s * 13, 6)
      const b = front(u + 1 / 16, -s * 13, 6)
      const p = front(u + 0.5 / 16, 0, 9 + s * 1.35)
      rod(a, p, 1.35, k.stitch, 1.35, 5)
      rod(p, b, 1.35, k.stitch, 1.35, 5)
    }
    zip(
      parts,
      k,
      115,
      (u, v, d) => chest(0.658 + 0.242 * u, 0.5 - s * (0.068 + 0.122 * u + v / 1150), 3 + d),
      s > 0,
    )
  }
}

// A pressure tube and closely spaced textile loops down each outside
// sleeve. Sew the loops to the same folded surface as the tube.
export function pressureSleeve(parts: T.Group, k: FlightKit, sleeve: Surface, flip: boolean) {
  const { mesh, tube } = workshop(parts)
  const panel = (u: number, v: number, d = 0) => {
    const h = Math.max(0, 1 - v * v)
    return sleeve(u, v, 2 + 12 * h * h + d)
  }
  mesh(
    grid(40, 12, (u, v) => [...panel(u, 2 * v - 1), ...twill(k, 203 * u, 49 * v)], flip),
    k.lining,
  )
  for (const sign of [-1, 1])
    tube(
      Array.from({ length: 25 }, (_, i) => panel(i / 24, sign * 0.91, 1)),
      1.6,
      k.cloth,
    )
  for (let i = 0; i < 14; i++) {
    mesh(
      grid(
        2,
        10,
        (u, v) => [...panel((i + 0.15 + 0.68 * u) / 14, 2 * v - 1, 1.7), ...twill(k, 10 * u, 49 * v)],
        flip,
      ),
      k.cloth,
    )
  }
}

// SK seat. Both shoulder straps and the leg returns meet the same
// central fitting. Seat slots are shared with the MiG cockpit in seat.ts.
export function sovietEquipment(parts: T.Group, k: FlightKit) {
  const start = parts.children.length
  const { mesh, tube, rod } = workshop(parts)
  for (const side of [-1, 1]) {
    const path = curve([
      [182, 346, 94 * side],
      [109, 337, 108 * side],
      [30, 326, 121 * side],
      [-46, 322, 118 * side],
      [-93, 297, 107 * side],
      [-126, 261, 94 * side],
      [-143, 219, 85 * side],
      [-150, 168, 65 * side],
      [-155, 138, 39 * side],
      [-156, 121, 15 * side],
    ])
    const length = path.getLength()
    const at = (u: number, mm: number, d = 0): P => {
      const t = path.getTangentAt(u)
      const n = t
        .clone()
        .cross(new T.Vector3(0, 0, 1))
        .normalize()
        .applyAxisAngle(t, -side * 0.33 * T.MathUtils.smoothstep(u, 0.13, 0.55))
      return path
        .getPointAt(u)
        .addScaledVector(n, d - 0.002 * mm * mm)
        .addScaledVector(n.clone().cross(t), mm)
        .toArray()
    }
    // A leather chafe patch under the slide runs over the shoulder.
    mesh(
      grid(23, 9, (u, v) => [
        ...at(0.21 + 0.5 * u, (v - 0.5) * 68, -5 - 4 * (2 * v - 1) ** 6),
        ...twill(k, 0.5 * length * u, 68 * v),
      ]),
      k.vest,
    )
    mesh(
      grid(51, 8, (u, v) => [...at(u, (v - 0.5) * 47), (length * u) / 276, v]),
      k.web,
    )
    for (const s of [-1, 1]) {
      tube(
        Array.from({ length: 36 }, (_, i) => at(i / 35, s * 22.8, -1)),
        1.55,
        k.web,
      )
      tube(
        Array.from({ length: 21 }, (_, i) => at(0.21 + (0.5 * i) / 20, s * 33, -9)),
        2.3,
        k.leather,
      )
    }
    // Stamped double slide with a returned end and a dark keeper.
    const slide = 0.517 + side * 0.015
    const lug = (x: number, y: number, d = 4) => at(slide + x / length, y, d)
    mesh(
      grid(12, 6, (u, v) => [...lug(-78 + 77 * u, (v - 0.5) * 45, 3 + u), 0.28 * u, v]),
      k.web,
    )
    for (const s of [-1, 1]) {
      rod(lug(-16, 26 * s), lug(16, 26 * s), 4.3, k.steel, 4.3, 9)
      rod(lug(16 * s, -26), lug(16 * s, 26), 3.7, k.steel, 3.7, 9)
    }
    rod(lug(0, -26), lug(0, 26), 4, k.steel, 4, 10)
    rod(lug(0, -22), lug(0, 22), 5.5, k.web, 5.5, 10)
    mesh(
      grid(3, 10, (u, v) => [
        ...lug(-67 + 17 * u, (v - 0.5) * 51, v === 0 || v === 1 ? -4 : 7),
        ...twill(k, 17 * u, 51 * v),
      ]),
      k.leather,
    )
    for (const v of [-16, 16]) rod(lug(-59, v, 6), lug(-59, v, 9), 3, k.brass, 3, 9)
    const returnPath = curve([
      [-151, 110, 15 * side],
      [-144, 82, 57 * side],
      [-119, 65, 112 * side],
      [-57, 46, 149 * side],
      [9, 49, 135 * side],
    ])
    mesh(
      grid(
        21,
        5,
        (u, v) => {
          const p = returnPath.getPointAt(u)
          const w = returnPath
            .getTangentAt(u)
            .cross(new T.Vector3(-side, 0, 0))
            .normalize()
          return [...p.addScaledVector(w, 43 * (0.5 - v)).toArray(), u, v]
        },
        side < 0,
      ),
      k.web,
    )
    rod([-156, 120, side * 10], [-156, 120, side * 39], 7, k.steel, 6, 12)
  }
  rod([-126, 119, 0], [-162, 119, 0], 34, k.dark, 32, 28)
  rod([-162, 119, 0], [-168, 119, 0], 29, k.steel, 26, 28)
  rod([-168, 119, 0], [-173, 119, 0], 18, k.dark, 17, 24)
  rod([-173, 106, -8], [-173, 133, 8], 5, k.steel, 5, 10)
  rod([-125, 93, 106], [-147, 91, 132], 18, k.rubber, 21, 18)
  rod([-147, 87, 132], [-147, 95, 132], 22, k.steel, 22, 18)
  for (const piece of parts.children.slice(start)) piece.userData.harness = true
}
