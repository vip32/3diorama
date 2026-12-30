import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPiston } from './checkPiston'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, DoubleSide, Group, Mesh, Raycaster, Vector3 } from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { buildBf109 } from '../src/bf109'
import { engines } from '../src/bf110Engines'
import { shaft } from '../src/bf110EngineShape'
import { wings } from '../src/bf110Wings'
import { buildFw190 } from '../src/fw190'
import { models } from '../src/models'
import { pistonEngine, setPistonPower } from '../src/pistonPower'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function outlets(root: Group, count: number, recess: number, view?: 'bf109' | 'bf110') {
  setPistonPower(root, 'climb')
  const { ports } = pistonEngine(root)!
  assert.equal(ports.length, count)
  root.position.set(0, 0, 0)
  root.updateMatrixWorld(true)
  const meshes: Mesh[] = []
  const nose = new Box3(new Vector3(0.8, -1, -3.4), new Vector3(3.5, 1, 3.4))
  root.traverse((part) => {
    if (!(part instanceof Mesh) || !nose.intersectsBox(new Box3().setFromObject(part))) return
    part.geometry.boundsTree ??= new MeshBVH(part.geometry, { indirect: true })
    part.raycast = acceleratedRaycast
    part.material.side = DoubleSide
    meshes.push(part)
  })
  const ray = new Raycaster()
  ray.firstHitOnly = true
  ray.far = 0.3
  for (const { centre, direction, radius } of ports) {
    assert(direction.x > 0.55)
    ray.set(centre, direction.clone().negate())
    const depth = ray.intersectObjects(meshes, false)[0]?.distance
    assert(depth > recess && depth < 0.09, 'closed or missing bore at ' + centre.toArray())
    // Test the core and its perimeter. The lowest BMW jets have to clear
    // the rising root fillet, and both DB banks have adjacent elbows.
    const offset = new Vector3(-direction.z, 0, direction.x).setLength(radius / 2)
    ray.set(centre, direction)
    for (let j = 0; j <= 8; j++) {
      if (j) ray.ray.origin.copy(centre).add(offset.applyAxisAngle(direction, Math.PI / 4))
      assert.equal(ray.intersectObjects(meshes, false).length, 0, 'obstructed outlet at ' + centre.toArray())
    }
  }
  if (view) {
    // Both wings can come between the lens and otherwise clear pipes.
    // Check the near bank in the close view and the wider portrait framing.
    const model = models.find((m) => m.id === view)!
    const [bearing, elevation] = model.views.exhaust
    const bank = ports.filter((p) => p.centre.z > (view === 'bf110' ? shaft : 0))
    assert.equal(bank.length, 6)
    for (const distance of [2.8, 3.8, 5.6]) {
      const eye = new Vector3()
        .setFromSphericalCoords(distance, Math.PI / 2 - elevation, bearing)
        .add(new Vector3(...model.exhaustTarget!))
      for (const { centre } of bank) {
        ray.set(eye, centre.clone().sub(eye).normalize())
        ray.far = eye.distanceTo(centre) - 0.003
        assert(!ray.intersectObjects(meshes, false).length, 'hidden exhaust at ' + centre.toArray())
      }
    }
  }
  return ports
}

test('Bf 109 F-2 has twelve open ejectors below the thrust line and a port-only shield', () => {
  const root = buildBf109()
  checkPiston(root, 'bf109', 12)
  const ports = outlets(root, 12, 0.06, 'bf109')
  const shields = root.getObjectsByProperty('name', 'Port exhaust deflector')
  assert.equal(shields.length, 1)
  const shield = new Box3().setFromObject(shields[0])
  assert(shield.min.z > 0 && shield.min.y > ports[0].centre.y)
  const lips = root.getObjectsByProperty('name', 'Ejector lip')
  assert.equal(lips.length, ports.length)
  for (const [i, { centre, direction }] of ports.entries()) {
    assert(centre.y < -0.13 && centre.y > -0.18 && direction.z * centre.z > 0)
    const mid = new Box3().setFromObject(lips[i]).getCenter(new Vector3())
    assert(mid.distanceTo(centre) < 0.0001)
  }
})

test('Bf 110 C outer banks discharge over the wing and inner banks beneath it', () => {
  const root = new Group()
  engines(root)
  wings(root)
  checkPiston(root, 'bf110', 24)
  const ports = outlets(root, 24, 0.05, 'bf110')
  const pipes = root.getObjectsByProperty('name', 'DB 601 A exhaust stubs') as Mesh[]
  assert.equal(pipes.length, 2)
  for (const pipe of pipes) {
    assert(!Array.isArray(pipe.material) && 'map' in pipe.material && pipe.material.map)
  }
  for (const side of [-1, 1]) {
    const nacelle = ports.filter(({ centre }) => centre.z * side > 0)
    const outer = nacelle.filter(({ centre }) => Math.abs(centre.z) > shaft)
    assert.equal(nacelle.length, 12)
    assert.equal(outer.length, 6)
    for (const { centre, direction } of nacelle) {
      const bank = centre.z - side * shaft
      assert(direction.z * bank > 0 && direction.y * side * bank > 0)
    }
  }
})

test('Fw 190 A-1 cheek and belly outlets clear the cowl and wing fillet', () => {
  const root = buildFw190()
  checkPiston(root, 'fw190', 13)
  const ports = outlets(root, 13, 0.018)
  const lower = ports.filter(({ centre }) => centre.y < 0)
  assert.equal(lower.length, 5)
  assert(lower.every(({ direction }) => direction.y < 0))
  for (const side of [-1, 1]) {
    const cheek = ports.filter(({ centre }) => centre.z * side > 0.5)
    assert.equal(cheek.length, 4)
    assert(cheek.every(({ direction }) => direction.z * side > 0))
  }
  // The cut ends used to protrude through the cowl ahead of the slot.
  // Sample the mesh itself to catch this on the belly as well as both cheeks.
  const cowl = root.getObjectsByProperty('name', 'Fuselage')
  const stacks = root.getObjectsByProperty('name', 'Exhaust stack') as Mesh[]
  assert.equal(stacks.length, ports.length)
  const ray = new Raycaster()
  for (const stack of stacks) {
    const p = stack.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const { x, y, z } = ray.ray.origin.fromBufferAttribute(p, i)
      if (x > 1.79 && x < 1.826) continue
      ray.ray.direction.set(0, y < 0 ? -1 : 0, y < 0 ? 0 : Math.sign(z))
      const covered = ray.intersectObjects(cowl, false).length > 0
      assert.equal(covered, x < 1.79, 'cowl clearance at ' + ray.ray.origin.toArray())
    }
  }
})
