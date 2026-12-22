---
name: diorama-realism
description: Improve the photographic realism of 3Diorama models and backdrops. Use for physically based materials, grime, soot across UV seams, glass, crew textures, shadow or cloud coupling, atmospheric perspective, camera optics, historical film and live tuning.
---

# 3Diorama realism

Use the Git checkout containing this skill. Keep the scene static, deterministic and usable offline. Read `assets/art-direction.md` and the relevant model entry in `src/models.ts` before adjusting a look.

## Identify the visible cause

1. Reproduce the reported view. Keep the crop, lens, focus, pose, sun and weather fixed. Capture a clean baseline with historical film off and one close-up at the reported angle. For an issue seen only with film enabled, also keep the original version.
2. Compare to dated photographs of the correct variant and service condition. Check silhouette, light direction, material response, atmospheric depth and scale of wear in that order. Treat processing and colour shifts in old photographs as possible film effects.
3. Move the light and orbit independently. A seam fixed on a panel suggests UVs or geometry. A moving highlight suggests normals, roughness or reflections. A halo fixed in screen space suggests a depth or compositing issue. Test one explanation at a time.

## Follow the material through the pipeline

- Locate the finish in `src/paint.ts` (Spitfire and shared tools), `winter.ts` (Stuka), `vvs.ts` (Il-2) or `phantomPaint.ts` (F-4). Follow cockpit fittings, textiles and glazing to their own builders. Match the size and frequency of visible fibres, fasteners, chips and folds to a measured feature.
- `sheet(width, height, scale, seed)` uses metres and seeded variation. Its colour map is sRGB. Physical channels are red for relief, green for roughness and blue for exposed metal. Preserve linear data and the existing UV orientation. The GLB exporter converts relief to normals. Check tangent generation when changing indexed geometry or UVs.
- Use `sheet().profile` for uneven panels. Share painted frame, spar and hinge coordinates with the relief. The separate linear texture in `src/skin.ts` holds two slopes, their second moment and a polish offset. Keep the profile seed independent of the paint. Check Environment → Panel relief at 0%, 100% and 200% with the visual QA helper's `--raking` option. At zero, seams and insignia stay visible. Overall weathering at zero should suppress all relief settings equally.
- Inspect glossy and grazing light. Distinguish worn matte paint, bright chips, oxidised metal, dusty glass and wet oil through local changes in surface response. Preserve legible stencils, dials and fine highlights. Keep permanent shadows out of the paint.
- Clone geometry before changing per-instance UVs. See `workshop().fairing` in `src/geometry.ts` for sampling a raised fitting from the surrounding sheet.

## Build wear from a real source

Trace each deposit from an outlet, leak, contact point or access path. Sketch where airflow, gravity or foot traffic carries it. Use the actual subject's construction and service history. A painted fabric panel, winter distemper and bare steel weather differently.

- In `src/weathering.ts`, `deposit` interpolates rows of `[x, transverse, halfWidth, opacity]`. Put rows in increasing x order. Keep the same physical station and side across overlapping UV sheets. Use offsets and fades to reconcile their local coordinates.
- Follow an exhaust trail from the stack across the fuselage, fillet and wing where supported by photos. Inspect both sides under raking light. Vary width, fading and streak breakup with distance. Follow a gun opening over its collar and fairing onto the skin. Check the raised part for a clean patch or doubled density.
- Reuse `gunResidue`, `runback` and `footTraffic` where appropriate. Route colour and physical edits through the same `layer` in `src/finish.ts`. Choose `paintWear`, `exhaustSoot`, `gunResidue`, `walkwayWear` or `grime`. Keep structural panelwork and insignia visible with weathering at zero. Avoid nested effect layers.
- Preserve the low-overhead production path. Test each affected slider at zero, default and high, then repeat with master weathering at zero. Check clean and stock material maps for alignment.

## Place the subject in its surroundings

Use `src/daylight.ts`, `scene.ts`, `clouds.ts` and `shadows.ts` together. Match the backdrop's horizon, sun direction, colour temperature, contrast falloff and cloud scale. Inspect contact shading inside joints and the cockpit. Keep ambient occlusion distinct from cast shadows. Check that the upper cloud layer attenuates the sun consistently and clouds below the subject do not shade it. Compare clear, fair, overcast and storm with weather coupling on and off.

Review `src/optics.ts` and `lens.ts` at full export resolution. Check foreground occlusion, glass edges and depth of field before adding grain. Confirm the result in neutral, monochrome and colour film.

Let the progressive exposure finish before judging the highlights. Compare matched Standard and Path traced exports on an accelerated WebGL 2 device. Use the latter to inspect light from outside the frame. Allow for the different lighting models, simplified lacquer, secondary mesh normals and raster glass and propeller passes. Check for seams at tile boundaries in a 4K crop. Preserve the existing fill, rim and project locks until the revised look has been reviewed.

## Verify the change

Use `?debug#f4` or another affected ID, press D and use **Set before** before a live edit. Compare **Split** at the same camera. Use separate matched renders for source edits across builds. Keep project defaults unchanged unless the task calls for saving them.

Run `npm test` and `npm run build`. Regenerate and validate affected exports for changes to model geometry or exported materials with the modeling skill. Review at least one other model after a shared change. Report the visible improvement, the matched views and any remaining mismatch.
