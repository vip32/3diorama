import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { assemble, isJet, type FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'

// Use the same scratched lacquer, hide and weave maps as the crew. Only
// the dye, sheen and metal content change between the different fittings.
function finishes(kit: FlightKit) {
  function tint(base: T.MeshStandardMaterial, name: string, colour: string, metalness = 0) {
    const m = base.clone()
    m.name = name
    m.color.set(colour)
    m.metalness = metalness
    return m
  }
  const armour = {
    raf: '#61705a',
    luftwaffe: '#464a45',
    vvs: '#607270',
    usaf: '#343435',
    vpaf: '#3d4240',
    bf109: '#3f4342',
    bf110: '#696d5d',
    fw190: '#3f4342',
    p51: '#3c4239',
    p38: '#41513c',
  }
  return {
    shell: tint(kit.helmet, 'Seat frame', armour[kit.cockpit], 0.32),
    cushion: tint(kit.leather, 'Headrest hide', kit.cockpit === 'luftwaffe' ? '#47352a' : '#2c2926'),
    bucket: kit.cockpit === 'raf' ? tint(kit.helmet, 'Pressed resin seat', '#87422a') : kit.dark,
    curtain: kit.cockpit === 'usaf' ? curtainCord() : null,
  }
}

// The safety bands spiral around the cord rather than cutting across it.
// TubeGeometry runs u along the loop and v around its cross-section.
function curtainCord() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const p = c.getContext('2d')!
  p.fillStyle = '#e9b23c'
  p.fillRect(0, 0, c.width, c.height)
  p.transform(1, 0, 0.5, 1, 0, 0)
  p.fillStyle = '#211e17'
  for (let x = -32; x < 256; x += 32) p.fillRect(x, 0, 16, 64)
  const map = new T.CanvasTexture(c)
  map.flipY = false
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ name: 'Face curtain braid', map, roughness: 0.74 })
}

const materials = new WeakMap<FlightKit, ReturnType<typeof finishes>>()

// The rear Il-2 gunner sat on a transverse canvas sling behind the
// armoured partition. Its loaded centre meets the flattened trouser legs.
function gunnerSling(parent: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, tube, rod, block } = workshop(parts)
  const canvas = kit.web.clone()
  canvas.name = 'Gunner canvas sling'
  canvas.color.set('#817354')
  const surface = (u: number, v: number): P => {
    const z = 2 * v - 1,
      x = 2 * u - 1
    return [-28 + 92 * x, -3 + 41 * z ** 4 + 1.3 * x * x + 0.9 * Math.sin(x * 11) * z * z, 251 * z]
  }
  mesh(
    grid(16, 44, (u, v) => [...surface(u, v), u, v * 2], true),
    canvas,
  )
  for (const u of [0, 1]) {
    tube(
      Array.from({ length: 45 }, (_, i) => surface(u, i / 44)),
      2.2,
      canvas,
    )
    tube(
      Array.from({ length: 45 }, (_, i) => surface(0.038 + 0.924 * u, i / 44)),
      0.85,
      kit.web,
    )
  }
  for (const side of [-1, 1]) {
    const z = 251 * side
    rod([-131, 39, z], [75, 39, z], 7, kit.steel)
    for (const x of [-128, 72]) {
      block([x, 35, 260 * side], [17, 39, 26], kit.dark, 3)
      rod([x, 35, z], [x, 35, 244 * side], 6, kit.steel, 5, 8)
    }
    // Fold the cloth over the retaining bar toward the sidewall.
    mesh(
      grid(
        8,
        12,
        (u, v) => {
          const a = v * Math.PI
          return [-28 + 92 * (2 * u - 1), 39 + 7 * Math.sin(a), z - 7 * side * Math.cos(a), u, v * 0.12]
        },
        side > 0,
      ),
      canvas,
    )
  }
  assemble(parent, parts)
}

