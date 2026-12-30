import * as T from 'three'
import { grid, section, workshop, type P } from './geometry'
import type { RigSide } from './characterRig'
import { assembleSkin, type Grip } from './crewContacts'
import { twill } from './crewUniform'
import { assemble, type FlightKit } from './flightKit'

const { sin, cos, PI } = Math
const metres = ([x, y, z]: P): P => [x / 1000, y / 1000, z / 1000]
const bar = (a: P, b: P, r: number): Grip => ({ start: metres(a), end: metres(b), radius: r / 1000 })
const upright = (x: number, y: number, z: number, r: number, below = 45, above = 50) =>
  bar([x, y - below, z], [x, y + above, z], r)

// Measured in the local seat frame, in mm. The station already turns to face
// aft for the flexible guns. A negative side always denotes the wearer's right.
function control(id: string, rear: boolean, s: number): Grip {
  const right = s < 0
  switch (id) {
    case 'bf110':
      // MG 15 stock and cradle, relative to (4018,383,0), yawed 180 degrees.
      if (rear)
        return right ? bar([-235, 204, -99], [-299, 285, -87], 19) : bar([-214, 218, 92], [-328, 270, 92], 18)
      return right ? bar([-237, 146, -22], [-229, 256, -22], 22) : bar([-219, 218, 231], [-219, 218, 290], 19)
    case 'p51':
      return right ? upright(-246, 194, -24, 18) : upright(-214, 218, 212, 18, 10, 35)
    case 'p38':
      return right ? upright(-245, 185, -123, 17.5, 32, 50) : bar([-214, 218, 226], [-214, 218, 250], 19)
    case 'bf109':
      return right ? upright(-226, 196, -24, 17) : upright(-196, 214, 184, 16, 10, 35)
    case 'fw190':
      return right ? upright(-234, 192, -26, 17) : upright(-206, 212, 202, 17, 10, 35)
    case 'stuka':
      if (rear) return bar([-249, 217, 140 * s], [-320, 350, 55 * s], 23)
      return right ? upright(-223, 198, -29, 16, 41, 46) : upright(-217, 201, 223, 16, 41, 46)
    case 'il2':
      if (rear) return bar([-230, 135, 142 * s], [-376, 280, 44 * s], 19)
      return right ? bar([-215, 133, -36], [-198, 248, -36], 24) : bar([-205, 206, 180], [-205, 206, 259], 19)
    case 'spitfire':
    case 'hurricane':
      // The four fingers span a short arc of the spade grip.
      if (right) return upright(-204, id === 'hurricane' ? 227 : 229, -46, 11, 32, 32)
      return id === 'hurricane'
        ? bar([-178, 231, 188], [-178, 231, 237], 12)
        : bar([-178, 232, 183], [-178, 232, 220], 11)
    case 'f4':
      if (rear) return upright(-303, 173, 204 * s, 16, 41, 52)
      return right ? upright(-287, 173, -32, 16, 41, 52) : upright(-280, 180, 215, 16, 41, 52)
    case 'mig21':
      return right ? upright(-287, 173, -20, 17, 41, 52) : upright(-270, 170, 205, 17, 41, 52)
    case 'f5a':
      return right
        ? bar([-296, 118, -32], [-284, 217, -32], 16.5)
        : bar([-280, 180, 187], [-280, 180, 253], 21)
    case 'f8e':
    case 'f105d':
      if (!right) return bar([-279, 180, 189.5], [-279, 180, 258.5], 22)
      return id === 'f8e'
        ? bar([-292, 126, -32], [-284, 214, -32], 16.5)
        : bar([-293, 137, -32], [-284, 217, -32], 17)
    case 'a1h':
      return right ? upright(-289, 165, -32, 21, 60, 60) : bar([-279, 184, 184], [-279, 184, 267], 26)
    default:
      throw new Error('Missing crew station for ' + id)
  }
}

// Heel and pedal contacts. A recessed heel trough and a rudder crossbar
// complete the stations with no modelled foot controls. Rear crew have a
// level footrest instead. The Hurricane, Bf 110 and A-1H have their own pedals.
function footwell(aircraft: string, rear: boolean) {
  if (rear)
    return {
      floor: aircraft === 'bf110' ? -309.5 : -315,
      heel: -310,
      offset: 118,
      angle: 0,
      existing: aircraft === 'bf110',
    }
  const pedals = (floor: number, heel: number, offset: number, x: number, y: number, r: number) => {
    const dx = heel - x,
      dy = y - floor
    return {
      floor,
      heel,
      offset,
      angle: Math.atan2(dy, dx) + Math.asin(r / Math.hypot(dx, dy)),
      existing: true,
    }
  }
  if (aircraft === 'hurricane') return pedals(-185, -374, 136, -516, -112, 12)
  if (aircraft === 'bf110') {
    // Upper aft corner of the radiused pedal, inclined 0.28 radians.
    const x = -486 + 12.5 * cos(0.28) - 14 * sin(0.28),
      y = -139 + 12.5 * sin(0.28) + 14 * cos(0.28)
    return pedals(-348.5, -429, 112, x, y, 7)
  }
  if (aircraft === 'a1h') return pedals(-227.5, -375.28, 139, -407.94, -93, 3)
  const floors: Record<string, number> = {
    bf109: -320,
    fw190: -300,
    p51: -320,
    p38: -315,
    f5a: -320,
    f8e: -320,
    f105d: -320,
  }
  const floor = floors[aircraft] ?? -310
  return {
    // The top of the heel plate stands 6 mm above the floor.
    floor: floor + 6,
    heel: aircraft === 'bf109' ? -413 : -435,
    offset: 120,
    angle: 0.68,
    existing: false,
  }
}

