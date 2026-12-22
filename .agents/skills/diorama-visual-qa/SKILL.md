---
name: diorama-visual-qa
description: Verify 3Diorama in the browser after visual, camera, model or UI changes. Use for reproducible before and after comparisons, multi-angle PNG captures, scale and reference checks, HUD, Photo mode, collection navigation and visual regression reports.
---

# 3Diorama visual QA

Run commands in the 3Diorama Git checkout containing this skill. Preserve user edits. For an audit, inspect and report. For an implementation task, capture the starting state first, make the targeted fix and repeat the same checks.

## Capture matching views

The [capture helper](scripts/capture.mjs) opens the built standalone HTML in offline Chromium, selects real Photo mode views, exports 1920-pixel long-edge PNGs and saves separate `-ui.png` screenshots. It checks export dimensions, solid-colour failures, the Tab toggle, Backspace navigation, page exceptions and console errors. It requires the project's npm dependencies, Playwright Core and WebGL-capable Chromium.

```sh
qa=.agents/skills/diorama-visual-qa/scripts/capture.mjs
shots=$(mktemp -d)
npm run build
node "$qa" "$shots/before" f4 profile cockpit instruments rearInstruments
```

Use a fresh output directory for each run. Keep the path to the baseline. After editing and updating any affected model bakes, use the same build settings, browser, GPU backend, ID, view order, crop and zoom.

```sh
npm test
npm run build
node "$qa" "$shots/after" f4 profile cockpit instruments rearInstruments --baseline "$shots/before"
node "$qa" "$shots/phone" spitfire pilot --mobile --ratio 4:5 --zoom 2
```

- Arguments are output directory, model ID and optional view names. Current IDs are `spitfire`, `stuka`, `il2`, `f4`, `mig21`, `bf109`, `fw190` and `p51`. Default view is `formation`. Also use `profile`, `nose`, `chase`, `underside`, `cockpit`, `pilot`, `instruments` and the F-4's `rearInstruments`.
- Crops are `16:9` (default), `3:2`, `1:1` and `4:5`. Zoom is a signed count of keyboard steps. The mobile option changes viewport size to 390 × 844. Check touch separately for gesture changes.
- Use `CHROMIUM_PATH` for another browser executable or `QA_ANGLE=vulkan` for a supported Vulkan backend. If the installed Playwright CLI's core package is outside the module search path, set `NODE_PATH` to its containing node_modules directory. Keep test tooling outside the shipped app.
- A comparison reports mean absolute RGB error on a 0–255 scale and the percentage of pixels where any channel changed by more than 8. Only exported photographs are measured. Inspect the UI shots separately. Missing baselines, invalid crops or unsupported views must be resolved before claiming a comparison.

## Inspect the images

Open the actual images. Review the composition at fit size and contact details at 100%. For historical accuracy, place a credited photo of the correct variant at a comparable angle alongside the rendered view. Align scale by a known dimension. Distinguish perspective, restoration differences and uncertain details from model defects.

- Start with profile and a second angle. Check silhouette, symmetry where expected, attachments, horizon, distance haze and sun direction. Inspect underside seams and repeated textures. Zoom into the changed feature, including where a stain crosses the fuselage, fairing or wing.
- For cockpit changes, cycle cockpit → instruments → rear instruments where available → cockpit. Confirm crew, hands, controls and reflections return without duplicates or clipping. Check pilot view and a wide exterior view.
- Inspect one unaffected model after shared changes. Compare a repeat capture if grain or GPU variation is suspected. Pixel changes alone cannot establish an improvement. Describe where the change appears, its likely cause and whether it was intended.

## Exercise relevant controls

For manual coverage, use the standalone viewer or the existing development environment. Check keyboard focus on the canvas and inside inputs separately.

- Test collection selection, model search, direct links, loading, Backspace and reopening. With Tab hiding the HUD, use arrows for scene presets and Shift + arrows within the collection. Check zoom, drag, pan and the ? help dialog.
- Toggle Photo mode with P. Verify focus, crop, framing and export. Reset Photo and Environment independently. Preserve lens, aspect, orbit, pan, zoom and unrelated edits. Check desktop and narrow layouts for obstruction.
- In `?debug#stuka`, use D and **Set before**, then edit one effect. Check Before, Split and After at identical framing, move the divider and orbit. Switch scenes and models to catch stale references. Verify that ordinary production mode keeps tuning hidden.

Report checked builds, model IDs, camera views, relevant measurements, image paths and any coverage gaps. For defects, include the smallest reproduction and visual evidence. Keep generated captures outside the repo unless requested.
