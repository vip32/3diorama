import * as T from 'three'
import { canopyFrames } from './canopy'
import { consoleDetails } from './consoleDetails'
import { face } from './dashboard'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { opening, sill, skin } from './f5aShape'
import { sheet } from './paint'
import { aviator } from './pilot'

const { PI, sin, cos } = Math
const { lerp } = T.MathUtils
const sides = [-1, 1]
const [front, back] = opening
const tan = '#af8454'
const green = '#343e2c'
const seal = '#232423'
const seatX = 5.73,
  seatY = 0.333
const panelX = 5.314,
  panelY = 0.546

// The NASA side elevation locates the pilot's eye at station 5.62, height
// .815. The sightline crosses a continuous windshield ahead of the bow.
const crown = [
  [front, 0.505],
  [4.25, 0.551],
  [4.55, 0.688],
  [4.83, 0.81],
  [5.12, 0.931],
  [5.31, 0.993],
  [5.59, 1.039],
  [5.93, 1.055],
  [6.24, 1.054],
  [back, 1.04],
]

function pane(x: number, v: number): P {
  const high = section(crown, x)[0]
  const low = section(sill, x)[0]
  const half = skin(x, low)
  const t = PI * (v - 0.5)
  return [x, low + (high - low) * Math.max(0, cos(t)) ** 0.81, half * sin(t)]
}

// The lifting hood carries a solid tapered tail, including the hinge.
// Unlike the fixed windshield the rear edge leans appreciably aft.
const hoop = (v: number) => 6.095 + 0.111 * sin(PI * v)
function glazing(root: T.Group, kit: FlightKit, skins?: T.Material[]) {
  const { mesh } = workshop(root)
  const paneGlass = new T.MeshPhysicalMaterial({
    color: '#a0b7bc',
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  })
  mesh(
    grid(
      92,
      54,
      (u, v) => {
        const x = lerp(front, hoop(v), u)
        return [...pane(x, v), u, v]
      },
      true,
    ),
    paneGlass,
  ).name = 'Perspex hood'
  canopyFrames(root, kit, pane, (bar) => {
    bar((v) => [5.09 + 0.004 * sin(PI * v), v], 0.024, tan)
    bar((v) => [5.143 + 0.004 * sin(PI * v), v], 0.023, tan)
    bar((v) => [hoop(v), v], 0.026, tan)
    for (const v of [0, 1]) {
      bar((u) => [lerp(front, 5.108, u * u), v], 0.017, seal)
      bar((u) => [lerp(5.11, hoop(v), u), v], 0.032, tan)
    }
  })
  const fairing = sheet(0.7, 1.62, 850, 510)
  fairing.rect(green, 0, 0, 0.7, 1.62)
  fairing.path(tan, 'M0 0 H.193 Q.162 .176 .109 .217 T.13 .463 Q.228 .76 .171 1.001 T.193 1.62 H0 Z')
  fairing.joint(0.034, 0, 0.034, 1.62)
  for (const z of [0.02, 0.049, 0.62]) fairing.rivets(z, 0, z, 1.62, 0.061, 0.0037)
  for (const y of [0.23, 1.39]) {
    fairing.panel(0.161, y - 0.05, 0.14, 0.1, 0.017)
    for (const x of [0.176, 0.284])
      for (const q of [-1, 1]) {
        fairing.disk('#292e24', x, y + q * 0.029, 0.005)
        fairing.disk('#928b70', x, y + q * 0.029, 0.0035)
      }
  }
  const enamel = fairing.finish(0.12)
  enamel.name = 'Painted canopy hinge cover'
  mesh(
    grid(
      40,
      54,
      (u, v) => {
        const x = lerp(hoop(v), back, u)
        return [...pane(x, v), u, v]
      },
      true,
    ),
    enamel,
  ).name = 'Hood fairing'
  skins?.push(enamel)
  // Recess the cockpit below the two sills. Decks cover the fuselage
  // cavities forward of the instrument panel and behind the seat.
  const parts = new T.Group()
  const w = workshop(parts)
  const lining = kit.helmet.clone()
  lining.name = 'Cockpit sidewalls'
  lining.color.set('#737a7c')
  const { steel, rubber, dark } = kit
  // Footwell extends under the instrument panel to the rudder controls.
  const floor = seatY - 0.32
  for (const s of sides) {
    const rail = (x: number) => pane(x, (s + 1) / 2)
    w.mesh(
      grid(
        90,
        6,
        (u, v) => {
          const x = lerp(4.44, 6.37, u)
          const [, y, z] = rail(x)
          return [x, lerp(y, floor - 0.007, v), lerp(z, 0.385 * s, v), u, v]
        },
        s < 0,
      ),
      lining,
    )
    w.tube(
      Array.from({ length: 42 }, (_, i) => {
        const [x, y, z] = rail(lerp(4.48, 6.232, i / 41))
        return [x, y - 0.012, z - s * 0.014]
      }),
      0.009,
      rubber,
    )
    for (const x of [5.182, 5.356, 5.74, 5.926]) {
      const [, y, z] = rail(x)
      w.rod([x - 0.042, y, z], [x + 0.042, y + 0.006, z], 0.0075, steel)
    }
  }
  w.block([5.47, floor - 0.0175, 0], [1.56, 0.035, 0.775], dark, 0.004)
  for (const x of [seatX - 0.66, 6.128]) {
    w.mesh(
      grid(
        48,
        6,
        (u, v) => {
          const top = x < 6 ? 0.576 : 0.456
          const half = x < 6 ? 0.39 : skin(hoop(0), section(sill, hoop(0))[0])
          return [x, lerp(floor - 0.01, top, v), (2 * u - 1) * lerp(0.39, half, v), u, v]
        },
        x < 6,
      ),
      dark,
    )
  }
  // The aft partition meets the edge of the glazing at the arch.
  w.mesh(
    grid(48, 4, (u, v) => {
      const [x, y, z] = pane(hoop(u), u)
      return [lerp(6.128, x, v), lerp(0.456, y, v), z, u, v]
    }),
    dark,
  )
  assemble(root, parts, 1)
}

