import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesModel, modelsInCollection } from '../src/collection'
import { collections, models } from '../src/models'
import { cycleChoice } from '../src/variations'

test('every model belongs to a named collection and the WW2 aircraft appear in catalogue order', () => {
  for (const model of models) assert(collections[model.collection]?.trim(), model.id)
  assert.equal(collections.ww2, 'WW2')
  const ww2 = modelsInCollection(models, 'ww2')
  assert.deepEqual(
    ww2.map((model) => model.id),
    ['il2', 'stuka', 'spitfire', 'hurricane', 'bf109', 'fw190', 'p51'],
  )
})

test('fighter searches by maker, name and variant stay within WW2', () => {
  for (const [queries, id] of [
    [['Hurricane', 'Hurricane Mk I', 'Hawker'], 'hurricane'],
    [['Bf 109', 'bf109 f-2', 'Messerschmitt'], 'bf109'],
    [['Fw 190', 'FW190 A-1', 'Focke-Wulf', 'focke wulf'], 'fw190'],
    [['P-51', 'p51d', 'Mustang', 'North American'], 'p51'],
  ] as const) {
    for (const q of queries) {
      assert.deepEqual(
        modelsInCollection(models, 'ww2', q).map((m) => m.id),
        [id],
        q,
      )
      assert.deepEqual(modelsInCollection(models, 'vietnam', q), [])
    }
  }
})

test('Vietnam War pairs the Phantom with the MiG and keeps keyboard selection in its collection', () => {
  assert.equal(collections.vietnam, 'Vietnam War')
  const jets = modelsInCollection(models, 'vietnam')
  assert.deepEqual(
    jets.map((m) => m.id),
    ['f4', 'mig21'],
  )
  for (const [queries, id] of [
    [['F-4', 'F4', 'Phantom II', 'McDonnell'], 'f4'],
    [['MiG-21', 'mig 21pf', 'Fishbed', 'Mikoyan'], 'mig21'],
  ] as const) {
    for (const q of queries) {
      assert.deepEqual(
        modelsInCollection(models, 'vietnam', q).map((m) => m.id),
        [id],
      )
      assert.deepEqual(modelsInCollection(models, 'ww2', q), [])
    }
  }
  assert.equal(cycleChoice(jets, jets[0], 1), jets[1])
  assert.equal(cycleChoice(jets, jets[1], 1), jets[0])
  assert.equal(cycleChoice(jets, jets[0], -1), jets[1])
  for (const jet of jets) assert.equal(jet.prop, undefined)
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
