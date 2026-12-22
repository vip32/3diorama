import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cloudShadow, deckBasis } from '../src/cloudShadow'
import { daylight, solarTransmission } from '../src/daylight'
import { plateLooks } from '../src/plateLooks'
import { flights, velocity } from '../src/plateFlight'
import { factory } from '../src/settings'

function renderer() {
  const sizes: number[] = []
  return {
    sizes,
    gpu: {
      setRenderTarget(target: T.WebGLRenderTarget | null) {
        if (target) sizes.push(target.width)
      },
      render: () => {},
    } as unknown as T.WebGLRenderer,
  }
}

test('direct solar transmission falls with haze and reddens at grazing angles', () => {
  const noon = solarTransmission(1, 1.5, 0.008)
  const evening = solarTransmission(0.08, 1.5, 0.008)
  const haze = solarTransmission(0.08, 1.5, 0.06)
  assert(noon.r > noon.b)
  assert(evening.r < noon.r && evening.b / evening.r < noon.b / noon.r)
  assert(haze.r < evening.r)
  assert.deepEqual(solarTransmission(-0.1, 1.5, 0.008).toArray(), [0, 0, 0])
})

test('sky tables cache medium properties independently of azimuth and altitude', () => {
  const air = daylight()
  const { gpu, sizes } = renderer()
  const draw = (az: number, h: number, time = 12, visibility = 40) => {
    air.set(time, visibility, 1, az, h)
    air.render(gpu)
    return sizes.splice(0)
  }
  assert.deepEqual(draw(0, 1.2), [256, 32, 256])
  assert.deepEqual(draw(1, 1.2), [])
  assert.deepEqual(draw(1, 1.8), [256])
  assert.deepEqual(draw(1, 1.8, 14), [256])
  assert.deepEqual(draw(1, 1.8, 14, 18), [256, 32, 256])
})

test('receivers on a solar ray share the same shadow texel at different depths', () => {
  for (const direction of [new T.Vector3(1, 0.03, -0.2), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0.8, 1)]) {
    const sun = direction.normalize()
    const basis = deckBasis(sun)
    const p = new T.Vector3(-4, 1, -2)
    const a = p.clone().applyMatrix3(basis)
    const b = p.addScaledVector(sun, 350).applyMatrix3(basis)
    assert(Math.hypot(a.x - b.x, a.y - b.y) < 1e-10)
    assert(Math.abs(a.z - b.z - 350) < 1e-10)
  }
})

test('the shadow pass is cached across orbit and disabled for a clear or empty bank', () => {
  const deck = cloudShadow(new T.Data3DTexture(), false, true)
  const { gpu, sizes } = renderer()
  const state = { ...factory.spitfire }
  const sun = new T.Vector3(0.5, 0.4, 0.7).normalize()
  deck.render(gpu, state, sun)
  deck.render(gpu, { ...state, lens: 85, bank: 72 }, sun)
  assert.deepEqual(sizes.splice(0), [512])
  for (const change of [{ weather: 0 }, { cloud: 0 }, { cloudDensity: 0 }]) {
    deck.render(gpu, { ...state, ...change }, sun)
    assert.equal(deck.shadow.deckOpacity.value, 0)
  }
  assert.deepEqual(sizes.splice(0), [])
  deck.render(gpu, state, sun)
  assert.equal(deck.shadow.deckOpacity.value, 1)
  deck.render(gpu, { ...state, cloudScale: 2 }, sun)
  assert.deepEqual(sizes, [512])
})

test('plate measurements and panning distances are bounded in physical units', () => {
  for (const [name, flight] of Object.entries(flights)) {
    const plate = plateLooks[name as keyof typeof flights]
    assert(plate.mid < plate.shoulder && plate.shoulder < 1)
    assert(plate.noise > 0 && plate.noise < 0.02)
    assert(plate.pxPerDegree >= 18 && plate.pxPerDegree <= 36)
    assert(flight.height > 0)
    const v = velocity(flight.speed, 12)
    assert(v.x < 0 && v.y < 0 && v.z === 0)
    assert(Math.abs(v.length() - flight.speed) < 1e-10)
  }
  const motion = velocity(111, 0).length() / 320
  const pixels = (((motion * Math.SQRT1_2) / 300) * 3840 * 85) / 36
  assert(pixels > 7 && pixels < 8)
  assert(pixels / 10 < 1)
})
