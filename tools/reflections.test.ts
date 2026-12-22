import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { screenReflections } from '../src/reflections'
import { shadowFragment } from '../src/shadows'
import { exposureSample, sampleCamera } from '../src/settle'

function renderer(maxTextures = 16, half = true) {
  const targets: T.WebGLRenderTarget[] = []
  return {
    targets,
    gpu: {
      capabilities: { maxTextures },
      extensions: { has: () => half },
      render() {},
      setRenderTarget(target: T.WebGLRenderTarget | null) {
        if (target) targets.push(target)
      },
    } as unknown as T.WebGLRenderer,
  }
}

test('self-reflections leave software, low sampler budgets and byte targets untouched', () => {
  assert.equal(screenReflections(renderer().gpu, true), undefined)
  assert.equal(screenReflections(renderer(12).gpu, false), undefined)
  assert.equal(screenReflections(renderer(16, false).gpu, false), undefined)
})

test('aperture shear and crop reproject into a bounded first exposure without reading the current target', () => {
  const { gpu, targets } = renderer()
  const reflections = screenReflections(gpu, false)!
  const film = new T.WebGLRenderTarget(3840, 2160, { depthTexture: new T.DepthTexture(3840, 2160) })
  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.04, 180)
  camera.setViewOffset(3840, 2160, 70, 80, 3840, 2160)
  camera.position.set(1, 2, 7)
  camera.lookAt(0, 0, 0)
  const view = (index: number) =>
    sampleCamera(camera, exposureSample(index, 32), 3840, 2160, 7, 85, 2, false).eye
  const source = view(0),
    eye = view(1)
  reflections.capture(film, source)
  assert.equal(targets.length, 1)
  assert(targets[0].width * targets[0].height < 1002000)
  assert.notEqual(film.texture, reflections.uniforms.reflectionFrame.value)
  reflections.begin(1, eye)
  const p = new T.Vector3(-0.2, 0.7, 1.3)
  const projected = p
    .clone()
    .applyMatrix4(eye.matrixWorldInverse)
    .applyMatrix4(reflections.uniforms.reflectionClip.value)
  assert(projected.distanceTo(p.project(source)) < 1e-8)
  assert.equal(reflections.uniforms.reflectionPass.value, 1)
  reflections.end()
  assert.equal(reflections.uniforms.reflectionPass.value, 0)
})

test('the physical shader substitutes local radiance once, before the specular BRDF', () => {
  const shader = shadowFragment(T.ShaderLib.physical.fragmentShader)
  assert.equal(shader.match(/localSpecular=panelReflection/g)?.length, 1)
  assert(
    shader.indexOf('iblRadiance=mix(iblRadiance,localSpecular') <
      shader.indexOf('#include <lights_fragment_end>'),
  )
})
