import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { terrainDetail } from '../src/terrain'
import { classes, edgeClass, estimate, examples, taps } from './terrainFilters'

const coeff = new Float32Array(Uint8Array.from(readFileSync('assets/terrain.bin')).buffer)

test('only active terrain holds doubled textures and small devices keep the source', () => {
  const original = new T.WebGLRenderTarget()
  let bound = original,
    draws = 0,
    released = 0
  const gpu = {
    capabilities: { maxTextureSize: 4096 },
    getRenderTarget: () => bound,
    setRenderTarget: (target: T.WebGLRenderTarget) => {
      bound = target
    },
    render(quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>) {
      draws++
      assert.equal(quad.material.uniforms.bands.value, 3)
      assert.deepEqual([bound.width, bound.height], [2290, 2748])
      assert.equal(bound.texture.generateMipmaps, true)
      bound.addEventListener('dispose', () => {
        released++
      })
    },
  } as unknown as T.WebGLRenderer
  const plate = new T.Texture()
  plate.image = { width: 1145, height: 1374 }
  assert.equal(terrainDetail(gpu, coeff, false).resolve(plate, 3), plate)
  const detail = terrainDetail(gpu, coeff, true)
  const high = detail.resolve(plate, 3)
  assert.equal(high.isRenderTargetTexture, true)
  assert.equal(bound, original)
  detail.reset()
  detail.reset()
  plate.image = { width: 2049, height: 1024 }
  assert.equal(detail.resolve(plate), plate)
  assert.equal(draws, 1)
  assert.equal(released, 1)
})

test('terrain filters preserve uniform colours and follow edges in all four subpixels', () => {
  assert.equal(coeff.length, classes * taps * 4)
  assert.ok(coeff.every(Number.isFinite))
  const p = new Float64Array(taps)
  assert.equal(edgeClass(p), 0)
  for (let s = 0; s < 4; s++) assert.equal(estimate(p, 0, s, coeff), 0)
  for (const vertical of [false, true]) {
    for (let i = 0; i < taps; i++) p[i] = ((vertical ? Math.floor(i / 5) : i % 5) - 2) / 8
    const index = edgeClass(p)
    assert.equal(index, vertical ? 13 : 9)
    for (let s = 0; s < 4; s++) {
      const expected = s & (vertical ? 2 : 1) ? 1 : -1
      const value = estimate(p, index, s, coeff)
      assert.ok(Math.abs(value - expected / 32) < 0.018, String(value))
    }
  }
})

for (const file of ['weser.webp', 'volga.png']) {
  test('held-out terrain reconstruction improves on bilinear filtering for ' + file, async (t) => {
    let n = 0,
      linear = 0,
      trained = 0
    await examples(file, 4, (p, index) => {
      for (let s = 0; s < 4; s++) {
        const dx = s & 1 ? 1 : -1,
          dy = s & 2 ? 5 : -5
        const base = (3 * p[12 + dx] + 3 * p[12 + dy] + p[12 + dx + dy]) / 16
        const target = p[taps + s]
        linear += (base - target) ** 2
        trained += (estimate(p, index, s, coeff) - target) ** 2
        n++
      }
    })
    t.diagnostic(
      'Luminance RMS error on a 0–255 scale, bilinear ' +
        (255 * Math.sqrt(linear / n)).toFixed(2) +
        ', reconstructed ' +
        (255 * Math.sqrt(trained / n)).toFixed(2),
    )
    assert.ok(n > 50000 && trained < 0.95 * linear)
  })
}
