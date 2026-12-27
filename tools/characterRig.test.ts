import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, Vector3 } from 'three'
import { bindSkin } from '../src/characterSkin'
import { createCharacterRig, trunk, type CharacterRig, type RigRest } from '../src/characterRig'

const neutral = { lean: 0, sideLean: 0, twist: 0 }
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

// A small fitted test station with both hands wrapped around vertical handles.
function station(): RigRest {
  function side(s: number) {
    return {
      shoulder: v(0.004, 0.295, 0.176 * s),
      elbow: v(-0.034, 0.089 + 0.009 * s, 0.207 * s),
      wrist: v(-0.25, 0.16, 0.12 * s),
      palm: v(-0.27, 0.17, 0.11 * s),
      digits: Array.from({ length: 5 }, (_, i) =>
        [0.3, 1, 2.1, 3.2, 3.8].map((t) =>
          v(-0.3 + 0.03 * Math.cos(t), 0.21 - i * 0.018, (0.1 + 0.03 * Math.sin(t)) * s),
        ),
      ),
      hip: v(-0.007, 0.066, 0.089 * s),
      knee: v(-0.345, 0.044, 0.122 * s),
      ankle: v(-0.38, -0.33, 0.122 * s),
      toe: v(-0.55, -0.38, 0.122 * s),
    }
  }
  return {
    pelvis: v(0, 0.067, 0),
    lumbar: v(0, 0.161, 0),
    chest: v(0, 0.292, 0),
    neck: v(0, 0.486, 0),
    head: v(-0.011, 0.55, 0),
    sides: [side(-1), side(1)],
  }
}

function connected({ bones, joints, rest, matrices }: CharacterRig) {
  for (const [i, bone] of bones.entries()) {
    const world = bone.matrixWorld
    assert(new Vector3().setFromMatrixPosition(world).distanceTo(joints[i]) < 1e-10, bone.name)
    const probe = v(0.03, 0.01, -0.02)
    const local = probe.clone().applyMatrix4(world)
    const skinned = probe.add(rest[i]).applyMatrix4(matrices[i])
    assert(local.distanceTo(skinned) < 1e-10, bone.name)
    if (i === trunk.pelvis) continue
    const parent = bones.findIndex((b) => b === bone.parent)
    assert(parent >= 0)
    const length = rest[i].distanceTo(rest[parent])
    assert(Math.abs(joints[i].distanceTo(joints[parent]) - length) < 1e-10, bone.name)
  }
}

test('spine motion keeps the complete grip and boot planted across the seated range', () => {
  const rig = createCharacterRig(station())
  const { sides, rest, joints, matrices } = rig
  for (const lean of [0, 7, 15])
    for (const sideLean of [-6, 0, 6])
      for (const twist of [-8, 0, 8]) {
        const pose = { lean, sideLean, twist, yaw: 35, pitch: -12 }
        assert.deepEqual(rig.solve(pose), pose)
        connected(rig)
        for (const s of sides) {
          for (const i of [s.hand, s.palm, ...s.digits.flat(), s.foot, s.toe]) {
            assert(joints[i].equals(rest[i]))
            assert(matrices[i].equals(new Matrix4()))
          }
        }
      }
  assert(joints[trunk.head].x < rest[trunk.head].x - 0.06)
  assert(joints[trunk.neck].z > rest[trunk.neck].z + 0.02)
  for (const s of sides) {
    assert(joints[s.forearm].distanceTo(rest[s.forearm]) > 0.005)
    assert(joints[s.shin].distanceTo(rest[s.shin]) > 0.001)
  }
})

