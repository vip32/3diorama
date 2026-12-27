import * as T from 'three'
import { inflateSync } from 'three/addons/libs/fflate.module.js'
import asset from '../assets/crew/face.json'
import type { FlightKit } from './flightKit'
import { workshop } from './geometry'
import { defaultAppearance, type CrewAppearance, type CrewPose } from './crew'
import { complexion } from './crewSkin'
import { people } from './crewIdentities'

// Shared topology, sculpt deltas in hundredths of a millimetre. See
// tools/crewFace.py and assets/crew/README.md for the Blender authoring pass.
function unpack(s: string) {
  const bytes = atob(s)
  const data = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i)
  return inflateSync(data)
}

function decode() {
  const shape = (s: string) => new Int16Array(unpack(s).buffer)
  return {
    rest: shape(asset.position),
    variant: shape(asset.variant),
    focused: shape(asset.focused),
    squint: shape(asset.squint),
    uv: Float32Array.from(new Uint16Array(unpack(asset.uv).buffer), (n) => n / 65535),
    index: new Uint16Array(unpack(asset.index).buffer),
  }
}

let sculpt: ReturnType<typeof decode> | undefined

export function neckColour(identity: number) {
  return people[identity].neck
}

function layer(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}

function albedo(ctx: CanvasRenderingContext2D) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 4
  return map
}

// The iris is centred at longitude zero on a rotating globe. The outer
// limbal ring, radial fibres and pupil stay concentric in profile.
function eyeMaterial(identity: number, initialFatigue: number) {
  const ctx = layer(512, 256)
  const white = ctx.createRadialGradient(256, 128, 26, 256, 128, 113)
  white.addColorStop(0, '#bdaea0')
  white.addColorStop(0.52, '#a78e82')
  white.addColorStop(1, '#85564a')
  ctx.fillStyle = white
  ctx.fillRect(0, 0, 512, 256)
  // Fine conjunctival vessels radiate in from the corners, fading before
  // the limbus. Only their visibility changes with fatigue.
  const veins = layer(512, 256)
  veins.translate(256, 128)
  veins.strokeStyle = '#9b372d'
  veins.lineCap = 'round'
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + identity
    const y = 12 * Math.sin(i * 83)
    veins.save()
    veins.rotate(a)
    veins.lineWidth = 0.55 + 0.32 * Math.cos(i * 53)
    veins.beginPath()
    veins.moveTo(98, 0)
    veins.bezierCurveTo(85, y, 74, -y, 66, y * 0.5)
    veins.quadraticCurveTo(60, y, 48 + 6 * Math.sin(i), y * 0.75)
    veins.moveTo(66, y * 0.5)
    veins.quadraticCurveTo(61, y * 0.44, 56, -y * 0.36)
    veins.stroke()
    veins.restore()
  }
  ctx.translate(256, 128)
  const iris = ctx.createRadialGradient(0, 0, 0, 0, 0, 36)
  iris.addColorStop(0, '#16100e')
  iris.addColorStop(0.36, '#100d0b')
  iris.addColorStop(0.4, '#685236')
  iris.addColorStop(0.68, people[identity].iris)
  iris.addColorStop(0.91, '#292728')
  iris.addColorStop(1, '#bba99d')
  ctx.fillStyle = iris
  ctx.beginPath()
  ctx.arc(0, 0, 36, 0, 2 * Math.PI)
  ctx.fill()
  for (let i = 0; i < 220; i++) {
    ctx.rotate(0.029)
    ctx.strokeStyle = i % 2 ? '#f0d49644' : '#1f120d80'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(13 + 4 * Math.sin(i * 7) ** 2, 0)
    ctx.lineTo(28 + 4 * Math.cos(i * 13), 1.2 * Math.sin(i))
    ctx.stroke()
  }
  // Keep the soft shadow of the eyelids registered to the socket when
  // the globe rotates. The sphere's +Y pole maps to the bottom of the sheet.
  const sheet = layer(512, 256)
  const map = albedo(sheet)
  const material = new T.MeshPhysicalMaterial({
    name: 'Iris and wet cornea',
    map,
    // The path tracer samples the base lobe. Keep its tear-film reflection
    // sharp too, without a painted catchlight that follows the pupil.
    roughness: 0.145,
    clearcoat: 0.55,
    clearcoatRoughness: 0.075,
  })
  function shade(yaw: number, pitch: number, narrowing: number, fatigue: number) {
    sheet.drawImage(ctx.canvas, 0, 0)
    sheet.save()
    sheet.globalAlpha = 0.26 + 0.59 * fatigue
    sheet.drawImage(veins.canvas, 0, 0)
    sheet.globalAlpha = 1
    sheet.translate(256 - (512 * yaw) / (2 * Math.PI), 124 - (256 * pitch) / Math.PI)
    sheet.scale(100, 36 - 12 * narrowing)
    const lid = sheet.createRadialGradient(0, 0, 0, 0, 0, 1)
    lid.addColorStop(0, '#2d161100')
    lid.addColorStop(0.42, '#321a1315')
    lid.addColorStop(0.8, '#3b1e166e')
    lid.addColorStop(1, '#371d17bb')
    sheet.fillStyle = lid
    sheet.fillRect(-4, -9, 8, 18)
    // The upper lid overhangs the eye. Texture +V points up the globe.
    const lash = sheet.createLinearGradient(0, 0.14, 0, 0.85)
    lash.addColorStop(0, '#2c140f00')
    lash.addColorStop(1, '#37150f88')
    sheet.fillStyle = lash
    sheet.fillRect(-4, -9, 8, 18)
    sheet.restore()
    map.needsUpdate = true
  }
  shade(0, 0, 0, initialFatigue)
  return { material, shade }
}

