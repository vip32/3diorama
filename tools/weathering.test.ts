import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas, Path2D } from '@napi-rs/canvas'
import {
  Group,
  Mesh,
  MeshStandardMaterial,
  ShaderLib,
  type Texture,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { fuselage, wingSkin } from '../src/a1hPaint'
import { aircraftFinish, buildFinish } from '../src/finish'
import { workshop } from '../src/geometry'
import { cannonCover, sheet } from '../src/paint'
import { weatheringDefaults } from '../src/settings'
import { deposit, footTraffic, gunResidue } from '../src/weathering'

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } })

test('raised gun covers follow the wing paint on both sides without remapping other fittings', () => {
  const { oval, fairing } = workshop(new Group())
  const paint = new MeshStandardMaterial()
  const original = oval([0, 0, 0], [1, 1, 1], paint)
  const originalUV = original.geometry.attributes.uv.array.slice()
  for (const side of [1, -1]) {
    const cover = fairing([2.684, -0.247, side * 2.756], [0.336, 0.108, 0.096], paint, [2.02, 4.4, 7.3])
    const { position, uv } = cover.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = cover.position.x + position.getX(i) * cover.scale.x
      const z = cover.position.z + position.getZ(i) * cover.scale.z
      assert(Math.abs(uv.getX(i) * 4.4 + 2.02 - x) < 1e-6)
      assert(Math.abs(uv.getY(i) * 7.3 - Math.abs(z)) < 1e-6)
    }
  }
  assert.deepEqual(original.geometry.attributes.uv.array, originalUV)
})

test('gun residue darkens and dulls the opening, fades aft and preserves relief and metalness', () => {
  const paint = sheet(1.6, 0.6, 360)
  paint.rect('#909060', 0, 0, 1.6, 0.6)
  paint.metal.fillStyle = '#825d0d'
  paint.metal.fillRect(0, 0, 1.6, 0.6)
  gunResidue(paint, 1, 0.15, 0.3, 0.147, 0.92)
  function sample(ctx: CanvasRenderingContext2D, x: number, z: number) {
    const { width, height } = ctx.canvas
    return Array.from(
      ctx.getImageData(Math.floor((x * width) / 1.6), Math.floor((z * height) / 0.6), 1, 1).data,
    )
  }
  const front = sample(paint.c, 0.17, 0.3)
  const tail = sample(paint.c, 0.8, 0.3)
  assert(front[0] < tail[0] && tail[0] < 144)
  assert.deepEqual(sample(paint.c, 0.17, 0.06), [144, 144, 96, 255])
  assert.deepEqual(sample(paint.c, 1.4, 0.3), [144, 144, 96, 255])
  const [height, roughness, metal] = sample(paint.metal, 0.17, 0.3)
  assert.equal(height, 130)
  assert(roughness > 93)
  assert.equal(metal, 13)
})

// Run Three's material hook with the installed physical shader, without a WebGL context.
function mounted(material: MeshStandardMaterial) {
  const finish = aircraftFinish()
  finish.mount(new Group().add(new Mesh(undefined, material)))
  const shader = {
    ...ShaderLib.physical,
    uniforms: { ...ShaderLib.physical.uniforms },
  } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return { ...finish, uniforms: shader.uniforms }
}

function pixels(texture: Texture) {
  const canvas = texture.image as HTMLCanvasElement
  return canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
}

function at(image: { width: number; height: number; data: ArrayLike<number> }, x: number, y: number) {
  const start = 4 * (Math.floor(y * image.height) * image.width + Math.floor(x * image.width))
  return [0, 1, 2, 3].map((channel) => image.data[start + channel])
}

test('tracking weathering preserves the original Spitfire cannon paint and physical maps byte for byte', () => {
  const plain = buildFinish(false, () => cannonCover(1))
  const tracked = buildFinish(true, () => cannonCover(1))
  assert.deepEqual(pixels(tracked.map!).data, pixels(plain.map!).data)
  assert.deepEqual(pixels(tracked.roughnessMap!).data, pixels(plain.roughnessMap!).data)
  assert.equal(mounted(plain).uniforms.cleanPaint, undefined)
})

