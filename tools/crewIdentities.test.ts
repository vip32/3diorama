import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Mesh, Raycaster, Vector3 } from 'three'
import { crewIdentity, defaultAppearance, stationsFor } from '../src/crew'
import { aviatorIdentity, identityName, people } from '../src/crewIdentities'
import { createCrewFace } from '../src/crewFace'
import { flightKit } from '../src/flightKit'
import { factory } from '../src/settings'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('All occupied seats have distinct heads and independent defaults', () => {
  const identities = Object.keys(factory).flatMap((id) =>
    stationsFor(id).map((station) => crewIdentity(id, station)),
  )
  assert.deepEqual(
    stationsFor('uh1h').map((station) => crewIdentity('uh1h', station)),
    [0, 1, 2, 3],
  )
  assert.equal(identities.length, people.length)
  assert.equal(new Set(identities).size, people.length)
  assert.equal(
    new Set(
      people.map(({ blend, jaw, cheek, mouth, bridge, chin }) =>
        JSON.stringify([blend, jaw, cheek, mouth, bridge, chin]),
      ),
    ).size,
    people.length,
  )
  for (const id of identities) {
    const person = people[id]
    assert(identityName(id))
    assert(person.hairs > 200 && person.hairs < 410)
    assert(person.stubble > 0 && person.stubble < 30)
    assert(Math.abs(person.offset) < 1)
    if (id >= 4) assert(Math.abs(person.bridge - 1) * 140 < 2)
    const look = defaultAppearance(id)
    assert(look.age >= 18 && look.age <= 55)
    for (const n of [look.grime, look.fatigue, look.perspiration]) assert(n >= 0 && n <= 1)
    look.age = 55
    assert.notEqual(defaultAppearance(id).age, 55)
  }
  assert.equal(identityName(aviatorIdentity('bf110')), 'Helmut Lent')
  assert.equal(identityName(aviatorIdentity('bf110', true)), 'Walter Kubisch')
  assert.match(identityName(aviatorIdentity('p51')), /Peterson/)
  assert.match(identityName(aviatorIdentity('f4')), /Illustrative/)
  assert.match(identityName(aviatorIdentity('f4', true)), /Illustrative/)
})

test('All fixed-wing heads leave both pupils clear and close both eyes at full squint', () => {
  const kit = flightKit('usaf')
  const noses = new Set<number>()
  for (let id = 4; id < people.length; id++) {
    const head = new Group()
    const pose = createCrewFace(head, kit, id)
    const face = head.getObjectByName('Face')
    assert(face instanceof Mesh)
    face.geometry.computeBoundingBox()
    noses.add(face.geometry.boundingBox.min.x)
    for (const expression of ['neutral', 'focused', 'squint'] as const) {
      pose(0, 0, expression, 1)
      head.updateMatrixWorld()
      for (const side of ['Left eye', 'Right eye']) {
        const origin = head.getObjectByName(side)!.position.clone()
        origin.x = -0.25
        const first = new Raycaster(origin, new Vector3(1, 0, 0)).intersectObjects(head.children)[0]
        assert.equal(
          first.object.name,
          expression === 'squint' ? 'Face' : side,
          identityName(id) + ' ' + expression + ' ' + side,
        )
      }
    }
  }
  assert.equal(noses.size, people.length - 4)
})

test('Oxygen seal pressure follows the mask, leaves the forehead clear and resets exactly', () => {
  const head = new Group()
  const id = aviatorIdentity('p51')
  const pose = createCrewFace(head, flightKit('usaf'), id)
  const face = head.getObjectByName('Face')
  assert(face instanceof Mesh)
  const maps = [face.material.map, face.material.bumpMap]
  const read = (x: number, y: number) =>
    maps.map((map) => map.image.getContext('2d').getImageData(x, y, 5, 5).data)
  const forehead = read(140, 335)
  const nose = read(219, 334)
  const defaultLook = defaultAppearance(id)
  pose(0, 0, 'neutral', 0, { ...defaultLook, mask: 'fitted' })
  assert.deepEqual(read(140, 335), forehead)
  const pressed = read(219, 334)
  for (let i = 0; i < 2; i++) assert.notDeepEqual(pressed[i], nose[i])
  const versions = maps.map((t) => t.version)
  pose(0.2, 0.1, 'neutral', 0, { ...defaultLook, mask: 'fitted' })
  assert.deepEqual(
    maps.map((t) => t.version),
    versions,
  )
  for (const mask of ['hanging', 'removed'] as const) {
    pose(0, 0, 'neutral', 0, { ...defaultLook, mask })
    assert.deepEqual(read(219, 334), nose)
  }
})
