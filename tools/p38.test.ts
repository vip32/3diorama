import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Color, CubeCamera, Group, Mesh, Texture, Vector3, WebGLCubeRenderTarget } from 'three'
import { models } from '../src/models'
import { optics } from '../src/optics'
import { applyOcclusion, solidParts, transferStride } from '../src/occlusion'
import { lightningProp, propellers } from '../src/p38'
import { booms } from '../src/p38Booms'
import { skin } from '../src/p38BoomShape'
import { back, bow, channel, front, hinge, hull, pane, screenEdge } from '../src/p38Shape'
import { tanks } from '../src/p38Tanks'
import { wings, wingUnderside } from '../src/p38Wings'
import { tailChord, tailHeight, tailHinge, tailLeading } from '../src/p38WingShape'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('Lightning windscreen is planar and meets the bow above the roll-down windows', () => {
  const y0 = pane(front, 0.5)[1]
  const slope = (pane(bow, 0.5)[1] - y0) / (bow - front)
  assert(Math.abs((Math.atan(slope) * 180) / Math.PI - 27) < 1)
  for (let i = 0; i <= 20; i++) {
    const x = front + ((bow - front) * i) / 20
    for (const v of [screenEdge, 0.5, 1 - screenEdge]) {
      assert(Math.abs(pane(x, v)[1] - (y0 + slope * (x - front))) < 1e-6)
    }
  }
  assert(pane(bow, screenEdge)[1] - pane(bow, channel)[1] > 0.1)
})

test('Lightning upper channels stay level from bow to hinge and the sill follows the nacelle', () => {
  for (const s of [1, -1]) {
    const edge = s === 1 ? 0 : 1
    const rail = edge + s * channel
    const [, height, width] = pane(bow, rail)
    for (let i = 0; i <= 64; i++) {
      const x = bow + ((hinge - bow) * i) / 64
      const [, y, z] = pane(x, rail)
      assert(Math.abs(y - height) < 0.001 && Math.abs(z - width) < 0.001)
      const ratio = (y - pane(x, edge)[1]) / (hinge - bow)
      assert(ratio > 0.5 && ratio < 0.6)

      const station = front + ((back - front) * i) / 64
      const [lip] = hull(station, 0, s)
      assert(new Vector3(...pane(station, edge)).distanceTo(new Vector3(...lip)) < 0.001)
    }
  }
})

test('Lightning carries a tapered shroud scoop and two oil cooler doors on all four cheeks', () => {
  const root = new Group()
  booms(root)
  for (const boom of ['Port boom', 'Starboard boom']) {
    const engine = root.getObjectByName(boom)!
    for (const face of ['Inner', 'Outer']) {
      const sheet = engine.getObjectByName(face + ' Allison cowling') as Mesh
      const points = sheet.geometry.attributes.position
      const side = Math.sign(engine.position.z) * (face === 'Outer' ? 1 : -1)
      let mouth = 0,
        tail = 0,
        first = 0,
        second = 0
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i),
          y = points.getY(i)
        if (x < 2.07 || x > 2.9) continue
        const lift = side * points.getZ(i) - skin(x, y)
        if (y > 0.02 && y < 0.2) {
          if (x < 2.1) mouth = Math.max(mouth, lift)
          if (x > 2.41) tail = Math.max(tail, lift)
        }
        if (y < -0.37 && y > -0.61) {
          if (x > 2.6 && x < 2.67) first = Math.max(first, lift)
          if (x > 2.8) second = Math.max(second, lift)
        }
      }
      assert(mouth > 0.055 && mouth < 0.08 && tail > 0.005 && tail < mouth / 2, boom + ' ' + face + ' scoop')
      assert(first > 0.02 && second > 0.02, boom + ' ' + face + ' outlets')
    }
  }
})

test('Lightning elevator carries a forward-raked mass balance on each face', () => {
  const root = new Group()
  wings(root)
  const axis = tailHeight(0, 0, 1)
  for (const [label, face] of [
    ['Upper', 1],
    ['Lower', -1],
  ] as const) {
    const balance = root.getObjectByName(label + ' elevator mass balance') as Mesh
    const points = balance.geometry.attributes.position
    const weight = new Box3()
    let seated = false
    for (let i = 0; i < points.count; i++) {
      const point = new Vector3().fromBufferAttribute(points, i)
      const surface = tailHeight((point.x - tailLeading) / tailChord, point.z, face)
      if (face * (point.y - surface) <= 0) {
        assert(point.x > tailHinge, label + ' mount must sit on the moving elevator')
        seated = true
      }
      if (face * (point.y - axis) > 0.29) weight.expandByPoint(point)
    }
    assert(seated)
    assert(Math.abs(weight.getCenter(new Vector3()).z) < 0.001)
    assert(weight.min.x < tailHinge - 0.3 && weight.max.x < tailHinge + 0.08)
    assert(weight.getSize(new Vector3()).x > 0.38)
  }
})

test('Lightning exposes both handed discs on their own shafts and restores all six solid blades', () => {
  const model = models.find((m) => m.id === 'p38')!
  const root = new Group()
  propellers(root)
  const shafts = root.children.slice()
  assert.equal(shafts.length, 2)
  const count = solidParts(root).reduce((n, m) => n + m.geometry.attributes.position.count, 0)
  applyOcclusion(root, new Uint8Array(count * transferStride))
  const hood = new Mesh()
  hood.name = 'Perspex hood'
  root.add(hood)
  const probe = new CubeCamera(0.1, 10, new WebGLCubeRenderTarget(1))
  const update = optics(root, new Texture(), probe, model)
  for (const blur of [true, false]) {
    update({ ...model.defaults, blur }, new Vector3(0, 1, 0), 1, 0, new Color())
    for (const [i, shaft] of shafts.entries()) {
      const blades = shaft.getObjectByName('Propeller')!
      const disc = shaft.getObjectByName('Propeller exposure')!
      const direction = i === 0 ? 1 : -1
      assert.equal(blades.children.filter((child) => child.name === 'Propeller blade').length, 3)
      assert.equal(blades.visible, !blur)
      assert.equal(disc.visible, blur)
      assert.equal(disc.scale.z, direction)
      const center = disc.getWorldPosition(new Vector3())
      assert(Math.abs(center.x - 1.571625) < 1e-5)
      assert(Math.abs(center.z - direction * 2.4384) < 1e-5)
    }
  }
})

test('Lightning tank fairings meet the wing between the pod and each boom', () => {
  const root = new Group()
  tanks(root)
  assert.equal(root.children.length, 2)
  for (const side of ['Port', 'Starboard']) {
    const tank = root.getObjectByName(side + ' 150 US gal drop tank')!
    const skin = new Box3().setFromObject(tank.getObjectByName('Pressed tank shell')!, true)
    const z = skin.getCenter(new Vector3()).z
    assert(z * (side === 'Port' ? 1 : -1) > 0.9 && Math.abs(z) < 1.5)
    assert(skin.min.x > lightningProp.x + 0.15)
    const wall = tank.getObjectByName('Tank rack fairing') as Mesh
    const points = wall.geometry.attributes.position
    let contacts = 0
    for (let j = 0; j < points.count; j++) {
      const gap = wingUnderside(points.getX(j), Math.abs(points.getZ(j))) - points.getY(j)
      assert(gap > -0.012)
      if (gap <= 0) contacts++
    }
    assert(contacts > 10)
    assert(new Box3().setFromObject(tank, true).max.y > skin.max.y)
  }
})