// In the local pilot frame, in millimetres. Gunner seats are already
// turned with the crew, while both Phantom stations face forward.
export function flightSeat(parent: T.Group, kit: FlightKit, rear = false) {
  if (rear && kit.aircraft === 'il2') return gunnerSling(parent, kit)
  if (!materials.has(kit)) materials.set(kit, finishes(kit))
  const { shell, cushion, bucket, curtain } = materials.get(kit)!
  const { steel, dark, rubber, edge, leather, web } = kit
  const service = kit.cockpit
  const raf = service === 'raf',
    vvs = service === 'vvs',
    jet = isJet(service)
  const parts = new T.Group()
  const { mesh, rod, tube } = workshop(parts)
  const sides = [-1, 1]
  function box(at: P, size: P, m: T.Material, radius = 0, rake = 0) {
    const g = radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size)
    const b = mesh(g, m, at)
    b.rotation.z = -rake
    return b
  }

  // Rounded leather head bolster, with a tucked seam and a bound bead
  // following the same cross section. The RAF pad is circular.
  function bolster(x: number, y: number, width: number, height: number, depth: number) {
    const power = raf ? 1 : 0.46
    const signed = (v: number) => Math.sign(v) * Math.abs(v) ** power
    function point(u: number, v: number): P {
      const t = 2 * Math.PI * u
      const r = 1 - 0.17 * v ** 4
      const h = y + height * signed(Math.cos(t)) * r
      // Set the rear of the pad flush against the sloping armour.
      const offset = curtain ? 0 : ((h - 440) * 0.1 * (v + 1)) / 2
      return [x + depth * v + offset, h, width * signed(Math.sin(t)) * r]
    }
    mesh(
      grid(40, 10, (u, v) => [...point(u, 2 * v - 1), u * 2, v * 0.5]),
      cushion,
    )
    // Slightly crowned face with a shallow compression hollow at the centre.
    mesh(
      grid(40, 10, (u, v) => {
        const [a, b, c] = point(u, -1)
        const bulge = (1 - v * v) * (4 + 16 * v * v)
        return [a - bulge, y + (b - y) * v, c * v, 0.5 + (c * v) / 260, 0.5 + ((b - y) * v) / 260]
      }),
      cushion,
    )
    for (const v of [-0.86, 0.65]) {
      const path = Array.from({ length: 40 }, (_, i) => new T.Vector3(...point(i / 40, v)))
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 48, 2.8, 6, true), raf ? edge : leather)
    }
  }

  // Link the shoulder straps to a bolted crossbar. The slots are recessed
  // into the upper edge of the fluted seat cushion.
  const anchor = raf ? 211 : jet ? 197 : 166
  const half = raf ? 190 : jet ? 185 : 215
  const rake = jet ? 0.14 : 0.1
  const back = (y: number) => anchor + (y - 331) * Math.tan(rake)
  box([back(202) + 32, 202, 0], [32, 328, half * 2], raf ? bucket : shell, 13, rake)
  const w = (half - 12) * 0.4
  for (let i = -2; i <= 2; i++) {
    box([back(195) + 5, 195, i * w], [44, 292, w - 1], jet ? kit.vest : leather, 20, rake)
  }
  rod([anchor, 350, -half], [anchor, 350, half], 9, dark)
  for (const s of sides) {
    const z = s * (half - 9)
    box([back(204), 204, z], [65, 318, 20], raf ? bucket : shell, 8, rake)
    for (const y of [195, 278, 345]) {
      rod([back(y), y, z], [back(y), y, z + s * 14], 7, steel, 5, 8)
    }
    box([anchor, 337, 94 * s], [24, 33, 65], rubber, 5)
    mesh(
      grid(12, 2, (u, v) => {
        const a = u * Math.PI
        return [anchor - 15 * Math.cos(a), 331 + 32 * Math.sin(a), s * 94 + 44 * (v - 0.5), 0.5 * u, v]
      }),
      web,
    )
    rod([anchor - 15, 346, 66 * s], [anchor - 15, 346, 122 * s], 3, steel, 3, 8)
  }

  if (curtain) {
    // Twin seat guides, parachute pack and exposed metal cheeks of the
    // headbox. Keep the two pulls forward of the box and clear of the visor.
    box([264, 465, 0], [119, 296, 297], shell, 15, 0.115)
    box([227, 487, 0], [79, 252, 280], kit.vest, 23)
    bolster(171, 483, 127, 108, 27)
    box([235, 607, 0], [133, 27, 278], rubber, 10)
    for (const s of sides) {
      const z = 163 * s
      box([299, 328, z], [48, 558, 32], dark, 6, 0.11)
      rod([266, 91, 178 * s], [320, 586, 178 * s], 10, steel)
      box([234, 475, 145 * s], [111, 235, 15], shell, 7, 0.1)
      for (const y of [385, 556]) {
        for (const x of [206, 260]) rod([x, y, 150 * s], [x, y, 157 * s], 7, steel, 6, 6)
      }
      // Captive pin and flexible service line, clipped to each guide.
      tube(
        [
          [206, 565, 155 * s],
          [241, 531, 164 * s],
          [278, 480, 183 * s],
          [287, 351, 186 * s],
          [266, 242, 165 * s],
        ],
        7,
        rubber,
      )
      rod([206, 563, 155 * s], [206, 563, 167 * s], 10, kit.stripe, 9, 10)
      box([230, 434, 154 * s], [54, 35, 7], dark)
      rod([230, 434, 157 * s], [230, 434, 163 * s], 14, kit.brass, 13, 16)
      rod([230, 434, 163 * s], [230, 434, 167 * s], 7, dark, 6, 6)
      const loop = new T.CatmullRomCurve3([
        new T.Vector3(181, 607, 17 * s),
        new T.Vector3(140, 629, 18 * s),
        new T.Vector3(113, 662, 66 * s),
        new T.Vector3(122, 654, 115 * s),
        new T.Vector3(165, 618, 137 * s),
        new T.Vector3(192, 603, 112 * s),
      ])
      mesh(new T.TubeGeometry(loop, 36, 9, 10), curtain)
      for (const lateral of [17, 112]) box([186, 606, lateral * s], [39, 21, 25], dark, 4)
    }
  } else {
    // Taper the armour above the shoulder line to clear the rounded hood.
    const top = raf ? 603 : vvs ? (rear ? 562 : 571) : rear ? 587 : 611
    const x = raf ? 274 : 226
    const plate = box([x, 0, 0], [22, top - 313, half * 2], shell, 9)
    const pos = plate.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + (top + 313) / 2
      const taper = T.MathUtils.smoothstep(y, 385, top)
      pos.setXYZ(i, pos.getX(i) + (y - 440) * 0.1, y, pos.getZ(i) * (1 - taper * (raf ? 0.43 : 0.35)))
    }
    plate.geometry.computeVertexNormals()
    const cy = top - (raf ? 85 : 103)
    bolster(x - 43, cy, raf ? 73 : vvs ? 104 : 110, raf ? 73 : 91, 34)
    for (const s of sides) {
      const pin = (y: number, z: number) => {
        const a = x + (y - 440) * 0.1
        rod([a - 15, y, z * s], [a + 15, y, z * s], 5.5, steel, 5.5, 8)
      }
      pin(top - 22, raf ? 91 : 122)
      pin(cy, raf ? 112 : 145)
      pin(380, half - 23)
      box([x + 13, 420, 73 * s], [12, 188, 21], shell, 4, 0.1)
      if (vvs) {
        const foot: P = [225, 133, s * 268],
          lug: P = [244, 473, s * 103]
        rod(foot, lug, 14, shell)
        rod(lug, [242, 433, s * 122], 18, steel)
        box(lug, [36, 32, 44], shell, 6)
        rod([243, 473, s * 103], [267, 473, s * 103], 8, dark, 8, 6)
      } else {
        rod([x + 9, 390, s * 141], [x + 26, top - 29, s * 86], 8, shell)
        box([x + 26, top - 31, s * 86], [14, 30, 25], dark, 4)
        rod([x + 31, top - 31, s * 86], [x + 37, top - 31, s * 86], 7, steel, 6, 6)
      }
    }
  }
  assemble(parent, parts)
}
