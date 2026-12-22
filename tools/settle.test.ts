import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { exposureSample, sampleCamera, sampleSun, sunCone } from '../src/settle'
import { shadowResponse } from '../src/shadows'
import { factory } from '../src/settings'

test('pupil, sun, pixel and shutter samples are repeatable and centred for every completed pair', () => {
  for (let index = 0; index < 128; index += 2) {
    const a = exposureSample(index, 128),
      b = exposureSample(index + 1, 128)
    assert.deepEqual(a, exposureSample(index, 128))
    assert(a.sun.length() <= 1 && a.aperture.length() <= 1)
    assert(a.cloud >= 0 && a.cloud < 1 && a.cloud !== b.cloud)
    assert.equal(a.shutter + b.shutter, 0)
    assert.equal(a.plate.dot(a.aperture), 0)
    assert.equal(a.plate.lengthSq(), a.aperture.lengthSq())
    for (const key of ['aperture', 'plate', 'sun', 'pixel'] as const) {
      assert.equal(a[key].clone().add(b[key]).length(), 0)
    }
  }
})

test('aperture jitter preserves the focus plane including a shifted portrait crop and rolled camera', () => {
  const width = 861,
    height = 1061
  const camera = new T.PerspectiveCamera(42, 1, 0.05, 160)
  camera.setViewOffset(width, height, 113, 41, width, height)
  camera.position.set(1, -2, 4)
  camera.lookAt(0, 0, 0)
  camera.rotateZ(0.23)
  camera.updateMatrixWorld()
  const matrix = camera.matrixWorld.clone(),
    projection = camera.projectionMatrix.clone()
  for (const focus of [0.44, 2, 18]) {
    const point = camera.localToWorld(new T.Vector3(0.08, -0.05, -focus))
    const projected = point.clone().project(camera)
    for (let i = 0; i < 32; i++) {
      const sample = exposureSample(i, 32)
      const { eye } = sampleCamera(camera, sample, width, height, focus, 85, 1.8, false)
      const moved = point.clone().project(eye).sub(projected)
      assert(Math.abs((moved.x * width) / 2 - sample.pixel.x) < 1e-8)
      assert(Math.abs((moved.y * height) / 2 - sample.pixel.y) < 1e-8)
      assert(eye.position.distanceTo(camera.position) > 0)
      const { eye: pinhole } = sampleCamera(camera, sample, width, height, focus, 85, Infinity, false)
      assert.deepEqual(pinhole.position, camera.position)
    }
  }
  assert.deepEqual(matrix, camera.matrixWorld)
  assert.deepEqual(projection, camera.projectionMatrix)
})

test('ending a 4K exposure early preserves the paired pupil and residual blur', () => {
  const camera = new T.PerspectiveCamera(26, 16 / 9, 0.04, 100)
  const early = exposureSample(5, 48, true)
  assert(early.last && !exposureSample(5, 48).last && exposureSample(47, 48).last)
  const sample = (s: typeof early) => sampleCamera(camera, s, 3840, 2160, 0.5, 85, 1.4, false)
  const a = sample(exposureSample(4, 48))
  const b = sample(early)
  assert.equal(a.residual, b.residual)
  assert.equal(a.eye.position.clone().add(b.eye.position).lengthSq(), 0)
})

test('the solar cone is resolution-independent and broadens for diffuse weather', () => {
  const state = { ...factory.spitfire, weather: 0 }
  const angle = (s: typeof state, size: number) => {
    const { radius } = shadowResponse(s, size, 4096)
    return sunCone(radius, size)
  }
  assert.equal(angle(state, 1024), angle(state, 4096))
  assert.equal(angle({ ...state, softness: 0 }, 1024), T.MathUtils.degToRad(0.27))
  assert(angle({ ...state, weather: 3 }, 1024) > angle(state, 1024))
})

test('close shadow maps concentrate on visible receivers and restore the preview state', () => {
  const sun = new T.DirectionalLight()
  sun.position.set(8, 12, 10)
  const center = sun.position.clone()
  const shadow = sun.shadow
  const map = shadow.camera
  const original = map.projectionMatrix.clone()
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 80)
  camera.position.z = 2
  camera.updateMatrixWorld()
  const points = Array.from(
    { length: 32 },
    (_, i) => new T.Vector3(0.27 * Math.cos(i), 0.27 * Math.sin(i), 0),
  )
  points.push(new T.Vector3(4, 4, 0))
  for (let i = 0; i < 8; i++) {
    const restore = sampleSun(sun, exposureSample(i, 8), camera, points, new T.Quaternion())
    assert(map.right - map.left < 2)
    assert(center.angleTo(sun.position) > 0)
    for (const point of points.slice(0, -1)) {
      const p = point.clone().project(map)
      assert(Math.abs(p.x) < 1 && Math.abs(p.y) < 1)
    }
    restore()
    assert.deepEqual(sun.position, center)
    assert.deepEqual(map.projectionMatrix, original)
  }
})
