import * as T from 'three'

type Surface = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>

// Visible opaque triangles only. The existing glass and shutter passes composite
// against the primary depth. Hidden pilot parts and parked blades stay hidden.
export function traceGeometry(bank: T.Group, maxTextureSize: number, moving?: ReadonlySet<T.Mesh>) {
  bank.updateWorldMatrix(true, true)
  const meshes: Surface[] = []
  const materials = new Set<T.MeshStandardMaterial>()
  let vertices = 0,
    indices = 0
  bank.traverseVisible((obj) => {
    if (!(obj instanceof T.Mesh) || moving?.has(obj) || !obj.material.visible || obj.material.transparent)
      return
    if (!(obj.material instanceof T.MeshStandardMaterial))
      throw Error('Unsupported opaque material on ' + obj.name)
    const { geometry, material } = obj
    meshes.push(obj as Surface)
    materials.add(material)
    vertices += geometry.attributes.position.count
    indices += geometry.index?.count ?? geometry.attributes.position.count
  })
  if (!vertices) throw Error('No visible airframe to trace')

  // One bounded atlas for secondary hits. Constant materials need one texel
  // each. The primary ray always uses the original full-resolution sheets.
  const textured = [...materials].filter((m) => m.map || m.roughnessMap || m.metalnessMap)
  const cols = Math.max(1, Math.ceil(Math.sqrt(textured.length)))
  const tile = Math.min(384, Math.floor((maxTextureSize - 1) / cols))
  const width = Math.max(cols * tile, materials.size)
  const height = Math.ceil(textured.length / cols) * tile + 1
  const cells = new Map<T.MeshStandardMaterial, T.Vector4>()
  textured.forEach((m, i) =>
    cells.set(m, new T.Vector4((i % cols) * tile, 1 + Math.floor(i / cols) * tile, tile, tile)),
  )
  let flat = 0
  for (const m of materials) if (!cells.has(m)) cells.set(m, new T.Vector4(flat++, 0, 1, 1))

  const position = new Float32Array(3 * vertices)
  const normals = new Float32Array(3 * vertices)
  const uv = new Float32Array(2 * vertices)
  const index = new Uint32Array(indices)
  const p = new T.Vector3(),
    transform = new T.Matrix3()
  let base = 0,
    offset = 0
  for (const { geometry, material, matrixWorld } of meshes) {
    const attrs = geometry.attributes
    const cell = cells.get(material)!
    transform.getNormalMatrix(matrixWorld)
    for (let i = 0; i < attrs.position.count; i++) {
      p.fromBufferAttribute(attrs.position, i)
        .applyMatrix4(matrixWorld)
        .toArray(position, 3 * (base + i))
      p.fromBufferAttribute(attrs.normal, i)
        .applyNormalMatrix(transform)
        .toArray(normals, 3 * (base + i))
      const u = T.MathUtils.clamp(attrs.uv?.getX(i) ?? 0, 0, 1)
      const v = T.MathUtils.clamp(attrs.uv?.getY(i) ?? 0, 0, 1)
      uv[2 * (base + i)] = (cell.x + 0.5 + u * (cell.z - 1)) / width
      uv[2 * (base + i) + 1] = (cell.y + 0.5 + v * (cell.w - 1)) / height
    }
    const count = geometry.index?.count ?? attrs.position.count
    for (let i = 0; i < count; i++) index[offset++] = base + (geometry.index?.getX(i) ?? i)
    base += attrs.position.count
  }
  return { position, normals, uv, index, meshes, cells, width, height }
}
