import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPiston } from './checkPiston'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { DoubleSide, Group, Mesh, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { skin } from '../src/a1hShape'
import { pistonEngine, setPistonPower } from '../src/pistonPower'
import { exhaustBank } from '../src/radialInlinePiston'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

for (const type of ['AM-38F', 'Jumo 211', 'R-3350'] as const) {
  test(type + ' anchors follow the open rims and discharge clear of adjacent stacks', () => {
    const root = new Group()
    root.position.x = -4.82
    exhaustBank(root, type)
    setPistonPower(root, 'climb')
    const { ports } = pistonEngine(root)!
    const radial = type === 'R-3350'
    checkPiston(root, radial ? 'a1h' : type === 'Jumo 211' ? 'stuka' : 'il2', radial ? 11 : 12)
    assert.equal(ports.length, radial ? 11 : 12)
    for (const s of [-1, 1]) {
      const bank = ports.filter(({ centre }) => centre.z * s > 0)
      if (radial) {
        assert.equal(bank.filter(({ centre }) => centre.y > 0).length, s === 1 ? 2 : 3)
        assert.equal(bank.filter(({ centre }) => centre.y < 0).length, 3)
      } else {
        const pitch = type === 'AM-38F' ? 0.169 : 0.196
        assert.equal(bank.length, 6)
        for (let i = 1; i < bank.length; i++)
          assert(Math.abs(bank[i].centre.x - bank[i - 1].centre.x - pitch) < 1e-5)
      }
    }
    const parts: MeshBVH[] = []
    root.traverse((part) => {
      if (part instanceof Mesh) parts.push(new MeshBVH(part.geometry))
    })
    for (const { centre, direction, radius } of ports) {
      assert(direction.x > 0.78 && direction.z * centre.z > 0)
      assert(radius > 0.03 && radius < 0.05)
      const transverse = new Vector3(-direction.z, 0, direction.x)
      const ray = new Ray()
      let area = 0
      const samples = 64
      for (let j = 0; j < samples; j++) {
        const a = (2 * Math.PI * j) / samples
        ray.origin.copy(centre).addScaledVector(direction, -0.00015)
        ray.direction.copy(transverse).multiplyScalar(Math.sin(a))
        ray.direction.y = Math.cos(a)
        const r = Math.min(
          ...parts.map((tree) => tree.raycastFirst(ray, DoubleSide, 0, 0.09)?.distance ?? Infinity),
        )
        assert(Number.isFinite(r))
        area += (Math.PI * r * r) / samples
        // Discharge rays originate just inside the actual outline of
        // each mouth. A circle of the same area misses the flared ends.
        ray.origin.addScaledVector(ray.direction, 0.96 * r)
        if (radial) assert(Math.abs(ray.origin.z) > skin(ray.origin.x, ray.origin.y))
        ray.direction.copy(direction)
        for (const tree of parts) assert(!tree.raycastFirst(ray, DoubleSide, 0, 0.48))
      }
      assert(Math.abs(Math.sqrt(area / Math.PI) - radius) < 0.00025)
      // No painted end caps. The first axial surface lies inside the bend.
      ray.origin.copy(centre)
      ray.direction.copy(direction).negate()
      const depth = Math.min(
        ...parts.map((tree) => tree.raycastFirst(ray, DoubleSide, 0, 0.4)?.distance ?? Infinity),
      )
      assert(depth > 0.1 && depth < 0.4)
    }
  })
}
