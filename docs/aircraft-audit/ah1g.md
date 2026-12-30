# Bell AH-1G Cobra

[Fleet index](README.md) · [Photo sources](photographs.md#ah1g) · [Open the published viewer](https://vip32.github.io/3diorama/#ah1g)

*Kentucky Woman*, 68-17040, D Troop, late 1969. [The unit register](https://www.centaursinvietnam.org/WarStories/WarDiscussions/D_CentaurAircraftPhotos.html#ah1g040Kentucky) identifies the ship. Use [Jack Nemeyer’s frame 041](https://www.centaursinvietnam.org/PhotoAlbums/NemeyerJack/041.jpg) as the primary comparison for the nose and the original mixed load. It shows the aircraft parked with the canopy open.

![Compare the centres of all four pod mouths, the teeth and the clear nose with Jack Nemeyer’s frame 041.](details/ah1g.webp)

*Compare the centres of all four pod mouths, the teeth and the clear nose with Jack Nemeyer’s frame 041.*

## Findings

### P2 · Inboard pods sit too close together in the front view

**Likely.** In the 639 px photograph the inner mouths lie near columns 168 and 455. The outer centres are around 128 and 505. The ratio of those separations is about 0.76. In the export, the [rack centres](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gStores.ts#L272) and [pod centres](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gStores.ts#L318) give 1.754 / 2.690 = 0.65. The outer faces also sit well inside the tips in the model. In the photograph they nearly line up with or project beyond them.

Match a perspective camera to the canopy, turret width, skids and tips before relocating anything. The model’s inner pod noses project about 0.37 m farther forward than the outer ones. A close camera increases their apparent spacing. Check the rack feet against an installation drawing, then check the mixed load, four launchers and empty wings from front and below. Moving only the pods would separate them from their supports.

### P2 · Both rear side consoles lack supports

**Confirmed.** The [pilot’s two switch banks](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gPanel.ts#L230) sit alongside the [raised cockpit tub](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gCrew.ts#L20). Each bank is a separate island about 0.64 m long. The smallest measured gap to the connected aircraft is 13.7 mm on the left and 13.6 mm on the right, both near the main instrument fascia. Neither reaches a pedestal or the floor.

Use the [cockpit photographs](https://aviation.watergeek.eu/ah1-panel.html) to resolve the wells beneath the switch plates. Check from the rear pilot’s seat looking down either side and again through the opposite canopy with the pilot hidden. Preserve clearance for the collective and the seat armour.

### P2 · The clear nose may show lamps already removed in service

**Check.** The [two full reflectors](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1g.ts#L135) give the model two very distinct bright discs. Frame 041 shows a clear shell, a darker horizontal feature and a visible central fitting. Two circular lamps are difficult to resolve. [Tom Olsson’s D Troop account](https://centaursinvietnam.org/SlideShows/SSOlssonThomas.html) describes units removing the lamps from early clear noses because of glare.

Retain the transparent fairing and projecting probe. Seek a second photograph of 040 with different reflections before deciding between installed lamps and an empty bay. Compare with the real glass shader in the viewer. The inspection image simplifies transparency.

### P2 · Elevator sweep is steeper than the published leading edge

**Confirmed** difference from the drawing data. [NASA TM 102280, appendix B](https://ntrs.nasa.gov/api/citations/19910004960/downloads/19910004960.pdf#page=12) specifies a 19.9° leading edge and a 2.54 ft semi-span. The [surface function](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gSurfaces.ts#L178) advances the edge 0.279 m over 0.9398 − 0.302 = 0.6378 m. Before the rounded tip this gives 23.6°. The same offset over 2.54 ft would give about 19.8°.

Compare the exposed panel and the portion buried in the boom on a dimensioned plan. Establish the semi-span datum before changing either tip. Measure sweep on the straight edge, retaining the inverted camber, pivot and root clearance.

### P3 · The nose paint rises too close to the clear cover

**Likely.** In frame 041 a dark band separates the clear cover from the upper teeth, with two conspicuous long side fangs. The model’s central white arc almost touches the bezel and the cheek teeth appear crowded in a head-on view. The [paint path](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gPaint.ts#L16) is specified in side elevation, so spacing contracts as the skin turns around the nose.

Trace the upper edge and two long teeth in a matched front photograph and recheck both cheeks. Keep the undocumented rear extent of the jaws labelled as an interpretation.

## Keep or verify

The pale chin turret, different weapons on its two sides and the order of the four stores match the photograph. Preserve the port tail rotor and straight exhaust. The [rotor centres](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ah1gRotors.ts#L127) are 8.121 m apart longitudinally and 0.855 m apart vertically, close to the [NASA reference dimensions](https://ntrs.nasa.gov/api/citations/19910004960/downloads/19910004960.pdf#page=11). Avoid rescaling the whole aircraft to solve the elevator discrepancy.
