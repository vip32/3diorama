import * as T from 'three'
import { assemble, type FlightKit } from './flightKit'
import { workshop, type P } from './geometry'
import { analogPanel, switchBank, type Dial } from './rotaryPanel'
import type { Grip } from './crewContacts'

const sides = [-1, 1]
const edge = (w: number) => (x: number) => 4 + Math.max(0, Math.abs(w / 2 - x) - w * 0.387) * 0.84

// Instrument order and proportions of the surviving front panel shown
// at aviation.watergeek.eu/ah1-panel.html. The missing lower-right radio
// blank, individual switch positions and gauge readings are illustrative.
function gunnerPanel(station: T.Group, k: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Gunner’s instrument panel'
  panel.position.set(-0.49, 0.18, 0)
  panel.rotation.z = 0.072
  station.add(panel)
  const { dial, knob, toggle, lamp, plate, label, p, screw, build } = analogPanel(
    panel,
    k,
    536,
    224,
    edge(536),
  )
  const dials: Dial[] = [
    [226, 59, 25, 'TORQ', 0.61, 50],
    [226, 118, 25, 'N1 RPM', 0.88, 100],
    [226, 177, 25, 'EGT', 0.66, 1000],
    [303, 75, 41, 'KNOTS', 0.45, 200],
    [393, 75, 41, '', 0, 0, 'horizon'],
    [483, 91, 41, 'ALT', 0.37, 10, 'altimeter'],
    [303, 169, 41, 'RPM', 0.81, 400],
    [393, 169, 41, '', 0.31, 0, 'heading'],
  ]
  dials.forEach(dial)
  plate(442, 140, 82, 72, '#484b49')
  plate(47, 25, 143, 69)
  label('INTERPHONE', 119, 15, 6, '#151616')
  for (let i = 0; i < 6; i++) {
    const x = 61 + i * 23
    label(['1', '2', '3', '4', 'INT', 'NAV'][i], x, 49, 5)
    toggle(x, 37)
  }
  knob(79, 74, 9)
  knob(114, 74, 13, 0.7)
  label('VOL', 153, 75, 6)
  plate(47, 96, 143, 68)
  knob(67, 129, 12, 1.3)
  knob(104, 129, 12, 2.1)
  knob(162, 129, 12, 0.4)
  label('MANUAL', 72, 151, 5)
  label('UHF', 119, 109, 5)
  label('PRESET', 158, 151, 5)
  plate(47, 165, 143, 48)
  lamp(153, 187, 'CHIP', true)
  toggle(62, 183)
  label('TEST', 63, 202, 5)
  toggle(100, 185)
  label('PRESS', 101, 202, 5)
  plate(9, 65, 35, 147)
  for (const [i, t] of ['XMTR', 'INT', 'UHF', 'FM', 'VHF'].entries()) label(t, 26, 79 + i * 8, 5.5)
  p.rect('#a63523', 17, 139, 17, 28)
  toggle(26, 151)
  for (const x of [70, 187, 276, 371, 449]) screw(x, 10)
  build('Gunner’s flight instruments')
}

