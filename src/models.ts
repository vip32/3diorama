import { buildIl2 } from './ilyushin'
import { buildStuka } from './stuka'
import { buildSpitfire } from './spitfire'
import { buildHurricane } from './hurricane'
import { buildPhantom } from './phantom'
import { buildFreedomFighter } from './f5a'
import { buildThunderchief } from './f105d'
import { buildCrusader } from './f8e'
import { rotorExposure } from './uh1hRotors'
import { buildHuey } from './uh1h'
import { buildSkyraider } from './a1h'
import { buildMig21 } from './mig21'
import { buildBf110 } from './bf110'
import { bf110Prop } from './bf110EngineShape'
import { buildBf109 } from './bf109'
import { buildFw190 } from './fw190'
import { buildP38, lightningProp } from './p38'
import { buildP51 } from './p51'
import type { Group, Mesh } from 'three'
import type { P } from './geometry'

import { factory, type Settings, type AircraftId } from './settings'
export type { Settings } from './settings'
export const collections = {
  ww2: 'WW2',
  vietnam: 'Vietnam War',
}
export type Propeller = {
  x: number
  radius: number
  blades: number
  yellowTips: boolean
  navyBands?: boolean
}
type View = [bearing: number, elevation: number, span: number, extent: number, lens: number]
export interface RotorExposure {
  moving: ReadonlySet<Mesh>
  pose(seconds: number): void
}
export interface Model {
  id: AircraftId
  collection: keyof typeof collections
  name: string
  maker: string
  setting: string
  service: string
  era: string
  badge: string
  article: string
  note?: string
  reference: [string, string]
  morePhotos?: [string, string]
  span: number
  length: number
  engine: string
  configuration: string
  build: () => Group
  file: string
  occlusion: string
  terrain:
    | 'river'
    | 'channel'
    | 'steppe'
    | 'jungle'
    | 'delta'
    | 'barbarossa'
    | 'kanal'
    | 'oslofjord'
    | 'rhine'
    | 'weser'
    | 'dunkirk'
    | 'dongnai'
    | 'tonkin'
    | 'yankee'
    | 'karst'
    | 'tayninh'
  defaults: Settings
  adjustableDive: boolean
  views: Record<string, View>
  target: P
  cockpit: P
  probe: P
  wingSurface: number // representative upper wing height in metres for canopy reflections
  prop?: Propeller
  rotors?: { diameter: number; exposure: (root: Group) => RotorExposure }
}

const il2Profiles =
  'https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-early1943.htm'

