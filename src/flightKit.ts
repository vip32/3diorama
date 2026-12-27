import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { paint, workshop } from './geometry'

// Flying clothing by air arm. 'luftwaffe' dresses the Stuka's winter crew,
// 'jagd' a single-seat fighter pilot in summer kit, 'usaaf' an escort
// fighter pilot of 1944. The Vietnam crews share basic helmet and glove
// construction. Their clothing and restraints depend on aircraft and role.
export type Service = 'raf' | 'luftwaffe' | 'jagd' | 'vvs' | 'usaaf' | 'usaf' | 'vpaf'
// Seat, consoles and panel. Most aircraft share their air arm's station.
export type Cockpit = Exclude<Service, 'jagd' | 'usaaf'> | 'bf109' | 'bf110' | 'fw190' | 'p51' | 'p38'
// Hard helmets, ejection seats and jet cockpit furniture.
export const isJet = (service: Service | Cockpit) => service === 'usaf' || service === 'vpaf'
export type FlightKit = ReturnType<typeof flightKit>

// Some cockpits share controls but have different equipment and occupants.
const standardAircraft: Record<Cockpit, string> = {
  raf: 'spitfire',
  luftwaffe: 'stuka',
  vvs: 'il2',
  usaf: 'f4',
  vpaf: 'mig21',
  bf109: 'bf109',
  bf110: 'bf110',
  fw190: 'fw190',
  p51: 'p51',
  p38: 'p38',
}

const colours = {
  // helmet leather, suit, collar/vest, harness, gloves
  raf: ['#77452b', '#405575', '#e4af3e', '#e0cf9d', '#a97b52'],
  luftwaffe: ['#503b2e', '#675341', '#998052', '#bdad8e', '#573d2b'],
  jagd: ['#5b4632', '#8a7650', '#b39548', '#c1ae86', '#4d3527'],
  vvs: ['#443831', '#889070', '#555948', '#c5b07a', '#633f2c'],
  usaaf: ['#4b3627', '#7b6c4c', '#c79d3c', '#b1a37c', '#5c4331'],
  usaf: ['#55493a', '#7a835d', '#565e42', '#afb38a', '#7f8270'],
  vpaf: ['#4a3b2e', '#a7a58b', '#77775f', '#b5b398', '#5b412e'],
}

function layer(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}

function texture(ctx: CanvasRenderingContext2D, color = false) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.flipY = false
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}

// Tileable, seeded fields. The low frequencies survive a cockpit-length
// shot, while the finer ones catch grazing light in a close photograph.
function field(n: number, random: () => number) {
  const values = Float32Array.from({ length: n * n }, () => random() * 2 - 1)
  const at = (x: number, y: number) => values[(y % n) * n + (x % n)]
  return (u: number, v: number) => {
    const x = Math.floor(u * n),
      y = Math.floor(v * n)
    const fx = u * n - x,
      fy = v * n - y
    const a = T.MathUtils.lerp(at(x, y), at(x + 1, y), fx)
    const b = T.MathUtils.lerp(at(x, y + 1), at(x + 1, y + 1), fx)
    return T.MathUtils.lerp(a, b, fy)
  }
}

type Surface =
  'hide' | 'twill' | 'webbing' | 'enamel' | 'rubber' | 'skin' | 'fleece' | 'suiting' | 'duck' | 'nylon'
