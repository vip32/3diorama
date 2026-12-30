import { skin } from './skin'
import { finishLayers } from './finish'
import { wingFront } from './wing'
import { deposit, footTraffic, gunResidue, runback } from './weathering'
import * as T from 'three'

// Orthographic paint coordinates in metres. One pixel is roughly 2 mm on the airframe.
export const green = '#474c36',
  grey = '#5a6971',
  belly = '#a8b2b1',
  sky = '#c8d2b7'
const red = '#b73b2b',
  blue = '#172949',
  chalk = '#edece0',
  yellow = '#f1b729'
function randomStream(n: number) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function sheet(width: number, height: number, scale: number, seed = 1943) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const { surface, layer, attach } = finishLayers()
  const c = surface(canvas)
  const random = randomStream(seed)
  c.scale(canvas.width / width, canvas.height / height)
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function disk(color: string, x: number, y: number, r: number) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function path(color: string, d: string) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function line(color: string, x: number, y: number, u: number, v: number, t = 0.003) {
    c.strokeStyle = color
    c.lineWidth = t
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  // RGB stores physical relief, roughness and exposed metal respectively.
  // Camo boundaries and the painted insignia are flush with the surrounding sheet.
  const mask = document.createElement('canvas')
  mask.width = Math.round(width * scale * 0.67)
  mask.height = Math.round(height * scale * 0.67)
  const profile = skin(width, height, mask.width, mask.height, seed)
  const metal = surface(mask)
  metal.scale(mask.width / width, mask.height / height)
  metal.fillStyle = '#825d0d'
  metal.fillRect(0, 0, width, height)
  const mottling = randomStream(seed)
  for (let i = 0; i < width * height * 60; i++) {
    const x = mottling() * width,
      y = mottling() * height
    metal.save()
    metal.translate(x, y)
    metal.scale(0.018 + mottling() ** 2 * 0.46, 0.016 + mottling() * 0.094)
    const gradient = metal.createRadialGradient(0, 0, 0.05, 0, 0, 1)
    const col = mottling() < 0.5 ? '#8c790c' : '#785019'
    gradient.addColorStop(0, col + '69')
    gradient.addColorStop(1, col + '00')
    metal.fillStyle = gradient
    metal.fillRect(-1, -1, 2, 2)
    metal.restore()
  }
  function relief(color: string, x: number, y: number, u: number, v: number, t: number) {
    metal.strokeStyle = color
    metal.lineWidth = t
    metal.beginPath()
    metal.moveTo(x, y)
    metal.lineTo(u, v)
    metal.stroke()
  }
  // Minute wear is concentrated where covers come off and boots scrape paint.
  function wear(x: number, y: number, size: number = 1) {
    layer('paintWear', () => {
      const l = (0.003 + mottling() ** 2 * 0.02) * size
      const a = mottling() * 1.7 - 0.85
      const t = (0.0007 + mottling() * 0.0027) * size
      line('#231c18a1', x, y + t, x + l, y + a * l + t, t * 1.5)
      line(mottling() > 0.3 ? '#aea999bd' : '#d6d2bae0', x, y, x + l, y + a * l, t)
      relief('#6958cf', x, y, x + l, y + a * l, t * 1.5)
    })
  }
  function rivets(x: number, y: number, u: number, v: number, pitch = 0.038, r = 0.004) {
    const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / pitch))
    for (let i = 0; i <= n; i++) {
      const px = x + ((u - x) * i) / n,
        py = y + ((v - y) * i) / n
      profile.fastener(px, py, r)
      metal.fillStyle = '#428e37'
      metal.beginPath()
      metal.arc(px, py, r * 1.32, 0, 2 * Math.PI)
      metal.fill()
      metal.fillStyle = '#ae6269'
      metal.beginPath()
      metal.arc(px, py, r * 0.68, 0, 2 * Math.PI)
      metal.fill()
      if (r > 0.009 || mottling() > 0.984) wear(px, py, r > 0.009 ? 0.92 : 0.45)
      disk('#fff8e945', px + 0.001, py + 0.002, r * 1.14)
      disk('#191d219d', px, py, r)
      disk('#afb1a7ad', px, py, r * 0.52)
    }
  }
  function joint(x: number, y: number, u: number, v: number, t = 0.0035) {
    const dx = Math.abs(v - y) > Math.abs(u - x) ? 0.012 : 0,
      dy = dx ? 0 : 0.012
    // A very shallow depression to either side of the rivet line.
    relief('#65942b2c', x, y, u, v, 0.072)
    relief('#56842654', x, y, u, v, 0.021)
    relief('#439432', x, y, u, v, t * 1.4)
    relief('#9b6b32', x + dx * 0.35, y + dy * 0.35, u + dx * 0.35, v + dy * 0.35, 0.0028)
    for (let i = 0; i < Math.hypot(u - x, v - y) * 3; i++) {
      const f = mottling()
      wear(x + (u - x) * f, y + (v - y) * f, 0.36 + mottling() * 0.59)
    }
    line('#11171924', x, y, u, v, t * 3.1)
    line('#ece7d97a', x + dx * 0.23, y + dy * 0.23, u + dx * 0.23, v + dy * 0.23, t * 0.79)
    line('#1518148c', x, y, u, v, t)
    if (t < 0.009) rivets(x - dx, y - dy, u - dx, v - dy)
  }
  function panel(x: number, y: number, w: number, h: number, r = 0.02) {
    c.beginPath()
    profile.cover(x, y, w, h)
    c.roundRect(x, y, w, h, r)
    metal.beginPath()
    metal.roundRect(x, y, w, h, r)
    metal.lineWidth = 0.006
    metal.strokeStyle = '#368f32'
    metal.stroke()
    metal.fillStyle = mottling() > 0.5 ? '#91773890' : '#817c3270'
    metal.fill()
    c.lineWidth = 0.0045
    c.strokeStyle = '#14171ca9'
    c.stroke()
    c.fillStyle = random() > 0.5 ? '#20231d1e' : '#fffcf10d'
    c.fill()
    rivets(x + 0.017, y + 0.014, x + w - 0.017, y + 0.014, 0.068, 0.005)
    rivets(x + 0.017, y + h - 0.014, x + w - 0.017, y + h - 0.014, 0.068, 0.005)
  }
  function text(str: string, x: number, y: number, size: number, color = '#171917', sx = 1, flip = false) {
    c.save()
    c.translate(x, y)
    c.scale(flip ? -sx : sx, 1)
    c.font = 'bold 100px Arial, sans-serif'
    c.fillStyle = color
    c.textAlign = 'center'
    c.scale(size / 72, size / 72)
    c.fillText(str, 0, 0)
    c.restore()
  }
  function roundel(x: number, y: number, r: number, type: 'top' | 'bottom' | 'side') {
    if (type === 'side') disk(yellow, x, y, r * 1.13)
    disk(blue, x, y, r)
    metal.fillStyle = '#80711164'
    metal.beginPath()
    metal.arc(x, y, r, 0, Math.PI * 2)
    metal.fill()
    if (type !== 'top') disk(chalk, x, y, r * 0.54)
    disk(red, x, y, r * (type === 'top' ? 0.404 : 0.426))
  }
  function stain(x: number, y: number, w: number, h: number, color: string) {
    layer('grime', () => {
      c.save()
      c.translate(x, y)
      c.scale(w, h)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    })
  }
  function finish(oxidation = 1) {
    layer('paintWear', () => {
      // Layer patches of oxidised paint, fastener wear and fine film grain.
      for (let i = 0; i < width * height * 13 * oxidation; i++)
        stain(
          random() * width,
          random() * height,
          0.025 + random() * 0.42,
          0.015 + random() * 0.2,
          random() > 0.5 ? '#17140720' : '#d6caaa18',
        )
      for (let i = 0; i < width * height * 38; i++) {
        const x = random() * width,
          y = random() * height
        rect(
          random() > 0.54 ? '#dfdbcb72' : '#16110978',
          x,
          y,
          0.002 + random() * 0.012,
          0.001 + random() * 0.003,
        )
      }
      // Subtle variations along the airflow break up long uninterrupted highlights.
      for (let i = 0; i < width * height * 21; i++) {
        const x = random() * width,
          y = random() * height
        const length = 0.05 + random() ** 3 * 0.47
        const thickness = 0.001 + random() ** 3 * 0.012
        const angle = (random() - 0.5) * 0.043
        line(random() > 0.5 ? '#bdb5951d' : '#140e0b21', x, y, x + length, y + angle * length, thickness)
        relief(random() > 0.5 ? '#86682743' : '#76b41f44', x, y, x + length, y + angle * length, thickness)
      }
    })
    const grain = document.createElement('canvas')
    grain.width = grain.height = 512
    const ctx = grain.getContext('2d')!,
      data = ctx.createImageData(512, 512)
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = data.data[i + 1] = data.data[i + 2] = random() > 0.5 ? 0 : 255
      data.data[i + 3] = random() * 13
    }
    ctx.putImageData(data, 0, 0)
    c.resetTransform()
    c.globalCompositeOperation = 'overlay'
    c.fillStyle = c.createPattern(grain, 'repeat')!
    c.fillRect(0, 0, canvas.width, canvas.height)
    metal.resetTransform()
    metal.globalCompositeOperation = 'overlay'
    metal.fillStyle = metal.createPattern(grain, 'repeat')!
    metal.fillRect(0, 0, mask.width, mask.height)
    const physical = new T.CanvasTexture(mask)
    physical.flipY = false
    physical.anisotropy = 4
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.flipY = false
    map.anisotropy = 8
    profile.attach(physical)
    attach(map, physical)
    return new T.MeshPhysicalMaterial({
      clearcoat: 0.18,
      clearcoatRoughness: 0.261,
      map,
      bumpMap: physical,
      bumpScale: 0.174,
      roughnessMap: physical,
      metalnessMap: physical,
      roughness: 1,
      metalness: 1,
      side: T.DoubleSide,
    })
  }
  return {
    c,
    profile,
    metal,
    layer,
    wear,
    random,
    rect,
    disk,
    path,
    line,
    rivets,
    joint,
    panel,
    text,
    roundel,
    stain,
    finish,
  }
}

