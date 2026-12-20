import { test } from 'node:test'
import assert from 'node:assert/strict'
import { models, type Model } from '../src/models'
import { adjacentPreset, cycleChoice, scenes, randomScene } from '../src/variations'
import { parsePreset, preset } from '../src/dev/presets'

function check(
  model: Model,
  shot: (typeof scenes)[keyof typeof scenes][number] | ReturnType<typeof randomScene>,
) {
  const view = model.views[shot.view]
  assert(view, 'Camera exists for ' + model.id)
  assert.equal(shot.conditions.dive !== undefined, model.adjustableDive)
  const values = { ...model.defaults, ...shot.conditions, lens: view[4], blur: true }
  const exported = preset(model.id, values)
  assert.deepEqual(parsePreset(exported), exported)
}

test('every aircraft has three distinct named shots and camera angles', () => {
  for (const model of models) {
    const shots = scenes[model.id]
    assert.equal(shots.length, 3)
    assert.equal(new Set(shots.map((s) => s.name)).size, 3)
    assert.equal(new Set(shots.map((s) => s.view)).size, 3)
    for (const shot of shots) check(model, shot)
  }
})

test('shuffled angles and conditions vary, respect aircraft limits and remain exportable', () => {
  for (const model of models) {
    const angles = new Set<number>()
    const views = new Set<string>()
    const original = { ...model.defaults }
    for (let i = 0; i < 101; i++) {
      const shot = randomScene(model.id, () => (i === 100 ? 1 - Number.EPSILON : i / 100))
      check(model, shot)
      assert(Math.abs(shot.offset.bearing) <= 0.4 && Math.abs(shot.offset.elevation) <= 0.18)
      angles.add(shot.offset.bearing)
      views.add(shot.view)
    }
    assert.equal(angles.size, 101)
    assert.equal(views.size, 5)
    assert.deepEqual(model.defaults, original)
  }
})

test('arrow navigation wraps in both directions and keeps shuffle out of the cycle', () => {
  for (const model of models) {
    for (const direction of [1, -1] as const) {
      let key = 'original'
      const visited = []
      for (let i = 0; i < 4; i++) {
        key = adjacentPreset(model.id, key, direction)
        visited.push(key)
      }
      assert.deepEqual(visited, direction === 1 ? ['0', '1', '2', 'original'] : ['2', '1', '0', 'original'])
      const neighbor = cycleChoice(models, model, direction)
      assert.notEqual(neighbor, model)
      assert.equal(cycleChoice(models, neighbor, direction === 1 ? -1 : 1), model)
    }
    for (const key of ['custom', 'random', 'shuffle']) {
      assert.equal(adjacentPreset(model.id, key, 1), '0')
      assert.equal(adjacentPreset(model.id, key, -1), '2')
    }
  }
  assert.equal(cycleChoice(models, models[0], -1), models.at(-1))
  assert.equal(cycleChoice(models, models.at(-1)!, 1), models[0])
})
