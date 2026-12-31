import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { BoxGeometry, Group, Mesh } from 'three'
import { deflateSync } from 'three/addons/libs/fflate.module.js'
import { transferStride } from '../src/occlusion'
import { loadLighting, lightingFits, mountLoadouts, prepareLoadouts } from '../src/loadouts'
import { stores as skyraider } from '../src/a1h'
import { stores as thunderchief } from '../src/f105dStores'
import { externalStores as freedomFighter } from '../src/f5aStores'
import { externalStores as fishbed } from '../src/mig21Details'
import { externalStores as phantom } from '../src/phantomDetails'
import { sidewinders } from '../src/f8eStores'
import { tanks } from '../src/p38Tanks'
import { doorMounts } from '../src/uh1hDoors'
import type { AircraftId } from '../src/settings'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('opening an aircraft fetches only its current lighting and reuses patches on demand', async () => {
  const reads: string[] = []
  async function read(file: string) {
    return Uint8Array.of(reads.push(file))
  }
  const spitfire = await loadLighting({ id: 'spitfire', occlusion: 'occlusion.bin' }, read)
  assert.deepEqual(reads, ['occlusion.bin'])
  assert.equal(spitfire.base[0], 1)
  assert.throws(() => spitfire.patch('stuka.bin'), /Missing lighting/)

  reads.length = 0
  const stuka = await loadLighting({ id: 'stuka', occlusion: 'stuka.bin' }, read)
  assert.deepEqual(reads, ['stuka.bin'])
  assert.equal(stuka.base[0], 1)
  await stuka.prepare(2)
  await stuka.prepare(0)
  await stuka.prepare(2)
  assert.deepEqual(reads, ['stuka.bin', 'stuka-empty.bin'])
  assert.equal(stuka.patch('stuka-empty.bin')[0], 2)

  reads.length = 0
  const saved = await loadLighting({ id: 'stuka', occlusion: 'stuka.bin' }, read, 1)
  assert.deepEqual(reads, ['stuka.bin', 'stuka-mounted.bin'])
  assert.equal(saved.patch('stuka-mounted.bin')[0], 2)
})

test('interrupted lighting fetches leave the active fit intact and can be retried', async () => {
  const lighting = await loadLighting({ id: 'mig21', occlusion: 'mig21.bin' }, async (file, signal) => {
    signal?.throwIfAborted()
    return Uint8Array.of(file === 'mig21.bin' ? 1 : 2)
  })
  await assert.rejects(lighting.prepare(1, AbortSignal.abort()), { name: 'AbortError' })
  assert.throws(() => lighting.patch('mig21-missiles.bin'), /Missing lighting/)
  assert.equal(lighting.base[0], 1)
  await lighting.prepare(1)
  assert.equal(lighting.patch('mig21-missiles.bin')[0], 2)
})

async function check(id: AircraftId, build: (root: Group) => void, names: string[], counts: number[][]) {
  const root = new Group()
  build(root)
  const choices = (await lightingFits(id))!.filter((fit) => fit.id !== 'closed')
  assert.equal(choices.length, counts.length)
  const select = prepareLoadouts(root, choices)
  // Exercise direct transitions between partial loads as well as a reset.
  for (const index of [...choices.keys(), ...Array.from(choices.keys()).reverse()]) {
    select(index)
    const actual = names.map(() => 0)
    let meshes = 0
    root.traverseVisible((part) => {
      if (part instanceof Mesh) meshes++
      const i = names.indexOf(part.name)
      if (i !== -1) actual[i]++
    })
    assert.deepEqual(actual, counts[index], id + ' ' + choices[index].id)
    assert(meshes > 0, 'mounting hardware should remain on ' + id)
  }
  return root
}

test('jet loadouts keep the correct tanks, rails and pylons', async () => {
  await check(
    'f105d',
    thunderchief,
    ['M117 · 750 lb', '450 US gal tank shell', 'Port inner rack', 'Port outer pylon'],
    [
      [16, 0, 1, 1],
      [6, 2, 0, 1],
      [0, 0, 1, 1],
    ],
  )
  await check(
    'mig21',
    fishbed,
    ['R-3S missile', 'PTB-490'],
    [
      [2, 1],
      [2, 0],
      [0, 1],
      [0, 0],
    ],
  )
  await check(
    'f8e',
    sidewinders,
    ['AIM-9D Sidewinder', 'Upper AIM-9D Sidewinder', 'Port Y rack', 'Starboard Y rack'],
    [
      [4, 2, 1, 1],
      [2, 2, 1, 1],
      [0, 0, 1, 1],
    ],
  )
  await check(
    'f5a',
    freedomFighter,
    ['Olive-drab bomb', 'Napalm canister', 'Wingtip fuel tank'],
    [
      [2, 2, 2],
      [0, 2, 2],
      [2, 0, 2],
      [0, 0, 2],
    ],
  )
  await check(
    'f4',
    phantom,
    ['M117 · released', 'M117 · mounted', 'Wing tank'],
    [
      [4, 0, 2],
      [0, 4, 2],
      [0, 0, 2],
    ],
  )
})

