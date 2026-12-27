import * as T from 'three'
import { assemble, type FlightKit } from './flightKit'
import { workshop, type P } from './geometry'
import { analogPanel, switchBank, type Dial } from './rotaryPanel'
import { engraving } from './uh1hPanel'

// TM 55-1520-209-10, fig. 2-23. Engine beep trims on the left,
// searchlight in the centre and a rocker at the bevelled right edge.
export function thrustPlate() {
  const { p, label, plate, finish } = engraving(88, 52, 4220)
  plate(0, 0, 88, 52)
  label('RPM INCR', 17, 8, 4.2)
  label('1      1 & 2', 17, 14, 4.3)
  label('DECR', 17, 43, 4.3)
  label('SEARCH LT', 46, 8, 4.2)
  label('EXTEND', 46, 14, 4.1)
  label('RETRACT', 46, 42, 4.2)
  p.disk('#141414', 46, 26, 10)
  label('ON', 72, 11, 4.5)
  label('OFF', 72, 39, 4.5)
  p.rect('#131313', 67, 15, 12, 19)
  return finish('Thrust control rod')
}

// TM 55-1520-209-10, fig. 2-7, sheets 1–3. Facing forward, each of
// the two flight groups has torque and rotor RPM on its own left.
// Twin engine and hydraulic gauges fill a separate central section.
export function chinookPanel(root: T.Group, k: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(1.178, 2.1, -0.57)
  panel.rotation.z = 0.072
  root.add(panel)
  const w = 1530,
    h = 366
  const crown = (x: number) => 5 + (57 * Math.max(0, Math.abs((x - w / 2) / (w / 2)) - 0.3) ** 2) / 0.49
  const { at, dial, knob, lamp, toggle, label, screw, plate, p, build } = analogPanel(
    panel,
    k,
    w,
    h,
    crown,
    w / 2 + 570,
  )
  const { rect, line, disk } = p
  for (const x of [540, 990]) {
    line('#151616', x, 6, x, h, 1.8)
    for (const y of [16, 104, 235, h - 12]) {
      screw(x - 9, y)
      screw(x + 9, y)
    }
  }
  for (const offset of [0, 990]) {
    const pilot = offset > 0
    const dials: Dial[] = [
      [75, 124, 39, 'TORQUE', 0.61, 12],
      [75, 220, 39, 'RPM', 0.79, 300],
      [169, 99, 42, 'KNOTS', 0.44, 180],
      [286, 103, 58, '', 0, 0, 'horizon'],
      [401, 106, 42, 'ALT', 0.33, 10, 'altimeter'],
      [286, 218, 42, '', 0.21, 0, 'heading'],
      [401, 204, 42, 'UP', 0.47, 6, 'climb'],
      [169, 290, 37, 'TURN', 0.53, 0, 'turn'],
      [401, 294, 34, '', 0.51, 12, 'clock'],
    ]
    for (const [x, ...d] of dials) dial([x + offset, ...d])
    if (pilot) {
      dial([offset + 286, 309, 39, '', 0.21, 0, 'heading'])
      disk('#242727', offset + 286, 309, 19)
      line('#c4ac67', offset + 283, 293, offset + 283, 325, 1.6)
      line('#f1e8ce', offset + 270, 309, offset + 302, 309, 1.5)
      for (let i = -2; i <= 2; i++) disk('#f1e8ce', offset + 286 + 6 * i, 309, 0.9)
    }
    const card = offset + 454
    rect('#bdb9a3', card, 128, 73, 137)
    label('CHECKLIST', card + 36, 139, 7, '#242726')
    for (const [i, t] of [
      'TAKE-OFF',
      '1   CONTROLS',
      '2   WHEEL BRAKES',
      '3   FUEL',
      '4   LAMPS',
      '5   SYSTEMS',
      'LANDING',
      '1   INSTRUMENTS',
      '2   HYDRAULICS',
      '3   RAMP',
      '4   TRIM',
    ].entries()) {
      label(t, card + 36, 151 + i * 10, i === 0 || i === 6 ? 6 : 5.1, '#242726')
    }
    screw(card + 4, 133)
    screw(card + 69, 260)
    plate(offset + 127, 161, 85, 80, '#434744')
    label('DC   ELEC', offset + 169, 232, 5.6)
    for (const x of [227, 345]) toggle(offset + x, 209)
    lamp(offset + (pilot ? 164 : 397), pilot ? 25 : 38, 'CAUTION')
    const air = offset + (pilot ? 487 : 71)
    knob(air, 291, 9, 0.45)
    label('COCKPIT AIR', air, 316, 5.6)
    for (const x of [33, 232, 501]) screw(offset + x, 350)
  }
  // Fire pulls and guarded selector, with diagonal hazard stripes.
  plate(677, 10, 176, 68)
  const parts = new T.Group()
  const { block, rod } = workshop(parts)
  for (let i = 0; i < 13; i++) line('#ba9135', 680 + i * 10, 74, 730 + i * 10, 14, 3)
  for (const x of [693, 837]) {
    rod(at(x, 54, 1), at(x, 54, 24), 6.5, k.steel)
    block(at(x, 54, 23), [17, 17, 58], k.stripe, 3)
    label('FIRE PULL', x, 37, 6.1)
  }
  toggle(765, 32)
  label('FIRE DETECTOR', 765, 69, 6.2)
  const engines: Dial[] = []
  for (let side = 0; side < 2; side++) {
    const a = 598 + side * 64,
      b = 729 + side * 64
    engines.push(
      [a, 109, 26, 'AC LOAD', 0.48, 1],
      [a, 169, 26, 'DC LOAD', 0.65, 1],
      [a, 229, 26, 'TRIM', 0.45, 100],
      [b, 109, 26, 'N1 RPM', 0.87, 100],
      [b, 169, 26, 'EGT', 0.65, 1000],
      [b, 229, 26, 'OIL °C', 0.57, 150],
      [b, 289, 26, 'OIL PSI', 0.66, 150],
    )
    label('NO. ' + (side + 1) + '   ENGINE', b, 341, 6.7)
    label(side + 1 + '   GEN', a, 75, 6.2)
  }
  engines.push(
    [856, 109, 26, 'XMSN P', 0.55, 100],
    [920, 109, 26, 'BOOST 1', 0.77, 4000],
    [920, 169, 26, 'BOOST 2', 0.78, 4000],
    [856, 229, 26, 'XMSN °C', 0.56, 150],
    [920, 229, 26, 'UTILITY', 0.77, 4000],
    [856, 334, 24, 'FUEL', 0.66, 40],
  )
  engines.forEach(dial)
  for (const [x, y, msg] of [
    [856, 169, 'PRESS'],
    [856, 283, 'TEMP'],
    [920, 334, 'L + R'],
  ] as const) {
    plate(x - 24, y - 23, 48, 46)
    knob(x, y - 2, 10, 0.56)
    label(msg, x, y + 16, 4.7)
  }
  plate(569, 263, 116, 87)
  label('AIRSPEED LIMITS', 627, 274, 6.2)
  for (let i = 0; i < 6; i++) {
    const y = 284 + i * 10
    for (const x of [574, 612, 650]) line('#c9c4a9', x, y, x + 22 + Math.sin(x + i) * 5, y, 1.7)
  }
  build('Engraved instrument fascia', 990)
  assemble(panel, parts)
}