// The early single-seat cockpit has analogue flight instruments, paired
// J85 engine gauges and an optical sight. Face and seat layout after
// Lucio Alfieri's F-5A/B walkaround, frames 01, 02, 07 and 08. Readings,
// labels and small fittings are interpretations. All panel units are mm.
function instruments(root: T.Group, kit: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(panelX, panelY, 0)
  root.add(panel)
  const parts = new T.Group()
  const { mesh, rod, block, tube } = workshop(parts)
  const { rubber, dark, steel } = kit
  const yellow = paint('#e9b533', 0.52, 0.17)
  const w = 626,
    h = 311
  const at = (x: number, y: number, d = 0): P => [d, h / 2 - y, w / 2 - x]
  const p = sheet(w / 1000, h / 1000, 3300, 1968)
  const { c, metal, rect, disk, line, random } = p
  c.scale(0.001, 0.001)
  metal.scale(0.001, 0.001)
  rect('#828787', 0, 0, w, h)
  metal.fillStyle = '#82a543'
  metal.fillRect(0, 0, w, h)

  function text(msg: string, x: number, y: number, size = 4.8, ink = '#efe9d2') {
    c.fillStyle = ink
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(msg, x, y)
  }
  function screw(x: number, y: number) {
    const angle = random() * PI,
      dx = 1.6 * cos(angle),
      dy = 1.6 * sin(angle)
    disk('#171a1a', x, y, 2.4)
    disk('#8d8d85', x, y, 1.85)
    line('#202020', x - dx, y - dy, x + dx, y + dy, 0.8)
    metal.fillStyle = '#a449bf'
    metal.fillRect(x - 1.6, y - 1.6, 3.2, 3.2)
  }
  function plaque(x: number, y: number, a: number, b: number, color = '#242626') {
    rect('#17191a', x - 1, y - 1, a + 2, b + 2)
    rect(color, x, y, a, b)
    line('#a29d89', x, y, x + a, y, 0.55)
    for (const px of [x + 5, x + a - 5]) for (const py of [y + 5, y + b - 5]) screw(px, py)
  }
  function knob(x: number, y: number, r: number) {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.69
      line(
        '#d8d5be',
        x + sin(a) * (r + 2),
        y - cos(a) * (r + 2),
        x + sin(a) * (r + 5),
        y - cos(a) * (r + 5),
        1,
      )
    }
    rod(at(x, y), at(x, y, 5), r + 1, steel, r, 16)
    rod(at(x, y, 5), at(x, y, 17), r, rubber, r - 1, 12)
    block(at(x, y - 2, 17), [1.2, r, 1.3], kit.helmet, 0.3)
  }
  // Removable flight instrument cluster. The right half of the fascia
  // carries the closely spaced banks of small circular instruments.
  plaque(161, 16, 244, 160, '#373b3a')
  plaque(162, 181, 70, 55)
  plaque(238, 181, 102, 55)
  plaque(347, 180, 57, 51)
  const dials: Parameters<typeof face>[1][] = [
    [201, 58, 35, 'KNOTS', 0.51, 600],
    [282, 58, 38, '', 0, 0, 'horizon'],
    [364, 58, 35, 'ALT', 0.51, 10, 'altimeter'],
    [202, 136, 35, '', 0.19, 0, 'heading'],
    [283, 136, 37, '', 0.19, 0, 'heading'],
    [364, 136, 35, 'UP', 0.49, 6, 'climb'],
    [196, 208, 24, '', 0.38, 12, 'clock'],
    [375, 205, 23, 'TURN', 0.54, 0, 'turn'],
    [88, 75, 25, 'G', 0.36, 10],
    [137, 83, 21, 'VOLTS', 0.7, 40],
    [90, 127, 23, 'O₂', 0.7, 500],
    [136, 131, 22, 'PRESS', 0.58, 20],
    [36, 133, 22, 'CABIN', 0.38, 20],
  ]
  function pair(x: number, y: number, msg: string, value: number, limit: number) {
    for (const j of [0, 1]) dials.push([x + 48 * j, y, 21, msg, value + j * 0.017, limit])
  }
  pair(431, 49, 'RPM', 0.81, 100)
  pair(431, 94, 'EGT', 0.65, 10)
  pair(431, 139, 'FLOW', 0.41, 8)
  pair(431, 184, 'NOZ', 0.28, 100)
  pair(527, 94, 'FUEL', 0.73, 10)
  pair(527, 139, 'OIL', 0.66, 100)
  pair(527, 184, 'HYD', 0.69, 4)
  for (const x of [76, 129]) {
    plaque(x - 23, 160, 46, 57)
    text(x === 76 ? 'SIGHT' : 'RETICLE', x, 170)
    text(x === 76 ? 'POWER' : 'BRIGHT', x, 177)
    knob(x, 198, 10)
  }
  plaque(12, 168, 38, 51)
  for (let i = 0; i < 3; i++) {
    rect('#0f1414', 20, 174 + i * 13, 22, 10)
    text(['NOSE', 'LEFT', 'RIGHT'][i], 31, 179 + i * 13, 4)
  }
  plaque(20, 227, 131, 68)
  for (const x of [43, 84, 124]) {
    text(x === 43 ? 'GEAR' : x === 84 ? 'FLAPS' : 'BRAKE', x, 239)
    rod(at(x, 258), at(x, 258, 5), 6, steel, 5, 8)
    rod(at(x, 258, 5), at(x, 251, 20), 2, dark, 3.8, 8)
  }
  for (const x of [47, 117]) {
    disk('#d7d6bc', x, 283, 7.5)
    rod(at(x, 283), at(x, 283, 4), 6, steel)
    rod(at(x, 283, 4), at(x, 283, 7), 4, kit.stripe)
  }
  // An air-driven heading indicator and a separate radio compass leave
  // the lower central panel clear for the course and heading selectors.
  for (const x of [259, 316]) {
    text(x === 259 ? 'COURSE' : 'HEADING', x, 191)
    rect('#101112', x - 13, 197, 26, 10)
    text(x === 259 ? '1 3 0' : '0 6 8', x, 202, 7)
    knob(x, 221, 6)
  }
  plaque(160, 245, 245, 57)
  for (let i = 0; i < 5; i++) {
    const x = 187 + i * 47
    text(['TACAN', 'MODE', 'VOLUME', 'CHANNEL', 'ADF'][i], x, 255)
    knob(x, 280, i === 3 ? 12 : 8)
  }
  plaque(416, 216, 184, 76)
  for (let j = 0; j < 2; j++) {
    text(j ? 'RIGHT GENERATOR' : 'LEFT GENERATOR', 458 + j * 95, 226, 4.7)
    for (let i = 0; i < 3; i++) {
      const x = 438 + i * 24 + j * 91
      text(['ON', 'NORM', 'AUTO'][i], x, 240)
      rod(at(x, 252), at(x, 252, 4), 6, steel, 5, 6)
      rod(at(x, 252, 4), at(x, 246, 15), 1.85, steel, 2.4, 8)
      text(['OFF', 'TEST', 'OFF'][i], x, 267)
    }
  }
  for (let i = 0; i < 5; i++) {
    rect('#101113', 424 + i * 32, 275, 29, 11)
    text(['L OIL', 'L FIRE', 'DC', 'R FIRE', 'R OIL'][i], 438 + i * 32, 280, 4.5, '#9b6150')
  }
  // Slotted case fasteners, enamel chips and bezel contact shadows.
  for (const dial of dials) {
    const [x, y, r] = dial
    for (const s of sides) for (const t of sides) screw(x + s * 0.785 * r, y + t * 0.785 * r)
    disk('#121313', x, y, r + 1.25)
    disk('#706f65', x, y, r)
    disk('#191a1a', x, y, r - 1)
    face(c, dial, true)
  }
  // The RMI has a pair of bearing pointers on a rotating compass card.
  disk('#1a1b1a', 202, 136, 15.9)
  line('#c4bd90', 189, 115, 215, 157, 1.4)
  line('#e1ad4e', 178, 147, 226, 125, 1.9)
  line('#e1ad4e', 225, 125, 219, 124, 1.8)
  line('#e1ad4e', 225, 125, 222, 130, 1.8)
  disk('#131515', 202, 136, 3.8)
  disk('#655e50', 202, 136, 2.4)
  // Course bar on the heading indicator. The card repeats the RMI heading.
  line('#c4bd90', 256, 150, 310, 122, 1.55)
  line('#c4bd90', 309, 122, 304, 121, 1.55)
  line('#c4bd90', 309, 122, 306, 127, 1.55)
  for (let i = -2; i <= 2; i++) disk('#dfddc2', 283 + i * 3, 136 + i * 6, 0.83)
  for (let i = 0; i < 119; i++) {
    const x = 15 + 595 * random(),
      y = 24 + 275 * random()
    if (dials.some(([a, b, r]) => Math.hypot(x - a, y - b) < r)) continue
    rect('#c4b79987', x, y, 0.6 + random() * 1.7, 0.34 + random() * 0.5)
  }
  const fascia = p.finish(0)
  fascia.name = 'Engraved instrument fascia'
  fascia.bumpScale = 0.035
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    roughnessMap: fascia.roughnessMap,
    roughness: 0.25,
    clearcoat: 0.52,
    clearcoatRoughness: 0.12,
  })

  const edge = (u: number) => 7.5 + 90 * (2 * u - 1) ** 4
  for (const x of [11, w - 11]) {
    for (let i = 0; i < 5; i++) rod(at(x, 113 + 43 * i, -0.4), at(x, 113 + 43 * i, 1.6), 2.7, steel, 2.3, 8)
  }
  mesh(
    grid(
      60,
      4,
      (u, v) => {
        const y = lerp(edge(u), h, v)
        return [...at(w * u, y), u, y / h]
      },
      true,
    ),
    fascia,
  )
  // The black coaming tapers into the small point at the screen foot.
  mesh(
    grid(
      64,
      36,
      (u, v) => {
        const x = lerp(front, panelX, v)
        const [, y, z] = at(w * u, edge(u))
        const low = section(sill, x)[0]
        const width = Math.min(skin(x, low) * 0.95, (w / 2) * 0.001)
        const ledge = Math.max(0, 0.499 - low) * Math.min(1, v * 5) * (1 - (2 * u - 1) ** 6)
        return [
          (x - panelX) * 1000,
          lerp((low - panelY - 0.007 + ledge) * 1000, y, v ** 3),
          (z * width * 2000) / w,
          u,
          v,
        ]
      },
      true,
    ),
    rubber,
  )
  tube(
    Array.from({ length: 61 }, (_, i) => at((w * i) / 60, edge(i / 60), 3)),
    7.3,
    rubber,
  )
  for (const s of sides) {
    // Close the recess between the panel shroud and the screen seal.
    mesh(
      grid(
        52,
        4,
        (u, v) => {
          const x = lerp(front, panelX, u)
          const low = section(sill, x)[0]
          const half = skin(x, low)
          const width = Math.min(half * 0.95, w * 0.0005)
          const ridge = lerp(low - 0.007, panelY + (h * 0.5 - edge(0)) * 0.001, u ** 3)
          return [
            (x - panelX) * 1000,
            (lerp(ridge, low - 0.006, v) - panelY) * 1000,
            s * lerp(width, half, v) * 1000,
            u,
            v,
          ]
        },
        s > 0,
      ),
      dark,
    )
    block([-108, -62, s * 300], [207, 180, 16], dark, 5)
    for (let i = 0; i < 5; i++) {
      const x = 114 + i * 14
      const u = s > 0 ? x / w : 1 - x / w
      rod(at(w * u, edge(u) + 2, 0), at(w * u, edge(u) + 16, -80), 3, dark)
    }
  }
  // The lens edge is recessed behind an instrument's rolled rim. Both
  // sample the same dial through the shared physical and colour textures.
  const lip = [
    [0.857, 2.1],
    [0.885, 7.3],
    [0.941, 8.2],
    [1, 5],
    [1.016, -0.3],
  ]
  for (const [x, y, r] of dials) {
    const sample = (u: number, v: number, d: number): [number, number, number, number, number] => {
      const a = x + r * v * cos(2 * PI * u),
        b = y + r * v * sin(2 * PI * u)
      return [...at(a, b, d), a / w, b / h]
    }
    mesh(
      grid(32, 4, (u, v) => {
        const [radius, d] = lip[Math.round(4 * v)]
        return sample(u, radius, d)
      }),
      fascia,
    )
    mesh(
      grid(32, 3, (u, v) => sample(u, 0.001 + 0.877 * v, 4.35 - 1.6 * v * v)),
      glass,
    )
  }

  // Reflector, twin stanchions with clamp bolts and knurled adjusters.
  block([-57, 147, 0], [114, 56, 138], dark, 7)
  block([5, 158, 0], [17, 40, 150], rubber, 8)
  rod([-60, 172, 0], [-60, 187, 0], 48, dark, 45, 36)
  rod([-60, 187, 0], [-60, 189, 0], 44, steel, 44, 36)
  rod([-60, 189, 0], [-60, 191, 0], 40, paint('#4e6d65', 0.13, 0.53), 40, 36)
  for (const s of sides) {
    rod([-32, 161, 65 * s], [-80, 270, 65 * s], 3.7, dark)
    rod([-95, 161, 65 * s], [-55, 216, 65 * s], 4, dark)
    for (const [x, y] of [
      [-80, 270],
      [-55, 216],
    ]) {
      rod([x, y, s * 62], [x, y, s * 69], 6, dark, 6, 9)
      rod([x, y, s * 69], [x, y, s * 71], 4, steel, 4, 8)
    }
    rod([-2, 150, 72 * s], [-2, 150, 86 * s], 10, dark)
    rod([-2, 150, 86 * s], [-2, 150, 88 * s], 8, rubber)
  }
  const mirror = new T.MeshPhysicalMaterial({
    name: 'Reflector sight glass',
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    color: '#b3d0c7',
    roughness: 0.08,
    metalness: 0.18,
  })
  block([-65, 237, 0], [4, 83, 130], mirror, 1.3).rotation.z = 0.405
  // The emergency undercarriage pull and recessed handle.
  block(at(157, 268, 18), [32, 6, 6], steel, 2)
  block(at(157, 268, 31), [12, 41, 12], yellow, 4)
  for (let i = -1; i <= 1; i++) block(at(157, 268 + 12 * i, 32), [12, 5, 12], dark, 2).rotation.x = 0.37
  assemble(panel, parts)
}

