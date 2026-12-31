import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'vite'
import { loadImage } from '@napi-rs/canvas'
import { models } from '../src/models'
import { lightingFile, lightingFits } from '../src/loadouts'

test('the offline viewer embeds the collection, photo gallery and opt-in tuning without the project writer', async () => {
  const bundle = await build({ logLevel: 'silent', build: { write: false } })
  assert('output' in bundle)
  const page = bundle.output.find((file) => file.fileName === 'index.html')
  assert(page?.type === 'asset' && typeof page.source === 'string')
  assert.deepEqual(
    bundle.output.map((file) => file.fileName),
    ['index.html'],
  )
  const artwork = [
    'vietnam.webp',
    'jungle.webp',
    'delta.webp',
    'paddies.webp',
    'barbarossa.webp',
    'fields.webp',
    'kanal.webp',
    'boulonnais.webp',
    'weser.webp',
    'oslofjord.webp',
    'fjordwater.webp',
    'rhine.webp',
    'polders.webp',
    'geest.webp',
    'dunkirk.webp',
    'flotilla.webp',
    'dongnai.webp',
    'lowlands.webp',
    'tonkin.webp',
    'offshore.webp',
    'yankee.webp',
    'swell.webp',
    'karst.webp',
    'uplands.webp',
    'tayninh.webp',
    'irrigation.webp',
    'vamco.webp',
    'riverplots.webp',
    'coral.webp',
    'grassland.webp',
    'collection/valley.webp',
    ...models.map((model) => 'collection/models/' + model.id + '.webp'),
  ]
  for (const file of artwork) {
    const data = readFileSync('assets/' + file, 'base64')
    assert(page.source.includes('data:image/webp;base64,' + data), 'Missing offline artwork ' + file)
  }
  const binaries = ['billows.bin', 'terrain.bin']
  for (const { id, occlusion } of models) {
    binaries.push(occlusion)
    for (const fit of (await lightingFits(id))?.slice(1) ?? []) binaries.push(lightingFile(id, fit))
  }
  for (const file of binaries) {
    const data = readFileSync('assets/' + file, 'base64')
    assert(page.source.includes(data), 'Missing offline binary ' + file)
  }
  const references = 'assets/references'
  const photos = readdirSync(references).filter((file) => file.endsWith('.jpg'))
  assert(photos.length > 0)
  for (const file of photos) {
    const data = readFileSync(references + '/' + file, 'base64')
    assert(page.source.includes('data:image/jpeg;base64,' + data), 'Missing offline reference ' + file)
  }
  const indicator = page.source.indexOf('id="loading"')
  assert(
    indicator >= 0 && indicator < page.source.indexOf('<script type="module"'),
    'Show progress before the embedded assets download',
  )
  for (const marker of [
    'airframe-tuner',
    'tuning-panel',
    'tuning-reference',
    'Shadows only',
    'Exhaust soot',
    'Walkway wear',
    'inspectShadows',
    'setShadowView',
  ])
    assert(page.source.includes(marker), 'Missing debug feature ' + marker)
  for (const marker of ['Lock to project', '/__airframe/defaults'])
    assert(!page.source.includes(marker), 'Development code found in the production HTML (' + marker + ')')
})

test('Pages starts with the catalogue and emits independent aircraft, scenery, lighting and gallery files', async () => {
  const bundle = await build({ mode: 'web', logLevel: 'silent', build: { write: false } })
  assert('output' in bundle)
  const chunks = bundle.output.filter((file) => file.type === 'chunk')
  const assets = bundle.output.filter((file) => file.type === 'asset')
  const page = assets.find((file) => file.fileName === 'index.html')
  assert(page && typeof page.source === 'string')
  assert(page.source.length < 100_000, 'Keep the landing page free of embedded aircraft assets')
  assert.match(page.source, /<script type="module"[^>]+src="\.\/assets\//)
  assert.doesNotMatch(page.source, /(?:src|href)="\//, 'Respect the GitHub project subpath')
  const entry = chunks.find((chunk) => chunk.isEntry)!
  assert(entry.dynamicImports.length >= models.length, 'Keep all aircraft builders behind import()')
  // Include all static imports, even if a future bundler splits the entry.
  const initial = new Set<string>()
  function visit(name: string) {
    if (initial.has(name)) return
    initial.add(name)
    const chunk = chunks.find((file) => file.fileName === name)!
    for (const id of chunk.moduleIds)
      assert(!/\/(three\/|scene\.ts|loadouts\.ts|crewFace\.ts|sceneAssets\.ts)/.test(id), id)
    chunk.imports.forEach(visit)
  }
  visit(entry.fileName)
  for (const { code } of chunks) assert(!code.includes('/__airframe/defaults'))
  const names = new Set(assets.flatMap((asset) => asset.names))
  for (const { id, occlusion } of models) {
    assert(names.has(occlusion.replace('.bin', '.light')), id)
    for (const fit of (await lightingFits(id))?.slice(1) ?? [])
      assert(names.has(lightingFile(id, fit)), id + ' ' + fit.id)
  }
  assert(names.has('billows.noise') && names.has('terrain.bin'))
  for (const photo of readdirSync('assets/references').filter((file) => file.endsWith('.jpg')))
    assert(names.has(photo), photo)
  for (const plate of ['channel', 'weather', 'nadir', 'salient', 'steppe', 'kursk', 'stalingrad', 'volga']) {
    const web = assets.find((file) => file.names.includes(plate + '.webp'))
    assert(web && typeof web.source !== 'string', plate)
    const original = readFileSync('assets/' + plate + '.png')
    const image = await loadImage(Buffer.from(web.source))
    assert.deepEqual(
      [image.width, image.height],
      [original.readUInt32BE(16), original.readUInt32BE(20)],
      plate,
    )
    assert(web.source.length < original.length, plate)
  }
})
