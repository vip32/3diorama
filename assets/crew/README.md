# Crew portrait assets

There are 30 people across 18 aircraft. Six are historical interpretations and 24 are illustrative, including the eleven helicopter crew. The [identity register](IDENTITIES.md) explains the photographic references and uncertainties. They share a helmet-sized head mesh and have individual profiles for their jaw, cheeks, mouth, nose, complexion, brows and eyes. The assembled heads are designed to be worn with the helmet. Only the exposed region of the scalp retains detailed colour mapping.

## Asset register

The upstream files below are graphics released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [MakeHuman licence](https://static.makehumancommunity.org/about/license.html) distinguishes the core graphics from the separately licensed application code. The [Skins 02 catalogue](https://static.makehumancommunity.org/assets/assetpacks/skins02.html) records the licence and author for each skin.

| Source | Author | Use |
| --- | --- | --- |
| [MPFB hm08 base mesh](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/3dobjs/base.obj) | Data Collection AB, Joel Palmius and Jonas Hauquier | Extracted head island, adjusted proportions and eye line, subdivided in Blender |
| [MPFB targets](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/targets) | MakeHuman Community | Two adult shapes and seven expression units blended into identity, focus and squint displacements |
| [Light skin male freckles](https://static.makehumancommunity.org/assets/assetpacks/skins02.html) | MargaretToigo | Face section of the diffuse map, tinted and detailed per person |
| [Skin male African middleage](https://static.makehumancommunity.org/assets/assetpacks/skins02.html) | Mindfront | Face section of the diffuse map, detailed for the Huey crew chief and Phantom pilot |

The [runtime builder](../../src/crewFace.ts) generates the eyeballs, irises, eyelid attachments, brow hairs, skin grain and stubble. Gaze rotates both eye meshes and moves the eyelids. Each expression is evaluated from the rest mesh to keep successive edits reversible.

## Equipment and cockpit fit

The [soft helmets](../../src/flyingHelmet.ts) and [hard helmets](../../src/jetHelmet.ts) combine period features with dimensions fitted to the crew. The following references establish the equipment types. They do not establish which individual wore a particular example, the colours of personal kit or the position of a mask during a specific flight.

- The Bf 110 and Stuka crews have covered receivers, throat microphones and three-point mask suspension. See the [Australian War Memorial flying helmet record](https://www.awm.gov.au/collection/C995442).
- The Dunkirk Hurricane has zipped Type B receiver housings. The later Spitfire has Type C rubber sockets. See the [Imperial War Museums Battle of Britain display guide](https://www.iwm.org.uk/sites/default/files/files/2020-09/OPS_BLOCK_Largeprint.pdf#page=16).
- The Mustang and Lightning use the [USAAF A-11 helmet](https://www.si.edu/object/helmet-flying-type-11-united-states-army-air-forces%3Anasm_A19750278000) and [AN-6530 goggle frame](https://www.si.edu/object/goggles-flying-type-6530-united-states-army-air-forces-or-navy%3Anasm_A20050338000) as references.
- The Phantom, Freedom Fighter and Thunderchief use a sliding sun shield and [MBU-5/P-style mask](https://www.si.edu/object/mask-oxygen-type-mbu-5p-united-states-air-force%3Anasm_A19781336000). The Crusader and Skyraider have [naval visor cover details](https://www.flightgear.ch/usn-aph-6-iv). The MiG has a [hinged Soviet filter](https://www.flightgear.ch/cccp-zsh-3m).
- The [station measurements](../../src/aviatorStation.ts) are relative to each modeled seat. The Hurricane, Bf 110 and Skyraider have modeled pedals. Other foot supports are estimates, as are the exact grip, harness and hose positions. The cloth folds and loose straps follow the pose without a physical cloth simulation.

## Vietnam flying clothing

The [clothing patterns](../../src/crewUniform.ts) use separate rolls of suit fabric, coarse equipment cloth and woven webbing. Each crew member gets a cut and dye combination. The colours represent plausible fading and differences between issues. The references establish the equipment families. Individual dye lots, buckle positions and accessory placement are estimates.

- **USAF and RVNAF.** The [K-2B](https://www.arkansasairandmilitary.com/post/artifact-friday-k2b-flight-suit) guides the sage cotton coveralls, chest zippers and sleeve pencil channels. The [Phantom manual, fig. 1-24](https://www.usaf-sig.org/index.php/references/downloads/4-technical-orders/38-type-specific/51-f-4-phantom-ii-mcdonnell-douglas?download=225%3At-o-1f-4c-1-flight-manual-f-4c-f-4d-f-4e-01-10-1970#page=90) illustrates the integrated torso harness. The [jet equipment](../../src/jetAircrew.ts) separates the back parachute and seat belts on the Thunderchief and Freedom Fighter. The latter is an interpretation based on related Northrop seats, including the [1967 T-38A manual](https://www.usaf-sig.org/index.php/references/downloads/4-technical-orders/38-type-specific/127-t-38-talon-northrop?download=650%3At-o-1t-38a-1-flight-manual-t-38a-01-11-1967#page=33). The exact outfit of a 522nd Squadron pilot at Biên Hòa is unknown.
- **US Navy.** The [Smithsonian coveralls](https://www.si.edu/object/nasm_A20130002000) and [summer suit record](https://www.vietnamgear.com/kit.aspx?kit=393) show khaki cloth, a rounded collar and buttoned pocket flaps. The [naval harnesses](../../src/navyAircrew.ts) share a [waist-worn Mk-3C](https://www.aeronantiques.com/en/life-preservers-acc/3053-1966-us-navy-usmc-pilot-mk-3c-life-preserver.html). The Crusader wears an [MA-2](https://www.aeronantiques.com/en/parachutes-harnesses/907-us-navy-jet-pilot-vietnam-ma-2-torso-harness-.html) with upper releases and a recovery ring. The signal pouch is an example of rigger customization. [Dieter Dengler’s account](https://www.skyraider.org/dengler/dengler.htm) informs the separate Skyraider restraints.
- **Vietnam People’s Air Force.** [István Toperczer’s 1966 Noi Bai photograph and caption](https://www.everand.com/book/305508365/MiG-21-Units-of-the-Vietnam-War) inform the green pressure garment. The [VKK-4 pattern](https://russianwarrior.com/1958_Uniform_Airforce_VKK4.htm) has front lacing, shoulder zips and pressure tubes along the arms. The [MiG-21 evaluation](https://nsarchive2.gwu.edu/NSAEBB/NSAEBB443/docs/area51_50.PDF#page=172) describes the combined seat and parachute restraint. The [MiG clothing](../../src/sovietAircrew.ts) retains the viewer’s ZSh-style helmet and separate mask. The reference also shows a sealed high-altitude helmet, so the complete outfit is a composite.
- **US Army.** [Army medical history, p. 106](https://history.army.mil/portals/143/Images/Publications/catalog/90-16.pdf#page=124) records deliveries of two-piece fire-resistant clothing beginning in early 1968. The [OG-106 shirt](https://www.vietnamgear.com/kit.aspx?kit=274) has a concealed pen slot. The [armour carriers](https://www.vietnamgear.com/Article.aspx?Art=91) inform the earlier single shoulder opening and later paired releases. The [helicopter equipment](../../src/armyAircrew.ts) puts a front plate on seated aircrew and [front and rear protection](https://www.vietnamgear.com/kit.aspx?kit=310) on the exposed door crew. Their crossed working harness moves with them. The prone Chinook engineer’s lighter rig and the exact routing of the tethers are illustrative.

## Rebuilding the packed asset

The offline viewer and GLB generator read [face.json](face.json) directly. Blender and the source downloads are only necessary to change the authoring pass.

1. Copy the following files from the pinned [MPFB data directory](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data) into one local directory. Flatten the paths and leave the target files compressed.
   - `3dobjs/base.obj`
   - `targets/macrodetails/{caucasian,african}-male-young.target.gz`
   - `targets/expression/units/caucasian/eye-{left,right}-{closure,slit}.target.gz`
   - `targets/expression/units/caucasian/eyebrows-{left,right}-down.target.gz`
   - `targets/expression/units/caucasian/mouth-compression.target.gz`
2. Extract these two files from the [Skins 02 CC0 archive](https://files.makehumancommunity.org/asset_packs/skins02/skins02_cc0.zip) to the same directory. The archive SHA-256 is `1613f1ef3afca53094511d26620ed7cf1d2dedc29ed3d384d60bdebe250698ae`.
   - `skins/toigo_light_skin_male_freckles/young_lightskinned_male_diffuse_Freckles.png`
   - `skins/mindfront_skin_male_african_middleage/skin_male_african_middleage.png`
3. From the repository root, run the [authoring script](../../tools/crewFace.py) with Blender 5.2.1 and its bundled NumPy. Substitute the absolute input directory for `INPUT_DIRECTORY`.

```sh
blender -b --factory-startup --python-exit-code 1 --python tools/crewFace.py -- INPUT_DIRECTORY
node --import tsx --test tools/crewFace.test.ts
npm run model -- uh1h
```

The generated JSON stores raw DEFLATE streams as Base64. Positions and deltas use signed 16-bit integers in hundredths of a millimetre. Triangle indices and normalized UVs use unsigned 16-bit integers. All words are little endian. The two RGB sheets store unsigned byte differences from the previous pixel in each row. The eyelid indices attach the lashes and lower tear line to the evaluated surface.
