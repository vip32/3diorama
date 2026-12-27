import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas } from '@napi-rs/canvas'
import { CatmullRomCurve3, Group, Mesh, Vector3 } from 'three'
import { flightKit } from '../src/flightKit'
import { flightSuit } from '../src/flightSuit'
import { fittedSleeve, personalKit, twill } from '../src/crewUniform'
import { grasp, type Grip } from '../src/crewContacts'
import { doorStation } from '../src/uh1hDoors'

Object.assign(globalThis, { document: { createElement: () => createCanvas(1, 1) } })
const shared = flightKit('usaf')

test('Army clothing is cut separately from the same rolls without changing jet crew or cabin materials', () => {
  const base = shared.cloth.color.clone()
  const kits = [0, 1, 2, 3].map((i) => personalKit(shared, i))
  assert.equal(new Set(kits.map((k) => k.cloth.color.getHex())).size, 4)
  assert.equal(new Set(kits.map((k) => twill(k, 0, 0)[0])).size, 4)
  for (const k of kits) {
    assert.equal(k.badge, undefined)
    assert.equal(k.cloth.map, shared.cloth.map)
    assert.equal(k.glove.map, shared.leather.map)
    assert.equal(k.edge.bumpMap, shared.cloth.bumpMap)
    assert.equal(k.glove.name, 'Gauntlet')
    assert.notEqual(k.glove, k.leather)
  }
  assert(shared.badge && shared.cloth.color.equals(base))
})

test('only the left upper sleeve carries pocket hardware', () => {
  const shirt = new Group(),
    hands = new Group()
  const kit = personalKit(shared, 0)
  flightSuit(shirt, hands, kit, true, (s, elbow) => grasp(hands, kit, doorStation.grip(s), s, elbow))
  const pulls = shirt.children.filter(
    (p) => p instanceof Mesh && p.material === kit.steel && p.userData.upperSleeve,
  )
  assert(pulls.length > 0)
  for (const pull of pulls) {
    assert(pull instanceof Mesh)
    const p = pull.geometry.attributes.position
    for (let i = 0; i < p.count; i++) assert(p.getZ(i) + pull.position.z > 180)
  }
})

test('finger leather, glove backs and piping clear the spade grips, cyclic and collective', () => {
  const kit = personalKit(shared, 1)
  const controls: [number, Grip][] = [
    [-1, doorStation.grip(-1)],
    [1, doorStation.grip(1)],
    [-1, { start: [-0.29, 0.12, -0.032], end: [-0.285, 0.219, -0.032], radius: 0.017 }],
    [1, { start: [-0.174, 0.06174, 0.224], end: [-0.33, 0.12102, 0.224], radius: 0.019 }],
  ]
  for (const [side, grip] of controls) {
    const hand = new Group()
    const joints = { palm: new Vector3(), digits: [] as Vector3[][] }
    const cabin = grip.radius === 0.016
    const elbow = new Vector3(cabin ? -34 : 4, 89 + 9 * side, 207 * side)
    const { wrist, palm } = grasp(hand, kit, grip, side, elbow, joints)
    const bend = elbow.clone().lerp(wrist, 0.42)
    bend.y -= 13
    bend.z += side * 13
    const start = hand.children.length
    fittedSleeve(hand, kit, new CatmullRomCurve3([elbow, bend, wrist]), side, palm)
    const glove = hand.children.slice(start).find((m) => m instanceof Mesh && m.material === kit.edge)
    assert(glove instanceof Mesh)
    const seam = glove.geometry.attributes.position
    const uv = glove.geometry.attributes.uv
    const end = Math.max(...Array.from({ length: seam.count }, (_, i) => uv.getX(i)))
    for (let i = 0; i < seam.count; i++) {
      if (uv.getX(i) !== end) continue
      assert(
        new Vector3().fromBufferAttribute(seam, i).distanceTo(palm) < 19,
        'open end of glove must sit inside palm',
      )
    }
    assert.equal(joints.digits.length, 5)
    const origin = new Vector3(...grip.start).multiplyScalar(1000)
    const axis = new Vector3(...grip.end).multiplyScalar(1000).sub(origin)
    const length = axis.length()
    axis.normalize()
    const p = new Vector3()
    const coverage = joints.digits.map(() => new Set())
    for (const piece of hand.children) {
      assert(piece instanceof Mesh)
      piece.updateMatrix()
      if (piece.userData.digit !== undefined) coverage[piece.userData.digit].add(piece.material)
      const points = piece.geometry.attributes.position
      for (let i = 0; i < points.count; i++) {
        p.fromBufferAttribute(points, i).applyMatrix4(piece.matrix).sub(origin)
        // The arm can cross the *extension* of a sloping grip beyond its end.
        p.addScaledVector(axis, -Math.max(0, Math.min(length, p.dot(axis))))
        assert(
          p.length() > 1000 * grip.radius - 2,
          piece.material.name + ' inside handle ' + grip.radius + ' by ' + (grip.radius * 1000 - p.length()),
        )
      }
    }
    for (const surfaces of coverage) assert(surfaces.has(kit.glove) && surfaces.has(kit.edge))
  }
})
