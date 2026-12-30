import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, DoubleSide, Mesh, Ray, Raycaster, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { buildBf109 } from '../src/bf109'
import { buildFw190 } from '../src/fw190'
import { skin } from '../src/fw190Details'
import { wing } from '../src/bf109Details'
import { section } from '../src/geometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const model = buildBf109()
model.position.x = 0
model.updateMatrixWorld(true)
const fw = buildFw190()
fw.position.x = 0
fw.updateMatrixWorld(true)
const parts = (name: string) => model.getObjectsByProperty('name', name) as Mesh[]
const bounds = (m: Mesh) => new Box3().setFromObject(m, true)

test('Bf 109 balance feet land aft of the aileron hinge, weights project ahead of it', () => {
  const weights = parts('Aileron mass balance')
  assert.equal(weights.length, 2)
  assert.equal(parts('Aileron balance arm').length, 2)
  for (const [i, arm] of parts('Aileron balance arm').entries()) {
    const weight = weights[i].position,
      hinge = section(wing, Math.abs(weight.z))[1] - 0.28
    assert(weight.x < hinge)
    const foot = bounds(arm)
    assert(foot.max.x > hinge)
    const hit = new Raycaster(weight, new Vector3(0, 1, 0)).intersectObjects(parts('Wing'))[0]
    assert(hit.distance > 0.065 && hit.distance < 0.145)
  }
})

test('Bf 109 split radiator exits form the trailing edge with an unobstructed slot', () => {
  const uppers = parts('Upper radiator flap')
  assert.equal(uppers.length, 2)
  assert.equal(parts('Radiator end rib').length, 4)
  for (const [i, top] of uppers.entries()) {
    const bottom = parts('Lower radiator flap')[i]
    assert.notEqual(top.material, bottom.material)
    for (const flap of [top, bottom]) {
      const points = flap.geometry.attributes.position
      for (let j = 0; j < points.count; j++)
        assert(points.getX(j) <= section(wing, Math.abs(points.getZ(j)))[1] + 0.0001)
    }
    const z = (i === 0 ? 1 : -1) * 0.82
    const ray = new Raycaster(new Vector3(3.806, 1, z), new Vector3(0, -1, 0))
    assert.equal(ray.intersectObjects(parts('Wing')).length, 0)
    const [upper] = ray.intersectObject(top),
      [lower] = ray.intersectObject(bottom)
    assert(lower.distance - upper.distance > 0.08 && lower.distance - upper.distance < 0.22)
  }
})

test('The retracted F-2 wheels are full size and set in real apertures', () => {
  const tyres = parts('Main tyre')
  assert.equal(tyres.length, 2)
  assert.equal(parts('Tail wheel').length, 1)
  for (const wheel of [...tyres, ...parts('Tail wheel')]) {
    const main = wheel.name === 'Main tyre'
    wheel.geometry.computeBoundingBox()
    const { x, z } = wheel.geometry.boundingBox!.getSize(new Vector3())
    assert(Math.abs(x - (main ? 0.65 : 0.29)) < 0.0001)
    assert(Math.abs(z - (main ? 0.15 : 0.11)) < 0.0001)
    const centre = bounds(wheel).getCenter(new Vector3())
    if (main) centre.z += Math.sign(centre.z) * 0.25
    const ray = new Raycaster(centre.setY(-1), new Vector3(0, 1, 0))
    const [hit] = ray.intersectObject(wheel)
    assert(hit)
    const shells = parts(main ? 'Wing' : 'Fuselage')
    assert(ray.intersectObjects(shells).every((h) => h.distance > hit.distance + 0.12))
    if (!main) assert(hit.point.y > 0.01 && hit.point.y < 0.06)
  }
})

test('Bf 109 and Fw 190 MG 17 muzzles and barrels clear their recessed cowls', () => {
  for (const aircraft of [model, fw]) {
    const get = (name: string) => aircraft.getObjectsByProperty('name', name) as Mesh[]
    assert.equal(get('MG 17 muzzle').length, 2)
    assert.equal(get('MG 17 barrel').length, 2)
    const sheet = get('Fuselage').map((c) => new MeshBVH(c.geometry, { indirect: true }))
    assert.equal(sheet.length, 2)
    const ray = new Ray(new Vector3(), new Vector3(0, 1, 0))
    for (const piece of [...get('MG 17 muzzle'), ...get('MG 17 barrel')]) {
      const p = piece.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        ray.origin.fromBufferAttribute(p, i).applyMatrix4(piece.matrixWorld)
        assert(
          sheet.every((bvh) => !bvh.raycastFirst(ray, DoubleSide)),
          'Steel below skin at ' + ray.origin.toArray(),
        )
      }
    }
  }
})

test('Fw 190 A-1 fuel tank hand holes lie to starboard, oil filler on the port ring', () => {
  const oil = fw.getObjectsByProperty('name', 'Oil filler cap') as Mesh[]
  const fuel = fw.getObjectsByProperty('name', 'Starboard fuel access') as Mesh[]
  assert.equal(oil.length, 1)
  assert.equal(fuel.length, 2)
  assert(bounds(oil[0]).min.z > 0 && bounds(oil[0]).max.x < 0.9)
  assert(fuel.every((door) => bounds(door).max.z < 0))
  assert(bounds(fuel[0]).max.x < 2.8 && bounds(fuel[1]).min.x > 3.9)
  for (const door of [...oil, ...fuel]) {
    const p = door.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const gap = Math.abs(p.getZ(i)) - skin(p.getX(i), p.getY(i))
      assert(gap >= 0.003 && gap <= 0.007)
    }
  }
})

test('Fw 190 A-1 main instruments form an arc below the offset Revi and the clock', () => {
  const board = fw.getObjectByName('Instrument panel')!
  const sight = board.getObjectByName('Reflector sight glass') as Mesh
  const glass = board.getObjectByName('Instrument glass') as Mesh
  const p = glass.geometry.attributes.position
  // Each domed pane has its foremost vertex at the centre of its dial.
  const centres: number[][] = []
  for (let i = 0; i < p.count; i++) {
    if (p.getX(i) < 0.00369) continue
    const x = Math.round(280 - 1000 * p.getZ(i)),
      y = Math.round(148 - 1000 * p.getY(i))
    if (!centres.some(([a, b]) => x === a && y === b)) centres.push([x, y])
  }
  assert.equal(centres.length, 13)
  const main = centres.filter(([, y]) => y > 60 && y < 160).sort(([a], [b]) => a - b)
  assert.equal(main.length, 6)
  assert(main[0][1] > main[1][1] + 25 && main[5][1] > main[4][1] + 25)
  const clock = centres.find(([, y]) => y < 60)!
  const offset = bounds(sight).getCenter(new Vector3()).z
  assert(offset < -0.02 && offset > -0.06)
  assert(clock[0] > 280 - offset * 1000 + 60)
  assert(bounds(sight).min.y > bounds(glass).max.y)
})
