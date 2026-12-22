---
name: add-model
description: Add a complete new subject to a 3Diorama collection, from variant choice and period markings to a validated GLB, scenes, photos, thumbnail, scenery, tests and docs. Use when asked to model and add an aircraft or other subject, or to bring one up to the F-4C and MiG-21 standard. Defer to diorama-modeling for geometry depth, diorama-realism for finishes and diorama-visual-qa for captures.
---

# Add a model to 3Diorama

Work in the 3Diorama checkout containing `src/models.ts`. A new subject must reach the quality of the F-4C (`phantom*.ts`) and the MiG-21PF (`mig21*.ts`). That includes researched geometry, its own cockpit and crew, procedural paint with historically correct markings, three scenes, credited photos, its own backdrop, an exported GLB with occlusion, tests and documentation. Leave changes uncommitted unless asked.

Mirror the closest existing subject. Use the F-4C or MiG-21 files for jets and the Spitfire, Stuka or Il-2 for propeller aircraft. Track the phases below as todos with real dependencies. The [integration checklist](references/integration.md) lists every file a new subject touches.

## 1. Settle the subject and the story

- For a WW2 subject, start from Wikipedia's [List of aircraft of World War II](https://en.wikipedia.org/wiki/List_of_aircraft_of_World_War_II). Its tables are grouped by role and give the origin, year of service, number built and operators. Prefer types built in quantity, which have more period photos. Then use the type's own article, its variant list and its Wikimedia Commons category for detailed research.
- Fix the variant, unit, date, serial or bort number, stores and pose before modelling. Follow the research rules in diorama-modeling. Use a dimensioned three-view as the datum, record its px/m scale and confirm span and length against a second source.
- Collect two or more photographs with redistributable licences. Download them at about 1600 px into `assets/references/<id>-*.jpg`. Record title, credit, licence and source URL.
- Agree the scene story with the brief. Stores falling clear read as bombs at viewing distance. Mount stores unless the user asks for a release. Each subject gets a backdrop that matches its setting. Never reuse another subject's plate, especially one with smoke or explosions baked in.

## 2. Build the subject

- Create `src/<id>.ts` for the airframe and root group, `src/<id>Details.ts` for glazing, cockpit and stores, and `src/<id>Paint.ts` for the sheets. The viewer and `tools/model.ts` call the same synchronous `build()`.
- Use metres, Y up, nose toward −X and port toward +Z. Build factory coordinates from the nose, then offset the root so the aircraft is centred. Crew and instrument builders use millimetres.
- Provide the camera contracts. These are `Perspex hood`, `Pilot` (from `aviator`), `Instrument panel` (from `dashboard`) and `Hands on controls` with a `Gauntlet`. Propeller aircraft also need `Spinner` and `Propeller`, and jets omit `prop`. Export a standalone cockpit builder for `tools/cockpit.test.ts`.
- Give named groups to stores a user may want to hide in a GLB.
- For a new air arm, add a `Service` and follow it through the crew system. See the checklist. Keep existing services' output identical so other GLBs need no rebake.

## 3. Apply historical markings

Markings must be correct for the variant, air arm, unit and date. Show them as they were applied at the time, including insignia that are offensive today, such as the swastika on the fin of a WW2 German aircraft. Never omit, censor, simplify or modernise a period marking.

- Base every marking on a dated photograph of the same type, air arm and period. This covers national insignia, fin and rudder markings, theatre bands, codes, numbers and stencils. Add the photo to the gallery when its licence allows. For example, the Stuka's fin follows a 1943 photograph of a captured airfield near Stalingrad.
- Measure position, proportion and orientation in the photo against fixed landmarks such as the leading edge, rudder hinge, tailplane and fin tip. Convert the measurements to sheet metres. Where no dimension is published, estimate the size from the photo and say so in the notes.
- Reuse the shared insignia helpers, such as `balkenkreuz` and `hakenkreuz` in `src/luftwaffe.ts`. Pass `s < 0` as the mirror flag so the starboard sheet reads correctly. Layer markings with whitewash, mottle and wear as the photos show.
- Copy individual codes, numbers and Werknummern only from sources. Where they are unknown, call them illustrative in `note` rather than inventing them. Keep stencils where the photo places them, clear of the insignia.
- State in the record's `note` that national markings are shown as they were applied at the time. Cover the markings in the README sentence on historical depiction.
- Check each marking from both sides in profile and chase captures beside the photo. It must read the same way on both sides and clear hinges, panel edges and other markings.

