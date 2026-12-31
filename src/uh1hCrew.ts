import * as T from 'three'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { helmet, setHeadgear } from './uh1hHelmet'
import { seatedBody, type RestingHands } from './seatedBody'
import { crewIdentity, defaultCrewPose, type CrewPose, type CrewStation } from './crew'
import { assembleSkin, type Grip } from './crewContacts'
import { doorStation } from './uh1hDoors'
import { grid, section, workshop, type P } from './geometry'
import { createCharacterRig, trunk, type CharacterRig, type RigSide } from './characterRig'
import { personalKit, trouserPocket, twill, zip } from './crewUniform'
import { collectivePlate, instruments, switches } from './uh1hPanel'

const sides = [-1, 1]
const { sin, cos, PI } = Math
const lerp = T.MathUtils.lerp
const seatX = 1.62,
  height = 1.165,
  offset = 0.5
const ground = -425
const line = (n: number, point: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => point(i / n))

const pedal = { x: -0.713, y: -0.32, radius: 0.022 }
const cyclic: Grip = { start: [-0.29, 0.12, -0.032], end: [-0.285, 0.219, -0.032], radius: 0.017 }
const lever = (x: number): P => [x, 91 - 0.38 * (x + 251), 224]
const collective: Grip = { start: metres(lever(-174)), end: metres(lever(-330)), radius: 0.019 }

function metres([x, y, z]: P): P {
  return [x / 1000, y / 1000, z / 1000]
}
function mm([x, y, z]: P): P {
  return [x * 1000, y * 1000, z * 1000]
}