function surface(kind: Surface) {
  let seed = 1939
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const web = kind === 'webbing' || kind === 'nylon'
  const fabric = kind === 'suiting' || kind === 'duck'
  const w = web || fabric || kind === 'hide' || kind === 'twill' ? 512 : 256
  const h = web ? 96 : w
  const colour = layer(w, h),
    physical = layer(w, h)
  const pixels = colour.createImageData(w, h),
    packed = physical.createImageData(w, h)
  const bleach = field(6, random),
    stain = field(23, random),
    grain = field(97, random)
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const u = x / w,
        v = y / h
      const broad = bleach(u, v),
        fine = grain(u, v),
        speck = random() - 0.5
      const wash = 0.56 * broad + 0.44 * stain(u, v)
      let tone = 225 + wash * 25 + fine * 6 + speck * 11,
        height = 126 + fine * 18 + speck * 32,
        roughness = 161 - wash * 25
      if (kind === 'hide') {
        // Fold lines get darker in their troughs. Worn high spots expose lighter hide.
        const crease = Math.max(0, 1 - Math.abs(stain(u, v) + 0.21 * fine) / 0.1)
        tone += wash * 28 + fine * 26 - 28 * crease
        height += fine * 52 - 56 * crease
        roughness -= fine * 39 + speck * 34 + wash * 32
      } else if (kind === 'nylon') {
        // The narrow loom runs along U. Glossy warp ribs break at each
        // pick. A doubled woven edge and two rows of lockstitch survive
        // downsampling when the strap is only a few pixels wide.
        const d = Math.min(y, h - 1 - y)
        const selvage = d < 4 || (d > 6 && d < 11)
        const needle = (d === 8 || d === 9) && (x + (y < h / 2 ? 0 : 2)) % 16 < 10
        const rib = Math.cos((y * Math.PI) / 3) * Math.cos((x * Math.PI) / 2)
        const stripe = Math.cos((y * Math.PI) / 6)
        tone = 219 + wash * 19 + 10 * rib + stripe * 12 + speck * 10
        tone += needle ? 42 : selvage ? -76 : d < 7 ? 27 : 0
        height += 47 * rib + 27 * stripe + (needle ? 60 : selvage ? -45 : 0)
        roughness = 162 + 19 * rib + 18 * wash + (selvage ? 23 : 0)
      } else if (fabric) {
        // Diagonal ribs on the suit, coarser crossing yarns on covers.
        // Keep the low-frequency dye variation below the visible folds.
        const cross = Math.cos((x * Math.PI) / 2) * Math.cos((y * Math.PI) / 2)
        const weave = kind === 'duck' ? cross : Math.sin(((x + y) * Math.PI) / 4) * 0.7 + cross * 0.3
        tone = 225 + wash * 23 + fine * 12 + weave * 23 + speck * 18
        height += weave * (kind === 'duck' ? 84 : 56)
        roughness = (kind === 'duck' ? 196 : 229) + fine * 13 + speck * 16
      } else if (kind === 'twill' || web) {
        const warp = Math.cos(x * Math.PI * 0.5)
        const weft = Math.cos(y * Math.PI * 0.5)
        const weave = (warp + weft + Math.sin((x + y) * Math.PI * 0.25)) / 3
        tone += weave * 32 + wash * 22 + speck * 16
        height += weave * 114
        roughness += 62 + fine * 15
        if (web) {
          const d = Math.min(y, h - 1 - y)
          const edge = d < 3 || Math.abs(d - 9) < 2
          const stitch = Math.abs(d - 8) < 2 && x % 8 < 6
          tone += (stitch ? 46 : edge ? -65 : 0) + weft * 11
          height += stitch ? 75 : edge ? -50 : 0
        }
      } else if (kind === 'fleece') {
        tone += fine * 52 + speck * 58
        height += fine * 82 + speck * 70
        roughness = 242
      } else if (kind === 'enamel') {
        tone = 239 + wash * 26 + speck * 14 + (random() < 0.002 ? -102 : 0)
        height = 131 + fine * 4 + speck * 12
        roughness = 94 + wash * 55 + speck * 10
      } else if (kind === 'skin') {
        roughness = 162 - fine * 18
        tone += wash * 15
      } else {
        roughness += 32
      }
      const a = pixels.data,
        b = packed.data
      a[i] = tone + (kind === 'skin' ? 10 : 2)
      a[i + 1] = tone
      a[i + 2] = tone - 3
      a[i + 3] = 255
      b[i] = height
      b[i + 1] = roughness
      b[i + 2] = b[i + 3] = 255
    }
  colour.putImageData(pixels, 0, 0)
  physical.putImageData(packed, 0, 0)
  if (kind === 'enamel' || kind === 'hide') {
    for (let i = 0; i < 110; i++) {
      const x = random() * w,
        y = random() * h
      colour.strokeStyle = i % 3 ? '#3e2f2038' : '#fff7dd80'
      colour.lineWidth = random() + 0.3
      colour.beginPath()
      colour.moveTo(x, y)
      colour.lineTo(x + random() * 11 - 5, y + random() * 9 - 3)
      colour.stroke()
    }
  }
  const map = texture(colour, true),
    relief = texture(physical)
  return { map, roughnessMap: relief, metalnessMap: relief, bumpMap: relief, bumpScale: web ? 0.035 : 0.065 }
}

