import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { crewSession } from '../src/crewSession'
import { crewPresets, crewStations, defaultCrewPose } from '../src/crew'
import { aircraftCrew } from '../src/crewPortrait'
import { flightDeck } from '../src/uh1hCrew'
import { cargo } from '../src/uh1hCabin'
import { bakeOcclusion, bakeLoadout } from './occlusion'
import { traceGeometry } from '../src/traceGeometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('choosing a crew preset, overriding one person and resetting have different scopes', () => {
  const session = crewSession()
  session.select('Banking turn')
  session.edit('Crew chief', { visible: false })
  session.edit('Door gunner', { expression: 'focused', yaw: 40 })
  session.reset('Door gunner')
  assert.equal(session.pose('Crew chief').visible, false)
  assert.deepEqual(session.pose('Door gunner'), defaultCrewPose('Door gunner', 'Banking turn'))
  session.reset()
  for (const seat of crewStations) assert.deepEqual(session.pose(seat), defaultCrewPose(seat, 'Transit'))
  session.edit('Pilot', { visible: false })
  session.select('Approaching landing zone')
  assert.equal(session.pose('Pilot').visible, true)
})

test('posture uses the space at each station and presets preserve only personal appearance', () => {
  const crew = crewSession()
  const name = 'Door gunner'
  crew.edit(name, {
    age: 58,
    fatigue: 1.2,
    perspiration: 0.71,
    grime: 0.5,
    lean: 40,
    sideLean: -19,
    visible: false,
  })
  const custom = crew.pose(name)
  assert.equal(custom.lean, 15)
  assert.equal(custom.sideLean, -6)
  assert.equal(custom.age, 55)
  assert.equal(custom.fatigue, 1)
  for (const id of ['Pilot', 'Copilot'] as const) {
    crew.edit(id, { lean: 20, sideLean: 6, twist: 8, age: 10, grime: -1 })
    assert.equal(crew.pose(id).sideLean, 3)
    assert.equal(crew.pose(id).lean, 7)
    assert.equal(crew.pose(id).twist, 0)
    assert.equal(crew.pose(id).age, 18)
    assert.equal(crew.pose(id).grime, 0)
  }
  crew.select('Approaching landing zone')
  assert.deepEqual(crew.pose(name), {
    ...defaultCrewPose(name, 'Approaching landing zone'),
    age: 55,
    fatigue: 1,
    perspiration: 0.71,
    grime: 0.5,
  })
  crew.reset(name)
  assert.deepEqual(crew.pose(name), defaultCrewPose(name, 'Approaching landing zone'))
  assert.equal(crew.pose('Pilot').age, 18)
  crew.reset()
  for (const id of crewStations) assert.deepEqual(crew.pose(id), defaultCrewPose(id, 'Transit'))
})

test('eye target stays level when the crew member leans forward', () => {
  const crew = crewSession()
  crew.edit('Door gunner', { lean: 13 })
  crew.lookAt('Door gunner', new Vector3(-1, 0, 0))
  const { pitch, eyePitch } = crew.pose('Door gunner')
  assert(Math.abs(pitch + eyePitch - 13) < 1e-6)
})

test('eye, neck and torso movements stop at their station limits, including a target behind the seat', () => {
  const session = crewSession()
  for (const id of crewStations) {
    const door = id === 'Door gunner' || id === 'Crew chief'
    session.lookAt(id, new Vector3(-1, 0, 1))
    const { yaw, eyeYaw, twist } = session.pose(id)
    assert(Math.abs(yaw + eyeYaw + twist - 45) < 0.001)
    session.lookAt(id, new Vector3(1, -8, -1))
    const pose = session.pose(id)
    assert.equal(pose.yaw, -60)
    assert.equal(pose.eyeYaw, -22)
    assert.equal(pose.pitch, -25)
    assert.equal(pose.eyePitch, -14)
    assert.equal(pose.twist, door ? -8 : 0)
    session.edit(id, { yaw: 130, twist: 55, intensity: 1.6 })
    assert.equal(session.pose(id).yaw, 60)
    assert.equal(session.pose(id).intensity, 1)
    assert.equal(session.pose(id).twist, door ? 8 : 0)
  }
})

