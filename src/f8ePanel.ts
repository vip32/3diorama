import * as T from 'three'
import { face } from './dashboard'
import { assemble, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { sheet } from './paint'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const edge = [
  [130, 437],
  [165, 381],
  [215, 342],
  [294, 300],
  [359, 267],
  [369, 270],
  [373, 257],
  [497, 257],
  [501, 270],
  [511, 272],
  [580, 303],
  [658, 345],
  [704, 390],
  [740, 437],
]

// NAVWEPS 01-45HHD-1, Fig. 1-3 sheet 2. Rectified instrument board,
// approximately one mm per pixel in a 950 px wide scan of the page.
// Keep the arched coaming, the padded edge and the fascia on the same curve.
export const topEdge = (z: number) => 0.001 * (405 - section(edge, 435 - 1000 * z)[0])

export function instruments(root: T.Group, kit: FlightKit, panelX: number, panelY: number) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(panelX, panelY, 0)
  root.add(panel)
  const parts = new T.Group()
  const { mesh, block, tube, rod } = workshop(parts)
  const { dark, rubber, steel } = kit
  const p = sheet(0.61, 0.44, 3350, 150923)
  const { c, metal, disk, line, rect, random } = p
  for (const ctx of [c, metal]) {
    ctx.scale(0.001, 0.001)
    ctx.translate(-130, -245)
  }
  rect('#787e7c', 130, 245, 610, 440)
  metal.fillStyle = '#82a144'
  metal.fillRect(130, 245, 610, 440)
  const at = (x: number, y: number, d = 0): P => [d, 405 - y, 435 - x]
  const sample = (x: number, y: number, d = 0): [number, number, number, number, number] => [
    ...at(x, y, d),
    (x - 130) / 610,
    (y - 245) / 440,
  ]
  function legend(msg: string, x: number, y: number, size = 4.8, colour = '#e9e9d8') {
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
    disk('#171818', x, y, 2.55)
    disk('#a9a89a', x, y, 1.9)
    line('#1b1b1b', x - dx, y - dy, x + dx, y + dy, 0.78)
    metal.fillStyle = '#a350bf'
    metal.fillRect(x - 1.7, y - 1.7, 3.4, 3.4)
  }
  function plate(x: number, y: number, w: number, h: number, ink = '#2e3031') {
    rect('#171919', x - 1, y - 1, w + 2, h + 2)
    rect(ink, x, y, w, h)
    line('#b3b19d', x, y, x + w, y, 0.65)
    for (const a of [x + 4, x + w - 4]) for (const b of [y + 4, y + h - 4]) screw(a, b)
  }
  function button(x: number, y: number, text: string, w: number, colour = '#874d33') {
    rect('#181b1c', x - w / 2 - 1, y - 9, w + 2, 18)
    rect(colour, x - w / 2, y - 8, w, 16)
    rect('#ffffff30', x - w / 2, y - 8, w, 1.3)
    legend(text, x, y, Math.min(4.5, (w / text.length) * 1.52), '#f2ded3')
    metal.fillStyle = '#95600a'
    metal.fillRect(x - w / 2, y - 8, w, 16)
  }
  function toggle(x: number, y: number, name: string) {
    legend(name, x, y - 12, 4.55)
    rod(at(x, y), at(x, y, 5), 6, dark, 5, 6)
    rod(at(x, y, 5), at(x, y - 6, 16), 1.6, steel, 2.4, 8)
  }
  function knob(x: number, y: number, r: number) {
    for (let i = -4; i <= 4; i++) {
      const t = i * 0.6
      line(
        '#ece7d7',
        x + (r + 1) * sin(t),
        y - (r + 1) * cos(t),
        x + (r + 4) * sin(t),
        y - (r + 4) * cos(t),
        0.95,
      )
    }
    rod(at(x, y), at(x, y, 4), r + 1, steel, r, 24)
    rod(at(x, y, 4), at(x, y, 19), r, rubber, r - 1, 16)
    block(at(x, y - r * 0.42, 19), [1.2, r * 0.76, 1.6], kit.helmet, 0.42)
  }
  // Fire and fuel warning windows flank the APQ-94 scope. The annunciator
  // stacks at the outer edges of the board are unlit in cruise.
  plate(285, 292, 83, 115)
  plate(239, 328, 47, 51)
  plate(501, 289, 58, 40)
  plate(498, 335, 72, 78)
  plate(371, 412, 120, 112)
  plate(370, 527, 105, 32)
  button(319, 306, 'FIRE', 37, '#8f3027')
  button(524, 307, 'LOW', 19)
  button(545, 307, 'PUMP', 19)
  toggle(351, 305, 'TEST')
  toggle(219, 364, 'PROBE')
  toggle(615, 365, 'PUMP')
  toggle(639, 371, 'TRANSFER')
  button(663, 385, 'FUEL', 32)
  button(706, 455, 'OXYGEN', 34)
  button(695, 550, 'PRESS', 26, '#994032')
  button(483, 544, 'BOOST', 19)
  for (const [i, name] of ['WING', 'PROBE', 'BRAKE'].entries()) button(153, 502 + i * 18, name, 35)
  button(145, 553, 'RUD', 16, '#466050')
  button(163, 553, 'AIL', 16, '#466050')
  for (const [i, mark] of ['L', 'N', 'R'].entries()) {
    const x = 142 + i * 9,
      y = i === 1 ? 457 : 477
    disk('#252721', x, y, 9)
    disk('#314a3c', x, y, 6)
    legend(mark, x, y, 5.1)
  }

  // Single engine cluster to port, navigation and fuel to starboard.
  const dials: Parameters<typeof face>[1][] = [
    [262, 353, 20, 'OIL', 0.67, 100],
    [329, 357, 37, 'RAD ALT', 0.79, 5000],
    [537, 370, 32, 'COURSE', 0.37, 0, 'heading'],
    [197, 413, 26, 'AOA', 0.47, 30],
    [258, 416, 27, 'RPM', 0.84, 100],
    [198, 471, 25, 'EPR', 0.55, 3],
    [260, 473, 25, 'EGT', 0.61, 10],
    [202, 524, 24, 'G', 0.33, 10],
    [263, 525, 24, 'UP', 0.5, 6, 'climb'],
    [332, 444, 36, 'KNOTS', 0.57, 650],
    [331, 523, 35, 'ALT', 0.57, 10, 'altimeter'],
    [431, 469, 46, '', 0, 0, 'horizon'],
    [531, 450, 33, '', 0.37, 0, 'heading'],
    [534, 518, 24, 'TURN', 0.54, 0, 'turn'],
    [602, 423, 25, '', 0.36, 12, 'clock'],
    [657, 423, 23, 'UHF', 0.41, 20],
    [597, 479, 23, 'FLOW', 0.39, 10],
    [653, 480, 23, 'FUEL', 0.73, 10],
    [594, 531, 22, 'MAIN', 0.71, 10],
    [647, 532, 22, 'O₂', 0.7, 10],
    [698, 501, 12, 'HYD', 0.69, 4],
    [697, 527, 12, 'HYD', 0.7, 4],
  ]
  for (const [x, y, r] of dials) {
    plate(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2, '#414542')
  }
  for (const dial of dials) {
    const [x, y, r] = dial
    disk('#121313', x, y, r + 1)
    disk('#6b6c66', x, y, r)
    disk('#151819', x, y, r - 1)
    face(c, dial, true)
  }
  // Bearing pointer and compass course bar.
  for (const [x, y, k] of [
    [537, 370, -1],
    [531, 450, 1],
  ]) {
    line('#e1bb70', x - 14 * k, y + 20, x + 14 * k, y - 20, 1.8)
    line('#e1bb70', x + 14 * k, y - 20, x + 7 * k, y - 17, 1.55)
    line('#e1bb70', x + 14 * k, y - 20, x + 13 * k, y - 12, 1.55)
    disk('#202624', x, y, 3)
  }
  toggle(389, 546, 'DROOP')
  toggle(421, 546, 'OIL')
  toggle(456, 546, 'TRIM')
  toggle(520, 554, 'QTY')
  toggle(570, 550, 'FUEL')

  // Lower, tapered console on the later E. Rotary selectors are clear
  // of the control stick, with a bank of square buttons between them.
  plate(340, 563, 172, 115)
  knob(380, 604, 17)
  knob(469, 651, 12)
  legend('STATION', 380, 579)
  legend('SELECT', 469, 628)
  for (let i = 0; i < 4; i++) {
    for (const k of [0, 1]) {
      button(412 + 17 * k, 580 + 17 * i, String(2 * i + 1 + k), 15, '#605e53')
    }
  }
  for (const [x, y, name] of [
    [381, 652, 'MASTER'],
    [405, 653, 'GUNS'],
    [433, 654, 'MODE'],
    [461, 586, 'PANEL'],
    [484, 605, 'TEST'],
  ] as const)
    toggle(x, y, name)

  plate(373, 259, 124, 150, '#454947')
  plate(390, 279, 89, 116, '#252828')
  rect('#131719', 404, 282, 62, 110)
  const crt = c.createLinearGradient(0, 288, 0, 387)
  crt.addColorStop(0, '#1c3731')
  crt.addColorStop(0.5, '#345949')
  crt.addColorStop(1, '#182d28')
  c.fillStyle = crt
  c.fillRect(409, 287, 52, 100)
  for (let j = 0; j < 49; j++) {
    const y = 289 + 2 * j
    line('#d2f3c21b', 410, y, 460, y, 0.44)
  }
  for (let j = 1; j < 5; j++) line('#b5eda976', 411, 287 + 20 * j, 459, 287 + 20 * j, 0.5)
  for (let j = 1; j < 4; j++) line('#b5eda973', 409 + 13 * j, 289, 409 + 13 * j, 385, 0.5)
  for (let i = 0; i < 282; i++)
    rect('#d2fac646', 410 + 49 * random(), 289 + 95 * random(), 0.35 + random(), 0.4)
  for (let i = 0; i < 146; i++) {
    const x = 137 + 590 * random(),
      y = 291 + 271 * random()
    if (dials.some(([a, b, r]) => Math.hypot(x - a, y - b) < r) || (x > 404 && x < 466 && y < 393)) continue
    rect('#d3c7a984', x, y, 0.6 + 1.6 * random(), 0.6 * random() + 0.25)
  }
  const fascia = p.finish(0)
  fascia.name = 'Engraved instrument fascia'
  fascia.bumpScale = 0.035
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    roughness: 0.2,
    roughnessMap: fascia.roughnessMap,
    clearcoat: 0.4,
    clearcoatRoughness: 0.14,
  })
  mesh(
    grid(
      104,
      4,
      (u, v) => {
        const x = 130 + 610 * u
        return sample(x, T.MathUtils.lerp(section(edge, x)[0], 561, v))
      },
      true,
    ),
    fascia,
  )
  mesh(
    grid(9, 8, (u, v) => sample(435 + (u - 0.5) * (207 - 63 * v), 561 + 117 * v), true),
    fascia,
  )
  tube(
    Array.from({ length: 105 }, (_, i) => {
      const x = 130 + (610 * i) / 104
      return at(x, section(edge, x)[0], 2.5)
    }),
    6.8,
    rubber,
  )
  for (const [x, y, r] of dials) {
    const dial = (u: number, k: number, d: number) =>
      sample(x + r * k * cos(2 * PI * u), y + r * k * sin(2 * PI * u), d)
    mesh(
      grid(36, 4, (u, v) => {
        const [radius, d] = [
          [0.84, 2],
          [0.86, 6],
          [0.937, 7],
          [1, 4],
          [1.04, -0.3],
        ][Math.round(v * 4)]
        return dial(u, radius, d)
      }),
      fascia,
    )
    mesh(
      grid(36, 4, (u, v) => dial(u, 0.001 + 0.865 * v, 4.6 - 2 * v * v)),
      glass,
    )
  }
  // Recessed rectangular B-scope, lens surround, camera housing and
  // three controls down either side of the hood.
  mesh(
    grid(20, 16, (u, v) => sample(406 + 58 * u, 284 + 106 * v, 14 + 2 * sin(PI * u) * sin(PI * v)), true),
    glass,
  )
  for (const s of sides) {
    block([9, 68, 33 * s], [26, 116, 9], rubber, 2.8)
    block([9, 68 + 54 * s, 0], [26, 9, 65], rubber, 2.6)
    for (const y of [301, 337, 373]) knob(435 + s * 48, y, 8)
    for (const y of [270, 400]) rod(at(435 + s * 53, y), at(435 + s * 53, y, 4), 3.7, steel, 3.2, 6)
  }
  // The reflecting plate sits inside the fixed windscreen, immediately
  // forward of the canopy bow. A hooded projector is let into the coaming.
  block([-59, 157, 0], [121, 36, 128], dark, 6)
  rod([-60, 170, 0], [-60, 180, 0], 47, rubber, 44, 32)
  rod([-60, 180, 0], [-60, 182, 0], 41, paint('#53736d', 0.13, 0.45), 41, 32)
  for (const s of sides) {
    rod([-26, 168, s * 62], [-87, 272, s * 62], 4, dark)
    rod([-94, 164, s * 62], [-56, 218, s * 62], 4, dark)
    for (const [x, y] of [
      [-56, 218],
      [-87, 272],
    ]) {
      rod([x, y, s * 60], [x, y, s * 69], 5.8, rubber, 5.8, 10)
      rod([x, y, s * 69], [x, y, s * 71], 4, steel, 4, 8)
    }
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
  block([-60, 225, 0], [4, 104, 121], reflector, 1.3).rotation.z = 0.51
  assemble(panel, parts)
}
