# New subject integration checklist

Paths are relative to the repo root. Where an entry says "copy", use the F-4C (`f4`) or MiG-21PF (`mig21`) entry as the template.

## Source files

| File                     | What to add                                                                                                                                                                                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/<id>.ts`            | Airframe factory returning the root `Group`. Build sections with `section`, `grid` and `workshop` from `src/geometry.ts`. Call the details and stores builders.                                                                                                                               |
| `src/<id>Details.ts`     | Glazing with a `Perspex hood` mesh, `canopyFrames`, the cockpit with `crewStation`, grips and `instruments`, and named store groups. Export the cockpit builder standalone for the test.                                                                                                      |
| `src/<id>Paint.ts`       | Skin sheets with `sheet(w, h, pxPerM, seed)` in metres, plus insignia, numbers, stencils and soot. Paint markings as applied at the time, from period photos (see SKILL.md §3). Natural metal must refill `p.metal` with a high blue channel.                                                 |
| `src/settings.ts`        | `factory.<id>`, spread from a weather preset such as `channel`. `AircraftId` derives from these keys. Values must sit on the steps in `src/dev/presets.ts`.                                                                                                                                   |
| `src/models.ts`          | Add the record with a dynamic factory import in `load`. Add a key to `collections` for a new collection.                                                                                                                                                                                      |
| `src/loadouts.ts`        | For selectable fits, add an async loader to `loadouts`. Use literal dynamic imports for fitting builders. Keep the original fit first. The viewer and exporter both call `await lightingFits(id)`.                                                                                            |
| `src/variations.ts`      | Three named compositions in `scenes.<id>`, usually profile, chase and underside or nose. Each needs every condition key, and the names appear in the README presets table. Adjust `randomScene` for any unusual range, such as the Stuka's 58° dive or the Spitfire's lack of a dive control. |
| `src/referencePhotos.ts` | Import each JPG and add `{ src, alt, title, caption, credit, license, source }` entries. Add any new licence to `licenses`.                                                                                                                                                                   |
| `src/style.css`          | A `.badge.<key>` insignia plus `::after` next to `.badge.usaf` and `.badge.vpaf`. The record's `badge` names the class.                                                                                                                                                                       |
| `src/dev/panel.ts`       | Hide controls that do not apply. For example, `gunResidue` is hidden for gunless aircraft (`f4`, `mig21`). `main.ts` hides propeller blur and shutter automatically when `prop` is absent.                                                                                                    |
| `src/scene.ts`           | Renderer support for a new `terrain`. Import and load the plates, select `landscape` and `overhead`, and set the panorama heading offset. `skyState` already keys on `model.terrain`.                                                                                                         |

## Catalogue record fields (`src/models.ts`)

- Identity:
  - `id`, `collection`, `name`, `maker`, `service`, `setting`, `era` and `badge`
  - `article`, a short caption that must match the modelled pose and stores
  - optional `note` for illustrative liberties, which also states that national markings appear as they were applied at the time
  - `reference: [label, url]` and optional `morePhotos`
- Dimensions: `span` and `length` taken from the built bounding box, including the pitot and every store. Run `scripts/outline.mjs <id>` after the first build.
- Build:
  - `engine`, `configuration` and `load`, for example `load: async () => ({ build: (await import('./phantom')).buildPhantom })`. The returned factory builds a fresh group synchronously. Keep the catalogue free of static imports of aircraft geometry.
  - For helicopters set `rotors.diameter` on the record and return `exposure` alongside `build` from the loader.
  - `file`, the GLB name without extension
  - `occlusion`, as `<id>.bin`
  - `terrain`, `defaults: factory.<id>` and `adjustableDive`
- Cameras:
  - `target`, `cockpit` and `probe` in world coordinates, with the root offset applied
  - `wingSurface`, a representative height of the upper wing
- `views`:
  - formation, cockpit, instruments, pilot, profile, nose, chase and underside, each as `[bearing, elevation, span, extent, lens]`
  - `rearInstruments` only for a second forward-facing station with `Backseater` and `Rear instrument panel`. The cockpit test limits it to `f4`.
- `prop` only for propeller aircraft. It needs `Spinner` with `spinnerSides` segments and a `Propeller` group.

## New air arm (`Service` in `src/flightKit.ts`)

Follow the new key through each of these files. `isJet()` decides between the jet and propeller branches.

- `flightKit.ts`: `Service` union, `colours`, the jet flag, and the visor, patch, glove, lining and mask colours.
- `pilot.ts`: head yaw, choice of helmet, naming and oxygen hose path.
- `jetHelmet.ts` or `flyingHelmet.ts`: shell variant and markings. For example, the VPAF ZSh-3 omits the USAF stripes.
- `flightSuit.ts`:
  - `grip()` hand positions in seat-frame millimetres
  - the belt anchor, which must match the seat
  - the `padded` life vest
- `seat.ts`: armour, curtain or handles, and the jet anchor and rake.
- `dashboard.ts`: `dimensions`, `layouts` with localised labels, the fascia colour and `legend`. Keep dials above the legend strip.
- `consoleDetails.ts`: `stations`, `markings` and the finish colour.
- `instruments.ts`: the `depth` map and the dimensions of the sight and coaming.
- `canopy.ts`: the colour of the `base` frame.
- `tools/pilot.test.ts`: the services list.

Before and after captures of an existing model with the same service family must match pixel for pixel. Otherwise its GLB and bake need rebuilding.

## Tests (`tools/`)

- `collection.test.ts`:
  - collection membership in order
  - search terms that return only the new ID, such as designation, nickname and maker
  - existing search cases that must stay unique
- `cockpit.test.ts`: map the ID to its standalone cockpit builder. Keep the `Rear crew station` and `rearInstruments` rules.
- `pilot.test.ts`: the new service, if any.
- `production.test.ts`: add new backdrop files to `artwork`. Thumbnails and reference JPGs are checked automatically.
- `presets.test.ts`: fails when a setting is off its control step.

## Generated and binary assets

- `models/<file>.glb` and `assets/<id>.bin` come from `npm run model -- <id>`. Commit both with the source.
- `assets/collection/models/<id>.webp`, the 1080×608 collection card.
- `assets/references/<id>-*.jpg`, about 1600 px wide.
- New backdrop plates in `assets/*.webp`, with their prompts in `assets/art-direction.md`.

## Documentation

- `README.md`:
  - intro counts, such as "all five aircraft generators"
  - collection sentence and model table with the direct `#<id>` link
  - presets table
  - **Dive angle** list
  - propeller and gun-residue control notes
  - `npm run model` ID list and GLB links
  - GLB named groups
  - cockpit sources and the aircrew count
  - reference photograph list and count
  - a `### Reconstruction notes` subsection covering sources, measured span and length, the photos behind the markings and interpretive details
  - the sentence on period national markings as a historical depiction
  - artwork credits in "Weather and artwork"
- `assets/art-direction.md`: backdrop prompts, plus the collection card source in "Collection".
- `.agents/skills/diorama-visual-qa/SKILL.md`: the list of current model IDs.