// One catalogue is used by the selector, photography controls and GLB builder.
// Each factory builds a fresh static model with a named hood.
export const models: Model[] = [
  {
    id: 'il2',
    collection: 'ww2',
    name: 'Il-2 Sturmovik',
    maker: 'Ilyushin',
    service: 'Soviet Air Force',
    setting: 'Kursk',
    era: 'July 1943',
    badge: 'star',
    article:
      'A two-seat Sturmovik banks over a tank battle on the southern flank of the Kursk salient. The straight wings, shortened rear canopy and white lightning arrow follow a photographed aircraft from the summer of 1943.',
    note: 'The battlefield and the aircraft’s presence here are illustrative. The markings do not establish a specific unit or sortie.',
    reference: ['Il-2 photographs and colour profiles', il2Profiles],
    morePhotos: [
      'White-arrow photos',
      il2Profiles + '#:~:text=Il-2M%20with%20an%20interesting%20arrow%20emblem',
    ],
    span: 14.6,
    length: 11.6,
    engine: 'Mikulin AM-38F',
    configuration: 'Straight wings, two seats',
    build: buildIl2,
    file: 'Il-2',
    occlusion: 'il2.bin',
    terrain: 'steppe',
    defaults: factory.il2,
    adjustableDive: true,
    target: [0.12, -0.392, 0],
    cockpit: [-0.083, 0.737, 0.09],
    probe: [-0.103, 0.897, 0],
    wingSurface: -0.05,
    prop: { x: 0.463, radius: 1.8, blades: 3, yellowTips: false },
    views: {
      formation: [-0.7, 0.224, 12.6, 7.23, 52],
      cockpit: [-0.314, 0.216, 3.54, 2.1, 85],
      instruments: [Math.PI / 2, 0.305, 0.707, 0.401, 28],
      pilot: [-0.235, -0.134, 0.98, 0.57, 88],
      profile: [0.021, 0.128, 13.42, 7.1, 55],
      nose: [-1.534, 0.04, 16.221, 7.22, 57],
      chase: [2.452, 0.22, 14.4, 8.52, 58],
      underside: [-1.034, -0.755, 14.927, 8.75, 52],
    },
  },
  {
    id: 'stuka',
    collection: 'ww2',
    name: 'Ju 87 D-3 Stuka',
    maker: 'Junkers',
    service: 'Luftwaffe',
    setting: 'Stalingrad',
    era: 'Winter 1942–43',
    badge: 'cross',
    article:
      'A dive bomber over the industrial bank of the Volga. Its centreline cradle swung the bomb clear of the propeller. Worn winter whitewash reveals the darker camouflage beneath. The second crew member faces aft under the long glazed hood.',
    reference: [
      'Ju 87D in the RAF Museum archives',
      'https://www.rafmuseum.org.uk/our-collection/supporting-research/archive-exhibitions/ju-87d/',
    ],
    note: 'The unit, crew and sortie are illustrative. National markings, including the fin swastika, are shown as they were applied at the time.',
    span: 13.8,
    length: 11,
    engine: 'Junkers Jumo 211 J',
    configuration: 'Short wings, fixed gear',
    build: buildStuka,
    file: 'Ju-87-D-3',
    occlusion: 'stuka.bin',
    terrain: 'river',
    defaults: factory.stuka,
    adjustableDive: true,
    target: [0.12, -0.524, 0],
    cockpit: [0.071, 0.716, 0.036],
    probe: [0.083, 0.822, 0],
    wingSurface: -0.27,
    prop: { x: 0.482, radius: 1.82, blades: 3, yellowTips: false },
    views: {
      formation: [-0.843, 0.186, 11.38, 7.44, 52],
      cockpit: [-0.31, 0.19, 3.664, 2.426, 85],
      instruments: [Math.PI / 2, 0.305, 0.67, 0.401, 28],
      pilot: [-0.289, 0.383, 1.02, 0.58, 88],
      profile: [-0.059, 0.175, 12.516, 7.31, 55],
      nose: [-1.511, -0.21, 15.336, 7.68, 57],
      chase: [2.09, 0.543, 13.58, 8.52, 58],
      underside: [-1.03, -0.74, 14.22, 8.85, 52],
    },
  },
  {
    id: 'spitfire',
    collection: 'ww2',
    name: 'Spitfire Mk IX',
    maker: 'Supermarine',
    service: 'Royal Air Force',
    setting: 'English Channel',
    era: '1943',
    badge: 'raf',
    article:
      'This scene imagines MH434 above the English Channel in the markings of No. 222 Squadron. Built at Castle Bromwich in 1943, the aircraft carries the distinctive ZD-B codes.',
    note: 'The paint follows the restored MH434. The camera, aerials and identification lamp follow wartime Mk IX installations. Their precise fit on this flight is illustrative.',
    reference: ['History of MH434', 'https://ofmc.co.uk/supermarine-spitfire-ixb-mh434/history/'],
    span: 11.23,
    length: 9.47,
    engine: 'Rolls-Royce Merlin 66',
    configuration: 'Standard wingtips',
    build: buildSpitfire,
    file: 'Spitfire-Mk-IX',
    occlusion: 'occlusion.bin',
    terrain: 'channel',
    defaults: factory.spitfire,
    adjustableDive: false,
    target: [0.06, -0.412, 0],
    cockpit: [-0.087, 0.342, 0.085],
    probe: [0, 0.565, 0],
    wingSurface: -0.34,
    prop: { x: 0.477, radius: 1.644, blades: 4, yellowTips: true },
    views: {
      formation: [-0.596, 0.115, 10.36, 7.02, 46],
      cockpit: [-0.278, 0.229, 2.52, 1.42, 92],
      instruments: [Math.PI / 2, 0.305, 0.612, 0.401, 28],
      pilot: [-0.125, 0.176, 0.94, 0.56, 88],
      profile: [-0.196, 0.045, 11.39, 6.32, 52],
      chase: [1.98, 0.193, 12.41, 7.68, 62],
      underside: [-1.024, -0.658, 12.41, 8.35, 57],
      nose: [-1.518, 0.045, 13.71, 7.78, 52],
    },
  },
  {
    id: 'hurricane',
    collection: 'ww2',
    name: 'Hurricane Mk I',
    maker: 'Hawker',
    service: 'Royal Air Force',
    setting: 'Operation Dynamo · Dunkirk',
    era: '31 May 1940',
    badge: 'raf',
    article:
      'Pilot Officer Kenneth McGlashan flew P2902, DX-R of No. 245 Squadron, from Hawkinge to cover the evacuation at Dunkirk. After combat with a Bf 109 he brought the damaged Hurricane down on the beach at Leffrinckoucke.',
    note: 'Shown before the damage. The pilot’s likeness and beach scene are interpretations. National markings follow period practice. Code placement and the split Night and white undersides are reconstructed with reference to the restored P2902.',
    reference: ['245 Squadron on 31 May 1940', 'https://martinaviationpages.com/31-may-1940/#:~:text=P2902'],
    morePhotos: ['Hawker Hurricane', 'https://en.wikipedia.org/wiki/Hawker_Hurricane'],
    span: 12.192,
    length: 9.576,
    engine: 'Rolls-Royce Merlin III',
    configuration: 'Metal wings, eight .303 Brownings',
    build: buildHurricane,
    file: 'Hurricane-Mk-I',
    occlusion: 'hurricane.bin',
    terrain: 'dunkirk',
    defaults: factory.hurricane,
    adjustableDive: true,
    target: [-0.06, -0.514, 0],
    cockpit: [-1.045, 0.483, 0.07],
    probe: [-1.075, 0.73, 0],
    wingSurface: -0.35,
    prop: { x: 0.354, radius: 1.638, blades: 3, yellowTips: true },
    views: {
      formation: [-0.705, 0.194, 11.18, 6.46, 57],
      cockpit: [-0.48, 0.19, 2.52, 1.4, 81],
      instruments: [Math.PI / 2, 0.435, 0.84, 0.475, 30],
      pilot: [-0.74, -0.035, 0.97, 0.56, 84],
      profile: [0.163, 0.064, 11.56, 6.32, 78],
      nose: [-1.535, 0.058, 14.28, 7.72, 62],
      chase: [2.54, 0.2, 12.12, 7.2, 57],
      underside: [-0.93, -0.84, 13.3, 7.95, 55],
    },
  },
  {
    id: 'f4',
    collection: 'vietnam',
    name: 'F-4C Phantom II',
    maker: 'McDonnell',
    service: 'U.S. Air Force',
    setting: 'Central Vietnam',
    era: '1966',
    badge: 'usaf',
    article:
      'A Phantom banks over a river valley in central Vietnam. Tan and two shades of green break up the jet’s outline against the forest. Behind the wing, the bare titanium panels around the twin exhausts have darkened with heat.',
    reference: [
      'F-4C at the National Museum of the U.S. Air Force',
      'https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/2929390/mcdonnell-douglas-f-4c-phantom-ii/',
    ],
    morePhotos: [
      'USAF three-view drawing',
      'https://commons.wikimedia.org/wiki/File:McDonnell_F-4C_Phantom_II_3-view_line_drawing.png',
    ],
    span: 11.71,
    length: 17.73,
    engine: '2 × General Electric J79-GE-15',
    configuration: 'Two seats, swept wings',
    build: buildPhantom,
    file: 'F-4C-Phantom-II',
    occlusion: 'f4.bin',
    terrain: 'jungle',
    defaults: factory.f4,
    adjustableDive: true,
    target: [0.12, -0.34, 0],
    cockpit: [-4.33, 0.79, 0.03],
    probe: [-4.29, 1.24, 0],
    wingSurface: -0.32,
    views: {
      formation: [-0.73, 0.235, 16.25, 9.4, 51],
      cockpit: [-0.298, 0.19, 5.57, 2.98, 79],
      instruments: [Math.PI / 2, 0.305, 0.67, 0.401, 28],
      rearInstruments: [Math.PI / 2, 0.305, 0.705, 0.408, 28],
      pilot: [-0.372, 0.09, 1.03, 0.61, 93],
      profile: [0.043, 0.135, 19.65, 9.52, 62],
      nose: [-1.46, -0.107, 13.5, 8.31, 57],
      chase: [2.26, 0.786, 16.6, 9.91, 56],
      underside: [-0.615, -0.612, 17.3, 10.02, 49],
    },
  },
  {
    id: 'mig21',
    collection: 'vietnam',
    name: 'MiG-21PF Fishbed-D',
    maker: 'Mikoyan-Gurevich',
    service: 'Vietnam People’s Air Force',
    setting: 'North Vietnam',
    era: '1966–67',
    badge: 'vpaf',
    article:
      'A MiG-21PF of the 921st Fighter Regiment turns in towards an American strike formation over the Red River delta. Ground controllers brought the unpainted fighters in fast from behind for a single pass with two R-3S heat-seeking missiles. Each bare alloy panel has its own tone, and heat has darkened the tail around the afterburner.',
    reference: [
      'MiG-21PF at the National Museum of the U.S. Air Force',
      'https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195970/mikoyan-gurevich-mig-21pf-fishbed-d/',
    ],
    morePhotos: [
      'MiG-21PF three-view drawing',
      'https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg',
    ],
    span: 7.18,
    length: 14.93,
    engine: 'Tumansky R-11F2-300',
    configuration: 'Single seat, delta wing',
    build: buildMig21,
    file: 'MiG-21PF-Fishbed-D',
    occlusion: 'mig21.bin',
    terrain: 'delta',
    defaults: factory.mig21,
    adjustableDive: true,
    target: [0.1, 0.05, 0],
    cockpit: [-2.9, 0.86, 0.02],
    probe: [-2.85, 1.2, 0],
    wingSurface: 0,
    views: {
      formation: [-0.73, 0.235, 13.8, 8, 51],
      cockpit: [-0.298, 0.19, 4.8, 2.6, 79],
      instruments: [Math.PI / 2, 0.305, 0.62, 0.38, 28],
      pilot: [-0.372, 0.09, 0.95, 0.56, 93],
      profile: [0.043, 0.135, 16.6, 8.1, 62],
      nose: [-1.46, -0.107, 11.5, 7, 57],
      chase: [2.26, 0.786, 14.1, 8.4, 56],
      underside: [-0.615, -0.612, 14.7, 8.5, 49],
    },
  },
  {
    id: 'f5a',
    collection: 'vietnam',
    name: 'F-5A Freedom Fighter',
    maker: 'Northrop',
    service: 'Republic of Vietnam Air Force',
    setting: 'Biên Hòa',
    era: '1968',
    badge: 'vnaf',
    article:
      'An F-5A of the 522nd Fighter Squadron banks over the rice fields near Biên Hòa. The black and yellow checks wrap around the rear fuselage. Painted fuel tanks cap the wings. A 1968 photograph shows a silver napalm canister and an olive-drab bomb below one wing.',
    note: 'The markings follow a profile of 66-9131. The stores are based on a 1968 loading photograph at Biên Hòa. The flight and the pairing of the load with this serial are illustrative.',
    reference: [
      'F-5A at Pearl Harbor Aviation Museum',
      'https://www.pearlharboraviationmuseum.org/visit/experiences/our-collection/northrop-f-5a/',
    ],
    morePhotos: [
      'F-5A 69131 in 522nd Squadron colours',
      'https://www.wings-aviation.ch/72-Vietnam/2-Aircraft/Northrop-FreedomFighter/VIE-522-1968-01.png',
    ],
    span: 7.87,
    length: 14.308,
    engine: '2 × General Electric J85-GE-13',
    configuration: 'Single seat, wingtip tanks',
    build: buildFreedomFighter,
    file: 'F-5A-Freedom-Fighter',
    occlusion: 'f5a.bin',
    terrain: 'dongnai',
    defaults: factory.f5a,
    adjustableDive: true,
    target: [0, 0.17, 0],
    cockpit: [-1.654, 0.725, 0.02],
    probe: [-1.474, 1.055, 0],
    wingSurface: -0.1,
    views: {
      formation: [-0.88, 0.139, 12.45, 7.13, 56],
      cockpit: [-0.33, 0.16, 3.1, 1.63, 81],
      pilot: [-0.45, 0.055, 1.04, 0.59, 90],
      instruments: [Math.PI / 2, 0.335, 0.777, 0.444, 28],
      profile: [0.02, 0.054, 15.86, 8.5, 65],
      nose: [-1.553, -0.09, 9.32, 5.51, 65],
      chase: [2.196, 0.491, 12.62, 7.28, 62],
      underside: [-0.674, -0.8, 14.68, 8.6, 55],
    },
  },
  {
    id: 'f8e',
    collection: 'vietnam',
    name: 'F-8E Crusader',
    maker: 'Vought',
    service: 'U.S. Navy',
    setting: 'Yankee Station',
    era: '1967',
    badge: 'usaf',
    article:
      'Checkmate 110 banks over the Gulf of Tonkin on combat air patrol from USS Bon Homme Richard. The variable-incidence wing is down for cruise. Y-shaped launchers on the fuselage leave the swept wings clear.',
    note: 'Bureau number 150923 wears VF-211’s chequered rudder, NP tail code and period U.S. national markings. The patrol, pilot and coastline are illustrative.',
    reference: [
      'Crusader at the National Naval Aviation Museum',
      'https://www.history.navy.mil/content/history/museums/nnam/explore/collections/aircraft/f/f-8-crusader.html',
    ],
    morePhotos: [
      'Checkmate 110 on the flight deck',
      'https://commons.wikimedia.org/wiki/File:F-8E_of_VF-211_on_USS_Bon_Homme_Richard_(CVA-31)_in_1967.jpg',
    ],
    span: 10.8712,
    length: 16.606,
    engine: 'Pratt & Whitney J57-P-20A',
    configuration: 'Single seat, variable-incidence wing',
    build: buildCrusader,
    file: 'F-8E-Crusader',
    occlusion: 'f8e.bin',
    terrain: 'yankee',
    defaults: factory.f8e,
    adjustableDive: true,
    target: [0, 0.53, 0],
    cockpit: [-5.753, 0.62, 0.01],
    probe: [-5.713, 0.934, 0],
    wingSurface: 0.81,
    views: {
      formation: [-0.921, 0.153, 14.05, 7.99, 63],
      cockpit: [-0.36, 0.147, 3.37, 1.88, 83],
      pilot: [-0.38, 0.074, 1.055, 0.595, 92],
      instruments: [Math.PI / 2 + 0.03, 0.52, 0.957, 0.533, 24],
      profile: [0.02, 0.015, 18.55, 9.5, 72],
      nose: [-1.534, -0.063, 12.85, 7.23, 63],
      chase: [2.381, 0.518, 15.46, 8.41, 62],
      underside: [-0.74, -0.874, 17.35, 9.7, 57],
    },
  },
  {
    id: 'f105d',
    collection: 'vietnam',
    name: 'F-105D Thunderchief',
    maker: 'Republic',
    service: 'U.S. Air Force',
    setting: 'Annamite Range',
    era: 'Mid-1960s',
    badge: 'usaf',
    article:
      'A silver Thunderchief banks over the forested ridges of Laos. In the full-load photograph, six M117s hang beneath the fuselage, four under each inner wing and one on each outboard pylon. The forward-swept intakes feed a single J75 turbojet.',
    note: 'The markings and full load follow a USAF photograph of 62-4234. The flight is imagined. Over Vietnam, the inner stations usually carried fuel tanks.',
    reference: [
      'Thunderchief at the Smithsonian',
      'https://www.si.edu/object/republic-f-105d-thunderchief%3Anasm_A19820064000',
    ],
    morePhotos: [
      '62-4234 with a full load',
      'https://commons.wikimedia.org/wiki/File:Republic_F-105D-30-RE_(SN_62-4234)_in_flight_with_full_bomb_load_060901-F-1234S-013.jpg',
    ],
    span: 10.642,
    length: 19.634,
    engine: 'Pratt & Whitney J75-P-19W',
    configuration: 'Single seat, five external stations',
    build: buildThunderchief,
    file: 'F-105D-Thunderchief',
    occlusion: 'f105d.bin',
    terrain: 'karst',
    defaults: factory.f105d,
    adjustableDive: true,
    target: [-0.61, 0.4, 0],
    cockpit: [-3.592, 0.944, 0],
    probe: [-3.252, 1.237, 0],
    wingSurface: 0.29,
    views: {
      formation: [-0.851, 0.137, 14.66, 8.19, 68],
      cockpit: [-0.355, 0.12, 3.35, 1.87, 82],
      pilot: [-0.38, 0.046, 1.04, 0.594, 90],
      instruments: [Math.PI / 2 - 0.1, 0.548, 1.04, 0.585, 24],
      profile: [3.017, 0.033, 21.29, 10.22, 74],
      nose: [-1.518, -0.035, 13.72, 7.72, 71],
      chase: [2.41, 0.325, 17.68, 9.94, 64],
      underside: [-0.461, -1.019, 20.48, 11.46, 65],
    },
  },
  {
    id: 'a1h',
    collection: 'vietnam',
    name: 'A-1H Skyraider',
    maker: 'Douglas',
    service: 'U.S. Navy',
    setting: 'Gulf of Tonkin',
    era: 'October 1966',
    badge: 'usaf',
    article:
      'Skyraider 409 of VA-176, the Thunderbolts, flies over the Gulf of Tonkin from USS Intrepid. A red lightning bolt sweeps up the fin from the squadron’s yellow bee. The broad wings fold just beyond the inner pylons. The eighteen-cylinder radial leaves dark exhaust trails along the fuselage.',
    note: 'The markings depict BuNo 137543 before the squadron’s air combat of 9 October. The load, distant carrier and flight are illustrative.',
    reference: [
      'Skyraider at the National Naval Aviation Museum',
      'https://www.history.navy.mil/content/history/museums/nnam/explore/collections/aircraft/a/a-1h-skyraider0.html',
    ],
    span: 15.24,
    length: 11.938,
    engine: 'Wright R-3350-26WD',
    configuration: 'Single seat, four-bladed propeller',
    build: buildSkyraider,
    file: 'A-1H-Skyraider',
    occlusion: 'a1h.bin',
    terrain: 'tonkin',
    defaults: factory.a1h,
    adjustableDive: true,
    target: [-0.05, 0.02, 0],
    cockpit: [-2.7, 1.015, 0.07],
    probe: [-2.7, 1.35, 0],
    wingSurface: -0.32,
    prop: { x: 0.16, radius: 2.057, blades: 4, yellowTips: false, navyBands: true },
    views: {
      formation: [-0.745, 0.12, 14.4, 8.48, 58],
      cockpit: [-0.49, 0.208, 3.98, 2.24, 79],
      pilot: [-0.22, 0.052, 1.08, 0.62, 88],
      instruments: [Math.PI / 2, 0.325, 0.782, 0.449, 29],
      profile: [0.073, 0.17, 14.3, 8.13, 71],
      nose: [-1.511, -0.058, 17.92, 10.48, 62],
      chase: [2.514, 0.231, 15.9, 9.1, 57],
      underside: [-0.89, -0.854, 17.3, 9.92, 55],
    },
  },
  {
    id: 'uh1h',
    collection: 'vietnam',
    name: 'UH-1H Iroquois “Huey”',
    maker: 'Bell',
    service: 'U.S. Army',
    setting: 'Tây Ninh',
    era: '1969–70',
    badge: 'usaf',
    article:
      'With its cabin doors slid aft, 68-16237 flies over the rice fields near Núi Bà Đen. D Troop, 3rd Squadron, 4th Cavalry called these troop carriers “slicks”. Two crewmen face outboard beside the transmission, behind the pilot and copilot.',
    note: 'Photographs show 237 as a slick. Its nose insignia and blade tips draw on 224 and 217. Both gunship studies add two M134 miniguns and 14 rockets in two M158 pods. Bushranger also pairs two M60s at each door, as flown by No. 9 Squadron RAAF. Both fits are hypothetical for 237. Crew, terrain and flight are illustrative.',
    reference: [
      'D Troop photographs of 68-16237',
      'https://www.centaursinvietnam.org/WarStories/WarDiscussions/D_CentaurAircraftPhotos.html#uh1h6816237nemeyer',
    ],
    morePhotos: ['Bell UH-1 Iroquois', 'https://en.wikipedia.org/wiki/Bell_UH-1_Iroquois'],
    span: 7.36435,
    length: 16.176,
    rotors: { diameter: 14.71, exposure: rotorExposure },
    engine: 'Lycoming T53-L-13 turboshaft',
    configuration: 'Four crew, two door stations',
    build: buildHuey,
    file: 'Bell-UH-1H-Iroquois',
    occlusion: 'uh1h.bin',
    terrain: 'tayninh',
    defaults: factory.uh1h,
    adjustableDive: true,
    target: [-1.55, 0.12, 0],
    cockpit: [-4.825, -0.35, 0],
    probe: [-4.632, 0.293, 0],
    wingSurface: -1.08,
    views: {
      formation: [-0.755, 0.136, 11.94, 6.61, 63],
      cockpit: [-0.862, 0.047, 4.23, 2.38, 73],
      pilot: [-2.14, 0.086, 1.13, 0.77, 78],
      instruments: [1.226, 0.49, 0.96, 0.61, 24],
      profile: [3.07, 0.041, 14.61, 7.95, 85],
      nose: [-1.52, -0.003, 8.1, 4.59, 77],
      chase: [2.306, 0.252, 12.58, 7.12, 66],
      underside: [-0.384, -0.69, 14.3, 8.09, 67],
    },
  },
  {
    id: 'bf109',
    collection: 'ww2',
    name: 'Bf 109 F-2',
    maker: 'Messerschmitt',
    service: 'Luftwaffe',
    setting: 'Western Soviet Union',
    era: 'Summer 1941',
    badge: 'cross',
    article:
      'A Bf 109 F-2 of the 7th Staffel of Jagdgeschwader 54 crosses the forests and river meadows of the western Soviet Union in the first summer of Operation Barbarossa. White 10 carries the Staffel’s winged clog, the shield of III. Gruppe and four bars on the rudder.',
    note: 'The pilot and Werknummer are unknown. The grey camouflage, pale lower cowling, yellow band and yellow undersides of the wingtips follow a colour reconstruction of White 10. National markings, including the fin swastika, are shown as they were applied at the time.',
    reference: [
      'White 10 of 7./JG 54 in Russia, 1941, first photograph',
      'https://www.warbirdphotographs.com/luftwaffephotos/lme10985.htm',
    ],
    morePhotos: [
      'Bf 109 F-2 three-view drawing',
      'https://commons.wikimedia.org/wiki/File:Messerschmitt_Bf_109_F-2_3-seiten.jpg',
    ],
    span: 9.92,
    length: 8.9,
    engine: 'Daimler-Benz DB 601N',
    configuration: 'Single seat, unbraced tailplane',
    build: buildBf109,
    file: 'Bf-109-F-2',
    occlusion: 'bf109.bin',
    terrain: 'barbarossa',
    defaults: factory.bf109,
    adjustableDive: true,
    target: [0.1, -0.3, 0],
    cockpit: [-0.93, 0.45, 0.085],
    probe: [-0.83, 0.68, 0],
    wingSurface: -0.2,
    prop: { x: 0.36, radius: 1.5, blades: 3, yellowTips: false },
    views: {
      formation: [-0.596, 0.115, 9.2, 6.3, 46],
      cockpit: [-0.278, 0.229, 2.3, 1.3, 92],
      instruments: [Math.PI / 2, 0.305, 0.6, 0.38, 28],
      pilot: [-0.125, 0.176, 0.9, 0.54, 88],
      profile: [-0.196, 0.045, 10.1, 5.6, 52],
      chase: [1.98, 0.193, 11, 6.8, 62],
      underside: [-1.024, -0.658, 11, 7.4, 57],
      nose: [-1.518, 0.045, 12.2, 6.9, 52],
    },
  },
  {
    id: 'fw190',
    collection: 'ww2',
    name: 'Fw 190 A-1',
    maker: 'Focke-Wulf',
    service: 'Luftwaffe',
    setting: 'Western Front / Channel',
    era: 'August 1941',
    badge: 'cross',
    article:
      'Hauptmann Walter Adolph, commander of II. Gruppe of Jagdgeschwader 26, leads one of the first Fw 190 A-1s along the Channel coast in August 1941. The radial-engined fighter had only just reached the Gruppe at Moorsele in Belgium. It wears the new greys of the Western Front, his double chevron and the Gruppe bar either side of the cross.',
    note: 'Adolph flew Fw 190 A-1 W.Nr. 0110 028 when he was lost over the Channel on 18 September 1941. Its individual details in August are not recorded, and the greys 74, 75 and 76 and the fuel triangle position follow other early A-1s. The two wing-root MG 17s are shown without the optional outer MG FF cannon. National markings, including the fin swastika, are shown as they were applied at the time.',
    reference: [
      'Imperial War Museums photograph CH 6411 of a captured Fw 190 A-3',
      'https://commons.wikimedia.org/wiki/File:A_captured_Focke_Wulf_Fw_190A-3_at_the_Royal_Aircraft_Establishment,_Farnborough,_with_the_RAE%27s_chief_test_pilot,_Wing_Commander_H_J_%22Willie%22_Wilson_at_the_controls,_August_1942._CH6411.jpg',
    ],
    morePhotos: [
      'Fw 190 A three-view drawing',
      'https://commons.wikimedia.org/wiki/File:FW190_A3_3Seiten.jpg',
    ],
    span: 10.51,
    length: 8.8,
    engine: 'BMW 801 C-1',
    configuration: 'Single seat, air-cooled radial',
    build: buildFw190,
    file: 'Fw-190-A-1',
    occlusion: 'fw190.bin',
    terrain: 'kanal',
    defaults: factory.fw190,
    adjustableDive: true,
    target: [0.1, -0.25, 0],
    cockpit: [-0.75, 0.75, 0.085],
    probe: [-0.7, 0.95, 0],
    wingSurface: -0.07,
    prop: { x: 0.43, radius: 1.65, blades: 3, yellowTips: false },
    views: {
      formation: [-0.596, 0.115, 9.6, 6.4, 46],
      cockpit: [-0.278, 0.229, 2.4, 1.35, 92],
      instruments: [Math.PI / 2, 0.305, 0.6, 0.38, 28],
      pilot: [-0.125, 0.176, 0.9, 0.54, 88],
      profile: [-0.196, 0.045, 10.6, 5.8, 52],
      chase: [1.98, 0.193, 11.4, 7, 62],
      underside: [-1.024, -0.658, 11.4, 7.6, 57],
      nose: [-1.518, 0.045, 12.6, 7.1, 52],
    },
  },
  {
    id: 'p51',
    collection: 'ww2',
    name: 'P-51D Mustang',
    maker: 'North American',
    service: 'USAAF',
    setting: 'North German plain',
    era: 'October 1944',
    badge: 'usaaf',
    article:
      'Maj. Richard A. "Pete" Peterson of the 357th Fighter Group shepherds a crippled B-17 home from Hamburg on 25 October 1944. Hurry Home Honey, P-51D-15-NA 44-14868 of the 364th Fighter Squadron, crosses the plain of the Weser in bare metal with the group\'s red and yellow nose, an olive drab anti-glare panel, the codes C5-T and the invasion stripes still under the fuselage.',
    note: 'William Poveroff photographed the aircraft from the waist window of the B-17 Sugah on that mission. The nose colours are washed out in his photograph and follow other 357th aircraft. The starboard codes, red name and wing insignia placement are reconstructed. The photograph shows empty racks under the wings. The outbound tank option is illustrative. Behind the pilot are the SCR-522 radio and battery.',
    reference: [
      "William Poveroff's photograph of Hurry Home Honey, 25 October 1944",
      'https://commons.wikimedia.org/wiki/File:Hurry_Home_Honey_P-51_inflight.jpg',
    ],
    morePhotos: [
      'P-51D three-view drawing',
      'https://commons.wikimedia.org/wiki/File:North_American_P-51D_Mustang_3-view_line_drawing_(no_specs).png',
    ],
    span: 11.28,
    length: 9.83,
    engine: 'Packard V-1650-7 Merlin',
    configuration: 'Single seat, ventral radiator',
    build: buildP51,
    file: 'P-51D-15-NA',
    occlusion: 'p51.bin',
    terrain: 'weser',
    defaults: factory.p51,
    adjustableDive: true,
    target: [0.1, -0.2, 0],
    cockpit: [-0.72, 0.63, 0.085],
    probe: [-0.67, 0.84, 0],
    wingSurface: -0.3,
    prop: { x: 0.5, radius: 1.7, blades: 4, yellowTips: true },
    views: {
      formation: [-0.596, 0.115, 10.4, 6.9, 46],
      cockpit: [-0.278, 0.229, 2.5, 1.4, 92],
      instruments: [Math.PI / 2, 0.305, 0.62, 0.38, 28],
      pilot: [-0.125, 0.176, 0.9, 0.54, 88],
      profile: [-0.196, 0.045, 11.4, 6.2, 52],
      chase: [1.98, 0.193, 12.3, 7.6, 62],
      underside: [-1.024, -0.658, 12.3, 8.2, 57],
      nose: [-1.518, 0.045, 13.6, 7.7, 52],
    },
  },
  {
    id: 'p38',
    collection: 'ww2',
    name: 'P-38J Lightning',
    maker: 'Lockheed',
    service: 'USAAF',
    setting: 'Lower Rhine',
    era: 'Early 1944',
    badge: 'usaaf',
    article:
      'Jeanne crosses the Lower Rhine on bomber escort. The shark mouths on the chin intakes and white triangles on the fins belong to Roy Scrutchfield’s KI-R, a P-38J-10-LO of the 55th Fighter Squadron, 20th Fighter Group, based at King’s Cliffe. Each top hat beside the cockpit records an escort mission.',
    note: 'The markings of 42-67505 follow period photographs of the unit and published profiles. The script colour, cockpit fittings and tank finish are estimates. This is a representative flight. National markings follow wartime practice.',
    reference: [
      'P-38Js over Europe, scheme D on page 10',
      'https://www.eduard.com/out/media/1170.pdf#page=10',
    ],
    morePhotos: [
      'Lockheed dimensional drawing',
      'https://commons.wikimedia.org/wiki/File:Lockheed_P-38L_Lightning_3-view_line_drawing.png',
    ],
    span: 15.85,
    length: 11.53,
    engine: 'Two Allison V-1710s, -89 and -91',
    configuration: 'Twin booms, centre-section tank racks',
    build: buildP38,
    file: 'P-38J-10-LO',
    occlusion: 'p38.bin',
    terrain: 'rhine',
    defaults: factory.p38,
    adjustableDive: true,
    target: [-0.36, 0.09, 0],
    cockpit: [-2.155, 0.585, 0.04],
    probe: [-2.28, 0.97, 0],
    wingSurface: 0.34,
    prop: lightningProp,
    views: {
      formation: [-0.769, 0.212, 12.85, 7.34, 56],
      cockpit: [-0.32, 0.38, 3.04, 1.85, 85],
      instruments: [Math.PI / 2, 0.262, 0.735, 0.42, 29],
      pilot: [-1.583, 0.236, 0.84, 0.475, 84],
      profile: [-0.193, 0.09, 13.35, 7.7, 59],
      chase: [2.348, 0.63, 13.55, 7.88, 61],
      underside: [-1.11, -0.633, 16.3, 9.3, 55],
      nose: [-1.527, 0.012, 16.3, 9.3, 64],
    },
  },
  {
    id: 'bf110',
    collection: 'ww2',
    name: 'Bf 110 C',
    maker: 'Messerschmitt',
    service: 'Luftwaffe',
    setting: 'Oslofjord, Norway',
    era: 'April 1940',
    badge: 'cross',
    article:
      'On 9 April 1940, as German forces invaded Denmark and Norway, Bf 110s of I./ZG 76 escorted transports and attacked Fornebu airfield. M8+DH carried Helmut Lent and his radio operator Walter Kubisch. The locomotive and fox identify the Staffel and Gruppe, and the unusually large wing crosses may have helped recognition from above.',
    note: 'The fighter-bomber option illustrates a later twin SC 250 fit on the April airframe. Choose Fornebu in Aircraft → Loadout for the invasion configuration without bomb racks. The route and badge colours are interpretations. The fin swastikas reproduce period markings.',
    reference: ['Bf 110s in Norway, pp. 2–4 and 23', 'https://www.luftwaffe.no/110iNorge.pdf#page=4'],
    morePhotos: [
      'The Scandinavian campaign',
      'https://en.wikipedia.org/wiki/Messerschmitt_Bf_110_operational_history#Invasions_of_Denmark_and_Norway',
    ],
    span: 16.25,
    length: 12.07,
    engine: 'Two Daimler-Benz DB 601 A engines',
    configuration: 'Two crew, four MG 17s, two MG FF cannon and a rear MG 15',
    build: buildBf110,
    file: 'Bf-110-C',
    occlusion: 'bf110.bin',
    terrain: 'oslofjord',
    defaults: factory.bf110,
    adjustableDive: true,
    target: [-0.44, 0.21, 0],
    cockpit: [-2.526, 0.816, 0.03],
    probe: [-2.84, 1.235, 0],
    wingSurface: 0.176,
    prop: bf110Prop,
    views: {
      formation: [-0.742, 0.145, 13.49, 7.92, 56],
      cockpit: [-0.22, 0.321, 4.7, 2.67, 87],
      instruments: [Math.PI / 2, 0.504, 0.867, 0.486, 27],
      pilot: [-1.583, 0.225, 0.891, 0.52, 87],
      profile: [-0.112, 0.044, 13.91, 7.88, 65],
      chase: [2.431, 0.516, 14.13, 8.15, 65],
      underside: [-0.96, -0.622, 15.26, 8.72, 59],
      nose: [-1.339, -0.156, 17.36, 9.94, 65],
    },
  },
]