// Separate the full flight group in front of the pilot from the
// smaller engine and fuel gauges. No later TOW indicators or screens.
function pilotPanel(station: T.Group, k: FlightKit) {
  const panel = new T.Group()
  panel.name = 'Instrument panel'
  panel.position.set(-0.43, 0.167, 0)
  panel.rotation.z = 0.075
  station.add(panel)
  const { dial, knob, toggle, lamp, plate, label, screw, p, build } = analogPanel(
    panel,
    k,
    600,
    322,
    edge(600),
  )
  const dials: Dial[] = [
    [54, 98, 35, 'RPM', 0.81, 400],
    [54, 182, 32, 'TORQ', 0.61, 50],
    [54, 261, 31, 'N1 RPM', 0.88, 100],
    [153, 93, 42, 'KNOTS', 0.45, 200],
    [250, 91, 45, '', 0, 0, 'horizon'],
    [349, 93, 42, 'ALT', 0.37, 10, 'altimeter'],
    [153, 188, 42, 'TURN', 0.54, 0, 'turn'],
    [250, 188, 42, '', 0.31, 0, 'heading'],
    [349, 188, 42, 'UP', 0.52, 6, 'climb'],
    [143, 276, 32, '', 0.6, 12, 'clock'],
    [344, 276, 32, 'EGT', 0.66, 1000],
    [439, 96, 29, 'OIL P', 0.51, 150],
    [509, 96, 29, 'OIL °C', 0.52, 150],
    [439, 167, 29, 'XMSN P', 0.54, 100],
    [509, 167, 29, 'XMSN', 0.46, 150],
    [439, 236, 29, 'FUEL P', 0.41, 50],
    [509, 236, 29, 'LBS', 0.65, 1500],
  ]
  dials.forEach(dial)
  for (const x of [96, 400, 549]) p.line('#151719', x, 48, x, 315, 1.35)
  for (const x of [90, 191, 336, 532]) screw(x, 12)
  for (const x of [16, 97, 186, 402, 551, 588]) screw(x, 311)
  lamp(124, 29, 'CAUTION')
  lamp(176, 29, 'RPM')
  lamp(386, 29, 'FIRE', true)
  lamp(440, 29, 'CHIP')
  lamp(491, 29, 'FUEL')
  plate(196, 239, 99, 69)
  label('STORES SELECT', 245, 249, 6)
  knob(218, 277, 12, 0.75)
  knob(272, 277, 12, 1.2)
  label('INBD', 219, 298, 5)
  label('OUTBD', 273, 298, 5)
  plate(554, 76, 37, 191)
  for (const [i, t] of ['TEST', 'INST', 'COMP', 'RESET'].entries()) {
    label(t, 572, 89 + i * 45, 5)
    toggle(572, 106 + i * 45)
  }
  plate(410, 275, 126, 37)
  label('PITOT', 447, 293, 5)
  label('HEAT', 492, 293, 5)
  toggle(427, 295)
  toggle(517, 295)
  build('Engraved instrument fascia')
}

// US Army FM 1-40, fig. 12-12. Gunner uses the two separate hand
// grips of a gimballed reflex sight on a folding parallel linkage.
export function sightGrip(s: number): Grip {
  return { start: [-0.321, 0.242, 0.097 * s], end: [-0.304, 0.346, 0.097 * s], radius: 0.017 }
}

