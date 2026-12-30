import * as T from 'three'
import { canopyFrames } from './canopy'
import { consoleDetails } from './consoleDetails'
import { face } from './dashboard'
import { assemble, flightKit, type FlightKit } from './flightKit'
import { grid, paint, section, workshop, type P } from './geometry'
import { body, opening, sideV, sill, skin } from './hurricaneShape'
import { sheet } from './paint'
import { aviator } from './pilot'
import { flightSeat } from './seat'

const { lerp } = T.MathUtils
const seatX = 3.79,
  seatY = 0.12
const [front, back] = opening
const bow = 3.27,
  end = 4.215

// A.P. 1564A, vol. I, section 1, figs. 1–4 (Hurricane I, Merlin II or III).
// Read positions on fig. 1 from the centre of the blind-flying panel.
// Millimetres here and in the control layout. Gauge readings are illustrative.
function hurricanePanel(parent: T.Group, kit: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(3.39, 0.353, 0)
  parent.add(panel)
  const parts = new T.Group()
  const { rod, mesh, block, tube } = workshop(parts)
  const { rubber, dark, steel } = kit
  const w = 620,
    h = 308
  const at = (x: number, y: number, d = 0): P => [d, h / 2 - y, w / 2 - x]
  const p = sheet(w / 1000, h / 1000, 3200, 1564)
  const { c, metal, random, line, rect, disk } = p
  c.scale(0.001, 0.001)
  metal.scale(0.001, 0.001)
  rect('#262829', 0, 0, w, h)
  metal.fillStyle = '#78bc26'
  metal.fillRect(0, 0, w, h)
  function label(msg: string, x: number, y: number, size = 5) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillStyle = '#e1d8be'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(msg, x, y)
  }
  function screw(x: number, y: number) {
    disk('#111213', x, y, 3)
    disk('#958f7f', x, y, 2.1)
    const a = random() * Math.PI,
      dx = 1.8 * Math.cos(a),
      dy = 1.8 * Math.sin(a)
    line('#292a27', x - dx, y - dy, x + dx, y + dy, 0.94)
    metal.fillStyle = '#b258b0'
    metal.fillRect(x - 1, y - 1, 2, 2)
  }
  function plaque(x: number, y: number, a: number, b: number, color = '#151718') {
    rect('#0b0c0d', x - 1, y - 1, a + 2, b + 2)
    rect(color, x, y, a, b)
    line('#685f54', x, y, x + a, y, 0.7)
    for (const i of [x + 6, x + a - 6]) for (const j of [y + 6, y + b - 6]) screw(i, j)
  }
  plaque(179, 122, 262, 180, '#353837')
  plaque(68, 125, 103, 71)
  label('OXYGEN REGULATOR', 119, 132, 5.6)
  label('CONTENTS', 94, 142)
  label('FLOW', 144, 142)
  plaque(81, 103, 146, 15)
  label('BUZZER WARNING    WHEELS NOT DOWN', 154, 111, 5.4)
  plaque(57, 257, 115, 44)
  for (const [i, name] of ['HEATER', 'NAV.', 'CAMERA'].entries()) {
    const x = 81 + i * 34
    label(name, x, 266)
    rod(at(x, 283), at(x, 283, 4), 7, steel, 6, 6)
    rod(at(x, 283, 4), at(x, 290, 18), 2.5, dark, 3.8, 9)
  }
  plaque(540, 153, 55, 72)
  label('FUEL', 567, 163, 6)
  for (const [i, name] of ['PORT', 'STBD.', 'RES.'].entries()) {
    const y = 178 + i * 16
    label(name, 558, y)
    rod(at(577, y), at(577, y, 5), 6, steel, 5, 8)
    rod(at(577, y, 5), at(575, y - 5, 16), 2, dark, 3, 9)
  }
  // Separate red/green windows for each leg, with the lamp dimmer between.
  disk('#131415', 186, 69, 32)
  label('UNDERCARRIAGE', 186, 51)
  for (const [y, name, colour] of [
    [61, 'UP', '#b13d24'],
    [81, 'DOWN', '#30553e'],
  ] as const) {
    label(name, 186, y)
    const jewel = paint(colour, 0.24, 0.1)
    for (const x of [167, 205]) {
      rod(at(x, y), at(x, y, 4), 5.4, steel, 5, 14)
      rod(at(x, y, 4), at(x, y, 7), 4.3, jewel, 3.6, 14)
    }
  }
  rod(at(186, 70), at(186, 70, 12), 5, dark, 5, 12)
  // Narrow vertical gauges, with the oil and radiator temperatures below.
  for (const x of [470, 516]) {
    plaque(x - 16, 200, 32, 49, '#77796c')
    rect('#141717', x - 6, 205, 12, 39)
    for (let i = 0; i < 9; i++) rect('#e2d9bf', x - 5, 209 + 3.8 * i, i % 2 ? 3 : 6, 0.9)
    rect('#d48652', x - 3, 220, 8, 2)
  }
  plaque(236, 68, 148, 42, '#393b39')
  label('REFLECTOR SIGHT', 310, 81, 6)
  label('OFF               DIM               BRIGHT', 310, 99)
  for (const x of [255, 365]) {
    rod(at(x, 88), at(x, 88, 8), 8, steel, 8, 8)
    rod(at(x, 88, 8), at(x, 82, 16), 3, dark)
  }
  for (const x of [229, 310]) {
    rod(at(x, 287), at(x, 287, 6), 5, steel)
    rod(at(x, 287, 6), at(x, 287, 20), 4, rubber, 6)
  }
  const gauges: Parameters<typeof face>[1][] = [
    [229, 177, 34, 'M.P.H.', 0.49, 400],
    [310, 177, 35, '', 0, 0, 'horizon'],
    [391, 177, 34, 'UP', 0.51, 4, 'climb'],
    [229, 250, 30, 'ALT', 0.34, 10, 'altimeter'],
    [310, 250, 30, '', 0.21, 0, 'heading'],
    [391, 250, 36, 'TURN', 0.43, 0, 'turn'],
    [95, 169, 22, 'OXYGEN', 0.62, 10],
    [144, 169, 22, 'FLOW', 0.43, 10],
    [137, 227, 26, '', 0.55, 12, 'clock'],
    [443, 70, 32, 'R.P.M.', 0.65, 40],
    [492, 162, 28, 'BOOST', 0.62, 20],
    [470, 276, 22, 'OIL °C', 0.53, 120],
    [518, 276, 22, 'RAD °C', 0.67, 120],
    [565, 257, 23, 'FUEL', 0.73, 50],
  ]
  for (const dial of gauges) {
    const [x, y, r] = dial
    for (const s of [-1, 1]) for (const t of [-1, 1]) screw(x + s * r * 0.78, y + t * r * 0.78)
    disk('#101113', x, y, r + 1.6)
    disk('#606052', x, y, r)
    disk('#191a19', x, y, r - 1)
    face(c, dial, false)
  }
  // The compass bowl hangs below the panel. Its rose occupies an unused
  // corner of the atlas above the arched edge of the fascia.
  face(c, [40, 42, 37, '', 0.21, 0, 'heading'], false)
  const fascia = p.finish(0)
  fascia.name = 'Engraved instrument fascia'
  fascia.bumpScale = 0.04
  const glass = new T.MeshPhysicalMaterial({
    name: 'Instrument glass',
    map: fascia.map,
    // Both surfaces share a weatherable atlas. The live finish samples
    // its physical channels even where the glass is entirely dielectric.
    roughnessMap: fascia.roughnessMap,
    roughness: 0.27,
    clearcoat: 0.5,
    clearcoatRoughness: 0.14,
  })
  block([18, -189, 0], [96, 10, 72], steel, 4)
  rod([51, -185, 0], [51, -151, 0], 38, dark, 48, 36)
  rod([51, -153, 0], [51, -149, 0], 49, steel, 48, 36)
  mesh(
    grid(40, 3, (u, v) => {
      const r = 0.001 + v,
        x = r * Math.cos(u * 2 * Math.PI),
        z = r * Math.sin(u * 2 * Math.PI)
      return [51 + 44 * x, -148, 44 * z, (40 - 33 * z) / w, (42 + 33 * x) / h]
    }),
    glass,
  )
  // Arched top edge, with the coaming following the back of the windscreen.
  const crown = (u: number) => 4 + 138 * (2 * u - 1) ** 2
  mesh(
    grid(
      52,
      5,
      (u, v) => {
        const y = lerp(crown(u), h, v)
        return [...at(w * u, y), u, y / h]
      },
      true,
    ),
    fascia,
  )
  mesh(
    grid(60, 6, (u, v) => {
      const [x, y, z] = pane(front, u)
      const [, a, b] = at(w * u, crown(u))
      return [
        lerp((x - panel.position.x) * 1000, 0, v),
        lerp((y - panel.position.y) * 1000, a, v),
        lerp(z * 1000, b, v),
        u,
        v,
      ]
    }),
    rubber,
  )
  block([-121, -145, 0], [15, 308, 660], dark, 6)
  tube(
    Array.from({ length: 41 }, (_, i) => at((w * i) / 40, crown(i / 40), 1)),
    8,
    kit.edge,
  )
  for (const [x, y, r] of gauges) {
    const pos = (u: number, v: number, d: number): [number, number, number, number, number] => {
      const px = x + r * v * Math.cos(u * 2 * Math.PI),
        py = y + r * v * Math.sin(u * 2 * Math.PI)
      return [...at(px, py, d), px / w, py / h]
    }
    const lip = [
      [0.86, 1.7],
      [0.88, 7],
      [0.93, 8],
      [0.99, 6],
      [1.02, -0.5],
    ]
    mesh(
      grid(36, 4, (u, v) => {
        const [radius, depth] = lip[Math.round(4 * v)]
        return pos(u, radius, depth)
      }),
      fascia,
    )
    mesh(
      grid(36, 4, (u, v) => pos(u, 0.001 + 0.877 * v, 4 - 1.6 * v * v)),
      glass,
    )
  }
  // The leather crash pad and reflector are suspended above the central six.
  block([-43, 151, 0], [86, 88, 111], dark, 6)
  block([12, 157, 0], [45, 74, 148], kit.leather, 21)
  rod([-43, 195, 0], [-43, 207, 0], 38, steel, 36, 32)
  rod([-43, 207, 0], [-43, 209, 0], 33, paint('#46615d', 0.13, 0.53), 33, 32)
  for (const s of [-1, 1]) {
    rod([-17, 180, 62 * s], [-40, 276, 62 * s], 4, dark)
    rod([-56, 197, 62 * s], [-26, 219, 62 * s], 3, steel)
    rod([-40, 273, 56 * s], [-40, 273, 66 * s], 5, steel)
  }
  const reflector = new T.MeshPhysicalMaterial({
    name: 'Reflector sight glass',
    color: '#a1bebf',
    transparent: true,
    opacity: 0.23,
    roughness: 0.08,
    depthWrite: false,
  })
  block([-31, 244, 0], [5, 70, 120], reflector, 2).rotation.z = 0.28
  assemble(panel, parts)
}

