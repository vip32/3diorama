import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { exhaust } from '../src/exhaust'
import { exposureSample, sampleCamera } from '../src/settle'
import { pistonPort, setPistonPower } from '../src/pistonPower'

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

test('model switches reset jet and helicopter nozzle spacing and widening', () => {
  const camera = new T.PerspectiveCamera(65, 1, 0.04, 180)
  camera.position.set(9, 0, 20)
  camera.updateMatrixWorld()
  const root = new T.Group()
  const wake = exhaust()
  const { wakeAngle, wakeCone } = wake.uniforms
  wake.update(camera, { id: 'mig21', root }, 1)
  const angle = wakeAngle.value
  assert(angle > 0)
  assert.equal(wakeCone.value.x, 0)
  assert(wakeCone.value.z > 6)
  wake.update(camera, { id: 'f5a', root }, 1)
  assert.equal(wakeCone.value.x, 0.308)
  assert.equal(wakeCone.value.z, 6)
  wake.update(camera, { id: 'f8e', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeCone.value.z, 8.2)
  wake.update(camera, { id: 'f105d', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeCone.value.z, 9.1)
  wake.update(camera, { id: 'uh1h', root }, 1)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeCone.value.z, 2.25)
  for (const id of ['ah1g', 'ch47a'] as const) {
    wake.update(camera, { id, root }, 1)
    assert.equal(wakeCone.value.x, id === 'ah1g' ? 0 : 1.345)
    assert.equal(wakeCone.value.z, id === 'ah1g' ? 2.1 : 2.4)
    assert.equal(wake.uniforms.portCount.value, 0)
  }
  wake.update(camera, { id: 'mig21', root }, 2)
  assert.equal(wakeCone.value.x, 0)
  assert.equal(wakeAngle.value, 2 * angle)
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

test('cropping out a stack bank preserves the pulse at the remaining outlets', () => {
  const root = new T.Group()
  for (const x of [-4, 4]) pistonPort(root, [x, 0, 0], 0.035, [1, 0, 0.2])
  setPistonPower(root, 'full')
  const camera = new T.PerspectiveCamera(45, 1.5, 0.04, 180)
  const wake = exhaust()
  const { portCount, portAxis, portMouth } = wake.uniforms
  function crop(x: number, z: number) {
    camera.position.set(x, 0, z)
    camera.updateMatrixWorld()
    wake.update(camera, { id: 'bf110', root }, 1)
    return portCount.value
  }
  assert.equal(crop(0, 12), 2)
  const pulse = portAxis.value[1].w
  assert.equal(crop(4, 3), 1)
  assert.equal(portMouth.value[0].x, 4)
  assert.equal(portAxis.value[0].w, pulse)
  assert.equal(crop(0, 2), 0)
  assert.equal(crop(-4, 3), 1)
  assert.notEqual(portAxis.value[0].w, pulse)
})

test('piston power changes heat, smoke and light independently of camera, shimmer and assembly pose', () => {
  const root = new T.Group(),
    bank = new T.Group(),
    pod = new T.Group()
  bank.add(root)
  bank.rotation.set(0.42, 0, -0.17, 'ZXY')
  root.position.x = -4
  pod.position.set(1, 0.2, 2.3)
  pod.rotation.z = 0.3
  root.add(pod)
  pistonPort(pod, [1, 0, 0.4], 0.03, [1, 0, 0.31])
  const wake = exhaust()
  const { portCount, portMouth, portAxis, portBounds, wakeAngle, wakeEye, wakeBounds, pistonGas, jetGas } =
    wake.uniforms
  const camera = new T.PerspectiveCamera(36, 1.5, 0.04, 180)
  camera.position.set(0, 1, 6)
  const target = pod.localToWorld(new T.Vector3(1, 0, 0.4))
  camera.lookAt(target)
  camera.setViewOffset(1200, 800, 193, 35, 1200, 800)
  camera.updateMatrixWorld()
  const p = target.clone().project(camera)
  const states: number[][] = []
  for (const power of ['cruise', 'climb', 'full', 'cruise'] as const) {
    setPistonPower(root, power)
    wake.update(camera, { id: 'bf110', root }, 1)
    assert.equal(portCount.value, 1)
    assert.equal(jetGas.value.lengthSq(), 0)
    const mouth = portMouth.value[0]
    assert(Math.abs(mouth.z - 2.7) < 1e-10)
    assert(Math.abs(mouth.x - 1 - Math.cos(0.3)) < 1e-10)
    assert(portAxis.value[0].y > 0 && portAxis.value[0].z > 0)
    for (const bounds of [portBounds.value[0], wakeBounds.value]) {
      assert(bounds.x <= (p.x + 1) / 2 && bounds.z >= (p.x + 1) / 2)
      assert(bounds.y <= (p.y + 1) / 2 && bounds.w >= (p.y + 1) / 2)
    }
    const localEye = root.worldToLocal(camera.position.clone())
    assert(localEye.distanceTo(wakeEye.value) < 1e-9)
    states.push([wakeAngle.value, ...pistonGas.value.toArray()])
  }
  assert.deepEqual(states[0], states[3])
  for (const [i, n] of states[0].entries()) assert(n > 0 && n < states[1][i] && states[1][i] < states[2][i])
  wake.update(camera, { id: 'bf110', root }, 0, 20.95)
  assert.equal(wakeAngle.value, 0)
  assert(pistonGas.value.z > states[0][3])
  assert.equal(pistonGas.value.y, states[0][2])
  assert.equal(portCount.value, 1)
  camera.lookAt(50, 1, 6)
  camera.updateMatrixWorld()
  wake.update(camera, { id: 'bf110', root }, 1)
  assert.equal(portCount.value, 0)
  assert.equal(wakeAngle.value, 0)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  wake.update(camera, { id: 'bf110', root }, 1)
  wake.update(camera, { id: 'uh1h', root: new T.Group() }, 1)
  assert.equal(portCount.value, 0)
})