// Fig. 2-6 and 2-8. Three columns of analogue boxes, a separate pair
// of engine-condition levers on the pedestal and cabin controls above.
export function chinookConsoles(pilot: T.Group, k: FlightKit) {
  const radio = new T.Group()
  radio.name = 'Centre pedestal and engine condition levers'
  radio.position.set(-0.438, -0.04, 0.57)
  radio.rotation.z = -0.16
  pilot.add(radio)
  switchBank(
    radio,
    k,
    [
      ['ADF', 'VHF', 'UHF', 'FM', 'VOR', 'NAV', 'INTERPHONE', 'LIGHTS'],
      ['CAUTION', 'CAUTION', 'FUEL', 'ENGINE', 'POWER', 'TRANSPONDER', 'IFF', 'RADIO'],
      ['CYCLIC TRIM', 'FRICTION', 'PITCH', 'APU', 'HYDRAULICS', 'INTERPHONE', 'CARGO', 'WIPER'],
    ],
    489,
    805,
    202,
    'Engraved switch plates',
  )
  const parts = new T.Group()
  const { rod, block, tube } = workshop(parts)
  block([354, -245, 0], [735, 134, 478], k.dark, 13).rotation.z = 0.16
  block([330, 30, 0], [164, 63, 146], k.rubber, 9)
  for (const s of [-1, 1]) {
    const z = 42 * s
    block([324, 63, z], [146, 8, 15], k.dark, 3)
    for (const x of [271, 315, 361, 388]) rod([x, 67, z - 15], [x, 67, z + 15], 1.3, k.stitch)
    rod([332, 62, z], [279, 149, z], 6, k.steel, 5, 10)
    rod([279, 149, z - 21], [279, 149, z + 21], 16, k.rubber, 16, 12)
    rod([279, 149, z + 19 * s], [279, 149, z + 23 * s], 11, k.steel, 11, 12)
    for (const x of [73, 197, 612]) {
      const rail = 245 * s
      tube(
        [
          [x, 0, rail],
          [x, 42, rail],
          [x + 99, 42, rail],
          [x + 99, 0, rail],
        ],
        5,
        k.dark,
      )
    }
  }
  assemble(radio, parts)
  const overhead = new T.Group()
  overhead.name = 'Overhead switch panel'
  overhead.rotation.x = Math.PI
  overhead.position.set(-0.286, 0.844, 0.57)
  pilot.add(overhead)
  switchBank(
    overhead,
    k,
    [
      ['LIGHTS', 'CAUTION', 'HYDRAULICS', 'TROOP JUMP', 'HEATER', 'WIPERS', 'BREAKERS'],
      ['DOME LIGHTS', 'BATTERY', 'GENERATOR', 'APU', 'ENGINE START', 'FUEL', 'BREAKERS'],
      ['PANEL LIGHTS', 'PITOT', 'ANTI-ICE', 'ELECTRONICS', 'HOIST', 'CARGO HOOK', 'BREAKERS'],
    ],
    512,
    712,
    109,
    'Overhead electrical panel',
  )
  const lamps = new T.Group()
  const fixtures = workshop(lamps)
  fixtures.block([420, -141, 0], [581, 111, 411], k.dark, 10)
  for (const s of [-1, 1]) {
    const z = 293 * s
    fixtures.rod([343, -39, 230 * s], [342, -35, z], 14, k.dark, 12)
    fixtures.rod([344, -37, z], [305, 16, z + 16 * s], 22, k.rubber, 25, 18)
    fixtures.rod([305, 16, z + 16 * s], [302, 20, z + 17 * s], 21, k.stitch, 21, 16)
    const points = Array.from({ length: 64 }, (_, i): P => [
      340 + 1.6 * i,
      -23 + 91 * Math.sin((Math.PI * i) / 63) + 5 * Math.sin(i),
      z + 5 * Math.cos(i),
    ])
    fixtures.tube(points, 2.5, k.rubber)
    fixtures.block([454, -36, z], [53, 48, 62], k.dark, 4)
  }
  assemble(overhead, lamps)
}
