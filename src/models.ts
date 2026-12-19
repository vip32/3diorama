import { buildIl2 } from './ilyushin'
import { buildStuka } from './stuka'
import { buildSpitfire } from './spitfire'
import type { Group } from 'three'
import type { P } from './geometry'

const channel = {
  weather: 1,
  time: 18.25,
  azimuth: 134,
  shutter: 320,
  cloud: 70,
  visibility: 46,
  exposure: 0,
  lens: 46,
  bank: 23,
  dive: (-0.015 * 180) / Math.PI,
  blur: true,
  aperture: 5.6,
}
export type Settings = typeof channel
export type Propeller = { x: number; radius: number; blades: number; yellowTips: boolean }
type View = [bearing: number, elevation: number, span: number, extent: number, lens: number]
export interface Model {
  id: string
  name: string
  maker: string
  setting: string
  service: string
  era: string
  badge: string
  article: string
  note: string
  reference: [string, string]
  span: number
  length: number
  engine: string
  configuration: string
  build: () => Group
  file: string
  occlusion: string
  terrain: 'river' | 'channel' | 'steppe'
  defaults: Settings
  adjustableDive: boolean
  views: Record<string, View>
  target: P
  cockpit: P
  probe: P
  prop: Propeller
}

// One catalogue is used by the selector, photography controls and GLB builder.
// Each factory builds a fresh static model with a named hood, spinner and propeller.
export const models: Model[] = [
  {
    id: 'il2',
    name: 'Il-2 Sturmovik',
    maker: 'Ilyushin',
    service: 'Soviet Air Force',
    setting: 'Kursk',
    era: 'July 1943',
    badge: 'star',
    article:
      'A two-seat Sturmovik banks over a tank battle on the southern flank of the Kursk salient. The straight wings, shortened rear canopy and white lightning arrow follow a photographed aircraft from the summer of 1943.',
    note: 'The battlefield and the aircraft’s presence here are illustrative. The markings do not establish a specific unit or sortie.',
    reference: [
      'Il-2 photographs and colour profiles',
      'https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-early1943.htm',
    ],
    span: 14.6,
    length: 11.6,
    engine: 'Mikulin AM-38F',
    configuration: 'Straight wings, two seats',
    build: buildIl2,
    file: 'Il-2',
    occlusion: 'il2.bin',
    terrain: 'steppe',
    defaults: {
      ...channel,
      time: 17.25,
      azimuth: -104,
      cloud: 6,
      visibility: 42,
      bank: 17,
      dive: 7,
      lens: 52,
      exposure: -0.2,
      shutter: 800,
    },
    adjustableDive: true,
    target: [0.12, -0.392, 0],
    cockpit: [-0.083, 0.737, 0.09],
    probe: [-0.103, 0.897, 0],
    prop: { x: 0.463, radius: 1.8, blades: 3, yellowTips: false },
    views: {
      formation: [-0.7, 0.224, 12.6, 7.23, 52],
      cockpit: [-0.314, 0.216, 3.54, 2.1, 85],
      profile: [0.021, 0.128, 13.42, 7.1, 55],
      nose: [-1.534, 0.04, 16.221, 7.22, 57],
      chase: [2.452, 0.22, 14.4, 8.52, 58],
      underside: [-1.034, -0.755, 14.927, 8.75, 52],
    },
  },
  {
    id: 'stuka',
    name: 'Ju 87 D-3 Stuka',
    maker: 'Junkers',
    service: 'Luftwaffe',
    setting: 'Stalingrad',
    era: 'Winter 1942–43',
    badge: 'cross',
    article:
      'A dive bomber over the industrial bank of the Volga, moments after release. Worn winter whitewash reveals the darker camouflage beneath. The second crew member faces aft under the long glazed hood.',
    note: 'The markings, city and moment are illustrative. This scene does not reconstruct a particular sortie.',
    reference: [
      'Ju 87 at the Italian Air Force Museum',
      'https://www.aeronautica.difesa.it/en/2023/10/05/junkers_ju_87/',
    ],
    span: 13.8,
    length: 11,
    engine: 'Junkers Jumo 211 J',
    configuration: 'Short wings, fixed gear',
    build: buildStuka,
    file: 'Ju-87-D-3',
    occlusion: 'stuka.bin',
    terrain: 'river',
    defaults: {
      ...channel,
      time: 17.5,
      azimuth: -74,
      cloud: 10,
      visibility: 36,
      bank: 9,
      dive: 22,
      lens: 52,
      exposure: -0.2,
      shutter: 800,
    },
    adjustableDive: true,
    target: [0.12, -0.524, 0],
    cockpit: [0.071, 0.716, 0.036],
    probe: [0.083, 0.822, 0],
    prop: { x: 0.482, radius: 1.82, blades: 3, yellowTips: false },
    views: {
      formation: [-0.843, 0.186, 11.38, 7.44, 52],
      cockpit: [-0.31, 0.19, 3.664, 2.426, 85],
      profile: [-0.059, 0.175, 12.516, 7.31, 55],
      nose: [-1.511, -0.21, 15.336, 7.68, 57],
      chase: [2.09, 0.543, 13.58, 8.52, 58],
      underside: [-1.03, -0.74, 14.22, 8.85, 52],
    },
  },
  {
    id: 'spitfire',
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
    defaults: channel,
    adjustableDive: false,
    target: [0.06, -0.412, 0],
    cockpit: [-0.087, 0.342, 0.085],
    probe: [0, 0.565, 0],
    prop: { x: 0.477, radius: 1.644, blades: 4, yellowTips: true },
    views: {
      formation: [-0.596, 0.115, 10.36, 7.02, 46],
      cockpit: [-0.278, 0.229, 2.52, 1.42, 92],
      profile: [-0.196, 0.045, 11.39, 6.32, 52],
      chase: [1.98, 0.193, 12.41, 7.68, 62],
      underside: [-1.024, -0.658, 12.41, 8.35, 57],
      nose: [-1.518, 0.045, 13.71, 7.78, 52],
    },
  },
]
