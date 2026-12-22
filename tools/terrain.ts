// Train on the other landscapes. Keep Weser and Volga for cross-scene checks.
import { writeFile } from 'node:fs/promises'
import { fit } from './terrainFilters'

const coeff = await fit([
  'barbarossa.webp',
  'boulonnais.webp',
  'delta.webp',
  'fields.webp',
  'jungle.webp',
  'kanal.webp',
  'paddies.webp',
  'vietnam.webp',
  'stalingrad.png',
  'salient.png',
  'steppe.png',
  'kursk.png',
  'channel.png',
  'nadir.png',
])
await writeFile('assets/terrain.bin', coeff)
