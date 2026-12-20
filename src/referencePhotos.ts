import type { AircraftId } from './settings'
import kursk from '../assets/references/il2-kursk.jpg'
import flight from '../assets/references/il2-flight.jpg'
import winter from '../assets/references/ju87-winter.jpg'
import skis from '../assets/references/ju87-skis.jpg'
import mh434 from '../assets/references/spitfire-mh434.jpg'
import cockpit from '../assets/references/spitfire-cockpit.jpg'
import release from '../assets/references/f4-release.jpg'
import formation from '../assets/references/f4-formation.jpg'

export const licenses = {
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 3.0 DE': 'https://creativecommons.org/licenses/by-sa/3.0/de/deed.en',
  'Public domain': '#Licensing',
}

type ReferencePhoto = {
  src: string
  alt: string
  title: string
  caption: string
  credit: string
  license: keyof typeof licenses
  source: string
}

export const referencePhotos: Record<AircraftId, [ReferencePhoto, ...ReferencePhoto[]]> = {
  f4: [
    {
      src: release,
      alt: 'Four Phantoms dropping bombs behind a twin-engine Destroyer.',
      title: 'Bomb release · August 1966',
      caption:
        'A U.S. Air Force photograph captures the spacing of the bombs below four F-4Cs over North Vietnam.',
      credit: 'U.S. Air Force, 020903-O-9999R-007',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:F-4Cs_RB-66C_bombing_Vietnam_1966.jpeg',
    },
    {
      src: formation,
      alt: 'A dark camouflaged Phantom flies alongside three light-coloured F-4Cs.',
      title: 'Southeast Asia · 1966',
      caption:
        'The nearest jet wears the new camouflage scheme. The other three retain their earlier grey and white paint.',
      credit: 'U.S. Air Force, 110330-F-DW547-004',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:F-4Cs_over_Southeast_Asia_1966.jpg',
    },
  ],
  il2: [
    {
      src: kursk,
      alt: 'Two Il-2s silhouetted against bright clouds, seen from below.',
      title: 'Kursk salient · July 1943',
      caption: 'A flash beneath the wing catches the leading Il-2 mid-attack.',
      credit: 'RIA Novosti archive, image #225 / Fyodor Levshin',
      license: 'CC BY-SA 3.0',
      source: 'https://commons.wikimedia.org/wiki/File:RIAN_archive_225_IL-2_attacking.jpg',
    },
    {
      src: flight,
      alt: 'An Il-2 flying left with the rear gun projecting behind the canopy.',
      title: 'Two-seat Il-2 in flight',
      caption: 'Just behind the pilot, the rear gun projects through a gap in the canopy.',
      credit: 'Photographer unknown / Wikimedia Commons',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Il2_sturmovik.jpg',
    },
  ],
  stuka: [
    {
      src: winter,
      alt: 'A snow-covered airfield and a Ju 87 with patchy white paint and a dark streak along the wing root.',
      title: 'Winter camouflage · January 1942',
      caption: 'The worn whitewash and exhaust stains along the wing root guided the finish on the model.',
      credit: 'Bundesarchiv, Bild 101I-393-1402-06A / Schalber',
      license: 'CC BY-SA 3.0 DE',
      source:
        'https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-393-1402-06A,_Russland,_Junkers_Ju_87.jpg',
    },
    {
      src: skis,
      alt: 'Ground crew working on a Ju 87 with its engine exposed and skis fitted to the landing gear.',
      title: 'Field maintenance · December 1941',
      caption: 'This Stuka has skis fitted below the landing gear fairings. The model keeps its wheels.',
      credit: 'Bundesarchiv, Bild 101I-392-1334-04 / Wanderer, W.',
      license: 'CC BY-SA 3.0 DE',
      source:
        'https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-392-1334-04,_Russland,_Junkers_Ju_87,_Wartung.jpg',
    },
  ],
  spitfire: [
    {
      src: mh434,
      alt: 'Restored Spitfire MH434 taxiing at Duxford with the ZD-B codes on either side of the RAF roundel.',
      title: 'MH434 at Duxford · July 2016',
      caption: 'The ZD-B lettering, roundel and pale band around the tail guided the markings on the model.',
      credit: 'Alan Wilson',
      license: 'CC BY-SA 2.0',
      source:
        'https://commons.wikimedia.org/wiki/File:Supermarine_Spitfire_IXc_%E2%80%98MH434_-_ZD-B%E2%80%99_(G-ASJV)_(36224463622).jpg',
    },
    {
      src: cockpit,
      alt: 'A Spitfire’s circular control grip in front of the instrument panel, with the throttle on the left.',
      title: 'Prague–Kbely Aviation Museum · April 2006',
      caption:
        'This Mk IX in No. 310 Squadron markings guided the layout of the instruments and control grip.',
      credit: 'Rottweiler / Wikimedia Commons',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Spitifire_controls.jpg',
    },
  ],
}
