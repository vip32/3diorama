import * as T from 'three'
import { airman, armyKit } from './uh1hCrew'
import { grid, section, workshop, type P } from './geometry'
import type { RestingHands } from './seatedBody'

// Forward-facing outer places on the folding bench. The lowest compressed
// part of the trousers is 6 mm below the hip datum, on the 1.129 m canvas.
const bench = 3.076,
  seatHeight = 1.135

// Glove pattern in mm. Keep each palm flat against the thigh, with the
// thumb inboard and the four fingertips draped over the rounded knee.
const hand: RestingHands['hand'] = (parts, kit, side, elbow, arm) => {
  const { mesh, tube } = workshop(parts)
  elbow.y += 41
  elbow.z = 218 * side
  const wrist = new T.Vector3(-232, 161, 162 * side)
  const palm = arm.palm.set(-279, 146, 132 * side)
  const rows = [
    // Forward, height, centre from midline, depth and half breadth.
    [228, 161, 163, 20, 25],
    [249, 156, 147, 22, 32],
    [279, 146, 132, 20, 42],
    [302, 142, 125, 15, 41],
    [314, 140, 123, 10, 34],
    [320, 139, 122, 2, 24],
  ]
  const glove = (u: number, v: number): P => {
    const x = 228 + u * 92
    const [y, z, depth, width] = section(rows, x)
    const angle = Math.PI * v
    return [-x, y + depth * Math.sin(angle), side * (z + width * Math.cos(angle))]
  }
  for (const sign of [-1, 1]) {
    mesh(
      grid(14, 10, (u, v) => [...glove(u, v * sign), 0.63 * u, 0.68 * v], side === sign),
      sign > 0 ? kit.edge : kit.glove,
    )
    tube(
      Array.from({ length: 15 }, (_, i) => glove(i / 14, sign > 0 ? 1 : 0)),
      0.84,
      kit.lining,
    )
  }
  const cap = new T.SphereGeometry(1, 10, 7)
  function finger(path: P[], radius: number) {
    const points = path.map(([x, y, z]): P => [-x, y, z * side])
    const digit = arm.digits.push(points.map((p) => new T.Vector3(...p))) - 1
    tube(points, radius, kit.glove).userData.digit = digit
    const tip = mesh(cap, kit.glove, points.at(-1))
    tip.scale.setScalar(radius)
    tip.userData.digit = digit
    const seam = points.map(([x, y, z]): P => [x, y + radius - 0.3, z])
    tube(seam, 0.82, kit.stitch).userData.digit = digit
  }
  for (const [i, length] of [381, 390, 384, 369].entries()) {
    const z = 94 + i * 19
    const r = 9.7 - 0.35 * i
    const tip = z - 7 + 3 * i
    const reach = (length - 362) ** 2 + Math.max(0, Math.abs(tip - 122) - 12) ** 2
    const top = 77 + Math.sqrt(49 ** 2 - reach)
    finger(
      [
        [298, 143, z + 2],
        [318, 141, z],
        [344, 138, z - 2],
        [0.5 * (350 + length), 135, 0.5 * (z + tip)],
        [length, top + r - 1, tip],
      ],
      r,
    )
  }
  finger(
    [
      [261, 151, 124],
      [275, 145, 105],
      [291, 136, 88],
      [306, 126, 76],
      [319, 118, 72],
    ],
    11,
  )
  return { wrist, palm: palm.clone() }
}

export function transitCrew(group: T.Group) {
  const kit = armyKit('uh1h')
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Crew chief' : 'Door gunner'
    const person = airman(group, kit, true, name, { hand, seatHeight })
    person.userData.bench = true
    person.position.set(bench, seatHeight, 0.692 * side)
    // Retain the same helmet jack and ceiling rail when the gunners move
    // to the bench. Route both leads along the seat back and clear of heads.
    const { tube, mesh, rod } = workshop(person)
    const at = (x: number, y: number, z: number): P => [x - bench, y - seatHeight, side * (z - 0.692)]
    tube(
      [
        [0.164, 0.164, 0.119],
        at(3.256, 1.387, 0.578),
        at(3.243, 1.551, 0.462),
        at(3.307, 1.853, 0.434),
        at(3.368, 2.005, 0.434),
      ],
      0.006,
      kit.rubber,
    ).name = 'Interphone extension'
    const path = new T.CatmullRomCurve3(
      [
        [0.168, 0.145, 0.101 * side] as P,
        at(3.253, 1.36, 0.858),
        at(3.247, 1.588, 0.89),
        at(3.291, 1.851, 0.9),
        at(3.315, 2.025, 0.9),
      ].map((p) => new T.Vector3(...p)),
    )
    mesh(
      grid(
        24,
        2,
        (u, v) => {
          const p = path.getPointAt(u)
          return [p.x, p.y, p.z + side * (v - 0.5) * 0.041, u, v]
        },
        side < 0,
      ),
      kit.web,
    ).name = 'Safety tether'
    rod(at(3.294, 2.025, 0.9), at(3.336, 2.025, 0.9), 0.021, kit.web).name = 'Tether loop'
  }
}