function legs(
  parent: T.Group,
  k: FlightKit,
  cabin: boolean,
  limbs: [RigSide, RigSide],
  prone: boolean,
  bench?: number,
) {
  const { cloth, leather, rubber } = k
  const parts = new T.Group()
  const { block, rod, tube, mesh } = workshop(parts)
  // Rotate each sole about its heel until it lies tangent to the pedal
  // or the doorway cross tube. Both soles now have two physical supports.
  const support = cabin ? doorStation.foot : pedal
  const extended = cabin && k.aircraft === 'ch47a'
  const heel = extended ? 78 : cabin ? -310 : -532
  const floor = extended ? -930 : cabin ? 740 - (bench ?? doorStation.position(1)[1]) * 1000 : ground
  const dx = heel - support.x * 1000,
    dy = floor - support.y * 1000
  const tilt =
    extended || bench ? 0 : Math.atan2(dy, dx) - Math.asin((support.radius * 1000) / Math.hypot(dx, dy))
  for (const s of sides) {
    const z = 122 * s
    const shoe = (forward: number, up: number, across = 0): P => [
      heel - forward * cos(tilt) - up * sin(tilt),
      floor - forward * sin(tilt) + up * cos(tilt),
      z + across,
    ]
    const ankle = new T.Vector3(...shoe(64, 82))
    const knee = extended ? new T.Vector3(prone ? -87 : -137 + 30 * s, -389, z) : new T.Vector3(-345, 44, z)
    const limb = limbs[s < 0 ? 0 : 1]
    limb.hip.set(-0.007, 0.066, 0.089 * s)
    limb.knee.copy(knee).multiplyScalar(0.001)
    limb.ankle.copy(ankle).multiplyScalar(0.001)
    limb.toe.set(...metres(shoe(219, 34)))
    const shin = (f: number): P => knee.clone().lerp(ankle, f).toArray()
    // The compressed undersides of the thighs follow the seat. The cloth
    // bunches nearer the knee and the outside seam carries the same folds.
    const thigh = (u: number, v: number, extra = 0): P => {
      const t = 2 * PI * v
      const crease = 3.1 * sin(30 * u + 3 * sin(t + s)) + 1.8 * sin(55 * u + 2 * cos(t))
      const radius = 77 - 14 * u + crease + extra
      if (extended) {
        const slope = Math.atan2(knee.x + 7, 66 - knee.y)
        const r = radius * cos(t)
        return [
          lerp(-7, knee.x, u) - r * cos(slope),
          lerp(66, knee.y, u) - r * sin(slope),
          s * (89 + 33 * u + radius * sin(t)),
        ]
      }
      return [-7 - 328 * u, Math.max(-6, 66 - 7 * u + radius * cos(t)), s * (89 + 33 * u + radius * sin(t))]
    }
    mesh(
      grid(32, 20, (u, v) => [...thigh(u, v), ...twill(k, 328 * u, 432 * v)], s < 0),
      cloth,
    )
    tube(
      line(22, (u) => thigh(u, 0.27, 0.7)),
      1.6,
      k.lining,
    )
    trouserPocket(parts, k, thigh, s)
    block(extended ? knee.toArray() : [-346, 57, z], [130, 138, 122], cloth, 49)
    const axis = ankle.clone().sub(knee).normalize()
    const leg = (u: number, angle: number, radius: number): P => {
      const [x, y] = shin(u)
      return [x + axis.y * radius * cos(angle), y - axis.x * radius * cos(angle), z + radius * sin(angle)]
    }
    const trouser = (u: number, a: number, rise = 0): P => {
      const bunch = 1 + 1.8 * T.MathUtils.smoothstep(u, 0.54, 0.72)
      const r = 62 - 9 * u + bunch * (1.8 * sin(65 * u + cos(2 * a)) + 1.3 * sin(35 * u - 2 * cos(a)))
      return leg(u, a, r + rise)
    }
    mesh(
      grid(32, 22, (u, v) => [...trouser(u * 0.75, v * 2 * PI), ...twill(k, u * 300, v * 364)]),
      cloth,
    )
    const pocket = (u: number, v: number, rise = 0): P =>
      trouser(0.27 + 0.315 * u, s * (v * 1.86 - 0.22), 2 + rise + 4 * sin(PI * v) * sin(PI * u))
    mesh(
      grid(14, 12, (u, v) => [...pocket(u, v), ...twill(k, u * 123, v * 107)], s < 0),
      cloth,
    )
    for (const edge of [0, 1]) {
      tube(
        line(14, (u) => pocket(u, edge)),
        1.6,
        k.lining,
      )
      tube(
        line(12, (v) => pocket(edge, v)),
        1.6,
        k.lining,
      )
    }
    zip(parts, k, 96, (u, v, d) => pocket(0.92 + v / 123, 0.07 + 0.86 * u, 1 + d), s > 0)
    tube(
      line(25, (u) => trouser(0.04 + 0.68 * u, 1.77 * s, 1)),
      1.3,
      k.lining,
    )
    rod(shin(0.64), shin(1), 56, leather, 48, 20)
    rod(shin(0.7), shin(0.752), 59, k.lining, 57, 22)
    tube(
      line(22, (u) => leg(0.713, u * 2 * PI, 59)),
      1,
      k.stitch,
    )
    const bootStart = parts.children.length
    // All-leather ankle boots. The vamp narrows over the arch, then
    // rises into the tongue. The counter curves under the shaft at back.
    // Army Medical Department Historian 19 (2017), pp. 22–23.
    const rows = [
      [4, 36, 20],
      [10, 78, 40],
      [20, 105, 47],
      [53, 117, 51],
      [89, 128, 48],
      [116, 121, 47],
      [151, 92, 51],
      [194, 80, 55],
      [221, 78, 51],
      [240, 66, 39],
      [249, 37, 22],
    ]
    const vamp = (f: number, a: number, lift = 0): P => {
      const [h, w] = section(rows, f)
      const bend = 1.3 * sin(0.36 * f + 2 * cos(a)) * Math.exp(-(((f - 160) / 22) ** 2))
      return shoe(f, 18 + (h - 18 + bend + lift) * cos(a), (w + lift) * sin(a))
    }
    mesh(
      grid(36, 20, (u, v) => [...vamp(4 + 245 * u, (v - 0.5) * PI), 1.65 * u, v]),
      leather,
    )
    for (const side of sides) {
      tube(
        line(23, (u) => vamp(7 + 240 * u, side * 1.485, 0.5)),
        1.7,
        k.rubber,
      )
      tube(
        line(16, (u) => vamp(74 + 65 * u, side * (1.46 - 1.11 * u), 0.7)),
        1.05,
        k.rubber,
      )
    }
    block(shoe(126, 14), [252, 22, 111], rubber, 9).rotation.z = tilt
    // Split each tread into opposed blocks. Keep their lower plane tangent
    // to the bar and leave the arch clear.
    for (const f of [13, 35, 57, 102, 124, 146, 168, 190, 212, 234]) {
      for (const side of sides) {
        const lug = new T.BoxGeometry(15, 8, 41)
        const p = lug.attributes.position
        for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + side * p.getZ(i) * 0.22)
        lug.computeVertexNormals()
        mesh(lug, rubber, shoe(f, 4, side * 25)).rotation.z = tilt
      }
    }
    mesh(new T.BoxGeometry(8, 10, 75), rubber, shoe(4, 5)).rotation.z = tilt
    // Eyelets follow the shaft down to the instep. Offset the two strands
    // at each crossing to give the laces a genuine over-and-under weave.
    const eye = (i: number, side: number, lift = 0): P =>
      i < 3
        ? leg(0.786 + i * 0.047, side * 0.43, 53 + lift - 0.9 * i)
        : vamp(122 + 13 * (i - 3), side * 0.44, 1 + lift)
    for (let i = 0; i < 6; i++)
      for (const side of sides) {
        rod(eye(i, side, -1), eye(i, side, 2.4), 4.4, k.dark, 4.4, 8)
        rod(eye(i, side, 2.3), eye(i, side, 2.65), 2.65, rubber, 2.65, 8)
        if (i === 5) continue
        const mid = i < 2 ? leg(0.8095 + i * 0.047, 0, 55 - i) : vamp(115.5 + 13 * (i - 2), 0, 3)
        mid[1] += side * 1.8
        tube([eye(i, side, 2.3), mid, eye(i + 1, -side, 2.3)], 1.85, rubber)
      }
    for (const piece of parts.children.slice(bootStart)) piece.userData.boot = true
  }
  return assembleSkin(parent, parts, (piece) => (piece.userData.boot ? 'boot' : 'leg'))
}