// A single set of maps belongs to the aircraft, shared by its crew.
// Separate dyes reuse the same physical weave, hide or painted finish.
// The WWII life vest replaces the narrow collar band over water.
export function flightKit(
  service: Service,
  cockpit: Cockpit = service === 'jagd' ? 'bf109' : service === 'usaaf' ? 'p51' : service,
  lifeVest = false,
  aircraft: string = standardAircraft[cockpit],
) {
  const [cap, suit, collar, harness, gloves] = colours[service]
  const maps = new Map<Surface, ReturnType<typeof surface>>()
  function material(name: string, kind: Surface, color: string, roughness = 1) {
    if (!maps.has(kind)) maps.set(kind, surface(kind))
    const m = new T.MeshStandardMaterial({ name, color, side: T.DoubleSide, roughness, ...maps.get(kind) })
    return m
  }
  const jet = isJet(service)
  const visor = new T.MeshPhysicalMaterial({
    name: jet ? 'Smoke visor' : 'Tinted goggle glass',
    color: jet ? '#202f39' : '#343b3c',
    roughness: 0.105,
    metalness: 0.66,
    clearcoat: 1,
    clearcoatRoughness: 0.054,
    envMapIntensity: 1.55,
    side: T.DoubleSide,
  })
  return {
    service,
    aircraft,
    cockpit,
    lifeVest,
    badge: service === 'usaf' ? squadronPatch() : undefined,
    leather: material('Grained flying leather', 'hide', cap, 0.84),
    edge: material('Leather binding', 'hide', '#40291e', 0.79),
    helmet: material('Ivory lacquer', 'enamel', '#f6f3eb'),
    stripe: material('Helmet stripe', 'enamel', '#ba3729'),
    cloth: material('Flying suit', jet ? 'suiting' : 'twill', suit),
    vest: jet
      ? material('Canvas cover', 'duck', collar)
      : lifeVest
        ? material(service === 'usaaf' ? 'Inflatable life vest' : 'Kapok life vest', 'twill', collar)
        : material('Padded vest', 'twill', service === 'jagd' ? suit : collar),
    glove: material('Gauntlet', service === 'usaf' ? 'suiting' : 'hide', gloves),
    lining: material(
      'Collar lining',
      service === 'luftwaffe' ? 'fleece' : jet ? 'suiting' : 'twill',
      service === 'luftwaffe' ? '#d8b990' : service === 'vpaf' ? '#8c8a70' : jet ? '#555839' : '#c8bda0',
    ),
    web: material('Stitched harness', jet ? 'nylon' : 'webbing', harness),
    rubber: material('Moulded rubber', 'rubber', '#282922'),
    mask: material('Oxygen mask', 'rubber', jet ? '#5e6758' : '#565947'),
    skin: material('Skin', 'skin', '#d5956d'),
    steel: paint('#b5b4a9', 0.35, 0.75),
    dark: paint('#27292a', 0.43, 0.49),
    brass: paint('#c09b5f', 0.39, 0.69),
    stitch: paint('#c3a680', 0.88, 0.01),
    visor,
  }
}

// The suits and helmets are built in millimetres. Combine fixed fittings
// with the same finish so a buckle or rivet doesn't cost a separate draw.
export function assemble(parent: T.Group, parts: T.Group, units = 0.001) {
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  for (const part of parts.children) {
    if (!(part instanceof T.Mesh)) continue
    part.updateMatrix()
    const geometry = part.geometry.clone().applyMatrix4(part.matrix)
    if (!geometry.index)
      geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
    if (!batches.has(part.material)) batches.set(part.material, [])
    batches.get(part.material)!.push(geometry)
  }
  const { mesh } = workshop(parent)
  for (const [m, geos] of batches) {
    const part = mesh(mergeGeometries(geos).scale(units, units, units), m)
    part.name = m.name
  }
}

// An embroidered wing and star motif.
function squadronPatch() {
  const c = layer(256, 256)
  c.beginPath()
  c.arc(128, 128, 124, 0, Math.PI * 2)
  c.fillStyle = '#192c48'
  c.fill()
  c.lineWidth = 11
  c.strokeStyle = '#c89140'
  c.stroke()
  c.lineWidth = 4
  c.setLineDash([2, 4])
  c.strokeStyle = '#ffe2a6'
  c.stroke()
  c.fillStyle = '#b14730'
  c.beginPath()
  c.arc(128, 123, 72, 0, Math.PI * 2)
  c.fill()
  for (const s of [1, -1]) {
    c.save()
    c.translate(128, 122)
    c.scale(s, 1)
    c.fillStyle = '#fae1a3'
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.moveTo(32, 16 * i - 19)
      c.lineTo(106 - i * 9, 13 * i - 43)
      c.lineTo(94 - i * 9, 13 * i - 26)
      c.lineTo(32, 16 * i - 7)
      c.fill()
    }
    c.restore()
  }
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 25 : 57
    c.lineTo(128 + Math.sin(a) * r, 121 - Math.cos(a) * r)
  }
  c.fillStyle = '#f9ebce'
  c.fill()
  c.fillStyle = '#1d19252d'
  for (let i = 0; i < 256; i += 3) c.fillRect(i, 0, 1, 256)
  return new T.MeshStandardMaterial({
    name: 'Woven sleeve patch',
    map: texture(c, true),
    roughness: 0.91,
    side: T.DoubleSide,
  })
}
