import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'vite'

test('the offline viewer embeds the photo gallery and opt-in tuning without the project writer', async () => {
  const bundle = await build({ logLevel: 'silent', build: { write: false } })
  assert('output' in bundle)
  const page = bundle.output.find((file) => file.fileName === 'index.html')
  assert(page?.type === 'asset' && typeof page.source === 'string')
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