function sight(station: T.Group, k: FlightKit, gunner: boolean) {
  const parent = new T.Group()
  parent.name = gunner ? 'Gunner’s articulated turret sight' : 'M73 reflex sight'
  station.add(parent)
  const parts = new T.Group()
  const { tube, rod, block, mesh } = workshop(parts)
  const { rubber, dark, steel } = k
  if (gunner) {
    block([-477, -395, 0], [129, 56, 94], dark, 7)
    for (const s of sides) {
      const z = 24 * s
      rod([-485, -377, z], [-421, -5, z], 11, dark, 11, 10)
      rod([-454, -377, z], [-390, -5, z], 9, steel, 9, 10)
      rod([-438, -4, z], [-308, 83, z], 9, dark, 9, 10)
      rod([-408, -18, z], [-293, 60, z], 8, dark, 8, 10)
      for (const [x, y] of [
        [-480, -376],
        [-419, -8],
        [-307, 78],
      ])
        rod([x, y, z - 15], [x, y, z + 15], 16, dark, 16, 12)
      const g = sightGrip(s)
      const bar = (p: P): P => [p[0] * 1000, p[1] * 1000, p[2] * 1000]
      rod(bar(g.start), bar(g.end), g.radius * 1000, rubber, g.radius * 1000, 18)
      block([-303, 362, 97 * s], [49, 38, 39], dark, 8)
      rod([-305, 359, s * 97], [-313, 358, 0], 16, dark, 16, 14)
      rod([-287, 368, 97 * s], [-273, 368, 97 * s], 7, k.stripe, 6, 9)
      rod([-326, 353, 97 * s], [-335, 339, s * 97], 5, steel, 3)
      block([-320, 235, 97 * s], [52, 10, 39], dark, 4)
      rod([-306, 241, 97 * s], [-296, 330, 97 * s], 4, steel, 4, 10)
    }
    block([-419, -7, 0], [73, 45, 84], dark, 6)
    block([-305, 86, 0], [74, 79, 71], dark, 7)
    rod([-302, 111, 0], [-302, 270, 0], 25, dark, 21, 18)
    for (const y of [125, 138, 237, 254]) rod([-302, y, 0], [-302, y + 8, 0], 28, steel, 28, 12)
    rod([-302, 261, -40], [-302, 261, 40], 28, dark, 28, 20)
    rod([-302, 261, -43], [-302, 261, -61], 24, rubber, 24, 16)
    tube(
      [
        [-476, -407, 0],
        [-516, -377, 0],
        [-474, -303, 0],
        [-456, -79, 0],
        [-419, -30, 0],
        [-339, 0, 0],
        [-305, 48, 0],
      ],
      5,
      rubber,
    )
  } else {
    block([-473, 352, 0], [143, 42, 128], dark, 5)
    rod([-458, 343, 0], [-458, 379, 0], 49, rubber, 46, 16)
  }
  const x = gunner ? -311 : -458
  const y = gunner ? 302 : 373
  block([x, y + 34, 0], [77, 78, 88], dark, 6)
  for (const s of sides) {
    rod([x, y + 42, 37 * s], [x, y + 42, 59 * s], 20, dark, 18, 18)
    rod([x, y + 42, 57 * s], [x, y + 42, 66 * s], 14, rubber, 14, 24)
    rod([x - 14, y + 78, 42 * s], [x + 10, y + 148, 42 * s], 3.7, dark, 3.7, 10)
    rod([x + 27, y + 71, 41 * s], [x + 16, y + 130, 41 * s], 2.7, dark, 2.7, 10)
    rod([x + 10, y + 147, 45 * s], [x + 10, y + 147, 38 * s], 5, steel, 5, 8)
  }
  rod([x, y + 71, 0], [x, y + 84, 0], 35, rubber, 34, 32)
  rod([x, y + 83, 0], [x, y + 87, 0], 29, k.visor, 28, 32)
  rod([x + 10, y + 148, -43], [x + 10, y + 148, 43], 3, dark, 3, 12)
  const glass = new T.MeshPhysicalMaterial({
    name: 'Reflector plate',
    color: '#adc9bf',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    roughness: 0.13,
    side: T.DoubleSide,
  })
  mesh(new T.BoxGeometry(4, 70, 79), glass, [x - 1, y + 117, 0]).rotation.z = -0.33
  assemble(parent, parts)
}

export function cobraPanels(station: T.Group, k: FlightKit, gunner: boolean) {
  if (gunner) gunnerPanel(station, k)
  else pilotPanel(station, k)
  sight(station, k, gunner)
  const legends = gunner
    ? [
        ['TURRET', 'OVERRIDE', 'SELECT', 'CAUTION', 'LIGHTS', 'INTERPHONE', 'BREAKERS'],
        ['UHF', 'RADIO', 'FM', 'NAV', 'VHF', 'FUEL', 'BREAKERS'],
      ]
    : [
        ['UHF', 'FM', 'VHF', 'ADF', 'INTERPHONE', 'CAUTION', 'BREAKERS'],
        ['WING STORES', 'TURRET', 'MASTER ARM', 'GOVERNOR', 'LIGHTS', 'FUEL', 'BREAKERS'],
      ]
  for (const [i, entries] of legends.entries()) {
    const bank = new T.Group()
    bank.name = i ? 'Port console' : 'Starboard console'
    station.add(bank)
    const offset = gunner ? 0.34 : 0.349
    bank.position.set(-0.47, -0.016, i ? offset : -offset)
    bank.rotation.z = -0.084
    switchBank(bank, k, [entries], gunner ? 96 : 111, 618, 309, 'Engraved switch plates')
  }
}
