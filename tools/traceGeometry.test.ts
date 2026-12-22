import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { traceGeometry } from '../src/traceGeometry'

test('photo rays see the posed opaque model, excluding hidden parts and glass', () => {
  const bank = new T.Group()
  bank.position.set(1, 0, 0)
  bank.rotation.y = Math.PI / 2
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial())
  mesh.position.z = 3
  const original = mesh.geometry.attributes.position.array.slice()
  const hidden = new T.Group()
  hidden.visible = false
  hidden.add(mesh.clone())
  const pane = new T.Mesh(mesh.geometry, new T.MeshStandardMaterial({ transparent: true }))
  bank.add(mesh, hidden, pane)
  const { meshes, position, normals, index } = traceGeometry(bank, 2048)
  assert.deepEqual(meshes, [mesh])
  assert.equal(index.length, 6)
  assert.equal(position.length, 12)
  assert.equal(normals.length, 12)
  for (let i = 0; i < 4; i++) {
    assert.equal(position[3 * i], 4)
    assert.equal(normals[3 * i], 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setIndex(new T.BufferAttribute(index, 1))
  const bvh = new MeshBVH(g)
  const hit = bvh.raycastFirst(new T.Ray(new T.Vector3(10, 0, 0), new T.Vector3(-1, 0, 0)))
  assert.equal(hit?.distance, 6)
  // The actual worker takes ownership of the copied arrays.
  structuredClone({ position, index }, { transfer: [position.buffer, index.buffer] })
  assert.deepEqual(mesh.geometry.attributes.position.array, original)
  assert.equal(mesh.geometry.index?.count, 6)
})

test('secondary transport atlas fits the GPU and never samples outside each tile', () => {
  const bank = new T.Group()
  const geometry = new T.PlaneGeometry()
  geometry.attributes.uv.setXY(0, -0.05, 1.05)
  for (let i = 0; i < 11; i++) {
    const material = new T.MeshStandardMaterial({ map: i % 2 ? new T.Texture() : null })
    bank.add(new T.Mesh(i % 2 ? geometry : geometry.toNonIndexed(), material))
  }
  const { width, height, cells, meshes, uv, index } = traceGeometry(bank, 512)
  assert(width <= 512 && height <= 512)
  let offset = 0
  for (const { geometry, material } of meshes) {
    const c = cells.get(material)!
    assert.equal(c.z === 1, !material.map)
    for (let i = 0; i < geometry.attributes.position.count; i++) {
      const u = uv[2 * (offset + i)] * width
      const v = uv[2 * (offset + i) + 1] * height
      assert(u >= c.x + 0.499 && u <= c.x + c.z - 0.499)
      assert(v >= c.y + 0.499 && v <= c.y + c.w - 0.499)
    }
    offset += geometry.attributes.position.count
  }
  assert.equal(index.length, 66)
  assert.equal(Math.max(...index), offset - 1)
})