// Both stack meshes run from the engine at U=0 to the outlet at U=1.
// The lip carries a layer of carbon over heat-discoloured steel.
export function exhaustSteel() {
  const height = 0.36 * 6
  const p = sheet(0.18, height, 540)
  const heat = p.c.createLinearGradient(0, 0, 0.18, 0)
  heat.addColorStop(0, '#423f39')
  heat.addColorStop(0.32, '#786151')
  heat.addColorStop(0.61, '#65564c')
  heat.addColorStop(0.83, '#464345')
  heat.addColorStop(1, '#222220')
  p.c.fillStyle = heat
  p.c.fillRect(0, 0, 0.18, height)
  p.layer('exhaustSoot', () => {
    for (let i = 0; i < 5880; i++) {
      const x = p.random() * 0.18,
        y = p.random() * height
      p.stain(
        x,
        y,
        0.001 + p.random() ** 3 * 0.032,
        0.001 + p.random() * 0.008,
        i % 3 ? '#21191540' : '#c7a58242',
      )
    }
  })
  p.metal.fillStyle = '#82a15c'
  p.metal.fillRect(0, 0, 0.18, height)
  const m = p.finish()
  m.clearcoat = 0
  return m
}

// Each outlet uses a different strip of the same steel texture.
export function stackUV(geometry: T.BufferGeometry, index: number, side: number) {
  const uv = geometry.attributes.uv
  const strip = side > 0 ? index : 5 - index
  for (let i = 0; i < uv.count; i++) uv.setY(i, (strip + uv.getY(i)) / 6)
}

