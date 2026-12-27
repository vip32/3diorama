import * as T from 'three'
import { face } from './dashboard'
import { assemble, type FlightKit } from './flightKit'
import { grid, workshop, type P } from './geometry'
import { sheet } from './paint'

const { PI, cos, sin } = Math
const tau = PI * 2
const ink = '#161819',
  white = '#e9e6d3'
const sides = [-1, 1]
const lerp = T.MathUtils.lerp

// Draw in mm on one colour/physical pair per surface. Covers both the
// knurled selectors and the actual screws between neighbouring boxes.
export function engraving(w: number, h: number, density: number) {
  const p = sheet(w / 1000, h / 1000, density, 1969)
  const { c, metal, rect, disk, line, random } = p
  for (const ctx of [c, metal]) ctx.scale(0.001, 0.001)
  rect('#545858', 0, 0, w, h)
  metal.fillStyle = '#809e35'
  metal.fillRect(0, 0, w, h)
  function label(msg: string, x: number, y: number, size = 5, color = white) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(msg, x, y)
  }
  function screw(x: number, y: number) {
    const t = PI * random(),
      dx = 1.6 * cos(t),
      dy = 1.6 * sin(t)
    disk(ink, x, y, 2.9)
    disk('#a0a094', x, y, 1.96)
    line(ink, x - dx, y - dy, x + dx, y + dy, 1)
    metal.fillStyle = '#9955aa'
    metal.fillRect(x - 2, y - 2, 4, 4)
  }
  function plate(x: number, y: number, w: number, h: number, tone = '#282b2c') {
    rect(ink, x - 1, y - 1, w + 2, h + 2)
    rect(tone, x, y, w, h)
    line('#919088', x, y, x + w, y, 0.65)
    for (const u of [x + 4, x + w - 4]) for (const v of [y + 4, y + h - 4]) screw(u, v)
  }
  function finish(name: string) {
    for (let i = 0; i < w * h * 0.004; i++)
      rect('#d9cdb438', random() * w, random() * h, 0.5 + random() * 1.7, 0.76)
    const m = p.finish(0)
    m.name = name
    m.bumpScale = 0.035
    return m
  }
  return { p, plate, screw, label, finish }
}