// The section of the sliding hood has nearly straight sides below the
// horizontal bars and a rounded roof. Each hoop sweeps aft 12 cm.
const arch = [
  [0, 0, 1],
  [0.2, 0.65, 0.66],
  [0.25, 0.78, 0.575],
  [0.3, 0.867, 0.48],
  [0.375, 0.954, 0.31],
  [0.5, 1, 0],
  [0.625, 0.954, -0.31],
]
function slider(x: number, v: number): P {
  const [height, fraction] = section(arch, Math.min(v, 1 - v))
  const low = section(sill, x)[0]
  const top = 0.8 - 0.015 * (x - bow)
  return [x + 0.122 * height, lerp(low, top, height), (v < 0.5 ? 1 : -1) * fraction * skin(x, low)]
}

// The datum for each frame is its foot on the rail. In front of the bow
// the leading border wraps down the cowl, leaving two triangular cheeks
// either side of the raked central windscreen.
function pane(x: number, v: number): P {
  if (x >= bow) return slider(x, v)
  const q = Math.min(v, 1 - v),
    s = v < 0.5 ? 1 : -1
  const side = Math.max(0, 1 - 4 * q)
  const round = Math.min(1, 2 - 4 * q) ** 2
  const foot = front + 0.00001 + 0.035 * round + 0.225 * side ** 1.5
  const low = section(sill, foot)[0]
  const start = [foot, low, s * skin(foot, low)]
  const tip = slider(bow, v)
  const apex: P = [
    lerp(3.345 - 0.067 * round, 3.266, side),
    lerp(0.795 - 0.055 * round, 0.407, side),
    s * lerp(0.165 * Math.sqrt(round), 0.359, side),
  ]
  const t = (x - front) / (bow - front)
  const points = t < 0.84 ? [start, apex] : [apex, tip]
  const f = t < 0.84 ? t / 0.84 : (t - 0.84) / 0.16
  return [
    lerp(points[0][0], points[1][0], f),
    lerp(points[0][1], points[1][1], f),
    lerp(points[0][2], points[1][2], f),
  ]
}

