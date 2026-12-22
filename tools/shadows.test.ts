import { test } from 'node:test'
import assert from 'node:assert/strict'
import { factory, shadowDefaults } from '../src/settings'
import { ShaderLib } from 'three'
import { shadowFragment, shadowResponse } from '../src/shadows'
import { parsePreset, preset, validateProject } from '../src/dev/presets'

test('weather softens cast shadows independently of projection through the clouds', () => {
  const state = { ...factory.spitfire, cloud: 80 }
  const response = (weather: number) => shadowResponse({ ...state, weather }, 2048, 4096)
  const clear = response(0)
  assert.equal(clear.intensity, state.shadows)
  assert.equal(clear.radius, state.softness)
  assert.equal(clear.cloud, 0)
  for (const weather of [1, 2, 3]) {
    const { intensity, radius, cloud } = response(weather)
    assert(intensity < response(weather - 1).intensity)
    assert(radius > response(weather - 1).radius)
    assert(cloud > 0 && cloud <= 1)
    const manual = shadowResponse({ ...state, weather, weatherCoupling: false }, 2048, 4096)
    assert.deepEqual(manual, { ...clear, cloud })
  }
  for (const off of [{ cloud: 0 }, { cloudShadows: 0 }, { cloudDensity: 0 }])
    assert.equal(shadowResponse({ ...state, ...off }, 2048, 4096).cloud, 0)
})

test('changing shadow resolution preserves the world-space penumbra and respects device limits', () => {
  const state = factory.stuka
  const auto = shadowResponse(state, 1024, 2048)
  const large = shadowResponse({ ...state, shadowResolution: 4096 }, 1024, 2048)
  assert.equal(auto.size, 1024)
  assert.equal(large.size, 2048)
  assert.equal(large.radius / large.size, auto.radius / auto.size)
})

test('shadow controls round trip, legacy presets and locks migrate, partial or invalid data fails', () => {
  const settings = {
    ...factory.il2,
    ambientOcclusion: 1.53,
    shadowBias: -0.00027,
    shadowResolution: 1024,
    weatherCoupling: false,
    cloudShadows: 0.06,
    shadowTint: '#aabbcc',
  }
  const saved = preset('il2', settings)
  assert.deepEqual(parsePreset(JSON.parse(JSON.stringify(saved))), saved)
  const legacy = Object.fromEntries(Object.entries(settings).filter(([k]) => !(k in shadowDefaults)))
  const expected = { ...legacy, ...shadowDefaults }
  assert.deepEqual(parsePreset({ ...saved, settings: legacy }).settings, expected)
  assert.deepEqual(validateProject({ il2: legacy }), { il2: expected })
  for (const bad of [
    { ...legacy, ambientOcclusion: 1 },
    { ...settings, shadowBias: -0.11 },
    { ...settings, ambientOcclusion: 4 },
    { ...settings, cloudShadows: -0.1 },
    { ...settings, shadowTint: 'red' },
    { ...settings, weatherCoupling: 1 },
    { ...settings, shadowResolution: 8192 },
    { ...settings, shadowsOnly: true },
  ]) {
    assert.throws(() => parsePreset({ ...saved, settings: bad }))
    assert.throws(() => validateProject({ il2: bad }))
  }
})

test('the installed Three.js shaders apply cloud attenuation once and use vertex colours for occlusion', () => {
  for (const material of [ShaderLib.standard, ShaderLib.physical]) {
    const source = shadowFragment(material.fragmentShader)
    assert.equal(source.match(/directLight\.color \*= sunVisibility;/g)?.length, 1)
    assert.match(source, /sunVisibility = .*getShadow\( directionalShadowMap/)
    assert.match(source, /highCloud\(point, solarDirection\)/)
    assert.match(source, /reflectedLight.indirectDiffuse \*= bounce \* cavity/)
    assert.match(source, /returned \* material\.diffuseContribution \* cavity/)
    assert.match(
      source,
      /returned \* material\.specularColorBlended\s*\* min\(1\.,blocked\*3\.\) \* \(1\.-localCoverage\)/,
    )
    assert(!source.includes('#include <color_fragment>'))
  }
})
