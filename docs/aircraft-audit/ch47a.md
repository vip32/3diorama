# Boeing Vertol CH-47A Chinook

[Fleet index](README.md) · [Photo sources](photographs.md#ch47a) · [Open the published viewer](https://vip32.github.io/3diorama/#ch47a)

Fire Support Base Coral, May 1968. [Keith Foster’s photograph P01770.007](https://www.awm.gov.au/collection/C270405) establishes the delivery and the relative arrangement of the loads. The airframe subtype, markings, crew, rigging and equipment remain interpretations. Compare the original fit with the gun facing forward.

![From behind and below, trace the carriage into the cradle above the wheels. The closest surfaces still have a 31.6 mm gap.](details/ch47a.webp)

*From behind and below, trace the carriage into the cradle above the wheels. The closest surfaces still have a 31.6 mm gap.*

## Findings

### P2 · The suspended howitzer has a detached upper assembly

**Confirmed.** A 2.734 m long group including the tube, cradle and breech is separated from the connected carriage by 31.6 mm at the closest point in the export. The [carriage cheeks and trunnions](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aCargo.ts#L147) stop short of the [upper assembly](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aCargo.ts#L186). A separate upright beside the breech also lacks a visible support.

Inspect from low aft level with the wheel centres, then look across the narrow space inside the shield. Use the [Australian War Memorial’s preserved M2A2](https://www.awm.gov.au/collection/REL26769) to identify the supports and their bearing surfaces. Check both sides in a close photograph after connecting the parts.

### P2 · Ammunition hangs high relative to the photographed delivery

**Likely.** In Foster’s 640 px wide image the lower fuselage under the hook is around image row 255, the wheel centres near 302 and the bottom of the net near 394. The lower interval is roughly twice the upper one. In the model the [hook bearing](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aUndercarriage.ts#L212) is at 0.245 m, the [wheel axle](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aCargo.ts#L289) at −3.59 m and the net bottom near −8.31 m before the root offset. Even starting at the bearing gives a ratio of only 4.72 / 3.835 ≈ 1.23. Starting at the belly reduces it further.

Match the low front-quarter camera, wheel diameter and fuselage slope. Compare the relative drops and allow for sling angle and perspective. The photograph cannot establish a unique cable length. If the discrepancy holds, revise the [lower line and net placement](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aCargo.ts#L301) together and recheck framing.

### P2 · The overhead switch panel floats below the flight deck roof

**Confirmed.** The [overhead assembly](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aPanel.ts#L206) spans about 712 mm. Its nearest triangle is 55 mm from the connected cockpit structure. There is no intervening mount. The gap is easiest to see from the side looking up between the pilots.

Compare the overhead installation with the [Army operator’s manual, flight control panel and cockpit figures](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf). Carry the enclosure or attachment rails into the roof liner and inspect from both seats. Keep the switch faces accessible and clear of the escape glazing.

### P2 · The forward pylon carries two pitot probes

**Likely.** [Figure 2-1](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=13) and [paragraph 2-102](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=46) describe one pitot tube above the cockpit, two static ports and four yaw ports. The [pylon loop](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aPowerplant.ts#L194) builds two projecting probes at ±0.577 m plus the four small yaw fittings.

Find a head-on view of an early A before choosing a mounting side or centreline. Retain the distinct yaw ports. The operator’s manual is for the correct series but postdates Coral.

### P3 · Each side tank shows three identical filler caps

**Likely.** The [tank texture](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aPaint.ts#L93) repeats three red slotted discs, surrounds and stains. With the [tank mapping](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47aCabin.ts#L271), these are at stations 4.46, 8.18 and 11.18 m on each side. The Army describes [one filler per tank](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=82) with a [grounding jack above it](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=84). The [servicing diagram](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=87) also shows one per side.

Identify the correct filler and the remaining inspection covers on a period broadside. Differentiate their fasteners, colour and staining. Look for the grounding point and low drains separately.

### P3 · Sling angle follows aircraft bank exactly

**Confirmed** behaviour, conditional visual issue. The [load belongs to the aircraft root](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/ch47a.ts#L22). The [bank control rotates that hierarchy](https://github.com/vip32/3diorama/blob/17af7392af9e97e708cf6cbdb80111d6da00241f/src/scene.ts#L1224). In a still composed as a hover, a 30° roll moves the net about 4.3 m sideways relative to the hook. A swinging load or coordinated turn could justify an angle, but the photographer cannot choose it independently.

Compare a level view with a banked one against a vertical landmark. If a level hanging option is added, pivot the complete load at the actual hook and check every sling fit and empty hook. No dynamics are required.

## Keep or verify

The pointed aft pylon, six wheels, central hook, absence of later belly strakes and tandem rotors are valuable A-series cues. The 15.545 m body length and 18.015 m rotor diameter agree closely with [Army figure 2-2](https://www.chinook-helicopter.com/Publications/CH-47A_Operators_Manual/TM_55-1520-209-10_9_January_1979.pdf#page=15). Use the [1963 familiarization manual](https://www.chinook-helicopter.com/model_comparison/CH-47A_Systems_Familiarization_Manual_1963.pdf) for earlier equipment. Avoid inferring a serial from the checkerboard alone.
