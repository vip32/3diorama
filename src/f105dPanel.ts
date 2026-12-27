import * as T from 'three'
import { face } from './dashboard'
import { assemble, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'

const { PI, cos, sin } = Math
const tau = PI * 2
const ivory = '#e9e6d4'
const black = '#171a1a'

// USAF Flying Safety, December 1959. The upper edge leans ten degrees
// forward. Derive the shroud and its rolled edge from the same outline.
export const rake = PI / 18
const outline = [
  [0, 202],
  [21, 161],
  [61, 110],
  [101, 69],
  [143, 38],
  [198, 20],
  [252, 14],
  [300, 13],
]
const top = (x: number) => section(outline, Math.min(x, 600 - x))[0]
export const topEdge = (z: number) => (226 - top(300 - 1000 * z)) / 1000

// Rectified from USAF 060901-F-1234S-009 and the Warner Robins
// F-105D panel. Use millimetres in the pilot's view for the dials,
// tapes, control shafts, glass and their common texture coordinates.
export function instruments(root: T.Group, kit: FlightKit, panelX: number, panelY: number) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(panelX, panelY, 0)
  panel.rotation.z = rake
  root.add(panel)
  const parts = new T.Group()
  const { mesh, block, tube, rod } = workshop(parts)
  const { dark, rubber, steel } = kit
  const p = sheet(0.6, 0.53, 3600, 624234)
  const { c, metal, disk, line, rect, random } = p
  for (const ctx of [c, metal]) ctx.scale(0.001, 0.001)
  rect('#707678', 0, 0, 600, 530)
  metal.fillStyle = '#82a144'
  metal.fillRect(0, 0, 600, 530)
  const at = (x: number, y: number, d = 0): P => [d, 226 - y, 300 - x]
  const sample = (x: number, y: number, d = 0): [number, number, number, number, number] => [
    ...at(x, y, d),
    x / 600,
    y / 530,
  ]
  function legend(msg: string, x: number, y: number, size = 5, colour = ivory) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = colour
    c.fillText(msg, x, y)
  }
  function screw(x: number, y: number) {
    const theta = PI * random()
    const dx = 1.65 * cos(theta),
      dy = 1.65 * sin(theta)
    disk(black, x, y, 2.8)
    disk('#a9a89a', x, y, 2)
    line('#242423', x - dx, y - dy, x + dx, y + dy, 0.96)
    metal.fillStyle = '#a350bf'
    metal.fillRect(x - 1.7, y - 1.7, 3.4, 3.4)
  }
  function plate(x: number, y: number, w: number, h: number, ink = '#2e3031') {
    rect(black, x - 1, y - 1, w + 2, h + 2)
    rect(ink, x, y, w, h)
    line('#b3b19d', x, y, x + w, y, 0.65)
    for (const a of [x + 4, x + w - 4]) for (const b of [y + 4, y + h - 4]) screw(a, b)
  }
  function toggle(x: number, y: number) {
    rod(at(x, y), at(x, y, 5), 6, dark, 5, 6)
    rod(at(x, y, 5), at(x, y - 6, 16), 1.6, steel, 2.4, 8)
  }
  function knob(x: number, y: number, r: number, angle = 0) {
    rod(at(x, y), at(x, y, 4), r + 1, steel, r, 24)
    rod(at(x, y, 4), at(x, y, 19), r, rubber, r - 1, 16)
    block(
      at(x + sin(angle) * r * 0.4, y - cos(angle) * r * 0.4, 19),
      [1.2, r * 0.8, 1.8],
      kit.helmet,
      0.42,
    ).rotation.x = -angle
  }
  function lamp(x: number, y: number, red = false) {
    rect('#94928c', x - 11, y - 11, 22, 22)
    rect(black, x - 10, y - 10, 20, 20)
    rect(red ? '#962b18' : '#cb6f11', x - 9, y - 9, 18, 18)
    line('#fff0df70', x - 8, y - 8, x + 8, y - 8, 1.2)
    metal.fillStyle = '#95600a'
    metal.fillRect(x - 9, y - 9, 18, 18)
  }

  // The D's integrated flight instruments. Each cassette has independent
  // windows, a fixed index, a setting drum and a graduated moving strip.
  const scales = [
    ['G', 1, 1, '1.0'],
    ['MACH', 8, 1, '.80'],
    ['KNOTS', 400, 50, '400'],
    ['V V', 0, 1, '0'],
    ['ALT', 12, 1, '12000'],
    ['SET', 12, 1, '12'],
  ] as const
  for (const [i, x] of [144, 368].entries()) {
    plate(x, 44, 88, 189, '#313336')
    rect('#0d1010', x + 8, 59, 72, 129)
    for (let j = 0; j < 3; j++) {
      const left = x + 9 + 24 * j
      const [tag, reading, step, num] = scales[3 * i + j]
      const tone = c.createLinearGradient(0, 61, 0, 186)
      tone.addColorStop(0, '#101114')
      tone.addColorStop(0.5, '#424342')
      tone.addColorStop(1, '#141515')
      c.fillStyle = tone
      c.fillRect(left, 61, 22, 125)
      for (let k = -13; k <= 13; k++) {
        const y = 123 + 4.4 * k
        const value = reading - (k * step) / 5
        rect(ivory, left + 1, y, k % 5 === 0 ? 6 : 3, 0.82)
        if (k % 5 === 0) {
          const label = tag === 'MACH' ? (value / 10).toFixed(1).replace(/^0/, '') : String(value)
          legend(label, left + 14, y, label.length === 3 ? 5.4 : 6.6)
        }
      }
      line(ivory, left + 1, 127, left + 21, 127, 1)
      if (j === 1) p.path('#eb6946', `M${left + 1} 114l6 3 -6 3Z`)
      rect('#141614', left, 198, 21, 10)
      legend(tag, left + 10, 193, 4.9)
      legend(num, left + 10, 203, 5.8)
    }
    for (const dx of [33, 57]) toggle(x + dx, 221)
  }
  plate(234, 18, 132, 28, '#222424')
  lamp(247, 32, true)
  lamp(270, 32, true)
  legend('TEST DET', 302, 26, 4.6)
  toggle(302, 37)
  for (let i = 0; i < 4; i++) p.path('#d5a430', `M${315 + i * 5} 40l12 -18h3l-12 18Z`)
  disk('#a74235', 346, 32, 12)
  knob(346, 32, 8)
  plate(234, 49, 132, 119)
  plate(234, 171, 132, 117)
  // Heading above attitude. In the two photographs the attitude ball
  // has a dark presentation and a diagonal pale horizon line.
  const dials: Parameters<typeof face>[1][] = [
    [300, 107, 55, '', 0.187, 0, 'heading'],
    [300, 228, 53, '', 0, 0, 'horizon'],
    [300, 361, 65, '', 0, 0, 'scope'],
    [111, 116, 26, 'RANGE', 0.56, 20],
    [111, 203, 26, 'ALT', 0.27, 10, 'altimeter'],
    [489, 174, 31, 'DRIFT', 0.485, 10],
    [484, 234, 24, 'EPR', 0.52, 3],
    [536, 234, 22, 'RPM', 0.86, 100],
    [411, 268, 28, '', 0.54, 12, 'clock'],
    [484, 287, 24, 'TEMP', 0.65, 10],
    [536, 287, 22, 'OIL', 0.58, 100],
    [427, 326, 18, 'TILT', 0.49, 10],
    [484, 340, 24, 'FLOW', 0.59, 10],
    [536, 340, 22, 'HYD', 0.67, 4],
    [432, 383, 27, 'FUEL', 0.74, 10],
    [493, 393, 24, 'AUX', 0.71, 10],
  ]
  for (const [x, y, r] of dials.slice(3)) plate(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2, '#3f4240')
  for (const dial of dials) {
    const [x, y, r] = dial
    disk('#131416', x, y, r + 1)
    disk('#6b6c66', x, y, r)
    disk('#151819', x, y, r - 1)
    face(c, dial, true)
  }
  disk('#282a2b', 300, 228, 37)
  line('#c1a06d', 269, 248, 331, 208, 2.65)
  for (const s of [-1, 1]) {
    line(ivory, 300 + s * 6, 229, 300 + s * 31, 229, 2)
    knob(300 + s * 50, 154, 9)
  }
  disk(ivory, 300, 229, 3.2)
  line(ivory, 300, 63, 300, 151, 1.3)
  line(ivory, 280, 104, 320, 104, 1)
  disk('#efae54', 300, 107, 2.6)
  knob(350, 273, 8)
  lamp(110, 157)
  lamp(377, 275)
  // Port console selectors and UHF windows. Starboard carries the
  // smaller engine dials, fuel cluster and external lighting switches.
  plate(35, 169, 46, 89)
  for (const [i, msg] of ['UHF', 'CH 2'].entries()) {
    disk('#101311', 58, 193 + 41 * i, 17)
    legend(msg, 58, 193 + 41 * i, 6)
  }
  plate(4, 262, 142, 163)
  legend('UHF', 58, 157, 6, black)
  legend('TEST', 377, 262, 4.7, black)
  legend('FUEL', 566, 380, 5, black)
  legend('PUMP', 566, 385, 5, black)
  for (const [x, y, text] of [
    [22, 353, 'MASTER'],
    [68, 353, 'GYRO'],
    [41, 407, 'CAMERA'],
    [117, 349, 'TEST'],
    [190, 392, 'CLEARANCE'],
  ] as const)
    legend(text, x, y, 4.7)
  plate(149, 235, 77, 123)
  plate(152, 361, 74, 63)
  for (const [x, y, r, label, angle] of [
    [42, 317, 16, 'SELECT', 0.37],
    [109, 317, 16, 'MODE', 1.68],
    [185, 267, 13, 'INSTRUMENT', 0.8],
    [185, 326, 15, 'RETICLE', 0.42],
    [116, 398, 13, 'TEST', 0.24],
    [489, 112, 11, 'SIGHT', 0.8],
  ] as const) {
    legend(label, x, y - r - 12)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.45
      line(ivory, x + (r + 3) * sin(a), y - (r + 3) * cos(a), x + (r + 6) * sin(a), y - (r + 6) * cos(a), 1)
    }
    knob(x, y, r, angle)
  }
  for (const [x, y] of [
    [22, 368],
    [69, 368],
    [42, 389],
    [93, 367],
    [559, 395],
    [581, 395],
    [563, 313],
    [378, 245],
    [446, 301],
    [118, 363],
    [171, 378],
    [206, 378],
  ])
    toggle(x, y)
  rect('#0e1011', 170, 400, 39, 11)
  legend('0 0 0 0', 189, 406, 7)
  plate(233, 433, 134, 90)
  legend('SCOPE CONTROL', 300, 444)
  for (const dx of [-45, -15, 15, 45]) knob(300 + dx, 465, 9)
  for (const dx of [-35, 0, 35]) toggle(300 + dx, 501)
  for (let i = 0; i < 890; i++) rect('#e1d3ac46', random() * 600, random() * 530, 0.3 + 1.5 * random(), 0.76)

  const fascia = p.finish(0)
  fascia.name = 'Engraved instrument fascia'
  fascia.bumpScale = 0.034
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    roughness: 0.18,
    roughnessMap: fascia.roughnessMap,
    clearcoat: 0.36,
    clearcoatRoughness: 0.13,
  })
  mesh(
    grid(92, 4, (u, v) => sample(600 * u, T.MathUtils.lerp(top(600 * u), 430, v)), true),
    fascia,
  )
  mesh(
    grid(10, 4, (u, v) => sample(300 + (u - 0.5) * (167 - 28 * v), 430 + 95 * v), true),
    fascia,
  )
  tube(
    Array.from({ length: 93 }, (_, i) => at((600 * i) / 92, top((600 * i) / 92), 2)),
    7,
    rubber,
  )
  for (const [x, y, r, , , , kind] of dials) {
    const lens = (u: number, k: number, d: number) =>
      sample(x + r * k * cos(tau * u), y + r * k * sin(tau * u), d)
    const depth = kind === 'scope' ? 15 : 5
    mesh(
      grid(40, 4, (u, v) => {
        const [radius, d] = [
          [0.845, 2],
          [0.863, depth],
          [0.935, depth + 1],
          [1, depth * 0.68],
          [1.032, -0.5],
        ][Math.round(v * 4)]
        return lens(u, radius, d)
      }),
      fascia,
    )
    mesh(
      grid(36, 5, (u, v) => lens(u, 0.001 + 0.856 * v, 5 - 2 * v * v)),
      glass,
    )
  }
  for (const x of [144, 368]) {
    mesh(
      grid(12, 10, (u, v) => sample(x + 8 + 72 * u, 59 + 129 * v, 3 + 1.5 * sin(PI * u) * sin(PI * v)), true),
      glass,
    )
    for (const j of [6, 33, 56, 81]) block(at(x + j, 123, 4), [9, 130, 3.8], dark, 1)
    for (const j of [58, 189]) block(at(x + 44, j, 4), [9, 4, 79], dark, 1)
  }

  // The R-14A cathode-ray tube sits below the flight instruments. Its
  // hard hood is deeper at the top. Keep the lower controls exposed.
  mesh(
    grid(44, 8, (u, v) => {
      const a = tau * u
      const radius = 68 - 7 * v
      return [...at(300 + radius * cos(a), 361 + radius * sin(a), v * (34 - 22 * sin(a))), u, v]
    }),
    rubber,
  )
  knob(337, 414, 8)
  // Port side white gear lever on a green cranked stem.
  const lever = paint('#31583e', 0.51, 0.26)
  rod(at(26, 242), at(27, 183, 68), 9, lever, 6)
  rod(at(27, 183, 68), at(71, 183, 68), 7, kit.helmet, 5)
  rod(at(27, 183, 68), at(27, 183, 78), 6, steel, 4)

  // Reflector, projection lens and small standby compass perched over
  // the right-hand tape. No later radar-warning receiver on this D.
  block([-58, 213, 0], [128, 35, 135], dark, 6)
  rod([-60, 225, 0], [-60, 237, 0], 49, rubber, 46, 32)
  rod([-60, 237, 0], [-60, 238, 0], 42, paint('#567271', 0.12, 0.43), 42, 32)
  for (const s of [-1, 1]) {
    rod([-30, 227, s * 60], [-99, 324, s * 60], 4.6, dark)
    rod([-100, 227, s * 60], [-66, 278, s * 60], 4, dark)
    rod([-66, 278, s * 57], [-66, 278, s * 67], 6, rubber, 5.8, 12)
    rod([-66, 278, s * 67], [-66, 278, s * 70], 4, steel, 3.7, 8)
  }
  const reflector = new T.MeshPhysicalMaterial({
    name: 'Sight reflector',
    color: '#b8cfca',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.16,
    depthWrite: false,
  })
  block([-65, 277, 0], [4, 117, 118], reflector, 1.3).rotation.z = 0.612
  block([-42, 224, -113], [85, 65, 66], dark, 6)
  rod([-7, 225, -113], [11, 225, -113], 30, rubber, 27, 32)
  mesh(
    grid(32, 4, (u, v) => {
      const dx = cos(tau * u) * v,
        dy = sin(tau * u) * v
      return [12, 225 - 22.56 * dy, -113 - 22.56 * dx, (300 + 48 * dx) / 600, (107 + 48 * dy) / 530]
    }),
    glass,
  )
  assemble(panel, parts)
}