// Unwrap the tapered Spitfire cannon cover around its axis. A carbon ring
// at the opening trails off along the cover, with grime at the rear collar.
export function cannonCover(side: number) {
  const p = sheet(1.012, 0.4, 560, 618 + side)
  p.rect('#626f74', 0, 0, 1.012, 0.4)
  p.layer('gunResidue', () => {
    const stain = p.c.createLinearGradient(0, 0, 1.012, 0)
    stain.addColorStop(0, '#181718eb')
    stain.addColorStop(0.063, '#29251e8f')
    stain.addColorStop(0.32, '#42393126')
    stain.addColorStop(0.72, '#42393100')
    stain.addColorStop(1, '#27252165')
    p.c.fillStyle = stain
    p.c.fillRect(0, 0, 1.012, 0.4)
    for (let j = 0; j < 140; j++) {
      const x = p.random() ** 3 * 0.67
      p.stain(x, p.random() * 0.4, 0.04 + p.random() * 0.19, 0.002 + p.random() * 0.024, '#291c122b')
    }
  })
  for (let j = 0; j < 65; j++) p.wear(0.89 + p.random() * 0.025, p.random() * 0.4, 0.39)
  const m = p.finish()
  m.clearcoat = 0.07
  return m
}

// The Spitfire's exhaust is well above the wing. A separate narrow band
// of grime follows the curved fillet, in both the body and wing drawings.
function fillet(p: ReturnType<typeof sheet>, side: number, wing: boolean) {
  const joint = [
    [2.12, 2.064, 0.358, 0],
    [2.4, 1.899, 0.421, 0.25],
    [2.7, 1.84, 0.437, 0.33],
    [3.1, 1.815, 0.447, 0.39],
    [3.8, 1.851, 0.436, 0.4],
    [4.4, 1.949, 0.398, 0.32],
    [4.7, 2.04, 0.336, 0.19],
    [4.94, 2.096, 0.272, 0],
  ]
  deposit(
    p,
    side,
    joint.map(([x, y, z, amount]) => [x, wing ? z : y, wing ? 0.145 : 0.084, amount]),
    { kind: 'grime', offset: wing ? 1.8 : 0, dulling: 85 },
  )
}