test('a clean finish retains the roundel and panel relief while removing soot and paint chips', () => {
  function markedSheet(weathered: boolean) {
    return buildFinish(true, () => {
      const p = sheet(1, 1, 200)
      p.rect('#909060', 0, 0, 1, 1)
      p.roundel(0.25, 0.3, 0.14, 'side')
      p.joint(0.1, 0.75, 0.9, 0.75)
      if (weathered) {
        gunResidue(p, 1, 0.25, 0.3, 0.08, 0.95)
        p.wear(0.24, 0.6, 8)
      }
      return p.finish()
    })
  }
  const stock = markedSheet(true)
  const { uniforms } = mounted(stock)
  const reference = mounted(markedSheet(false)).uniforms
  const clean = pixels(uniforms.cleanPaint.value)
  const surface = pixels(uniforms.cleanSurface.value)
  const worn = pixels(stock.roughnessMap!)
  assert.deepEqual(clean.data, pixels(reference.cleanPaint.value).data)
  assert.deepEqual(surface.data, pixels(reference.cleanSurface.value).data)
  const [red, green] = at(clean, 0.25, 0.3)
  assert(red > green * 2)
  assert(at(pixels(stock.map!), 0.25, 0.3)[0] < red / 2)
  assert(at(worn, 0.25, 0.3)[1] > at(surface, 0.25, 0.3)[1])
  assert(at(worn, 0.245, 0.6)[2] > at(surface, 0.245, 0.6)[2])
  assert(at(surface, 0.5, 0.75)[0] < at(surface, 0.5, 0.65)[0])
})

test('exhaust, guns, foot traffic and grime occupy independent channels in the deposit mask', () => {
  const material = buildFinish(true, () => {
    const p = sheet(1, 1, 200)
    p.rect('#909060', 0, 0, 1, 1)
    deposit(p, 1, [
      [0.1, 0.12, 0.06, 0.95],
      [0.4, 0.12, 0.06, 0.95],
    ])
    gunResidue(p, 1, 0.25, 0.35, 0.05, 0.9)
    footTraffic(p, 1, 0.1, 0.7, 0.5, 0.75)
    p.stain(0.9, 0.9, 0.055, 0.055, '#261910bb')
    return p.finish()
  })
  const mask = mounted(material).uniforms.deposits.value.image
  const locations = [
    [0.25, 0.12],
    [0.25, 0.35],
    [0.25, 0.7],
    [0.9, 0.9],
  ]
  for (const [channel, [x, y]] of locations.entries()) {
    const sample = at(mask, x, y)
    assert(sample[channel] > 0)
    assert.equal(
      sample.reduce((a, b) => a + b),
      sample[channel],
    )
  }
  assert.deepEqual(at(mask, 0.9, 0.12), [0, 0, 0, 0])
})

test('the Skyraider lower exhaust crosses the wing joint and only wraps under the lip', () => {
  for (const side of [-1, 1]) {
    const mask = (build: () => MeshStandardMaterial) =>
      mounted(buildFinish(true, build)).uniforms.deposits.value.image
    const body = mask(() => fuselage(side))
    const upper = mask(() => wingSkin(side, true))
    const lower = mask(() => wingSkin(side, false))
    // Compare the soot channel on the two UV sheets at the same physical seams.
    for (const [x, v, z] of [
      [2.75, 2.045, 0.68],
      [3.25, 1.85, 0.735],
      [4, 1.857, 0.748],
    ]) {
      const u = (x - 2.36) / 3.84
      const hull = at(body, x / 12, v / 3.38)[0]
      const root = at(upper, u, z / 7.66)[0]
      assert(root > 100 && Math.abs(root - hull) < 40, 'Soot discontinuity at station ' + x)
      assert(at(upper, u, (z + 0.1) / 7.66)[0] > 0)
      assert.equal(at(upper, u, (z + 0.6) / 7.66)[0], 0)
      assert.equal(at(lower, u, z / 7.66)[0], 0)
    }
    const lip = (2.602 - 2.36) / 3.84
    const underneath = at(lower, lip, 0.62 / 7.66)[0]
    assert(underneath > 0 && Math.abs(underneath - at(upper, lip, 0.62 / 7.66)[0]) < 15)
  }
})

test('the master scales every effect on the already mounted material and restores neutral values', () => {
  const material = buildFinish(true, () => sheet(1, 1, 64).finish())
  const { update, uniforms } = mounted(material)
  const levels = () => [uniforms.wearLevel.value, ...uniforms.localLevels.value.toArray()]
  assert.deepEqual(levels(), [1, 1, 1, 1, 1])
  const settings = {
    weathering: 0.5,
    paintWear: 2,
    exhaustSoot: 1.5,
    gunResidue: 1,
    walkwayWear: 0.5,
    grime: 0.25,
  }
  update(settings)
  assert.deepEqual(levels(), [1, 0.75, 0.5, 0.25, 0.125])
  update({ ...settings, weathering: 0 })
  assert.deepEqual(levels(), [0, 0, 0, 0, 0])
  update(weatheringDefaults)
  assert.deepEqual(levels(), [1, 1, 1, 1, 1])
})
