import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Raycaster, Vector3 } from 'three'
import { stores } from '../src/f105dStores'
import { addF105Tanks } from '../src/f105dTanks'
import { wingHeight } from '../src/f105dPlan'
import { body, muzzle, shell, hull } from '../src/f105dShape'
import { section } from '../src/geometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('the Thunderchief gun trough is recessed on the port cheek alone', () => {
  const x = muzzle.front + 0.87 * (muzzle.rear - muzzle.front)
  let depth = 0
  for (let i = 0; i <= 160; i++) {
    const v = i / 160
    const [, , z] = hull(x, v, 1)
    const port = shell(x, v, 1, false)
    depth = Math.max(depth, z - port[2])
    if (Math.abs(port[1] - muzzle.y) > muzzle.half) assert.equal(port[2], z)
    assert.equal(shell(x, v, -1, false)[2], -z)
  }
  assert(depth > 0.055 && depth < 0.071)
})

test('the 450 US gal tanks fit the inboard stations and clear the centre and outer pylons', () => {
  const root = new Group()
  stores(root)
  addF105Tanks(root)
  root.updateMatrixWorld(true)
  const pair = root.getObjectByName('450 US gal wing tanks')!
  assert.equal(pair.children.length, 2)
  const centre = new Box3().setFromObject(root.getObjectByName('Centreline rack')!, true)
  for (const [side, z] of [
    ['Port', 2.58],
    ['Starboard', -2.58],
  ] as const) {
    const tank = pair.getObjectByName(side + ' 450 US gal tank')!
    const bounds = new Box3().setFromObject(tank, true)
    const outer = new Box3().setFromObject(root.getObjectByName(side + ' outer pylon')!, true)
    assert(!bounds.intersectsBox(centre) && !bounds.intersectsBox(outer))
    const shell = tank.getObjectByName('450 US gal tank shell')!
    const fairing = tank.getObjectByName('Tank fairing')!
    const size = new Box3().setFromObject(shell, true).getSize(new Vector3())
    assert(Math.abs(size.z - 29 * 0.0254) < 0.001)
    assert(Math.abs(size.x - 227.55 * 0.0254 * Math.cos(Math.PI / 60)) < 0.002)
    for (const x of [11.235, 11.97, 12.699]) {
      const skin = wingHeight(x, z, -1)
      const ray = new Raycaster(new Vector3(x, skin + 0.1, z), new Vector3(0, -1, 0))
      const hits = ray.intersectObject(fairing)
      const shoulder = ray.intersectObject(shell)[0].point.y
      assert(hits[0].point.y >= skin && hits[0].point.y < skin + 0.04)
      const bottom = hits.at(-1)!.point.y
      assert(bottom < shoulder && bottom > shoulder - 0.04)
    }
  }
})

test('the Thunderchief carries sixteen separate M117s on five connected stations', () => {
  const root = new Group()
  stores(root)
  root.updateMatrixWorld(true)
  const locations: Vector3[] = []
  for (const [station, count] of [
    ['Centreline rack', 6],
    ['Port inner rack', 4],
    ['Starboard inner rack', 4],
    ['Port outer pylon', 1],
    ['Starboard outer pylon', 1],
  ] as const) {
    const group = root.getObjectByName(station)!
    const bombs = group.children.filter((child) => child.name === 'M117 · 750 lb')
    assert.equal(bombs.length, count, station)
    locations.push(...bombs.map((bomb) => bomb.position))
    // At the shoe centre the pylon must reach the lower skin. Check the
    // attachments alone so that none of the cases can hide a missing pylon.
    const fittings = group.children.filter((c) => !bombs.includes(c))
    // The lower row hangs directly beneath the pylon centre. The side
    // brackets make the inner racks' overall bounding boxes asymmetric.
    const bottom = Math.min(...bombs.map((b) => b.position.y))
    const row = bombs.filter((b) => b.position.y === bottom)
    const x = row.reduce((sum, b) => sum + b.position.x, 0) / row.length
    const z = row[0].position.z
    const skin = count === 6 ? section(body, x)[1] : wingHeight(x, z, -1)
    const ray = new Raycaster(new Vector3(x, skin + 0.1, z), new Vector3(0, -1, 0))
    const hit = ray.intersectObjects(fittings)[0]
    assert(hit && hit.point.y >= skin && hit.point.y < skin + 0.07, station)
    const pylon = new Box3().setFromObject(hit.object, true)
    const braces = new Box3()
    for (const fitting of fittings) {
      if (fitting !== hit.object) braces.expandByObject(fitting, true)
    }
    assert(braces.intersectsBox(pylon), station + ' mounting shoe must meet the pylon')
    for (const bomb of bombs) {
      assert(braces.intersectsBox(new Box3().setFromObject(bomb, true)), station + ' unsupported case')
    }
  }
  for (const a of locations) {
    assert(
      locations.some((b) => a.x === b.x && a.y === b.y && a.z === -b.z),
      'asymmetric load',
    )
    for (const b of locations) {
      if (a === b) continue
      assert(Math.abs(a.x - b.x) > 2.18 || Math.hypot(a.y - b.y, a.z - b.z) > 0.42, 'overlapping stores')
    }
  }
})
