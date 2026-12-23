import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayPhase, sunElevation, sunHeight, timeAtElevation } from '../src/sunPath'

test('the sun reaches the horizon at the ends of the daylight curve', () => {
  assert.ok(Math.abs(sunHeight(12.79) - 0.883) < 1e-9)
  assert.ok(Math.abs(sunHeight(12.79 - 7.17)) < 1e-9)
  assert.ok(Math.abs(sunHeight(12.79 + 7.17)) < 1e-9)
  assert.ok(sunHeight(4.5) < 0 && sunHeight(21) < 0)
})

test('time presets invert the elevation curve on either side of noon', () => {
  for (const side of [-1, 1] as const) {
    for (const degrees of [3, 8, 25]) {
      assert.ok(Math.abs(sunElevation(timeAtElevation(degrees, side)) - degrees) < 1e-6)
    }
  }
  assert.ok(timeAtElevation(8, -1) < 12.79 && timeAtElevation(8, 1) > 12.79)
})

test('the day is described by the sun height rather than the clock', () => {
  assert.equal(dayPhase(4.8), 'Before sunrise')
  assert.equal(dayPhase(timeAtElevation(5, 1)), 'Golden hour')
  assert.equal(dayPhase(timeAtElevation(25, -1)), 'Morning')
  assert.equal(dayPhase(12.8), 'Midday')
  assert.equal(dayPhase(timeAtElevation(25, 1)), 'Afternoon')
  assert.equal(dayPhase(20.8), 'After sunset')
})
