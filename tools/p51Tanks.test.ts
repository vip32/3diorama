import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Raycaster, Vector3 } from 'three'
import { section } from '../src/geometry'
import { wingSurface } from '../src/p51'
import { rackStation, wing } from '../src/p51Details'
import { addP51Tanks } from '../src/p51Tanks'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('Mustang escort tanks meet all eight sway feet without changing the existing racks', () => {
  const root = new Group()
  const airframe = new Group()
  root.add(airframe)
  addP51Tanks(root)
  assert.equal(root.children.length, 2)
  assert.equal(root.children[0], airframe)
  const pair = root.children[1]
  assert.equal(pair.children.length, 2)
  root.updateMatrixWorld()
  const [le, te] = section(wing, rackStation)
  for (const [i, tank] of pair.children.entries()) {
    const z = i ? -rackStation : rackStation
    const bounds = new Box3().setFromObject(tank, true)
    assert(Math.abs(bounds.getCenter(new Vector3()).z - z) < 0.001)
    assert(Math.abs(bounds.max.x - bounds.min.x - 1.889) < 0.002)
    const pads = tank.getObjectByName('Hardwood sway pads')!
    const shell = tank.getObjectByName('Pressed tank shell')!
    for (const dx of [0.41, 0.77]) {
      const u = Math.acos(1 - (2 * dx) / (te - le)) / Math.PI
      const foot = wingSurface(u, rackStation, -1)[1] - 0.11
      for (const offset of [-0.098, 0.098]) {
        const ray = new Raycaster(new Vector3(le + dx, 0, z + offset), new Vector3(0, -1, 0))
        const [upper, lower] = ray.intersectObject(pads)
        const [skin] = ray.intersectObject(shell)
        assert(upper.point.y >= foot && upper.point.y - foot < 0.01)
        assert(lower.point.y < skin.point.y && skin.point.y - lower.point.y < 0.01)
      }
    }
  }
})
