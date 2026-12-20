import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { factory, type AircraftId } from '../src/settings'
import { maxBytes, parsePreset, preset, validateProject } from '../src/dev/presets'
import { projectDefaults } from './projectDefaults'

test('all factory presets round trip, including the fixed Spitfire pitch', () => {
  for (const id of Object.keys(factory) as AircraftId[]) {
    const exported = preset(id, factory[id])
    assert.deepEqual(parsePreset(JSON.parse(JSON.stringify(exported))), exported)
    assert.notEqual(exported.settings, factory[id])
  }
  validateProject({})
  validateProject(factory)
})

test('incomplete, out-of-range or unknown values fail before applying any changes', () => {
  const base = preset('il2', factory.il2)
  for (const patch of [
    { azimuth: 181 },
    { time: 5.012 },
    { cloud: NaN },
    { rpm: Infinity },
    { weather: -1 },
    { shutter: 750 },
    { canopy: null },
    { film: 'pastel' },
    { blur: 1 },
    { panSpeed: '1.2' },
    { skyTint: 'blue' },
    { other: true },
    { bank: undefined },
  ])
    assert.throws(() => parsePreset({ ...base, settings: { ...base.settings, ...patch } }))
  assert.throws(() => parsePreset({ ...base, version: 2 }))
  assert.throws(() => parsePreset({ ...base, aircraft: '__proto__' }))
  assert.throws(() => parsePreset({ ...base, aircraft: 'spitfire' }))
  assert.throws(() => validateProject({ unknown: base.settings }))
})

test('the local writer isolates aircraft, rejects foreign and invalid writes, and unlocks', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'airframe-test-'))
  mkdirSync(join(root, 'src'))
  const file = join(root, 'src/project-defaults.json')
  const read = () => JSON.parse(readFileSync(file, 'utf8'))
  writeFileSync(file, JSON.stringify({ stuka: factory.stuka }))
  const server = await createServer({
    root,
    configFile: false,
    plugins: [projectDefaults()],
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
  })
  t.after(async () => {
    await server.close()
    rmSync(root, { recursive: true, force: true })
  })
  await server.listen()
  const origin = new URL(server.resolvedUrls!.local[0]).origin
  const post = async (data: unknown, source = origin) => {
    const response = await fetch(origin + '/__airframe/defaults', {
      method: 'POST',
      headers: { origin: source, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
    await response.text()
    return response.status
  }
  const settings = {
    ...factory.il2,
    cloud: 22,
    skyTint: '#faffee',
    ambientOcclusion: 1.7,
    cloudShadows: 0.43,
    weatherCoupling: false,
    shadowResolution: 2048,
  }
  const draft = preset('il2', settings)
  assert.equal(await post(draft, 'https://example.org'), 403)
  assert.equal(await post({ bad: true }), 400)
  assert.equal(await post('x'.repeat(maxBytes)), 413)
  assert.deepEqual(read(), { stuka: factory.stuka })
  assert.equal(await post(draft), 200)
  assert.deepEqual(read(), { stuka: factory.stuka, il2: settings })
  assert.equal(await post({ unlock: 'il2' }), 200)
  assert.deepEqual(read(), { stuka: factory.stuka })
})
