import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { DoubleSide, Group, Matrix4, Mesh, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { tailpipe } from '../src/f8eEngine'
import { surfaces } from '../src/f8eSurfaces'
import { jetOutlet, setJetPower } from '../src/jetPower'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const root = new Group()
root.position.x = -16.606 / 2
tailpipe(root)
surfaces(root)
root.updateMatrixWorld(true)
const pipe = root.getObjectByName('J57 tailpipe and nozzle')!
const moving = pipe.getObjectByName('J57 variable nozzle')!
const mesh = (name: string) => pipe.getObjectByName(name) as Mesh
const bvh = (m: Mesh) => new MeshBVH(m.geometry, { indirect: true })
const tau = 2 * Math.PI
const intersects = (a: MeshBVH, b: MeshBVH, matrix: Matrix4) =>
  a.bvhcast(b, matrix, { intersectsTriangles: (t, u) => t.intersectsTriangle(u) })

test('Fin and both Crusader stabilators end outside the J57 liner and fixed nozzle', () => {
  const shell = pipe.children.filter((child) => child instanceof Mesh)
  const shells = shell.map(bvh)
  const tails = ['Dorsal fillet, fin and rudder', 'All-moving horizontal tail'].flatMap((name) =>
    root.getObjectsByProperty('name', name),
  ) as Mesh[]
  assert.equal(tails.length, 6)
  for (const tail of tails) {
    const tree = bvh(tail)
    for (const [j, part] of shell.entries()) {
      const offset = new Matrix4().copy(tail.matrixWorld).invert().multiply(part.matrixWorld)
      assert(!intersects(tree, shells[j], offset), tail.name + ' crosses ' + part.name)
    }
    const p = tail.geometry.attributes.position
    let min = Infinity
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) < 14) continue
      min = Math.min(min, Math.hypot(p.getY(i) - 0.2135, p.getZ(i)))
    }
    assert(min > 0.5 && min < 0.56, tail.name + ' minimum radius ' + min)
  }
})

test('All eight J57 flaps and their seals close under dry power and open clear of the shroud', () => {
  const flap = mesh('J57 nozzle flaps'),
    seal = mesh('J57 sliding seals')
  const baseline = flap.geometry.attributes.position.array.slice()
  const shroud = bvh(mesh('J57 fixed nozzle surround'))
  const identity = new Matrix4()
  for (const power of ['cruise', 'afterburner', 'military', 'afterburner', 'cruise'] as const) {
    setJetPower(root, power)
    const { outlet } = jetOutlet(root)!
    const radius = power === 'afterburner' ? 0.413 : 0.311
    assert.equal(outlet[power], radius)
    const faces = bvh(flap),
      seals = bvh(seal),
      links = bvh(mesh('J57 flap links'))
    const ray = new Ray(new Vector3(15.955, outlet.y, 0))
    for (let i = 0; i < 8; i++) {
      const a = (tau * (i + 0.5)) / 8
      ray.direction.set(0, Math.cos(a), Math.sin(a))
      const face = faces.raycastFirst(ray, DoubleSide)
      assert(face && Math.abs(face.distance - radius) < 0.001)
      for (const x of [15.66, 15.72, 15.78, 15.84, 15.89]) {
        ray.origin.x = x
        const rod = links.raycastFirst(ray, DoubleSide),
          skin = faces.raycastFirst(ray, DoubleSide)
        assert(rod && skin && rod.distance > skin.distance, power + ' linkage at ' + x)
      }
      ray.origin.x = 15.884
      for (const v of [0.015, 0.071, 0.929, 0.985]) {
        const theta = (tau * (i + v)) / 8
        ray.direction.set(0, Math.cos(theta), Math.sin(theta))
        const backing = seals.raycastFirst(ray, DoubleSide)
        const leaf = faces.raycastFirst(ray, DoubleSide)
        assert(backing)
        if (v < 0.05 || v > 0.95) assert(!leaf)
        else assert(leaf && leaf.distance + 0.003 < backing.distance)
      }
      ray.origin.x = 15.955
    }
    for (const part of moving.children as Mesh[]) {
      assert(!intersects(shroud, bvh(part), identity), power + ' shroud meets ' + part.name)
    }
    if (power !== 'afterburner') assert.deepEqual(flap.geometry.attributes.position.array, baseline)
  }
})

test('Three recessed flame gutters span the J57, with four radial stays', () => {
  const rings = bvh(mesh('J57 flameholder channels')),
    stays = bvh(mesh('J57 flameholder supports'))
  const ray = new Ray(new Vector3(), new Vector3(-1, 0, 0))
  for (const r of [0.159, 0.265, 0.36]) {
    ray.origin.set(16.01, 0.2135 + r, 0)
    const hit = rings.raycastFirst(ray, DoubleSide)
    assert(hit && hit.distance > 1.8 && hit.distance < 1.83)
  }
  for (let i = 0; i < 8; i++) {
    const a = tau * (i / 8 - 1 / 16)
    ray.origin.set(16.01, 0.2135 + 0.208 * Math.cos(a), 0.208 * Math.sin(a))
    assert.equal(!!stays.raycastFirst(ray, DoubleSide), i % 2 === 0)
  }
})
