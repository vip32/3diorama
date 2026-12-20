import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesModel } from '../src/collection'
import { models } from '../src/models'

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
