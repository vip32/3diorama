import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'vite'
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
    for (const fit of lightingFits(id)?.slice(1) ?? []) binaries.push(lightingFile(id, fit))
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
