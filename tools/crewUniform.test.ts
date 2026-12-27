import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { CatmullRomCurve3, Group, Mesh, Vector3, type Color } from 'three'
import { flightKit } from '../src/flightKit'
import { flightSuit } from '../src/flightSuit'
import { aviatorClothing, fittedSleeve, personalKit, twill } from '../src/crewUniform'
import { grasp, type Grip } from '../src/crewContacts'
import { doorStation } from '../src/uh1hDoors'
import { crewIdentity, crewStations, defaultCrewPose, helicopterCrew, stationsFor } from '../src/crew'
import { airman, armyKit, updateCrewBody } from '../src/uh1hCrew'
import { aviator, updateAviator } from '../src/pilot'
import { models } from '../src/models'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const shared = flightKit('usaf', 'usaf', false, 'uh1h')

test('Army clothing is cut separately from the same rolls without changing jet crew or cabin materials', () => {
  const base = shared.cloth.color.clone()
  const kits = crewStations.map((station, i) => personalKit(shared, i, station))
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

test('Vietnam webbing reads against both the suit and equipment even in monochrome', () => {
  const luminance = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  for (const { id, collection } of models) {
    if (collection !== 'vietnam') continue
    const service = id === 'mig21' ? 'vpaf' : 'usaf'
    const base = flightKit(service, service, id === 'a1h' || id === 'f8e', id)
    const roll = base.web.color.clone()
    const dyes = new Set<string>()
    for (const station of stationsFor(id)) {
      const person = crewIdentity(id, station)
      const kit = helicopterCrew(id)
        ? personalKit(base, person, station)
        : aviatorClothing(base, person, station === 'Backseater')
      const strap = luminance(kit.web.color)
      for (const layer of [kit.cloth, kit.vest]) {
        const fabric = luminance(layer.color)
        assert(Math.max(strap, fabric) > 1.4 * Math.min(strap, fabric), id + ' ' + station + ' ' + layer.name)
        assert.notEqual(layer.map, kit.web.map)
      }
      assert.equal(kit.web.map, base.web.map)
      assert(roll.equals(base.web.color))
      dyes.add([kit.cloth, kit.web, kit.vest].map((m) => m.color.getHexString()).join('/'))
    }
    assert.equal(dyes.size, stationsFor(id).length)
  }
  const raf = flightKit('raf')
  assert.equal(aviatorClothing(raf, crewIdentity('spitfire', 'Pilot'), false), raf)
})

test('shoulder belts feed from both seat fittings as the torso leans and return exactly to rest', () => {
  // Millimetres in the stations' seat frames, including the longer Army torso.
  for (const [id, x, y, z] of [
    ['f4', 182, 346, 94],
    ['f5a', 183, 346, 94],
    ['f105d', 151, 362, 128],
    ['f8e', 182, 346, 94],
    ['a1h', 151, 346, 94],
    ['mig21', 182, 346, 94],
    ['uh1h', 146, 392.4, 100],
  ] as const) {
    const service = id === 'mig21' ? 'vpaf' : 'usaf'
    const seat = new Group()
    const member =
      id === 'uh1h'
        ? airman(seat, armyKit(id), false, 'Pilot')
        : aviator(seat, flightKit(service, service, id === 'f8e' || id === 'a1h', id))
    const apply = id === 'uh1h' ? updateCrewBody : updateAviator
    const pose = defaultCrewPose('Pilot', 'Transit', id)
    const web = member.getObjectByName('Restrained torso')!.getObjectByName('Stitched harness')
    assert(web instanceof Mesh)
    const pos = web.geometry.attributes.position
    const rest = pos.array.slice()
    const p = new Vector3()
    const anchor = (sign: number) => {
      const stud = new Vector3(x, y, sign * z).multiplyScalar(0.001)
      let gap = Infinity
      for (let i = 0; i < pos.count; i++) gap = Math.min(gap, p.fromBufferAttribute(pos, i).distanceTo(stud))
      assert(gap < 0.001, id + ' floating shoulder belt ' + gap)
    }
    for (const lean of [0, 6, 0]) {
      apply(member, { ...pose, lean, sideLean: lean / 2 })
      anchor(-1)
      anchor(1)
      if (lean)
        assert(
          pos.array.some((v: number, i: number) => Math.abs(v - rest[i]) > 0.007),
          id + ' frozen belt',
        )
      else assert.deepEqual(pos.array, rest)
    }
  }
})

test('only the left upper sleeve carries pocket hardware', () => {
  const shirt = new Group(),
    hands = new Group()
  const kit = personalKit(shared, 0, 'Door gunner')
  flightSuit(shirt, hands, kit, true, 'Door gunner', (s, elbow) =>
    grasp(hands, kit, doorStation.grip(s), s, elbow),
  )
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
  const kit = personalKit(shared, 1, 'Crew chief')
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
