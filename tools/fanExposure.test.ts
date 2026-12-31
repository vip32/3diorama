import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Color, CubeCamera, Mesh, ShaderMaterial, Texture, Vector3, WebGLCubeRenderTarget } from 'three'
import { models } from '../src/models'
import { optics } from '../src/optics'
import { applyOcclusion, solidParts, transferStride } from '../src/occlusion'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('BMW 801 fan covers 3.2 times the propeller arc and restores the parked vanes', async () => {
  const model = models.find((m) => m.id === 'fw190')!
  const root = (await model.load()).build()
  const fan = root.getObjectByName('BMW 801 cooling fan')!
  assert(fan?.visible)
  const count = solidParts(root).reduce((n, m) => n + m.geometry.attributes.position.count, 0)
  applyOcclusion(root, new Uint8Array(count * transferStride))
  const probe = new CubeCamera(0.1, 10, new WebGLCubeRenderTarget(1))
  const update = optics(root, new Texture(), probe, model)
  const disc = root.getObjectByName('Propeller exposure') as Mesh
  const annulus = root.getObjectByName('Cooling fan exposure') as Mesh
  assert(annulus.material instanceof ShaderMaterial && disc.material instanceof ShaderMaterial)
  assert(annulus.material.transparent && !annulus.material.depthWrite)
  const envelope = new Box3().setFromObject(fan, true)
  const ring = new Box3().setFromObject(annulus, true)
  assert(Math.abs(envelope.getCenter(new Vector3()).x - ring.min.x) < 0.001)
  assert(Math.abs(envelope.max.z - ring.max.z) < 0.003)
  for (const [blur, shutter] of [
    [true, 100],
    [true, 2000],
    [false, 320],
  ] as const) {
    update({ ...model.defaults, rpm: 1800, blur, shutter }, new Vector3(0, 1, 0), 1, 0, new Color())
    assert.equal(annulus.visible, blur)
    assert.equal(fan.visible, !blur)
    const half: number = annulus.material.uniforms.sweep.value
    assert(Math.abs(half / disc.material.uniforms.sweep.value - 3.2) < 1e-6)
    assert(Math.abs((half * 360) / Math.PI - 34560 / shutter) < 1e-5)
  }
})
