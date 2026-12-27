import * as T from 'three'
import { grid, workshop, type P } from './geometry'
import type { FlightKit } from './flightKit'
import { helicopterCrew, type CrewStation } from './crew'

// Each aircraft carries just one set of weave maps. Dye a garment
// without recolouring the seats which also use the base materials.
function dye(m: T.MeshStandardMaterial, color: string, name = m.name) {
  const copy = m.clone()
  copy.color.set(color)
  copy.name = name
  return copy
}

type Dyes = readonly [suit: string, binding: string, cover: string, strap: string, thread: string]

function clothing(k: FlightKit, identity: number, [suit, binding, cover, strap, thread]: Dyes) {
  const cloth = dye(k.cloth, suit)
  cloth.userData.cut = (identity + 1) * 0.293
  return {
    ...k,
    cloth,
    vest: dye(k.vest, cover),
    web: dye(k.web, strap),
    lining: dye(k.lining, binding),
    stitch: dye(k.stitch, thread, 'Topstitching'),
  }
}

// Reconstructed colour families, not specified shades for individual
// people. See assets/crew/README.md for the surviving garments.
const flightColours: Partial<Record<string, Dyes>> = {
  // Overalls, binding, equipment cover, load-bearing webbing, topstitch.
  f4: ['#728777', '#79765c', '#444f39', '#c4cab2', '#b4b390'],
  f105d: ['#8b9173', '#504d38', '#666941', '#c5b28a', '#bdb18a'],
  f5a: ['#637568', '#706c51', '#424c3f', '#b1bda5', '#a8ab8d'],
  f8e: ['#b5a17b', '#82866c', '#676e51', '#394958', '#d2ba92'],
  a1h: ['#a38c64', '#4b4e36', '#626a52', '#d0bf93', '#ceb183'],
  mig21: ['#526f55', '#304735', '#826945', '#d1c6a9', '#b4b09a'],
}

export function aviatorClothing(k: FlightKit, identity: number, rear: boolean) {
  const id = k.aircraft
  const colours: Dyes | undefined =
    rear && id === 'f4' ? ['#89937c', '#6b7054', '#534f35', '#b8af91', '#ada988'] : flightColours[id]
  return colours ? clothing(k, identity, colours) : k
}

// Two-piece OG-106. The 1968 Chinook carries an earlier issue of the
// armour. Cabin shirts and bindings show greater exposure at the doors.
const armyColours: Partial<Record<string, Partial<Record<CrewStation, Dyes>>>> = {
  uh1h: {
    Pilot: ['#6c7853', '#77734b', '#444a32', '#c8b582', '#acaa7f'],
    Copilot: ['#818661', '#626c4e', '#414939', '#b6b995', '#adb28d'],
    'Door gunner': ['#888960', '#786d4d', '#52573a', '#bdac80', '#bdb28d'],
    'Crew chief': ['#707f57', '#7a7f61', '#414c37', '#a6a988', '#b8b492'],
  },
  ah1g: {
    Pilot: ['#5d6e4b', '#86815a', '#40472f', '#b7bfaa', '#939d70'],
    Gunner: ['#77815c', '#796c4a', '#514e35', '#c1bba4', '#b6b688'],
  },
  ch47a: {
    Pilot: ['#7c8868', '#777652', '#474c32', '#d2c49b', '#bdb68f'],
    Copilot: ['#657252', '#797557', '#50563e', '#b4ad87', '#afb18e'],
    'Door gunner': ['#858561', '#818569', '#4a533d', '#bab993', '#b6b692'],
    'Crew chief': ['#6d7859', '#84795a', '#484931', '#bca57a', '#b7ab80'],
    'Flight engineer': ['#858960', '#596244', '#4b543d', '#c1b992', '#bbb084'],
  },
}

export function personalKit(k: FlightKit, identity: number, station: CrewStation): FlightKit {
  const colours = armyColours[k.aircraft]?.[station]
  if (!colours) throw new RangeError('Missing flying clothing for ' + k.aircraft + ' ' + station)
  const cabin = station === 'Crew chief' || station === 'Door gunner' || station === 'Flight engineer'
  const leather = dye(k.leather, cabin ? '#414038' : '#343430')
  leather.roughness = cabin ? 0.99 : 0.85
  return {
    ...clothing(k, identity, colours),
    badge: undefined,
    leather,
    glove: dye(k.leather, cabin ? '#a19c83' : '#92937e', k.glove.name),
    edge: dye(k.glove, cabin ? '#868b70' : '#79836d', 'Nomex glove back'),
  }
}

// 128 weave repeats in the existing twill tile. Lay it out in mm on
// each piece before the kit is batched, keeping each roll's grain aligned.
export function twill(k: FlightKit, x: number, y: number): [number, number] {
  return [x / 144 + (k.cloth.userData.cut ?? 0), y / 144]
}

export type Surface = (u: number, v: number, lift: number) => P

const naval = (k: FlightKit) => k.aircraft === 'a1h' || k.aircraft === 'f8e'