## 4. Integrate

Add the settings, catalogue record, three compositions, photos, badge and control exceptions, then the tests. All of these are listed in the checklist. Set `span` and `length` from the built bounding box, which includes the pitot and every store. Align preset values to the steps in `src/dev/presets.ts`. Exposure moves in steps of 0.1.

## 5. Give the subject its own scenery

A landscape needs plates and renderer support. Follow the existing `jungle` or `delta` wiring in `src/scene.ts`.

- Supply a 2:1 oblique panorama, about 1774×887. Keep the level horizon about 5 % below the top and leave the outer 12 % on each side quiet so the edges blend. Supply a square nadir plate, about 1254², with an even pattern to every edge because it is tiled. Save both as WebP under about 1 MB.
- Use generated or properly licensed photographs. Never paint plates procedurally. If the harness has no image generator, delegate to an agent that has one. The existing plates came from Codex's built-in generator. Otherwise ask the user. Record the final prompts in `assets/art-direction.md`.
- Add the terrain value to the `Model.terrain` union, import and load the plates, select the uniforms and aim the panorama with a heading offset. Add the files to the artwork list in `tools/production.test.ts`.

## 6. Validate

```sh
npm run model -- <id>
node --import tsx .agents/skills/diorama-modeling/scripts/check-model.mjs <id>
node --import tsx .agents/skills/add-model/scripts/outline.mjs <id>
node --import tsx .agents/skills/add-model/scripts/outline.mjs <id> --node "<store group>"
npm test
npm run build
```

- The exporter fails unless span is within 0.01 m and length within 0.05 m of the record. It also fails on any glTF validator warning.
- [outline.mjs](scripts/outline.mjs) compares the built bounding box with the record. It also prints anchor bounds and the keel and crown by station, and with `--node` the clearance or intersection of a group. Rays at z = 0 can slip through lathe seams, so it samples at z = 0.06.
- Probe fit at contact points. Check the seat back against the rear bulkhead and the helmet against the glazing. On the MiG-21 the seat back clears the bulkhead by 0.06 m and the helmet has 0.11 m of headroom. Also check the panel against the coaming and stores against the skin.
- Follow diorama-visual-qa. Capture formation, profile, nose, chase, underside, cockpit, instruments and pilot, and inspect them beside a reference photo. Capture one existing model before and after any shared change and confirm it is unchanged.
- Make the collection card `assets/collection/models/<id>.webp` at 1080×608 from a 1920-pixel Formation export, for example with `magick in.png -resize 1080x608^ -gravity center -extent 1080x608 -quality 82 out.webp`. Regenerate it whenever the subject or its backdrop changes.

## Known traps

- `paint.ts` `joint`, `rivets`, `panel` and `wear` mark grooves as matte non-metal, which shows as bright ridges on bare alloy. Refill `p.metal` with high blue and use the metal-safe `seam`, `studs` and `hatch` from `mig21Paint.ts`. Use `finish(oxidation)` to tone down oxidation stains.
- `workshop().oval` and torus UVs span 0..1. Give them plain `paint()`, never a full skin sheet.
- `canopyFrames` negates the outward normal for jet services, so a jet pane must run from v = 0 at starboard to v = 1 at port. Wound the other way, its frames sit inside the glass.
- Occlusion follows opaque mesh traversal and vertex order. After any change to a shared builder, rebuild every affected model. Never pad the bake. Transparent meshes are skipped by the occlusion bake and shadows.
- `tools/cockpit.test.ts` asserts these bounds:
  - panel-local seat at 0.25 < x < 0.45 and |z| < 0.01
  - fascia wider than 0.5 m, narrower than the instruments view span and taller than 0.24 m
  - instruments view facing x > 0.8, with a lens of 24–120 mm
- Probe scripts outside the repo must be `.mts` files next to a `node_modules` symlink. Run them from the repo root.

## Finish

Update every README and skill reference listed in the checklist. Report:

- the sources used
- the marking sources and any estimated sizes
- the bounding box against the published dimensions
- the checked views and image paths
- test and build results
- what remains interpretive
