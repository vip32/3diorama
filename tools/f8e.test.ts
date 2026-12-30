import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { cheeks, fittings } from '../src/f8e'
import { belly, guns, skin, sockets } from '../src/f8eShape'
import { sidewinders } from '../src/f8eStores'
import { tailpipe } from '../src/f8eEngine'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('both Crusader cheeks have two inset mouths behind rolled fairings', () => {
  const root = new Group()
  for (const s of [-1, 1]) {
    cheeks(root, s, new MeshStandardMaterial())
    root.updateMatrixWorld(true)
    for (const [front, y] of guns) {
      const probe = (x: number) =>
        new Raycaster(new Vector3(x, y, s), new Vector3(0, 0, -s)).intersectObject(root)[0]
      const x = front + 0.243
      const bore = probe(x)
      assert.equal(bore.object.name, 'Cannon trough')
      assert(Math.abs(bore.point.z) < skin(x, y) - 0.009)
      const aft = probe(front + 0.42)
      assert.equal(aft.object.name, 'Cannon fairing')
      assert(Math.abs(aft.point.z) > skin(front + 0.42, y) + 0.04)
    }
  }
})

test('fixed catapult and holdback pins cross open pockets clear of the stowed hook', () => {
  const root = new Group()
  fittings(root)
  root.updateMatrixWorld(true)
  for (const { x, z, name } of sockets) {
    const look = (dx: number) =>
      new Raycaster(new Vector3(x + dx, -1, z), new Vector3(0, 1, 0)).intersectObject(root)[0]
    assert.equal(look(0).object.name, name)
    assert(look(0.055).point.y - belly(x + 0.055, z) > 0.033)
    assert(look(0.129).point.y < belly(x + 0.129, z))
  }
})

test('empty Crusader rails expose a channel between two metal guides at every station', () => {
  const root = new Group()
  sidewinders(root)
  root.updateMatrixWorld(true)
  for (const s of [-1, 1]) {
    const rack = root.getObjectByName(s > 0 ? 'Port Y rack' : 'Starboard Y rack')!
    const hardware = rack.children.filter((c) => !c.name.includes('AIM-9D'))
    for (const y of [0.159, -0.409]) {
      const depth = (dy: number) =>
        new Raycaster(new Vector3(6.39, y + dy, s * 1.1), new Vector3(0, 0, -s)).intersectObjects(hardware)[0]
          .distance
      for (const d of [-1, 1]) assert(depth(0) - depth(0.025 * d) > 0.022)
    }
  }
})

test('the 24 inner J57 leaves enter the forward return of the tailpipe liner', () => {
  const root = new Group()
  tailpipe(root)
  root.updateMatrixWorld(true)
  for (let i = 0; i < 24; i++) {
    // Just inside the low edge, a ray crosses the leaf, support,
    // neighbouring high edge and liner. Crossing the support reverses
    // the first two hits. A gap at either seam would lose one hit.
    const a = (2 * Math.PI * (i + 0.02)) / 24
    const radius = (x: number) =>
      new Raycaster(
        new Vector3(x, 0.2135, 0),
        new Vector3(0, Math.cos(a), Math.sin(a)),
        0,
        0.48,
      ).intersectObject(root)
    const start = radius(15.5243)
    const end = radius(15.527)
    assert.equal(start.length, 4)
    assert.equal(end.length, 4)
    assert.notEqual(start[0].object, start[1].object)
    assert.equal(start[0].object, end[1].object)
    assert.equal(start[1].object, end[0].object)
    assert(start[2].distance - start[0].distance > 0.002)
    assert(end[3].distance - end[2].distance > 0.004)
  }
})
