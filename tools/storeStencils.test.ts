import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import {
  DoubleSide,
  Group,
  type BufferGeometry,
  type Mesh,
  type MeshStandardMaterial,
  Ray,
  Vector3,
} from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { stores } from '../src/f105dStores'
import { stores as skyraiderStores } from '../src/a1h'
import { outerStations } from '../src/a1hShape'
import { sidewinders } from '../src/f8eStores'
import { externalStores as freedomStores } from '../src/f5aStores'
import { externalStores as phantomStores } from '../src/phantomDetails'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

// Compare the actual printed pixels as seen from outside the two cheeks.
// Mirroring the camera also reverses its horizontal axis. A cylindrical
// unwrap alone cannot tell whether a line of type reads the right way up.
test('store stencils read in the same orientation on both faces', () => {
  for (const [build, name, x, y, z, width] of [
    [phantomStores, 'M117 · released', -1.04 + (0.805 * 2.127) / 2.18, 0.073, 0, 0.3],
    [freedomStores, 'Napalm canister', 7.617 + 0.983, -0.671, 2.908, 0.09],
    [sidewinders, 'AIM-9D Sidewinder', 0.713, 0.005, 0, 0.131],
    [skyraiderStores, '500 lb GP bomb', 3.733 - 1.034 + 1.168, -0.986, outerStations[0], 0.421],
    [stores, 'M117 · 750 lb', 0.658 - 1.024, 0.01, 0, 0.215],
  ] as const) {
    const root = new Group()
    build(root)
    const casing = root.getObjectByName(name)!.children[0] as Mesh<BufferGeometry, MeshStandardMaterial>
    const surface = new MeshBVH(casing.geometry.clone())
    const image = casing.material.map!.image as HTMLCanvasElement
    const pixels = image.getContext('2d')!.getImageData(0, 0, image.width, image.height).data
    function sample(side: number) {
      // The Sidewinder's second stencil is slightly higher on its case.
      const centre = y + (side < 0 && name === 'AIM-9D Sidewinder' ? 0.016 : 0)
      const ray = new Ray(new Vector3(), new Vector3(0, 0, -side))
      return Array.from({ length: 24 }, (_, j) =>
        Array.from({ length: 44 }, (_, i) => {
          ray.origin.set(
            x + (((i - 21.5) * width) / 44) * side,
            centre - ((j - 11.5) * width) / 44,
            z + 0.4 * side,
          )
          const uv = surface.raycastFirst(ray, DoubleSide)!.uv!
          return pixels[
            (Math.floor(uv.y * image.height) * image.width + Math.floor(uv.x * image.width)) * 4 + 1
          ]
        }),
      )
    }
    const a = sample(1),
      b = sample(-1)
    const difference = (flipX: boolean, flipY: boolean) => {
      let sum = 0
      for (let j = 0; j < 24; j++)
        for (let i = 0; i < 44; i++) sum += Math.abs(a[j][i] - b[flipY ? 23 - j : j][flipX ? 43 - i : i])
      return sum
    }
    const correct = difference(false, false)
    const reversed = Math.min(difference(true, false), difference(false, true), difference(true, true))
    assert(correct < reversed * 0.75, name + ' ' + correct + ' vs ' + reversed)
  }
})
