import * as T from 'three'
import { assemble, isJet, type FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'

// Seat-local millimetres. The Spitfire has a high door ledge, while
// the Stuka's gun position narrows sharply towards the rear glazing.
// Each row gives the extent fore/aft, deck, ledge height and inner/outer edges.
const stations = {
  raf: [[-278, 216, 293, 310, 285, 313]],
  luftwaffe: [
    [-284, 228, 98, 159, 295, 344],
    [-116, 225, 148, 193, 272, 298],
  ],
  vvs: [
    [-302, 230, 32, 111, 295, 397],
    [-284, 196, 74, 144, 280, 393],
  ],
  usaf: [
    [-347, 166, 45, 154, 288, 373],
    [-347, 166, 106, 201, 288, 373],
  ],
  vpaf: [[-338, 158, 52, 150, 286, 352]],
  bf110: [
    [-310, 214, 84, 166, 236, 355],
    [-260, 183, 81, 146, 269, 356],
  ],
  bf109: [[-292, 188, 112, 172, 248, 296]],
  fw190: [[-306, 204, 86, 160, 256, 332]],
  p38: [[-322, 184, 96, 165, 295, 348]],
  p51: [[-318, 196, 92, 168, 272, 352]],
}

const markings = {
  raf: ['LIGHTS', 'OXYGEN', 'RADIO', 'TRIM'],
  luftwaffe: ['LICHT', 'SAUERSTOFF', 'LUFTSCHR.', 'FUNK'],
  vvs: ['СВЕТ', 'СЕТЬ', 'ШАГ', 'РАДИО'],
  usaf: ['LIGHTS', 'OXYGEN', 'IFF', 'DC BUS', 'UHF', 'AUDIO', 'AUX', 'FUEL'],
  vpaf: ['СВЕТ', 'КИСЛОРОД', 'РАДИО', 'АРК', 'ТОПЛИВО', 'ФОРСАЖ', 'РЛС', 'СРО'],
  bf110: ['LUFTSCHR.', 'KÜHLER', 'LICHT', 'BORDNETZ'],
  bf109: ['SAUERSTOFF', 'FUNK', 'LUFTSCHR.', 'LICHT'],
  fw190: ['SELBSTSCH.', 'FUNK', 'GASHEBEL', 'LICHT'],
  p38: ['TANKS', 'RADIO', 'PROPS', 'MIXTURE'],
  p51: ['FUEL', 'RADIO', 'THROTTLE', 'LIGHTS'],
}

export function consoleDetails(parent: T.Group, kit: FlightKit, rear = false) {
  const { steel, dark, rubber, brass, stripe } = kit
  const service = kit.cockpit
  const jet = isJet(service)
  const gunner = rear && !jet
  const [front, end, deck, height, inner, outer] = stations[service][rear ? 1 : 0]
  const finish = kit.helmet.clone()
  finish.name = 'Scuffed cockpit enamel'
  finish.color.set(
    {
      raf: '#73856b',
      luftwaffe: '#525853',
      vvs: '#768387',
      usaf: '#626a6b',
      vpaf: '#5d6667',
      bf109: '#4b504e',
      bf110: '#727767',
      fw190: '#4b504e',
      p51: '#4f5a47',
      p38: '#45583e',
    }[service],
  )
  finish.roughness = 1
  finish.metalness = 0.28
  const parts = new T.Group()
  const { mesh, rod, tube } = workshop(parts)
  const box = (at: P, size: P, m: T.Material) => mesh(new T.BoxGeometry(...size), m, at)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  const count = gunner ? 1 : jet ? 4 : 2
  canvas.height = count * 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#141719'
  ctx.fillRect(0, 0, 512, 1024)
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const plate = new T.MeshStandardMaterial({
    name: 'Engraved switch plates',
    map,
    roughness: 0.51,
    metalness: 0.24,
  })
  const width = outer - inner
  const length = end - front
  const labels = rear
    ? jet
      ? ['RADAR', 'LIGHTS', 'RANGE', 'IFF', 'UHF', 'INTERCOM', 'AUX', 'AUDIO']
      : service === 'vvs'
        ? ['СВЕТ', 'РАДИО']
        : ['LICHT', 'FUNK']
    : markings[service]
  // One atlas per seat. Each engraved scale and contact shadow is drawn
  // at the matching physical control's centre, even on narrow sidewalls.
  for (const s of [-1, 1]) {
    const z = ((inner + outer) * s) / 2
    const centre = (front + end) / 2
    box([centre, (height + deck) / 2, z], [length, height - deck, width], finish)
    box([centre, height - 4, (inner + 2) * s], [length, 6, 6], dark)
    const rail = (outer - 5) * s
    rod([front, height + 4, rail], [end, height + 4, rail], 5, dark, 5, 8)
    for (let i = 0; i < 5; i++) {
      const x = front + 18 + (i * (length - 36)) / 4
      box([x, height + 4, rail], [10, 12, 12], finish)
      rod([x, height + 10, rail], [x, height + 12, rail], 3.7, steel, 3, 7)
    }
    const narrow = width < 40
    const w = width - (narrow ? 11 : 17)
    const mid = z - (narrow ? 5 : 4) * s
    const h = jet ? 100 : Math.min(140, w * 1.75)
    const y = height + 6
    const left = s > 0
    const quadrant = left && !rear && service !== 'raf' && !jet
    for (let i = 0; i < count; i++) {
      const x = front + 13 + h / 2 + i * (h + 6)
      const offU = left ? 256 : 0,
        offV = i * 256
      box([x, height + 2.5, mid], [h + 3, 5, w + 3], dark)
      mesh(
        grid(
          1,
          1,
          (u, v) => [
            x + (v - 0.5) * h,
            y,
            mid + (0.5 - u) * w,
            (offU + u * 256) / 512,
            (offV + v * 256) / canvas.height,
          ],
          true,
        ),
        plate,
      )
      ctx.save()
      ctx.translate(offU, offV)
      ctx.fillStyle = i % 2 ? '#2b3030' : '#222627'
      ctx.fillRect(2, 2, 252, 252)
      ctx.strokeStyle = '#aaa893'
      ctx.lineWidth = 2
      ctx.strokeRect(9, 9, 238, 238)
      ctx.fillStyle = '#eee4c6'
      ctx.textAlign = 'center'
      ctx.font = 'bold 23px sans-serif'
      const label = labels[(left ? count : 0) + i]
      ctx.fillText(label, 128, 40, 170)
      for (const u of [18, 238])
        for (const v of [18, 238]) {
          ctx.fillStyle = '#99998c'
          ctx.beginPath()
          ctx.arc(u, v, 8, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#151412'
          ctx.fillRect(u - 6, v - 1, 12, 3)
        }
      // Burnished lips, rubbed corners and chips in the stove enamel.
      for (let k = 0; k < 110; k++) {
        const a = (k * 73 + i * 11) % 251
        const b = 6 + Math.sin(k * 57 + offV) * 4
        ctx.fillStyle = k % 3 ? '#c1c3b56a' : '#0b0c0eb0'
        if (k % 2) ctx.fillRect(k % 4 === 1 ? b : 256 - b, a, 2, 2 + (k % 7))
        else ctx.fillRect(a, k % 4 === 0 ? b : 256 - b, 3 + (k % 5), 2)
      }
      const gate = quadrant && i === 0
      const rotary = !gate && i % 2 === 0 && w > 30
      if (rotary) {
        ctx.fillStyle = '#dfd8bd'
        for (let k = -5; k <= 5; k++) {
          ctx.save()
          ctx.translate(128, 128)
          ctx.rotate(k * 0.47)
          ctx.fillRect(-3, -78, 6, k % 2 ? 10 : 17)
          ctx.restore()
        }
        const r = w * 0.16,
          a = i * 0.86 + s * 0.57
        rod([x, y, mid], [x, y + 4, mid], r * 1.35, steel, r * 1.19, 14)
        rod([x, y + 4, mid], [x, y + 18, mid], r, dark, r * 0.93, 14)
        box([x, y + 17, mid], [r * 2, 8, r * 0.72], rubber).rotation.y = a
        box([x, y + 21, mid], [r * 1.5, 1.3, 1.7], kit.helmet).rotation.y = a
      } else {
        const n = w > 60 ? 3 : w > 20 ? 2 : 1
        for (let j = 0; j < n; j++) {
          const u = ((j + 0.5) * 256) / n
          const c = mid + (0.5 - u / 256) * w
          ctx.fillStyle = '#080a0b'
          if (gate) ctx.fillRect(u - 10, 63, 20, 161)
          else {
            ctx.beginPath()
            ctx.arc(u, 133, 26, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#d9cdb6'
            ctx.fillRect(u - 4, 73, 8, 18)
            ctx.strokeRect(u - 6, 181, 12, 13)
          }
          const dx = gate ? (j - 0.8) * h * 0.19 : (i + j) % 2 ? 6 : -5
          const lift = gate ? 51 - j * 8 : 17
          rod([x, y, c], [x, y + 5, c], 6, steel, 5, 6)
          rod([x, y + 4, c], [x + dx, y + lift, c], 2, steel, 3, 7)
          rod(
            [x + dx, y + lift - 1, c],
            [x + dx, y + lift + (gate ? 15 : 6), c],
            gate ? 8 : 4,
            gate && j === 0 ? stripe : rubber,
            gate ? 7 : 4,
            9,
          )
        }
      }
      ctx.restore()
    }
    // Clipped harness runs from the aft connector box down through the sill.
    const run = front + 13 + count * (h + 6)
    if (!jet && end - run > 83) {
      const size = Math.min(82, end - run - 39)
      box([end - size / 2 - 9, height + 16, mid], [size, 36, w + 2], finish)
      box([end - size / 2 - 9, height + 35, mid], [size - 5, 4, w - 2], dark)
      for (let j = 0; j < 5; j++)
        box([end - 18 - (j * (size - 20)) / 4, height + 37, mid], [2, 2, w * 0.68], rubber)
      for (const d of [-1, 1]) {
        if (narrow && d > 0) continue
        const c = mid + (narrow ? 0 : w * 0.19 * d)
        const at = end - size - 10
        tube(
          [
            [at, height + 18, c],
            [at - 22, height + 21, c],
            [run + 9, height + 11, c],
            [run + 3, height - 1, c],
          ],
          3.5,
          d < 0 ? rubber : dark,
        )
        rod([at - 7, height + 18, c], [at + 2, height + 18, c], 5.5, d < 0 ? brass : steel, 6, 8)
      }
    }
    // Cable clamps, hose couplings and the breaker guard along the inboard edge.
    if (!narrow) {
      const wall = (inner + 3) * s
      const pipe = (inner - 4) * s
      const py = height - 19
      rod([front + 4, py, pipe], [end - 5, py, pipe], 4.6, rubber, 4.6, 8)
      for (let i = 0; i < 5; i++) {
        const x = front + 19 + (i * (length - 38)) / 4
        box([x, py, wall], [12, 26, 10], finish)
        rod([x - 4, py, pipe], [x + 4, py, pipe], 5.5, steel, 5.5, 8)
        rod([x, height - 7, wall], [x, height - 7, wall - 7 * s], 3.2, steel, 3.2, 6)
      }
    }
    if (jet) {
      // Tie the shafts of the existing hand controls into the pedestal.
      if (left || rear) {
        const x = rear ? -324 : -303
        const base = rear ? 205 : 215
        const py = rear ? 103 : 82
        box([x, py - 16, s * (inner + base) * 0.5], [53, 48, inner - base + 24], dark)
        rod([x, py - 5, s * base], [x, py + 12, s * base], 24, rubber, 18, 14)
        rod([x, py + 9, s * base], [x, py + 12, s * base], 19, steel, 19, 14)
      }
      // Ball vent and hose bezel above each bank of console switches.
      const x = end - 34
      rod([x, height, mid], [x, height + 26, mid], 27, finish, 25, 18)
      rod([x, height + 26, mid], [x, height + 29, mid], 24, steel, 23, 18)
      rod([x, height + 29, mid], [x, height + 31, mid], 21, rubber, 20, 18)
      for (const d of [-12, -4, 4, 12])
        box([x + d, height + 32, mid], [2, 4, Math.sqrt(400 - d * d) * 2], dark)
    }
    if (quadrant) {
      // The propeller control sits over a curved gate on the pilot's left.
      // Keep the arc outside the gauntlet's sweep.
      const railZ = mid + w * (w > 60 ? 1 / 3 : 1 / 4)
      const x0 = front + 13 + h / 2
      for (const z of [railZ + 7, railZ - 7]) {
        tube(
          [
            [x0 - h * 0.39, y, z],
            [x0 - h * 0.31, y + 20, z],
            [x0, y + 26, z],
            [x0 + h * 0.31, y + 20, z],
            [x0 + h * 0.39, y, z],
          ],
          2,
          steel,
        )
      }
    }
    if (service === 'raf' && left) {
      // Port door catch. The cam and its grip sit above the door lining.
      rod([-147, 315, 285], [-147, 315, 301], 12, dark, 12, 16)
      rod([-147, 315, 282], [-147, 315, 289], 7, steel, 7, 10)
      rod([-147, 315, 287], [-119, 343, 287], 6, finish, 5, 8)
      rod([-119, 343, 287], [-35, 343, 287], 5.5, dark, 5.5, 10)
      for (let j = 0; j < 7; j++) {
        const x = -107 + 10 * j
        rod([x, 343, 287], [x + 5, 343, 287], 6.3, rubber, 6.3, 9)
      }
    }
  }
  assemble(parent, parts)
}
