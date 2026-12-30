import assert from 'node:assert/strict'
import * as T from 'three'
import { exhaust } from '../src/exhaust'
import { pistonEngine, setPistonPower, type pistonProfiles } from '../src/pistonPower'
import { models } from '../src/models'

// Exercise each real installation at the catalogue view while the geometry
// tests have it in memory. Avoid repainting the entire fleet for a lens test.
export function checkPiston(root: T.Group, id: keyof typeof pistonProfiles, count: number) {
  const model = models.find((m) => m.id === id)!
  const bank = new T.Group()
  const previous = pistonEngine(root)?.power ?? 'cruise'
  bank.add(root)
  bank.rotation.set(0.41, 0, -0.14, 'ZXY')
  const camera = new T.PerspectiveCamera(23, 1.6, 0.04, 180)
  const [bearing, elevation] = model.views.exhaust
  const target = root.localToWorld(new T.Vector3(...model.exhaustTarget!))
  camera.position
    .setFromSphericalCoords(3, Math.PI / 2 - elevation, bearing)
    .applyQuaternion(bank.quaternion)
    .add(target)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const wake = exhaust()
  for (const power of ['cruise', 'climb', 'full'] as const) {
    setPistonPower(root, power)
    const engine = pistonEngine(root)!
    assert.equal(engine.ports.length, count)
    assert.equal(engine.power, power)
    wake.update(camera, { id, root }, 1)
    const { portCount, portBounds, portMouth, wakeAngle, pistonGas } = wake.uniforms
    assert(portCount.value > 0)
    assert(wakeAngle.value > 0 && wakeAngle.value < 0.00145)
    assert(pistonGas.value.x > 0 && pistonGas.value.x < (id === 'a1h' || id === 'p38' ? 2.5 : 2))
    let visible = 0
    for (const { centre, direction, radius, aspect, hub } of engine.ports) {
      assert(radius > 0 && radius < 0.2 && Math.abs(direction.length() - 1) < 1e-8)
      if (id === 'p38') {
        assert(Math.abs(Math.abs(centre.z) - 2.4384) < 0.02)
        assert(direction.y > 0.9)
      }
      const screen = root.localToWorld(centre.clone()).project(camera)
      if (Math.max(Math.abs(screen.x), Math.abs(screen.y), Math.abs(screen.z)) > 1) continue
      const n = portMouth.value.findIndex(
        (p) => Math.hypot(p.x - centre.x, p.y - centre.y, p.z - centre.z) < 1e-8,
      )
      assert(n >= 0 && n < portCount.value)
      assert.equal(portMouth.value[n].w, radius)
      assert.equal(wake.uniforms.portSection.value[n].x, Math.sqrt(aspect))
      assert.equal(wake.uniforms.portSection.value[n].y, hub)
      const box = portBounds.value[n]
      assert((screen.x + 1) / 2 >= box.x && (screen.x + 1) / 2 <= box.z)
      assert((screen.y + 1) / 2 >= box.y && (screen.y + 1) / 2 <= box.w)
      visible++
    }
    assert(visible >= (id === 'p38' ? 2 : id === 'hurricane' ? 3 : 4))
  }
  setPistonPower(root, previous)
  bank.remove(root)
  root.updateMatrixWorld(true)
}