// Keep the intercom harness plugged in as the head moves. The first
// control point is the SPH-4 pigtail socket. The last is fixed to the seat.
function intercom(person: T.Group, head: T.Group, k: FlightKit, rig: CharacterRig) {
  const cable = () => {
    const socket = (
      k.aircraft === 'ch47a' ? new T.Vector3(0.127, -0.041, 0.046) : new T.Vector3(0.042, -0.097, 0.06)
    )
      .applyQuaternion(head.quaternion)
      .add(head.position)
    const shoulder = new T.Vector3(0.105, 0.346, 0.18).applyMatrix4(rig.matrices[trunk.chest])
    const path = new T.CatmullRomCurve3([
      socket,
      socket
        .clone()
        .lerp(shoulder, 0.48)
        .add(new T.Vector3(0.015, -0.009, 0.014)),
      shoulder,
      new T.Vector3(0.122, 0.269, 0.165).applyMatrix4(rig.matrices[trunk.chest]),
      new T.Vector3(0.164, 0.164, 0.119).applyMatrix4(rig.matrices[trunk.lumbar]),
    ])
    return new T.TubeGeometry(path, 20, 0.004, 9, false)
  }
  const lead = workshop(person).mesh(cable(), k.rubber)
  lead.name = 'Intercom lead'
  return () => {
    const updated = cable()
    for (const key of ['position', 'normal']) {
      const attribute = lead.geometry.getAttribute(key)
      attribute.array.set(updated.getAttribute(key).array)
      attribute.needsUpdate = true
    }
    updated.dispose()
    lead.geometry.computeBoundingSphere()
    lead.geometry.computeBoundingBox()
  }
}

