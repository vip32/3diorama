import * as T from 'three'
import type { CrewAppearance } from './crew'

const { smoothstep, lerp } = T.MathUtils

// The CC0 atlas runs from forehead to chin along U. Distances below are
// texels from the bridge at V=334, with each pupil at (213,334 +/- 70).
function patch(u: number, v: number) {
  const falloff = Math.max(0, 1 - u * u - v * v)
  return falloff * falloff
}

export function complexion(
  skin: T.MeshStandardMaterial,
  ctx: CanvasRenderingContext2D,
  rgb: Uint8Array,
  identity: number,
  person: { arch: number; brow: string; hairs: number; stubble: number },
) {
  const { width, height } = ctx.canvas
  const relief = document.createElement('canvas')
  relief.width = width
  relief.height = height
  const physical = relief.getContext('2d')!
  const pixels = ctx.createImageData(width, height)
  const surface = physical.createImageData(width, height)
  const masks = new Uint8ClampedArray(width * height * 4)
  let seed = 1340 + identity
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grain = Float32Array.from({ length: 128 * 128 }, random)
  function noise(x: number, y: number, size: number) {
    const u = x / size,
      v = y / size
    const a = Math.floor(u),
      b = Math.floor(v)
    const i = b * 128 + a
    const dx = smoothstep(u - a, 0, 1)
    return lerp(
      lerp(grain[i], grain[i + 1], dx),
      lerp(grain[i + 128], grain[i + 129], dx),
      smoothstep(v - b, 0, 1),
    )
  }

  // Register the pigment, pore relief and oil response on the same texel.
  // Cache the slow masks once; dragging sliders never rebuilds the noise.
  for (let y = 0, i = 0, j = 0; y < height; y++) {
    const d = Math.abs(y - 334)
    for (let x = 0; x < width; x++, i += 3, j += 4) {
      const cheek = patch((x - 265) / 76, (d - 96) / 85)
      const nose = patch((x - 257) / 89, d / 51)
      const brow = patch((x - 153) / 73, d / 156)
      const lips = patch((x - 357) / 37, d / 57)
      const socket = patch((x - 210) / 43, (d - 70) / 58)
      const dust = noise(x, y, 6)
      const streak = noise(x + 12 * dust, y + x * 0.47 + 6 * dust, 34)
      const speck = random()
      const beard =
        smoothstep(x + d * 0.37 + 15 * dust, 314, 411) *
        smoothstep(((x - 353) * 1.6) ** 2 + d * d, 53 ** 2, 73 ** 2) *
        (1 - smoothstep(d, 163, 237)) *
        (1 - smoothstep(x, 452, 530))
      const moustache = patch((x - 325) / 19, d / 66)
      const hair = beard + 0.69 * moustache
      const stubble = hair * (person.stubble + 9 * streak + (speck < 0.19 ? 37 : 0))
      const pore = (speck - 0.5) * (1 + cheek * 0.52 + nose * 0.42)
      const tone = 8 * pore - 11 * socket
      for (let c = 0; c < 3; c++) {
        if (x) rgb[i + c] += rgb[i + c - 3]
        pixels.data[j + c] = rgb[i + c] + tone - stubble * (1 - 0.27 * c) - (c ? 6 * cheek : 0)
      }
      pixels.data[j + 3] = 255
      surface.data[j] = 127 + 29 * pore + 12 * (dust - 0.5) - 0.2 * stubble
      surface.data[j + 1] = 153 + 11 * hair + 21 * pore - 15 * brow - 19 * nose - 36 * lips
      surface.data[j + 2] = surface.data[j + 3] = 255
      // Under-eye hollows, perspiration, patchy dirt and age pigmentation.
      masks[j] = 202 * patch((x - 235) / 30, (d - 68) / 55) + 72 * socket
      masks[j + 1] = (56 + 117 * brow + 151 * nose + 113 * cheek + 78 * streak) * (0.76 + 0.46 * speck)
      masks[j + 2] =
        (0.25 + cheek + 0.54 * hair + 0.36 * brow) *
        smoothstep(streak * 0.56 + dust * 0.34 + speck * 0.22, 0.44, 0.94) *
        205
      masks[j + 3] = (cheek + brow + 0.18) * smoothstep(dust, 0.52, 0.98) * 97
    }
  }
  ctx.putImageData(pixels, 0, 0)
  // Sparse short hairs grow down and out from the upper lip to the jaw.
  ctx.strokeStyle = person.brow
  ctx.lineCap = 'round'
  for (let i = 0; i < 1900; i++) {
    const x = 306 + random() * 137,
      y = 334 + (random() - 0.5) * 310
    const d = Math.abs(y - 334)
    const density = smoothstep(x + d * 0.4, 340, 400) + 0.64 * patch((x - 324) / 18, d / 57)
    if (density < 0.1 || ((x - 356) * 1.6) ** 2 + d * d < 44 ** 2) continue
    ctx.lineWidth = 0.4 + 0.35 * random()
    ctx.globalAlpha = density * (0.15 + 0.27 * random())
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.5 + 1.6 * random(), y + 0.008 * (y - 334) + random() - 0.5)
    ctx.stroke()
  }
  for (const side of [-1, 1]) {
    const lift = (identity % 4) * 0.9 + side * 1.7
    ctx.strokeStyle = person.brow
    ctx.lineCap = 'round'
    for (let i = 0; i < person.hairs; i++) {
      const t = random()
      const a = 26 + 84 * t
      const x =
        182 - lift - person.arch * Math.sin(t * Math.PI) + 4 * t * t + (random() + random() - 1) * (9 - 5 * t)
      const y = 334 + side * a
      ctx.lineWidth = 0.26 + random() * 0.58
      ctx.globalAlpha = 0.13 + random() * 0.39
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x - 3 + 5 * t, y + 5 * side, x - 6 + 11 * t, y + side * (4 + random() * 11))
      ctx.stroke()
    }
  }

  const base = ctx.getImageData(0, 0, width, height).data
  const dry = Uint8Array.from({ length: width * height }, (_, i) => surface.data[i * 4 + 1])
  const map = new T.CanvasTexture(ctx.canvas)
  const packed = new T.CanvasTexture(relief)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = packed.flipY = false
  map.anisotropy = packed.anisotropy = 4
  skin.map = map
  skin.roughnessMap = skin.metalnessMap = skin.bumpMap = packed
  skin.roughness = 1
  skin.bumpScale = 0.31
  skin.defines = { ...skin.defines, CREW_SKIN: 1 }

  // Put folds in the pigment and height channels, never painted highlights.
  // The atlas deforms with the mesh, including the infraorbital rim.
  function folds(age: number, fatigue: number, focus: number, squint: number, fitted: boolean) {
    function crease(depth: number, x: number, y: number, cx: number, cy: number, ex: number, ey: number) {
      if (depth <= 0) return
      const path = new Path2D()
      path.moveTo(x, y)
      path.quadraticCurveTo(cx, cy, ex, ey)
      for (const sheet of [ctx, physical]) {
        const dye = sheet === ctx ? '#4b2018' : '#2098ff'
        const fade = sheet.createLinearGradient(x, y, ex, ey)
        fade.addColorStop(0, dye + '00')
        fade.addColorStop(0.26, dye + 'ba')
        fade.addColorStop(0.52, dye)
        fade.addColorStop(0.74, dye + 'a0')
        fade.addColorStop(1, dye + '00')
        sheet.strokeStyle = fade
        sheet.globalAlpha = depth * (sheet === ctx ? 0.11 : 0.18)
        sheet.lineWidth = 3.2
        sheet.stroke(path)
        sheet.globalAlpha = depth * (sheet === ctx ? 0.18 : 0.43)
        sheet.lineWidth = 1.05
        sheet.stroke(path)
      }
    }
    for (const sheet of [ctx, physical]) {
      sheet.save()
      sheet.lineCap = 'round'
    }
    for (const side of [-1, 1]) {
      const shift = side * ((identity % 4) + 1) * 0.45
      for (const sheet of [ctx, physical]) {
        sheet.save()
        sheet.translate(shift, 334)
        sheet.scale(1, side)
      }
      if (fitted) {
        // Contact flush follows each half of the seal. The atlas samples at
        // y=-16, -32 and -60 mm project to U=226, 268 and 318 respectively.
        const seal = new Path2D()
        seal.moveTo(221, 0)
        seal.quadraticCurveTo(219, 31, 241, 49)
        seal.bezierCurveTo(268, 73, 267, 121, 299, 144)
        seal.quadraticCurveTo(324, 161, 370, 165)
        for (const sheet of [ctx, physical]) {
          sheet.strokeStyle = sheet === ctx ? '#7b2c25' : '#4379ff'
          for (const width of [19, 11, 5]) {
            sheet.lineWidth = width
            sheet.globalAlpha = sheet === ctx ? 0.055 : 0.08
            sheet.stroke(seal)
          }
        }
      }
      crease(0.1 + 0.52 * age, 293, 33, 315, 57, 364, 63)
      crease(0.11 + 0.26 * age + 0.37 * fatigue + 0.22 * squint, 228, 41, 251, 68, 227, 98)
      crease(0.24 * age + 0.29 * fatigue + 0.23 * squint, 238, 49, 247, 62, 236, 90)
      crease(0.15 + 0.3 * age + 0.47 * focus, 194, 8, 178, 7, 166, 19)
      crease(0.34 * age + 0.43 * focus, 192, 15, 184, 11, 176, 21)
      for (let j = 0; j < 4; j++) {
        const flare = (j - 1.1) * 9
        crease(
          0.48 * age + 0.38 * squint + 0.11 * focus,
          213 + j * 3,
          98,
          211 + flare * 0.45,
          110,
          210 + flare,
          130 - j * 1.7,
        )
      }
      for (const sheet of [ctx, physical]) sheet.restore()
    }
    for (let i = 0; i < 3; i++) {
      const x = 134 + i * 10
      crease(0.4 * age + 0.15 * focus, x, 261 + i * 7, x + 8 - i * 3, 345, x - 5 + i * 2, 407 - i * 6)
    }
    for (const sheet of [ctx, physical]) sheet.restore()
  }

  let previous = ''
  return (look: CrewAppearance, focus: number, squint: number, fitted = false) => {
    const { age, fatigue, grime, perspiration } = look
    const key = [age, fatigue, grime, perspiration, focus, squint, fitted].join('/')
    if (key === previous) return
    previous = key
    const mature = (age - 18) / 37
    const pigment = pixels.data,
      finish = surface.data
    for (let i = 0; i < base.length; i += 4) {
      const tired = (fatigue * masks[i]) / 255
      const wet = (perspiration * masks[i + 1]) / 255
      const dirt = (grime * masks[i + 2]) / 255
      const weathered = (mature * masks[i + 3]) / 255
      pigment[i] = base[i] * (1 - 0.2 * tired - 0.5 * dirt - 0.24 * weathered)
      pigment[i + 1] = base[i + 1] * (1 - 0.33 * tired - 0.47 * dirt - 0.34 * weathered)
      pigment[i + 2] = base[i + 2] * (1 - 0.24 * tired - 0.48 * dirt - 0.4 * weathered)
      finish[i + 1] = dry[i / 4] - wet * 82 + dirt * 32 + mature * 8
    }
    ctx.putImageData(pixels, 0, 0)
    physical.putImageData(surface, 0, 0)
    folds(mature, fatigue, focus, squint, fitted)
    map.needsUpdate = packed.needsUpdate = true
  }
}
