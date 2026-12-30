import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import { Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { buildMig21 } from '../src/mig21'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

function image(obj: Mesh) {
  assert(obj.material instanceof MeshStandardMaterial && obj.material.map)
  const canvas = obj.material.map.image as HTMLCanvasElement
  return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
}

test('Fishbed-D has a tapered ventral fin, uncut wing bars and full-size 4228 stencils', () => {
  const root = buildMig21()
  root.position.set(0, 0, 0)
  root.updateMatrixWorld(true)
  const meshes = (name: string) => root.getObjectsByProperty('name', name) as Mesh[]
  const keels = meshes('Ventral fin')
  assert.equal(keels.length, 2)
  for (const mesh of keels) {
    const { position, uv } = mesh.geometry.attributes
    const rows = new Map<number, number[]>()
    for (let i = 0; i < position.count; i++) {
      const height = position.getY(i)
      if (!rows.has(height)) rows.set(height, [])
      rows.get(height)!.push(position.getX(i))
      assert(uv.getY(i) >= 0 && uv.getY(i) <= 1)
    }
    const chords = [...rows].sort(([a], [b]) => b - a).map(([, row]) => Math.max(...row) - Math.min(...row))
    assert.equal(chords.length, 17)
    assert(Math.abs(chords[0] - 2.88) < 0.001 && Math.abs(chords.at(-1)! - 0.15) < 0.001)
    assert(chords.every((x, i) => !i || x < chords[i - 1]))
  }
  const panels = meshes('Delta wing')
  assert.equal(panels.length, 4)
  for (const panel of panels) {
    const side = Math.sign(panel.geometry.attributes.position.getZ(0))
    const { width, height, data } = image(panel)
    // Trace the four yellow corners through each actual airfoil and UV map.
    for (const x of [8.98, 9.18])
      for (const z of [1.86, 3.1]) {
        const ray = new Raycaster(new Vector3(x, 1, side * z), new Vector3(0, -1, 0))
        const hit = ray.intersectObject(panel)[0]
        assert(hit?.uv, 'clipped national marking')
        const i = (Math.floor(hit.uv.x * width) + width * Math.floor(hit.uv.y * height)) * 4
        assert(data[i] > 185 && data[i + 1] > 135 && data[i + 2] < 110, 'lost yellow edge')
      }
  }
  const noses = new Set(meshes('Fuselage').map((m) => m.material))
  assert.equal(noses.size, 2)
  for (const material of noses) {
    const { width, height, data } = image(meshes('Fuselage').find((m) => m.material === material)!)
    const cols = []
    for (let i = 0; i < (width * 4) / 13.2; i++) {
      let red = 0
      for (let j = Math.floor((height * 1.49) / 3); j < (height * 1.95) / 3; j++) {
        const p = (j * width + i) * 4
        if (data[p] > 125 && data[p + 1] < 90 && data[p + 2] < 80) red++
      }
      if (red > 9) cols.push((i * 13.2) / width)
    }
    assert(Math.abs(cols[0] - 2.05) < 0.035 && Math.abs(cols.at(-1)! - 3.37) < 0.035)
  }
})
