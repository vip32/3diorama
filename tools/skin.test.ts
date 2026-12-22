import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, Texture } from 'three'
import { skin, skinMap } from '../src/skin'
import { applyOcclusion, transferStride } from '../src/occlusion'
import { bakeOcclusion } from './occlusion'
import { factory } from '../src/settings'
import { parsePreset, preset } from '../src/dev/presets'

test('sheet slopes respect the panel boundary, repeat by seed and release with their physical map', () => {
  function sample(seed: number) {
    const s = skin(1, 1, 160, 160, seed)
    s.panels([0.1, 0.45, 0.9], [0.1, 0.39, 0.9])
    s.fastener(0.21, 0.17, 0.004)
    s.cover(0.2, 0.52, 0.22, 0.21)
    const map = new Texture()
    s.attach(map)
    const surface = skinMap(map)!
    const data = surface.image.data as Uint8Array
    assert.deepEqual(Array.from(data.slice(0, 4)), [128, 128, 0, 128])
    assert(surface.generateMipmaps)
    assert(data.some((x, i) => i % 4 === 2 && x > 1))
    map.dispose()
    assert.equal(skinMap(map), undefined)
    return data
  }
  assert.deepEqual(sample(63), sample(63))
  assert.notDeepEqual(sample(63), sample(64))
})
test('a fabric bay has a shallow trough between ribs and no alloy polish variation', () => {
  const s = skin(1, 1, 100, 100, 42)
  s.ribs(
    () => 0,
    () => 1,
    [0, 0.5, 1],
    1,
    true,
  )
  const map = new Texture()
  s.attach(map)
  const data = skinMap(map)!.image.data!
  const dy = (y: number) => data[(y * 100 + 50) * 4 + 1] - 128
  assert(dy(10) > 0 && dy(39) < 0 && dy(60) > 0)
  for (let i = 3; i < data.length; i += 4) assert.equal(data[i], 128)
  map.dispose()
})
test('a red reflector changes the transfer colour and direction of a neutral surface', () => {
  const g = new Group()
  const origin = new Mesh(new PlaneGeometry(0.25, 0.25), new MeshStandardMaterial())
  const red = new Mesh(new PlaneGeometry(4, 4), new MeshStandardMaterial({ color: 0xff0000 }))
  red.position.z = 0.2
  g.add(origin, red)
  const bytes = bakeOcclusion(g)
  assert.equal(bytes.length, 8 * transferStride)
  assert.throws(() => applyOcclusion(g, bytes.slice(1)), /Rebuild occlusion/)
  applyOcclusion(g, bytes)
  const { blockedSky, bounceColour, bounceDirection } = origin.geometry.attributes
  assert(blockedSky.getZ(0) > 0.7)
  assert(bounceDirection.getZ(0) < 0.1)
  assert(bounceColour.getX(0) > 0.7 && bounceColour.getY(0) === 0 && bounceColour.getZ(0) === 0)
})
test('older presets gain panel and bounce controls and reject out-of-range values', () => {
  const original = preset('p51', factory.p51)
  const { panelRelief, bouncedLight, ...settings } = original.settings
  assert.deepEqual(parsePreset({ ...original, settings }), original)
  for (const bad of [{ panelRelief: -1 }, { bouncedLight: 2.1 }])
    assert.throws(() => parsePreset({ ...original, settings: { ...settings, ...bad } }))
})
