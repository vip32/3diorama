import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grid, workshop, type P } from './geometry'
import { twill } from './crewUniform'
import type { FlightKit } from './flightKit'

const { PI, sin, cos } = Math
const curve = (points: P[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
const rounded = (x: number) => Math.sign(x) * Math.abs(x) ** 0.52

// The two aircraft share the waist-worn Mk-3C, but only the Crusader
// has a Martin-Baker seat. Dimensions fitted to the seated figure in mm.
export function navyEquipment(parts: T.Group, k: FlightKit) {
  const jet = k.aircraft === 'f8e'
  const start = parts.children.length
  const { mesh, rod, tube } = workshop(parts)
  const { web, lining, steel, dark, rubber, brass, stitch, vest } = k

  // Keep the slide, bail and rolled edges on the actual curved strap.
  // Along and across are in mm. A slight cant follows the rib cage.
  function strap(points: P[], width: number, side = 0, fabric = web) {
    const path = curve(points)
    const length = path.getLength()
    const axis = side ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0)
    function at(distance: number, across: number, lift = 0): P {
      const t = T.MathUtils.clamp(distance / length, 0, 1)
      const p = path.getPointAt(t)
      const tangent = path.getTangentAt(t)
      const up = tangent.clone().cross(axis).normalize()
      up.applyAxisAngle(tangent, -side * 0.31 * T.MathUtils.smoothstep(-p.x, 33, 118))
      const span = up.clone().cross(tangent)
      return p
        .addScaledVector(span, across)
        .addScaledVector(up, lift - 0.002 * across ** 2)
        .toArray()
    }
    const n = Math.ceil(length / 12)
    mesh(
      grid(n, 6, (u, v) => [
        ...at(length * u, (v - 0.5) * width),
        ...(fabric === web ? ([(u * length) / 276, v] as const) : twill(k, length * u, width * v)),
      ]),
      fabric,
    )
    for (const edge of [-1, 1]) {
      const line = Array.from({ length: n + 1 }, (_, i) =>
        at((length * i) / n, (width / 2 - 1) * edge, -0.75),
      )
      mesh(new T.TubeGeometry(curve(line), n, 1.65, 6), fabric)
    }
    return { at, length, fabric }
  }

  type Strap = ReturnType<typeof strap>
  function reinforcement(belt: Strap, d: number) {
    // Box-and-cross stitching over doubled webbing at the shoulder.
    const corners = [
      [-20, -18],
      [-20, 18],
      [20, 18],
      [20, -18],
    ] as const
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
      [1, 3],
    ]) {
      const line = Array.from({ length: 5 }, (_, i) =>
        belt.at(
          d + T.MathUtils.lerp(corners[a][0], corners[b][0], i / 4),
          T.MathUtils.lerp(corners[a][1], corners[b][1], i / 4),
          0.38,
        ),
      )
      mesh(new T.TubeGeometry(curve(line), 4, 0.64, 4), stitch)
    }
  }
  function slide(belt: Strap, d: number, width: number, height: number) {
    const at = (u: number, v: number, h = 4) => belt.at(d + u, v, h)
    const a = height / 2,
      b = width / 2
    for (const i of [-1, 1]) {
      rod(at(-a, i * b), at(a, i * b), 3.6, steel, 3.6, 8)
      rod(at(i * a, -b), at(i * a, b), 3.4, steel, 3.4, 8)
    }
    rod(at(0, -b), at(0, b), 3.7, steel, 3.7, 10)
    rod(at(0, 3 - b), at(0, b - 3), 5, belt.fabric, 5, 10)
    return at
  }

  // MA-2, 1966 Switlik example. The V recovery ring hangs from the
  // pilot's right adjuster. The two upper Koch lugs are plugged in.
  // https://www.aeronantiques.com/en/parachutes-harnesses/907-us-navy-jet-pilot-vietnam-ma-2-torso-harness-.html
  function koch(belt: Strap, side: number) {
    const at = slide(belt, belt.length - 124 + 4 * side, 55, 33)
    const housing = new RoundedBoxGeometry(14, 33, 48, 1, 3.5)
    const p = new T.Vector3(...at(-34, 0, 7))
    const across = new T.Vector3(...at(-34, 10, 7)).sub(p).normalize()
    const along = new T.Vector3(...at(-44, 0, 7)).sub(p).normalize()
    const outward = along.clone().cross(across).normalize()
    const piece = mesh(housing, dark, p.toArray())
    piece.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(outward, across.clone().cross(outward), across),
    )
    rod(at(-49, -27, 8), at(-49, 27, 8), 3.5, steel, 3.5, 10)
    for (const sign of [-1, 1]) {
      const v = 11 * sign
      rod(at(-26, v, 9), at(-15, v, 4), 4, steel, 4, 8)
      rod(at(-34, v, 12), at(-34, v, 16), 3.4, steel, 3.4, 8)
    }
    if (side < 0) {
      tube([at(15, -23), at(23, -22, 9), at(45, 0, 14), at(23, 22, 9), at(15, 23)], 3.5, steel)
    }
  }

  // The Mk-3C's packed bladders wrap round the waist. The rounded
  // overlapping flaps, press studs and short pull cords face forward.
  // https://www.aeronantiques.com/en/life-preservers-acc/3053-1966-us-navy-usmc-pilot-mk-3c-life-preserver.html
  function flotation(side: number) {
    const arc = curve([
      [-137, 103, 19 * side],
      [-141, 103, 55 * side],
      [-123, 105, 95 * side],
      [-91, 108, 133 * side],
      [-39, 107, 162 * side],
      [25, 97, 163 * side],
      [75, 96, 138 * side],
    ])
    function pack(u: number, angle: number, lift = 0): P {
      const p = arc.getPointAt(u)
      const normal = arc
        .getTangentAt(u)
        .cross(new T.Vector3(0, side, 0))
        .normalize()
      const taper = 0.04 + 0.96 * Math.sqrt(1 - (2 * u - 1) ** 14)
      const crease = 1.6 * sin(23 * u + 3 * sin(angle)) + 0.95 * cos(4 * angle - 32 * u)
      p.y += (42.5 + crease) * taper * rounded(cos(angle))
      return p.addScaledVector(normal, (24 + crease) * taper * rounded(sin(angle)) + lift).toArray()
    }
    mesh(
      grid(36, 24, (u, v) => [...pack(u, v * 2 * PI), ...twill(k, arc.getLength() * u, 219 * v)], side > 0),
      vest,
    )
    const lip = (u: number) => 0.53 + 0.42 * u + 1.52 * T.MathUtils.smoothstep(u, 0.2, 0.58)
    const flap = (u: number, v: number) => pack(0.054 + 0.52 * u, lip(u) + (2.99 - lip(u)) * v, 2.1)
    mesh(
      grid(18, 9, (u, v) => [...flap(u, v), ...twill(k, 146 * u, 93 * v)], side > 0),
      lining,
    )
    for (const v of [0, 1])
      tube(
        Array.from({ length: 19 }, (_, i) => flap(i / 18, v)),
        1.6,
        lining,
      )
    for (const u of [0, 1])
      tube(
        Array.from({ length: 10 }, (_, i) => flap(u, i / 9)),
        1.6,
        lining,
      )
    tube(
      Array.from({ length: 19 }, (_, i) => flap(0.02 + (0.96 * i) / 18, 0.07)),
      0.61,
      stitch,
    )
    for (const u of [0.125, 0.67, 0.83]) {
      const angle = u < 0.2 ? 1.34 : 0.72
      rod(pack(u, angle, 0), pack(u, angle, 5), 6.6, dark, 5.8, 12)
      rod(pack(u, angle, 5), pack(u, angle, 5.6), 2.6, brass, 2.6, 10)
    }
    const [x, y, z] = pack(0.167, 2.83, 2)
    tube(
      [
        [x, y, z],
        [x - 3, y - 10, z + 6 * side],
        [x - 4, y - 22, z],
        [x - 4, y - 12, z - 5 * side],
        [x, y, z],
      ],
      1.8,
      stitch,
    )
    rod([x - 4, y - 19, z], [x - 4, y - 29, z], 6, rubber, 8, 10)
  }

  // The cutaway MA-2 fabric body joins the risers below the open neck.
  // Leave the suit collar and the zip pull exposed above its scooped edge.
  function torso(side: number) {
    function panel(u: number, v: number, lift = 0): P {
      const a = v * 1.35
      const top = 230 + 61 * T.MathUtils.smoothstep(v, 0.12, 0.63) - 120 * T.MathUtils.smoothstep(v, 0.66, 1)
      const h = 84 + u * (top - 84)
      const crease = 1.7 * sin(v * 27 + u * 5) + 1.4 * cos(41 * u + 7 * v)
      const x = 133 + 20 * sin((PI * (h - 75)) / 222) - 27 * T.MathUtils.smoothstep(h, 226, 294)
      return [-(x + crease + lift) * cos(a) ** 0.64, h, side * (3 + (172 + 15 * u + crease + lift) * sin(a))]
    }
    mesh(
      grid(21, 24, (u, v) => [...panel(u, v), ...twill(k, 192 * u, 218 * v)], side > 0),
      lining,
    )
    tube(
      Array.from({ length: 25 }, (_, i) => panel(1, i / 24)),
      2.9,
      lining,
    )
    tube(
      Array.from({ length: 25 }, (_, i) => panel(0.974, i / 24, 0.65)),
      0.7,
      stitch,
    )
    tube(
      Array.from({ length: 21 }, (_, i) => panel(i / 20, 0)),
      2.5,
      dark,
    )
  }
  // Slim survival pouch tucked under the right-hand web, after
  // period examples with equipment sewn directly onto the harness.
  function pouch() {
    const cloth = vest.clone()
    cloth.name = 'USN survival pouch'
    cloth.color.set('#aa4736')
    const face = (u: number, a: number, lift = 0): P => {
      const taper = 0.1 + 0.9 * Math.sqrt(1 - (2 * u - 1) ** 8)
      const z = 34 * taper * rounded(cos(a))
      return [-149 - 4.5 * (1 - u) - 16 * taper * rounded(sin(a)) - 0.21 * z - lift, 143 + 66 * u, -109 + z]
    }
    mesh(
      grid(14, 18, (u, v) => [...face(u, 2 * PI * v), ...twill(k, 66 * u, 165 * v)]),
      cloth,
    )
    const tab = (u: number, v: number) => face(0.5 + 0.45 * u - 0.06 * sin(PI * v), 0.19 + 2.76 * v, 1.9)
    mesh(
      grid(6, 14, (u, v) => [...tab(u, v), ...twill(k, u * 34, v * 77)]),
      cloth,
    )
    tube(
      Array.from({ length: 15 }, (_, i) => tab(0, i / 14)),
      1.6,
      cloth,
    )
    tube(
      Array.from({ length: 15 }, (_, i) => tab(0.13, i / 14)),
      0.53,
      stitch,
    )
    rod(face(0.56, PI / 2), face(0.56, PI / 2, 4.7), 5.6, dark, 5, 12)
  }

  if (jet) {
    pouch()
    const chest = strap(
      [
        [-142, 192, -109],
        [-155, 195, -58],
        [-159, 196, 0],
        [-155, 194, 61],
        [-142, 193, 111],
      ],
      34,
    )
    slide(chest, chest.length * 0.56, 39, 23)
    strap(
      [
        [64, 51, -133],
        [7, 51, -163],
        [-44, 51, -167],
        [-119, 52, -125],
        [-142, 55, -86],
        [-145, 56, 0],
        [-142, 55, 86],
        [-119, 52, 125],
        [-44, 51, 167],
        [7, 51, 163],
        [64, 51, 133],
      ],
      42,
    )
  } else {
    // Separate parachute and seat restraints on the Navy bucket seat.
    // 1966 A-1 pilot's account https://www.skyraider.org/dengler/dengler.htm
    const chest = strap(
      [
        [-111, 195, -142],
        [-134, 195, -112],
        [-146, 195, -63],
        [-152, 194, 0],
        [-146, 193, 63],
        [-134, 193, 112],
        [-111, 193, 142],
      ],
      29,
      0,
      lining,
    )
    slide(chest, chest.length * 0.47, 33, 23)
    strap(
      [
        [60, 53, -133],
        [7, 53, -163],
        [-54, 54, -154],
        [-131, 51, -105],
        [-163, 49, 0],
        [-131, 51, 105],
        [-54, 54, 154],
        [7, 53, 163],
        [60, 53, 133],
      ],
      45,
    )
    mesh(new RoundedBoxGeometry(12, 44, 74, 1, 6), dark, [-175, 51, 0])
    mesh(new RoundedBoxGeometry(10, 30, 61, 1, 4), steel, [-183, 54, 0])
    rod([-188, 61, -28], [-188, 61, 28], 4, steel, 4, 10)
    rod([-187, 49, 0], [-190, 49, 0], 6, dark, 6, 12)
  }

  // The two halves of the waist preserver hook together at centre front.
  const clasp = strap(
    [
      [-158, 111, -32],
      [-159, 110, 0],
      [-158, 111, 32],
    ],
    17,
    0,
    lining,
  )
  slide(clasp, clasp.length / 2, 20, 16)
  for (const s of [-1, 1]) {
    flotation(s)
    if (jet) {
      torso(s)
      strap(
        [
          [90, 242, 113 * s],
          [72, 296, 131 * s],
          [8, 321, 130 * s],
          [-60, 312, 124 * s],
          [-103, 276, 117 * s],
          [-131, 233, 110 * s],
          [-138, 189, 102 * s],
          [-117, 115, 96 * s],
        ],
        70,
        s,
        lining,
      )
      const belt = strap(
        [
          [182, 346, 94 * s],
          [123, 339, 110 * s],
          [23, 330, 126 * s],
          [-54, 325, 125 * s],
          [-109, 287, 117 * s],
          [-140, 235, 111 * s],
          [-149, 192, 103 * s],
          [-132, 121, 99 * s],
        ],
        49,
        s,
      )
      koch(belt, s)
      reinforcement(belt, belt.length - 209)
      // Lower harness loops under the cells.
      const loop = strap(
        [
          [-119, 104, 97 * s],
          [-137, 67, 108 * s],
          [-133, 44, 114 * s],
          [-112, 32, 115 * s],
        ],
        42,
        s,
      )
      slide(loop, loop.length - 31, 46, 22)
    } else {
      strap(
        [
          [95, 251, 119 * s],
          [65, 297, 133 * s],
          [7, 318, 140 * s],
          [-63, 301, 143 * s],
          [-100, 265, 144 * s],
          [-113, 219, 140 * s],
          [-110, 167, 135 * s],
          [-80, 99, 137 * s],
        ],
        43,
        s,
        lining,
      )
      const belt = strap(
        [
          [151, 346, 94 * s],
          [108, 337, 104 * s],
          [33, 329, 113 * s],
          [-42, 327, 111 * s],
          [-97, 305, 104 * s],
          [-128, 257, 93 * s],
          [-148, 206, 76 * s],
          [-171, 147, 55 * s],
          [-177, 100, 36 * s],
          [-170, 54, 17 * s],
        ],
        46,
        s,
      )
      const at = slide(belt, belt.length - 191 - 8 * s, 52, 31)
      reinforcement(belt, belt.length - 259)
      // Folded return with bar tacks below each slide.
      mesh(
        grid(9, 4, (u, v) => [...at(13 + 57 * u, (v - 0.5) * 45, 4.7 - u * 2.7), (57 * u) / 276, v]),
        web,
      )
      for (const d of [60, 64]) rod(at(d, -20, 2.7), at(d, 20, 2.7), 0.7, stitch, 0.7, 6)
    }
  }

  // The movable oxygen hose finishes at this fixed socket in pilot.ts.
  // Leave the throat open when the pilot takes off the mask.
  rod([-119, 86, 118], [-142, 86, 134], 15, dark, 18, 12)
  rod([-141, 80, 134], [-147, 93, 132], 22, steel, 22, 18)
  rod([-147, 93, 132], [-148, 96, 132], 18, rubber, 18, 16)
  for (const piece of parts.children.slice(start)) piece.userData.harness = true
}
