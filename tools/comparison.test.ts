import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import { referencePass } from '../src/dev/comparison'
import { factory, type Settings } from '../src/settings'

function fixture() {
  const state = { ...factory.stuka }
  const canvas = { width: 800, height: 600 } as HTMLCanvasElement
  const camera = new PerspectiveCamera()
  const ctx = {
    canvas: { width: 0, height: 0 } as HTMLCanvasElement,
    drawImage(image: CanvasImageSource, x: number, y: number) {
      assert.equal(image, canvas)
      assert.deepEqual([x, y], [0, 0])
    },
  } as CanvasRenderingContext2D
  const renders: Settings[] = []
  let before = referencePass(state, ctx)
  return {
    state,
    canvas,
    camera,
    ctx,
    renders,
    draw(depth = 10, interactive = false, shadowsOnly = false) {
      before(canvas, camera, depth, interactive, (settings) => renders.push(settings), shadowsOnly)
    },
    reset() {
      before = referencePass(state, ctx)
    },
  }
}

test('Before keeps the saved look while following the live lens and aircraft pose', () => {
  const { state, draw, renders, reset } = fixture()
  const pose = { lens: 63, bank: 38, dive: 44 }
  Object.assign(state, pose, { time: 6, weather: 3, film: 'mono', exposure: 1 })
  const live = { ...state }
  draw()
  assert.deepEqual(renders, [{ ...factory.stuka, ...pose }])
  assert.deepEqual(state, live)

  // A new scene can reuse exactly the same camera as the previous one.
  reset()
  state.time = 17
  draw()
  assert.deepEqual(renders[1], live)
})

test('Before refreshes for camera, crop, focus and resolution changes but reuses a fixed view', () => {
  const { state, canvas, camera, ctx, draw, renders } = fixture()
  draw()
  state.weather = 3
  draw()
  assert.equal(renders.length, 1)
  camera.position.x += 1
  camera.updateMatrixWorld()
  draw()
  camera.setViewOffset(800, 600, 10, 0, 800, 600)
  draw()
  draw(5)
  draw(5, true)
  draw(5, false)
  canvas.width = 1200
  draw(5)
  assert.equal(renders.length, 7)
  assert.equal(ctx.canvas.width, canvas.width)
  assert.equal(ctx.canvas.height, canvas.height)
})

test('Shadows only refreshes both views without losing the saved shadow settings', () => {
  const { state, draw, renders } = fixture()
  draw()
  state.ambientOcclusion = 0
  draw(10, false, true)
  draw(10, false, true)
  draw()
  assert.equal(renders.length, 3)
  for (const saved of renders) assert.equal(saved.ambientOcclusion, factory.stuka.ambientOcclusion)
})
