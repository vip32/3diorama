import * as T from 'three'
import { canopyFrames } from './canopy'
import { consoleDetails } from './consoleDetails'
import { face } from './dashboard'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { opening, sill, skin } from './a1hShape'
import { gull } from './a1hPaint'
import { sheet } from './paint'
import { aviator } from './pilot'
import { flightSeat } from './seat'

const [front, end] = opening
const roof = [
  [front, 1.036],
  [2.52, 1.126],
  [2.953, 1.402],
  [3.3, 1.46],
  [3.56, 1.431],
  [4.3, 1.202],
  [end, 1.063],
]
function pane(x: number, v: number): P {
  const low = section(sill, x)[0],
    top = section(roof, x)[0]
  const t = Math.sin(v * Math.PI)
  const width = skin(x, low)
  return [
    x + 0.115 * t * (top - low),
    low + t * (top - low),
    -Math.cos(v * Math.PI) * width * (1 + 0.113 * t),
  ]
}
function hood(parent: T.Group, kit: FlightKit) {
  const { mesh } = workshop(parent)
  const clear = new T.MeshPhysicalMaterial({
    color: '#afcbcb',
    opacity: 0.173,
    transparent: true,
    depthWrite: false,
    roughness: 0.09,
    metalness: 0.15,
    clearcoat: 1,
  })
  mesh(
    grid(98, 52, (u, v) => [...pane(front + (end - front) * u, v), u, v], true),
    clear,
  ).name = 'Perspex hood'
  canopyFrames(parent, kit, pane, (bar) => {
    for (const x of [2.876, 2.939, 4.611]) bar((u) => [x, u], x === 2.876 ? 0.015 : 0.021, gull)
    for (const s of [-1, 1]) {
      bar((u) => [2.379 + u * (2.876 - 2.379), 0.5 + s * (0.39 - 0.191 * u)], 0.014, '#282929')
      bar((u) => [2.331 + u * (end - 0.015 - 2.331), 0.5 + 0.499 * s], 0.021, gull)
    }
  })
}

// Dimensions on the main instrument board are millimetres. Engine group
// to the right of the primary flying instruments. Readings are illustrative.
function instruments(parent: T.Group, kit: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(2.893, 0.924, 0)
  parent.add(panel)
  const parts = new T.Group()
  const { mesh, rod, block, tube } = workshop(parts)
  const { rubber, steel, dark } = kit
  const w = 650,
    h = 338
  const p = sheet(w / 1000, h / 1000, 3100, 176)
  const { metal, c, rect, disk, line } = p
  c.scale(0.001, 0.001)
  metal.scale(0.001, 0.001)
  metal.fillStyle = '#78bc26'
  metal.fillRect(0, 0, w, h)
  rect('#303233', 0, 0, w, h)
  const at = (x: number, y: number, d = 0): P => [d, h / 2 - y, w / 2 - x]
  const gauges: Parameters<typeof face>[1][] = [
    [227, 76, 37, 'KNOTS', 0.429, 450],
    [317, 76, 41, '', 0.04, 0, 'horizon'],
    [407, 76, 35, 'ALT', 0.26, 10, 'altimeter'],
    [227, 165, 36, 'TURN', 0.44, 0, 'turn'],
    [317, 165, 41, '', 0.24, 0, 'heading'],
    [407, 165, 36, 'CLIMB', 0.519, 6, 'climb'],
    [226, 250, 33, 'GYRO', 0.36, 360],
    [315, 250, 34, 'RADIO', 0.41, 12],
    [406, 250, 33, 'FUEL', 0.78, 30],
    [494, 109, 31, 'MAN IN', 0.61, 60],
    [574, 110, 30, 'RPM', 0.56, 35],
    [494, 193, 31, 'OIL', 0.74, 200],
    [574, 193, 31, 'CYL °C', 0.54, 350],
    [494, 274, 27, 'PRESS', 0.64, 100],
    [574, 274, 27, 'TEMP', 0.7, 120],
    [131, 99, 26, '', 0.41, 12, 'clock'],
    [132, 172, 26, 'OXY', 0.64, 60],
    [64, 172, 26, 'VOLTS', 0.71, 36],
  ]
  rect('#161818', 16, 213, 152, 91)
  rect('#171717', 182, 19, 269, 270)
  for (const dial of gauges) {
    const [x, y, r] = dial
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = x + r * s * 0.856,
          v = y + r * t * 0.856
        disk('#9d9a8c', u, v, 2.34)
        line('#373734', u - 1.6, v - 1.32, u + 1.6, v + 1.32, 1)
      }
    disk('#78776e', x, y, r + 1.1)
    disk('#161817', x, y, r)
    face(c, dial, true)
  }
  for (const [i, name] of ['MAIN', 'AUX', 'PITOT', 'LIGHTS'].entries()) {
    const x = 38 + 36 * i
    c.fillStyle = '#dbd9cd'
    c.font = 'bold 6px sans-serif'
    c.textAlign = 'center'
    c.fillText(name, x, 236)
    rod(at(x, 255), at(x, 255, 5), 8, steel, 7, 6)
    rod(at(x, 255, 4), at(x, 242, 22), 3, dark, 5, 8)
    rod(at(x, 286), at(x, 286, 13), 8, rubber)
  }
  c.fillText('A-1H      137543', 318, 316)
  const fascia = p.finish(0)
  fascia.name = 'Engraved instrument fascia'
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    roughnessMap: fascia.roughnessMap,
    roughness: 0.27,
    clearcoat: 0.71,
  })
  const curve = (u: number) => 5 + 104 * (2 * u - 1) ** 2
  mesh(
    grid(
      45,
      5,
      (u, v) => {
        const y = curve(u) * (1 - v) + v * h
        return [...at(u * w, y), u, y / h]
      },
      true,
    ),
    fascia,
  )
  tube(
    Array.from({ length: 31 }, (_, i) => at((w * i) / 30, curve(i / 30), 2)),
    10,
    rubber,
  )
  for (const [x, y, r] of gauges) {
    const point = (u: number, v: number, d: number): [number, number, number, number, number] => {
      const a = 2 * u * Math.PI
      const px = x + r * v * Math.cos(a),
        py = y + r * v * Math.sin(a)
      return [...at(px, py, d), px / w, py / h]
    }
    mesh(
      grid(36, 4, (u, v) => point(u, 0.868 + 0.154 * v, 8 * Math.sin(v * Math.PI) + 2 * (1 - v))),
      fascia,
    )
    mesh(
      grid(36, 4, (u, v) => point(u, 0.001 + 0.878 * v, 5 - 2 * v * v)),
      glass,
    )
  }
  // Upper coaming, crash pad and reflector sight.
  block([-67, -42, 0], [127, 249, 633], dark, 15)
  block([-52, 126, 0], [96, 68, 336], rubber, 18)
  block([2, 153, 0], [18, 15, 251], rubber, 6)
  block([4, 181, 0], [84, 42, 123], dark, 9)
  rod([0, 202, 0], [0, 215, 0], 39, steel)
  const plate = new T.MeshPhysicalMaterial({
    color: '#adb6ab',
    opacity: 0.28,
    transparent: true,
    depthWrite: false,
  })
  block([34, 248, 0], [5, 106, 131], plate, 1).rotation.z = 0.51
  for (const s of [-1, 1]) {
    rod([59, 202, 65 * s], [10, 294, 65 * s], 4, dark)
    rod([31, 191, 55 * s], [59, 202, 65 * s], 6, dark)
    rod([55, 202, 65 * s], [62, 202, 65 * s], 4, steel)
  }
  assemble(panel, parts)
}

