import { buildIl2 } from './ilyushin'
import { buildStuka } from './stuka'
import { buildSpitfire } from './spitfire'
import { buildPhantom } from './phantom'
import type { Group } from 'three'
import type { P } from './geometry'

import { factory, type Settings, type AircraftId } from './settings'
export type { Settings } from './settings'
export const collections = {
  ww2: 'WW2',
  vietnam: 'Vietnam War',
}
export type Propeller = { x: number; radius: number; blades: number; yellowTips: boolean }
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
  terrain: 'river' | 'channel' | 'steppe' | 'jungle'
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
]
