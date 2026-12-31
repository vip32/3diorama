// Run from the project root with node --import tsx. Builds the model from source and writes nothing.
//   node --import tsx .agents/skills/add-model/scripts/outline.mjs <id> [--step 0.5] [--z 0.06] [--node "PTB-490"]
// Prints the bounding box against the catalogue record, the camera anchors and a keel/crown outline
// by station. With --node it reports the vertical gap between that group and the rest of the model.
import assert from 'node:assert/strict'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Box3, DoubleSide, Raycaster, Vector3 } from 'three'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })
const { models } = await import('../../../../src/models.ts')

const [id, ...rest] = process.argv.slice(2)
const option = (name, fallback) => {
  const i = rest.indexOf('--' + name)
  return i < 0 ? fallback : rest[i + 1]
}
const model = models.find((m) => m.id === id)
assert(model, 'Expected one of ' + models.map((m) => m.id).join(', '))
// Lathed sections close at z = 0, where a ray can pass between the seam triangles.
const z = Number(option('z', 0.06))
const nodeName = option('node')
const step = Number(option('step', nodeName ? 0.25 : 0.5))

const root = (await model.load()).build()
root.updateMatrixWorld(true)
const round = (v) => v.toArray().map((n) => +n.toFixed(3))
const bounds = (object) => {
  const box = new Box3().setFromObject(object)
  return { min: round(box.min), max: round(box.max) }
}
const box = new Box3().setFromObject(root)
const size = box.getSize(new Vector3())
console.log(model.id, {
  span: +size.z.toFixed(3),
  recordSpan: model.span,
  length: +size.x.toFixed(3),
  recordLength: model.length,
  height: +size.y.toFixed(3),
  spanOk: Math.abs(size.z - model.span) < 0.01,
  lengthOk: Math.abs(size.x - model.length) < 0.05,
})

const anchors = ['Perspex hood', 'Pilot', 'Instrument panel', 'Hands on controls']
if (model.views.rearInstruments) anchors.push('Backseater', 'Rear instrument panel')
if (model.prop) anchors.push('Propeller', 'Spinner')
for (const name of anchors) {
  const node = root.getObjectByName(name)
  console.log(name.padEnd(22), node ? JSON.stringify(bounds(node)) : 'MISSING')
}

const focus = nodeName ? root.getObjectByName(nodeName) : undefined
assert(!nodeName || focus, 'No node named ' + nodeName)
const selected = new Set()
focus?.traverse((part) => part.isMesh && selected.add(part))
const meshes = []
root.traverse((part) => {
  if (!part.isMesh) return
  for (const material of [part.material].flat()) material.side = DoubleSide
  meshes.push(part)
})

const range = focus ? new Box3().setFromObject(focus) : box
if (focus) console.log(nodeName, JSON.stringify(bounds(focus)))
console.log(
  'Rays rise at z =',
  z,
  focus ? '· gap = clearance above ' + nodeName : '· keel and crown of every mesh',
)
const ray = new Raycaster()
const label = (hit) => hit.object.name || hit.object.parent?.name || '?'
for (let x = range.min.x + step / 2; x < range.max.x; x += step) {
  ray.set(new Vector3(x, box.min.y - 1, z), new Vector3(0, 1, 0))
  const hits = ray.intersectObjects(meshes, false).map((hit) => ({
    y: hit.point.y,
    mine: selected.has(hit.object),
    name: label(hit),
  }))
  const others = hits.filter((hit) => !hit.mine)
  const row = [x.toFixed(2).padStart(7)]
  if (!focus) {
    if (!others.length) continue
    row.push(
      'keel',
      others[0].y.toFixed(3),
      others[0].name,
      '· crown',
      others.at(-1).y.toFixed(3),
      others.at(-1).name,
    )
  } else {
    const own = hits.filter((hit) => hit.mine)
    if (!own.length) continue
    const low = own[0].y,
      top = own.at(-1).y
    const inside = others.filter((hit) => hit.y > low && hit.y < top)
    const above = others.find((hit) => hit.y >= top)
    row.push('top', top.toFixed(3))
    row.push(
      inside.length
        ? 'INTERSECTS ' + inside[0].name
        : 'gap ' + (above ? (above.y - top).toFixed(3) + ' ' + above.name : '-'),
    )
  }
  console.log(row.join(' '))
}