test('Huey portrait, sightline and traced pose use the same physical station and preserve the original mesh on reset', () => {
  const root = new Group()
  const kit = flightDeck(root)
  cargo(root, kit)
  root.rotation.set(0.19, 0.23, 0.046)
  root.position.set(-6.19, -1.81, 0)
  const member = aircraftCrew(root, 'uh1h')
  for (const name of crewStations) {
    const { person, apply, framing, direction } = member(name)
    const head = person.getObjectByName('SPH-4 and boom microphone')!
    const shield = person.getObjectByName('Retractable sun shield')!
    const lock = person.getObjectByName('Visor lock')!
    const face = person.getObjectByName('Face')
    assert(face instanceof Mesh)
    const rest = face.geometry.attributes.position.array.slice()
    const base = framing()
    assert(Math.abs(base.axis.length() - 1) < 1e-6)
    assert(direction(base.centre.clone().add(base.axis)).x < -0.75)
    // The visor should be the first surface over both eyes until it retracts.
    const camera = base.centre.clone().addScaledVector(base.axis, (base.height * base.lens) / 22.5)
    const front = (eye: string) => {
      root.updateMatrixWorld(true)
      const point = head.getObjectByName(eye)!.getWorldPosition(new Vector3())
      const ray = new Raycaster(camera, point.sub(camera).normalize())
      const parts: Mesh[] = []
      root.traverseVisible((obj) => {
        if (obj instanceof Mesh && !obj.material.transparent) parts.push(obj)
      })
      return ray.intersectObjects(parts, false)[0]?.object.name
    }
    for (const eye of ['Left eye', 'Right eye']) assert.equal(front(eye), 'Smoke visor')
    apply({ ...defaultCrewPose(name, 'Transit'), visorUp: true })
    for (const eye of ['Left eye', 'Right eye']) assert.equal(front(eye), eye)
    apply(defaultCrewPose(name, 'Transit'))
    const lockY = lock.position.y
    assert(shield.visible)
    const pose = defaultCrewPose(name, 'Approaching landing zone')
    apply(pose)
    assert(!shield.visible && lock.position.y > lockY)
    assert.notDeepEqual(face.geometry.attributes.position.array, rest)
    assert(base.centre.distanceTo(framing().centre) > 0.001)
    if (name === 'Door gunner' || name === 'Crew chief') {
      const { centre, axis, height, lens } = framing()
      const right = new Vector3(0, 1, 0).cross(axis).normalize()
      const up = axis.clone().cross(right)
      const distance = (height * lens) / 22.5
      for (const local of [
        new Vector3(-0.303, 0.187, -0.1),
        new Vector3(-0.303, 0.187, 0.1),
        new Vector3(0, 0.55, 0),
      ]) {
        const offset = person.localToWorld(local).sub(centre)
        const half = (height * 0.5 * (distance - offset.dot(axis))) / distance
        assert(
          Math.abs(up.dot(offset)) < half && Math.abs(right.dot(offset)) < half,
          'hands and face in portrait',
        )
      }
    }
    const trace = traceGeometry(person, 4096)
    assert(trace.meshes.some((m) => m === face))
    assert(!trace.meshes.some((m) => m.name === 'Smoke visor'))
    const expected = new Vector3()
      .fromBufferAttribute(face.geometry.attributes.position, 0)
      .applyMatrix4(face.matrixWorld)
    let offset = 0
    for (const mesh of trace.meshes) {
      if (mesh === face) break
      offset += mesh.geometry.attributes.position.count * 3
    }
    assert(expected.distanceTo(new Vector3().fromArray(trace.position, offset)) < 1e-5)
    apply({ ...pose, visible: false })
    assert(!person.visible)
    for (const preset of crewPresets) apply(defaultCrewPose(name, preset))
    apply(defaultCrewPose(name, 'Transit'))
    assert(head.visible && shield.visible && person.visible)
    assert.deepEqual(face.geometry.attributes.position.array, rest)
    assert.equal(lock.position.y, lockY)
    assert(framing().centre.distanceTo(base.centre) < 1e-6)
  }
})

test('adjustable people and sliding shields leave no permanent silhouettes on a seat or face', () => {
  const cabin = new Group()
  const seat = new Mesh(new PlaneGeometry(0.1, 0.1), new MeshStandardMaterial())
  cabin.add(seat)
  const empty = bakeOcclusion(cabin)
  const person = new Group()
  person.userData.crew = true
  const face = new Mesh(new PlaneGeometry(0.3, 0.3), new MeshStandardMaterial())
  face.position.z = 0.03
  person.add(face)
  cabin.add(person)
  const occupied = bakeOcclusion(cabin)
  assert.deepEqual(occupied.slice(0, empty.length), empty)
  const shield = new Mesh(new PlaneGeometry(0.6, 0.6), new MeshStandardMaterial())
  shield.position.z = 0.05
  shield.userData.retractable = true
  person.add(shield)
  const lowered = bakeOcclusion(cabin)
  assert.deepEqual(lowered.slice(0, occupied.length), occupied)
  shield.userData.retractable = false
  const fixed = bakeOcclusion(cabin)
  assert.notDeepEqual(fixed.slice(empty.length, occupied.length), occupied.slice(empty.length))
  person.userData.crew = false
  assert.notDeepEqual(bakeOcclusion(cabin).slice(0, empty.length), empty)
})

test('loadout lighting reuses distant transfer without changing the full bake', () => {
  const root = new Group()
  const make = (x: number, z: number) => {
    const part = new Mesh(new PlaneGeometry(0.1, 0.1), new MeshStandardMaterial())
    part.position.set(x, 0, z)
    root.add(part)
    return part
  }
  const seat = make(0, 0),
    removed = make(0, 0.1),
    fin = make(5, 0),
    added = make(0.02, 0.06)
  const base = [removed, fin, seat],
    next = [fin, seat, added]
  const baked = bakeOcclusion(root, base)
  assert.deepEqual(bakeLoadout(root, next, base, baked), bakeOcclusion(root, next))
  assert.deepEqual(bakeLoadout(root, [seat, fin], base, baked), bakeOcclusion(root, [seat, fin]))
})

test('fixed-wing presets coordinate both seats, with independent edits, bounded gaze and reset', () => {
  const phantom = crewSession('f4'),
    bf = crewSession('bf110')
  phantom.edit('Backseater', { mask: 'hanging', visorUp: true, age: 40, visible: false })
  assert.equal(phantom.pose('Pilot').mask, 'fitted')
  assert.equal(phantom.pose('Pilot').visible, true)
  phantom.select('Instrument check')
  assert.equal(phantom.pose('Backseater').age, 40)
  assert.equal(phantom.pose('Backseater').mask, 'fitted')
  assert.equal(phantom.pose('Backseater').visible, true)
  assert.equal(phantom.preset(), 'Instrument check')
  assert.equal(bf.preset(), 'Transit')
  bf.lookAt('Radio operator', new Vector3(1, 0, 1))
  assert.equal(bf.pose('Radio operator').yaw, 56)
  assert.equal(bf.pose('Radio operator').eyeYaw, 22)
  assert.equal(bf.pose('Pilot').yaw, 11)
  phantom.reset('Backseater')
  assert.deepEqual(phantom.pose('Backseater'), defaultCrewPose('Backseater', 'Instrument check', 'f4'))
})