// Root each tapered lash in the upper lid. The wet lower edge follows a
// separate set of vertices as the lower lid rises during a squint.
function lidDetails(parent: T.Group, surface: T.BufferAttribute, upper: boolean) {
  const n = 48
  const data = new T.BufferAttribute(new Float32Array(2 * n * 4 * 3), 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', data)
  const triangles: number[] = []
  for (let j = 0; j < data.count; j += 4) triangles.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  geometry.setIndex(triangles)
  const finish = upper
    ? new T.MeshStandardMaterial({ color: '#3d291f', roughness: 0.7, side: T.DoubleSide })
    : new T.MeshPhysicalMaterial({
        color: '#9e655a',
        roughness: 0.21,
        clearcoat: 0.52,
        clearcoatRoughness: 0.12,
        side: T.DoubleSide,
      })
  workshop(parent).mesh(geometry, finish).name = upper ? 'Eyelashes' : 'Tear line'
  const rims = (upper ? asset.upper : asset.lower).map(
    (row) => new T.CatmullRomCurve3(row.map(() => new T.Vector3())),
  )
  return () => {
    for (const [k, curve] of rims.entries()) {
      const indices = (upper ? asset.upper : asset.lower)[k]
      curve.points.forEach((v, j) => v.fromBufferAttribute(surface, indices[j]))
      for (let i = 0; i < n; i++) {
        const j = (k * n + i) * 4
        const t = i / n
        const a = curve.getPoint(t)
        const b = curve.getPoint((i + 1) / n)
        if (upper) {
          const length = 0.0026 + 0.0013 * Math.sin(i * 17) ** 2 + 0.0013 * t
          const s = k ? 1 : -1
          const offset = s * length * (t - 0.1)
          data.setXYZ(j, a.x + 0.0002, a.y, a.z - 0.00012)
          data.setXYZ(j + 1, a.x + 0.0002, a.y, a.z + 0.00012)
          data.setXYZ(j + 2, a.x - length, a.y + 0.0007, a.z + offset - 0.000035)
          data.setXYZ(j + 3, a.x - length, a.y + 0.0007, a.z + offset + 0.000035)
        } else {
          for (const [m, v] of [a, b].entries()) {
            data.setXYZ(j + 2 * m, v.x - 0.0001, v.y - 0.00015, v.z)
            data.setXYZ(j + 2 * m + 1, v.x + 0.00018, v.y + 0.00027, v.z)
          }
        }
      }
    }
    data.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
  }
}

export function createCrewFace(parent: T.Group, k: FlightKit, identity: number, fitted = false) {
  const source = (sculpt ??= decode())
  const person = people[identity]
  const { mesh } = workshop(parent)
  const skin = k.skin.clone()
  skin.name = 'Complexion'
  skin.color.set(person.tan)
  const defaults = defaultAppearance(identity)
  const updateSkin = complexion(
    skin,
    layer(asset.width, asset.height),
    unpack(person.blend > 0.5 ? asset.umber : asset.freckles),
    identity,
    person,
  )
  updateSkin(defaults, 0, 0, fitted)
  const rest = new Float32Array(source.rest.length)
  const lidWeight = new Float32Array(rest.length / 3)
  for (let i = 0; i < rest.length; i += 3) {
    const x = (source.rest[i] + person.blend * source.variant[i]) / 100
    const y = (source.rest[i + 1] + person.blend * source.variant[i + 1]) / 100
    const z = (source.rest[i + 2] + person.blend * source.variant[i + 2]) / 100
    const jaw = T.MathUtils.smoothstep(-y, 40, 100)
    const nose = T.MathUtils.smoothstep(-x, 108, 132)
    const cheek = T.MathUtils.smoothstep(-y, 19, 37) * (1 - jaw) * T.MathUtils.smoothstep(Math.abs(z), 20, 60)
    const mouth = Math.exp(-(((y + 75) / 19) ** 2 + (z / 31) ** 2))
    const breadth = jaw * (person.jaw - 1) + cheek * (person.cheek - 1) + mouth * (person.mouth - 1)
    // Only the fleshy upper and lower lids should follow a change of gaze.
    lidWeight[i / 3] =
      T.MathUtils.smoothstep(-x, 85, 101) * Math.exp(-(((Math.abs(z) - 33) / 13) ** 2 + ((y + 11) / 10) ** 2))
    rest[i] = x * (1 + nose * (person.bridge - 1)) * 0.001
    rest[i + 1] = (y + 0.012 * z * jaw - person.chin * T.MathUtils.smoothstep(-y, 75, 108)) * 0.001
    rest[i + 2] = (z * (1 + breadth) + nose * person.offset) * 0.001
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(source.index, 1))
  geo.setAttribute('uv', new T.BufferAttribute(source.uv, 2))
  const position = new T.BufferAttribute(rest.slice(), 3)
  geo.setAttribute('position', position)
  geo.computeVertexNormals()
  mesh(geo, skin).name = 'Face'
  const lids = [lidDetails(parent, position, true), lidDetails(parent, position, false)]
  for (const update of lids) update()
  let fatigue = defaults.fatigue
  const { material, shade } = eyeMaterial(identity, fatigue)
  const eyes = [-1, 1].map((side) => {
    const globe = new T.SphereGeometry(0.0145, 48, 28, -Math.PI)
    // A convex corneal cap focuses the reflected light over the iris.
    // Preserve the sphere's welded pole normals and its vertex count.
    const { position, normal } = globe.attributes
    for (let i = 0; i < position.count; i++) {
      const cap = Math.max(0, (-position.getX(i) - 0.0123) / 0.0022)
      if (!cap) continue
      position.setX(i, position.getX(i) - 0.00076 * cap * cap)
      const n = new T.Vector3().fromBufferAttribute(normal, i)
      n.x /= 1 + 0.69 * cap
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    const eye = mesh(globe, material, [-0.086, -0.012, side * 0.0326])
    eye.name = side > 0 ? 'Left eye' : 'Right eye'
    return eye
  })
  let last = 'neutral'
  let strength = 0
  let tilt = 0
  let turn = 0
  return (
    eyeYaw: number,
    eyePitch: number,
    expression: 'neutral' | 'focused' | 'squint',
    intensity: number,
    appearance: CrewAppearance & Partial<Pick<CrewPose, 'mask'>> = defaults,
  ) => {
    for (const eye of eyes) eye.rotation.set(0, eyeYaw, -eyePitch, 'YZX')
    const amount = expression === 'neutral' ? 0 : T.MathUtils.clamp(intensity, 0, 1)
    updateSkin(
      appearance,
      expression === 'focused' ? amount : 0,
      expression === 'squint' ? amount : 0,
      appearance.mask === 'fitted',
    )
    const unchanged = expression === last && amount === strength && tilt === eyePitch
    if (unchanged && turn === eyeYaw && fatigue === appearance.fatigue) return
    fatigue = appearance.fatigue
    turn = eyeYaw
    shade(eyeYaw, eyePitch, expression === 'squint' ? amount : 0.3 * amount, fatigue)
    if (unchanged) return
    last = expression
    strength = amount
    tilt = eyePitch
    const delta = expression === 'squint' ? source.squint : source.focused
    for (let i = 0; i < rest.length; i++) position.array[i] = rest[i] + (delta[i] * amount) / 100000
    const lift = 0.008 * Math.sin(eyePitch)
    for (let i = 0; i < lidWeight.length; i++) position.array[3 * i + 1] += lidWeight[i] * lift
    position.needsUpdate = true
    for (const update of lids) update()
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
  }
}
