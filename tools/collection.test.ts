import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesModel, modelsInCollection } from '../src/collection'
import { collections, models } from '../src/models'
import { cycleChoice } from '../src/variations'

test('every model belongs to a named collection and the three aircraft are in WW2', () => {
  for (const model of models) assert(collections[model.collection]?.trim(), model.id)
  assert.equal(collections.ww2, 'WW2')
  const ww2 = modelsInCollection(models, 'ww2')
  for (const id of ['il2', 'stuka', 'spitfire']) assert(ww2.some((model) => model.id === id))
})

test('Vietnam War starts with the Phantom and keeps keyboard selection in its collection', () => {
  assert.equal(collections.vietnam, 'Vietnam War')
  const jets = modelsInCollection(models, 'vietnam')
  assert.deepEqual(
    jets.map((m) => m.id),
    ['f4'],
  )
  for (const q of ['F-4', 'F4', 'Phantom II', 'McDonnell']) {
    assert.deepEqual(modelsInCollection(models, 'vietnam', q), jets)
    assert.deepEqual(modelsInCollection(models, 'ww2', q), [])
  }
  assert.equal(cycleChoice(jets, jets[0], 1), jets[0])
  assert.equal(cycleChoice(jets, jets[0], -1), jets[0])
  assert.equal(jets[0].prop, undefined)
})

test('browsing and searching require a collection and stay within it', () => {
  const entries = [
    { collection: 'rail', name: 'Express', maker: 'North Works' },
    { collection: 'road', name: 'Express', maker: 'South Works' },
  ]
  assert.deepEqual(modelsInCollection(entries, ''), [])
  assert.deepEqual(modelsInCollection(entries, '', 'Express'), [])
  assert.deepEqual(modelsInCollection(entries, 'unknown'), [])
  assert.deepEqual(modelsInCollection(entries, 'road'), [entries[1]])
  assert.deepEqual(modelsInCollection(entries, 'rail', 'express'), [entries[0]])
  assert.deepEqual(modelsInCollection(entries, 'rail', 'South'), [])
})

test('model search matches partial names, manufacturers and variant designations', () => {
  const results = (query: string) =>
    models.filter((model) => matchesModel(model, query)).map((model) => model.id)
  assert.deepEqual(
    results('  '),
    models.map((model) => model.id),
  )
  for (const query of ['Il-2', 'IL 2', 'il2', 'STURM']) assert.deepEqual(results(query), ['il2'])
  assert.deepEqual(results('Ju87 Stuka'), ['stuka'])
  assert.deepEqual(results('  junkers  '), ['stuka'])
  assert.deepEqual(results('Supermarine IX'), ['spitfire'])
  assert.deepEqual(results('missing model'), [])
})

test('model search also works with other subjects and accented names', () => {
  const model = { maker: 'Märklin', name: 'Class 01 Steam Locomotive' }
  assert(matchesModel(model, 'marklin steam'))
  assert(matchesModel(model, 'CLASS-01'))
  assert(!matchesModel(model, 'spitfire'))
})