test('alternate WWII stores appear only in their respective fits', async () => {
  for (const [id, name, count] of [
    ['il2', 'RS-82', 4],
    ['p51', 'Pressed tank shell', 2],
    ['stuka', 'Centreline bomb', 1],
  ] as const) {
    const root = new Group()
    const released = new Group()
    released.name = 'Released bomb'
    if (id === 'stuka') root.add(released)
    const select = prepareLoadouts(root, (await lightingFits(id))!)
    const visible = () => {
      let n = 0
      root.traverseVisible((part) => {
        if (part.name === name) n++
      })
      return n
    }
    assert.equal(visible(), 0)
    select(1)
    assert.equal(visible(), count, id)
    if (id === 'stuka') {
      assert(!released.visible)
      select(2)
      assert(!released.visible)
      assert.equal(visible(), 0)
    }
    select(0)
    assert.equal(visible(), 0)
    assert(released.visible)
  }
})

test('both Huey gunships share external stores and swap complete door stations', async () => {
  const root = await check(
    'uh1h',
    doorMounts,
    [
      'Port M23 and M60D',
      'Starboard M23 and M60D',
      'M134 minigun and ammunition feed',
      'M158 seven-tube rocket pod',
      'Port twin M60s',
      'Starboard twin M60s',
      'M60 door gun',
    ],
    [
      [1, 1, 0, 0, 0, 0, 0],
      [1, 1, 2, 2, 0, 0, 0],
      [0, 0, 2, 2, 1, 1, 4],
    ],
  )
  // Hidden duplicates would bloat both the scene and every lighting patch.
  for (const name of ['M134 minigun and ammunition feed', 'M158 seven-tube rocket pod'])
    assert.equal(root.getObjectsByProperty('name', name).length, 2)
  for (const side of ['Port', 'Starboard']) {
    const station = root.getObjectByName(side + ' twin M60s')!
    assert.equal(station.getObjectsByProperty('name', 'M60 door gun').length, 2)
    assert.equal(station.getObjectsByProperty('name', 'Twin pintle and belts').length, 1)
  }
})

test('the Skyraider and Lightning can return with empty racks', async () => {
  await check(
    'a1h',
    skyraider,
    ['500 lb GP bomb', 'Auxiliary fuel tank', 'Empty centreline pylon'],
    [
      [6, 2, 1],
      [0, 2, 1],
      [6, 0, 1],
      [0, 0, 1],
    ],
  )
  await check(
    'p38',
    tanks,
    ['Pressed tank shell', 'Tank rack fairing'],
    [
      [2, 2],
      [0, 2],
    ],
  )
})

test('changing directly between partial fits clears lighting left by the previous fit', async () => {
  const root = new Group()
  const wing = new Mesh(new BoxGeometry())
  const tank = new Group()
  const missile = new Group()
  missile.name = 'R-3S missile'
  tank.name = 'PTB-490'
  root.add(wing, tank, missile)
  const base = new Uint8Array(wing.geometry.attributes.position.count * transferStride).fill(192)
  const select = mountLoadouts(root, 'mig21', {
    base,
    choices: await lightingFits('mig21'),
    patch(file) {
      const delta = new Uint8Array(base.length)
      delta[file === 'mig21-missiles.bin' ? 0 : transferStride] = 192 ^ 221
      return deflateSync(delta)
    },
  })!
  const colour = wing.geometry.getAttribute('color')
  select(1)
  assert.deepEqual([...colour.array.slice(0, 6)], [221, 221, 221, 192, 192, 192])
  select(2)
  assert.deepEqual([...colour.array.slice(0, 6)], [192, 192, 192, 221, 221, 221])
  select(0)
  assert(colour.array.every((byte) => byte === 192))
  const choices = await lightingFits('mig21')
  assert.throws(
    () => mountLoadouts(root, 'mig21', { choices, base: base.slice(10), patch: () => new Uint8Array() }),
    /Rebuild occlusion/,
  )
})
