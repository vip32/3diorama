# 3Diorama aircraft audit

The review covers all **15 fixed-wing aircraft and 3 helicopters** at [17af739](https://github.com/vip32/3diorama/tree/17af7392af9e97e708cf6cbdb80111d6da00241f). It found **93 items**. Of these, **70 are confirmed**, **18 are likely** and **5 need more evidence**. Each report includes a model close-up, citations, source locations, suggested corrections and viewing angles. The [photograph index](photographs.md) links all 45 bundled images, their credits and the original records.

> **Snapshot.** See the [repair record](repairs.md) for the changes made after this audit. The measurements and images below describe the original exports. Source line links point to the audited revision.

## Original priorities

1. **Correct the [MiG-21PF ventral fin](mig21.md) first.** The bottom 14 of 17 rows all measure 2.55 m fore to aft. The intended tip is 0.15 m. The [station table](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21.ts#L33) descends while the [interpolator](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/geometry.ts#L42) searches upwards. Compare a true profile with the [PF three-view](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg) and [4228 on approach](../../assets/references/mig21-landing.jpg). Keep any ordering correction local and verify several intermediate chords.
2. **Restore visible attachment points.** Start with the four 2.045 m [Stuka brake slats](stuka.md), the [Phantom wing hinges](f4.md), the [Spitfire hood release](spitfire.md) and the [Chinook overhead panel](ch47a.md). Check each from two angles. A plausible silhouette from one side can hide a gap on the opposite face.
3. **Prioritise the areas a photographer can approach.** The [Il-2 rear seat](il2.md), [F-4C rear stick](f4.md), [Mustang chin intake](p51.md), [Hurricane wheel bays](hurricane.md) and [Lightning rudders](p38.md) change visibly in a cockpit, underside or close side view. Preserve each aircraft’s existing crew contacts and correct fittings.
4. **Inspect lettering from both sides.** The [Ju 87 wheel number](stuka.md), [P-38 fuel labels](p38.md), [F-5A canister](f5a.md), [F-8E missile](f8e.md), [F-105D bombs](f105d.md) and [A-1H bombs](a1h.md) expose different mirroring or rotation errors. Check curved surfaces at equal camera roll with readable lettering and upright baselines.

## Two decisions to hold for evidence

- **[Bf 109 F-2 tail span](bf109.md).** The export spans 2.672 m and agrees with the [three-view](https://commons.wikimedia.org/wiki/File:Messerschmitt_Bf_109_F-2_3-seiten.jpg). The [F-1/F-2 data sheet](https://stephentaylorhistorian.com/wp-content/uploads/2020/04/109_f1f2_kennblatt.pdf#page=4) gives 3.000 m. A dimensioned production drawing could settle the discrepancy. The submerged cowl barrels are independently measurable.
- **[F-105D 62-4234 block number](f105d.md).** The [museum caption](https://www.nationalmuseum.af.mil/Upcoming/Photos/igpage/2/igsearch/f-105D/) gives block 30. The [production table](https://www.gruppofalchi.com/files/Profile-Publications-Aircraft-226---Republic-F-105-Thunderchief.pdf#page=24) and [serial register](https://www.crouze.com/baugher/usaf_serials/1962.html) place it in block 25. Preserve the photographed identity and markings while checking the record card.

## Reports

Priority indicates impact. **P1** covers identity or a major outline discrepancy (3 items), **P2** covers visible local geometry or equipment (60), and **P3** covers finer details or a conditional issue (30).

Confidence is independent of priority. **Confirmed** means a direct measurement, a reproducible construction defect or clear evidence for the specified type. **Likely** means the available references point to a difference while date, fit or perspective leaves room for doubt. **Check** identifies a specific open question. The rebuild dimensions or individual aircraft fit may still require evidence even where the defect itself is certain.

### Second World War

| Aircraft | Confirmed | Likely | Check | Inspection points |
| --- | ---: | ---: | ---: | --- |
| [Il-2 Sturmovik](il2.md) | 3 | 1 | 1 | Rear seat, sight installation, landing light, tyres and rails |
| [Ju 87 D-3 Stuka](stuka.md) | 6 | 0 | 0 | Detached dive brakes, glazing, floor window, spats and tail covers |
| [Spitfire Mk IX](spitfire.md) | 4 | 1 | 0 | Hood release, brake lever, compass, trim tabs and markings |
| [Hurricane Mk I](hurricane.md) | 3 | 1 | 1 | Flat wheel bays, radiator mounts, cowling, tail markings and life jacket |
| [Bf 109 F-2](bf109.md) | 5 | 0 | 1 | Tail span conflict, aileron weights, radiators, gun troughs and wheels |
| [Fw 190 A-1](fw190.md) | 5 | 0 | 0 | Fuel and oil access, instrument layout, cooling fan and cowl troughs |
| [P-51D Mustang](p51.md) | 5 | 0 | 0 | Chin intake, cooling outlets, insignia and oxygen installation |
| [P-38J Lightning](p38.md) | 4 | 0 | 0 | White tail lights, rudder linkages, bumpers and fuel labels |
| [Bf 110 C](bf110.md) | 4 | 1 | 0 | Aileron weights, rear instruments, suspended cabin fittings and service marks |

### Vietnam War · fixed wing

| Aircraft | Confirmed | Likely | Check | Inspection points |
| --- | ---: | ---: | ---: | --- |
| [F-4C Phantom II](f4.md) | 4 | 1 | 0 | Wing folds, cockpit deck, rear control stick, missile wells and serial |
| [MiG-21PF Fishbed-D](mig21.md) | 3 | 2 | 0 | Inverted fin taper, clipped insignia, nose number, hood and wheel bulges |
| [F-5A Freedom Fighter](f5a.md) | 6 | 0 | 0 | Stabilator thickness, wing droop, paint seam, pylons and ports |
| [F-8E Crusader](f8e.md) | 5 | 0 | 0 | Carrier attachments, gun ports, launcher rails, exhaust and lettering |
| [F-105D Thunderchief](f105d.md) | 3 | 1 | 0 | Production block conflict, contact pads, inverted labels and exhaust |
| [A-1H Skyraider](a1h.md) | 4 | 3 | 0 | Fin offset, pitot, approach lamps, armour, blade badges and stencils |

### Vietnam War · helicopters

| Aircraft | Confirmed | Likely | Check | Inspection points |
| --- | ---: | ---: | ---: | --- |
| [UH-1H Iroquois “Huey”](uh1h.md) | 1 | 2 | 1 | Seat uprights, aft silhouette, static ports and service access |
| [AH-1G Cobra](ah1g.md) | 2 | 2 | 1 | Rack spacing, pilot consoles, nose lamps, elevator sweep and paint |
| [CH-47A Chinook](ch47a.md) | 3 | 3 | 0 | Carriage and sling geometry, overhead panel, pitot count and tank fittings |

## How to read the evidence

- **What was inspected.** Three parallel reviews covered the Allied WWII aircraft, German aircraft plus Skyraider, and Vietnam jets. The integrating review covered all three helicopters and ran geometry checks across the fleet. We examined the [catalogue](../../src/models.ts), [reconstruction notes](../../README.md), builders, paint routines, reference gallery and checked-in GLBs. The audit describes this snapshot. The published viewer can change.
- **Images.** Each export was projected from port, starboard, above, below, front and rear, plus elevated front quarter, low rear quarter and cockpit. A tenth view isolates a detail. The Il-2 detail hides the rear gunner to expose the seat. The orthographic inspection renders use the mesh transforms, base textures, baked shading and simplified lighting and glass. They support geometry and marking comparisons. Judge colour, glass reflections, exposure and sky in the live viewer.
- **Measurements.** The project uses metres, Y up, nose along −X and port along +Z. Builder stations usually precede the root translation. Mesh clearance measurements use transformed vertices in a common frame. We grouped neighbouring triangles with a 3 mm tolerance, then checked candidate gaps using distances, cross-sections or the corresponding source. A disconnected surface can be intentional, for example on a spinning assembly or a released store. A close contact can also hide a part entirely under the skin.
- **Historical limits.** Photographic comparisons use recognisable landmarks. Perspective and lens differences prevent exact dimensions from a single oblique image. Dated photographs of the specific machine take precedence for markings. Manuals and type drawings help identify fittings. Restorations, related variants and later manuals are qualified where they affect the conclusion. Some scans are on third-party hosts and may require access.
- **Scope.** The images cover original GLB fits. Alternate configurations were checked selectively in source. The review does not certify every selectable fit, pose or camera mode. Illustrative loads, including the Bf 110 fighter-bomber study and Huey gunships, remain distinct from documented missions.

## Baseline checks

All **167 tests passed**. The [model checker](../../.agents/skills/diorama-modeling/scripts/check-model.mjs) accepted **18 GLBs** with no validator errors or warnings, verified required scene anchors and matched opaque vertex shading to the original bakes. These checks cover file integrity. A missing control or a reversed stencil can still pass.

Run the following from the repository root with dependencies installed to repeat the baseline checks.

```sh
npm test
node --import tsx .agents/skills/diorama-modeling/scripts/check-model.mjs
```

For a correction, capture the same camera and fit first. Measure the feature itself, revise the relevant TypeScript factory or paint source, rebuild the affected model and bakes, then repeat the measurements and compare both views. The browser builds its geometry from source.