export function aviatorStation(k: FlightKit, rear: boolean) {
  return { grip: (side: number) => control(k.aircraft, rear, side), ...footwell(k.aircraft, rear) }
}

export function aviatorLegs(parent: T.Group, k: FlightKit, rear: boolean, limbs: [RigSide, RigSide]) {
  const { floor, heel, offset, angle, existing } = aviatorStation(k, rear)
  const parts = new T.Group(),
    fittings = new T.Group()
  const { mesh, block, rod, tube } = workshop(parts)
  const fixed = workshop(fittings)
  const restrained = k.aircraft === 'f8e' || k.aircraft === 'f105d'
  // The three dedicated ejection seats already include the pan below the
  // parachute pack. The common station supplies only a padded backrest.
  if (!restrained && k.aircraft !== 'f5a' && !(rear && k.aircraft === 'il2')) {
    fixed.block([10, -27, 0], [345, 43, 372], k.dark, 12)
    fixed.block([10, -8, 0], [337, 26, 355], k.leather, 11)
    for (const s of [-1, 1]) fixed.rod([149, -29, s * 165], [152, 72, s * 165], 12, k.dark, 12, 8)
  }
  const leather = k.leather.clone()
  leather.name = 'Flying boots'
  leather.color.set(k.service === 'usaaf' ? '#463123' : '#2d2926')
  for (const s of [-1, 1]) {
    const z = offset * s
    const shoe = (f: number, h: number, lateral = 0): P => [
      heel - f * cos(angle) + h * sin(angle),
      floor + f * sin(angle) + h * cos(angle),
      z + lateral,
    ]
    if (!existing) {
      const length = rear ? 252 : 116
      fixed.block([heel - length / 2 + 5, floor - 5, z], [length, 10, 117], k.dark, 3)
      if (!rear) {
        const [x, y] = shoe(174, -13)
        fixed.rod([x, y, z - 55], [x, y, z + 55], 13, k.rubber, 13, 12)
        fixed.rod([x, y, z], [x - 48, floor - 8, z], 10, k.dark, 12, 8)
        fixed.rod([x - 48, floor - 8, z], [heel - 99, floor - 8, z], 7, k.dark, 7, 8)
      }
    }
    const side = s < 0 ? 0 : 1,
      limb = limbs[side]
    const start = parts.children.length
    const ankle = new T.Vector3(...shoe(57, 73))
    const knee = new T.Vector3(restrained ? -300 : -311, restrained ? 83 : 63, (restrained ? 110 : 121) * s)
    limb.hip.set(-0.007, 0.066, s * 0.089)
    limb.knee.copy(knee).multiplyScalar(0.001)
    limb.ankle.copy(ankle).multiplyScalar(0.001)
    limb.toe.set(...metres(shoe(212, 32)))
    // Flatten the seat side of the cloth. The outer seam rides the same
    // creases as the leg and follows the slight outward angle at the knee.
    const thigh = (u: number, v: number): P => {
      const a = 2 * PI * v
      const r = 75 - 14 * u + 2.7 * sin(30 * u + 2 * sin(a + s)) + 1.4 * sin(54 * u + 3 * cos(a))
      return [
        -7 + (knee.x + 7) * u,
        Math.max(-3, 66 + (knee.y - 66) * u + r * cos(a)),
        89 * s + (knee.z - 89 * s) * u + s * r * 0.89 * sin(a),
      ]
    }
    mesh(
      grid(21, 14, (u, v) => [...thigh(u, v), ...twill(k, u * 300, v * 421)], s < 0),
      k.cloth,
    )
    tube(
      Array.from({ length: 16 }, (_, i) => thigh(i / 15, 0.24)),
      1.6,
      k.web,
    )
    block(knee.toArray(), [117, 124, 111], k.cloth, 43)
    if (restrained)
      tube(
        [
          [-143, -39, 77 * s],
          [-176, 16, 80 * s],
          [-217, 18, 119 * s],
          [-284, 9, 142 * s],
        ],
        4,
        k.web,
      )
    const shin = (f: number): P => knee.clone().lerp(ankle, f).toArray()
    rod(shin(0.04), shin(0.73), 55, k.cloth, 47, 14)
    rod(shin(0.58), shin(1), 50, leather, 45, 14)
    rod(shin(0.6), shin(0.664), 52, k.edge, 51, 14)
    const boot = parts.children.length
    block(shoe(118, 9), [236, 18, 100], k.rubber, 7).rotation.z = -angle
    // Square heel breast, rounded toe cap and a narrowing instep.
    mesh(new T.BoxGeometry(10, 10, 79), k.rubber, shoe(5, 5)).rotation.z = -angle
    const rows = [
      [3, 15, 1],
      [15, 88, 41],
      [53, 103, 48],
      [94, 107, 44],
      [156, 73, 48],
      [207, 66, 47],
      [233, 15, 1],
    ]
    mesh(
      grid(18, 10, (u, v) => {
        const f = 3 + 230 * u,
          [h, w] = section(rows, f),
          a = (v - 0.5) * PI
        return [...shoe(f, 15 + (h - 15) * cos(a), w * sin(a)), 1.4 * u, v]
      }),
      leather,
    )
    for (let i = start; i < parts.children.length; i++) {
      const data = parts.children[i].userData
      data.side = side
      data.boot = i >= boot
    }
  }
  if (parent.parent instanceof T.Group && fittings.children.length) assemble(parent.parent, fittings)
  return assembleSkin(parent, parts, (piece) => (piece.userData.boot ? 'boot' : 'leg'))
}
