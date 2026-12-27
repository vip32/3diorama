---
name: diorama-visual-qa
description: Verify 3Diorama in the browser after visual, camera, model or UI changes. Use for reproducible before and after comparisons, multi-angle PNG captures, scale and reference checks, HUD, Photo mode, collection navigation and visual regression reports.
---

# 3Diorama visual QA

Run commands in the 3Diorama Git checkout containing this skill. Preserve user edits. For an audit, inspect and report. For an implementation task, capture the starting state first, make the targeted fix and repeat the same checks.

## Capture matching views

The [capture helper](scripts/capture.mjs) opens the built standalone HTML in offline Chromium, selects real Photo mode views, exports PNGs (1920 pixels on the long edge by default) and saves separate `-ui.png` screenshots. It waits for orbiting and progressive refinement to finish before each capture, reports the active renderer, settle time and export time, and checks export dimensions, solid-colour failures, the Tab toggle, Backspace navigation, page exceptions and console errors. It requires the project's npm dependencies, Playwright Core and WebGL-capable Chromium.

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
node "$qa" "$shots/film" spitfire chase --ratio 4:3 --film gun --archive 67
QA_ANGLE=vulkan node "$qa" "$shots/traced" p51 formation --trace
node "$qa" "$shots/print" p51 formation --trace --resolution 3840 --cancel-on-back
node "$qa" "$shots/smooth" p51 profile --raking --zoom 4 --relief 0
node "$qa" "$shots/stock" p51 profile --raking --zoom 4 --relief 100 --baseline "$shots/smooth"
node "$qa" "$shots/worn" p51 profile --raking --zoom 4 --relief 200 --baseline "$shots/smooth"
```

- Arguments are output directory, model ID and optional view names. Current IDs are `spitfire`, `hurricane`, `stuka`, `il2`, `f4`, `mig21`, `f5a`, `f8e`, `f105d`, `a1h`, `uh1h`, `ah1g`, `ch47a`, `bf109`, `fw190`, `p51`, `p38` and `bf110`. Default view is `formation`. Also use `profile`, `nose`, `chase`, `underside`, `cockpit`, `pilot`, `instruments` and the F-4's `rearInstruments`.
- Crops are `16:9` (default), `3:2`, `4:3`, `1:1` and `4:5`. Zoom is a signed count of keyboard steps. The mobile option changes viewport size to 390 × 844. Check touch separately for gesture changes.
- `--film` accepts `off`, `mono`, `colour`, `kodachrome`, `ortho`, `gun`, `newsprint`, `ektachrome`, `recon` and `infrared`. `--archive` independently sets condition from 0 to 100 in whole percent.
- Use `CHROMIUM_PATH` for another browser executable or `QA_ANGLE=vulkan` for a supported Vulkan backend. If the installed Playwright CLI's core package is outside the module search path, set `NODE_PATH` to its containing node_modules directory. Keep test tooling outside the shipped app.
- Use `--trace` on an accelerated browser to compare a path-traced export with the same Standard view, or `--agx` to test the alternative tone curve. Use different output directories for each look. The UI screenshot always shows the regular live view.
- `--resolution` selects 1920, 2560 or 3840 pixels on the long edge. Match it across comparisons. `--cancel-on-back` starts another export after the final capture and checks that returning to the collection cancels it without a download.
- `--relief` sets the panel slider in percent. `--raking` uses Clear at 18:45, +110° sun rotation, 4° bank, level flight where adjustable and a 110 mm lens. Both options turn historical film off unless you specify `--film`. Check the renderer reported by the viewer canvas before judging performance.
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
- Open the Tune tab (D) and use **Set before**, then edit one effect. Check Before, Split and After at identical framing, move the divider and orbit. Switch scenes and models to catch stale references. Open Calibration and enable Grey & chrome. Confirm the spheres disappear with the HUD and never appear in the export. Check any available GPU timings after refinement.
- Cancel a running export and verify that the regular image and controls return. Orbit during refinement and check for retained silhouettes or old cloud positions.

Report checked builds, model IDs, camera views, relevant measurements, image paths and any coverage gaps. For defects, include the smallest reproduction and visual evidence. Keep generated captures outside the repo unless requested.
