import assert from 'node:assert/strict'
import { test } from 'node:test'
import { panelEdits } from '../src/panelEdits'
import { factory } from '../src/settings'
import { scenes } from '../src/variations'

test('Environment undoes a whole edit sequence without changing the photo or composition', () => {
  const shot = { ...factory.il2, ...scenes.il2[1].conditions, cloud: 0, blur: false }
  const state = { ...shot }
  const environment = panelEdits<'time' | 'cloud' | 'blur' | 'bank'>(state)
  const photo = panelEdits<'exposure' | 'aperture' | 'archiveCondition'>(state)
  environment.set('cloud', 15)
  environment.set('cloud', 80)
  environment.set('blur', true)
  environment.set('time', 12)
  environment.set('bank', -5)
  photo.set('exposure', 0.6)
  photo.set('aperture', 2.8)
  photo.set('archiveCondition', 0.33)
  photo.set('archiveCondition', 0.9)
  state.lens = 64
  state.film = 'colour'
  environment.reset()
  assert.deepEqual(state, {
    ...shot,
    lens: 64,
    film: 'colour',
    exposure: 0.6,
    aperture: 2.8,
    archiveCondition: 0.9,
  })
  photo.reset()
  assert.deepEqual(state, { ...shot, lens: 64, film: 'colour' })
})

test('later tuning supersedes only the affected edits and becomes the next starting point', () => {
  const state = { ...factory.stuka }
  const environment = panelEdits<'time' | 'weather' | 'visibility'>(state)
  environment.set('time', 7)
  environment.set('weather', 3)
  environment.set('visibility', 40)
  const tuned = { ...state, weather: 0, time: 8, ambientOcclusion: 1.8 }
  environment.forgetChanged(tuned)
  Object.assign(state, tuned)
  environment.set('weather', 2)
  environment.reset()
  assert.deepEqual(state, { ...factory.stuka, weather: 0, time: 8, ambientOcclusion: 1.8 })
})

test('an untouched or newly selected scene has nothing to reset', () => {
  const state = { ...factory.spitfire, ...scenes.spitfire[0].conditions }
  const environment = panelEdits<'weather' | 'shutter'>(state)
  const initial = { ...state }
  environment.reset()
  assert.deepEqual(state, initial)
  environment.set('weather', 3)
  environment.set('shutter', 1250)
  Object.assign(state, scenes.spitfire[1].conditions)
  environment.clear()
  const next = { ...state }
  environment.reset()
  assert.deepEqual(state, next)
})

test('one control can be reset or inspected without touching the others', () => {
  const state = { ...factory.p51 }
  const edits = panelEdits<'time' | 'cloud' | 'bank'>(state)
  edits.set('time', 9)
  edits.set('time', 10)
  edits.set('cloud', 60)
  assert.equal(edits.original('time'), factory.p51.time)
  assert.equal(edits.original('bank'), factory.p51.bank)
  assert.ok(edits.edited('time') && edits.anyEdited(['bank', 'cloud']))
  edits.reset(['time'])
  assert.equal(state.time, factory.p51.time)
  assert.equal(state.cloud, 60)
  assert.ok(!edits.edited('time'))
  // Dragging back to the start leaves nothing to undo.
  edits.set('cloud', factory.p51.cloud)
  assert.ok(!edits.anyEdited(['time', 'cloud', 'bank']))
})