// Northrop seat. Two pack straps cap the red wedge of the headrest.
// The guide rails, side plates and release handle are in seat-local mm.
function seat(station: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, rod, tube, block } = workshop(parts)
  const { rubber, dark, web, steel } = kit
  const shell = kit.helmet.clone()
  shell.name = 'Seat frame'
  shell.color.set('#666765')
  shell.metalness = 0.29
  const cushion = kit.leather.clone()
  cushion.name = 'Headrest hide'
  cushion.color.set('#9b3d35')
  const trim = kit.leather.clone()
  trim.name = 'Headrest welt'
  trim.color.set('#5e2821')
  const belts = kit.web.clone()
  belts.name = 'Headbox webbing'
  belts.color.set('#d6d3bc')
  const yellow = paint('#edb734', 0.45)
  const rake = 0.145
  const anchor = (h: number) => 197 + (h - 331) * Math.tan(rake)
  block([anchor(175) + 30, 175, 0], [38, 374, 378], shell, 12).rotation.z = -rake
  block([17, -24, 0], [365, 54, 377], shell, 12)
  for (let j = -2; j <= 2; j++) {
    block([anchor(191) + 4, 191, j * 69], [46, 312, 69], kit.vest, 18).rotation.z = -rake
  }
  rod([197, 350, -174], [197, 350, 174], 10, dark)
  block([204, 370, 0], [140, 27, 333], shell, 9)
  block([247, 468, 0], [49, 227, 280], dark, 4).rotation.z = -rake
  // Taper the upholstery toward the crown, where the rails hinge.
  const pad = block([193, 478, 0], [119, 194, 249], cushion, 23)
  const pos = pad.geometry.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    const t = (y + 97) / 194
    pos.setXYZ(i, x * (1 - 0.46 * t) + t * 18, y, z * (1 - 0.25 * t))
  }
  pad.geometry.computeVertexNormals()
  for (const s of sides) {
    const z = 179 * s
    block([anchor(200), 200, z], [61, 310, 25], shell, 8).rotation.z = -rake
    for (const y of [114, 205, 296]) rod([anchor(y), y, z], [anchor(y), y, z + s * 16], 7, steel, 5.5, 8)
    block([280, 303, 165 * s], [41, 593, 25], shell, 5).rotation.z = -rake
    rod([231, 32, 175 * s], [310, 585, 175 * s], 6, steel)
    // Each guide carries a pierced upper side plate, cap and a
    // hydraulic line turning under the bracket.
    block([281, 495, 150 * s], [92, 168, 18], shell, 7).rotation.z = -rake
    for (const [x, y, r] of [
      [273, 477, 14],
      [277, 532, 10],
      [256, 430, 8],
      [304, 562, 8],
    ]) {
      rod([x, y, s * 157], [x, y, s * 161], r, dark, r, 12)
      if (r === 8) rod([x, y, s * 160], [x, y, s * 166], 5.5, steel, 5.5, 6)
    }
    tube(
      [
        [300, 546, 178 * s],
        [288, 526, 193 * s],
        [261, 441, 195 * s],
        [232, 367, 200 * s],
        [209, 278, 191 * s],
      ],
      6,
      rubber,
    )
    rod([224, 523, 98 * s], [224, 523, 135 * s], 9, yellow, 8)
    rod([238, 562, 121 * s], [238, 562, 146 * s], 12, steel, 11, 12)
    rod([274, 443, 160 * s], [252, 382, 181 * s], 4, steel)
    for (let i = 0; i < 6; i++) {
      const point = (t: number): P => [252 - 5 * t, 382 - 22 * t, (181 + 2 * t) * s]
      rod(point(i), point(i + 1), 3.2, i % 2 ? kit.stripe : kit.helmet, 3.2, 8)
    }
    tube(
      [
        [142, 399, 113 * s],
        [148, 442, 108 * s],
        [165, 510, 96 * s],
        [181, 561, 86 * s],
        [212, 569, 89 * s],
        [235, 554, 94 * s],
      ],
      2.5,
      trim,
    )
    // Pale fabric folds back over the seat top to its rear keeper.
    const strap = [
      [0, 154, 382, 87],
      [0.08, 134, 394, 91],
      [0.24, 141, 431, 85],
      [0.46, 157, 501, 76],
      [0.65, 170, 557, 68],
      [0.73, 187, 577, 66],
      [0.82, 217, 580, 68],
      [1, 286, 576, 77],
    ]
    mesh(
      grid(
        32,
        4,
        (u, v) => {
          const [x, y, b] = section(strap, u)
          return [x - 2 * sin(v * PI), y, b * s + 41 * (v - 0.5), u, v * 0.185]
        },
        true,
      ),
      belts,
    )
    block([171, 382, 87 * s], [41, 12, 52], dark, 4)
    rod([157, 382, 67 * s], [157, 382, 107 * s], 3, steel)
    tube(
      [
        [185, 570, 62 * s],
        [182, 583, 51 * s],
        [174, 588, 42 * s],
        [172, 575, 35 * s],
      ],
      3,
      steel,
    )
    // Anchor the shoulder harness to the seat under the head pad.
    mesh(
      grid(14, 3, (u, v) => {
        const t = PI * u
        return [197 - 17 * cos(t), 331 + 31 * sin(t), 94 * s + 44 * (v - 0.5), u * 0.5, v]
      }),
      web,
    )
    rod([183, 346, 66 * s], [183, 346, 122 * s], 3, steel, 3, 8)
    tube(
      [
        [199, 340, 154 * s],
        [176, 375, 154 * s],
        [171, 378, 106 * s],
      ],
      4,
      steel,
    )
  }
  assemble(station, parts)
}

