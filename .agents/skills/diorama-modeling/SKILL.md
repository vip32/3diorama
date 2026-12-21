---
name: diorama-modeling
description: Research, build or correct real-world subjects in the 3Diorama project. Use for variant identification, measured geometry, crew and mechanical fit, collection integration or GLB and occlusion validation. Use diorama-realism for surface and lighting changes.
---

# 3Diorama modeling

Work from the 3Diorama Git checkout containing `src/models.ts` and `tools/model.ts`. Resolve a linked skill's real location if the working directory is an old prototype. Preserve the still diorama, interactive camera and offline viewer.

## Establish the subject

- Identify the variant, era, configuration, pose and visible fittings that matter for this request. A restoration can combine equipment from different dates. Resolve discrepancies before copying markings, canopy shape, seat type or crew gear.
- Prefer museum records, manufacturer data, drawings and dated photographs. Check a published dimension against a second view. Align orthographic references to a common datum and record ratios for major landmarks. Perspective and lens distortion make measurements from a single photograph unreliable.
- Use scale and anatomy to check fit. Compare the sill, eye line, grip, seat and head clearance together. For a tracked vehicle, compare wheel centres, track contact, turret ring and hatch clearance. For a coaster, check rail spacing, wheel contact and support clearances through the bank.
- Record material uncertainties and link sources close to the reconstruction notes. Use only material suitable for redistribution in the gallery, with credit and license. Keep unsupported historical specificity out of captions.

## Build the shape

Trace the closest factory through `src/models.ts` to its geometry, paint and assembly. The viewer and exporter run the same synchronous TypeScript factory. A downloaded GLB is an output. Edit the source and verify both paths.

1. Block out the silhouette and station positions at real scale. Use metres, Y up, aircraft nose along negative X and port toward positive Z. Check the root offset before positioning a camera. Crew and instrument builders often work in millimetres. `assemble()` in `src/flightKit.ts` converts by 0.001 unless overridden.
2. Use `section`, `grid` and `workshop` in `src/geometry.ts` for smooth sections, explicit UVs and hard fittings. Inspect underside winding, mirrored sides and end caps. Generalize the repeated part that actually varies. Batch compatible fixed details while retaining the nodes used by cameras and optics.
3. Check primary contours from profile, nose and above before detailing. Model visible silhouette breaks, overlaps, bevels and real gaps. Reserve subtle engraved lines for the finish. Inspect interference at contact points from another angle, including through glass.
4. Preserve camera and optics contracts in `src/scene.ts` and `src/optics.ts`. Current aircraft use named nodes such as `Perspex hood`, `Pilot`, `Hands on controls` and `Instrument panel`. Keep propeller and rear-seat anchors where applicable. See the existing cockpit and pilot tests for measurable fit checks.

## Integrate a new subject when requested

Follow the README section on adding an aircraft. Give the subject a stable ID, collection, factory settings, camera targets and views, thumbnail, references, terrain and three compositions with sensible random ranges. Check `src/settings.ts`, `src/models.ts`, `src/referencePhotos.ts`, `src/variations.ts` and the viewer controls. Keep collection search and direct links working.

For a new subject category, identify the aircraft-specific assumptions in framing, optics, controls, export bounds and tests. Make capabilities optional at their consumers before introducing a model without them. Keep aircraft behaviour intact. Never add dummy pilots or glass to satisfy an aircraft lookup.

## Verify the deliverables

Run the following from the repo root, substituting the affected ID. The first command writes the GLB and its bake. Use it for changed geometry or exported materials. Skip generation for a read-only audit.

```sh
npm run model -- spitfire
node --import tsx .agents/skills/diorama-modeling/scripts/check-model.mjs spitfire
npm test
npm run build
```

Rebuild each affected model after changing shared builders. The occlusion file follows opaque mesh traversal and vertex order. A transform, normal or ordering change can invalidate the bake even at the same vertex count. Never pad it or suppress the mismatch.

The [read-only checker](scripts/check-model.mjs) accepts multiple IDs or all with no IDs. It validates the current exporter’s GLBs, scene anchors and every matching ambient occlusion byte. A matching pair can still predate the source. Inspect the final silhouettes and close-ups in the viewer, and report which sources, outputs and views were checked.