// Army TM 55-1520-210-10, Fig. 2-4. The two flight groups differ.
// The middle column carries the engine, transmission and electric gauges.
// Use the analog equipment and omit later optional digital units.
export function instruments(root: T.Group, k: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(1.19, 1.29, -0.5)
  panel.rotation.z = 0.075
  root.add(panel)
  const parts = new T.Group()
  const { rod, block, tube, mesh } = workshop(parts)
  const { steel, rubber, dark } = k
  const w = 1060,
    h = 432
  const { p, label, screw, plate, finish } = engraving(w, h, 2650)
  const { rect, disk, line, c, metal } = p
  const at = (x: number, y: number, d = 0): P => [d, 213 - y, 1030 - x]
  const sample = (x: number, y: number, d = 0): [number, number, number, number, number] => [
    ...at(x, y, d),
    x / w,
    y / h,
  ]
  const crown = (x: number) => 7 + 72 * ((x - w / 2) / (w / 2)) ** 2
  function knob(x: number, y: number, r: number, a = 0) {
    rod(at(x, y), at(x, y, 5), r + 1, steel, r, 16)
    rod(at(x, y, 4), at(x, y, 20), r, rubber, r - 1, 12)
    rod(at(x, y, 20), at(x + r * 0.75 * sin(a), y - r * 0.75 * cos(a), 20), 1.2, k.stitch, 1.2, 7)
  }
  function lamp(x: number, y: number, msg: string, red = false) {
    plate(x - 20, y - 12, 40, 24)
    rect(red ? '#a03627' : '#c17918', x - 12, y - 8, 24, 16)
    line('#e8cdaf', x - 12, y - 8, x + 12, y - 8, 0.85)
    label(msg, x, y, 5, ink)
    metal.fillStyle = '#925008'
    metal.fillRect(x - 12, y - 8, 24, 16)
  }
  function card(x: number, y: number, w: number, h: number, msg: string, rows: number) {
    plate(x, y, w, h)
    label(msg, x + w / 2, y + 7, 5.25)
    for (let i = 0; i < rows; i++) {
      const v = y + 13 + ((h - 18) * i) / rows
      for (const [a, b] of [
        [0.08, 0.42],
        [0.49, 0.64],
        [0.73, 0.91],
      ]) {
        line('#aaa895', x + a * w, v, x + (b + 0.022 * sin(i)) * w, v, 1.4)
      }
    }
  }
  for (const x of [22, 121, 317, 438, 562, 734, 932, 1038]) {
    screw(x, 12 + crown(x))
    screw(x, h - 9)
  }
  line(ink, 398, 38, 398, h, 1.3)
  line(ink, 640, 34, 640, h, 1.3)
  const dials: Parameters<typeof face>[1][] = [
    [64, 146, 42, 'KNOTS', 0.49, 200],
    [166, 146, 43, '', 0, 0, 'horizon'],
    [269, 146, 43, 'ALT', 0.38, 10, 'altimeter'],
    [166, 253, 41, '', 0.19, 0, 'heading'],
    [269, 253, 42, 'UP', 0.49, 6, 'climb'],
    [440, 119, 28, 'FUEL P', 0.41, 50],
    [505, 119, 28, 'LBS', 0.65, 1500],
    [440, 183, 28, 'OIL P', 0.67, 150],
    [505, 183, 28, 'OIL °C', 0.58, 150],
    [440, 247, 28, 'XMSN P', 0.54, 100],
    [505, 247, 28, 'XMSN', 0.46, 150],
    [432, 314, 26, 'LOAD', 0.53, 1],
    [506, 314, 28, 'DC V', 0.71, 40],
    [432, 379, 26, 'LOAD', 0.02, 1],
    [506, 379, 28, 'AC V', 0.76, 150],
    [666, 150, 43, 'RPM', 0.81, 400],
    [666, 240, 27, 'TORQ', 0.58, 50],
    [666, 314, 27, 'N1', 0.85, 100],
    [666, 376, 27, 'EGT', 0.72, 1000],
    [770, 150, 42, 'KNOTS', 0.49, 200],
    [878, 150, 53, '', 0, 0, 'horizon'],
    [992, 155, 42, 'ALT', 0.38, 10, 'altimeter'],
    [879, 268, 41, '', 0.19, 0, 'heading'],
    [992, 254, 41, 'UP', 0.49, 6, 'climb'],
    [767, 371, 41, 'TURN', 0.54, 0, 'turn'],
    [879, 371, 41, '', 0.19, 0, 'heading'],
    [997, 355, 36, '', 0.53, 12, 'clock'],
  ]
  for (const d of dials) {
    const [x, y, r] = d
    plate(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4, '#323636')
    disk('#0f1111', x, y, r)
    disk('#515650', x, y, r - 1.6)
    disk(ink, x, y, r - 2.8)
    face(c, d, true)
    if (d[6] === 'altimeter' || d[6] === 'horizon') knob(x + r - 8, y + r - 8, 7)
  }
  // Course deviation has two crossing bars, unlike the radio compass.
  disk('#202329', 879, 371, 20)
  for (let i = -2; i <= 2; i++) {
    disk(white, 879 + 7 * i, 371, 1)
    disk(white, 879, 371 + 7 * i, 1)
  }
  line(white, 876, 352, 876, 390, 1.8)
  line('#c5a857', 861, 377, 897, 377, 1.6)
  // The distinctive concentric rotor/engine tachometer and double pointer.
  c.save()
  c.translate(666, 150)
  for (let i = -12; i <= 12; i++) {
    c.save()
    c.rotate(i * 0.221)
    rect('#eeb740', -0.6, -16, 1.2, i % 3 ? 2.2 : 4.5)
    c.restore()
  }
  line('#ebb847', 0, 0, 23, 4, 2)
  disk('#a7a395', 0, 0, 3.8)
  c.restore()
  knob(354, 58, 8, 1.7)
  card(325, 99, 69, 93, 'COMPASS', 11)
  rect(white, 334, 114, 50, 67)
  for (let i = 0; i < 7; i++) line('#323435', 335, 119 + i * 9, 383, 119 + i * 9, 0.8)
  line('#333536', 358, 114, 358, 181, 1)
  card(196, 316, 150, 80, 'OPERATING LIMITS', 11)
  card(542, 137, 76, 45, 'CARGO', 5)
  card(541, 308, 83, 29, 'ENGINE', 2)
  card(709, 203, 104, 38, 'TRANSMITTER', 3)
  plate(706, 248, 112, 39)
  for (const x of [732, 790]) knob(x, 267, 13, x * 0.39)
  for (const [x, y] of [
    [579, 206],
    [579, 255],
    [562, 376],
    [941, 334],
    [940, 382],
  ]) {
    rod(at(x, y), at(x, y, 6), 8, steel, 7, 6)
    rod(at(x, y, 6), at(x, y - 9, 24), 2.1, dark, 3.4, 8)
  }
  label('IFF', 579, 230, 7)
  label('HOLD', 579, 275, 6)
  label('MASTER', 519, 35, 6)
  lamp(517, 60, 'CAUTION')
  lamp(624, 59, 'RPM')
  lamp(766, 63, 'FIRE', true)
  lamp(404, 60, 'FILTER')
  knob(710, 63, 9, 0.24)
  label('TEST', 710, 45, 5)
  plate(85, 320, 78, 78)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      rect('#9e793e', 91 + i * 17, 326 + j * 17, 14, 13)
      line('#473b27', 93 + i * 17, 332 + j * 17, 103 + i * 17, 332 + j * 17, 1.6)
    }
  const fascia = finish('Engraved instrument fascia')
  const left = fascia.clone()
  left.name = 'Copilot and engine group'
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    roughness: 0.19,
    roughnessMap: fascia.roughnessMap,
    clearcoat: 0.32,
    clearcoatRoughness: 0.1,
  })
  // Separable port and starboard plates share a single atlas.
  for (const s of sides) {
    mesh(
      grid(
        42,
        4,
        (u, v) => {
          const x = (w * (u + (s < 0 ? 1 : 0))) / 2
          return sample(x, lerp(crown(x), h, v))
        },
        true,
      ),
      s < 0 ? fascia : left,
    )
  }
  for (const [x, y, r] of dials) {
    const lens = (u: number, f: number, d: number) =>
      sample(x + r * f * cos(tau * u), y + r * f * sin(tau * u), d)
    mesh(
      grid(36, 4, (u, v) => {
        const [radius, d] = [
          [0.84, 3],
          [0.86, 8],
          [0.93, 9],
          [1, 5],
          [1.022, -0.8],
        ][Math.round(v * 4)]
        return lens(u, radius, d)
      }),
      x > w / 2 ? fascia : left,
    )
    mesh(
      grid(36, 3, (u, v) => lens(u, 0.001 + 0.854 * v, 5 - 2 * v * v)),
      glass,
    )
  }
  // A deep, arched glareshield with a rubber return and individual lights.
  const shroud = (u: number, v: number): P => {
    const f = u * 2 - 1
    return at(530 + f * (590 - 73 * v), crown(530 + f * 530) - 48 + v * 13, 57 - v * (324 - 93 * f * f))
  }
  mesh(
    grid(56, 8, (u, v) => [...shroud(u, v), u, v], true),
    dark,
  )
  // Close the forward face of the hood and both tapered ends back into
  // the instrument casing. Exposed through the chin bubbles in front.
  mesh(
    grid(56, 3, (u, v) => {
      const a = shroud(u, 1)
      const b = at(u * w, crown(u * w) + 68, -174)
      return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v), u, v]
    }),
    dark,
  )
  for (const u of [0, 1])
    mesh(
      grid(
        24,
        4,
        (v, t) => {
          const a = shroud(u, v)
          const b = at(u * w, 206 - 74 * v, -164 * v)
          return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), v, t]
        },
        !!u,
      ),
      dark,
    )
  tube(
    Array.from({ length: 49 }, (_, i) => shroud(i / 48, 0)),
    10,
    rubber,
  )
  for (const u of [0.18, 0.43, 0.62, 0.855]) {
    const [x, y, z] = shroud(u, 0.08)
    block([x, y - 13, z], [38, 27, 64], rubber, 4)
    rod([x, y - 23, z], [x - 3, y - 29, z], 8, k.stitch)
  }
  // The panel enclosure has a tapering back, clear of the lower glazing.
  mesh(
    grid(48, 3, (u, v) => {
      const x = w * u
      return [...at(x, crown(x) - 8 + v * 11, -2 - 170 * v), u, v]
    }),
    rubber,
  )
  block(at(530, 248, -92), [182, 368, 1062], dark, 15)
  block(at(530, 68, -92), [182, 116, 676], dark, 20)
  for (const s of sides) {
    tube([at(530 + s * 590, 31, 57), at(530 + s * 581, 60, 46), at(530 + s * 530, 210)], 9, rubber)
    block(at(530 + s * 528, 258, -84), [169, 333, 14], rubber, 6)
  }
  block(at(1114, 243, -25), [96, 92, 99], dark, 9)
  rod(at(1114, 243, 21), at(1114, 243, 33), 38, rubber, 37, 32)
  rod(at(1114, 243, 32), at(1114, 243, 34), 31, k.visor, 31, 28)
  for (let i = -3; i <= 3; i++) {
    const a = at(1114 + i * 7, 247, 36)
    rod(a, [a[0], a[1] + (i % 2 ? 7 : 13), a[2]], 0.94, k.stitch, 0.94, 6)
  }
  assemble(panel, parts)
}

