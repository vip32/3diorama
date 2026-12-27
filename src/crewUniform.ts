import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import type { FlightKit } from './flightKit'

// The Army issued a two-piece OG-106 uniform from 1968. These are variations
// on the same dyes, with more sun and grit on the two open-door stations.
// https://achh.army.mil/history/book-vietnam-medicalsupport-chapter7/
const finishes = [
  ['#7a8060', '#606449', '#9d977e', '#414038', '#868b70'],
  ['#737c5b', '#596047', '#918e78', '#3d3c34', '#7b8268'],
  ['#697455', '#545e43', '#959784', '#343430', '#79836d'],
  ['#707958', '#555d42', '#a2a08a', '#353631', '#828a75'],
]

export function personalKit(k: FlightKit, identity: number): FlightKit {
  const [suit, trim, palm, boot, backing] = finishes[identity] ?? finishes[2]
  // Keep the shared weave, grain and packed physical maps. A separate UV
  // origin for each shirt breaks up repeated scuff marks on adjacent seats.
  function dye(m: T.MeshStandardMaterial, color: string, name = m.name) {
    const copy = m.clone()
    copy.color.set(color)
    copy.name = name
    return copy
  }
  const cloth = dye(k.cloth, suit)
  cloth.userData.cut = (identity + 1) * 0.293
  const leather = dye(k.leather, boot)
  leather.roughness = identity < 2 ? 0.99 : 0.85
  return {
    ...k,
    badge: undefined,
    cloth,
    leather,
    lining: dye(k.lining, trim),
    glove: dye(k.leather, palm, k.glove.name),
    edge: dye(k.glove, backing, 'Nomex glove back'),
    stitch: dye(k.stitch, '#99977a', 'Olive thread'),
  }
}

// 128 weave repeats in the existing twill tile. Lay it out in mm on
// each piece before the kit is batched, keeping each roll's grain aligned.
export function twill(k: FlightKit, x: number, y: number): [number, number] {
  return [x / 144 + (k.cloth.userData.cut ?? 0), y / 144]
}

type Surface = (u: number, v: number, lift: number) => P

// The binding, chain, slider and pull sit on the cloth even at a crease.
// One alternating edge on each half of the chain suggests interlocking
// teeth without allocating individual meshes or splitting the draw.
export function zip(parts: T.Group, k: FlightKit, length: number, at: Surface, flip: boolean) {
  const { mesh, rod, tube } = workshop(parts)
  const teeth = 2 * Math.round(length / 3)
  mesh(
    grid(20, 2, (u, v) => [...at(u, (v - 0.5) * 12, 0), ...twill(k, length * u, v * 12)], flip),
    k.lining,
  )
  mesh(
    grid(
      teeth,
      1,
      (u, v) => {
        const stagger = Math.round(teeth * u) % 2 ? 0.55 : -0.55
        return [...at(u, 4 * (v - 0.5) + stagger, 0.9), u, v]
      },
      flip,
    ),
    k.dark,
  )
  rod(at(0.9, 0, 1), at(0.99, 0, 1), 3.8, k.dark, 3.2, 7)
  const tab = (u: number, v: number) => at(0.96 - (16 * u) / length, v + u * 2, 5 - 2 * u)
  tube(
    [tab(0, 0), tab(0.24, -2.4), tab(0.91, -2.6), tab(1, 0), tab(0.91, 2.6), tab(0.24, 2.4), tab(0, 0)],
    1.05,
    k.steel,
  )
}

