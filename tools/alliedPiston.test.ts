import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPiston } from './checkPiston'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { buildHurricane } from '../src/hurricane'
import { buildSpitfire } from '../src/spitfire'
import { buildP51 } from '../src/p51'
import { booms } from '../src/p38Booms'
import { boomStation } from '../src/p38BoomShape'
import { setPistonPower, pistonEngine } from '../src/pistonPower'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function engine(root: Group) {
  setPistonPower(root, 'cruise')
  root.position.set(0, 0, 0)
  root.updateMatrixWorld(true)
  const named = (name: string) => root.getObjectsByProperty('name', name) as Mesh[]
  return { named, ports: pistonEngine(root)!.ports }
}

for (const [name, build, n] of [
  ['Hurricane', buildHurricane, 3],
  ['Spitfire', buildSpitfire, 6],
  ['Mustang', buildP51, 6],
] as const)
  test(name + ' ejectors have distinct lips and unobstructed bores on both sides', () => {
    const root = build()
    checkPiston(root, name === 'Mustang' ? 'p51' : name === 'Spitfire' ? 'spitfire' : 'hurricane', n * 2)
    const { named, ports } = engine(root)
    const stacks = named('Exhaust stack')
    const bores = named('Exhaust bore')
    const slots = named(name === 'Mustang' ? 'Exhaust shroud' : 'Manifold slot')
    assert.equal(slots.length, 2)
    assert.equal(ports.length, 2 * n)
    assert.equal(stacks.length, ports.length)
    assert.equal(bores.length, ports.length)
    const surfaces = [...stacks, ...bores, ...slots]
    for (const mesh of surfaces) {
      mesh.geometry.boundsTree = new MeshBVH(mesh.geometry, { indirect: true })
      mesh.raycast = acceleratedRaycast
    }
    for (const [i, { centre, direction, radius }] of ports.entries()) {
      assert(direction.x > 0.8 && direction.z * centre.z > 0)
      assert(radius > 0.025 && radius < 0.065)
      const positions = stacks[i].geometry.getAttribute('position')
      const rim = new Vector3()
      // The final ring has 32 segments plus its repeated seam vertex.
      for (let j = positions.count - 33; j < positions.count - 1; j++)
        rim.add(new Vector3().fromBufferAttribute(positions, j))
      assert(rim.divideScalar(32).distanceTo(centre) < 1e-6, 'flow must start on the rim')
      if (name === 'Spitfire') {
        const end = (offset: number) =>
          new Vector3().fromBufferAttribute(positions, positions.count - 33 + offset)
        const height = end(8).distanceTo(end(24)),
          width = end(0).distanceTo(end(16))
        assert(height > 2.4 * width && height < 2.7 * width, 'flared fishtail')
      }
      const bvh = stacks[i].geometry.boundsTree as MeshBVH
      if (i % n)
        assert(
          !bvh.intersectsGeometry(stacks[i - 1].geometry, new Matrix4()),
          'adjacent stacks intersect at ' + i,
        )
      for (const slot of slots)
        assert(
          !(bores[i].geometry.boundsTree as MeshBVH).intersectsGeometry(slot.geometry, new Matrix4()),
          'slot clips bore ' + i,
        )
      const ray = new Raycaster(centre.clone().addScaledVector(direction, 0.04), direction.clone().negate())
      const hit = ray.intersectObjects(surfaces)[0]
      assert.equal(hit?.object.name, 'Exhaust bore', 'obstructed exhaust ' + i)
      assert(hit.distance > 0.057, 'insufficient recess ' + i)
    }
  })

test('Lightning turbine annuli and linked bypass valves remain clear at all three powers', () => {
  const root = new Group()
  booms(root)
  checkPiston(root, 'p38', 4)
  const { ports } = engine(root)
  assert.equal(ports.length, 4)
  for (const s of [-1, 1]) {
    const bank = ports.filter((p) => Math.abs(p.centre.z - s * boomStation) < 1e-6)
    const turbine = bank.find((p) => p.kind === 'turbine')!
    const bypass = bank.find((p) => p.kind === 'bypass')!
    assert.equal(turbine.direction.y, 1)
    assert.equal(bypass.direction.y, 1)
    assert(Math.abs(turbine.radius - 0.13) < 1e-10)
    assert(Math.abs(bypass.radius - 0.034) < 0.001)
    const boom = root.getObjectByName(s > 0 ? 'Port boom' : 'Starboard boom')!
    const down = (point: Vector3, dx: number) => {
      const origin = point.clone()
      origin.y = 0.7
      origin.x += dx
      return new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(boom)[0]
    }
    // Exposed buckets around a raised cooling hood, distinct from
    // the opening with the hinged disc immediately behind them.
    const ring = down(turbine.centre, 0.11).point.y
    assert(ring > 0.486 && ring <= turbine.centre.y + 0.001)
    assert(down(turbine.centre, 0).point.y > ring + 0.03)
    const valve = boom.getObjectByName('Wastegate butterfly') as Mesh
    const pin = boom.getObjectByName('Wastegate crank pin')!
    const link = boom.getObjectByName('Wastegate pushrod')!
    for (const [power, angle] of [
      ['cruise', 0.45],
      ['climb', 0.28],
      ['full', 0.1],
      ['cruise', 0.45],
    ] as const) {
      setPistonPower(root, power)
      root.updateMatrixWorld(true)
      assert(Math.abs(bypass.radius ** 2 - (0.084 ** 2 - 0.081 ** 2 * Math.cos(angle))) < 1e-10)
      const hit = down(bypass.centre, 0.05)
      assert.equal(hit.object.name, valve.name)
      assert(Math.abs(hit.point.y - (0.49 + 0.05 * Math.tan(angle) + 0.002 / Math.cos(angle))) < 1e-5)
      const positions = valve.geometry.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        const p = valve.localToWorld(new Vector3().fromBufferAttribute(positions, i))
        assert(p.y > 0.444 && p.y < bypass.centre.y)
        assert(Math.hypot(p.x - bypass.centre.x, p.z - bypass.centre.z) < 0.084)
      }
      const tip = link.localToWorld(new Vector3(0, 0.105, 0))
      assert(pin.worldToLocal(tip).length() < 0.009, 'pushrod detached from crank')
      const base = boom.worldToLocal(link.localToWorld(new Vector3(0, -0.105, 0)))
      assert(base.x > 5.218 && base.x < 5.29 && Math.hypot(base.y - 0.538, base.z - 0.127) < 0.007)
    }
  }
})
