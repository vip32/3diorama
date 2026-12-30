import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, Group, Matrix4, Mesh, Raycaster, Vector3, type Object3D } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bodyShell, foldHinges, intake, wingPanel } from '../src/phantom'
import { back, cockpitTub, crewStations, front, glazing, hoodSteps } from '../src/phantomDetails'
import { sparrowWells } from '../src/phantomWells'
import { paint, section } from '../src/geometry'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const metal = paint('#61686b')
const mat = paint('#6d745d')
const down = new Vector3(0, -1, 0)

function meshes(parent: Object3D) {
  const result: Mesh[] = []
  parent.traverse((part) => {
    if (part instanceof Mesh) result.push(part)
  })
  return result
}
function clearance(a: Object3D, b: Object3D) {
  const bounds = (mesh: Object3D) => new Box3().setFromObject(mesh, true)
  const hardware = meshes(a).map((mesh) => {
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    geometry.boundsTree = new MeshBVH(geometry)
    return { geometry, box: bounds(mesh) }
  })
  const total = bounds(a)
  let min = Infinity
  for (const other of meshes(b)) {
    const vicinity = bounds(other).expandByScalar(0.055)
    if (!vicinity.intersectsBox(total)) continue
    const bvh = new MeshBVH(other.geometry.clone().applyMatrix4(other.matrixWorld))
    for (const { box, geometry } of hardware) {
      if (!box.intersectsBox(vicinity)) continue
      const hit = bvh.closestPointToGeometry(geometry, new Matrix4())
      if (hit) min = Math.min(min, hit.distance)
    }
  }
  return min
}

test('all ten Phantom folding hinges enter the wing near both ends of each barrel', () => {
  for (const s of [-1, 1]) {
    const root = new Group()
    const wing = new Mesh(wingPanel(4.205, 5.855, 32, s, 1), mat)
    root.add(wing)
    foldHinges(root, s, metal)
    root.updateMatrixWorld(true)
    const hinges = meshes(root).filter((m) => m.name === 'Wing fold knuckle')
    const leaves = meshes(root).filter((m) => m.name === 'Hinge leaf')
    assert.equal(hinges.length, 5)
    assert.equal(leaves.length, 10)
    for (const hinge of hinges)
      for (const end of [-1, 1]) {
        const ray = new Raycaster(new Vector3(hinge.position.x + end * 0.065, 0, s * 4.208), down)
        const hits = ray.intersectObject(hinge)
        const skin = ray.intersectObject(wing)[0]
        const leaf = ray.intersectObjects(leaves)[0]
        assert.equal(hits.length, 2)
        assert(hits[0].distance < leaf.distance && leaf.distance < skin.distance)
        assert(hits[1].distance > skin.distance)
      }
  }
})

test('the open Phantom cockpits meet the rails continuously and the dividing post ties into the arch', () => {
  const root = new Group()
  const tub = new Group()
  for (const s of [-1, 1]) bodyShell(root, s, mat, metal)
  cockpitTub(tub, mat, metal)
  root.add(tub)
  root.updateMatrixWorld(true)
  const rails = meshes(tub).filter((c) => c.name === 'Sill return')
  assert.equal(rails.length, 2)
  for (const rail of rails) {
    const edge = rail.geometry.getAttribute('position')
    const shell = meshes(root).find(
      (m) =>
        m.name === 'Fuselage' &&
        Math.abs(m.geometry.getAttribute('position').getX(0) - front) < 1e-5 &&
        m.geometry.getAttribute('position').getZ(0) === edge.getZ(0),
    )!
    const surface = shell.geometry.getAttribute('position')
    assert(Math.abs(surface.getX(surface.count - 1) - back) < 1e-5)
    for (let i = 0; i <= hoodSteps; i++) {
      const point = new Vector3().fromBufferAttribute(edge, (i * edge.count) / (hoodSteps + 1))
      const outside = new Vector3().fromBufferAttribute(surface, (i * surface.count) / (hoodSteps + 1))
      assert(point.distanceTo(outside) < 1e-6)
      const [, low, width] = section(glazing, point.x)
      assert(Math.abs(low - point.y - 0.025) < 1e-5 && Math.abs(Math.abs(point.z) - width - 0.049) < 1e-5)
    }
  }
  for (const x of [3.8, 5.283]) {
    const floor = new Raycaster(new Vector3(x, 1.3, 0.043), down).intersectObject(root)[0]
    assert.equal(floor.object.name, 'Stepped cockpit floor')
  }
  const divider = root.getObjectByName('Centre canopy post')!
  for (const name of ['Arch tie', 'Cockpit dividing web'])
    assert(clearance(divider, root.getObjectByName(name)!) < 0.001)
})

test('rear flight stick clears the rear instrument panel and the seated observer', () => {
  const root = new Group()
  crewStations(root)
  root.updateMatrixWorld(true)
  const stick = root.getObjectByName('Rear flight control stick')!
  const bounds = new Box3().setFromObject(stick, true)
  assert(bounds.min.y < 0.203 && bounds.max.y > 0.71)
  assert(Math.abs(bounds.getCenter(new Vector3()).z) < 1e-6)
  for (const name of ['Rear instrument panel', 'Backseater']) {
    const distance = clearance(stick, root.getObjectByName(name)!)
    assert(distance > 0.002 && distance < 0.055, name + ' ' + distance)
  }
})

test('four empty Phantom stations open through the underside and carry inset launcher covers', () => {
  for (const s of [-1, 1]) {
    const root = new Group()
    bodyShell(root, s, mat, metal)
    intake(root, s, mat)
    root.add(new Mesh(wingPanel(1.01, 4.204, 48, s, -1), mat))
    sparrowWells(root, s, mat)
    root.updateMatrixWorld(true)
    for (const [x, z, r, cover] of [
      [4.1, 0.449, 0.103, 0],
      [4.76, 0.475, 0.108, 1],
      [6.12, 0.527, 0.108, 0],
      [9.58, 1.077, 0.102, 0],
      [10.23, 1.084, 0.106, 1],
      [11.77, 1.101, 0.104, 0],
    ]) {
      const look = (dz: number) =>
        new Raycaster(new Vector3(x, -1, (z + dz) * s), new Vector3(0, 1, 0)).intersectObject(root)[0]
      const channel = look(0)
      assert.equal(channel.object.name, cover ? 'Launcher cover' : 'Sparrow recess')
      for (const d of [-1, 1]) {
        const lip = look((r + 0.006) * d)
        assert.equal(lip.object.name, 'Sparrow well lip')
        assert(channel.point.y - lip.point.y > 0.07)
      }
    }
  }
})