// MIL-S-43686 has a single upper LEFT sleeve pocket over the pen slot.
// https://www.vietnamgear.com/kit.aspx?kit=274
export function sleevePocket(parts: T.Group, k: FlightKit, shoulder: Surface) {
  const { mesh, tube, rod } = workshop(parts)
  const face: Surface = (u, v, lift) => {
    const gusset = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
    return shoulder(0.265 + 0.4 * u, 0.146 + 0.21 * v, 2.8 + 5.5 * gusset + lift)
  }
  mesh(
    grid(22, 18, (u, v) => [...face(u, v, 0), ...twill(k, v * 90, u * 128)]),
    k.cloth,
  )
  for (const s of [0, 1]) {
    const line = Array.from({ length: 23 }, (_, i) => face(i / 22, s, 0))
    tube(line, 1.8, k.lining)
    tube(
      Array.from({ length: 18 }, (_, i) => face(s, i / 17, 0)),
      1.6,
      k.lining,
    )
    tube(
      Array.from({ length: 23 }, (_, i) => face(i / 22, 0.04 + s * 0.92, 0.5)),
      0.58,
      k.stitch,
    )
  }
  zip(parts, k, 108, (u, v, d) => face(0.067 + u * 0.87, 0.81 + v / 90, d + 0.9), false)
  // Just the upper end and spring clip emerge from the concealed slot.
  rod(face(0.97, 0.25, -0.5), face(1.115, 0.25, 1), 4.3, k.dark, 4.1, 10)
  tube([face(1.09, 0.25, 4), face(1.05, 0.25, 6), face(0.86, 0.25, 2.5)], 1.1, k.steel)
}

// Patch pockets sit across the lap. Their main zips face the inner leg,
// with an additional outer closure only on the right thigh bellows.
// https://www.vietnamgear.com/kit.aspx?kit=164
export function trouserPocket(parts: T.Group, k: FlightKit, thigh: Surface, side: number) {
  const { mesh, tube } = workshop(parts)
  const face: Surface = (u, v, lift) => {
    const crown = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
    return thigh(0.33 + 0.46 * u, -0.051 + 0.315 * v, 2.5 + lift + (side < 0 ? 9 : 6) * crown)
  }
  mesh(
    grid(20, 18, (u, v) => [...face(u, v, 0), ...twill(k, u * 151, v * 134)], side < 0),
    k.cloth,
  )
  for (const edge of [0, 1]) {
    tube(
      Array.from({ length: 21 }, (_, i) => face(i / 20, edge, 0)),
      1.7,
      k.lining,
    )
    tube(
      Array.from({ length: 19 }, (_, i) => face(edge, i / 18, 0)),
      1.7,
      k.lining,
    )
    tube(
      Array.from({ length: 19 }, (_, i) => face(0.026 + 0.948 * edge, i / 18, 0.5)),
      0.6,
      k.stitch,
    )
  }
  zip(parts, k, 137, (u, v, d) => face(0.05 + u * 0.9, 0.11 + v / 134, d + 1.1), side < 0)
  if (side < 0) zip(parts, k, 106, (u, v, d) => face(0.15 + u * 0.7, 0.85 + v / 134, d + 1.1), true)
}

// The sliding front fastener continues between the shoulder pads, with
// the flaps tucked below them on the two chest pockets.
export function shirtFront(parts: T.Group, k: FlightKit, chest: Surface) {
  const { mesh, tube } = workshop(parts)
  zip(parts, k, 194, (u, v, d) => chest(0.27 + 0.605 * u, 0.5 + v / 2050, 1.3 + d), false)
  for (const s of [-1, 1]) {
    const pocket = (u: number, v: number, d = 0) =>
      chest(
        0.32 + 0.342 * u,
        0.5 - s * (0.012 + 0.095 * v),
        2.2 + d + 1.6 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v),
      )
    mesh(
      grid(15, 10, (u, v) => [...pocket(u, v), ...twill(k, 103 * v, 128 * u)], s > 0),
      k.cloth,
    )
    const flap = (u: number, v: number) => pocket(0.78 + u * 0.23 - 0.058 * Math.sin(Math.PI * v), v, 2.6 - u)
    mesh(
      grid(5, 12, (u, v) => [...flap(u, v), ...twill(k, 103 * v, 30 * u)], s > 0),
      k.cloth,
    )
    tube(
      Array.from({ length: 13 }, (_, i) => flap(0, i / 12)),
      1.6,
      k.lining,
    )
    tube(
      Array.from({ length: 13 }, (_, i) => flap(0.12, i / 12)),
      0.55,
      k.stitch,
    )
    tube(
      Array.from({ length: 15 }, (_, i) => pocket(i / 14, 0)),
      1.2,
      k.lining,
    )
  }
}

