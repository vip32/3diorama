import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { exhaust } from '../src/exhaust'
import { exposureSample, sampleCamera } from '../src/settle'
import { factory, type AircraftId } from '../src/settings'

test('a cropped aperture sample sees both J79 exhausts in the banked and diving airframe', () => {
  const bank = new T.Group(),
    root = new T.Group()
  bank.add(root)
  bank.rotation.set(0.54, 0, 0.23, 'ZXY')
  root.position.x = -8.72
  const camera = new T.PerspectiveCamera(42, 16 / 9, 0.04, 180)
  camera.position.set(1.7, 3.2, 20)
  camera.lookAt(6, 1, 0)
  camera.setViewOffset(1920, 1080, 83, -27, 1920, 1080)
  const { eye } = sampleCamera(camera, exposureSample(3, 32), 1920, 1080, 20, 52, 4, false)
  const wake = exhaust()
  wake.update(eye, { id: 'f4', root }, 1)
  const { wakeEye, wakeLens, wakeBounds, wakeRotation, wakeAngle } = wake.uniforms
  assert(wakeAngle.value > 0)
  const m = wakeLens.value,
    rect = wakeBounds.value
  for (const z of [-0.612, 0.612]) {
    for (const x of [0, 1.2, 4, 8.6]) {
      const local = new T.Vector3(13.815 + x, -0.213, z)
      const world = local.clone().applyMatrix4(root.matrixWorld)
      const point = world.clone().project(eye)
      const u = (point.x + 1) / 2,
        v = (point.y + 1) / 2
      assert(u >= rect.x && u <= rect.z && v >= rect.y && v <= rect.w)
      // Reconstruct the camera ray at this depth using only the uniforms
      // supplied to the shader. The projected plume must follow both axes.
      const depth = -world.applyMatrix4(eye.matrixWorldInverse).z
      const offset = new T.Vector3((point.x + m.z) / m.x, (point.y + m.w) / m.y, -1)
        .applyMatrix3(wakeRotation.value)
        .multiplyScalar(depth)
        .add(wakeEye.value)
      assert(offset.distanceTo(new T.Vector3(x, 0, z)) < 1e-10)
    }
  }
})

test('model switches reset nozzle spacing and widening, and piston streams stay short', () => {
  const camera = new T.PerspectiveCamera(65, 1, 0.04, 180)
  camera.position.set(9, 0, 20)
  camera.updateMatrixWorld()
  const root = new T.Group()
  const wake = exhaust()
  const { wakeAngle, wakeCone, wakeSplay } = wake.uniforms
  wake.update(camera, { id: 'mig21', root }, 1)
  const angle = wakeAngle.value
  assert(angle > 0)
  assert.equal(wakeCone.value.x, 0)
  assert(wakeCone.value.z > 6)
  wake.update(camera, { id: 'f5a', root }, 1)
  assert.equal(wakeCone.value.x, 0.308)
  assert.equal(wakeSplay.value, 0)
  assert.equal(wakeCone.value.z, 6)
  wake.update(camera, { id: 'f8e', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeSplay.value, 0)
  assert.equal(wakeCone.value.z, 8.2)
  wake.update(camera, { id: 'f105d', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeSplay.value, 0)
  assert.equal(wakeCone.value.z, 9.1)
  wake.update(camera, { id: 'uh1h', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeSplay.value, 0)
  assert.equal(wakeCone.value.z, 2.25)
  for (const id of Object.keys(factory) as AircraftId[]) {
    if (id === 'ah1g' || id === 'ch47a') {
      wake.update(camera, { id, root }, 1)
      assert.equal(wakeCone.value.x, id === 'ah1g' ? 0 : 1.345)
      assert.equal(wakeCone.value.z, id === 'ah1g' ? 2.1 : 2.4)
      assert.equal(wakeSplay.value, 0)
      continue
    }
    if (id === 'mig21' || id === 'f4' || id === 'f5a' || id === 'f8e' || id === 'f105d' || id === 'uh1h')
      continue
    wake.update(camera, { id, root }, 1)
    assert(wakeAngle.value > 0 && wakeAngle.value < angle * 0.5)
    assert(wakeCone.value.x > 0 && wakeCone.value.y > 0)
    assert(wakeCone.value.w > 0)
    if (id === 'p38') {
      // The turbo outlets are on the boom centrelines, 96 in to either side.
      assert(Math.abs(wakeCone.value.x - 2.4384) < 1e-10)
      assert.equal(wakeSplay.value, 0)
      assert.equal(wakeCone.value.z, 2.28)
      assert.equal(wake.uniforms.wakeEye.value.x, camera.position.x - 5.465)
      assert.equal(wake.uniforms.wakeEye.value.y, camera.position.y - 0.52)
      continue
    }
    assert(wakeCone.value.z > 0 && wakeCone.value.z < (id === 'a1h' ? 2.5 : 2))
    assert(wakeSplay.value > 0 && wakeSplay.value < wakeCone.value.w)
  }
  wake.update(camera, { id: 'mig21', root }, 2)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeAngle.value, 2 * angle)
  assert.equal(wakeSplay.value, 0)
  wake.update(camera, { id: 'mig21', root }, 0)
  assert.equal(wakeAngle.value, 0)
})

test('offscreen exhaust or a volume behind the eye disables the pass, an interior view keeps it', () => {
  const camera = new T.PerspectiveCamera(40, 1.6, 0.04, 180)
  const wake = exhaust()
  const root = new T.Group()
  const view = (x: number, z: number) => {
    camera.position.set(x, 0, z)
    camera.updateMatrixWorld()
    wake.update(camera, { id: 'mig21', root }, 1)
    return wake.uniforms.wakeAngle.value
  }
  assert.equal(view(-4, 6), 0)
  assert.equal(view(16, -8), 0)
  assert(view(16, 0) > 0)
  assert.deepEqual(wake.uniforms.wakeBounds.value.toArray(), [0, 0, 1, 1])
})
