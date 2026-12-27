import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Raycaster, Vector3 } from 'three'
import { stores } from '../src/a1h'
import { wing, foil } from '../src/a1hShape'
import { section } from '../src/geometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('AD-6 has a bare centre rack, upright tank carriers and twelve canted outer racks', () => {
  const root = new Group()
  stores(root)
  root.updateMatrixWorld(true)
  assert.equal(root.children.length, 15)
  const middle = new Box3().setFromObject(root.getObjectByName('Empty centreline pylon')!, true)
  assert(middle.min.x < 3 && middle.max.x > 4 && middle.min.y > -1.3)
  assert.equal(root.children.filter((g) => g.name.includes(' bomb ')).length, 6)
  // Probe through each mounting point at the span station on the Douglas drawing.
  // The cant must move a suspended load outboard, leaving the tank carriers vertical.
  const stations = [118.348, 152.061, 167.946, 181.877, 198.23, 215.419, 229.011]
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'Port' : 'Starboard'
    const racks = root.children.filter((g) => g.name.startsWith(side))
    assert.equal(racks.length, stations.length)
    for (const [i, rack] of racks.entries()) {
      const z = stations[i] * 0.0254
      const x = i === 0 ? 3.48 : 3.73
      const [le, te] = section(wing, z)
      const y = foil(wing, (x - le) / (te - le), z, -1)[1]
      // The top is open inside the wing. Intersect both side walls just
      // inside the lower skin and check the midpoint of the two faces.
      const ray = new Raycaster(new Vector3(x, y + 0.01, z * s - 0.15), new Vector3(0, 0, 1))
      const hits = ray.intersectObject(rack)
      assert(hits.length >= 2, rack.name)
      const mid = (hits[0].point.z + hits.at(-1)!.point.z) / 2
      assert(Math.abs(mid - z * s) < 0.002, rack.name)
      if (i === 0) assert.equal(rack.rotation.x, 0)
      else assert(Math.abs(rack.rotation.x + s * 0.054) < 0.002)
    }
  }
})
