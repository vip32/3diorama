# Supermarine Spitfire Mk IX

[Fleet index](README.md) · [Photo sources](photographs.md#spitfire) · [Open the published viewer](https://vip32.github.io/3diorama/#spitfire)

English Channel, 1943. The [catalogue](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/models.ts#L184) combines restored MH434’s ZD-B markings with wartime fittings. The [Prague–Kbely cockpit](../../assets/references/spitfire-cockpit.jpg) is a different Mk IX.

![The rudder fabric runs to the trailing edge without a distinct trim tab. The starboard profile also shows the fin flash.](details/spitfire.webp)

*The rudder fabric runs to the trailing edge without a distinct trim tab. The starboard profile also shows the fin flash.*

## Findings

### P2 · The hood release hangs nearly 50 mm clear of its support

**Confirmed.** The [two short rods and curved release](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/cockpit.ts#L114) form a separate 389 mm wide assembly. The shortest triangle-to-triangle distance from this group to any other part of the exported aircraft is **49.7 mm**, to the rubber framing. There is also no distinct pull knob. The [Air Ministry pilot’s notes, hood jettisoning](https://stephentaylorhistorian.com/wp-content/uploads/2020/04/spitfire-ix-xi-xvi.pdf#page=22) describe the rubber knob inside the top of the hood.

Check which parts represent the normal catch and which belong to the emergency release. Attach them to the appropriate hood bow with positive mounts and add the pull fitting. Inspect from the pilot’s eye toward the mirror and from high on either side. Measure clearance again with the crew hidden and confirm the mounts touch the bow.

### P2 · The control column lacks the brake lever and catch

**Confirmed.** The [control grip](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/cockpit.ts#L151) consists of a circular torus, a rectangular block and a red button. The [pilot’s notes, paragraphs on control column and brakes](https://stephentaylorhistorian.com/wp-content/uploads/2020/04/spitfire-xi-vx-ix.pdf#page=7) identify a lever on the spade grip and a retaining catch below its pivot. The [Mk IX control-column study](https://www.warbirdsinmyworkshop.net/spitfire-mkix-diary-entry?id=51&title=control-column-part-1) shows the oval grip, offset neck and rocker control.

Give the rim its oval outline and fit the lever, pivot, catch and lines down the column. Compare with the [museum photograph](../../assets/references/spitfire-cockpit.jpg) and the [Hurricane’s lever geometry](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricaneDetails.ts#L446). Check the right glove still wraps the grip in each pose.

### P2 · The separate magnetic compass is missing

**Confirmed.** The [lower centre instrument](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/dashboard.ts#L27) is the directional indicator. There is no separate compass bowl under the [panel and controls](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/cockpit.ts#L72). The [museum photograph](../../assets/references/spitfire-cockpit.jpg) shows it low behind the column, with the card seen from above. The [Mk IX compass and tray study](https://www.warbirdsinmyworkshop.net/spitfire-mkix-diary-entry?id=48&title=magnetic-compass-and-tray) gives a useful close-up of the mounting.

Fit the compass on a tray below the centre panel. Check clearance against the broad [cockpit base](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/cockpit.ts#L47) and the column before fixing its height. Compare from the instrument view and from just above the pilot’s shoulder.

### P2 · Rudder trim tab and external tail controls are incomplete

**Confirmed.** The [vertical tail paint](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L465) draws the rudder hinge and ribs but omits the separate tab visible aft on [MH434](../../assets/references/spitfire-mh434.jpg). The [elevator trim outlines](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L670) have no corresponding linkage on the [tail surfaces](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/spitfire.ts#L108). The [pilot’s notes, paragraph 13](https://stephentaylorhistorian.com/wp-content/uploads/2020/04/spitfire-xi-vx-ix.pdf#page=7) distinguish the rudder and elevator controls. The [Mk IX empennage detail study](https://www.warbirdsinmyworkshop.net/spitfire-mkix-diary-entry?id=122&title=empennage-fixtures-and-fittings) illustrates the horns, rods and shrouds.

Trace the rudder tab cuts from the rear contour. Add the exposed operating hardware at the documented faces and check that each rod reaches its horn. Inspect both profiles, then both faces of each elevator in a close tail-quarter view.

### P3 · Roundel centres are oversized and the fin stripe is too broad

**Likely.** The [roundel routine](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L161) uses white and red diameters of 54% and 42.6% of blue on both fuselage sides and lower wings. [*Camouflage & Markings*, Spitfire, page 23](https://www.gruppofalchi.com/files/1971-Camouflage_Markings_001_SupermarineSpitfire.pdf#page=23) gives 16 and 12 inches inside a 32-inch blue circle, or 50% and 37.5%. At the [model’s fuselage size](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L380), the red centre is about 352 mm across against a nominal 305 mm. The [fin flash](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L377) uses 69 mm of white against the specified 50.8 mm.

Compare the ratios directly with the [restoration photograph](../../assets/references/spitfire-mh434.jpg) before standardising. Preserve a documented repaint difference if present. Check both profiles and the lower wing markings. Keep the two-colour upper roundels separate.

## Keep or verify

The model measures 11.23 × 9.47 m. The pilot’s helmet clears the Perspex by about 95 mm in the exported pose. Both ZD-B arrangements and serials are legible, with the inscription on the port side. Retain the VHF mast without a tail wire. The absent outer cannon stubs alone do not establish the wrong wing. [Edgar Brooks’ notes on the outboard casting](https://jonbius.com/wp-content/uploads/2023/03/8b7be-spitfire-notes-from-edgar-brooks-version-201804031428.pdf#page=18) document a removal modification on some Mk IXs. A date-specific photograph of [MH434](https://ofmc.co.uk/supermarine-spitfire-ixb-mh434/history/) should decide that detail.
