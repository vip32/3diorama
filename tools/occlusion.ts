import { MeshBVH } from 'three-mesh-bvh'
import {
  Box3,
  type Mesh,
  BufferGeometry,
  Color,
  MeshStandardMaterial,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Matrix3,
  Ray,
  Vector3,
} from 'three'
import { solidParts, transferStride } from '../src/occlusion'

// The low-frequency bounce colour belongs to the reflecting surface. Average
// linear reflectances, so a black stencil does not stain a whole cockpit.
function reflectance(material: MeshStandardMaterial) {
  const tint = material.color?.clone() ?? new Color(0.15, 0.15, 0.15)
  if (material.map?.image) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 32
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(material.map.image as HTMLCanvasElement, 0, 0, 32, 32)
    const rgb = ctx.getImageData(0, 0, 32, 32).data
    const sample = new Color(),
      mean = new Color(0, 0, 0)
    for (let i = 0; i < rgb.length; i += 4) {
      mean.add(sample.setRGB(rgb[i] / 255, rgb[i + 1] / 255, rgb[i + 2] / 255).convertSRGBToLinear())
    }
    tint.multiply(mean.multiplyScalar(1 / 1024))
  }
  return new Vector3(tint.r, tint.g, tint.b)
}

const reach = 2.4

// Loadouts change visibility only. A ray from an unchanged vertex outside
// the reach of every added or hidden mesh must return its original result.
// Keep the full set of blockers in the BVHs for all remaining rays.
export function bakeLoadout(root: Group, parts: Mesh[], original: Mesh[], base: Uint8Array) {
  root.updateMatrixWorld(true)
  const offsets = new Map<Mesh, number>()
  let offset = 0
  for (const part of original) {
    offsets.set(part, offset)
    offset += part.geometry.attributes.position.count * transferStride
  }
  const visible = new Set(parts)
  const changed = new Box3()
  for (const part of original) if (!visible.has(part)) changed.expandByObject(part)
  for (const part of parts) if (!offsets.has(part)) changed.expandByObject(part)
  return bakeOcclusion(root, parts, { base, offsets, changed })
}