// The cabin builds the jack lead and tether after the crewman is seated.
// Taper motion along their length, leaving the overhead fittings stationary.
function personalLeads(person: T.Group, rig: CharacterRig) {
  return person.children.flatMap((part) => {
    if (!(part instanceof T.Mesh) || !['Interphone extension', 'Safety tether'].includes(part.name)) return []
    const { position, normal, uv } = part.geometry.attributes
    const points = position.array.slice(),
      normals = normal.array.slice()
    const p = new T.Vector3(),
      q = new T.Vector3()
    return [
      () => {
        const transform = rig.matrices[trunk.lumbar]
        for (let i = 0; i < position.count; i++) {
          const w = 1 - T.MathUtils.smoothstep(uv.getX(i), 0, 0.36)
          if (!w) continue
          p.fromArray(points, i * 3)
          p.lerp(q.copy(p).applyMatrix4(transform), w)
          position.setXYZ(i, p.x, p.y, p.z)
          p.fromArray(normals, i * 3)
          p.lerp(q.copy(p).transformDirection(transform), w).normalize()
          normal.setXYZ(i, p.x, p.y, p.z)
        }
        position.needsUpdate = normal.needsUpdate = true
        part.geometry.computeBoundingSphere()
        part.geometry.computeBoundingBox()
      },
    ]
  })
}

const poses = new WeakMap<T.Group, (pose: CrewPose) => void>()

export function updateCrewBody(person: T.Group, pose: CrewPose) {
  poses.get(person)!(pose)
}

export function airman(
  station: T.Group,
  kit: FlightKit,
  cabin: boolean,
  name: CrewStation,
  grip?: ((side: number) => Grip) | (RestingHands & { seatHeight: number }),
) {
  const pilot = new T.Group()
  pilot.name = name
  pilot.userData.crew = true
  station.add(pilot)
  const identity = crewIdentity(kit.aircraft, name)
  const k = personalKit(kit, identity, name)
  const grips = grip ?? ((side: number) => (cabin ? doorStation.grip(side) : side < 0 ? cyclic : collective))
  const { limbs, shirt, cuffs } = seatedBody(pilot, k, identity, name, cabin, grips)
  const head = helmet(pilot, k, identity)
  const bench = typeof grip === 'object' ? grip.seatHeight : undefined
  const trousers = legs(pilot, k, cabin, limbs, name === 'Flight engineer', bench)
  const rig: CharacterRig = createCharacterRig({
    pelvis: new T.Vector3(0, 0.067, 0),
    lumbar: new T.Vector3(0, 0.161, 0),
    chest: new T.Vector3(0, 0.292, 0),
    neck: new T.Vector3(0, 0.486, 0),
    head: new T.Vector3(-0.011, 0.55, 0),
    sides: limbs,
    clearance(joints) {
      const helmet = joints[trunk.head]
      const clearance =
        k.aircraft === 'uh1h'
          ? 2.025 - (bench ?? (cabin ? doorStation.position(1)[1] : height))
          : k.aircraft === 'ah1g'
            ? 0.8
            : 1.04
      // Helmet envelope below the overhead rail, clear of the headrest.
      if (helmet.y + 0.168 > clearance || (!cabin && helmet.x + 0.139 > 0.17)) return false
      // The forward stick and door handles have to stay outside the
      // chest, and each elbow has to stay inside the seat's working room.
      if (joints[trunk.chest].x - 0.173 < (cabin ? -0.258 : -0.238)) return false
      return rig.sides.every(({ forearm }) => Math.abs(joints[forearm].z) < (cabin ? 0.282 : 0.244))
    },
  })
  const deform = [...shirt(rig), ...cuffs(rig), ...trousers(rig)]
  let last = defaultCrewPose(name, 'Transit', kit.aircraft)
  rig.solve(last)
  setHeadgear(head, last, rig.matrices[trunk.head])
  for (const part of deform) part(last, false)
  const connect = intercom(pilot, head, k, rig)
  let leads: ReturnType<typeof personalLeads> | undefined
  poses.set(pilot, (pose) => {
    const changed = pose.twist !== last.twist || pose.lean !== last.lean || pose.sideLean !== last.sideLean
    const moved = changed || pose.yaw !== last.yaw || pose.pitch !== last.pitch
    const solved = moved ? rig.solve(pose) : pose
    setHeadgear(head, pose, rig.matrices[trunk.head])
    if (moved) {
      for (const part of deform) part(solved, changed)
      connect()
      if (changed) {
        leads ??= personalLeads(pilot, rig)
        for (const update of leads) update()
      }
    }
    last = { ...pose }
  })
  return pilot
}