// The narrow tab tapers towards the top of the round rudder.
export const rudderTab = (y: number) => 9.408 - 0.076 * (y - 0.295)
export const elevatorTab = (z: number) => 9.077 - (0.028 * (z - 0.324)) / 0.603

export function fuselagePaint(side: number) {
  const p = sheet(9.6, 2.4, 425, 434 + side)
  const { c, wear, random, rect, disk, path, line, rivets, joint, panel, text, roundel, stain, finish } = p
  // y = 1.50 on the drawing is the propeller axis.
  rect(grey, 0, 0, 9.6, 2.4)
  path(
    green,
    'M3.42 0 L3.07 1.04 C2.56 1.877 1.706 1.35 1.24 1.909 L3.83 2.3 Q4.465 1.421 5.645 1.827 T7.73 1.663 C8.164 1.518 9.1 .947 9.63 1.469 L9.63 0 H8.624 C8.623 .789 8.05 1.702 7.31 1.054 S5.7 1.553 5.404 1.2 L4.56 0Z',
  )
  path(
    belly,
    'M0 1.67 L.69 1.74 L1.56 2.02 2.92 2.12 4.54 2.056 Q5.04 2.236 5.82 2.02 L8.6 1.83 9.6 1.57 V2.4 H0Z',
  )
  rect(sky, 7.73, 0, 0.472, 2.4)
  rect(red, 8.408, 0.523, 0.267, 0.61)
  rect(chalk, 8.675, 0.523, 0.069, 0.61)
  rect(blue, 8.744, 0.523, 0.267, 0.61)
  roundel(6.284, 1.407, 0.413, 'side')
  // Squadron identifiers use the squared-off strokes of the restored airframe.
  const flip = side < 0
  function letter(glyph: 'Z' | 'D' | 'B', x: number, base: number) {
    const outlines = {
      Z: 'M0 0 H43 V9 L11 62 H43 V72 H0 V63 L32 10 H0 Z',
      D: 'M0 0 H30 Q45 0 45 14 V58 Q45 72 30 72 H0 Z M10 10 V62 H29 Q35 62 35 56 V16 Q35 10 29 10 Z',
      B: 'M0 0 H29 Q43 0 43 14 V25 Q43 32 37 35 Q45 37 45 47 V58 Q45 72 31 72 H0 Z M10 10 V31 H27 Q33 31 33 25 V15 Q33 10 28 10 Z M10 40 V62 H29 Q35 62 35 56 V46 Q35 40 29 40 Z',
    }
    c.save()
    c.translate(x, base)
    c.scale(flip ? -0.00785 : 0.00785, 0.00703)
    c.translate(-22, -72)
    c.fillStyle = sky
    c.fill(new Path2D(outlines[glyph]), 'evenodd')
    c.restore()
  }
  letter('Z', flip ? 5.503 : 5.105, 1.737)
  letter('D', flip ? 5.105 : 5.503, 1.737)
  letter('B', 7.014, 1.744)
  // Stencilled serial straddling the Sky recognition band.
  c.save()
  c.translate(7.739, 1.559)
  c.scale(flip ? -1 : 1, 1)
  for (const [i, glyph] of [...'MH434'].entries()) {
    const x = (i - 2) * 0.162
    c.save()
    c.beginPath()
    c.rect(x - 0.08, -0.208, 0.076, 0.228)
    c.rect(x + 0.004, -0.208, 0.076, 0.228)
    c.clip()
    text(glyph, x, 0, 0.189, '#11161b', glyph === 'M' ? 0.672 : 0.94)
    c.restore()
  }
  c.restore()
  const frames = [0.67, 2.69, 3.55, 4.11, 4.64, 5.04, 5.46, 5.9, 6.31, 6.72, 7.13, 7.54, 7.95, 8.33, 8.62]
  p.profile.panels(frames.slice(0, 5), [0.74, 1.34, 1.724, 2.4])
  p.profile.panels(frames.slice(4), [0.74, 1.18, 1.3, 1.416, 1.666, 1.77, 1.91, 1.99, 2.4])
  p.profile.bruises(0.8, 1.13, 1.81, 0.71, 17)
  for (const x of frames) {
    joint(x, x < 8.2 ? 0.74 : 1.04, x, 2.4, x === 2.69 || x === 0.67 ? 0.007 : 0.003)
    if (x > 4.8) rivets(x + 0.012, 0.8, x + 0.012, 2.15)
    p.layer('base', () => stain(x, 1.5, 0.04, 0.65, '#20171038'))
  }
  for (const y of [1.18, 1.77, 1.99]) joint(y === 1.8 ? 2.77 : 3.58, y, 9.5, y, 0.0028)
  for (const y of [1.3, 1.416, 1.666, 1.91]) rivets(4.66, y, 8.55, y, 0.032, 0.0033)
  joint(0.65, 1.34, 2.69, 1.34, 0.005)
  joint(0.65, 1.724, 1.65, 2.02, 0.006)
  rivets(0.68, 1.32, 2.67, 1.32, 0.199, 0.014)
  rivets(0.702, 1.243, 0.702, 1.783, 0.09, 0.012)
  rivets(2.65, 1.166, 2.65, 1.942, 0.097, 0.013)

  // Dzus fastener oil weeping and the curved engine access plate.
  for (const [x, y] of [
    [0.694, 1.274],
    [1.016, 1.808],
    [2.65, 1.733],
    [2.37, 1.198],
    [3.26, 1.513],
    [7.471, 1.701],
  ]) {
    for (let i = 0; i < 29; i++) {
      const dx = random() ** 2 * 0.263
      stain(
        x + dx,
        y + dx * 0.13 + (random() - 0.5) * 0.039,
        0.028 + 0.18 * random(),
        0.0016 + 0.007 * random(),
        '#24190d23',
      )
    }
  }
  if (side > 0) {
    panel(3.946, 1.212, 0.653, 0.41)
    rect('#1a1814', 4.453, 1.261, 0.084, 0.013)
    for (let j = 0; j < 20; j++) rect(j % 2 ? '#38362d' : '#a0987a', 4.001 + j * 0.028, 1.621, 0.027, 0.009)
  }
  panel(8.09, 1.42, 0.206, 0.24)
  panel(5.657, 1.09, 0.312, 0.27, 0.029)
  panel(1.195, 1.559, 0.181, 0.07)
  for (const x of [1.46, 2.49, 4.77, 5.58, 7.7]) {
    disk('#262921', x, 1.864, 0.037)
    disk('#86897f', x, 1.864, 0.032)
    line('#242723', x - 0.025, 1.864, x + 0.025, 1.864, 0.009)
  }
  joint(8.99, 0.2, 8.99, 1.12, 0.012)
  joint(8.99, 1.12, 9.09, 1.71, 0.012)
  for (let x = 9.09; x < 9.5; x += 0.094) {
    p.layer('base', () => stain(x, 0.78, 0.045, 0.93, '#00000040'))
    line('#ffffff35', x, 0.21, x, 1.59, 0.006)
  }
  joint(rudderTab(0.295), 1.205, rudderTab(0.825), 0.675, 0.008)
  for (const y of [0.295, 0.825]) joint(rudderTab(y), 1.5 - y, 9.5, 1.5 - y, 0.008)
  // Outlet centres sit 94 mm above the thrust line. The narrow, dry
  // exhaust fan diffuses across the cowl, clear of the entry door.
  deposit(
    p,
    side,
    [
      [0.96, 1.406, 0.061, 0],
      [1.71, 1.406, 0.1, 0.61],
      [1.935, 1.407, 0.128, 0.55],
      [2.286, 1.416, 0.157, 0.39],
      [2.78, 1.435, 0.197, 0.185],
      [3.51, 1.464, 0.226, 0],
    ],
    { colour: [46, 39, 36] },
  )
  p.layer('exhaustSoot', () => {
    for (let i = 0; i < 80; i++) {
      const t = random()
      const y = 1.406 + 0.025 * t + (random() - 0.5) * (0.068 + 0.138 * t)
      stain(1.87 + t, y, 0.092 + random() * 0.34, 0.003 + random() * 0.016, i % 3 ? '#211e1a1b' : '#c1ae9824')
    }
  })
  fillet(p, side, false)
  text('OIL', 2.395, 1.17, 0.024, '#151616a1', 1, flip)
  text('LIFT HERE', 8.01, 1.626, 0.033, '#171b14', 0.8, flip)
  text('W/T', 5.69, 1.423, 0.033, '#1b1913', 1, flip)
  c.strokeStyle = '#16161191'
  c.lineWidth = 0.0035
  c.strokeRect(2.307, 1.1, 0.174, 0.095)
  if (side > 0) {
    // Hand-lettered Mylcraine inscription, behind the engine cowling.
    c.save()
    c.translate(3.105, 1.28)
    c.transform(0.0041, -0.00059, -0.0012, 0.0041, 0, 0)
    c.strokeStyle = '#ffbe37'
    c.lineWidth = 2.75
    c.lineJoin = c.lineCap = 'round'
    c.stroke(
      new Path2D(
        'M0 3 Q10 -6 8 3 L4 22 Q19 -9 17 4 L14 22 Q30 -10 26 4 L22 20 Q22 25 32 12 M32 9 Q22 35 40 9 L34 27 Q29 43 26 36 Q24 32 36 23 Q54 8 51 1 Q47 -3 44 14 Q40 26 54 14 M61 12 Q60 6 54 13 Q45 31 66 12 L63 21 Q68 8 74 11 M85 12 Q81 6 75 13 Q68 30 85 11 Q78 30 93 9 Q83 31 102 9 L98 21 Q112 0 108 15 Q105 27 118 16 Q127 8 120 10 C109 13 111 29 128 15 M94 5 L95 4',
      ),
    )
    c.restore()
    for (let i = 0; i < 9; i++) {
      const x = 3.283 + (i % 5) * 0.081,
        y = 1.413 + 0.07 * Math.floor(i / 5)
      if (i < 4) disk('#cdd3c6', x, y, 0.028)
      rect(i < 4 ? '#5c6664' : '#e4e6d9', x - 0.025, y - 0.007, 0.05, 0.014)
      rect(i < 4 ? '#5c6664' : '#e4e6d9', x - 0.007, y - 0.025, 0.014, 0.05)
    }
    text('FIRST AID', 5.794, 1.289, 0.022, '#cd6e44')
    text('ELECTRICAL', 4.721, 1.813, 0.023)
    text('SOCKET', 4.721, 1.84, 0.023)
  }
  for (let i = 0; i < 240; i++) wear(0.71 + random() ** 2 * 0.56, 1.18 + random() * 0.624, random() * 0.91)
  joint(2.694, 1.505, 3.985, 1.505)
  rivets(2.778, 1.508, 3.9, 1.508, 0.19, 0.01)
  return finish()
}

