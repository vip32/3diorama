import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { factory, shadowDefaults, weatheringDefaults, type AircraftId } from '../src/settings'
import { maxBytes, parsePreset, preset, ranges, validateProject } from '../src/dev/presets'
import { projectDefaults } from './projectDefaults'
import { archiveLabel, films, filmStyles } from '../src/film'

test('all factory presets round trip, including the fixed Spitfire pitch', () => {
  for (const id of Object.keys(factory) as AircraftId[]) {
    const exported = preset(id, factory[id])
    assert.deepEqual(parsePreset(JSON.parse(JSON.stringify(exported))), exported)
    assert.notEqual(exported.settings, factory[id])
  }
  validateProject({})
  validateProject(factory)
})

test('all film processes round trip independently of archive condition and retain unique export names', () => {
  const suffixes = new Set(filmStyles.map((id) => films[id].suffix))
  assert.equal(suffixes.size, 10)
  assert.equal(films.off.suffix, '')
  assert.equal(films.mono.suffix, '-Historical')
  assert.equal(films.colour.suffix, '-Historical-Colour')
  for (const film of filmStyles)
    for (const archiveCondition of [0, 0.33, 0.67, 1]) {
      const saved = preset('p51', { ...factory.p51, film, archiveCondition })
      assert.deepEqual(parsePreset(JSON.parse(JSON.stringify(saved))), saved)
      assert.deepEqual(validateProject({ p51: saved.settings }).p51, saved.settings)
    }
})

test('old photographs start pristine and invalid archive settings are rejected', () => {
  const saved = preset('spitfire', { ...factory.spitfire, film: 'colour' })
  const { archiveCondition, ...legacy } = saved.settings
  assert.equal(archiveCondition, 0)
  assert.deepEqual(parsePreset({ ...saved, settings: legacy }), saved)
  assert.deepEqual(validateProject({ spitfire: legacy }).spitfire, saved.settings)
  for (const amount of [-0.01, 0.005, 1.01, null, NaN, '0.5']) {
    const settings = { ...legacy, archiveCondition: amount }
    assert.throws(() => parsePreset({ ...saved, settings }))
    assert.throws(() => validateProject({ spitfire: settings }))
  }
  assert.deepEqual(
    [0, 0.33, 0.67, 1].map((age) => archiveLabel(age).split(' ')[0]),
    ['Pristine', 'Preserved', 'Aged', 'Deteriorated'],
  )
})

test('legacy presets gain surface water and exhaust shimmer while explicit zeros survive', () => {
  const saved = preset('f4', { ...factory.f4, weather: 3, shimmer: 0, wetness: 0 })
  const { shimmer, wetness, ...settings } = saved.settings
  const upgraded = { ...settings, shimmer: 1, wetness: 1 }
  assert.deepEqual(parsePreset({ ...saved, settings }).settings, upgraded)
  assert.deepEqual(validateProject({ f4: settings }).f4, upgraded)
  assert.deepEqual(parsePreset(saved), saved)
  assert.throws(() => validateProject({ f4: { ...settings, wetness: -1 } }))
  assert.throws(() => validateProject({ f4: { ...settings, shimmer: 2.01 } }))
})

test('weathering sliders round trip independently, including with overall strength at zero', () => {
  const tuned = {
    weathering: 0,
    exhaustSoot: 1.43,
    gunResidue: 2,
    paintWear: 0.01,
    walkwayWear: 0.6,
    grime: 1.1,
  }
  for (const key of Object.keys(tuned) as (keyof typeof tuned)[]) {
    assert.deepEqual(ranges[key], [0, 2, 0.01])
    for (const settings of Object.values(factory)) assert.equal(settings[key], 1)
  }
  const saved = preset('spitfire', { ...factory.spitfire, ...tuned })
  assert.deepEqual(parsePreset(JSON.parse(JSON.stringify(saved))), saved)
  assert.deepEqual(validateProject({ spitfire: saved.settings }), { spitfire: saved.settings })
})

test('older presets and locks gain weathering defaults, but partial or invalid settings fail', () => {
  const saved = preset('stuka', { ...factory.stuka, cloudShadows: 0.28, time: 12 })
  const legacy = Object.fromEntries(
    Object.entries(saved.settings).filter(([k]) => !(k in weatheringDefaults)),
  )
  const oldest = Object.fromEntries(Object.entries(legacy).filter(([k]) => !(k in shadowDefaults)))
  for (const settings of [legacy, oldest]) {
    const expected = { ...factory.stuka, ...settings }
    assert.deepEqual(parsePreset({ ...saved, settings }).settings, expected)
    assert.deepEqual(validateProject({ stuka: settings }), { stuka: expected })
  }
  for (const settings of [
    { ...legacy, weathering: 1 },
    { ...oldest, gunResidue: 1 },
    { ...saved.settings, exhaustSoot: 2.01 },
    { ...saved.settings, paintWear: -0.01 },
    { ...saved.settings, walkwayWear: 0.115 },
    { ...saved.settings, grime: '1' },
  ]) {
    assert.throws(() => parsePreset({ ...saved, settings }))
    assert.throws(() => validateProject({ stuka: settings }))
  }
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
    weathering: 0.74,
    exhaustSoot: 1.38,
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