function glazing(parent: T.Group, kit: FlightKit, skins?: T.Material[]) {
  const glass = new T.MeshPhysicalMaterial({
    color: '#a9c5c6',
    opacity: 0.19,
    transparent: true,
    depthWrite: false,
    roughness: 0.086,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    metalness: 0.18,
  })
  // Keep the change in slope at the armoured screen exactly on a mesh row.
  const at = (u: number) => (u <= 0.5 ? lerp(front, bow, 2 * u) : lerp(bow, end, u * 2 - 1))
  workshop(parent).mesh(
    grid(100, 60, (u, v) => [...pane(at(u), v), u, v]),
    glass,
  ).name = 'Perspex hood'
  canopyFrames(parent, kit, pane, (bar) => {
    bar((u) => [front, u], 0.011)
    bar((u) => [lerp(front, bow, 0.84), 0.25 + 0.5 * u], 0.014)
    for (const s of [-1, 1]) {
      bar((u) => [lerp(front, bow, 0.84 * u), 0.5 + s * 0.25], 0.014)
      bar(
        (u) => [
          lerp(front, bow, 0.54 + 0.46 * u),
          0.5 + s * (u < 0.65 ? lerp(0.25, 0.31, u / 0.65) : lerp(0.31, 0.3, (u - 0.65) / 0.35)),
        ],
        0.008,
      )
      bar((u) => [lerp(front, end, u), 0.5 + s * 0.5], 0.018)
      bar((u) => [lerp(bow, end, u), 0.5 + s * 0.3], 0.008)
    }
    for (let i = 0; i < 4; i++) bar((u) => [lerp(bow, end, i / 3), u], i === 0 || i === 3 ? 0.015 : 0.009)
    bar((u) => [bow + 0.023, u], 0.005)
  })
  const parts = new T.Group()
  const { rod, tube, mesh } = workshop(parts)
  const { steel, rubber, dark } = kit
  // The aft edge of the sliding hood overlaps a short, solid fairing.
  // Match the spine at the last open station, down to the actual loft.
  const rail = section(sill, back)[0],
    crown = section(body, back)[0]
  function deck(u: number, v: number): P {
    const [x, y, z] = slider(end, v)
    const station = lerp(x, back, u)
    const height = lerp(rail, crown, section(arch, Math.min(v, 1 - v))[0])
    const lower = section(sill, station)[0]
    const k = lerp(y, height, u)
    const out = lerp(z, (v < 0.5 ? 1 : -1) * skin(back, height), u)
    if (v === 0 || v === 1) return [station, lower, (v === 0 ? 1 : -1) * skin(station, lower)]
    return [station, k, out]
  }
  for (const [i, s] of [1, -1].entries()) {
    workshop(parent).mesh(
      grid(
        16,
        30,
        (u, v) => {
          const xyz = deck(u, s > 0 ? v * 0.5 : 1 - v * 0.5)
          const x = xyz[0],
            lower = section(sill, x)[0]
          const y = lerp(lower, section(body, x)[0], section(arch, v * 0.5)[0])
          return [...xyz, x / 9.6, sideV(x, y) / 2.6]
        },
        s < 0,
      ),
      skins?.[i] ?? paint('#424d36', 0.58, 0.22),
    ).name = 'Rear decking'
  }
  // Stop the view into the aft fuselage around the pilot's armour.
  mesh(
    grid(60, 8, (u, v) => {
      const [x, y, z] = slider(end, u)
      return [x - 0.008, lerp(0.14, y, v), z, u, v]
    }),
    rubber,
  )
  for (const s of [-1, 1]) {
    for (const [dy, r, m] of [
      [-0.01, 0.012, rubber],
      [0, 0.008, steel],
    ] as const) {
      tube(
        Array.from({ length: 25 }, (_, i): P => {
          const x = lerp(bow, 4.79, i / 24),
            y = section(sill, x)[0] + dy
          return [x, y, s * skin(x, y)]
        }),
        r,
        m,
      )
    }
    for (const x of [bow + 0.064, bow + 0.329, end - 0.04]) {
      const y = section(sill, x)[0]
      const w = skin(x, y)
      rod([x, y, s * w], [x, y, s * (w + 0.014)], 0.01, dark, 0.01, 12)
      rod([x, y, s * (w + 0.014)], [x, y, s * (w + 0.018)], 0.007, steel, 0.006, 8)
    }
    // Inside handholds attached to the fixed windscreen bow.
    const a = slider(bow, s > 0 ? 0.15 : 0.85),
      b = slider(bow, s > 0 ? 0.09 : 0.91)
    tube([a, [a[0], a[1] - 0.016, a[2] - s * 0.043], [b[0], b[1] + 0.016, b[2] - s * 0.043], b], 0.004, steel)
    rod([4.075, 0.612, 0.134 * s], [4.35, 0.511, 0.164 * s], 0.012, dark)
    rod([4.081, 0.706, 0.082 * s], [4.35, 0.562, 0.164 * s], 0.01, steel)
  }
  assemble(parent, parts, 1)
}

