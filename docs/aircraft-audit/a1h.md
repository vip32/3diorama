# Douglas A-1H Skyraider

[Fleet index](README.md) · [Photo sources](photographs.md#a1h) · [Open the published viewer](https://vip32.github.io/3diorama/#a1h)

VA-176, AK 409, BuNo 137543 aboard USS *Intrepid* before 9 October 1966. Compared the original six-bomb, two-tank study with the aircraft photographs and AD-6 drawings. The source photographs show different moments in the cruise.

![Look along the starboard wing’s leading edge at the probe mounting. The nearest bomb also shows the inverted stencil.](details/a1h.webp)

*Look along the starboard wing’s leading edge at the probe mounting. The nearest bomb also shows the inverted stencil.*

## Findings

### P2 · The vertical fin lacks its three-degree offset

**Confirmed.** The [fin and rudder](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L70) have equal and opposite widths about Z = 0 at every station. The exported plan view shows a straight centreline through the fin. [Tommy Thomason's corrected study of Douglas drawings and museum photographs](https://tailspintopics.blogspot.com/2017/08/relying-on-museum-pieces-for-accuracy.html) establishes a symmetric fin section with its leading edge angled **3° to port**. See also [the A-1H cutaway key, item 92](https://donhollway.com/skyraider/).

Set the fin's plan angle and blend the root into the straight fuselage. Over a 1.2 m chord the relative displacement is about 63 mm. Check the transition above the tailplane in a true aft view and align the [boom, aerial eye](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L331), lights and rudder with the corrected surface. Preserve the separate boom and wire.

### P2 · The wing pitot comes straight out of the leading edge

**Confirmed.** The [starboard probe](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L547) runs horizontally on the nose of the wing at 5.54 m from centre and projects about 0.54 m ahead of the leading edge. The [AD specialist's comparison of the two pressure sources](https://www.tapatalk.com/groups/hyperscale/looking-for-a-close-up-photo-of-the-pitot-antenna--t535434.html) identifies the outboard pitot **under** the right wing. The [cutaway, item 58](https://donhollway.com/skyraider/images/skyraider-cutaway.png) shows its ventral mount.

Locate the mounting foot and stand-off from an underside detail before fixing the span station. Compare a low starboard profile and a front view with the outer racks empty. The thin tube should be visibly supported below the airfoil. Leave the static head on the fin.

### P2 · The leading-edge approach lights are missing

**Likely.** The [A-1H cutaway](https://donhollway.com/skyraider/images/skyraider-cutaway.png) identifies approach lamps inboard of the cannons, items 50 and 162 in the [key](https://donhollway.com/skyraider/). The [model's wing fittings](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L477) have gun collars, fold hinges and coloured tip lights. The leading edge between the gear fairing and inner cannon is uninterrupted on both sides.

Confirm the fit on a 1966 Navy aircraft before duplicating both lamps. The [carrier approach-light history](https://thanlont.blogspot.com/2009/12/reason-for-those-lines-on-vertical-fin.html) explains why the port side deserves a separate check. Compare the lens, bezel and recessed face from just below the propeller axis, with tanks both present and removed. An unlit lens is sufficient.

### P2 · The external protection plates and boarding step have no relief

**Likely.** The [AD-6 protection drawing and installation photographs](https://tailspintopics.blogspot.com/2013/07/ad-armor-all.html) show applied plates on the forward fuselage and belly, with a projecting step on equipped aircraft. The [409 deck photograph](../../assets/references/a1h-deck.jpg) shows a raised edge through the dark streaking beneath the cockpit. The [paint sheet](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1hPaint.ts#L190) outlines panels on the [continuous fuselage](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L51). The step ledge, overlaps, attachments and lower plate edges are missing.

Confirm the plate boundaries on each side of 409. Follow the stepped perimeter around the cowling, wing root and lower fuselage, preserving the existing exhaust deposit across the new surfaces. Check both cheeks in grazing light and the belly ahead of the centre rack. The kit was removable, so the exact layout on this sortie remains uncertain.

### P3 · Propeller maker and blade badges need correction

**Confirmed** for the type identification. All four exported meshes are labelled [Hamilton Standard blade](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L199) with [round red and gold marks](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1hPaint.ts#L389). The [AD-6 cutaway key, item 1](https://donhollway.com/skyraider/) identifies an Aeroproducts four-blader. A [published propeller correction](https://www.largescaleplanes.com/reviews/review.php?rid=2347) also addresses the maker mix-up. The model's 4.114 m diameter already matches 13 ft 6 in.

Correct the mesh labels. Check blade decal shape, position and presence against a period squadron nose photograph before changing the paint. Compare with blur disabled. Retain the diameter and four-blade sweep.

### P3 · Static dischargers stop at the rudder

**Likely.** The model includes [two rudder wicks](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L371) and [underwing linkages](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L498), but both aileron trailing edges and elevators have bare outlines. The [AD-6 three-view, page 12](https://nasascale.org/wp-content/uploads/Replica-2002-0203.pdf#page=12) shows outboard trailing projections on the wing and horizontal tail. [Cutaway items 62 and 147](https://donhollway.com/skyraider/images/skyraider-cutaway.png) distinguish the aileron wicks from the linkages below them.

Check the count on Navy examples near 1966 before adding thin trailing wicks and their attachment strips. Verify the silhouettes from above and low aft. Distinguish the longer rods from fixed tabs and hinges.

### P3 · All six bombs have inverted starboard-facing labels

**Confirmed.** In the starboard underside close-up, both BOMB GP and 500 LB are upside down. The [second stencil](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L605) reverses the lettering horizontally. The [cylindrical mapping](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/a1h.ts#L708) also changes the vertical direction as it wraps under the body. This leaves both lines vertically inverted on the negative-Z face of every bomb.

Flip the second two-line group vertically about its own centre, preserving its horizontal correction. In the bombs-only fit compare the two sides at the same camera roll, including the faces toward the fuselage. Check that BOMB GP appears upright above 500 LB. The [bundled ordnance photograph](../../assets/references/a1h-ordnance.jpg) gives context for the finish only.

## Keep or verify

The 15.24 m span, 11.938 m profile, four cannon and 15 rack positions agree with the [existing reconstruction](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/README.md#L428). The [period deck photograph](https://commons.wikimedia.org/wiki/File%3ADouglas_A-1H_Skyraider_of_VA-176_aboard_USS_Intrepid_%28CVS-11%29%2C_circa_in_October_1966.jpg) supports 09 above AK, the shortened 37543 on the tail, the fuselage lettering and 409 AK on the upper starboard wing. Both profiles are readable. Preserve the absence of the later victory mark. The [carrier landing photograph](../../assets/references/a1h-landing.jpg) supports the paired tanks. It does not establish this exact bomb combination.
