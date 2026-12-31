import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { transferStride as stride } from './occlusion'

// Inverse of tools/packedLighting.ts. Expand in the baker's original vertex
// order, including duplicates, so XOR loadouts still apply byte for byte.
function unpack(data: Uint8Array) {
  const count = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(0, true)
  const start = 4 + count
  const length = (data.length - start) / stride
  if (length < 0 || !Number.isInteger(length)) throw Error('Invalid lighting data')
  const bytes = new Uint8Array(count * stride)
  const last = new Uint8Array(stride)
  let next = 0
  for (let i = 0; i < count; i++) {
    const distance = data[4 + i]
    const offset = i * stride
    if (distance) {
      if (distance > i) throw Error('Invalid lighting reference')
      const previous = offset - distance * stride
      bytes.copyWithin(offset, previous, previous + stride)
    } else {
      for (let c = 0; c < stride; c++) {
        last[c] += data[start + c * length + next]
        bytes[offset + c] = last[c]
      }
      bytes[offset + 7] += bytes[offset + 8]
      bytes[offset + 9] += bytes[offset + 8]
      next++
    }
  }
  if (next !== length) throw Error('Incomplete lighting data')
  return bytes
}

export async function decodeLighting(url: string, response: Response) {
  const path = url.split(/[?#]/, 1)[0]
  const clouds = path.endsWith('.noise')
  if (!clouds && !path.endsWith('.light')) return new Uint8Array(await response.arrayBuffer())
  // Stream decompression during the download when the browser supports it.
  const data =
    response.body && typeof DecompressionStream !== 'undefined'
      ? new Uint8Array(
          await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
        )
      : gunzipSync(new Uint8Array(await response.arrayBuffer()))
  if (!clouds) return unpack(data)
  for (const step of [128 ** 2, 128, 1]) for (let i = step; i < data.length; i++) data[i] += data[i - step]
  return data
}
