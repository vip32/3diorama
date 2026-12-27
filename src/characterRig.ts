import { Bone, Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

// Station-local metres. Forward is -X, up is +Y and the wearer's left is +Z.
// Digit paths run from the knuckle to the tip, in the order used by the glove.
export interface RigSide {
  shoulder: Vector3
  elbow: Vector3
  wrist: Vector3
  palm: Vector3
  digits: Vector3[][]
  hip: Vector3
  knee: Vector3
  ankle: Vector3
  toe: Vector3
}

export interface RigRest {
  pelvis: Vector3
  lumbar: Vector3
  chest: Vector3
  neck: Vector3
  head: Vector3
  sides: [RigSide, RigSide]
  clearance?: (joints: readonly Vector3[]) => boolean
}

// Degrees, relative to the authored stance. Positive pitch looks up.
// Optional extra flexion per digit is shared across its articulated segments.
export interface RigPose {
  lean: number
  sideLean: number
  twist: number
  yaw?: number
  pitch?: number
  curls?: number[][]
}

export const trunk = { pelvis: 0, lumbar: 1, chest: 2, neck: 3, head: 4 } as const
const rad = MathUtils.degToRad

// The two lengths and the bend plane come from the fitted rest pose. Transport
// that plane with the line of reach, keeping each elbow/knee on its own side.
function limb(a: Vector3, b: Vector3, c: Vector3, fallback: Vector3) {
  const upper = b.clone().sub(a)
  const lower = c.clone().sub(b)
  const length = upper.length()
  const distal = lower.length()
  const line = c.clone().sub(a).normalize()
  const bend = upper.clone().projectOnPlane(line)
  if (bend.lengthSq() < 1e-14) bend.copy(fallback).projectOnPlane(line)
  if (bend.lengthSq() < 1e-14) bend.set(0, 0, 1).projectOnPlane(line)
  bend.normalize()
  upper.normalize()
  lower.normalize()

  const axis = new Vector3()
  const swing = new Quaternion()
  const direction = new Vector3()
  const from = new Vector3()
  return (start: Vector3, mid: Vector3, first: Quaternion, second: Quaternion) => {
    const d = axis.subVectors(c, start).length()
    if (d > length + distal || d < Math.abs(length - distal) || d < 1e-9) return false
    axis.normalize()
    swing.setFromUnitVectors(line, axis)
    const along = (length * length - distal * distal + d * d) / (2 * d)
    const height = Math.sqrt(Math.max(0, length * length - along * along))
    mid
      .copy(start)
      .addScaledVector(axis, along)
      .addScaledVector(direction.copy(bend).applyQuaternion(swing), height)
    first
      .setFromUnitVectors(
        from.copy(upper).applyQuaternion(swing),
        direction.subVectors(mid, start).normalize(),
      )
      .multiply(swing)
    second
      .setFromUnitVectors(from.copy(lower).applyQuaternion(swing), direction.subVectors(c, mid).normalize())
      .multiply(swing)
    return true
  }
}

// Find the last safe point on the requested pose change. Always start from
// the authored pose so editing, undoing and revisiting a preset agree.
function allowed(test: (scale: number) => boolean) {
  if (test(1)) return 1
  let low = 0,
    high = 1
  for (let i = 0; i < 18; i++) {
    const k = (low + high) / 2
    if (test(k)) low = k
    else high = k
  }
  test(low)
  return low
}

export function createCharacterRig(bind: RigRest) {
  const bones: Bone[] = []
  const parents: number[] = []
  const rest: Vector3[] = []
  function add(name: string, origin: Vector3, parent = -1) {
    const bone = new Bone()
    bone.name = name
    bone.position.copy(origin)
    if (parent >= 0) {
      bones[parent].add(bone)
      bone.position.sub(rest[parent])
    }
    parents.push(parent)
    rest.push(origin.clone())
    return bones.push(bone) - 1
  }

  const { pelvis, lumbar, chest, neck, head } = trunk
  add('pelvis', bind.pelvis)
  add('lumbar', bind.lumbar, pelvis)
  add('chest', bind.chest, lumbar)
  add('neck', bind.neck, chest)
  add('head', bind.head, neck)
  function side(input: RigSide, prefix: string) {
    const joint = (name: string, point: Vector3, parent: number) => add(prefix + name, point, parent)
    const clavicle = joint('clavicle', bind.chest, chest)
    const upperArm = joint('upperArm', input.shoulder, clavicle)
    const forearm = joint('forearm', input.elbow, upperArm)
    const hand = joint('hand', input.wrist, forearm)
    const palm = joint('palm', input.palm, hand)
    const digits = input.digits.map((points, digit) => {
      let parent = palm
      return points.map((point, i) => (parent = joint('digit' + digit + '_' + i, point, parent)))
    })
    const thigh = joint('thigh', input.hip, pelvis)
    const shin = joint('shin', input.knee, thigh)
    const foot = joint('foot', input.ankle, shin)
    const toe = joint('toe', input.toe, foot)
    return { clavicle, upperArm, forearm, hand, palm, digits, thigh, shin, foot, toe }
  }
  const sides = [side(bind.sides[0], 'R_'), side(bind.sides[1], 'L_')] as const
  const joints = rest.map((point) => point.clone())
  const rotations = rest.map(() => new Quaternion())
  const matrices = rest.map(() => new Matrix4())
  const euler = new Euler()
  const delta = new Quaternion()
  const offset = new Vector3()

  function inherit(index: number) {
    const parent = parents[index]
    joints[index].copy(bones[index].position).applyQuaternion(rotations[parent]).add(joints[parent])
    rotations[index].copy(rotations[parent])
  }

  const limbs = sides.map(({ upperArm, forearm, hand, palm, thigh, shin, foot, digits }) => {
    const arm = limb(rest[upperArm], rest[forearm], rest[hand], new Vector3(0, -1, 0))
    const leg = limb(rest[thigh], rest[shin], rest[foot], new Vector3(-1, 0, 0))
    const legLength = rest[thigh].distanceTo(rest[shin]) + rest[shin].distanceTo(rest[foot])
    const axes = digits.map((chain) => {
      // Consecutive phalanges describe the local flexion axis, including
      // the opposing thumb. Straight fingers fall back to the palm plane.
      const axis = new Vector3()
      for (let i = 2; i < chain.length; i++) {
        const a = rest[chain[i - 2]],
          b = rest[chain[i - 1]],
          c = rest[chain[i]]
        axis.crossVectors(offset.subVectors(b, a), c.clone().sub(b))
        if (axis.lengthSq() > 1e-14) return axis.normalize()
      }
      if (chain.length < 2) return axis
      const base = rest[chain[0]]
      const direction = rest[chain[1]].clone().sub(base).normalize()
      axis.crossVectors(direction, offset.subVectors(rest[palm], base))
      if (axis.lengthSq() < 1e-14) axis.set(0, 0, 1).projectOnPlane(direction)
      if (axis.lengthSq() < 1e-14) axis.set(0, 1, 0).projectOnPlane(direction)
      return axis.normalize()
    })
    return { arm, leg, axes, legLength }
  })

  function torso(pose: RigPose, amount: number) {
    const lean = rad(pose.lean) * amount
    const lateral = rad(pose.sideLean) * amount
    const turn = rad(pose.twist) * amount
    if (!lean && !lateral && !turn) {
      for (let i = 0; i < joints.length; i++) {
        joints[i].copy(rest[i])
        rotations[i].identity()
      }
      return true
    }
    // A small pelvic shift loads the supporting leg without rolling the
    // seated hips. Flexion is shared between the waist and thoracic spine.
    offset.set(-0.025 * lean, 0, 0.038 * lateral)
    // In a standing pose a straight leg has no extension left. Lower the
    // hips just enough to follow the arc around its planted ankle.
    for (const [i, { thigh, foot }] of sides.entries()) {
      const hip = rest[thigh],
        ankle = rest[foot]
      const x = hip.x + offset.x - ankle.x,
        z = hip.z + offset.z - ankle.z
      const heightSquared = limbs[i].legLength ** 2 - x * x - z * z
      if (heightSquared < 0) return false
      offset.y = Math.min(offset.y, Math.sqrt(heightSquared) - (hip.y - ankle.y) - 1e-10)
    }
    joints[pelvis].copy(rest[pelvis]).add(offset)
    inherit(lumbar)
    rotations[lumbar].setFromEuler(euler.set(lateral * 0.6, turn * 0.45, lean * 0.6, 'XZY'))
    inherit(chest)
    rotations[chest].setFromEuler(euler.set(lateral, turn, lean, 'XZY'))
    inherit(neck)
    for (const [i, s] of sides.entries()) {
      inherit(s.clavicle)
      inherit(s.upperArm)
      inherit(s.thigh)
      if (!limbs[i].arm(joints[s.upperArm], joints[s.forearm], rotations[s.upperArm], rotations[s.forearm]))
        return false
      if (!limbs[i].leg(joints[s.thigh], joints[s.shin], rotations[s.thigh], rotations[s.shin])) return false
    }
    return true
  }

  function detail(pose: RigPose, amount: number) {
    const yaw = rad(pose.yaw ?? 0) * amount
    const pitch = rad(pose.pitch ?? 0) * amount
    if (yaw || pitch || !rotations[chest].equals(identity)) {
      rotations[neck].multiply(delta.setFromEuler(euler.set(0, yaw, -pitch, 'YZX')))
      inherit(head)
    }
    for (const [i, s] of sides.entries()) {
      for (const [j, chain] of s.digits.entries()) {
        const curl = rad(pose.curls?.[i]?.[j] ?? 0) * amount
        if (!curl) {
          for (const index of chain) {
            joints[index].copy(rest[index])
            rotations[index].identity()
          }
          continue
        }
        delta.setFromAxisAngle(limbs[i].axes[j], curl / Math.max(1, chain.length - 1))
        for (const index of chain) {
          inherit(index)
          if (index !== chain.at(-1)) rotations[index].multiply(delta)
        }
      }
    }
  }

  // Matrices transform rest vertices directly in station space. The actual
  // hierarchy stores local rotations so it can also drive a Three skeleton.
  const identity = new Quaternion()
  function solve(pose: RigPose): RigPose {
    const reach = allowed((k) => torso(pose, k))
    const clear = allowed((k) => {
      if (k !== 1 && !torso(pose, k * reach)) return false
      detail(pose, k)
      return bind.clearance?.(joints) ?? true
    })
    bones[pelvis].position.copy(joints[pelvis])
    for (const [i, bone] of bones.entries()) {
      const q = rotations[i]
      if (i === pelvis) bone.quaternion.copy(q)
      else bone.quaternion.copy(rotations[parents[i]]).invert().multiply(q)
      matrices[i]
        .makeRotationFromQuaternion(q)
        .setPosition(offset.copy(rest[i]).applyQuaternion(q).negate().add(joints[i]))
    }
    bones[pelvis].updateMatrixWorld(true)
    const result = { ...pose }
    result.lean *= reach * clear
    result.sideLean *= reach * clear
    result.twist *= reach * clear
    if (result.yaw !== undefined) result.yaw *= clear
    if (result.pitch !== undefined) result.pitch *= clear
    if (result.curls && clear < 1) result.curls = result.curls.map((row) => row.map((angle) => angle * clear))
    return result
  }

  bones[pelvis].updateMatrixWorld(true)
  return { solve, bones, joints, matrices, rest, sides }
}

export type CharacterRig = ReturnType<typeof createCharacterRig>