// A close knit neckband fills the opening between the throat and
// the zip. The turned collar rolls out to two separate lapels.
export function flightCollar(parts: T.Group, k: FlightKit) {
  const { mesh, tube } = workshop(parts)
  const { cos, sin, PI } = Math
  const pressure = k.service === 'vpaf'
  const band = (u: number, v: number): P => {
    const t = 2 * PI * v
    const front = Math.max(0, -cos(t))
    const y = 285 + u * ((pressure ? 83 : 74) - (pressure ? 4 : 15) * front * front)
    const r = 104 - u * 24 + 1.7 * sin(4 * t + 5 * u) + 1.5 * sin(u * 18 + cos(2 * t))
    return [-4 + (r + 3) * cos(t), y, r * sin(t)]
  }
  mesh(
    grid(16, 36, (u, v) => [...band(u, v), ...twill(k, 575 * v, 82 * u)]),
    k.lining,
  )
  for (const u of [0.87, 1])
    tube(
      Array.from({ length: 41 }, (_, i) => band(u, i / 40)),
      u === 1 ? 2.4 : 1,
      k.lining,
    )
  if (pressure) return

  const round = naval(k)
  const army = helicopterCrew(k.aircraft)
  for (const side of [-1, 1]) {
    const edge = (points: P[]) =>
      new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, side * z)))
    const fold = edge([
      [-113, 284, 5],
      [-96, 324, 28],
      [-76, 349, 57],
      [-21, 356, 88],
      [52, 354, 73],
      [87, 351, -2],
    ])
    const hem = edge([
      [-114, 276, 4],
      [-116, round ? 299 : 273, round ? 57 : 68],
      [-86, 307, 94],
      [-22, 316, 113],
      [64, 318, 87],
      [98, 315, -2],
    ])
    const lapel = (u: number, v: number) => {
      const p = fold.getPoint(u).lerp(hem.getPoint(u), v)
      const curl = sin(PI * v) * Math.min(1, u * 10) * (army ? 5 : 8)
      p.x += curl * (2 * u - 1)
      p.z += side * curl * sin(u * PI)
      p.y += curl + (round ? 4 : 1) * sin(PI * u)
      return p.toArray()
    }
    mesh(
      grid(25, 6, (u, v) => [...lapel(u, v), ...twill(k, 320 * u, 55 * v)], side > 0),
      k.cloth,
    )
    for (const v of [0, 0.89, 1]) {
      const line = Array.from({ length: 26 }, (_, i) => lapel(i / 25, v))
      tube(line, v === 0.89 ? 0.55 : 1.55, v === 0.89 ? k.stitch : k.cloth)
    }
  }
}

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

// The Army shirt conceals its pen slot. On K-2B coveralls separate
// stitched channels are visible over the zipped upper arm pocket.
// https://www.vietnamgear.com/kit.aspx?kit=274
export function sleevePocket(parts: T.Group, k: FlightKit, shoulder: Surface) {
  const { mesh, tube, rod } = workshop(parts)
  const army = helicopterCrew(k.aircraft)
  const navy = naval(k)
  const face: Surface = (u, v, lift) => {
    const gusset = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
    const base = army ? 0.265 : navy ? 0.305 : 0.33
    return shoulder(base + (navy ? 0.35 : 0.4) * u, 0.146 + 0.21 * v, 2.8 + 5.5 * gusset + lift)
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
  zip(parts, k, navy ? 94 : 108, (u, v, d) => face(0.067 + u * 0.87, 0.81 + v / 90, d + 0.9), false)
  if (!army && !navy) {
    const slots = (u: number, v: number) =>
      face(0.04 + u * 0.73, 0.06 + v * 0.57, 1.5 + 3 * Math.sin(3 * Math.PI * v) ** 2)
    mesh(
      grid(15, 18, (u, v) => [...slots(u, v), ...twill(k, v * 52, u * 81)]),
      k.cloth,
    )
    for (const v of [0, 1 / 3, 2 / 3, 1])
      tube(
        Array.from({ length: 14 }, (_, i) => slots(i / 13, v)),
        0.8,
        k.stitch,
      )
    tube(
      Array.from({ length: 19 }, (_, i) => slots(1, i / 18)),
      1.6,
      k.lining,
    )
    const v = k.aircraft === 'f5a' ? 0.535 : 0.345
    rod(face(0.73, v, 2), face(0.986, v, 5), 4, k.dark, 4, 9)
    tube([face(0.97, v, 8), face(0.94, v, 10), face(0.71, v, 8)], 1, k.steel)
    return
  }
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
  const { mesh, tube, rod } = workshop(parts)
  zip(parts, k, 194, (u, v, d) => chest(0.27 + 0.605 * u, 0.5 + v / 2050, 1.3 + d), false)
  for (const s of [-1, 1]) {
    if (!helicopterCrew(k.aircraft) && !naval(k)) {
      zip(
        parts,
        k,
        112,
        (u, v, d) => chest(0.61 - 0.086 * u + v / 323, 0.5 - s * (0.012 + u * 0.093), 2.6 + d),
        s < 0,
      )
      continue
    }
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
    if (naval(k)) rod(pocket(0.805, 0.5, 2), pocket(0.805, 0.5, 5), 6.5, k.lining, 6, 12)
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
  pressure?: (panel: Surface) => void,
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
    return at(u, a, 56 - 18 * u + (1 - gather) * folds * (pressure ? 0.53 : 1) + lift)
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
  if (pressure) {
    pressure((u, v, lift) => sleeve(0.01 + 0.74 * u, seam + v * 0.45, lift))
    zip(parts, k, 112, (u, v, d) => sleeve(0.39 + 0.36 * u, seam - 0.68 + v / 44, d + 2), true)
  } else {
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
  }
  // The cyclic sits close enough to the centreline for the cuff to
  // cross it. Keep the entire garment attached to the correct forearm.
  for (const piece of parts.children.slice(start)) piece.userData.side = side < 0 ? 0 : 1
}
