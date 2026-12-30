import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, DoubleSide, Group, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { buildStuka, mountedStukaBomb } from '../src/stuka'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const model = buildStuka()
model.position.x = 0
model.updateMatrixWorld(true)
const parts = (name: string) => model.children.filter((c) => c.name === name) as Mesh[]
const bounds = (m: Mesh) => new Box3().setFromObject(m, true)

test('Each Ju 87 dive brake rib contacts all three slats', () => {
  const slats = parts('Dive brake slat')
  const ribs = parts('Dive brake hinge rib')
  assert.equal(slats.length, 6)
  assert.equal(ribs.length, 6)
  for (const rib of ribs) {
    const hits = slats.filter((s) => {
      const ray = new Raycaster(new Vector3(s.position.x, -1, rib.position.z), new Vector3(0, 1, 0))
      const [bottom] = ray.intersectObject(s),
        [foot] = ray.intersectObject(rib)
      return bottom && foot && foot.distance - bottom.distance < 0.018
    })
    assert.equal(hits.length, 3)
  }
})

test('Ju 87 paired barrel axes and jackets clear the remaining Perspex', () => {
  const [hood] = parts('Perspex hood')
  assert(!Array.isArray(hood.material))
  hood.material.side = DoubleSide
  const barrels = parts('Rear barrel')
  assert.equal(barrels.length, 2)
  for (const barrel of barrels) {
    const direction = new Vector3(0, 1, 0).applyQuaternion(barrel.quaternion)
    for (const z of [-0.023, 0, 0.023]) {
      const ray = new Raycaster(barrel.position.clone().add(new Vector3(0, 0, z)), direction)
      assert.equal(ray.intersectObject(hood).length, 0)
    }
  }
})

test('Pilot’s closed floor port clears the carried bomb lug', () => {
  const stores = new Group()
  mountedStukaBomb(stores, model)
  const belly = bounds(parts('Belly viewing window')[0])
  assert(belly.max.x < bounds(stores.getObjectByName('Suspension lug') as Mesh).min.x)
  assert(belly.max.y < -0.68)
  const hits = new Raycaster(new Vector3(3.63, 0.1, 0), new Vector3(0, -1, 0)).intersectObjects(
    model.children,
  )
  assert.equal(hits[0].object.name, 'Floor viewing window')
  assert(hits.some((h) => h.object.name === 'Floor window shutter'))
})

test('Spats have closed noses, handed outer paint and clear tyre openings', () => {
  const sheets = parts('Wheel fairing')
  assert.equal(sheets.length, 4)
  assert.equal(new Set(sheets.map((s) => s.material)).size, 3)
  for (const sheet of sheets) {
    // At the middle of a readable 2 the diagonal descends to the left.
    // The projected X direction reverses in the starboard profile.
    const side = bounds(sheet).getCenter(new Vector3()).z
    const map = (sheet.material as MeshStandardMaterial).map!.image as HTMLCanvasElement
    const stroke = (v: number) => {
      const x0 = Math.floor((map.width * 0.26) / 1.7)
      const row = map
        .getContext('2d')!
        .getImageData(x0, Math.floor(map.height * v), Math.floor((map.width * 0.22) / 1.7), 1).data
      let x = 0,
        count = 0
      for (let i = 0; i < row.length; i += 4)
        if (row[i] > row[i + 1] + 42) {
          x += i / 4
          count++
        }
      return count ? x / count : null
    }
    const high = stroke(0.38),
      low = stroke(0.45)
    if (Math.abs(side) > 1.491) {
      assert(high !== null && low !== null && (high - low) * side > 0)
    } else assert(high === null && low === null)

    const p = sheet.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = Math.abs(p.getZ(i)) - 1.491
      const d = Math.hypot(Math.hypot(x - 2.949, y + 1.85) - 0.279, z)
      assert(d > 0.111, 'Spat clearance at ' + [x, y, z, d].join(' '))
      if (x < 2.4551 || x > 4.0519) assert(Math.abs(z) < 0.0001)
    }
  }
})

test('Ju 87 tail inspection covers sit flush on the tapered airfoil', () => {
  const covers = parts('Tail inspection cover')
  assert.equal(covers.length, 10)
  for (const cover of covers) {
    const centre = bounds(cover).getCenter(new Vector3())
    const ray = new Raycaster(centre.setY(0.35), new Vector3(0, 1, 0))
    const [skin] = ray.intersectObjects(parts('Horizontal stabiliser'))
    const [plate] = ray.intersectObject(cover)
    assert(plate && skin)
    assert(skin.distance - plate.distance > 0 && skin.distance - plate.distance < 0.003)
  }
})