// Seat-local millimetres. Bind the spade grip and port throttle to the
// existing RAF pilot's fingers. The Hurricane had two ribbed foot troughs
// between exposed tubes rather than a floor across the cockpit.
function controls(station: T.Group, kit: FlightKit) {
  const parts = new T.Group()
  const { mesh, tube, rod, block } = workshop(parts)
  const { dark, rubber, steel, brass } = kit
  const alloy = paint('#a8aba0', 0.54, 0.46)
  const enamel = paint('#65755e', 0.7, 0.11)
  const red = paint('#ae3e24', 0.48, 0.21)
  const box = (at: P, size: P, m: T.Material) => mesh(new T.BoxGeometry(...size), m, at)
  for (const s of [-1, 1]) {
    const z = s * 320
    box([-108, 99, s * 338], [800, 349, 12], enamel)
    rod([-460, 164, z], [303, 164, z], 18, alloy)
    rod([-440, 174, z], [-62, -213, s * 239], 17, alloy)
    rod([-62, -213, s * 239], [265, 350, s * 181], 15, alloy)
    rod([170, 80, s * 285], [283, 454, s * 132], 12, alloy)
    for (const x of [-363, -136, 98, 208]) {
      rod([x, 164, z], [x + 14, 164, z], 20, steel)
      rod([x + 7, 164, z], [x + 7, 164, s * 296], 5, dark, 5, 6)
    }
    const a = 136 * s
    box([-369, -193, a], [496, 10, 135], alloy)
    for (let i = -2; i <= 2; i++) rod([-609, -188, a + i * 23], [-129, -188, a + i * 23], 3, steel, 3, 7)
    rod([-516, -112, a - 51], [-516, -112, a + 51], 12, dark)
    rod([-527, -112, a], [-578, -178, a], 10, alloy)
    for (const y of [86, 100, 114])
      tube(
        [
          [-429, y, 308 * s],
          [-301, y, 315 * s],
          [-94, y - 63, 310 * s],
          [180, y - 99, 295 * s],
        ],
        4,
        y === 100 ? brass : dark,
      )
  }
  rod([-244, -197, 0], [-204, 183, 0], 14, alloy)
  mesh(new T.TorusGeometry(51, 9, 10, 42), rubber, [-204, 227, 0]).rotation.y = Math.PI / 2
  // Pneumatic brake lever just aft of the rim, firing button above it.
  rod([-186, 180, 4], [-177, 254, -18], 4, steel)
  tube(
    [
      [-177, 254, -18],
      [-184, 265, 0],
      [-199, 255, 37],
    ],
    4,
    steel,
  )
  block([-200, 276, 0], [32, 27, 39], dark, 5)
  rod([-184, 276, 0], [-179, 276, 0], 11, brass)
  rod([-179, 276, 0], [-172, 276, 0], 8, red)
  tube(
    [
      [-207, 173, -21],
      [-217, 126, -24],
      [-254, 23, -25],
      [-256, -163, -4],
    ],
    4,
    rubber,
  )
  // Port quadrant and elevator trim wheel. On the other side the pilot
  // has the hydraulic selector, handle and a small case for folded maps.
  block([-165, 144, 272], [135, 82, 45], dark, 8)
  for (const [x, z, r] of [
    [-178, 211, 12],
    [-210, 274, 8],
  ]) {
    rod([-116, 130, z + 23], [x, 231, z + 23], 6, alloy)
    rod([x, 231, z + 26], [x, 231, z - 23], r, rubber)
  }
  rod([-133, 142, 250], [-133, 142, 227], 16, steel, 16, 12)
  mesh(new T.TorusGeometry(63, 7, 8, 36), alloy, [-28, 17, 249])
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    rod([-28, 17, 249], [-28 + 61 * Math.cos(a), 17 + 61 * Math.sin(a), 249], 5, alloy, 4, 8)
  }
  rod([-28, 17, 265], [-28, 17, 234], 17, steel, 16, 16)
  block([-260, 114, -267], [135, 11, 65], dark, 4)
  rod([-285, 110, -269], [-257, 182, -262], 5, alloy)
  rod([-257, 174, -262], [-255, 193, -262], 10, rubber)
  block([-202, 220, -313], [145, 94, 34], kit.leather, 9)
  block([-202, 242, -294], [140, 47, 9], kit.edge, 4)
  rod([-202, 232, -291], [-202, 232, -285], 6, brass)
  assemble(station, parts)
}

export function cockpit(parent: T.Group, skins?: T.Material[]) {
  const kit = flightKit('raf', 'raf', true, 'hurricane')
  kit.vest.name = '1932 pattern life-saving waistcoat'
  kit.vest.color.set('#96966d')
  const station = new T.Group()
  station.name = 'Pilot station'
  parent.add(station)
  station.position.set(seatX, seatY, 0)
  flightSeat(station, kit)
  // The switch boxes sit down inside the longerons, below the rails.
  const ledges = new T.Group()
  ledges.position.y = -0.089
  station.add(ledges)
  consoleDetails(ledges, kit)
  aviator(station, kit)
  // The shared RAF station has a Spitfire resin bucket. Gloster's Mk I
  // had a metal pan. This kit is private to this aircraft.
  const pan = station.getObjectByName('Pressed resin seat') as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >
  pan.material.color.set('#93998f')
  pan.material.metalness = 0.38
  pan.material.name = pan.name = 'Aluminium seat'
  controls(station, kit)
  hurricanePanel(parent, kit)
  glazing(parent, kit, skins)
}