export function cockpit(parent: T.Group) {
  const station = new T.Group()
  station.name = 'Pilot station'
  station.position.set(3.3, 0.73, 0)
  parent.add(station)
  // Navy flight gear and a conventional armour-backed bucket seat.
  const kit = flightKit('usaf', 'usaf', true, 'a1h')
  kit.badge = undefined
  kit.stripe.color.set('#cc4825')
  kit.vest.color.set('#666950')
  aviator(station, kit)
  flightSeat(station, { ...kit, cockpit: 'p51' })
  consoleDetails(station, kit)
  hood(parent, kit)
  instruments(parent, kit)
  const parts = new T.Group()
  const { rod, block, mesh } = workshop(parts)
  const { dark, rubber, steel } = kit
  // Close the footwell below the curved panel. Recess the pedals and
  // their linkages behind the lower lip so they clear the stick.
  block([3.254, 0.463, 0], [0.909, 0.079, 0.692], dark)
  block([2.765, 0.627, 0], [0.083, 0.318, 0.652], dark)
  block([2.869, 0.751, 0], [0.072, 0.026, 0.606], rubber, 0.008)
  for (const s of [-1, 1]) {
    rod([2.849, 0.519, 0.139 * s], [2.873, 0.665, 0.139 * s], 0.012, steel)
    block([2.866, 0.666, 0.139 * s], [0.035, 0.112, 0.12], dark, 0.007).rotation.z = 0.22
    for (let i = 0; i < 5; i++) {
      const y = 0.637 + i * 0.016
      rod([2.887 - (y - 0.66) * 0.22, y, 0.095 * s], [2.887 - (y - 0.66) * 0.22, y, 0.184 * s], 0.003, steel)
    }
  }
  for (const s of [-1, 1]) {
    block([3.27, 0.665, s * 0.328], [0.877, 0.436, 0.061], dark)
    block([3.277, 0.689, s * 0.28], [0.644, 0.068, 0.108], dark)
    rod([3.542, 0.875, s * 0.321], [3.637, 1.057, s * 0.127], 0.017, steel)
  }
  rod([3.017, 0.465, 0], [3.011, 0.854, -0.032], 0.022, steel)
  rod([3.011, 0.835, -0.032], [3.011, 0.955, -0.032], 0.021, rubber)
  rod([3.011, 0.955, -0.032], [3.011, 0.961, -0.032], 0.016, steel)
  rod([3.011, 0.961, -0.032], [3.011, 0.968, -0.032], 0.01, paint('#97251e', 0.38), 0.009)
  rod([3.137, 0.714, 0.234], [3.021, 0.914, 0.234], 0.016, steel)
  rod([3.021, 0.914, 0.267], [3.021, 0.914, 0.184], 0.026, rubber)
  for (const [a, b] of [
    [front, 2.89],
    [3.554, end],
  ]) {
    mesh(
      grid(44, 18, (u, v) => {
        const x = a + (b - a) * u,
          y = section(sill, x)[0]
        return [
          x,
          y + (a === front ? 0.026 : 0.048) * Math.sin(v * Math.PI) * Math.sin(u * Math.PI),
          (1 - 2 * v) * skin(x, y),
          u,
          v,
        ]
      }),
      paint('#333430'),
    )
  }
  block([3.592, 0.718, 0], [0.086, 0.452, 0.674], dark)
  for (const s of [-1, 1]) {
    rod([3.584, 0.989, s * 0.146], [4.353, 1.041, s * 0.072], 0.013, dark)
  }
  block([3.824, 0.999, 0], [0.34, 0.067, 0.196], dark)
  assemble(parent, parts, 1)
}
