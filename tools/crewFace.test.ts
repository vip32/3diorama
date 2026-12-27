import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import {
  BufferAttribute,
  CanvasTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  ShaderLib,
  Vector3,
} from 'three'
import { defaultAppearance } from '../src/crew'
import { pathLight } from '../src/pathLight'
import { shadowFragment, skinScatter } from '../src/shadows'
import { createCrewFace } from '../src/crewFace'
import { flightKit } from '../src/flightKit'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function checkNormals(part: Mesh) {
  const n = part.geometry.attributes.normal
  const v = new Vector3()
  for (let i = 0; i < n.count; i++) assert(Math.abs(v.fromBufferAttribute(n, i).lengthSq() - 1) < 0.001)
}

test('Crew lids frame both pupils, track gaze, narrow on squint and reset without drift', () => {
  const kit = flightKit('usaf')
  const heads = Array.from({ length: 4 }, (_, i) => {
    const head = new Group()
    const pose = createCrewFace(head, kit, i)
    return { head, pose }
  })
  const noses = new Set<number>()
  for (const { head, pose } of heads) {
    const face = head.getObjectByName('Face')
    assert(face instanceof Mesh)
    const rest = face.geometry.attributes.position.array.slice()
    face.geometry.computeBoundingBox()
    noses.add(face.geometry.boundingBox.min.x)
    const eye = head.getObjectByName('Left eye')!
    const lashes = head.getObjectByName('Eyelashes')
    const tear = head.getObjectByName('Tear line')
    assert(lashes instanceof Mesh && tear instanceof Mesh)
    const lashRest = lashes.geometry.attributes.position.array.slice()
    const tearRest = tear.geometry.attributes.position.array.slice()
    const centreHit = (eye: string) => {
      head.updateMatrixWorld()
      const origin = head.getObjectByName(eye)!.position.clone()
      origin.x = -0.25
      const ray = new Raycaster(origin, new Vector3(1, 0, 0))
      return ray.intersectObjects(head.children)[0].object.name
    }
    for (const side of ['Left eye', 'Right eye']) {
      assert.equal(centreHit(side), side)
      pose(0, 0, 'focused', 1)
      assert.equal(centreHit(side), side)
      pose(0, 0, 'squint', 1)
      assert.equal(centreHit(side), 'Face')
      pose(0, 0, 'neutral', 0)
    }
    pose(0.2, 0.15, 'neutral', 0)
    const direction = new Vector3(-1, 0, 0).applyQuaternion(eye.quaternion)
    assert(direction.y > 0 && direction.z > 0)
    assert.notDeepEqual(lashes.geometry.attributes.position.array, lashRest)
    assert.notDeepEqual(tear.geometry.attributes.position.array, tearRest)
    for (const pitch of [-0.245, 0.245]) {
      pose(-0.38, pitch, 'squint', 1)
      for (const part of [lashes, tear, face]) checkNormals(part)
    }
    pose(0, 0, 'neutral', 0)
    assert.deepEqual(face.geometry.attributes.position.array, rest)
    assert.deepEqual(lashes.geometry.attributes.position.array, lashRest)
    assert.deepEqual(tear.geometry.attributes.position.array, tearRest)
  }
  assert.equal(noses.size, 4)
})

function pixels(texture: CanvasTexture) {
  const canvas = texture.image as HTMLCanvasElement
  return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
}

test('Skin edits stay independent, reuse maps, and reset exactly on an unchanged pose', () => {
  const kit = flightKit('usaf')
  const head = new Group()
  const apply = createCrewFace(head, kit, 0)
  const face = head.getObjectByName('Face') as Mesh
  const eye = head.getObjectByName('Left eye') as Mesh
  assert(eye.material instanceof MeshStandardMaterial)
  const iris = eye.material.map
  const skin = face.material
  assert(skin instanceof MeshStandardMaterial)
  const pigment = skin.map,
    relief = skin.roughnessMap
  assert(iris instanceof CanvasTexture && pigment instanceof CanvasTexture && relief instanceof CanvasTexture)
  assert.equal(skin.defines?.CREW_SKIN, 1)
  assert.equal(kit.skin.defines?.CREW_SKIN, undefined)
  assert.notEqual(relief, kit.skin.roughnessMap)
  assert.equal(skin.bumpMap, relief)
  const shape = face.geometry.attributes.position
  assert(shape instanceof BufferAttribute)
  const original = [pigment, relief, iris].map(pixels)
  const versions = [pigment, relief, iris].map((t) => t.version)
  const defaults = defaultAppearance(0)
  apply(0, 0, 'neutral', 0, defaults)
  assert.deepEqual(
    [pigment, relief, iris].map((t) => t.version),
    versions,
  )
  apply(0, 0, 'neutral', 0, { ...defaults, perspiration: 1 })
  assert.deepEqual(pixels(pigment), original[0])
  const nose = (334 * pigment.image.width + 263) * 4
  const moist = pixels(relief)
  assert(moist[nose + 1] < original[1][nose + 1] - 25)
  assert.equal(moist[nose], original[1][nose])
  apply(0, 0, 'neutral', 0, { ...defaults, fatigue: 1 })
  const hollow = (404 * pigment.image.width + 235) * 4
  assert(pixels(pigment)[hollow + 1] < original[0][hollow + 1] - 12)
  assert.notDeepEqual(pixels(iris), original[2])
  apply(0, 0, 'neutral', 0, { ...defaults, grime: 1 })
  assert.notDeepEqual(pixels(pigment), original[0])
  assert.deepEqual(pixels(iris), original[2])
  apply(0, 0, 'neutral', 0, { ...defaults, age: 55 })
  assert.notDeepEqual(pixels(pigment), original[0])
  assert.notDeepEqual(pixels(relief), original[1])
  assert.equal(shape.version, 0)
  apply(0, 0, 'neutral', 0)
  assert.deepEqual([pigment, relief, iris].map(pixels), original)
  const revision = pigment.version
  apply(0.18, -0.12, 'neutral', 0)
  assert.equal(pigment.version, revision)
  apply(0.18, -0.12, 'squint', 1)
  assert.notDeepEqual(pixels(relief), original[1])
  apply(0, 0, 'neutral', 0)
  assert.equal(skin.map, pigment)
  assert.equal(skin.roughnessMap, relief)
  assert.deepEqual([pigment, relief, iris].map(pixels), original)
})

test('Only skin wraps the direct diffuse lobe and both render paths use the same response', () => {
  const shader = ShaderLib.standard.fragmentShader
  const skin = shadowFragment(shader, true)
  assert(!shadowFragment(shader).includes(skinScatter))
  assert(skin.includes(skinScatter))
  assert(
    skin.includes('directLight.color * skinCosine(dot(geometryNormal,directLight.direction)) * diffuseBRDF'),
  )
  assert(pathLight.includes(skinScatter))
  assert(pathLight.includes('dot(normalR.xyz,normalR.xyz)<.98 ? skinCosine(entry)'))
  assert(pathLight.includes('bounce==0 ? transmitted : vec3(max(0.,nl))'))
})
