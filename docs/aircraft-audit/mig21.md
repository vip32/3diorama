# Mikoyan-Gurevich MiG-21PF Fishbed-D

[Fleet index](README.md) · [Photo sources](photographs.md#mig21) · [Open the published viewer](https://vip32.github.io/3diorama/#mig21)

VPAF 921st Fighter Regiment, 4228, 1966–67. Compared the exported airframe and original two-missile and tank fit with the landing photograph, a PF three-view and detail photographs.

![In profile the lower fin narrows at its attachment, then abruptly broadens into a rectangular plate. Compare with 4228 on approach.](details/mig21.webp)

*In profile the lower fin narrows at its attachment, then abruptly broadens into a rectangular plate. Compare with 4228 on approach.*

## Findings

### P1 · The ventral fin broadens into a rectangular slab

**Confirmed.** Compare the underside just behind the tank in profile and aft quarter with [Kaboldy’s PF side elevation](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg) and [4228 landing](../../assets/references/mig21-landing.jpg). The fin should taper rapidly from a long root to a short rounded lower end. The [station table](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21.ts#L33) describes just that, but its heights descend. The [interpolator](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/geometry.ts#L42) expects them to ascend.

![Exported lower fin and the six intended stations at the same scale, nose to the left.](details/mig21-fin.svg)

The measurements cover both faces of the exported fin at all 17 heights. At y = −0.540 m the chord is 0.64 m against the table’s 2.88 m. The bottom 14 rows all span x = 9.60–12.15 m. The lowest should span 10.05–10.20 m. These longitudinal stations are measured before the root translation. The comparison above joins the six tabulated sections with straight lines.

Reverse the table or use positive depths and test root, intermediate and tip chords. Give the fin its own texture coordinates while there. [Every row currently samples the same strip of rudder paint](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21.ts#L206).

### P2 · The leading edges cut through all four wing markings

**Confirmed.** In plan and underneath, the outboard ends of the yellow-bordered red bars disappear diagonally. The [upper](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Paint.ts#L257) and [lower](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Paint.ts#L266) insignia use the same coordinates. The [bar ends](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Paint.ts#L105) reach 3.245 m off centre, spanning x = 8.545–8.755 m there. The [wing](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21.ts#L11) only begins around x = 9.03 m at that span, allowing no skin under the end of the bar.

Move the artwork aft or inboard, or align it to the sweep using a dated overhead photograph. Test every transformed corner against both edges of the actual wing and inspect all four surfaces. The side photograph establishes the insignia design but cannot fix the wing position precisely.

### P2 · Nose number 4228 is too small and too near the intake

**Confirmed.** The [USAF photograph of 4228](https://commons.wikimedia.org/wiki/File:VPAF_MiG-21_landing_with_chute.jpg) is especially useful here. Measuring from intake lip to exhaust rim in each port view, the photograph gives a numeral group roughly 11% of that length, centred about 14% aft of the lip. The model gives about 7% and 10% respectively. The [generic type at station 2.2](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Paint.ts#L206) also loses the distinctive breaks in the red figures.

Trace the four digits from the photograph, register them against lip and sill, then check the mirrored texture projection on starboard. Use those percentages as photographic estimates. Only the port side is established by this view.

### P2 · The hood has an external divider and unfinished windscreen bars

**Likely.** The [PF drawing](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg) and [Hanoi aircraft 4324](../../assets/references/mig21-4324.jpg) show the long forward-hinged canopy. Compare the crown to the [external frame layout](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Details.ts#L114). A 34 mm hoop crosses the glass at x = 3.58–3.61 m. The two bars intended to frame the armour stop at x = 3.512 m, at least 68 mm short of that hoop measured along the aircraft. Their free ends are visible from above.

Separate the internal armoured pane and its supports from the outer hood. Verify the forward hinge against a PF with its canopy open before relocating the side fittings. Check the overhead view, sight line from the seat and low side reflection for any bars ending on clear glass.

### P2 · Main-wheel bulges and leg covers are missing at the wing roots

**Likely.** Compare the raised oblong fairings above and below the root on the [PF elevation](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg) and [PF walkaround](https://www.net-maquettes.com/pictures/mig-21pf-walkaround/). The [model’s fuselage stations](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Details.ts#L42) hold a smooth 0.63 m half-width through this area. The [lower wing](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/mig21Paint.ts#L259) substitutes three tank covers for the distinctive path of the retracted gear.

Map the wheel and strut separately. Build the blisters into both flanks and trace the closed doors across the inboard wing. Inspect both roots in low grazing light with the tank and missiles hidden. Confirm the blister outline on a PF before copying a later variant.

## Keep or verify

The single missile station per side, centre tank and absence of an internal gun agree with the [USAF museum’s PF record](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195970/mikoyan-gurevich-mig-21pf-fishbed-d/) and [RAF Museum description](https://www.rafmuseum.org.uk/midlands/exhibition-items/mikoyan-gurevich-mig-21pf/). Keep 4324’s victory stars off 4228. Its display finish and equipment need separate corroboration for wartime use.
