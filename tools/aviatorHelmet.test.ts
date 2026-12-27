import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Mesh, Raycaster, Vector3, Matrix4 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { aviator, updateAviator } from '../src/pilot'
import { aviatorHelmet } from '../src/aviatorHelmet'
import { crewIdentity, defaultCrewPose, stationsFor, presetsFor } from '../src/crew'
import { flightKit, type Service } from '../src/flightKit'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function meshes(head: Group, visible = false) {
  const list: Mesh[] = []
  const collect = (o: unknown) => {
    if (o instanceof Mesh) list.push(o)
  }
  if (visible) head.traverseVisible(collect)
  else head.traverse(collect)
  return list
}

const fleet: Record<Service, string[]> = {
  luftwaffe: ['bf110', 'stuka'],
  usaaf: ['p51', 'p38'],
  usaf: ['f4', 'f8e', 'f105d', 'f5a', 'a1h'],
  vpaf: ['mig21'],
  jagd: ['bf109', 'fw190'],
  raf: ['hurricane', 'spitfire'],
  vvs: ['il2'],
}

for (const service of Object.keys(fleet) as Service[]) {
  test(service + ' headgear clears both eyes and disconnects without rebuilding the head', () => {
    const kit = flightKit(service)
    for (const id of fleet[service]) {
      for (const station of stationsFor(id)) {
        const head = new Group()
        const rig = aviatorHelmet(
          head,
          { ...kit, aircraft: id },
          station !== 'Pilot',
          crewIdentity(id, station),
        )
        const original = defaultCrewPose(station, 'Transit', id)
        rig.apply(original)
        const socket = rig.outlet()
        const maskGroup = head.getObjectByName('Oxygen facepiece')!
        const slider = head.getObjectByName('Visor lock')
        const visor = head.getObjectByName(kit.visor.name)
        assert(visor instanceof Mesh)
        const crown = head.getObjectByName('Crown suspension')
        assert.equal(!!crown, service === 'luftwaffe' || service === 'jagd')
        assert.equal(!!slider, service === 'usaf')
        assert(visor.parent!.userData.retractable && maskGroup.userData.retractable)
        const geometry = () =>
          meshes(head).map((o) => [o.geometry.uuid, o.geometry.attributes.position.count])
        const initial = geometry()
        for (const mask of ['fitted', 'hanging', 'removed'] as const) {
          for (const visorUp of [true, false]) {
            rig.apply({ ...original, mask, visorUp })
            head.updateMatrixWorld(true)
            const visible = meshes(head, true)
            const firstHit = (y: number, z: number) =>
              new Raycaster(new Vector3(-0.45, y, z), new Vector3(1, 0, 0)).intersectObjects(
                visible,
                false,
              )[0]?.object
            const label = [id, station, mask, visorUp].join(' ')
            for (const sign of [-1, 1]) {
              const eye = head.getObjectByName(sign > 0 ? 'Left eye' : 'Right eye')!
              const hit = firstHit(eye.position.y, eye.position.z)
              assert.equal(hit?.name, visorUp ? eye.name : visor.name, label)
            }
            assert.equal(firstHit(-0.07, 0)?.name === 'Face', mask !== 'fitted', label)
            assert.equal(maskGroup.visible, mask !== 'removed', label)
            if (crown) assert.equal(crown.visible, mask === 'fitted', label)
            // Only the US hard helmet conceals the raised lens inside a cover.
            assert.equal(visible.includes(visor), !(visorUp && slider), label)
            const outlet = rig.outlet()
            assert(outlet.distanceTo(socket.clone().applyMatrix4(maskGroup.matrixWorld)) < 1e-8, label)
            if (mask === 'hanging') assert(outlet.z > 0.1 && outlet.y < socket.y - 0.03, label)
            assert.deepEqual(geometry(), initial, label)
          }
        }
        rig.apply(original)
        assert.deepEqual(rig.outlet(), socket)
      }
    }
  })
}

test('hanging facepieces and buckles stay clear of both MG 15 operators and the Stuka pilot’s stick hand', () => {
  for (const id of ['bf110', 'stuka']) {
    const kit = flightKit('luftwaffe', id === 'bf110' ? id : 'luftwaffe', id === 'bf110')
    for (const station of stationsFor(id)) {
      const person = aviator(new Group(), kit, station !== 'Pilot')
      for (const preset of ['Transit', 'Scan the sky', 'Instrument check', 'Banking turn'] as const) {
        updateAviator(person, { ...defaultCrewPose(station, preset, id), mask: 'hanging' })
        person.updateMatrixWorld(true)
        const glove = person.getObjectByName('Gauntlet')
        const mask = person.getObjectByName('Oxygen facepiece')
        assert(glove instanceof Mesh && mask instanceof Group)
        const hands = new MeshBVH(glove.geometry, { indirect: true })
        for (const piece of meshes(mask, true)) {
          const transform = glove.matrixWorld.clone().invert().multiply(piece.matrixWorld)
          assert(
            !hands.intersectsGeometry(piece.geometry, transform),
            [id, station, preset, piece.parent!.name].join(' '),
          )
        }
      }
    }
  }
})

test('hoses stay off gloved hands throughout the fixed-wing presets and return to the original vertex stream', () => {
  for (const service of Object.keys(fleet) as Service[]) {
    const kit = flightKit(service)
    for (const id of fleet[service])
      for (const name of stationsFor(id)) {
        const person = aviator(new Group(), { ...kit, aircraft: id }, name !== 'Pilot')
        const hose = person.getObjectByName('Corrugated oxygen hose')
        assert(hose instanceof Mesh)
        const gloves = meshes(person)
          .filter((m) => m.name === 'Gauntlet')
          .map((m) => new MeshBVH(m.geometry, { indirect: true }))
        assert(gloves.length)
        const initial = hose.geometry.attributes.position
        const rest = initial.array.slice()
        const pose = defaultCrewPose(name, 'Transit', id)
        for (const preset of presetsFor(id)) {
          for (const mask of ['hanging', 'fitted'] as const) {
            updateAviator(person, { ...defaultCrewPose(name, preset, id), mask })
            const label = [id, name, preset, mask].join(' ')
            assert.equal(initial, hose.geometry.attributes.position, label)
            hose.geometry.boundsTree = new MeshBVH(hose.geometry, { indirect: true })
            for (const glove of gloves) assert(!glove.intersectsGeometry(hose.geometry, new Matrix4()), label)
          }
        }
        updateAviator(person, { ...pose, mask: 'removed' })
        assert(!hose.parent!.visible)
        updateAviator(person, pose)
        assert(hose.parent!.visible)
        assert.deepEqual(initial.array, rest, id + ' ' + name)
      }
  }
})
