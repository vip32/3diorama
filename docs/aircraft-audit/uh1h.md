# Bell UH-1H Iroquois

[Fleet index](README.md) · [Photo sources](photographs.md#uh1h) · [Open the published viewer](https://vip32.github.io/3diorama/#uh1h)

68-16237, D Troop, Tây Ninh, 1969–70. [The unit register](https://www.centaursinvietnam.org/WarStories/WarDiscussions/D_CentaurAircraftPhotos.html#uh1h6816237nemeyer) identifies the ship in both [Bob Forringer’s formation photograph](https://www.centaursinvietnam.org/PhotoAlbums/ForringerBobAlbum/009.jpg) and [Jack Nemeyer’s view near Núi Bà Đen](https://www.centaursinvietnam.org/PhotoAlbums/NemeyerJack/050.jpg). Compare the slick with the doors fully aft.

![Follow the belly from under the open starboard slider to the boom. Compare the aft silhouette with Bob Forringer’s frame 009.](details/uh1h.webp)

*Follow the belly from under the open starboard slider to the boom. Compare the aft silhouette with Bob Forringer’s frame 009.*

## Findings

### P2 · Both aft seat uprights stop in free space

**Confirmed.** Two 1.272 m uprights immediately behind the side-facing seats are detached. The [aft tubes](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hCabin.ts#L160) at x = 3.978 m, z = ±0.441 m start at y = 0.748 m. The [deck](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hCabin.ts#L83) is at 0.740 m. The nearest point on the connected export is 8 mm away for each tube. Their upper ends are 45.5 mm below the underside of the [ceiling liner](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hCabin.ts#L155). The nearby canvas support bends at a different station, x = 3.908 m.

Look through one open door towards the opposite gunner’s station with that person hidden. Identify the correct foot socket, upper attachment or connection to the seat frame before extending the tubes. The fuel tanks beneath the floor and the transmission enclosure constrain those attachments. Keep the [interphone and tether](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hCabin.ts#L188) independent of any frame correction.

### P2 · A projection behind the open starboard door needs identification

**Check.** In Forringer’s 910 px image, a dark fin-like projection breaks the belly line around column 380, aft of the sliding panel’s rear edge near 405. The model shows a smooth rise at the corresponding cabin-to-boom transition. The two [short centreline blades](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1h.ts#L128) are at 1.826 and 4.917 m. Even the aft one is still under the [sliding door](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hGlazing.ts#L229), which ends at 6.116 m.

Reproduce the slightly rearward starboard view with the tail hub, skid and cargo door aligned. Seek a low view of 237 or another D Troop H from this period. Check for an aerial, local fairing, far-side fitting or background overlap before adding a part. [The Army antenna diagrams](https://milviz.com/Online_products/Manuals/UH-1H_Flight_Manual.pdf#page=74) cover several equipment fits and modification states.

### P3 · Static pressure ports are missing from the forward cheeks

**Likely.** The [Army general arrangement, item 26](https://milviz.com/Online_products/Manuals/UH-1H_Flight_Manual.pdf#page=73) and [pitot-static description](https://milviz.com/Online_products/Manuals/UH-1H_Flight_Manual.pdf#page=67) distinguish the static ports from the roof probe. The [bow fittings](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hGlazing.ts#L99), [lower shell](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1h.ts#L26) and [surface markings](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hPaint.ts#L108) show no dedicated flush static apertures.

Locate both ports relative to the chin glazing and crew-door sill in a close H-series photograph. Check from low on both sides. A small hole and its mounting plate should read at close range. Preserve the [roof pitot and separate blade aerial](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hEngine.ts#L208).

### P3 · The external power access needs a distinct location

**Likely.** [Figure 2-1, sheet 2, item 31](https://milviz.com/Online_products/Manuals/UH-1H_Flight_Manual.pdf#page=74) places the external power receptacle at the port aft fuselage edge. The [aft shell painting](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hPaint.ts#L109) and [paired side hardware](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1h.ts#L76) do not distinguish a port-side access cover. The [servicing diagram](https://milviz.com/Online_products/Manuals/UH-1H_Flight_Manual.pdf#page=88) separately identifies the fuel and grounding fittings.

Identify the closed cover and hinge relative to the lower door rail on an early H. Check how much the open slider actually hides. Keep each side’s service fittings distinct and avoid adding an exposed socket to an airborne aircraft.

## Keep or verify

The broad dimensions are convincing. The [elevator definition](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hTail.ts#L125) gives 2.8448 m span and 0.7747 m basic chord, agreeing with 9 ft 4 in and 2 ft 6½ in on [Army figure 1-60](https://tile.loc.gov/storage-services/service/frd/pwmia/430/107385.pdf#page=1). Both roots and tips have closure faces. The [eight visible navigation lights](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1h.ts#L64), including the [aft white light](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/uh1hTail.ts#L217), are accounted for. The later manual also includes night-vision and wire-strike equipment outside this period.

Both photographs support the white 237, guidon and sliding-door Centaur. Nemeyer shows boots projecting below the sill. The scene uses a four-person crew with supported feet and an empty troop bench. That is a plausible different moment. Treat passengers as optional if reconstructing that specific photograph. The M21 and Bushranger selections remain comparative studies.