export function crewman(parent: T.Group, k: FlightKit, side: number) {
  const person = airman(parent, k, true, side < 0 ? 'Crew chief' : 'Door gunner')
  person.rotation.y = (side * Math.PI) / 2
  person.position.set(...doorStation.position(side))
  return person
}

// Armoured seat and outboard sliding wing, TM 55-1520-210-10 fig. 2-3.
// All the fittings here use mm relative to the top of the cushion.
export function armouredSeat(station: T.Group, k: FlightKit, side: number) {
  const parts = new T.Group()
  const { rod, block, mesh, tube } = workshop(parts)
  const { steel, dark, web } = k
  const armour = k.helmet.clone()
  armour.name = 'Seat frame'
  armour.color.set('#596050')
  const cover = k.leather.clone()
  cover.name = 'Headrest hide'
  cover.color.set('#464b39')
  const pad = k.cloth.clone()
  pad.name = 'Seat cushion'
  pad.color.set('#71745d')
  block([-16, -66, 0], [485, 54, 480], armour, 11)
  block([-25, -19, 0], [461, 84, 451], pad, 35)
  block([175, 240, 0], [86, 510, 382], pad, 40).rotation.z = -0.11
  block([207, 244, 0], [33, 620, 455], armour, 14).rotation.z = -0.11
  block([203, 484, 0], [67, 154, 241], cover, 29).rotation.z = -0.11
  rod([228, 486, -179], [228, 486, 179], 17, dark)
  for (const s of sides) {
    const z = 165 * s
    // Floor runners and the crossed height adjustment braces.
    block([15, ground + 12, z], [497, 27, 42], armour, 4)
    rod([-174, ground + 36, z], [151, -79, z], 18, armour, 18, 8)
    rod([180, ground + 36, z + 32 * s], [-159, -80, z + 32 * s], 18, armour, 18, 8)
    rod([190, ground + 22, z - 39 * s], [189, -74, z - 39 * s], 12, steel)
    rod([190, ground + 22, z - 39 * s], [189, -201, z - 39 * s], 18, dark, 16)
    for (const [x, y] of [
      [-174, -387],
      [179, -387],
      [0, -225],
      [-161, -87],
      [152, -87],
    ]) {
      rod([x, y, z - 15 * s], [x, y, z + 47 * s], 19, armour, 18, 12)
      rod([x, y, z + 45 * s], [x, y, z + 56 * s], 9, steel, 9, 6)
    }
    for (const x of [-215, 247]) rod([x, -406, z], [x, -389, z], 8, steel, 8, 6)
    // Swept edge of the armoured pan and vertical return beside the back.
    const edge = (u: number): P => [
      -251 + 465 * u,
      -55 + 66 * T.MathUtils.smoothstep(u, 0, 0.24) + 137 * T.MathUtils.smoothstep(u, 0.72, 1),
      235 * s,
    ]
    mesh(
      grid(
        21,
        3,
        (u, v) => {
          const [x, y, z] = edge(u)
          return [x, lerp(-82, y, v), z, u, v]
        },
        s < 0,
      ),
      armour,
    )
    tube(line(17, edge), 6, armour)
    tube(
      [
        [92, 201, z],
        [153, 344, z],
        [193, 390, z],
        [165, 437, 111 * s],
        [146, 393, 100 * s],
      ],
      6,
      web,
    )
    block([189, 422, 105 * s], [34, 42, 63], dark, 5)
    // Rounded lap belt through the slot on the side of the bucket.
    mesh(
      grid(
        16,
        3,
        (u, v) => {
          const t = PI * 0.5 * u
          return [56 - 157 * sin(t) + 48 * (v - 0.5), 35 + 72 * sin(2 * t), s * (235 - 83 * u * u), u, v]
        },
        s < 0,
      ),
      web,
    )
    const shield = s === side || k.aircraft === 'ah1g'
    const b = shield ? 299 : 253
    const wing = (u: number, v: number, thickness: number): P => {
      const x = 217 - u * (shield ? 306 : 109)
      const upper = 560 - 24 * u - 43 * T.MathUtils.smoothstep(u, 0.79, 1)
      const lower = shield ? 144 + 56 * u : 134
      return [x, lerp(lower, upper, v), s * (226 + thickness + (b - 226) * Math.min(u * 3, 1))]
    }
    for (const d of [0, 10])
      mesh(
        grid(18, 3, (u, v) => [...wing(u, v, d), u, v], s < 0 !== !!d),
        armour,
      )
    for (const v of [0, 1])
      tube(
        line(19, (u) => wing(u, v, 5)),
        6,
        armour,
      )
    rod(wing(1, 0, 5), wing(1, 1, 5), 6, armour)
    for (const v of [0.18, 0.87])
      for (const u of [0.46, 0.91]) rod(wing(u, v, 8), wing(u, v, 14), 6, steel, 6, 6)
    if (s === side) {
      block([28, 430, side * 310], [146, 32, 8], dark, 6)
      block([29, 430, side * 315], [119, 11, 6], steel, 3)
      rod([85, 429, side * 314], [85, 429, side * 329], 7, k.brass, 6)
    }
  }
  rod([-173, -388, -183], [-173, -388, 183], 13, armour)
  assemble(station, parts)
}