function controls(station: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { block, rod, tube } = workshop(parts)
  const { rubber, dark, steel } = kit
  const yellow = paint('#f3b727', 0.49)
  // Centre stick and throttle grips follow the shared jet glove centres.
  rod([-318, -320, 0], [-318, -96, 0], 24, dark, 18)
  rod([-318, -96, 0], [-295, 124, -32], 13, dark)
  rod([-296, 118, -32], [-284, 217, -32], 15, rubber, 18)
  block([-287, 218, -32], [52, 37, 48], rubber, 13)
  rod([-281, 234, -32], [-279, 242, -32], 10, dark, 9, 10)
  rod([-262, 218, -36], [-258, 218, -36], 6.7, kit.stripe)
  rod([-311, 218, -31], [-317, 199, -31], 4, kit.stripe, 3)
  // The two throttle levers rise side by side from a slotted quadrant.
  block([-259, 100, 233], [149, 64, 78], dark, 7)
  for (const z of [203, 237]) {
    block([-260, 133, z], [102, 3, 11], rubber, 1)
    rod([-244, 111, z], [-280, 180, z], 6, steel)
    block([-280, 180, z], [40, 36, 32], rubber, 10)
    rod([-271, 194, z], [-272, 199, z], 6, kit.stripe)
  }
  // Manual canopy lever recessed in the starboard sidewall.
  block([-255, 206, -372], [198, 76, 15], dark, 6)
  rod([-314, 177, -368], [-177, 217, -329], 6, steel)
  block([-184, 214, -329], [56, 25, 26], rubber, 9).rotation.z = 0.24
  rod([-190, 226, -330], [-180, 230, -330], 2, yellow)
  for (const s of sides) {
    // Hinges, red locking link and control run behind the seat.
    rod([298, 531, s * 158], [466, 594, s * 129], 8, steel)
    rod([396, 568, s * 141], [470, 596, s * 128], 12, dark, 15, 12)
    rod([409, 573, s * 139], [415, 575, s * 138], 13, steel, 13, 12)
    rod([433, 581, s * 134], [433, 581, s * 159], 13, dark, 13, 12)
    rod([433, 581, s * 157], [433, 581, s * 161], 7, steel, 7, 6)
    rod([300, 531, s * 158], [282, 345, s * 177], 3.8, kit.stripe)
    tube(
      [
        [277, 277, 191 * s],
        [247, 193, 201 * s],
        [199, 177, 243 * s],
        [157, 169, 276 * s],
      ],
      8,
      rubber,
    )
  }
  assemble(station, parts)
}

export function cockpit(root: T.Group, skins?: T.Material[]) {
  const kit = flightKit('usaf', 'usaf', false, 'f5a')
  // VNAF crews used US equipment. Omit the Phantom's squadron insignia.
  kit.badge = undefined
  const station = new T.Group()
  station.name = 'Pilot station'
  root.add(station)
  station.position.set(seatX, seatY, 0)
  seat(station, kit)
  consoleDetails(station, kit)
  aviator(station, kit)
  controls(station, kit)
  instruments(root, kit)
  glazing(root, kit, skins)
}
