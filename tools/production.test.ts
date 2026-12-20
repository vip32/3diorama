import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'vite'

test('the offline viewer ships without the tuner, comparison overlay or project writer', async () => {
  const bundle = await build({ logLevel: 'silent', build: { write: false } })
  assert('output' in bundle)
  const page = bundle.output.find((file) => file.fileName === 'index.html')
  assert(page?.type === 'asset' && typeof page.source === 'string')
  const indicator = page.source.indexOf('id="loading"')
  assert(
    indicator >= 0 && indicator < page.source.indexOf('<script type="module"'),
    'Show progress before the embedded assets download',
  )
  for (const marker of [
    'airframe-tuner',
    'tuning-panel',
    'tuning-reference',
    'Lock to project',
    '/__airframe/defaults',
  ])
    assert(!page.source.includes(marker), 'Development code found in the production HTML (' + marker + ')')
})
