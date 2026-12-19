import { MeshBVH } from 'three-mesh-bvh'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Matrix3, Ray, Vector3 } from 'three'
import { solidParts } from '../src/occlusion'

// Trace a deterministic cosine-weighted hemisphere at each exterior vertex.
// Weight nearby blockers more than distant ones so the direct sun can move freely.
export function bakeOcclusion(root: Group) {
  root.updateMatrixWorld(true)
  const parts = solidParts(root)
  const world = new BufferGeometry()
  const vertices: number[] = [],
    indices: number[] = [],
    normals: number[] = []
  const p = new Vector3()
  for (const part of parts) {
    const geometry = part.geometry,
      base = vertices.length / 3,
      m = part.matrixWorld,
      normal = new Matrix3().getNormalMatrix(m)
    const { position, normal: n } = geometry.attributes
    for (let j = 0; j < position.count; j++) {
      vertices.push(...p.fromBufferAttribute(position, j).applyMatrix4(m).toArray())
      normals.push(...p.fromBufferAttribute(n, j).applyNormalMatrix(normal).toArray())
    }
    const idx = geometry.index
    for (let j = 0; j < (idx?.count ?? position.count); j++) indices.push(base + (idx ? idx.getX(j) : j))
  }
  world.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  world.setIndex(indices)
  const tree = new MeshBVH(world)
  const bytes = new Uint8Array(vertices.length / 3)
  const samples = Array.from({ length: 40 }, (_, i) => {
    const a = 2.39996323 * i,
      t = (i + 0.5) / 40
    return new Vector3(Math.sqrt(t) * Math.cos(a), Math.sqrt(t) * Math.sin(a), Math.sqrt(1 - t))
  })
  const ray = new Ray(),
    normal = new Vector3(),
    tangent = new Vector3(),
    other = new Vector3()
  for (let i = 0; i < bytes.length; i++) {
    normal.fromArray(normals, 3 * i)
    tangent.set(0, 1, 0)
    if (Math.abs(normal.y) > 0.96) tangent.set(1, 0, 0)
    tangent.cross(normal).normalize()
    other.crossVectors(normal, tangent)
    ray.origin.fromArray(vertices, 3 * i).addScaledVector(normal, 0.0012)
    let sum = 0
    for (const s of samples) {
      ray.direction.copy(normal).multiplyScalar(s.z).addScaledVector(tangent, s.x).addScaledVector(other, s.y)
      const hit = tree.raycastFirst(ray, DoubleSide, 0.0005, 0.72)
      if (hit) sum += Math.exp(-5.4 * hit.distance)
    }
    bytes[i] = 255 - Math.round((169 * sum) / samples.length)
  }
  return bytes
}
