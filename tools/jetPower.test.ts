import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { jetPipe, petals } from '../src/f105dEngine'
import { setJetPower, variableNozzle, isJet, jetOutlet } from '../src/jetPower'
import { exhaust } from '../src/exhaust'
import { isPiston } from '../src/pistonPower'
import { models } from '../src/models'

test('exhaust portraits cover all five reheated jets and fixed-wing propeller aircraft', () => {
  const jets = models.filter((m) => isJet(m.id))
  assert.deepEqual(jets.map((m) => m.id).sort(), ['f105d', 'f4', 'f5a', 'f8e', 'mig21'])
  for (const model of models) {
    assert.equal(Boolean(model.views.exhaust), isJet(model.id) || !!model.prop)
    assert.equal(Boolean(model.exhaustTarget), !!model.prop)
    assert.equal(isPiston(model.id), !!model.prop)
  }
})

test('J75 doors pivot nine degrees for reheat, clear the moving iris and close together', () => {
  const root = new T.Group()
  root.position.x = -9.817
  for (const s of [-1, 1]) petals(root, s, new T.MeshStandardMaterial())
  jetPipe(root)
  const doors = root.children.filter((c) => c.name.startsWith('J75 speed brake'))
  assert.equal(doors.length, 4)
  const part = root.getObjectByName('J75 variable nozzle')!
  const bvh = (m: T.Mesh) => new MeshBVH(m.geometry, { indirect: true })
  const panels = doors.flatMap((d) => d.children as T.Mesh[]).map((m) => ({ m, tree: bvh(m) }))
  for (const power of ['cruise', 'afterburner', 'military', 'afterburner', 'cruise'] as const) {
    setJetPower(root, power)
    root.updateMatrixWorld(true)
    const lit = power === 'afterburner'
    const { outlet } = jetOutlet(root)!
    assert.equal(outlet[power], lit ? 0.49 : 0.429)
    for (const d of doors) {
      const centre = d.pivot!.clone()
      const delta = centre.clone().applyMatrix4(d.matrix).distanceTo(centre)
      assert(delta < 1e-8)
      const normal = new T.Vector3(0, centre.y, centre.z).normalize()
      const dx = new T.Vector3(1, 0, 0).applyQuaternion(d.quaternion)
      assert(Math.abs(normal.dot(dx) - (lit ? Math.sin(Math.PI / 20) : 0)) < 1e-8)
    }
    for (const leaf of part.children as T.Mesh[]) {
      const tree = bvh(leaf)
      for (const panel of panels) {
        const transform = leaf.matrixWorld.clone().invert().multiply(panel.m.matrixWorld)
        assert(
          !tree.bvhcast(panel.tree, transform, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) }),
          panel.m.name + ' interferes with ' + leaf.name + ' at ' + power,
        )
      }
    }
  }
})

test('nozzle motion respects local transforms and restores both normals and positions exactly', () => {
  const root = new T.Group(),
    group = new T.Group()
  root.rotation.set(0.38, 0.17, -0.23)
  root.position.x = -8
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(13.5, 0.5, 0.6)
  root.add(group)
  group.add(mesh)
  variableNozzle(group, { start: 13, end: 14, y: 0, z: 0.6, cruise: 0.5, military: 0.4, afterburner: 0.6 })
  const { position, normal } = mesh.geometry.attributes
  const p = position.array.slice(),
    n = normal.array.slice()
  for (const power of ['afterburner', 'military', 'cruise'] as const) {
    setJetPower(root, power)
    mesh.updateMatrix()
    const pos = (i: number) => new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrix)
    const a = pos(0),
      b = pos(1)
    assert(Math.abs(a.y - 0.5) < 1e-6)
    assert(Math.abs(b.y - jetOutlet(root)!.outlet[power]) < 1e-6)
    const face = new T.Vector3().fromBufferAttribute(normal, 0).applyQuaternion(mesh.quaternion)
    assert(Math.abs(face.dot(b.sub(a))) < 1e-6)
  }
  assert.deepEqual(position.array, p)
  assert.deepEqual(normal.array, n)
})

test('gas follows the actual iris and survives zero shimmer, switching away clears it', () => {
  const camera = new T.PerspectiveCamera(42, 1.6, 0.03, 160)
  camera.position.set(22, 0, 5)
  camera.lookAt(19, 0, 0)
  camera.updateMatrixWorld()
  const root = new T.Group()
  jetPipe(root)
  const wake = exhaust()
  const { jetGas, wakeAngle, wakeEye, wakeCone } = wake.uniforms
  const angles: number[] = [],
    soot: number[] = []
  for (const power of ['cruise', 'military', 'afterburner'] as const) {
    setJetPower(root, power)
    wake.update(camera, { id: 'f105d', root }, 1)
    angles.push(wakeAngle.value)
    soot.push(jetGas.value.x)
    assert(Math.abs(wakeEye.value.x - (22 - 19.618)) < 1e-7)
    assert.equal(wakeCone.value.y, power === 'afterburner' ? 0.49 : 0.429)
    assert.equal(jetGas.value.z > 0, power === 'afterburner')
  }
  assert(angles[2] > angles[1] && angles[1] > angles[0])
  assert(soot[1] > soot[0] && soot[1] > soot[2])
  wake.update(camera, { id: 'f105d', root }, 0)
  assert.equal(wakeAngle.value, 0)
  assert(jetGas.value.z > 0)
  wake.update(camera, { id: 'p38', root: new T.Group() }, 1)
  assert.equal(jetGas.value.lengthSq(), 0)
})