// Fig. 2-5. A sloping radio pedestal between the seats, an electrical
// console on the roof, and the ribbed rows of circuit breakers aft of it.
export function switches(station: T.Group, k: FlightKit, ceiling: boolean) {
  const { dark, rubber, steel } = k
  const w = 328,
    h = ceiling ? 636 : 728
  const { plate, p, label, finish } = engraving(w, h, 2200)
  const { rect, line, disk } = p
  const items = new T.Group()
  const { rod, block, mesh, tube } = workshop(items)
  const columns = ceiling
    ? [
        ['PITOT', 'POSITION', 'WIPER', 'BLEED AIR', 'LIGHTS'],
        ['CONSOLE', 'INST', 'COPILOT', 'AC POWER', 'MAIN GEN'],
      ]
    : [
        ['FM', 'AUDIO', 'UHF', 'VHF', 'NAV', 'INTERPHONE', 'RADIO', 'ADF'],
        ['FUEL', 'CAUTION', 'HYD', 'CARGO', 'ID', 'IFF', 'XPNDR', 'TRIM'],
      ]
  const at = (x: number, y: number, d = 0): P => [y, d, w / 2 - x]
  for (const [j, col] of columns.entries()) {
    const x = 164 * j + 4
    for (const [i, msg] of col.entries()) {
      const y = 5 + i * (ceiling ? 74 : 81)
      plate(x, y, 156, ceiling ? 71 : 78)
      label(msg, x + 78, y + 10, 7.5)
      const row = !ceiling && ((i + j) % 3 === 0 || j === 0)
      if (row) {
        rect('#0f1011', x + 53, y + 26, 51, 17)
        label(['CH 2', 'AUX', '243.0', '121.5', 'VOR', 'INT', '28.5', 'OFF'][i], x + 78, y + 34, 8.5)
        for (let l = 0; l < 5; l++) {
          const u = x + 54 + 10 * l
          line(white, u, y + 57, u + 5, y + 57, 1.3)
          rod(at(u + 2, y + 65), at(u + 2, y + 65, 8), 3.7, dark, 3.8, 8)
        }
      }
      if (msg === 'CAUTION') {
        for (let l = 0; l < 7; l++)
          for (const u of [17, 81]) {
            rect('#191b1d', x + u, y + 16 + l * 8, 59, 7)
            line('#9a8974', x + u + 7, y + 20 + l * 8, x + u + 29 + l * 3, y + 20 + l * 8, 1.5)
          }
        continue
      }
      for (const [i, dx] of (row ? [26, 129] : [30, 78, 126]).entries()) {
        const a = x + dx,
          b = y + 40
        const dial = row || (!ceiling ? i === 0 : j === 1 && i !== 1)
        if (dial) {
          disk(ink, a, b, 15)
          for (let l = -4; l <= 4; l++) {
            const t = l * 0.62
            line(white, a + 16 * sin(t), b - 16 * cos(t), a + 19 * sin(t), b - 19 * cos(t), 1)
          }
          rod(at(a, b), at(a, b, 13), 12, rubber, 10, 12)
          const t = cos((x + i) * 8 + y)
          rod(at(a, b, 13), at(a + sin(t) * 9, b - cos(t) * 9, 13), 1, k.stitch, 1, 6)
        } else {
          rod(at(a, b), at(a, b, 5), 6, steel, 5, 6)
          rod(at(a, b, 4), at(a, b - 6, 17), 1.6, steel, 2.4, 8)
          label('ON', a, b - 14)
          label('OFF', a, b + 13)
        }
      }
    }
  }
  if (ceiling) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 12; j++) {
        const x = 27 + j * 25,
          y = 395 + i * 29
        rect(ink, x - 12, y - 11, 23, 28)
        if (i === 7 && j > 7) continue
        rod(at(x, y), at(x, y, 13), 8, rubber, 7, 9)
        line(white, x - 6, y + 11, x + 6, y + 11, 1.5)
        disk('#c4c0ac', x, y, 4.5)
      }
  } else {
    block([688, 6, 0], [64, 27, 321], k.edge, 6)
    block([685, 22, 0], [37, 13, 287], rubber, 5)
  }
  for (const x of [3, w / 2, w - 3]) rod(at(x, 0, 1.5), at(x, h, 1.5), 3.3, steel, 3.3, 9)
  block([h / 2, ceiling ? -43 : -87, 0], [h, ceiling ? 84 : 172, w + 8], dark, 11)
  const m = finish(ceiling ? 'Overhead electrical panel' : 'Engraved switch plates')
  mesh(
    grid(4, 4, (u, v) => [...at(w * u, h * v), u, v], true),
    m,
  )
  const mount = new T.Group()
  mount.name = ceiling ? 'Overhead panel and map lights' : 'Radio pedestal'
  station.add(mount)
  if (ceiling) {
    mount.position.set(-0.249, 0.86, 0.5)
    mount.rotation.x = PI
    // Roof centre slopes upwards behind the windscreen. The mounting
    // box sits between the two green roof lights and follows its rise.
    block([365, -143, 0], [535, 133, 293], dark, 9).rotation.z = -0.046
    for (const z of [-129, 129]) {
      rod([17, -59, z], [24, -152, z], 10, dark, 13)
      rod([625, -69, z], [625, -216, z], 10, dark, 13)
    }
    for (const s of sides) {
      const z = 289 * s
      rod([388, -53, z], [388, -68, 125 * s], 14, dark, 14)
      block([388, -40, z], [93, 103, 71], dark, 10)
      rod([375, 3, z], [337, 51, z - 16 * s], 22, rubber, 26, 18)
      rod([337, 51, z - 16 * s], [335, 55, z - 17 * s], 22, k.stitch, 22, 18)
      tube(
        Array.from({ length: 89 }, (_, i): P => [
          384 - i * 1.14,
          10 + 95 * sin((PI * i) / 88) + 5 * cos(i * 0.76),
          z + 20 * s + 6 * sin(i * 0.76),
        ]),
        2.65,
        rubber,
      )
      rod([281, 7, z + 20 * s], [281, -29, z + 20 * s], 9, rubber)
      block([281, -48, z + 20 * s], [25, 71, 29], dark, 4)
    }
  } else {
    block([-20, -112, 0], [54, 221, 332], dark, 6)
    mount.position.set(-0.397, -0.07, 0.5)
    mount.rotation.z = -0.2
    block([253, -212, 0], [503, 92, 325], dark, 8)
    block([356, -218, 0], [636, 144, 324], dark, 6).rotation.z = 0.2
  }
  assemble(mount, items)
}

// The collective switch box appears at arm's length in the panel view.
// The labels and the mounting holes use the same local coordinates.
export function collectivePlate() {
  const { p, label, plate, finish } = engraving(88, 52, 4220)
  plate(0, 0, 88, 52)
  label('SEARCH   LIGHT', 44, 5, 4.6)
  for (const [x, a, b] of [
    [15, 'GOV INCR', 'DECR'],
    [44, 'EXT', 'RETR'],
    [73, 'UP', 'DOWN'],
  ] as const) {
    label(a, x, 12, 4.4)
    label(b, x, 34, 4.4)
    p.disk(ink, x, 23, 9)
    p.disk('#747469', x, 23, 7)
  }
  label('IDLE   STOP', 52, 45, 4.8)
  p.disk(ink, 72, 44, 7)
  return finish('Collective switch box')
}