export function wingPaint(side: number, upper: boolean) {
  const p = sheet(4, 5.7, 408, 943 + side + (upper ? 0 : 4))
  const { c, wear, random, rect, disk, path, line, rivets, joint, panel, text, roundel, stain, finish } = p
  rect(upper ? grey : belly, 0, 0, 4, 5.7)
  if (upper) {
    path(
      green,
      side > 0
        ? 'M0 0 H1.47 C1.45 .79 3.22 1.2 2.02 1.63 S.96 1.04 0 1.91 Z M4 .97 C2.41 1.32 3.18 2.61 1.49 2.58 S1.24 2.04 0 2.4 V3.33 C.8 2.66 .97 3.86 2.43 3.36 S3.17 4.22 4 3.9 Z M0 4.2 C1.71 3.71 .65 5.05 2.82 4.19 L4 5.95 H0Z'
        : 'M1.65 0 C2.4 1.11 .76 .01 0 1.59 V2.36 C1.55 1.76 1.87 2.42 2.7 1.39 S3.4 1.67 4 1.27 V0Z M0 3.2 C1.93 2.7 .59 4.2 2.65 3.25 S3 2.32 4 3.13 V4.9 C2.4 5.52 2.62 3.76 1.01 4.28 S.85 3.54 0 4.04Z M0 5.65 Q1 4.67 2 5.56 V6 H0Z',
    )
    roundel(1.477, 3.952, 0.701, 'top')
    fillet(p, side, true)
  } else {
    roundel(1.5, 4.14, 0.425, 'bottom')
    // Well surround, hydraulic access hatches and discharge streaks.
    disk('#39413f', 1.358, 1.601, 0.355)
    disk(belly, 1.358, 1.601, 0.338)
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2
      disk('#353e438c', 1.358 + 0.369 * Math.cos(a), 1.601 + 0.369 * Math.sin(a), 0.0042)
    }
    for (const z of [1.73, 2.13, 3.126, 3.88]) {
      panel(1.784, z, 0.205, 0.083)
      rect('#242824', 1.811, z + 0.021, 0.135, 0.041)
      runback(p, 1.944, z + 0.041, 0.41 + random() * 0.36, 0.062)
    }
    for (const z of [0.62, 1.17, 1.86, 2.463, 3.212, 3.808, 4.234]) {
      disk('#303b38', 0.725, z, 0.044)
      disk('#9ea9aa', 0.725, z, 0.04)
      line('#505350', 0.714, z, 0.735, z)
    }
    // Streaking alongside the radiator shoulders and behind the wheel lip.
    for (const z of [0.566, 1.316]) {
      runback(p, 1.606, z, 0.92 + random() * 0.21, 0.053)
      runback(p, 2.218, z, 0.52, 0.033)
    }
    runback(p, 1.714, 1.606, 0.71, 0.099)
  }
  p.profile.panels(
    [0.36, 1.077, 1.758, 2.15, 2.613, 2.94],
    Array.from({ length: 19 }, (_, i) => 0.6 + i * 0.264),
    0.74,
  )
  p.profile.knocks((z) => wingFront(z) - 1.8, 0.7, 5.45, 22)
  // Spar lines and removable covers, with a second row of fine flush rivets.
  for (let z = 0.6; z < 5.53; z += 0.264) {
    rivets(wingFront(z) - 1.75, z, 3.94, z, 0.028, 0.0035)
    p.layer('base', () => stain(2.08, z, 1.52, 0.032, '#1519211f'))
  }
  for (const z of [0.63, 1.364, 2.102, 2.81, 3.52, 4.22, 4.91, 5.28]) {
    joint(0, z, z > 2.8 ? 2.185 : 4, z)
    rivets(0, z + 0.014, 3.36, z + 0.014, 0.035, 0.004)
  }
  for (const x of [1.077, 1.758, 2.15, 2.613, 2.94]) joint(x, 0, x, x > 2.15 ? 3.05 : 5.7)
  for (const z of [1.745, 2.284]) {
    for (let j = 0; j < 4; j++) {
      const x = 1.237 + j * 0.201
      disk('#171712', x, z, 0.014)
      disk('#777870', x, z, 0.011)
      line('#151812', x - 0.009, z - 0.004, x + 0.009, z + 0.004, 0.0028)
    }
  }
  joint(2.206, 2.8, 1.769, 4.88, 0.011)
  joint(2.206, 2.8, 2.63, 2.8, 0.011)
  if (!upper) joint(2.59, 0.41, 2.206, 2.8, 0.012)
  joint(0.64, 4.88, 2.02, 4.88, 0.005)
  if (upper) {
    for (let i = 0; i < 3; i++) {
      const z = 1.46 + i * 0.058
      text(['WARNING', 'KEEP OFF', 'WHEN OPEN'][i], 1.281, z, 0.023, '#912f21', 0.95, side < 0)
    }
    for (const z of [0.826, 0.996, 1.725, 2.136]) {
      c.strokeStyle = '#23231b87'
      c.lineWidth = 0.004
      c.beginPath()
      c.arc(1.544, z, 0.056, 0, Math.PI * 2)
      c.stroke()
      line('#1a1b19ae', 1.512, z, 1.576, z, 0.006)
    }
  }
  // The door is on the port side. Localise wear between it and the
  // trailing edge, across the finished paint and panel fasteners.
  if (upper) footTraffic(p, side, 1.48, 0.705, 1.26, side > 0 ? 0.72 : 0.19)
  panel(1.006, 1.713, 0.914, 0.599)
  panel(1.21, 2.387, 0.31, 0.277)
  panel(1.12, 2.916, 0.533, 0.327)
  panel(1.118, 3.275, 0.472, 0.205)
  for (const z of [0.927, 1.148, 2.52]) {
    disk('#111515', 0.905, z, 0.064)
    disk(upper ? grey : belly, 0.905, z, 0.058)
    rivets(0.863, z, 0.947, z, 0.034, 0.004)
  }
  if (upper) {
    line('#1a1b16', 0.987, 0.48, 0.987, 4.843, 0.025)
    line('#25231b', 0.987, 1.052, 2.81, 1.052, 0.021)
    for (const z of [1.24, 2.51, 3.908]) {
      c.save()
      c.translate(1.13, z)
      c.rotate(-Math.PI / 2)
      text('WALKWAY FORWARD', 0, 0, 0.032, '#1a1d19', 0.9)
      c.restore()
    }
    text('DO NOT STEP', 2.636, 1.164, 0.039, '#151610', 1, side < 0)
  }
  // Follow the curved leading edge so the yellow band is continuous.
  c.beginPath()
  for (let i = 0; i <= 320; i++) {
    const z = 2.84 + (2.736 * i) / 320
    c.lineTo(wingFront(z) - 1.732, z)
  }
  c.lineTo(0.11, 5.576)
  c.lineTo(0.11, 2.84)
  c.fillStyle = yellow
  c.fill()
  for (const z of [3.057, 3.758]) {
    const x = wingFront(z) - 1.814
    rect('#972e22', x, z, 0.122, 0.126)
    p.layer('gunResidue', () => stain(x + 0.143, z + 0.063, 0.137, 0.067, '#3b1a1075'))
  }
  gunResidue(p, side, wingFront(2.064) - 1.8, 2.064, 0.108, 0.29)
  for (let i = 0; i < 485; i++) {
    const z = 0.7 + random() * 4.83
    wear(wingFront(z) - 1.8 + random() ** 3 * 0.13, z, 0.59 * random())
  }
  return finish()
}

