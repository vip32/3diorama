import type { AircraftId } from './settings'
import kursk from '../assets/references/il2-kursk.jpg'
import flight from '../assets/references/il2-flight.jpg'
import winter from '../assets/references/ju87-winter.jpg'
import skis from '../assets/references/ju87-skis.jpg'
import stalingrad from '../assets/references/ju87-stalingrad.jpg'
import mh434 from '../assets/references/spitfire-mh434.jpg'
import cockpit from '../assets/references/spitfire-cockpit.jpg'
import p2902 from '../assets/references/hurricane-p2902.jpg'
import underside from '../assets/references/hurricane-underside.jpg'
import lille from '../assets/references/hurricane-lille.jpg'
import dunkirk from '../assets/references/hurricane-dunkirk.jpg'
import release from '../assets/references/f4-release.jpg'
import formation from '../assets/references/f4-formation.jpg'
import landing from '../assets/references/mig21-landing.jpg'
import museum4324 from '../assets/references/mig21-4324.jpg'
import bienHoa from '../assets/references/f5a-bienhoa.jpg'
import revetment from '../assets/references/f5a-revetment.jpg'
import freedomFighter from '../assets/references/f5a-flight.jpg'
import hueyRamp from '../assets/references/uh1h-ramp.jpg'
import cobraFlight from '../assets/references/ah1g-flight.jpg'
import cobraCavalry from '../assets/references/ah1g-cavalry.jpg'
import chinookSling from '../assets/references/ch47a-sling.jpg'
import chinookLanding from '../assets/references/ch47a-landing.jpg'
import chinookRecovery from '../assets/references/ch47a-recovery.jpg'
import hueyLanding from '../assets/references/uh1h-landing.jpg'
import hueySide from '../assets/references/uh1h-profile.jpg'
import fullLoad from '../assets/references/f105d-load.jpg'
import thudFlight from '../assets/references/f105d-flight.jpg'
import thudPanel from '../assets/references/f105d-cockpit.jpg'
import checkmate from '../assets/references/f8e-crusader.jpg'
import catapult from '../assets/references/f8e-catapult.jpg'
import launch from '../assets/references/f8e-launch.jpg'
import intrepid from '../assets/references/a1h-deck.jpg'
import recovery from '../assets/references/a1h-landing.jpg'
import ordnance from '../assets/references/a1h-ordnance.jpg'
import jg54 from '../assets/references/bf109-jg54.jpg'
import ottawa from '../assets/references/bf109-ottawa.jpg'
import farnborough from '../assets/references/fw190-farnborough.jpg'
import airfield from '../assets/references/fw190-airfield.jpg'
import fornebu from '../assets/references/bf110-fornebu.jpg'
import zerstorer from '../assets/references/bf110-flight.jpg'
import nuthampstead from '../assets/references/p38-nuthampstead.jpg'
import lightningFormation from '../assets/references/p38-formation.jpg'
import leiston from '../assets/references/p51-leiston.jpg'
import glen from '../assets/references/p51-glen.jpg'

