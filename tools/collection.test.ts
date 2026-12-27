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
    modelsInCollection(models, 'ww2', 'Messerschmitt').map((m) => m.id),
    ['bf109', 'bf110'],
  )
  assert.deepEqual(
    ww2.map((model) => model.id),
    ['il2', 'stuka', 'spitfire', 'hurricane', 'bf109', 'fw190', 'p51', 'p38', 'bf110'],
  )
})

test('fighter searches by maker, name and variant stay within WW2', () => {
  for (const [queries, id] of [
    [['Hurricane', 'Hurricane Mk I', 'Hawker'], 'hurricane'],
    [['Bf 109', 'bf109 f-2'], 'bf109'],
    [['Bf 110', 'bf110c', 'Messerschmitt 110'], 'bf110'],
    [['Fw 190', 'FW190 A-1', 'Focke-Wulf', 'focke wulf'], 'fw190'],
    [['P-38', 'P38J', 'Lightning', 'Lockheed'], 'p38'],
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

test('Vietnam War includes jets and propeller aircraft and keeps keyboard selection in its collection', () => {
  assert.equal(collections.vietnam, 'Vietnam War')
  const planes = modelsInCollection(models, 'vietnam')
  assert.deepEqual(
    planes.map((m) => m.id),
    ['f4', 'mig21', 'f5a', 'f8e', 'f105d', 'a1h', 'uh1h', 'ah1g', 'ch47a'],
  )
  for (const [queries, id] of [
    [['F-4', 'F4', 'Phantom II', 'McDonnell'], 'f4'],
    [['F-5A', 'f5a', 'Freedom Fighter', 'Northrop'], 'f5a'],
    [['F-8E', 'f8e', 'Crusader', 'Vought'], 'f8e'],
    [['F-105D', 'f105d', 'Thunderchief', 'Republic'], 'f105d'],
    [['UH-1H', 'UH1H', 'Iroquois', 'Huey'], 'uh1h'],
    [['AH-1G', 'AH1G', 'Cobra', 'Bell Cobra'], 'ah1g'],
    [['CH-47', 'CH47A', 'Chinook', 'Boeing Vertol'], 'ch47a'],
    [['A-1H', 'a1h', 'Skyraider', 'Douglas'], 'a1h'],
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
  assert.equal(cycleChoice(planes, planes[0], 1), planes[1])
  assert.deepEqual(
    modelsInCollection(models, 'vietnam', 'Bell').map((m) => m.id),
    ['uh1h', 'ah1g'],
  )
  assert.equal(cycleChoice(planes, planes.at(-1)!, 1), planes[0])
  assert.equal(cycleChoice(planes, planes[0], -1), planes.at(-1))
  for (const jet of planes.slice(0, 5)) assert.equal(jet.prop, undefined)
  assert.equal(planes[5].prop?.blades, 4)
  assert.equal(planes[6].rotors?.diameter, 14.71)
  assert.equal(planes[7].rotors?.diameter, 13.4112)
  assert.equal(planes[8].rotors?.diameter, 18.015)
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