// Trace a deterministic cosine-weighted hemisphere at each exterior vertex.
// Weight nearby blockers more than distant ones so the direct sun can move freely.
export function bakeOcclusion(
  root: Group,
  parts = solidParts(root),
  reuse?: { base: Uint8Array; offsets: Map<Mesh, number>; changed: Box3 },
) {
  root.updateMatrixWorld(true)
  // Moving occupants receive light from the cabin and their own kit.
  // Empty seats must not retain an occupant's silhouette. Likewise a
  // retracted shield must not leave the eyes permanently in shadow.
  const fixed: number[] = [],
    crew: number[] = []
  const occupant = new Uint8Array(parts.length)
  const ends: number[] = []
  const vertices: number[] = [],
    normals: number[] = []
  const p = new Vector3()
  const albedo: Vector3[] = []
  const colours = new Map<MeshStandardMaterial, Vector3>()
  for (const part of parts) {
    const geometry = part.geometry,
      base = vertices.length / 3,
      m = part.matrixWorld,
      normal = new Matrix3().getNormalMatrix(m)
    const { position, normal: n } = geometry.attributes
    const material = part.material as MeshStandardMaterial
    if (!colours.has(material)) colours.set(material, reflectance(material))
    const colour = colours.get(material)!
    for (let j = 0; j < position.count; j++) {
      albedo.push(colour)
      vertices.push(...p.fromBufferAttribute(position, j).applyMatrix4(m).toArray())
      normals.push(...p.fromBufferAttribute(n, j).applyNormalMatrix(normal).toArray())
    }
    const idx = geometry.index
    let moving = false,
      retractable = false
    for (let node: typeof part.parent = part; node; node = node.parent) {
      moving ||= !!node.userData.crew
      retractable ||= !!node.userData.retractable
    }
    occupant[ends.length] = moving ? 1 : 0
    ends.push(base + position.count)
    if (retractable) continue
    const target = moving ? crew : fixed
    for (let j = 0; j < (idx?.count ?? position.count); j++) target.push(base + (idx ? idx.getX(j) : j))
  }
  const positions = new Float32BufferAttribute(vertices, 3)
  function build(indices: number[]) {
    const world = new BufferGeometry()
    world.setAttribute('position', positions)
    world.setIndex(indices)
    return new MeshBVH(world)
  }
  const cabin = build(fixed)
  const occupied = crew.length ? build(fixed.concat(crew)) : cabin
  const count = vertices.length / 3
  const bytes = new Uint8Array(count * transferStride)
  const blocked = new Vector3(),
    reflected = new Vector3(),
    source = new Vector3()
  const samples = Array.from({ length: 40 }, (_, i) => {
    const a = 2.39996323 * i,
      t = (i + 0.5) / 40
    return new Vector3(Math.sqrt(t) * Math.cos(a), Math.sqrt(t) * Math.sin(a), Math.sqrt(1 - t))
  })
  const ray = new Ray(),
    normal = new Vector3(),
    tangent = new Vector3(),
    other = new Vector3()
  let mesh = 0
  for (let i = 0; i < count; i++) {
    while (i >= ends[mesh]) mesh++
    if (reuse && reuse.changed.distanceToPoint(p.fromArray(vertices, 3 * i)) > reach + 0.002) {
      const start = reuse.offsets.get(parts[mesh])
      if (start !== undefined) {
        const src = start + (i - (ends[mesh - 1] ?? 0)) * transferStride
        bytes.set(reuse.base.subarray(src, src + transferStride), i * transferStride)
        continue
      }
    }
    const tree = occupant[mesh] ? occupied : cabin
    normal.fromArray(normals, 3 * i)
    tangent.set(0, 1, 0)
    if (Math.abs(normal.y) > 0.96) tangent.set(1, 0, 0)
    tangent.cross(normal).normalize()
    other.crossVectors(normal, tangent)
    ray.origin.fromArray(vertices, 3 * i).addScaledVector(normal, 0.0012)
    let sum = 0,
      energy = 0
    blocked.setScalar(0)
    reflected.setScalar(0)
    source.setScalar(0)
    for (const s of samples) {
      ray.direction.copy(normal).multiplyScalar(s.z).addScaledVector(tangent, s.x).addScaledVector(other, s.y)
      const hit = tree.raycastFirst(ray, DoubleSide, 0.0005, reach)
      if (!hit?.face) continue
      if (hit.distance <= 0.72) sum += Math.exp(-5.4 * hit.distance)
      // Project light arriving from a nearby surface onto the constant
      // and first angular moments. Rays are already cosine weighted.
      const weight = Math.exp(-0.65 * hit.distance)
      const colour = albedo[hit.face.a]
      const e = weight * (0.2126 * colour.x + 0.7152 * colour.y + 0.0722 * colour.z)
      const n = hit.face.normal
      blocked.addScaledVector(ray.direction, weight)
      reflected.addScaledVector(colour, weight)
      source.addScaledVector(n, n.dot(ray.direction) > 0 ? -e : e)
      energy += e
    }
    const offset = i * transferStride
    bytes[offset] = 255 - Math.round((169 * sum) / samples.length)
    // Keep the occluded vector, instead of a normalized bent normal, so
    // both the direction and solid angle of the obstruction survive.
    blocked.multiplyScalar(1 / samples.length)
    reflected.multiplyScalar(1 / samples.length)
    source.multiplyScalar(energy > 0 ? 1 / energy : 0)
    for (let c = 0; c < 3; c++) {
      bytes[offset + 1 + c] = 128 + Math.round(127 * blocked.getComponent(c))
      bytes[offset + 4 + c] = 128 + Math.round(127 * source.getComponent(c))
      bytes[offset + 7 + c] = Math.round(255 * Math.sqrt(Math.min(1, reflected.getComponent(c))))
    }
  }
  return bytes
}
