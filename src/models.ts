import { buildIl2 } from './ilyushin'
import { buildStuka } from './stuka'
import { buildSpitfire } from './spitfire'
import { buildHurricane } from './hurricane'
import { buildPhantom } from './phantom'
import { buildFreedomFighter } from './f5a'
import { buildSkyraider } from './a1h'
import { buildMig21 } from './mig21'
import { buildBf109 } from './bf109'
import { buildFw190 } from './fw190'
import { buildP51 } from './p51'
import type { Group } from 'three'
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
    | 'weser'
    | 'dunkirk'
    | 'dongnai'
    | 'tonkin'
  defaults: Settings
  adjustableDive: boolean
  views: Record<string, View>
  target: P
  cockpit: P
  probe: P
  wingSurface: number // representative upper wing height in metres for canopy reflections
  prop?: Propeller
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
      'A dive bomber over the industrial bank of the Volga, moments after release. Worn winter whitewash reveals the darker camouflage beneath. The second crew member faces aft under the long glazed hood.',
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
    note: 'This interpretation of the restored aircraft uses a modelled pilot and generated skies. Dimensions are nominal for the variant.',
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
    note: 'Shown before the damage. The pilot and beach scene are illustrative. National markings follow period practice. Code placement and the split Night and white undersides are reconstructed with reference to the restored P2902.',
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
      'Four bombs fall away as a Phantom banks over a river valley in central Vietnam. Tan and two shades of green break up the jet’s outline against the forest. Behind the wing, the bare titanium panels around the twin exhausts have darkened with heat.',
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
      'A MiG-21PF of the 921st Fighter Regiment turns in towards an American strike formation over the Red River delta, its centreline tank still in place. Ground controllers brought the unpainted fighters in fast from behind for a single pass with two R-3S heat-seeking missiles. Each bare alloy panel has its own tone, and heat has darkened the tail around the afterburner.',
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
      'An F-5A of the 522nd Fighter Squadron banks over the rice fields near Biên Hòa. The black and yellow checks wrap around the rear fuselage. Painted fuel tanks cap the wings, with a silver napalm canister and an olive-drab bomb under each wing.',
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
    id: 'a1h',
    collection: 'vietnam',
    name: 'A-1H Skyraider',
    maker: 'Douglas',
    service: 'U.S. Navy',
    setting: 'Gulf of Tonkin',
    era: 'October 1966',
    badge: 'usaf',
    article:
      'Skyraider 409 of VA-176, the Thunderbolts, flies over the Gulf of Tonkin from USS Intrepid. A red lightning bolt sweeps up the fin from the squadron’s yellow bee. The broad folding wings carry six bombs and a pair of fuel tanks, and the eighteen-cylinder radial leaves dark exhaust trails along the fuselage.',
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
    id: 'bf109',
    collection: 'ww2',
    name: 'Bf 109 F-2',
    maker: 'Messerschmitt',
    service: 'Luftwaffe',
    setting: 'Western Soviet Union',
    era: 'Summer 1941',
    badge: 'cross',
    article:
      'A Bf 109 F-2 of the 7th Staffel of Jagdgeschwader 54 crosses the forests and river meadows of the western Soviet Union in the first summer of Operation Barbarossa. White 10 still wears the 1940 pattern of two greens over pale blue, with a yellow band added behind the cross for the Eastern Front.',
    note: 'The pilot and Werknummer of White 10 are unknown. The yellow lower cowling and wingtips follow Eastern Front practice in 1941 and are assumed. National markings, including the fin swastika, are shown as they were applied at the time.',
    reference: [
      'Bundesarchiv photograph of JG 54 Bf 109s, August 1941',
      'https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-390-1220-19,_Russland,_Flugzeug_Me_109_des_JG_54,_Wartung.jpg',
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
    note: 'William Poveroff photographed the aircraft from the waist window of the B-17 Sugah on that mission. The nose colours are washed out in his photograph and follow other 357th aircraft. The codes on the starboard side, the colour of the name and the positions of the wing stripes and stars are assumed. The drop tanks have been released and the gunsight is not modelled.',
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
]
