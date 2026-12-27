import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, BoxGeometry, DoubleSide, Group, Mesh, Raycaster, Vector3 } from 'three'
import { aerials } from '../src/bf110'
import { cockpit } from '../src/bf110Details'
import { keel } from '../src/bf110Shape'
import { deflateSync } from 'three/addons/libs/fflate.module.js'
import { mountLoadouts } from '../src/loadouts'
import { transferStride } from '../src/occlusion'
import { bombFit, rackName } from '../src/bf110Stores'
import { chord, span, tailSpan } from '../src/bf110WingShape'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('Bf 110 C crew face opposite directions beneath an unbroken hood', () => {
  const root = new Group()
  cockpit(root)
  root.updateMatrixWorld(true)
  const hood = root.getObjectByName('Perspex hood') as Mesh
  assert(!Array.isArray(hood.material))
  hood.material.side = DoubleSide
  for (const name of ['Pilot', 'Radio operator']) {
    const crew = root.getObjectByName(name)!
    const forward = new Vector3(-1, 0, 0).transformDirection(crew.matrixWorld)
    assert.equal(forward.x, name === 'Pilot' ? -1 : 1)
    const head = new Box3().setFromObject(crew.getObjectByName('Flying helmet and goggles')!, true)
    const centre = head.getCenter(new Vector3())
    const hits = new Raycaster(centre, new Vector3(0, 1, 0)).intersectObject(hood)
    assert(hits.length)
    const gap = hits[0].point.y - head.max.y
    assert(gap > 0.035 && gap < 0.17, name + ' headroom ' + gap)
  }
})

test('Fornebu option removes both SC 250s and carrier as a single unit', () => {
  const root = new Group()
  bombFit(root)
  aerials(root)
  root.updateMatrixWorld(true)
  const rack = root.getObjectByName(rackName)!
  const fairing = new Box3().setFromObject(rack.getObjectByName('Twin carrier fairing')!, true)
  const keelHeight = keel(fairing.getCenter(new Vector3()).x)
  assert(fairing.min.y < keelHeight && fairing.max.y > keelHeight)
  const bounds = ['Port', 'Starboard'].map((side) => {
    const unit = rack.getObjectByName(side + ' SC 250')!
    const store = new Box3().setFromObject(unit, true)
    assert(store.intersectsBox(fairing))
    assert(Math.abs(store.getSize(new Vector3()).x - 1.64) < 0.001)
    return store
  })
  assert(bounds[0].min.z > 0 && bounds[1].max.z < 0)
  rack.visible = false
  const rest: string[] = []
  root.traverseVisible((part) => rest.push(part.name))
  assert(!rest.some((name) => name.includes('SC 250') || name.includes('carrier')))
  assert(rest.includes('Direction finding loop'))
  assert.equal(rest.filter((name) => name === 'Aerial wire').length, 2)
  const wires = new Box3().setFromObject(root.getObjectByName('Radio aerials')!, true)
  assert(Math.abs(wires.max.z - tailSpan) < 0.005 && Math.abs(wires.min.z + tailSpan) < 0.005)
})

test('changing the Bf 110 fit replaces the rack shadow and restores the original lighting', () => {
  const root = new Group()
  const fuselage = new Mesh(new BoxGeometry()),
    wing = new Mesh(new BoxGeometry()),
    rack = new Group()
  rack.name = rackName
  root.add(fuselage, wing, rack)
  const next = transferStride * fuselage.geometry.attributes.position.count
  const data = new Uint8Array(2 * next).fill(127)
  const delta = new Uint8Array(data.length)
  delta[0] = 127 ^ 205
  delta[next + 10] = 127 ^ 242
  delta[next + 11] = 127 ^ 68
  const toggle = mountLoadouts(root, 'bf110', data, (file) => {
    assert.equal(file, 'bf110-fornebu.bin')
    return deflateSync(delta)
  })!
  toggle(1)
  assert(!rack.visible)
  assert.equal(fuselage.geometry.getAttribute('color').array[0], 205)
  assert.equal(wing.geometry.getAttribute('color').array[3], 242)
  const sky = wing.geometry.getAttribute('blockedSky')
  assert.equal(sky.getX(1), 68 / 255)
  toggle(0)
  assert.equal(sky.getX(1), 127 / 255)
  assert(rack.visible)
  assert(data.every((b) => b === 127))
  assert.equal(wing.geometry.getAttribute('color').array[3], 127)
})

test('Bf 110 C planform retains 16.25 m span and 38.4 square metres', () => {
  assert.equal(span * 2, 16.25)
  let area = 0
  for (let i = 0; i < 2000; i++) area += (chord((span * (i + 0.5)) / 2000) * 2 * span) / 2000
  assert(Math.abs(area - 38.4) < 0.02)
})
