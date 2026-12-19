import { BufferAttribute, Group, Mesh } from 'three'

export function solidParts(root: Group) {
  const parts: Mesh[] = []
  root.traverse((o) => {
    if (o instanceof Mesh && !o.material.transparent) parts.push(o)
  })
  return parts
}

// Smooth indirect shadowing travels with the model, including in the GLB.
// Duplicate geometry only where an instance needs distinct lighting.
export function applyOcclusion(root: Group, data: Uint8Array) {
  const parts = solidParts(root)
  if (parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0) !== data.length)
    throw Error('Airframe geometry changed. Rebuild occlusion with npm run model.')
  const seen = new Set()
  let offset = 0
  for (const m of parts) {
    if (seen.has(m.geometry)) m.geometry = m.geometry.clone()
    seen.add(m.geometry)
    const rgb = new Uint8Array(m.geometry.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) rgb.fill(data[offset++], i, i + 3)
    m.geometry.setAttribute('color', new BufferAttribute(rgb, 3, true))
    if (!Array.isArray(m.material)) m.material.vertexColors = true
  }
}
