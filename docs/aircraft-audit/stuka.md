# Junkers Ju 87 D-3 Stuka

[Fleet index](README.md) · [Photo sources](photographs.md#stuka) · [Open the published viewer](https://vip32.github.io/3diorama/#stuka)

Short-wing winter interpretation, Stalingrad, 1942–43. Focus on the fixed undercarriage, dive brakes, tandem glazing and underside. The airborne bomb in the original fit is intentionally detached.

![Sight along the dive brake above the wheel fairing. Follow the gaps between the three long strips to the inboard ends.](details/stuka.webp)

*Sight along the dive brake above the wheel fairing. Follow the gaps between the three long strips to the inboard ends.*

## Findings

### P2 · Four long dive-brake slats have no attachment

**Confirmed.** Each [brake](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L324) has three parallel strips 77 mm wide, spaced 98 mm centre to centre. All three [support rods](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L333) land on the middle one. The fore and aft strips stand apart by 21 mm with no connecting rib. Each of the four disconnected assemblies spans about 2.045 m in the exported model.

Use the [D-series underside drawing](https://www.passionair1940.fr/Forces%20en%20presences/Forces%20Axes/Allemagne/JU87/Photos/ju87d2_3v.jpg) and [D-3 equipment description](https://il2sturmovik.com/museum/sturmoviks/ju-87-d-3/) to check the fence and attachment stations. Add the common structure tying the slats to the supports. Sight along the strips from the wheel spats and verify a continuous attachment path from each strip to the wing.

### P2 · Both rear barrels pass through unbroken glazing

**Confirmed.** Rays along the two [rear barrel axes](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L431) intersect the exported [Perspex hood](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L483) at virtually identical stations, 5.885 m aft of the spinner and 55 mm either side of centre. There is no cut-out or mounting surround. In reflections, the glass crosses the installation.

Compare the [winter close-up](../../assets/references/ju87-winter.jpg) with the [D-5 handbook, figures 16–17](https://stephentaylorhistorian.com/wp-content/uploads/2020/04/ju-87d-5.pdf#page=25). The latter shows the paired aperture, framing and flexible chutes. Use it for shared hardware only. Verify the D-3 hood outline separately, open the glazing around the mount, and check from aft and from the gunner's shoulder with the crew hidden. The barrel axes should clear the remaining glass.

### P2 · Pilot's floor viewing window and cover are missing

**Confirmed.** The [pilot's floor](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L405) is a continuous black block over the closed [lower fuselage](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L75). There is no viewing panel, aperture or shutter outline. The [Royal Australian Air Force history, PDF page 53](https://airpower.airforce.gov.au/sites/default/files/2021-03/AP22-Masters-of-Air-Power.pdf#page=53) describes the floor window. The [D-3 reference](https://il2sturmovik.com/museum/sturmoviks/ju-87-d-3/) specifically identifies an opening cover.

Model one plausible still state with frame, glazing and cover, accounting for the path through the belly. Check between the pilot's boots and underneath with the centre bomb absent. An exposed window needs a clear sightline through both skins.

### P2 · Starboard wheel number reads backwards

**Confirmed.** Both spats reuse [one red 2](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/winter.ts#L311). The [fairing UVs](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L377) always increase with local X, including on the opposite face. The port outer numeral reads normally, the starboard one is mirrored and the same treatment repeats inside.

Separate the faces and make each intended numeral readable in its own profile. Check the inboard faces from below before retaining duplicate markings. The [winter photographs](https://www.gruppofalchi.com/files/1977-AircamAirwar_004_Luftwaffe_GroundAttack_1939-45.pdf#page=34) provide context for the finish. The particular number remains illustrative.

### P3 · Wheel spats have open noses and closed tyre intersections

**Confirmed.** The [spat loft](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L369) starts with a 102 × 142 mm section and ends at 26 × 40 mm. Neither end is capped. The same sweep encloses the bottom all the way around, so the tyres emerge through sheet metal. The front opening is conspicuous in a nose crop.

Match the fairing profile against the [D-series elevation](https://www.passionair1940.fr/Forces%20en%20presences/Forces%20Axes/Allemagne/JU87/Photos/ju87d2_3v.jpg). Round off the end sections and make a real rolled opening around each tyre. Inspect front, low rear and underside views against a bright background.

### P3 · Underside tail covers float below the stabiliser

**Confirmed.** The [oval covers](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L329) use a fixed thickness factor independent of their chordwise location on the [tapered surface](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/stuka.ts#L286). On the four innermost port covers, upward rays from their vertices find minimum clearances of 6.8, 5.5, 4.5 and 3.6 mm. The starboard row mirrors the same construction.

The [D-series underside view](https://www.passionair1940.fr/Forces%20en%20presences/Forces%20Axes/Allemagne/JU87/Photos/ju87d2_3v.jpg) shows five small cover outlines on each half. Verify the count against a close D-3 photograph before retaining all nine per side. Fit each retained rim to the actual airfoil and inspect the row along the tailplane with shallow side light.

## Keep or verify

The 13.80 m span, paired steps, braced tailplane, starboard pitot and port landing light agree with the [documented D-3 interpretation](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/README.md#L539). The [ski-equipped maintenance aircraft](../../assets/references/ju87-skis.jpg) helps locate the lamp. The individual code, serial, crew and release pose remain illustrative. Avoid transferring the D-5's long wing or its forward armament to this D-3.