export function stabilizerPaint(upper = true) {
  const { rect, path, joint, rivets, stain, layer, finish, profile } = sheet(2, 2, 420)
  profile.ribs(
    () => 1.087,
    () => 1.78,
    Array.from({ length: 14 }, (_, i) => 0.112 * i),
    0.8,
    true,
  )
  rect(upper ? green : belly, 0, 0, 2, 2)
  if (upper) path(grey, 'M.3 0 Q1.09 .52 .52 1.19 T1.99 1.24 V0Z')
  joint(1.087, 0, 1.087, 1.521, 0.008)
  joint(1.087, 1.521, 0.99, 1.345, 0.007)
  const hinge = (z: number) => elevatorTab(z) - 7.65
  joint(hinge(0.324), 0.324, hinge(0.927), 0.927, 0.006)
  joint(hinge(0.324), 0.324, 1.65, 0.324, 0.006)
  joint(hinge(0.927), 0.927, 1.62, 0.927, 0.006)
  joint(0.272, 0.252, 1.736, 0.25)
  for (let i = 0; i < 14; i++) {
    const y = 0.112 * i
    rivets(0.2, y, 1.78, y)
    layer('base', () => stain(1.643, y, 0.61, 0.038, upper ? '#14171749' : '#14171727'))
  }
  return finish()
}