test('neck pivots at the collar and a single finger can release without moving its neighbours', () => {
  const rig = createCharacterRig(station())
  const { joints, rest, sides, matrices } = rig
  const pose = { ...neutral, yaw: 38, pitch: 19, curls: [[0, -35]] }
  rig.solve(pose)
  connected(rig)
  assert(joints[trunk.neck].equals(rest[trunk.neck]))
  const gaze = v(-1, 0, 0).transformDirection(matrices[trunk.head])
  assert(gaze.z > 0.5 && gaze.y > 0.3)
  const [base, ...finger] = sides[0].digits[1]
  assert(joints[base].distanceTo(rest[base]) < 1e-12)
  for (const i of finger) assert(joints[i].distanceTo(rest[i]) > 0.001)
  for (const i of [...sides[0].digits[0], ...sides[1].digits.flat()]) assert(joints[i].equals(rest[i]))
  const snapshot = matrices.map((m) => m.clone())
  for (let n = 0; n < 40; n++) rig.solve({ lean: 10, sideLean: 6, twist: n % 9 })
  rig.solve(pose)
  assert.deepEqual(matrices, snapshot)
  rig.solve(neutral)
  assert.deepEqual(joints, rest)
  assert(matrices.every((m) => m.equals(new Matrix4())))
})

test('an almost extended arm limits a twist without pulling its wrist loose or restricting head yaw', () => {
  const bind = station()
  const left = bind.sides[1]
  left.elbow.copy(left.shoulder).lerp(left.wrist, 0.5).y -= 0.02
  const rig = createCharacterRig(bind)
  const result = rig.solve({ ...neutral, twist: 8, yaw: -36 })
  assert(result.twist > 0 && result.twist < 8)
  assert.equal(result.yaw, -36)
  const { upperArm, hand } = rig.sides[1]
  const reach = left.shoulder.distanceTo(left.elbow) + left.elbow.distanceTo(left.wrist)
  assert(Math.abs(rig.joints[upperArm].distanceTo(rig.joints[hand]) - reach) < 1e-6)
  connected(rig)
})

test('a standing rig stops at station geometry and reports the pose that actually fits', () => {
  const bind = station()
  for (const s of bind.sides) {
    s.ankle.set(s.hip.x, -0.7, s.hip.z)
    s.knee.copy(s.hip).lerp(s.ankle, 0.5)
    s.toe.set(-0.19, -0.78, s.hip.z)
  }
  bind.clearance = (points) => points[trunk.head].x >= -0.06
  const rig = createCharacterRig(bind)
  const solved = rig.solve({ ...neutral, lean: 15 })
  assert(solved.lean > 0 && solved.lean < 15)
  assert(rig.joints[trunk.pelvis].y < bind.pelvis.y)
  assert(bind.clearance(rig.joints))
  assert(Math.abs(rig.joints[trunk.head].x + 0.06) < 1e-6)
  connected(rig)
  const snapshot = rig.joints.map((point) => point.clone())
  assert.deepEqual(rig.solve(solved), solved)
  for (const [i, p] of snapshot.entries()) assert(p.distanceTo(rig.joints[i]) < 1e-10)
})

test('skinned fingertips follow their own phalanges and reset even when posture is unchanged', () => {
  const rig = createCharacterRig(station())
  const { digits } = rig.sides[0]
  const geometry = new BufferGeometry().setFromPoints(
    digits.slice(0, 2).map((chain) => rig.rest[chain.at(-1)!]),
  )
  geometry.setAttribute('normal', new Float32BufferAttribute([1, 0, 0, 1, 0, 0], 3))
  const bind = bindSkin(
    new Mesh(geometry),
    rig,
    [0, 1].map((digit) => ({ region: 'hand', side: 0, digit, end: digit + 1 })),
  )
  const { position, normal } = geometry.attributes
  const rest = position.array.slice()
  bind(rig.solve({ ...neutral, curls: [[-30]] }), false)
  const tip = rig.joints[digits[0].at(-1)!]
  assert(new Vector3().fromBufferAttribute(position, 0).distanceTo(tip) < 1e-6)
  assert.notDeepEqual(position.array.slice(0, 3), rest.slice(0, 3))
  assert.deepEqual(position.array.slice(3), rest.slice(3))
  assert(Math.abs(new Vector3().fromBufferAttribute(normal, 0).length() - 1) < 1e-6)
  bind(rig.solve(neutral), false)
  assert.deepEqual(position.array, rest)
})
