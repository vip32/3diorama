// Run from the project root with node --import tsx. Never rewrites the model or bake.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateBytes } from 'gltf-validator'
import { transferStride } from '../../../../src/occlusion.ts'
import { models } from '../../../../src/models.ts'

const ids = process.argv.slice(2)
const selected = ids.length
  ? ids.map((id) => {
      const model = models.find((m) => m.id === id)
      assert(model, 'Expected one of ' + models.map((m) => m.id).join(', '))
      return model
    })
  : models

for (const model of selected) {
  const bytes = readFileSync('models/' + model.file + '.glb')
  const { info, issues } = await validateBytes(new Uint8Array(bytes), { maxIssues: 0 })
  if (issues.numErrors || issues.numWarnings) {
    const problems = issues.messages.filter((m) => m.severity <= 1).slice(0, 12)
    throw Error(model.id + ' ' + JSON.stringify(problems))
  }
  const end = 20 + bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.toString('utf8', 20, end))
  const ao = readFileSync('assets/' + model.occlusion)
  const names = new Set()
  let offset = 0

  // The Three.js exporter writes baked greyscale on each opaque vertex.
  // Read scene instances in traversal order, including repeated mesh references.
  function visit(index) {
    const node = gltf.nodes[index]
    names.add(node.name)
    for (const primitive of gltf.meshes[node.mesh]?.primitives ?? []) {
      if (gltf.materials[primitive.material]?.alphaMode === 'BLEND') continue
      const color = gltf.accessors[primitive.attributes.COLOR_0]
      assert(
        color?.componentType === 5121 && color.normalized && color.type === 'VEC3',
        model.id + ' expected normalized RGB bytes on node ' + index,
      )
      const view = gltf.bufferViews[color.bufferView]
      const start = end + 8 + (view.byteOffset ?? 0) + (color.byteOffset ?? 0)
      for (let j = 0; j < color.count; j++, offset++) {
        const pos = start + j * (view.byteStride ?? 3)
        if (
          bytes[pos] !== ao[offset * transferStride] ||
          bytes[pos + 1] !== ao[offset * transferStride] ||
          bytes[pos + 2] !== ao[offset * transferStride]
        )
          throw Error(model.id + ' mismatched occlusion at vertex ' + offset + ', node ' + index)
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  for (const node of gltf.scenes[gltf.scene ?? 0].nodes) visit(node)
  assert.equal(offset * transferStride, ao.length, model.id + ' bake length')
  const anchors = []
  if (model.views.cockpit) anchors.push('Perspex hood')
  if (model.views.pilot) anchors.push('Pilot')
  if (model.views.instruments) anchors.push('Instrument panel', 'Hands on controls')
  if (model.views.rearInstruments) anchors.push('Backseater', 'Rear instrument panel')
  if (model.prop) anchors.push('Propeller', 'Spinner')
  for (const name of anchors) assert(names.has(name), model.id + ' missing ' + name)
  console.log(model.id, {
    bytes: bytes.length,
    triangles: info?.totalTriangleCount,
    meshes: gltf.meshes.length,
    materials: gltf.materials.length,
    images: gltf.images?.length ?? 0,
    matchedAO: offset,
  })
}
