# Hawker Hurricane Mk I

[Fleet index](README.md) · [Photo sources](photographs.md#hurricane) · [Open the published viewer](https://vip32.github.io/3diorama/#hurricane)

P2902, DX-R, No. 245 Squadron. [The service record](https://www.airhistory.org.uk/Hurricane/p006.html) and [IWM’s exhibition guide](https://www.iwm.org.uk/sites/default/files/files/2024-12/SCRAMBLE_exhibition_guide_final.pdf#page=5) identify Kenneth McGlashan’s Hurricane on 31 May 1940. The viewer shows the aircraft before the forced landing.

![Compare the crescent of each tyre with the diagonal door edge. Both follow the same continuous wing skin.](details/hurricane.webp)

*Compare the crescent of each tyre with the diagonal door edge. Both follow the same continuous wing skin.*

## Findings

### P2 · Both retracted main wheels and doors are painted on solid wings

**Confirmed.** Compare the [in-flight underside of P2902](../../assets/references/hurricane-underside.jpg) with the model from directly below and then at a shallow angle. The dark segment inboard of each diagonal door is exposed tyre. The [wing mesh](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricane.ts#L89) accommodates the light openings but runs straight across both wheel bays. The [wheels, hubs, fasteners and doors](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricanePaint.ts#L210) are concentric discs and a filled path on that skin. They do not change depth with the viewing angle. The [RAF Museum’s Dunlop AH2061 entry](https://assets.rafmuseum.org.uk/app/uploads/2025/06/30100549/V3-Wheels-Tyres-for-Transfer-List-Low-Res.pdf#page=22) identifies a 7.50-10 main tyre for the Mk I.

Cut the openings, recess the tyre and hub into the centre section and fit the angled leg cover with a distinct lip. The [Spitfire wheel builder](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/wing.ts#L183) demonstrates the technique. Retain the Hurricane’s own inboard retraction, door shape and split underside finish. Check that the door masks the wheel differently in vertical and oblique views and clears the central intake.

### P3 · The radiator grilles lack mounts

**Confirmed.** The [radiator matrix](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricane.ts#L384) is centred at 3.560 m and is 111 mm deep. The [19 rear bars](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricane.ts#L389) sit at 3.630 m, beyond the aft face. Each 325 mm bar is a separate disconnected object in the exported model. The outermost one has **14.6 mm** of clearance to the nearest other surface. The front grid and circular cooler also form a detached group. [The Mk I radiator assembly reference](https://www.valiant-wings.co.uk/hawker-hurricane-mk-i-829-p.asp) distinguishes both matrix faces from the shutter and its internal support bars.

Seat both grids in a perimeter channel or against the corresponding matrix faces. Keep the centre cooler distinct and the exit path clear. Inspect through the intake and from low aft through the shutter. Repeat the surface-distance check on the outer and central bars.

### P3 · A small starboard cowl fitting is absent

**Check.** In [Alan Wilson’s starboard photograph of P2902](../../assets/references/hurricane-p2902.jpg), look above the rearmost exhaust outlet, just forward of the vertical joint. A short raised fitting catches the light there. The [Merlin cowl builder](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricane.ts#L304) models the much larger forward rocker blister and the low oval below the exhaust. Neither accounts for this upper rear feature.

Match the photograph using the panel joint, stack ends and spinner backplate. Identify the fitting in a dated Gloster-built Merlin III view or a parts drawing before adding it. The restoration photograph establishes the discrepancy but leaves the 1940 fit unresolved. Avoid automatically duplicating it on the port side.

### P3 · Fin and rudder inspection markings are missing

**Likely.** The [starboard photograph](../../assets/references/hurricane-p2902.jpg) shows small light squares just above the tailplane on each side of the fin-to-rudder hinge. The [fin paint](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/hurricanePaint.ts#L407) stops at ribs, hinge marks and a tab outline. The [1969 Aircam stencil drawing](https://www.gruppofalchi.com/files/1969-AircamAviation_BattleOfBritain.pdf#page=19) and [Mk I stencil layout](https://d37tikmwcb2tc.cloudfront.net/plastic_models/file_attachment/7099.pdf#page=16) show the small W/T boxes and companion markings used on the type.

Check each face independently against a period close-up. Add only confirmed boxes, allowing for overpainting by the full-height flash. Keep unreadable codes approximate. Inspect from above the starboard elevator and check that none of the squares straddles the hinge.

### P3 · The pilot still wears a later-pattern life jacket

**Confirmed.** This is a known approximation. The [reconstruction note](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/README.md#L545) records the substitution. The [shared harness and padded stole](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/flightSuit.ts#L188) give the 1940 pilot the same arrangement as the later RAF subject. The [Canadian Warplane Heritage Museum’s 1932-pattern example](https://archive.warplane.com/omeka/s/archive/item/20210) and a [photographed 1940 British vest](https://www.rafmilitaria.com/single-post/raf-1932-pattern-mae-west-life-jacket-1940-battle-of-france-britain) provide pattern and fastening references. Colour alone is inconclusive.

Give McGlashan a 1932-pattern waistcoat with its correct closure, inflation tube and cloth beneath the webbing. Leave the Spitfire kit separate. Check the straps in the portrait and through the hood, retaining the existing [Type B zipped earphone covers](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/flyingHelmet.ts#L229).

## Keep or verify

The 12.192 m span and 9.576 m length agree with the [Mk I three-view](https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_3-view.svg). The pilot’s helmet clears the hood by about 61 mm in the exported pose. Keep the Rotol interpretation, forward R on both sides, fabric stringers, centreline amber lamp and Night port / white starboard split. The [marking chronology](https://www.dingeraviation.net/articles/blackandwhite.htm) places the yellow outline on the black wing after this flight. The [May 1940 N2319 photograph](../../assets/references/hurricane-lille.jpg) is useful for fabric relief and has a different identity.
