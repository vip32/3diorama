# Ilyushin Il-2 · Straight-wing two-seater

[Fleet index](README.md) · [Photo sources](photographs.md#il2) · [Open the published viewer](https://vip32.github.io/3diorama/#il2)

Kursk, July 1943. The [white-arrow interpretation](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/models.ts#L99) is the subject. The [formation photograph](../../assets/references/il2-flight.jpg) is useful for upper surfaces but shows a different fit.

![Look down into the rear station. The gunner is hidden here to expose the padded pilot-style back and headrest.](details/il2.webp)

*Look down into the rear station. The gunner is hidden here to expose the padded pilot-style back and headrest.*

## Findings

### P2 · The rear gunner has a second pilot’s chair

**Confirmed.** An elevated view into the cut-back hood shows an upholstered back and headrest behind the gunner. The [station loop](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L529) turns the second [seat assembly](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/instruments.ts#L11) through 180°. It still builds the [rigid fluted back](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/seat.ts#L116) and headrest. In the exported model the rear seat frame spans 523 mm vertically and the padded headrest is 208 mm wide. The [Ilyushin design bureau history](https://ru.djvu.online/file/pBrkIpF6GElhd) describes the gunner sitting on a transverse canvas strap. The [1943 type summary](https://il2sturmovik.com/museum/sturmoviks/il-2-mod1943/) distinguishes that seat from the armour behind the station.

Give this gunner a suspended canvas seat with anchors at the sides. Preserve the pilot’s chair and model the fixed partitions independently. Check the empty station from high aft, then restore the gunner and inspect fabric contact, boot support and hand contact with the rear mount.

### P2 · The pilot has parts of two incompatible sight installations

**Likely.** The [cowling carries three white arcs and a post](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L501). The [panel call](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L540) also creates a [reflector unit](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/instruments.ts#L78) with a 100 mm wide separate glass. The windscreen lacks a sight grid. The [1943 technical description, figure 26](https://ru.djvu.online/file/GuaFrnV4ALCxU) describes the VV-1 with a post and a reticle applied directly to the windscreen. The [equipment history](https://airpages.ru/ru/il2kon.shtml) dates the shift from the PBP-1b to the second half of 1942 and describes four white lines.

Use a VV-1 for this 1943 interpretation unless a cockpit photograph establishes an earlier fit. Remove the separate reflector for this aircraft, put the reticle on the windscreen and verify the number of cowl lines against the chosen photograph before adding one. Compare the pilot’s eye view and an oblique view through the screen.

### P2 · The landing-light reflector has no bracket and points straight ahead

**Confirmed.** The [FS-155 installation in the 1943 technical description, book 2, figure 82](https://djvu.online/file/OyJNN47SUSuMu) shows the spherical clamps, bracket and adjustment screws. The text gives an approximate setting of 10–13° to port and 3–4° down relative to the aircraft axis. The [model reflector](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L428) and bulb share a constant centre in height and span, so the optical axis is parallel to the fuselage. Together they are disconnected from the rest of the aircraft. Their nearest neighbouring surface is the glazing, 13.3 mm away.

Keep the [rounded window](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L288). Fit a mounting ring supported from inside the wing, tilt the assembly and verify clearance around the rim. Check from straight ahead and on the offset beam axis. Locate the lower service hatch and neighbouring bulb-access hatch from the rib drawing before changing the [underside paint](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/vvs.ts#L255).

### P3 · Both main tyres are too narrow

**Confirmed.** The [main wheel torus](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L224) has an 814 mm outer diameter and 196 mm nominal width. Its exported width is about 193 mm. The [Il-2 undercarriage description](https://airpages.ru/ru/il2kon.shtml) gives a width of 260 mm for both early and late main wheels. The [tail tyre](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L246) is 420 × 122 mm, also narrow relative to the 400 × 150 mm two-seat specification.

Reshape the cross-sections independently of diameter. Compare the width of exposed tread from directly below and check the tail fork in rear view. Confirm the production batch before choosing between the published main wheel diameters.

### P3 · The empty rails run unusually far aft for the RS-82 fit

**Check.** The [four rails](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L418) each have a 1,208 mm top flange and a 1,190 mm lower strip. [Shirokorad’s armament history, launcher discussion after figure 82](https://ru.djvu.online/file/qGnkT1EwD5bHA) gives 1,007 mm overall for the RS-82 launcher and 835 mm for the guide. The reference discusses an eight-guide installation, so it does not settle the hardware used on this four-rail aircraft.

Identify the particular rail in a dated lower-quarter view before shortening anything. Compare the two end positions against the wing chord with rails empty, then with the [optional stores](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ilyushin.ts#L101) present.

## Keep or verify

In the exported pose the pilot’s helmet clears the glazing by about 75 mm and the gunner’s by 66 mm. The 14.60 m span, straight planform, short gunner hood, rounded port landing-light recess and forward-pointing arrows on both sides agree with the intended interpretation. [Tessitori’s photographs and reconstruction near Belgorod](https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-early1943.htm) are the best comparison for the airframe. Keep the exact assignment and sortie illustrative.
