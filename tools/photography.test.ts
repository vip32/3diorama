import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { paneBounds } from '../src/photography'
import { lens } from '../src/lens'
import { films, filmStyles } from '../src/film'
import { exposureSample } from '../src/settle'
import { factory } from '../src/settings'
import { parsePreset, preset, validateProject } from '../src/dev/presets'

test('canopy crop encloses the projected panes under bank, pan and off-centre photo framing', () => {
  const camera = new T.PerspectiveCamera(42, 1, 0.04, 180)
  const w = 1377,
    h = 819
  camera.setViewOffset(w, h, 133, 25, w, h)
  camera.position.set(1, 0.3, 9)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const hood = new T.Mesh(new T.BoxGeometry(3.2, 0.82, 1))
  hood.rotation.set(0.7, 0.32, -0.23)
  hood.position.set(0.4, 0.2, 0)
  hood.updateMatrixWorld()
  const { x, y, z: width, w: height } = paneBounds(hood, camera, w, h)
  assert(x > 0 && y > 0 && x + width < w && y + height < h)
  const positions = hood.geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(positions, i).applyMatrix4(hood.matrixWorld).project(camera)
    const u = ((p.x + 1) * w) / 2,
      v = ((p.y + 1) * h) / 2
    assert(u >= x && u < x + width && v >= y && v < y + height)
  }
})

test('canopy cropping handles an interior camera, partial coverage and offscreen views', () => {
  const camera = new T.PerspectiveCamera(60, 1, 0.04, 180)
  const hood = new T.Mesh(new T.BoxGeometry(2, 1, 1))
  const crop = (x: number, z: number) => {
    hood.position.set(x, 0, z)
    hood.updateMatrixWorld()
    return paneBounds(hood, camera, 600, 600)
  }
  assert.deepEqual(crop(0, 0).toArray(), [0, 0, 600, 600])
  const edge = crop(2, -4)
  assert(edge.x > 0 && edge.x + edge.z === 600)
  assert.equal(crop(6, -4).z, 0)
  assert.equal(crop(-6, -4).z, 0)
})

test('contact shading can be disabled or tuned independently of the baked occlusion in presets and locks', () => {
  const saved = preset('f4', { ...factory.f4, ambientOcclusion: 0.6 })
  const { contactShading, ...old } = saved.settings
  assert.equal(contactShading, 1)
  assert.deepEqual(parsePreset({ ...saved, settings: old }), saved)
  assert.deepEqual(validateProject({ f4: old }), { f4: saved.settings })
  for (const amount of [0, 0.37, 2]) {
    const settings = { ...old, contactShading: amount }
    assert.deepEqual(parsePreset({ ...saved, settings }).settings, settings)
    assert.deepEqual(validateProject({ f4: settings }), { f4: settings })
  }
  for (const amount of [-1, 0.015, 2.1, NaN, null]) {
    const settings = { ...old, contactShading: amount }
    assert.throws(() => parsePreset({ ...saved, settings }))
    assert.throws(() => validateProject({ f4: settings }))
  }
})

test('the lens reuses a settled exposure and its effects until scene or projection changes', (t) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: false }), configurable: true })
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'matchMedia', prior)
    else Reflect.deleteProperty(globalThis, 'matchMedia')
  })
  const camera = new T.PerspectiveCamera()
  const scene = new T.Scene()
  const hood = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      uniforms: {
        behind: { value: null },
        transmitted: { value: null },
        separate: { value: false },
        offset: { value: new T.Vector2() },
      },
    }),
  )
  hood.position.z = -4
  hood.updateMatrixWorld()
  scene.add(hood)
  const draws: string[] = []
  let destination: T.WebGLRenderTarget | null = null
  const exposures: [boolean, number][] = []
  let print: [number, boolean, number] | undefined
  const renderer = {
    autoClear: true,
    extensions: { has: () => true },
    getDrawingBufferSize: (v: T.Vector2) => v.set(811, 503),
    setRenderTarget: (target: T.WebGLRenderTarget | null) => (destination = target),
    getClearAlpha: () => 1,
    setClearAlpha: () => {},
    render: (obj: T.Object3D) => {
      if (!destination && obj instanceof T.Scene && obj !== scene) {
        const { stock, monochrome, archiveCondition } = (
          obj.children[0] as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
        ).material.uniforms
        print = [stock.value, monochrome.value, archiveCondition.value]
      }
      if (destination?.width === 811 && obj instanceof T.Scene && obj !== scene) {
        const shader = (obj.children[0] as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>).material
        exposures.push([renderer.autoClear, shader.uniforms.weight.value])
      }
      if (obj === scene) draws.push(hood.visible ? 'preview' : 'opaque')
      else if (obj === hood) draws.push('glass')
      else draws.push(destination ? destination.width + 'x' + destination.height : 'print')
    },
  } as unknown as T.WebGLRenderer
  const develop = lens(renderer, false)
  const state = { ...factory.f4, contactShading: 0, bloom: 0 }
  const draw = (drag = false, mask = false) => {
    develop(scene, camera, hood, state, 5, drag, false, 'lighting', mask)
    assert.equal(destination, null)
    assert(hood.visible)
    assert.equal(hood.material.uniforms.behind.value, null)
    return draws.splice(0)
  }
  assert.deepEqual(draw(), ['opaque', 'glass', 'print'])
  state.contactShading = 1
  assert.deepEqual(draw(), ['406x252', 'print'])
  state.bloom = 1
  assert.deepEqual(draw(), ['203x126', 'print'])
  Object.assign(state, { contactShading: 0.72, bloom: 0.57, aperture: 4, film: 'mono' })
  assert.deepEqual(draw(), ['print'])
  for (const film of filmStyles) {
    state.film = film
    for (const age of [1, 0.33, 0]) {
      state.archiveCondition = age
      assert.deepEqual(draw(), ['print'])
      assert.deepEqual(print, [filmStyles.indexOf(film), films[film].mono, age])
    }
  }
  assert.deepEqual(draw(true), ['preview', 'print'])
  const settled = ['opaque', 'glass', '406x252', '203x126', 'print']
  assert.deepEqual(draw(), settled)
  camera.setViewOffset(811, 503, 15, 0, 811, 503)
  assert.deepEqual(draw(), settled)
  assert.deepEqual(draw(false, true), ['opaque', '406x252', 'print'])
  assert.deepEqual(draw(), settled)

  // A new sample zero clears stale radiance after an interrupted exposure.
  const expose = (index: number) => {
    develop(scene, camera, hood, state, 5, false, true, 'lighting', false, {
      ...exposureSample(index, 4),
      residual: 0.5,
    })
    assert.equal(renderer.autoClear, true)
    assert.equal(destination, null)
    return draws.splice(0)
  }
  const sample = ['opaque', 'glass', '811x503', '811x503']
  const presented = [...sample, '203x126', 'print']
  assert.deepEqual(expose(0), sample)
  assert.deepEqual(expose(1), presented)
  assert.deepEqual(expose(0), sample)
  assert.deepEqual(expose(1), presented)
  assert.deepEqual(expose(2), sample)
  assert.deepEqual(expose(3), presented)
  assert.deepEqual(exposures, [
    [true, 1],
    [false, 0.5],
    [true, 1],
    [false, 0.5],
    [false, 1 / 3],
    [false, 0.25],
  ])
  assert.deepEqual(draw(), settled)
})
