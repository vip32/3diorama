import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Color, CubeCamera, Group, Mesh, Texture, Vector3, WebGLCubeRenderTarget } from 'three'
import { models } from '../src/models'
import { optics } from '../src/optics'
import { applyOcclusion, solidParts, transferStride } from '../src/occlusion'
import { lightningProp, propellers } from '../src/p38'
import { tanks } from '../src/p38Tanks'
import { wingUnderside } from '../src/p38Wings'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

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
