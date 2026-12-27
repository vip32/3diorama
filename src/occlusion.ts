import { BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Group, Mesh } from 'three'

export const transferStride = 10

export function solidParts(root: Group) {
  const parts: Mesh[] = []
  root.traverse((o) => {
    if (o instanceof Mesh && !o.material.transparent) parts.push(o)
  })
  return parts
}

export function transferSize(parts: Mesh[]) {
  return parts.reduce((n, m) => n + m.geometry.attributes.position.count * transferStride, 0)
}

// Smooth indirect shadowing travels with the model, including in the GLB.
// Duplicate geometry only where an instance needs distinct lighting.
export function applyOcclusion(root: Group, data: Uint8Array, live = true) {
  const parts = solidParts(root)
  if (transferSize(parts) !== data.length)
    throw Error('Airframe geometry changed. Rebuild occlusion with npm run model.')
  const seen = new Set()
  let offset = 0
  for (const m of parts) {
    if (seen.has(m.geometry)) m.geometry = m.geometry.clone()
    seen.add(m.geometry)
    const rgb = new Uint8Array(m.geometry.attributes.position.count * 3)
    const start = offset
    for (let i = 0; i < rgb.length; i += 3, offset += transferStride) rgb.fill(data[offset], i, i + 3)
    if (live) {
      const transfer = new InterleavedBuffer(data.subarray(start, offset), transferStride)
      for (const [j, key] of ['blockedSky', 'bounceDirection', 'bounceColour'].entries())
        m.geometry.setAttribute(key, new InterleavedBufferAttribute(transfer, 3, 1 + 3 * j, true))
    }
    m.geometry.setAttribute('color', new BufferAttribute(rgb, 3, true))
    if (!Array.isArray(m.material)) m.material.vertexColors = true
  }
}
