import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'vite'
import { decodeLighting } from '../src/packedLighting'
import { packedLighting } from './packedLighting'

test('web lighting and clouds round-trip exactly, leaving terrain and XOR patches untouched', async () => {
  const expected = ['billows.noise', 'mig21.light', 'mig21-tank.bin', 'occlusion.light', 'terrain.bin']
  const input = expected.map((file) => resolve('assets', file.split('.')[0] + '.bin') + '?url')
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    base: './',
    mode: 'web',
    plugins: [packedLighting()],
    build: { write: false, assetsInlineLimit: 0, rolldownOptions: { input } },
  })
  assert('output' in result)
  const assets = result.output.filter((file) => file.type === 'asset')
  assert.deepEqual(assets.map((file) => file.names[0]).sort(), expected.sort())
  for (const { fileName, names, source } of assets) {
    assert(typeof source !== 'string')
    const raw = readFileSync('assets/' + names[0].split('.')[0] + '.bin')
    if (fileName.endsWith('.bin')) assert(raw.equals(source))
    else assert(source.length < raw.length * 0.65)
    const url = '/3diorama/' + fileName + '?v=2#uh1h'
    assert(raw.equals(await decodeLighting(url, new Response(Uint8Array.from(source)))), fileName)
  }
})
