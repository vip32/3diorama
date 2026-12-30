import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Group, Mesh, Raycaster, Vector3 } from 'three'
import { bodyPanel, gunPort } from '../src/f5a'
import { foil, hull, tail, wing } from '../src/f5aShape'
import { bodyUV, freedomBody } from '../src/f5aPaint'
import { externalStores } from '../src/f5aStores'
import { paint, section } from '../src/geometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

const phase = (q: number) => Math.acos(1 - 2 * q) / Math.PI

test('F-5A sections hold the Northrop thickness, droop, aft slope and tail anhedral', () => {
  for (const rows of [wing, tail]) {
    const stab = rows === tail
    for (const [z, le, te, h] of rows) {
      const chord = te - le
      const y = (q: number, s: number) => foil(rows, z, phase(q), s)[1]
      const heights = Array.from({ length: 201 }, (_, i) => (y(i / 200, 1) - y(i / 200, -1)) / chord)
      assert(Math.abs(Math.max(...heights) - (stab ? 0.04 : 0.048)) < 0.00005)
      assert(Math.abs((h - y(0, 1)) / chord - (stab ? 0 : 0.01)) < 0.00001)
      assert(Math.abs(y(1, -1) - h) < 1e-6)
      if (!stab)
        for (const q of [0.82, 0.88, 0.95]) {
          assert(Math.abs((y(q, 1) - h) / ((1 - q) * chord) - Math.tan((3.5 * Math.PI) / 180)) < 1e-6)
        }
    }
  }
  const slope = (tail[0][3] - tail.at(-1)![3]) / (tail.at(-1)![0] - tail[0][0])
  assert(Math.abs((Math.atan(slope) * 180) / Math.PI - 4) < 0.1)
})

test('all four F-5A pylon shoulders terminate within the local wing section', () => {
  const root = new Group()
  externalStores(root)
  const { position, uv } = (root.getObjectByName('Wing pylons') as Mesh).geometry.attributes
  const stations = new Set<number>()
  for (let i = 0; i < position.count; i++) {
    if (uv.getY(i) !== 0) continue
    const z = Math.abs(position.getZ(i))
    const [le, te] = section(wing, z)
    const p = phase((position.getX(i) - le) / (te - le))
    const y = position.getY(i)
    assert(y - foil(wing, z, p, -1)[1] > 0.006)
    assert(foil(wing, z, p, 1)[1] - y > 0.006)
    stations.add(Math.round(position.getZ(i)))
  }
  assert.equal(stations.size, 4)
})

test('each M39 has an open annular lip, an inset bore and a sunken channel', () => {
  for (const s of [-1, 1]) {
    const root = new Group()
    const steel = paint('#999999')
    const nose = new Mesh(bodyPanel(2.21, 3.04, s, true), steel)
    root.add(nose)
    gunPort(root, s, steel, paint('#000000'))
    const aim = new Vector3(1, 0.019 / 0.512, 0).normalize()
    const hit = (dz: number) =>
      new Raycaster(
        new Vector3(2.433, 0.143, s * (0.232 + dz)).addScaledVector(aim, -0.5),
        aim,
      ).intersectObject(root)[0]
    assert.equal(hit(0.024).object.name, 'M39 sleeve')
    for (const d of [0, 0.015, -0.015]) {
      assert.equal(hit(d).object.name, 'M39 recessed bore')
      assert(hit(d).distance - hit(0.024).distance > 0.16)
    }
    const below = new Raycaster(new Vector3(2.57, 1, 0.232 * s), new Vector3(0, -1, 0)).intersectObject(
      nose,
    )[0]
    assert(below.point.y < 0.093)
  }
})

test('F-5A camouflage agrees across the centreline at the guns and rear bow', () => {
  const skins = [1, -1].map((s) => freedomBody(s).map!.image as HTMLCanvasElement)
  for (const x of [2.77, 2.93, 3.01, 3.35, 3.53, 3.74, 4.099, 6.735, 6.8, 6.93]) {
    const [u, v] = bodyUV(...hull(x, 0, 1)[0])
    const [port, starboard] = skins.map(
      (c) => c.getContext('2d')!.getImageData(Math.round(u * c.width), Math.round(v * c.height), 1, 1).data,
    )
    for (let i = 0; i < 3; i++) assert(Math.abs(port[i] - starboard[i]) < 25)
  }
})
