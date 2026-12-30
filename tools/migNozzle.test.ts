import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh'
import { jetOutlet, setJetPower } from '../src/jetPower'
import { nozzle } from '../src/migNozzle'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function engine() {
  const root = new Group()
  nozzle(root)
  const part = (name: string) => {
    const mesh = root.getObjectByName(name)
    assert(mesh instanceof Mesh, name)
    return mesh
  }
  return { root, part }
}
const tau = 2 * Math.PI

test('R-11 flameholder supports connect both channels to the centrebody and corrugated liner', () => {
  const { root, part } = engine()
  const supports = part('Flameholder supports')
  const bvh = new MeshBVH(supports.geometry)
  for (const name of ['Annular flameholders', 'Exhaust centrebody', 'Corrugated jet pipe']) {
    assert(bvh.intersectsGeometry(part(name).geometry, new Matrix4()), name)
  }
  // Check all ten vanes from their inner ends to the outside of each ring.
  const ray = new Raycaster()
  const cast = (r: number, a: number) => {
    ray.set(new Vector3(12, 0.005 + r * Math.cos(a), r * Math.sin(a)), new Vector3(-1, 0, 0))
    return ray
  }
  root.updateMatrixWorld(true)
  for (let i = 0; i < 10; i++) {
    const t = ((i + 0.5) * tau) / 10
    for (const r of [0.081, 0.166, 0.249, 0.34]) {
      assert(cast(r, t).intersectObject(supports).length)
      assert(!cast(r, t + 0.03 * Math.PI).intersectObject(supports).length)
    }
    for (const r of [0.166, 0.249]) {
      assert(cast(r, t + 0.03 * Math.PI).intersectObject(part('Annular flameholders')).length)
    }
  }
})

test('PF leaves and overlapping seals keep an unbroken aperture clear of the power ring in each pose', () => {
  const { root, part } = engine()
  root.position.x = -7.05
  const moving = root.getObjectByName('R-11 variable nozzle')!
  const leaves = part('Nozzle inner leaves')
  const fixed = part('Nozzle adjusting ring')
  const powerRing = new MeshBVH(fixed.geometry)
  const hinge = new MeshBVH(part('Jet pipe outer jacket').geometry)
  const locked = fixed.geometry.attributes.position.array.slice()
  const original = leaves.geometry.attributes.position.array.slice()
  const ray = new Raycaster()
  const surfaces = moving.children as Mesh[]
  for (const mesh of surfaces) {
    mesh.geometry.boundsTree = new MeshBVH(mesh.geometry, { indirect: true })
    mesh.raycast = acceleratedRaycast
  }
  for (const [power, radius] of [
    ['cruise', 0.263],
    ['afterburner', 0.34],
    ['military', 0.263],
    ['afterburner', 0.34],
    ['cruise', 0.263],
  ] as const) {
    setJetPower(root, power)
    root.updateMatrixWorld(true)
    assert.equal(jetOutlet(root)?.power, power)
    assert.deepEqual(fixed.geometry.attributes.position.array, locked)
    if (power !== 'afterburner') assert.deepEqual(leaves.geometry.attributes.position.array, original)
    for (const mesh of surfaces) {
      mesh.geometry.boundsTree!.refit()
      assert(!powerRing.intersectsGeometry(mesh.geometry, new Matrix4()), mesh.name)
    }
    assert(hinge.intersectsGeometry(leaves.geometry, new Matrix4()))
    const points = leaves.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i)
      const r = Math.hypot(points.getY(i) - 0.005, points.getZ(i))
      if (Math.abs(x - 12.58) < 1e-5) assert(Math.abs(r - 0.353) < 1e-5)
      if (Math.abs(x - 12.92) < 1e-5) assert(Math.abs(r - radius) < 1e-5)
    }
    for (let i = 0; i < 18; i++) {
      for (const fraction of [0.02, 0.38, 0.43, 0.5, 0.57, 0.62]) {
        const a = (tau * (i + fraction)) / 18
        for (const offset of [-0.003, 0.006]) {
          const r = radius + offset
          ray.set(
            new Vector3(root.position.x + 13.2, 0.005 + r * Math.cos(a), r * Math.sin(a)),
            new Vector3(-1, 0, 0),
          )
          const hit = ray.intersectObject(moving)[0]
          assert.equal(Boolean(hit), offset > 0, power + ' leaf ' + i + ' at ' + fraction)
          if (hit && fraction === 0.5) assert.equal(hit.object.name, 'Overlapping nozzle seals')
        }
      }
    }
  }
})