// Axial U and developed distance around the curved surface V.
export function radiatorPaint() {
  const { rect, random, joint, panel, rivets, wear, line, stain, finish } = sheet(1.222, 2.4, 435)
  rect('#a1acac', 0, 0, 1.222, 2.4)
  for (const x of [0.083, 0.362, 0.781, 0.964]) joint(x, 0, x, 2.4, 0.003)
  for (const v of [1.476, 2.125]) {
    joint(0, v, 1.222, v, 0.004)
    line('#f4f3df80', 0, v + 0.005, 1.222, v + 0.005, 0.005)
  }
  panel(0.417, 1.698, 0.261, 0.205, 0.026)
  rivets(0.476, 1.721, 0.476, 1.875, 0.069)
  for (let i = 0; i < 92; i++) {
    const v = 1.36 + random() * 0.895
    stain(0.825 + random() * 0.43, v, 0.028 + random() * 0.39, 0.002 + 0.031 * random(), '#412f212a')
    wear(random() ** 3 * 0.068, v, 0.74)
  }
  return finish()
}
export function spinnerPaint() {
  const { rect, random, rivets, wear, line, stain, finish } = sheet(0.612, 1.885, 620)
  rect(sky, 0, 0, 0.612, 1.885)
  for (const x of [0.362, 0.585]) {
    line('#292e297d', x, 0, x, 1.885, 0.0025)
    line('#fcfff6a6', x - 0.004, 0, x - 0.004, 1.885, 0.0033)
    rivets(x - 0.009, 0.016, x - 0.009, 1.87, 0.078, 0.003)
  }
  for (let i = 0; i < 120; i++) {
    const x = random() ** 0.7 * 0.612
    stain(x, random() * 1.885, 0.002 + 0.024 * random(), 0.033 + 0.21 * random(), '#4c443316')
    wear(random() ** 2 * 0.27, random() * 1.885, 0.41)
  }
  return finish()
}

export function bladePaint() {
  const { c, rect, line, text, disk, wear, random, finish } = sheet(1.271, 0.64, 805)
  rect('#222428', 0, 0, 1.271, 0.64)
  for (const v of [0.004, 0.319, 0.635]) {
    line('#aea48c73', 0.118, v, 1.27, v, 0.004)
    for (let i = 0; i < 69; i++) wear(0.21 + random() * 1.06, v + (random() - 0.5) * 0.043, 0.55)
  }
  // Inboard maker's disc and small servicing stencils on the front face.
  disk('#bd8d36', 0.261, 0.48, 0.026)
  disk('#631f15', 0.261, 0.48, 0.021)
  disk('#dda941', 0.261, 0.48, 0.01)
  c.save()
  c.translate(0.385, 0.48)
  c.rotate(-Math.PI / 2)
  text('R.3/4F5', 0, 0, 0.011, '#f1deb1')
  text('No. 4', 0, 0.017, 0.009, '#f1deb1')
  c.restore()
  return finish()
}
