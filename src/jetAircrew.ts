import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import { twill, type Surface } from './crewUniform'
import type { FlightKit } from './flightKit'

// The outside face is the datum for both the cloth and its hardware.
// Roll the shoulder tape outwards as it rounds the side of the chest.
function track(points: P[], side: number, tilt = 1) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, side ? side * z : z)))
  const axis = side ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0)
  const length = path.getLength()
  const at: Surface = (u, across, lift) => {
    const p = path.getPointAt(u)
    const t = path.getTangentAt(u)
    const roll =
      side *
      tilt *
      (0.18 + 0.32 * T.MathUtils.smoothstep(-p.x, 40, 130)) *
      (1 - T.MathUtils.smoothstep(p.x, 85, 145))
    const n = new T.Vector3().crossVectors(t, axis).normalize().applyAxisAngle(t, -roll)
    const w = new T.Vector3().crossVectors(n, t)
    return p.addScaledVector(w, across).addScaledVector(n, lift).toArray()
  }
  return { at, length }
}

// USAF T.O. 1F-4C-1, fig 1-24. The Phantom's risers clip to a
// vest-like integrated harness. The Republic and Northrop seats take
// separate shoulder restraints over the pilot's back parachute harness.
export function jetEquipment(parts: T.Group, k: FlightKit, rear: boolean) {
  const phantom = k.aircraft === 'f4'
  const thud = k.aircraft === 'f105d'
  const start = parts.children.length
  const { mesh, rod, tube } = workshop(parts)

  // Fold the selvedges under the tape. A separate dark return is visible
  // under the woven face when looking across the shoulder at canopy level.
  function tape(path: ReturnType<typeof track>, width: number, material: T.Material, height = 0) {
    const { at, length } = path
    const n = Math.ceil(length / 10)
    const web = material === k.web
    const p: Surface = (u, v, d) =>
      at(u, v, height * T.MathUtils.smoothstep(u, 0, 0.2) + d - 1.4 * ((2 * v) / width) ** 2)
    mesh(
      grid(n, 6, (u, v) => [
        ...p(u, width * (v - 0.5), 0),
        ...(web ? ([(u * length) / 276, v] as const) : twill(k, length * u, width * v)),
      ]),
      material,
    )
    const turn = [
      [-0.5, 0],
      [-0.52, -2],
      [-0.49, -4],
      [0, -4],
      [0.49, -4],
      [0.52, -2],
      [0.5, 0],
    ]
    mesh(
      grid(
        n,
        6,
        (u, v) => {
          const [a, b] = turn[Math.round(v * 6)]
          // Both faces of a seat strap must follow the reel when leaning.
          return [
            ...p(u, a * width, b),
            ...(web ? ([(u * length) / 276, v * 0.04] as const) : twill(k, length * u, v * width)),
          ]
        },
        true,
      ),
      web ? k.web : k.lining,
    )
    // Fit hardware in millimetres along the tape, independent of its length.
    return (centre: number): Surface =>
      (d, v, rise) =>
        p(centre + d / length, v, rise)
  }

  // A clamped roller, free end tucked back through the frame, and the
  // short keeper band around the double thickness of webbing.
  function adjuster(p: Surface, half: number) {
    for (const sign of [-1, 1]) {
      const edge = (half + 3) * sign
      rod(p(-15, edge, 4), p(15, edge, 4), 3.1, k.steel, 3.1, 8)
      rod(p(15 * sign, -half - 3, 4), p(15 * sign, half + 3, 4), 3.2, k.steel, 3.2, 8)
    }
    rod(p(0, -half - 3, 4), p(0, half + 3, 4), 4, k.steel, 4, 10)
    rod(p(0, -half + 2, 4), p(0, half - 2, 4), 5, k.vest, 5, 10)
    mesh(
      grid(8, 6, (u, v) => [
        ...p(1 + u * 52, (v - 0.5) * half * 1.86, 2.4 + 6 * Math.exp(-10 * u)),
        u * 0.19,
        v,
      ]),
      k.web,
    )
    mesh(
      grid(5, 8, (u, v) => [
        ...p(
          31 + u * 13,
          (v - 0.5) * (2 * half + 4),
          4.8 + 1.6 * Math.sin(u * Math.PI) - 6 * (2 * v - 1) ** 8,
        ),
        ...twill(k, 13 * u, 2 * half * v),
      ]),
      k.lining,
    )
  }

  // The reinforced return on the riser is box-stitched just above the
  // release. Keep the seams on the bent tape all the way over the shoulder.
  function reinforcement(p: Surface) {
    function stitch(row: P[]) {
      mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(row.map((point) => new T.Vector3(...point))),
          row.length,
          0.65,
          5,
        ),
        k.stitch,
      )
    }
    const seam = (a: number, b: number) => {
      const points = Array.from({ length: 8 }, (_, i) => p(-84 + (46 * i) / 7, a + ((b - a) * i) / 7, 0.8))
      stitch(points)
    }
    for (const sign of [-1, 1]) {
      seam(16 * sign, -16 * sign)
      seam(16 * sign, 16 * sign)
      const d = -61 + 23 * sign
      stitch([-16, -8, 0, 8, 16].map((v) => p(d, v, 0.8)))
    }
  }

  // Canopy release. The hinged cover stands proud of its backing plate.
  // Leave the opening for the upper link visible between the two ears.
  function release(p: Surface) {
    function plate(d: number, w: number, h: number, lift: number, m: T.Material) {
      // Rolled, radiused edges on a stamped cover. The centre of each
      // end is buried in the metal backing or hinge.
      mesh(
        grid(8, 10, (u, v) => {
          const x = 2 * u - 1,
            y = 2 * v - 1
          const round = 1 - 0.12 * x ** 8
          return [...p(d + (x * h) / 2, (y * round * w) / 2, lift - 3 * (x ** 8 + y ** 10)), u, v]
        }),
        m,
      )
    }
    plate(2, 53, 49, 4, k.dark)
    plate(6, 45, 36, 9, k.steel)
    plate(5, 37, 26, 10, phantom ? k.dark : k.lining)
    for (const sign of [-1, 1]) {
      rod(p(-28, 21 * sign, 3), p(-9, 21 * sign, 4), 3.3, k.steel, 3.3, 9)
      rod(p(6, sign * 14, 9), p(6, sign * 14, 11), 2.3, k.steel, 2.3, 8)
    }
    rod(p(-28, -22, 3), p(-28, 22, 3), 3.5, k.steel, 3.5, 10)
    rod(p(23, -22, 4), p(23, 22, 4), 4.6, k.steel, 4.6, 10)
    rod(p(23, -13, 4), p(23, 13, 4), 5.2, k.dark, 5.2, 10)
    rod(p(-9, -16, 10), p(-9, 16, 10), 2.6, k.steel, 2.6, 9)
  }

  // The quilted backing widens into the integrated vest below the
  // Phantom's shoulders. A narrower chafe pad sits under the back rig.
  function backing(path: ReturnType<typeof track>, side: number) {
    const { at, length } = path
    const width = phantom ? 48 : thud ? 41 : 31
    const depth = phantom ? 19 : thud ? 15 : 10
    const cloth: Surface = (u, v, lift) => {
      const t = 2 * Math.PI * v
      const x = Math.cos(t),
        y = Math.sin(t)
      const w =
        width +
        (phantom ? 13 : 1) * T.MathUtils.smoothstep(u, 0.34, 0.77) -
        (width - 25) * T.MathUtils.smoothstep(u, 0.81, 1)
      const wrinkle = (1 + y) * (1.3 * Math.sin(u * 48 + 3 * x + side) + 0.7 * Math.cos(u * 78 - x * 4))
      const rounded = (n: number) => Math.sign(n) * Math.abs(n) ** 0.57
      return at(u, (w + lift + wrinkle) * rounded(x), -depth - (depth + lift + wrinkle) * rounded(y))
    }
    mesh(
      grid(52, 24, (u, v) => [...cloth(u, v, 0), ...twill(k, length * u, (width + depth) * 3.6 * v)]),
      phantom || thud ? k.vest : k.lining,
    )
    for (const edge of [0.55, 0.95]) {
      const binding = Array.from({ length: 34 }, (_, i) => cloth(i / 33, edge, 0.5))
      tube(binding, 2.4, phantom || thud ? k.lining : k.vest)
    }
  }

  // The forward edges of the Thud's underarm flotation packs project
  // beside the parachute webbing. Tuck both ends under the arm.
  // Reference arrangement: Library of Congress JPAC case 1146, pic 5.
  function pack(side: number) {
    const { at } = track(
      [
        [-55, 232, 159],
        [-101, 202, 157],
        [-108, 153, 148],
        [-98, 111, 146],
        [-53, 85, 152],
      ],
      side,
    )
    function face(u: number, v: number, lift = 0) {
      const crown = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
      return at(u, (v - 0.5) * 66, lift + 18 * crown + 1.6 * Math.sin(28 * u + 3 * v) - 21 * (2 * v - 1) ** 6)
    }
    mesh(
      grid(22, 16, (u, v) => [...face(u, v), ...twill(k, 159 * u, 67 * v)]),
      k.vest,
    )
    for (const edge of [0, 1]) {
      tube(
        Array.from({ length: 16 }, (_, i) => face(i / 15, edge)),
        1.9,
        k.lining,
      )
    }
    const flap = (u: number, v: number) => face(0.18 + u * (0.21 + 0.05 * Math.sin(Math.PI * v)), v, 3.8 - u)
    mesh(
      grid(7, 12, (u, v) => [...flap(u, v), ...twill(k, 46 * u, 67 * v)]),
      k.lining,
    )
    tube(
      Array.from({ length: 10 }, (_, i) => flap(1, i / 9)),
      1.25,
      k.vest,
    )
    rod(face(0.37, 0.5, 2), face(0.37, 0.5, 5), 4.6, k.brass, 4.6, 10)
    rod(face(0.37, 0.5, 5), face(0.37, 0.5, 5.7), 2.6, k.dark, 2.6, 10)
  }

  // Sternum strap, with an off-centre metal slide. Keep it below the
  // riser hardware and underneath the independent inertia-reel straps.
  const chest = phantom ? (rear ? 178 : 192) : thud ? 186 : 165
  const strap = track(
    [
      [-112, chest + 6, -119],
      [-141, chest + 3, -83],
      [-155, chest, -38],
      [-157, chest - 2, 0],
      [-155, chest - 3, 35],
      [-141, chest - 2, 83],
      [-112, chest + 2, 119],
    ],
    0,
  )
  const cross = tape(strap, phantom ? 39 : 32, phantom ? k.web : k.vest)
  const latch = cross(phantom ? 0.48 : 0.5)
  const span = phantom ? 22 : 19
  for (const s of [-1, 1]) {
    rod(latch(-13, span * s, 3), latch(13, span * s, 3), 2.8, k.steel, 2.8, 8)
    rod(latch(13 * s, -span, 3), latch(13 * s, span, 3), 2.8, k.steel, 2.8, 8)
  }
  rod(latch(0, -span, 5), latch(0, span, 5), 3.7, k.dark, 3.7, 9)

  for (const side of [-1, 1]) {
    const spread = phantom ? (rear ? 4 : -3) : thud ? 14 : 11
    const y = phantom ? (rear ? 331 : 336) : thud ? 332 : 324
    const front: P[] = [
      [-5, y, 132 + spread],
      [-68, y - 16, 124 + spread],
      [phantom ? -117 : -107, 282, (phantom ? 109 : 115) + spread],
      [phantom ? -145 : -135, 226, (phantom ? 101 : 107) + spread],
      [phantom ? -146 : -140, 177, 96 + spread],
      [-128, 116, 100 + spread],
      [-93, 73, 101 + spread],
      [-47, 54, 92],
    ]
    const outer = track([[76, 222, 84], [112, 282, 121 + spread], [68, y - 11, 132 + spread], ...front], side)
    backing(outer, side)
    // Only the seat restraint comes off the bar. The vest and back
    // parachute lift webs stay with the torso as the pilot leans.
    const support = phantom
      ? track([[182, 346, 94], [111, y + 3, 113], [62, y + 1, 128 + spread], ...front], side)
      : outer
    const riser = tape(support, phantom ? 49 : 45, phantom ? k.web : k.vest, 5)
    const connector = riser((phantom ? (rear ? 0.56 : 0.52) : thud ? 0.57 : 0.53) + 0.008 * side)
    release(connector)
    reinforcement(connector)
    if (phantom) {
      // The lap belt is separate from the kit connections at each hip.
      adjuster(riser((rear ? 0.727 : 0.69) + 0.01 * side), 24)
    } else {
      if (thud) pack(side)
      const inner = track(
        [
          thud ? [151, 362, 128] : [183, 346, 94],
          [104, thud ? 352 : 341, thud ? 119 : 103],
          [43, y + 14, 111],
          [-24, y + 15, 110],
          [-90, y + 3, 92],
          [-141, 278, 70],
          [-163, 226, 58],
          [-165, 164, 50],
          [-163, 109, 33],
          [-154, 72, 23],
        ],
        side,
        0.38,
      )
      const seat = tape(inner, thud ? 47 : 43, k.web)
      adjuster(seat((thud ? 0.51 : 0.66) + side * 0.012), thud ? 23.5 : 21.5)
      // Manual parachute ripcord handle in the left main lift web.
      if (side > 0) {
        const p = riser(0.665)
        tube(
          [p(-21, 2, 1), p(-18, -16, 11), p(-11, -22, 14), p(11, -22, 14), p(18, -16, 11), p(21, 2, 1)],
          3.3,
          k.steel,
        )
        rod(p(-22, 2, 3), p(22, 2, 3), 5.4, k.lining, 5.4, 10)
      }
    }
  }

  // The Northrop and Republic shoulder loops are captured on the
  // lap-belt link. Offset its lever to the left of the control stick.
  const waist = track(
    [
      [-8, 67, -150],
      [-78, 68, -147],
      [-133, 71, -105],
      [-155, 73, -59],
      [-157, 73, 0],
      [-155, 73, 59],
      [-133, 71, 105],
      [-78, 68, 147],
      [-8, 67, 150],
    ],
    0,
  )
  const belt = tape(waist, 53, k.web)
  const link = belt(0.5)
  if (!phantom) {
    rod(link(-54, 0, 9), link(54, 0, 9), 5, k.steel, 5, 10)
    for (const s of [-1, 1]) {
      mesh(
        grid(12, 6, (u, v) => {
          const t = Math.PI * u
          return [...link(24 * s + (v - 0.5) * 43, -8 * Math.sin(t), 9 + 8 * Math.cos(t)), u * 0.095, v]
        }),
        k.web,
      )
      mesh(
        grid(
          5,
          6,
          (u, v) => [...link(24 * s + (v - 0.5) * 43, u * 21, 17 - 10 * u), 0.095 + u * 0.077, v],
          true,
        ),
        k.web,
      )
    }
  }
  const lock = belt(phantom ? 0.5 : 0.633)
  for (const s of [-1, 1]) {
    rod(lock(22 * s, -28, 3), lock(22 * s, 28, 3), 4, k.steel, 4, 9)
    rod(lock(-22, 28 * s, 3), lock(22, 28 * s, 3), 3.5, k.dark, 3.5, 9)
  }
  rod(lock(-16, -23, 8), lock(-16, 23, 8), 5, k.steel, 5, 10)
  mesh(
    grid(6, 8, (u, v) => [...lock(-16 + 41 * u, (v - 0.5) * 40, 10 + 5 * u - 2 * (v * 2 - 1) ** 8), u, v]),
    k.dark,
  )
  rod(lock(24, -20, 15), lock(24, 20, 15), 2.5, k.steel, 2.5, 8)
  for (const piece of parts.children.slice(start)) piece.userData.harness = true
}
