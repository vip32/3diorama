# Vought F-8E Crusader

[Fleet index](README.md) · [Photo sources](photographs.md#f8e) · [Open the published viewer](https://vip32.github.io/3diorama/#f8e)

VF-211 NP 110, BuNo 150923, USS Bon Homme Richard, 1967. Compared the four-missile export with NP 110 in flight and on deck, then checked the bare rail construction and naval fittings against the period manual.

![Looking aft along the port cheek, both dark muzzle markings sit on raised fairings with continuous surfaces.](details/f8e.webp)

*Looking aft along the port cheek, both dark muzzle markings sit on raised fairings with continuous surfaces.*

## Findings

### P2 · The catapult and holdback attachments are missing from the belly

**Confirmed.** [NAVWEPS 01-45HHD-1, Catapult Provisions](https://www.firebirdv8.com/modern/f8fm.pdf#page=107) identifies a forward catapult pin and a separate aft holdback pin. [Figure 1-2](https://www.firebirdv8.com/modern/f8fm.pdf#page=17) distinguishes the holdback location from the arresting hook. The [belly hardware](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8e.ts#L318) has the striped arresting hook and its pivot, speed brake, hinges and lights. The [underside paint](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8ePaint.ts#L267) shows closed doors and service panels. Neither provides the two launch fittings.

Locate the sockets on a clear underside view of an E, then give each its own recess, edge and fixed attachment. Check ahead of the brake and between the ventral fins in a low forward and low rear view. Keep the ship’s detachable link and bridle off the airborne model.

### P2 · All four gun troughs are raised patches over solid fairings

**Confirmed.** The [starboard photograph of NP 110](../../assets/references/f8e-crusader.jpg) shows two staggered dark mouths and the long barrel fairings. The model gets the stagger right, but the [trough generator](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8e.ts#L223) adds the blister height and another 2 mm to the fuselage skin. At the middle of the opening this puts the dark surface about 3 mm **outside** the unbroken metal fairing, before adding the oval and rim. Grazing views show a raised spot.

Cut the openings into the [cheek fairings](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8e.ts#L199), turn the lips inward and recess each dark bore. Compare the upper and lower ports from both bow quarters and check that the residue follows the new edges.

### P2 · The empty Y racks lack the characteristic launcher ends and channels

**Confirmed.** The [January 1967 launcher drawing, figure 8-12](https://www.firebirdv8.com/modern/f8fm.pdf#page=271) shows the long tapered end fairings and recessed track of the LAU-7/A. The [stores description](https://www.firebirdv8.com/modern/f8fm.pdf#page=266) identifies this launcher for the AIM-9D. Each [model rail](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8eStores.ts#L143) consists of three nearly equal-length rounded blocks with a row of pins. The flat outward strip occupies the place of the channel and the ends are nearly square.

Shape the housing and end caps separately from the visible track. Use the empty-rails fit to compare all four profiles, then the upper pair to inspect the uncovered lower channels. Recheck clearance on both sides with all four stores visible.

### P3 · Inner exhaust segments have no attachment to the liner

**Confirmed.** The [24 inner strips](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8eEngine.ts#L69) begin at x = 15.524 m with an edge radius of 464 mm. The [liner](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8eEngine.ts#L68) there has a radius of about 473 mm. Even the crest of a corrugation reaches only 469 mm, and the gap grows towards the rear. The exported mesh has 22 separate 432 mm strips clear of every other surface by more than 3 mm. The angular step is 15° but each strip spans only about 14.38°, leaving slots between the nominally overlapping pieces.

Join the forward ends to a support ring and provide backing at segment seams. Keep the aft edges free where appropriate. Inspect the inner circumference from slightly off the exhaust axis and confirm the overlap against a J57-P-20 series nozzle before changing the visible segment count.

### P3 · Missile lettering is inverted on the starboard-facing surfaces

**Confirmed.** The [AIM-9D and US NAVY text](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8eStores.ts#L22) is flipped horizontally on the second side. On the [cylindrical mesh](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/f8eStores.ts#L56), increasing texture height runs down the port-facing surface and up the starboard-facing surface. The label’s vertical axis is never corrected. This affects the same face on every missile, including the inboard two faces seen through the rack.

Reflect the second label locally across its baseline as well and verify the lettering at the same camera roll on opposite sides. Use the upper-pair fit to isolate the check. The exact wording of the small stencils remains interpretive.

## Keep or verify

The [July 1967 Navy sheet](https://www.ibiblio.org/hyperwar/USN/SAC/F-8_CrusaderSAC-670701.pdf#page=4) supports the 10.871 m span, the 6.858 m spacing between folds and the 16.606 m flight-datum length. The [formation photograph](https://www.navsource.net/archives/02/023183.jpg) resolves 150923 and 110 together. Both fin codes read correctly in the model. The [deck view](https://commons.wikimedia.org/wiki/File%3AF-8E_of_VF-211_on_USS_Bon_Homme_Richard_%28CVA-31%29_in_1967.jpg) supports the starboard name and two visible missiles. It does not show the opposite rack.

Keep the port probe cover and shielded lamp distinct from the starboard vane. The [flight manual](https://www.firebirdv8.com/modern/f8fm.pdf#page=107) limits the nose gunstrike camera shown in the general arrangement to the F-8D. That drawing alone does not justify adding its window to 150923.
