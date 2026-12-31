import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import type { Plugin } from 'vite'
import { transferStride as stride } from '../src/occlusion.ts'
import { factory } from '../src/settings.ts'

// Each vertex gets one byte. Zero consumes a new record, 1..255 point back
// to an identical record. Only the new records need ten planes of deltas.
function planes(data: Buffer) {
  const count = data.length / stride
  if (!Number.isInteger(count)) throw Error('Invalid lighting bake length')
  const index = Buffer.alloc(4 + count)
  index.writeUInt32LE(count)
  const recent = new Map<string, number>()
  let length = 0
  for (let i = 0; i < count; i++) {
    if (i % 16384 === 0) recent.clear() // Bound the build-time dictionary.
    const key = data.toString('latin1', i * stride, (i + 1) * stride)
    const previous = recent.get(key)
    recent.set(key, i)
    if (previous !== undefined && i - previous <= 255) index[4 + i] = i - previous
    else length++
  }
  const deltas = Buffer.alloc(length * stride)
  const last = new Uint8Array(stride)
  for (let i = 0, j = 0; i < count; i++) {
    if (index[4 + i]) continue
    const start = i * stride
    // Store the bounce colour as R-G, G, B-G. Byte arithmetic wraps losslessly.
    data[start + 7] -= data[start + 8]
    data[start + 9] -= data[start + 8]
    for (let c = 0; c < stride; c++) {
      deltas[c * length + j] = data[start + c] - last[c]
      last[c] = data[start + c]
    }
    j++
  }
  return Buffer.concat([index, deltas])
}

function billows(data: Buffer) {
  // Neighbouring samples along each axis of the 128³ cloud field.
  for (const step of [1, 128, 128 ** 2])
    for (let i = data.length - 1; i >= step; i--) data[i] -= data[i - step]
  return data
}

export function packedLighting(): Plugin {
  return {
    name: 'packed-lighting',
    enforce: 'pre',
    apply: 'build',
    load(id) {
      const stem = /\/assets\/([a-z0-9]+)\.bin\?url$/.exec(id)?.[1]
      // The Spitfire uses occlusion.bin. Alternate fits are already compressed.
      if (!stem || !(stem === 'billows' || stem === 'occlusion' || Object.hasOwn(factory, stem))) return
      const raw = readFileSync(id.split('?')[0])
      const clouds = stem === 'billows'
      const ref = this.emitFile({
        type: 'asset',
        name: stem + (clouds ? '.noise' : '.light'),
        source: gzipSync(clouds ? billows(raw) : planes(raw)),
      })
      return 'export default import.meta.ROLLUP_FILE_URL_' + ref
    },
  }
}
