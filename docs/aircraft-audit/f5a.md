# Northrop F-5A Freedom Fighter

[Fleet index](README.md) · [Photo sources](photographs.md#f5a) · [Open the published viewer](https://vip32.github.io/3diorama/#f5a)

Republic of Vietnam Air Force, 522nd Fighter Squadron, Biên Hòa, 1968. Reviewed 66-9131 with wingtip tanks, two canisters and two bombs. Used Northrop’s flight-test report for sections and the unit photographs for finishes and fittings.

![The starboard stabilator is nearly edge-on. Compare the central thickness with the thin trailing edge and the Northrop section.](details/f5a.webp)

*The starboard stabilator is nearly edge-on. Compare the central thickness with the thin trailing edge and the Northrop section.*

## Findings

### P2 · The stabilators are about twice the specified thickness

**Confirmed.** [NASA CR-2484, printed page 14](https://ntrs.nasa.gov/api/citations/19750004862/downloads/19750004862.pdf#page=21) specifies an unmodified NACA 65A004 horizontal tail section, 4% thick. Sampling the [tail table and section function](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aShape.ts#L74) gives 108 mm over a 1,420 mm chord at 0.79 m from centre and 68 mm over 823 mm at 1.65 m. Those are 7.6% and 8.3%. The report’s 4% would give about 57 and 33 mm respectively.

Give the [all-moving surfaces](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5a.ts#L191) their own section ordinates. Preserve the approximately 4° downward slope and check clearance at the nacelles. Verify sections at root, midpoint and tip, then compare the aft silhouette and the reflected highlight along each leading edge.

### P2 · The main wing lacks its built-in leading-edge droop

**Confirmed.** [Northrop’s description, printed pages 12–14](https://ntrs.nasa.gov/api/citations/19750004862/downloads/19750004862.pdf#page=19) gives a modified 4.8% section with a mean line that drops 1% of chord at the nose. The [wing table](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aShape.ts#L65) and [symmetric formula](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aShape.ts#L90) place both edges and the entire mean line at y = −0.154 m. At 1.32 m from centre this misses about 25 mm of droop. Thickness also varies from about 4.6% at the outer pylon to 5.5% at the end of the basic wing.

Use the documented mean line, thickness distribution and straight aft section for the exposed main panels. Retain the 15% leading flap joint. Compare an edge-on section at each pylon with the flaps neutral. The flight-test deflections in the report concern particular tests.

### P2 · The camouflage splits down the centre of the nose

**Confirmed.** From directly overhead, the sand patch between the gun mouths and windscreen ends in a perfectly straight fore-and-aft line with square corners. A second small tan wedge ends on the same seam just behind the canopy. The [left and right masks](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aPaint.ts#L98) use different paths all the way to the crown of the [two projected half skins](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aPaint.ts#L20).

Bridge the crown with a shared mask, blending back into the existing asymmetric side patterns. Check in plan and from both forward quarters. The [69131 port profile](https://www.wings-aviation.ch/72-Vietnam/2-Aircraft/Northrop-FreedomFighter/VIE-522-1968-01.png) and [starboard photograph of 10515](../../assets/references/f5a-revetment.jpg) constrain the sides. The precise pattern over the centre remains interpretive.

### P2 · All four pylons have an exposed open top at the front

**Confirmed.** The [pylon mesh](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aStores.ts#L163) is an open perimeter loft. Its upper rim starts at x = 8.247 m inboard and 8.636 m outboard. At the same lateral stations the [wing leading edge](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aShape.ts#L65) is at 8.324 and 8.775 m. That leaves approximately 77 and 139 mm of the rims ahead of the supporting skin. The openings show up looking down across the rounded pylon noses.

Use the [1968 USAF loading photograph](../../assets/references/f5a-bienhoa.jpg) to shape the shoulders. Close the exposed tops, blend them into the local lower wing and check the same view with the optional stores removed. Repeat after changing the wing section.

### P3 · The nose gun ports are capped and the surrounds stand proud

**Confirmed.** The [M39 assembly](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5a.ts#L301) on each cheek consists of an oval, a steel rod and a smaller black rod. The [rod helper](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/geometry.ts#L93) closes both ends. The black disc projects 4 mm forward of the steel muzzle. In a tight bow view the opening therefore looks like an applied button. The gun count and location agree with [Pearl Harbor Aviation Museum’s F-5A record](https://www.pearlharboraviationmuseum.org/visit/experiences/our-collection/northrop-f-5a/).

Form matching channels in the fuselage skin with a thin lip and recessed, dark bore. Compare the [single-seat F-5A walkaround](https://www.cybermodeler.com/aircraft/f-5a/tigerawalk.shtml) at shallow angles and verify a continuous path for residue across the paint.

### P3 · FWD reads backwards on one face of each canister

**Confirmed.** The [cylindrical mapping](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aStores.ts#L151) always increases along x. The [two labels](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f5aStores.ts#L81) invert the vertical axis on the far face but omit the [text helper’s horizontal flip](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/paint.ts#L150). Consequently the starboard-facing text reverses when viewed from outside. Both arrows still point towards the nose.

Reverse the glyphs on the negative-z face alone. Compare the joint, small arrow and red placard with the [original loading photograph](https://commons.wikimedia.org/wiki/File%3ASouth_Vietnamese_Northrop_F-5_is_armed_at_Bien_Hoa_Air_Base%2C_Vietnam%2C_in_1968_%28176246940%29.jpg) and inspect both sides of both stores in the canisters-only fit.

## Keep or verify

The 7.696 m clean span matches the [Northrop drawing and data](https://ntrs.nasa.gov/api/citations/19750004862/downloads/19750004862.pdf#page=20). The export is 7.87 m across the tanks. Both fin serials read 69131, consistent with the [Vietnamese aircraft register](https://www.wings-aviation.ch/72-Vietnam/2-Aircraft/Northrop-FreedomFighter/Fighter.htm). The loading photograph does not establish this serial. Keep the association illustrative.