export function flightControls(station: T.Group, k: FlightKit, legend?: T.Material) {
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
  const { rubber, dark, steel } = k
  // Directional pedals have short pivoting risers. The boots rest on the bars.
  for (const s of sides) {
    const z = 122 * s
    rod([-842, ground, z], [-801, -303, z], 13, dark)
    rod([-801, -303, z], [-713, -320, z], 12, steel)
    const bar = (dz: number): P => [pedal.x * 1000, pedal.y * 1000, z + dz]
    rod(bar(-67), bar(67), 20, dark, 19)
    for (const f of [-1, 1]) rod(bar(67 * f), [-716, -282, z + 67 * f], 6, steel)
    rod(bar(-50), bar(50), pedal.radius * 1000, rubber)
  }
  // Dog-legged cyclic and the collapsible boot at its friction collar.
  if (!legend) {
    // The front Cobra station has side controls instead of a centre stick.
    assemble(station, parts)
    return
  }
  block([-374, ground + 20, 0], [135, 43, 123], dark, 12)
  for (let i = 0; i < 5; i++) {
    const y = ground + 39 + 16 * i
    rod([-374, y, 0], [-374, y + 18, 0], 52 - i * 6, rubber, 41 - i * 6, 16)
  }
  rod([-374, -311, 0], [-374, -287, 0], 24, steel, 27)
  tube(
    [
      [-374, -302, 0],
      [-373, -150, 0],
      [-369, 15, 0],
      [-361, 103, -3],
      [-296, 104, -32],
      [-287, 136, -32],
    ],
    15,
    dark,
  )
  rod(mm(cyclic.start), mm(cyclic.end), cyclic.radius * 1000, rubber, 16)
  block([-285, 223, -32], [44, 40, 47], rubber, 10)
  rod([-282, 236, -31], [-281, 248, -31], 9, dark, 11, 10)
  rod([-273, 222, -52], [-272, 222, -62], 6, k.stripe)
  rod([-303, 214, -32], [-319, 193, -32], 5, steel, 3)
  // Collective, or the Chinook thrust rod, to the left of each seat. The control
  // box is canted toward the occupant, just beyond the gripping fingers.
  block([79, -217, 224], [147, 399, 63], dark, 12)
  rod(lever(105), lever(-173), 18, dark, 14, 16)
  rod(lever(-147), lever(-177), 24, steel, 21, 16)
  rod(mm(collective.start), mm(collective.end), collective.radius * 1000, rubber, 18, 20)
  const chinook = k.aircraft === 'ch47a'
  if (!chinook) for (const x of [-178, -186, -192, -321, -329]) rod(lever(x), lever(x - 5), 21, dark, 21, 12)
  const tilt = -0.389
  block(lever(-352), [60, 64, 96], dark, 6).rotation.z = tilt
  const onBox = (u: number, v: number, h: number): P => {
    const d = v - 26
    return [-352 + d * cos(tilt) - h * sin(tilt), 129.38 + d * sin(tilt) + h * cos(tilt), 268 - u]
  }
  workshop(parts).mesh(
    grid(2, 2, (u, v) => [...onBox(u * 88, v * 52, 32.4), u, v], true),
    legend,
  )
  if (chinook) {
    for (const x of [11, 23, 72]) {
      block(onBox(x, 26, 36), [13, 9, 10], rubber, 1.8).rotation.z = tilt
      for (let i = -2; i <= 2; i++)
        rod(onBox(x - 4, 26 + i * 2.35, 41), onBox(x + 4, 26 + i * 2.35, 41), 0.7, dark, 0.7, 6)
    }
    for (let i = 0; i < 5; i++)
      rod(onBox(46, 26, 32 + 2 * i), onBox(46, 26, 34 + 2 * i), 9 - i, rubber, 8 - i, 12)
    rod(onBox(46, 26, 41), onBox(46, 21, 51), 4, dark, 6, 12)
    rod([-348, 102, 224], [-299, 84, 224], 6, dark, 5, 10)
    assemble(station, parts)
    return
  }
  for (const u of [15, 44, 73]) {
    rod(onBox(u, 23, 32), onBox(u, 23, 36), 6, steel, 5.6, 6)
    if (u === 44) rod(onBox(u, 23, 36), onBox(u, 23, 47), 7, rubber, 6.6, 9)
    else rod(onBox(u, 23, 36), onBox(u, 18, 46), 2, steel, 2.4, 8)
  }
  rod(onBox(72, 44, 32), onBox(72, 44, 38), 5, k.stripe)
  block(lever(-395), [37, 49, 65], rubber, 5).rotation.z = tilt
  for (const z of [210, 238]) rod([-386, 164, z], [-378, 185, z], 3, steel, 4, 8)
  rod([-363, 101, 227], [-360, 79, 227], 4, steel, 4)
  assemble(station, parts)
}

export function armyKit(id: 'uh1h' | 'ah1g' | 'ch47a') {
  const k = flightKit('usaf', 'usaf', false, id)
  k.badge = undefined
  k.helmet.name = 'Olive fibreglass'
  k.helmet.color.set('#636845')
  k.cloth.color.set('#778061')
  k.web.color.set('#969c79')
  k.glove.color.set('#878d78')
  k.vest.color.set('#586044')
  k.leather.color.set('#353531')
  k.edge.color.set('#35342e')
  k.visor.color.set('#252c2c')
  k.visor.metalness = 0.47
  return k
}

export function flightDeck(root: T.Group) {
  const k = armyKit('uh1h')
  const legend = collectivePlate()
  for (const s of sides) {
    const station = new T.Group()
    station.name = s < 0 ? 'Pilot station' : 'Copilot station'
    root.add(station)
    station.position.set(seatX, height, offset * s)
    armouredSeat(station, k, s)
    flightControls(station, k, legend)
    airman(station, k, false, s < 0 ? 'Pilot' : 'Copilot')
    if (s < 0) {
      switches(station, k, false)
      switches(station, k, true)
    }
  }
  instruments(root, k)
  return k
}