export const licenses = {
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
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
  mig21: [
    {
      src: landing,
      alt: 'A MiG-21 numbered 4228 rolls along a runway with its braking parachute open behind it.',
      title: 'Landing · North Vietnam',
      caption:
        'Missile rails sit under the wing of this unpainted MiG-21PF of the Vietnam People’s Air Force. The red number 4228 is painted on the nose ahead of the canopy.',
      credit: 'U.S. Air Force, 110330-F-DW547-008',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:VPAF_MiG-21_landing_with_chute.jpg',
    },
    {
      src: museum4324,
      alt: 'A bare-metal MiG-21 hangs in a museum hall with a red number 4324 and red stars on the nose.',
      title: 'Hanoi · 2025',
      caption:
        'MiG-21 4324 hangs in the Vietnam Military History Museum. It carries R-3S missiles, a centreline tank, a red number on the nose and the national insignia on the rear fuselage.',
      credit: 'kitmasterbloke',
      license: 'CC BY 2.0',
      source: 'https://commons.wikimedia.org/wiki/File:4324_MiG21_with_15_kill_stars.jpg',
    },
  ],
  f5a: [
    {
      src: bienHoa,
      alt: 'Two airmen support a silver canister below the wing of a South Vietnamese F-5.',
      title: 'Biên Hòa · 1968',
      caption:
        'The silver napalm canister hangs outboard of an olive bomb. Farther along the wing, the black nose cap distinguishes the larger wingtip fuel tank.',
      credit: 'MSgt Manuel A. Collaso / U.S. Air Force, 342-C-KE-48560',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:South_Vietnamese_Northrop_F-5_is_armed_at_Bien_Hoa_Air_Base,_Vietnam,_in_1968_(176246940).jpg',
    },
    {
      src: revetment,
      alt: 'South Vietnamese F-5 10515 with its canopy open in a metal revetment at Biên Hòa.',
      title: 'Squadron markings · September 1971',
      caption:
        'The yellow and black checks of the 522nd Fighter Squadron wrap around the rear fuselage. The white serial 10515 sits just below the South Vietnamese flag on the fin.',
      credit: 'Sgt Jack E. Cavner Jr. / U.S. Air Force, 342-C-K-44799',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:RVNAF_F-5C_at_Bien_Hoa_Air_Base.jpg',
    },
    {
      src: freedomFighter,
      alt: 'A South Vietnamese F-5A banks overhead, exposing its underside, centreline tank and loaded wing pylons.',
      title: 'F-5A in flight · circa 1972',
      caption:
        'The view from below shows the short, tapered wings of South Vietnamese F-5A 64-13314. The tip tanks extend well past the leading and trailing edges.',
      credit: 'U.S. Air Force / Office of Air Force History',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:F-5A_VNAF_in_flight_over_Vietnam.jpg',
    },
  ],
  f8e: [
    {
      src: checkmate,
      alt: 'Crusader 110 taxis on the flight deck with a black radome and a pair of Sidewinders visible on the near side.',
      title: 'Checkmate 110 · 1967',
      caption:
        'BuNo 150923 heads for the catapult aboard USS Bon Homme Richard. Look below the star and bars for the two staggered cannon openings and above the nose for the infrared sensor.',
      credit: 'U.S. Navy / National Naval Aviation Museum, 1996.253.7354.016',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:F-8E_of_VF-211_on_USS_Bon_Homme_Richard_(CVA-31)_in_1967.jpg',
    },
    {
      src: catapult,
      alt: 'The raised wing of VF-211 Crusader 102 seen from aft in rain.',
      title: 'Ready to launch · March 1967',
      caption:
        'The pilot of VF-211’s 150351 has raised the wing for launch. The leading edge lifts away from the fuselage to increase the wing’s angle while preserving the view over the nose.',
      credit: 'U.S. Navy / Naval History and Heritage Command, USN 1142115',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:F-8E_Crusader_of_VF-211_on_catapult_of_USS_Bon_Homme_Richard_(CVA-31)_in_March_1967.jpg',
    },
    {
      src: launch,
      alt: 'Two pairs of Crusaders queue behind the bow catapults of USS Bon Homme Richard.',
      title: 'Two squadrons · 3 March 1967',
      caption:
        'VF-211’s F-8Es carry checks down the rudder. On the nearer VF-24 F-8C the checks run across the top of the fin instead. Both units carry the NP code of Carrier Air Wing 21.',
      credit: 'U.S. Navy / National Naval Aviation Museum, 1996.253.7337.003',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:F-8s_launching_from_USS_Bon_Homme_Richard_(CVA-31)_off_Vietnam_in_1967.jpg',
    },
  ],
  ah1g: [
    {
      src: cobraFlight,
      alt: 'An Army Cobra flying against a bank of cloud, its stub wings carrying pods.',
      title: '334th Helicopter Company · 1969',
      caption:
        'The curved canopy rises in a single sweep above the gunner and pilot. Follow the line of the exhaust into the narrow tail boom.',
      credit: 'U.S. Army Heritage and Education Center',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:AH-1G_Cobra_Vietnam.jpg',
    },
    {
      src: cobraCavalry,
      alt: 'An AH-1G seen through the door of a second helicopter above wooded fields.',
      title: 'Troop C, 7th Squadron, 1st Cavalry · 1968',
      caption:
        'A door gun frames the Cobra flying alongside. The skids and chin turret stand out against the pale fields.',
      credit: 'U.S. Army Heritage and Education Center',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:AH-1G_Cobra_Flight_Over_Vietnam.jpg',
    },
  ],
  ch47a: [
    {
      src: chinookSling,
      alt: 'A Chinook lowering a howitzer behind a second gun on the ground.',
      title: 'Artillery lift · Vietnam',
      caption:
        'A 105 mm howitzer rides below the centre hook. Its ammunition pallet hangs from a second line beneath the carriage.',
      credit: 'U.S. Army · Airmobility, 1961–1971, p. 97',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Chinook_Vietnam_105mm.jpg',
    },
    {
      src: chinookLanding,
      alt: 'A Chinook above soldiers on a bare hilltop with its upper ramp door open.',
      title: 'Landing Zone Quick · October 1967',
      caption:
        'The rear quarter view shows the open cargo compartment, engine nacelle and staggered heights of the two rotor heads.',
      credit: 'U.S. Army',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Ch47-chinook-vietnam.jpg',
    },
    {
      src: chinookRecovery,
      alt: 'A Chinook carrying a stripped Huey under its belly, nose up.',
      title: 'Aircraft recovery · Vietnam',
      caption:
        'The lifting line leads to the transmission of a disabled UH-1. The main blades and tail rotor have been removed.',
      credit: 'U.S. military',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:CH-47_recovers_UH-1_in_Vietnam.jpg',
    },
  ],
  uh1h: [
    {
      src: hueyLanding,
      alt: 'Soldiers running clear of two hovering US Army Hueys with their sliding doors open.',
      title: 'Khâm Đức · 12 July 1970',
      caption:
        'Two UH-1Hs deliver South Vietnamese troops. The open doors expose the full height of the cabin above the curved skid supports.',
      credit: 'U.S. Air Force / National Archives, 79431435',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:U.S._Army_UH-1H_Hueys_insert_ARVN_troops_at_Khâm_Đức,_Vietnam,_12_July_1970_(79431435).jpg',
    },
    {
      src: hueyRamp,
      alt: 'High view of a Huey parked in a sand-filled barrel revetment.',
      title: 'Nha Trang · November 1969',
      caption:
        'Looking down on the roof glazing, angled mast and two long rotor blades of a 21st Signal Group helicopter.',
      credit: 'SP5 Steven Ford, U.S. Army / NARA, 111-CCV-26-CC64991',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:UH-1H_at_Nha_Trang_Air_Base,_November_1969.jpg',
    },
    {
      src: hueySide,
      alt: 'A parked 21st Signal Group Huey in profile against the mountains at Nha Trang.',
      title: 'The long cabin · Nha Trang',
      caption:
        'The two windows of the sliding cabin door distinguish the stretched D and H airframes from the early short-bodied Hueys.',
      credit: 'SP5 Steven B. Ford, U.S. Army / NARA, CC64995',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:21st_Signal_Group_Aviation_Detachment_UH-1H_at_Nha_Trang.jpg',
    },
  ],
  f105d: [
    {
      src: fullLoad,
      alt: 'The starboard side of silver F-105D 62-4234 with bombs under both wings and the fuselage.',
      title: 'Sixteen bombs · mid-1960s',
      caption:
        'The TAC shield and lightning bolt sit above 24234 on the fin. The outer bombs sit farther aft than those on the multiple racks, following the sweep of the wings.',
      credit: 'U.S. Air Force / National Museum of the USAF, 060901-F-1234S-013',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:Republic_F-105D-30-RE_(SN_62-4234)_in_flight_with_full_bomb_load_060901-F-1234S-013.jpg',
    },
    {
      src: thudFlight,
      alt: 'A formation of Thunderchiefs banks towards a KC-135 tanker.',
      title: 'Meeting the tanker · December 1965',
      caption:
        'A KC-135 refuels Thunderchiefs en route to North Vietnam. Seen from above, the short wings sweep back sharply behind the long forward fuselage.',
      credit: 'U.S. Air Force / National Museum of the USAF, 110330-F-DW547-028',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:KC-135A_refuels_F-105Ds_over_Vietnam_1965.jpg',
    },
    {
      src: thudPanel,
      alt: 'Looking forward from the seat into the single-seat Thunderchief cockpit.',
      title: 'F-105D instrument panel',
      caption:
        'Vertical tape instruments flank the central flight displays. The round radar scope sits low on the panel, directly ahead of the stick.',
      credit: 'U.S. Air Force / National Museum of the USAF',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Republic_F-105D_cockpit_060901-F-1234S-009.jpg',
    },
  ],
  a1h: [
    {
      src: intrepid,
      alt: 'Skyraider 409 seen from above with a painted bee on the fuselage and large black AK letters on the wing.',
      title: 'USS Intrepid · October–November 1966',
      caption:
        'VA-176’s Skyraider 137543 carries the number 409 on its nose and wing. The small aircraft silhouette below the cockpit commemorates Lt (jg) William T. Patton’s victory over a MiG-17 in October.',
      credit: 'U.S. Navy / Dictionary of American Naval Aviation Squadrons, vol. 1, p. 256',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:Douglas_A-1H_Skyraider_of_VA-176_aboard_USS_Intrepid_(CVS-11),_circa_in_October_1966.jpg',
    },
    {
      src: recovery,
      alt: 'Two deck crew run towards a Skyraider landing on USS Intrepid with a tank beneath each wing.',
      title: 'Carrier landing · 1966',
      caption:
        'A-1H 137543 returns to Intrepid during the carrier’s 1966 Vietnam deployment. The tapered tanks sit close to the fuselage, leaving a row of smaller pylons visible under each outer wing.',
      credit: 'U.S. Navy / USS Intrepid 1966 cruise book',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:A-1H_of_VA-176_lands_on_USS_Intrepid_(CVS-11)_in_1966.jpg',
    },
    {
      src: ordnance,
      alt: 'A grey and white Skyraider taxis with bombs on its folded wings. Two F-4 Phantoms stand behind it.',
      title: 'Bomb load · USS Kitty Hawk, 1966',
      caption:
        'The folded wings of VA-115’s Skyraider 135263 give a close view of the outer pylons. This aircraft carried six 750-pound M117 bombs.',
      credit: 'U.S. Navy / USS Kitty Hawk',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:A-1H_VA-115_CVA-63_1966.jpg',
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
  bf109: [
    {
      src: jg54,
      alt: 'Mechanics stand on the wing of a mottled Bf 109 with its engine cowling removed on a grass airfield.',
      title: 'Field maintenance · August 1941',
      caption:
        'A Bf 109 F of Jagdgeschwader 54 is serviced in the open in northern Russia. The mottle on the fuselage side, the cross and the fin swastika show how the markings sat on the F series.',
      credit: 'Bundesarchiv, Bild 101I-390-1220-19 / Reiners',
      license: 'CC BY-SA 3.0 DE',
      source:
        'https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-390-1220-19,_Russland,_Flugzeug_Me_109_des_JG_54,_Wartung.jpg',
    },
    {
      src: ottawa,
      alt: 'A Bf 109 F in tan and green desert camouflage with a yellow nose and wingtips in a museum hall.',
      title: 'Ottawa · 2009',
      caption:
        'This Bf 109 F-4 at the Canada Aviation and Space Museum wears North African colours. It shows the F series canopy, chin oil cooler, rounded wingtips and unbraced tailplane.',
      credit: 'Ahunt',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Messerschmitt_Bf_109F-4_02.JPG',
    },
  ],
  fw190: [
    {
      src: airfield,
      alt: 'Fw 190s on an airfield in France, seen from behind with crosses on the upper wings and swastikas on the fins.',
      title: 'Airfield in France · 1942',
      caption:
        'Early Fw 190 As stand ready on a French airfield. The grey splinter on the upper wings, the crosses well outboard and the fin swastika match the scheme worn on the Channel coast from 1941.',
      credit: 'Bundesarchiv, Bild 101I-619-2664-07 / Kestner',
      license: 'CC BY-SA 3.0 DE',
      source:
        'https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-619-2664-07,_Focke-Wulf_Fw_190.jpg',
    },
    {
      src: farnborough,
      alt: 'A captured Fw 190 in RAF roundels taxis on a grass airfield with its canopy open.',
      title: 'Farnborough · August 1942',
      caption:
        'This Fw 190 A-3 landed in Wales by mistake and was tested by the Royal Aircraft Establishment. It kept its grey camouflage under the RAF markings and shows the slim hood, cowling and wide-track undercarriage of the early A series.',
      credit: 'Royal Air Force official photographer / Imperial War Museums, CH 6411',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:A_captured_Focke_Wulf_Fw_190A-3_at_the_Royal_Aircraft_Establishment,_Farnborough,_with_the_RAE%27s_chief_test_pilot,_Wing_Commander_H_J_%22Willie%22_Wilson_at_the_controls,_August_1942._CH6411.jpg',
    },
  ],
  bf110: [
    {
      src: fornebu,
      alt: 'The tail of M8+DH in a garden beyond the runway, a Junkers transport passing overhead.',
      title: 'Fornebu · 9 April 1940',
      caption:
        'Helmut Lent’s Bf 110 came to rest beyond Oslo’s Fornebu airfield. Look for the pale tail markings, the rear gun position and the Ju 52 flying over the trees.',
      credit: 'Bundesarchiv, Bild 101I-399-0006-19 / Pilz',
      license: 'CC BY-SA 3.0 DE',
      source:
        'https://commons.wikimedia.org/wiki/File%3ABundesarchiv_Bild_101I-399-0006-19%2C_Norwegen%2C_besch%C3%A4digte_Bf_110.jpg',
    },
    {
      src: zerstorer,
      alt: 'A starboard view of a Bf 110 in flight, with the fixed tailwheel and twin fins visible.',
      title: 'Bf 110 C of ZG 26 · circa 1940',
      caption:
        'A different unit’s C series aircraft shows the glazed crew compartment, the slim aerial behind it and the long fairings over the retracted main wheels. Its light nose paint differs from that on the Norwegian campaign aircraft.',
      credit: 'National Museum of the U.S. Navy, Lot 2787-14',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File%3AGerman_Messerschmitt_Bf_110C_of_ZG_26_in_flight%2C_circa_1940_%28Lot-2787-14%29.jpg',
    },
  ],
  p38: [
    {
      src: nuthampstead,
      alt: 'Three olive drab P-38Js above clouds, with CG-H nearest the camera.',
      title: 'A sister J-10 · 1944',
      caption:
        'The nearest Lightning, 42-67811 of the 38th Fighter Squadron, belongs to the same production block as Jeanne. Look along the port boom for the star and bars, the raised radiator fairing and the exhaust stain aft of the turbo-supercharger.',
      credit: 'USAAF, 342-FH-3A16251-50665AC',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:55fg-Nuthampstead.jpg',
    },
    {
      src: lightningFormation,
      alt: 'A formation of twin-boom P-38s seen from above against dark woodland.',
      title: '20th Fighter Group · 29 June 1944',
      caption:
        'The continuous tailplane between the two fins makes the Lightning easy to pick out against the trees below. These aircraft over France carry the invasion stripes introduced several months after the scene shown here.',
      credit: 'USAAF',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:20th_Fighter_Group_-_P-38_Formation.jpg',
    },
  ],
  p51: [
    {
      src: leiston,
      alt: 'Two natural-metal P-51D Mustangs on a grass airfield, the nearer one with red and yellow checks behind a red and yellow spinner.',
      title: 'Leiston · 1944',
      caption:
        "P-51Ds of the 362nd Fighter Squadron at Leiston show the 357th Fighter Group nose: checks and a banded spinner in red and yellow. The olive drab anti-glare panel, blue-bordered star and black serial on the fin follow the same pattern as the 364th squadron's C5-T.",
      credit: 'USAAF / National Archives via the Air Force Historical Research Agency',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:357fg-p51.jpg',
    },
    {
      src: glen,
      alt: 'A P-51D with the name Glamorous Glen III on its nose and a drop tank under the wing stands on pierced steel planking in snow.',
      title: 'Glamorous Glen III · winter 1944–45',
      caption:
        "Chuck Yeager's 44-14888 came from the same D-15 production block as Hurry Home Honey and served with the 363rd squadron at Leiston. The invasion stripes survive only under the fuselage, and the name is in black italic capitals across the cowl.",
      credit: 'U.S. Air Force',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:P51-1_300.jpg',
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
    {
      src: stalingrad,
      alt: 'A captured Ju 87 D on a snow-covered airfield, with He 111 bombers and a Ju 52 behind it and Soviet soldiers in the foreground.',
      title: 'Captured airfield · Stalingrad 1943',
      caption:
        'The swastika stands on its point at mid-fin, with the Werknummer stencilled near the tip. The model follows this placement.',
      credit: 'Sergey Strunnikov',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:%D0%A1%D1%82%D0%B0%D0%BB%D0%B8%D0%BD%D0%B3%D1%80%D0%B0%D0%B4%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D0%B1%D0%BB%D0%B0%D1%81%D1%82%D1%8C._%D0%97%D0%B0%D1%85%D0%B2%D0%B0%D1%87%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9_%D0%BD%D0%B5%D0%BC%D0%B5%D1%86%D0%BA%D0%B8%D0%B9_%D0%B0%D1%8D%D1%80%D0%BE%D0%B4%D1%80%D0%BE%D0%BC.jpg',
    },
  ],
  hurricane: [
    {
      src: p2902,
      alt: 'Starboard view of restored Hurricane P2902 with the canopy open and DX and R flanking the roundel.',
      title: 'P2902 at Duxford · January 2018',
      caption:
        'The restored Hurricane wears the codes of No. 245 Squadron. On the starboard side DX sits aft of the roundel, with the individual letter R just below the hood. The restoration carries a longer spinner than the one modelled here.',
      credit: 'Alan Wilson (resized)',
      license: 'CC BY-SA 2.0',
      source:
        'https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_I_%E2%80%98P2902_-_DX-R%E2%80%99_(G-ROBT)_(39464449474).jpg',
    },
    {
      src: underside,
      alt: 'P2902 banks overhead, showing a black port wing, white starboard wing and a roundel under each.',
      title: 'P2902 from below · June 2018',
      caption:
        'On the restored aircraft, the black and white recognition scheme runs from the nose to the tail. Look closely at the radiator beneath the fuselage to see where the two colours meet.',
      credit: 'Tony Hisgett (resized)',
      license: 'CC BY 2.0',
      source: 'https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_MkI_P2902_3_(42707690812).jpg',
    },
    {
      src: lille,
      alt: 'RAF personnel greet a pilot in front of Hurricane N2319 while ground crew work on the wing.',
      title: 'Lille-Seclin · 10 May 1940',
      caption:
        'Sergeant Geoffrey Allard returns to No. 85 Squadron. Behind him, the light catches the stringers beneath the fabric of his Hurricane Mk I, especially around the serial N2319.',
      credit: 'H. Hensser / Royal Air Force / Imperial War Museums, C 1512',
      license: 'Public domain',
      source:
        'https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_at_Lille-Seclin_-_Royal_Air_Force_-_France_1939-1940_C1512.jpg',
    },
    {
      src: dunkirk,
      alt: 'An RAF aerial photograph shows groups of troops on a broad beach beside parallel lines of breaking surf.',
      title: 'East of Dunkirk · 26–29 May 1940',
      caption:
        'Some 300 to 400 men wait for evacuation along the waterline, about four miles east of Dunkirk. This RAF photograph covers roughly 700 yards of beach during Operation Dynamo.',
      credit: 'Royal Air Force official photographer / Imperial War Museums, C 1718',
      license: 'Public domain',
      source: 'https://commons.wikimedia.org/wiki/File:Dunkirk_26-29_May_1940_C1718.jpg',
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