// The shirt gathers under its hook-and-loop cuff tab. The glove gauntlet
// continues beneath it into the hand. Both use the same moving centreline.
export function fittedSleeve(
  parts: T.Group,
  k: FlightKit,
  arm: T.CatmullRomCurve3,
  side: number,
  palm: T.Vector3,
) {
  const { mesh, tube } = workshop(parts)
  const { sin, cos, PI } = Math
  const start = parts.children.length
  const frames = arm.computeFrenetFrames(48, false)
  const length = arm.getLength()
  const at = (u: number, a: number, r: number): P => {
    const i = Math.round(u * 48)
    return arm
      .getPointAt(u)
      .addScaledVector(frames.normals[i], r * cos(a))
      .addScaledVector(frames.binormals[i], r * sin(a) * 0.93)
      .toArray()
  }
  const seam = Math.atan2(side * frames.binormals[36].z, side * frames.normals[36].z)
  const sleeve = (u: number, a: number, lift = 0): P => {
    const gather = T.MathUtils.smoothstep(u, 0.66, 0.79)
    const folds = 4 * sin(9 * u) + 5.5 * sin(33 * u + 2 * sin(a + u * 4)) + 2.7 * sin(62 * u - 3 * cos(a))
    return at(u, a, 56 - 18 * u + (1 - gather) * folds + lift)
  }
  mesh(
    grid(38, 28, (u, v) => [...sleeve(u * 0.8, v * 2 * PI), ...twill(k, u * length * 0.8, v * 306)], true),
    k.cloth,
  )
  for (const d of [0, 0.079])
    tube(
      Array.from({ length: 37 }, (_, i) => sleeve(i / 48, seam + 0.52 + d, 0.75)),
      d ? 0.59 : 1.16,
      d ? k.stitch : k.lining,
    )
  // The wrist joint sits behind and below the palm on the cyclic.
  // Carry the last three rings into the leather so no open end can
  // be seen through the bend between hand and forearm.
  const wrist = arm.getPointAt(1)
  const extension = palm.clone().sub(wrist)
  const glove = (u: number, v: number): P => {
    const f = Math.min((u * 11) / 8, 1)
    const t = Math.max(0, (u * 11 - 8) / 3)
    const a = 2 * PI * v
    const radius = 41 - 12 * f - 13 * t * t + 0.8 * sin(u * 19 + 3 * cos(a))
    const pt = new T.Vector3(...at(0.75 + 0.25 * f, a, radius))
    return pt.addScaledVector(extension, t).toArray()
  }
  mesh(
    grid(
      11,
      24,
      (u, v) => [...glove(u, v), ...twill(k, (0.25 * length + extension.length()) * u, 217 * v)],
      true,
    ),
    k.edge,
  )
  const cuff = (u: number, a: number, lift = 0) => at(0.75 + 0.093 * u, a, 48 - 6.5 * u + lift)
  mesh(
    grid(5, 28, (u, v) => [...cuff(u, v * 2 * PI), ...twill(k, u * length * 0.093, v * 278)], true),
    k.cloth,
  )
  for (const end of [0, 1]) {
    tube(
      Array.from({ length: 29 }, (_, i) => cuff(end, (i * PI) / 14)),
      1.65,
      k.lining,
    )
    tube(
      Array.from({ length: 29 }, (_, i) => cuff(0.09 + 0.82 * end, (i * PI) / 14, 0.45)),
      0.61,
      k.stitch,
    )
  }
  const tab = (u: number, v: number) =>
    cuff(0.13 + 0.74 * u, seam + 1.57 * (v - 0.5) - 0.07 * Math.cos(2 * PI * u), 1.9 + 0.7 * v)
  mesh(
    grid(4, 12, (u, v) => [...tab(u, v), ...twill(k, u * 21, v * 69)], true),
    k.lining,
  )
  for (const i of [0, 1])
    tube(
      Array.from({ length: 13 }, (_, j) => tab(0.12 + 0.76 * i, j / 12)),
      0.55,
      k.stitch,
    )
  tube(
    Array.from({ length: 7 }, (_, i) => tab(i / 6, 0.94)),
    0.55,
    k.stitch,
  )
  // The cyclic sits close enough to the centreline for the cuff to
  // cross it. Keep the entire garment attached to the correct forearm.
  for (const piece of parts.children.slice(start)) piece.userData.side = side < 0 ? 0 : 1
}
