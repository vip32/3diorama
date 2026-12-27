// Rebuild the static, metre-scale GLB without opening a browser.
import { Canvas, Path2D, createCanvas } from '@napi-rs/canvas'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { Box3, Vector3, Mesh, CanvasTexture, BufferGeometry } from 'three'
import { validateBytes } from 'gltf-validator'
import { writeFile, mkdir } from 'node:fs/promises'
import { skinMap, slopeScale } from '../src/skin'
import { models } from '../src/models'
import { rackName } from '../src/bf110Stores'
import { bakeOcclusion } from './occlusion'
import { applyOcclusion } from '../src/occlusion'
import assert from 'node:assert/strict'

// Canvas textures use the same metre-coordinate drawing code as the viewer.
Object.assign(globalThis, {
  Path2D,
  HTMLCanvasElement: Canvas,
  document: {
    createElement: () => {
      const canvas = createCanvas(1, 1)
      // The exporter uses the presence of 'data' to identify raw data textures.
      Object.defineProperty(canvas, 'data', { value: undefined })
      canvas.toBlob = (callback, type) =>
        callback(new Blob([new Uint8Array(canvas.toBuffer('image/jpeg', 96))], { type }))
      return canvas
    },
  },
  FileReader: class {
    result?: ArrayBuffer
    onloadend?: () => void
    async readAsArrayBuffer(blob: Blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend?.()
    }
  },
})
// Convert the height channel to a tangent-space normal map for portable
// glTF viewers. Texture V increases down the source canvas (flipY is false).
function surfaceNormals(bump: CanvasTexture) {
  const mask = bump.image as HTMLCanvasElement
  const slopes = skinMap(bump)?.image.data
  const { width: w, height: h } = mask
  const physical = mask.getContext('2d')!
  const packed = physical.getImageData(0, 0, w, h)
  const src = packed.data
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(w, h)
  const dst = image.data
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const dx =
        (slopes ? (slopes[i] - 128) / slopeScale : 0) +
        (src[x === 0 ? i : i - 4] - src[x === w - 1 ? i : i + 4]) / 615
      const dy =
        (slopes ? (slopes[i + 1] - 128) / slopeScale : 0) +
        (src[y === 0 ? i : i - 4 * w] - src[y === h - 1 ? i : i + 4 * w]) / 615
      if (slopes) src[i + 1] += slopes[i + 3] - 128
      // Give shallow slopes two more bits of precision through compression.
      const scale = 127.5 / Math.sqrt(0.0625 + dx * dx + dy * dy)
      dst[i] = 127.5 + scale * dx
      dst[i + 1] = 127.5 + scale * dy
      dst[i + 2] = 127.5 + scale * 0.25
      dst[i + 3] = 255
    }
  if (slopes) physical.putImageData(packed, 0, 0)
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.flipY = false
  texture.userData.mimeType = 'image/jpeg'
  return texture
}

// Include the tangent frame with the GLB to keep the engraved seams consistent
// in other renderers. UVs collapse to a point on the very ends of the wings.
function tangents(geometry: BufferGeometry) {
  geometry.computeTangents()
  const { tangent, normal } = geometry.attributes
  const n = new Vector3(),
    t = new Vector3()
  for (let i = 0; i < tangent.count; i++) {
    t.fromBufferAttribute(tangent, i)
    if (t.lengthSq() > 0.999) continue
    n.fromBufferAttribute(normal, i)
    t.set(0, 1, 0)
    if (Math.abs(n.y) > 0.9) t.set(1, 0, 0)
    t.cross(n).normalize()
    tangent.setXYZW(i, t.x, t.y, t.z, 1)
  }
}

const targets = models.filter((m) => !process.argv[2] || m.id === process.argv[2])
assert(targets.length, 'Unknown model')
for (const model of targets) {
  console.log('Building', model.name)
  const aircraft = model.build()
  const ao = bakeOcclusion(aircraft)
  if (model.id === 'bf110') {
    // All optional meshes come last. Store just the changed lighting bytes
    // of the shared airframe, indexed by a 24-bit offset into the main bake.
    const rack = aircraft.getObjectByName(rackName)!
    assert.equal(rack, aircraft.children.at(-1))
    aircraft.remove(rack)
    const clean = bakeOcclusion(aircraft)
    aircraft.add(rack)
    assert(clean.length < 2 ** 24 && clean.length < ao.length)
    const patch: number[] = []
    for (let i = 0; i < clean.length; i++) if (clean[i] !== ao[i]) patch.push(i * 256 + clean[i])
    await writeFile('assets/bf110-fornebu.bin', new Uint32Array(patch))
  }
  applyOcclusion(aircraft, ao, false)
  await writeFile('assets/' + model.occlusion, ao)
  aircraft.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return
    const material = mesh.material
    if (material.map) {
      material.map.userData.mimeType = 'image/jpeg'
      if (material.roughnessMap) material.roughnessMap.userData.mimeType = 'image/jpeg'
      if (material.bumpMap) {
        material.normalMap = surfaceNormals(material.bumpMap)
        material.normalScale.setScalar(0.25)
        material.bumpMap = null
        material.bumpScale = 1
      }
      if (material.normalMap) tangents(mesh.geometry)
    } else mesh.geometry.deleteAttribute('uv')
  })
  const size = new Box3().setFromObject(aircraft, true).getSize(new Vector3())
  assert(Math.abs(size.z - model.span) < 0.01, 'Span is out of range')
  assert(Math.abs(size.x - model.length) < 0.05, 'Length is out of range')
  const bytes = await new GLTFExporter().parseAsync(aircraft, { binary: true })
  const glb = new Uint8Array(bytes as ArrayBuffer)
  const report = await validateBytes(glb, { maxIssues: 0 })
  console.log({
    size,
    bytes: glb.length,
    triangles: report.info?.totalTriangleCount,
    errors: report.issues.numErrors,
    warnings: report.issues.numWarnings,
  })
  if (report.issues.numErrors || report.issues.numWarnings) {
    console.log(report.issues.messages)
    throw new Error('Invalid GLB')
  }
  await mkdir('models', { recursive: true })
  await writeFile('models/' + model.file + '.glb', glb)
}
