# 3Diorama — WW2 and the Vietnam War

**[Open 3Diorama](https://vip32.github.io/3diorama/)** in a browser with WebGL 2. This self-contained build includes all eleven aircraft generators, artwork, fonts and controls. For offline use, run `npm ci` and `npm run build` and open `dist/index.html` in your browser. The aircraft information links open external websites.

## Choose a model

3Diorama remembers the last collection you opened in this browser when local storage is available. The first visit opens **WW2**. Search text clears when you restart.

**WW2** contains the Il-2 Sturmovik, Ju 87 D-3 Stuka, Spitfire Mk IX, Hurricane Mk I, Bf 109 F-2, Fw 190 A-1 and P-51D Mustang. **Vietnam War** opens with the F-4C Phantom II on a bomb run over central Vietnam, followed by the MiG-21PF over North Vietnam, the F-5A Freedom Fighter near Biên Hòa and the A-1H Skyraider over the Gulf of Tonkin. Use the menu above the search box to switch collections and clear the search.

Pick a preview to load the 3D scene. Press **Backspace** or click the grid button at the top left of the viewer to return with your collection and search intact. **Backspace** also works in photo mode and with the HUD hidden.

Type a model name or manufacturer into **Search models** to filter as you type. For example, `IL 2` and `Il-2` both find the Sturmovik. Press **/** to focus search, **Enter** to open the first match, or **Esc** to clear the filter. Use **↓** to focus the first match and **←** or **→** to browse the results.

Direct model links select the corresponding collection automatically. Browser Back and Forward work between the collection and individual models.

| Aircraft                            | Scene                             | Identifier                                                |
| ----------------------------------- | --------------------------------- | --------------------------------------------------------- |
| Ilyushin Il-2 Sturmovik             | Tank battle near Kursk, July 1943 | [`#il2`](https://vip32.github.io/3diorama/#il2)           |
| Junkers Ju 87 D-3 Stuka             | Stalingrad, winter 1942–43        | [`#stuka`](https://vip32.github.io/3diorama/#stuka)       |
| Supermarine Spitfire Mk IX          | English Channel, 1943             | [`#spitfire`](https://vip32.github.io/3diorama/#spitfire) |
| Hawker Hurricane Mk I               | Dunkirk, 31 May 1940              | [`#hurricane`](https://vip32.github.io/3diorama/#hurricane) |
| McDonnell F-4C Phantom II           | Central Vietnam, 1966             | [`#f4`](https://vip32.github.io/3diorama/#f4)             |
| Mikoyan-Gurevich MiG-21PF Fishbed-D | North Vietnam, 1966–67            | [`#mig21`](https://vip32.github.io/3diorama/#mig21)       |
| Northrop F-5A Freedom Fighter       | Biên Hòa, 1968                   | [`#f5a`](https://vip32.github.io/3diorama/#f5a)           |
| Douglas A-1H Skyraider              | Gulf of Tonkin, October 1966      | [`#a1h`](https://vip32.github.io/3diorama/#a1h)           |
| Messerschmitt Bf 109 F-2            | Operation Barbarossa, summer 1941 | [`#bf109`](https://vip32.github.io/3diorama/#bf109)       |
| Focke-Wulf Fw 190 A-1               | Channel coast, August 1941        | [`#fw190`](https://vip32.github.io/3diorama/#fw190)       |
| North American P-51D Mustang        | North German plain, October 1944  | [`#p51`](https://vip32.github.io/3diorama/#p51)           |

Open the **ⓘ** beside the aircraft details and choose **Photos** to browse the [reference photographs](#reference-photographs). Select a thumbnail to change the photo. Click or tap the main image to enlarge it, then tap it again or press **Esc** to return. You can drag across a wide photo on a phone. The images and credits work offline. **View source** opens the archive record online.

With a tab focused, **←** and **→** switch tabs. Press **↓** to enter the gallery, then use **←** and **→** to browse the photographs. **↑** returns to the tabs.

Press **Tab** to hide the whole HUD. Press **Tab** again or **Esc** to restore it. This works from either mode, even with photo guides or aircraft information open. In photo mode the image expands within the selected crop. **Shift+Tab** still moves keyboard focus backwards.

## The control dock

Every control lives in one dock on the right, with five tabs: **Sky**, **Aircraft**, **Look**, **Photo** and **Tune**. Press **1** to **5** to switch tabs, or **H** or the dock button in the top bar to show and hide the dock. **Photo** belongs to photo mode, so it is dimmed in the diorama. Choosing it enters photo mode, and so does **4**. Choosing **Sky**, **Aircraft** or **Look** while in photo mode returns to the diorama. A gold dot beside a tab means something in it differs from the scene’s starting values.

- Click a value, such as `28%`, to type a number. **Enter** or clicking away applies it, and **Esc** cancels. Slider keys still work.
- A circular arrow appears beside any slider you change. Click it, or double-click the slider, to restore that one value. Each tab also has a **Reset** link for the whole tab.
- **Sky** has a sun-path scrubber. Drag the sun along the arc, or use **←** and **→** for five minutes and **Page Up** and **Page Down** for an hour. The chips jump to dawn, noon, golden hour and dusk.
- **Look** shows each film as a preview card, with the archive condition below.
- On a phone held upright the dock becomes a bottom sheet. Drag or tap the handle to cycle between peek, half and full height. A phone held sideways uses a narrower dock.
- In photo mode **Save photo** stays pinned at the bottom of the dock, beside a summary of the size, format and render mode.

The aircraft have separate settings for the current session. Switching resets the view to Formation and clears tap focus, retaining photo mode, aspect ratio, grid and output size. The **Dive angle** control sets the pitch of every aircraft except the Spitfire. The F-5A and A-1H carry their stores mounted. The released bombs on the Stuka and Phantom keep their positions relative to the aircraft as you adjust the pose. There is no timeline or flight simulation.

## Historical film

Open the **Look** tab in either mode and pick a card. **Off** keeps the original colours and is the default. Press **F** for the warm **Historical B&W** print or **C** for **Historical colour** with cool shadows and warm highlights. Press the same key again to return to Off. Both shortcuts work with the HUD hidden.

| Process               | What to look for                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Kodachrome · 1940s    | Fine grain, strong reds and deep blues. Try the P-51’s nose against its polished aluminium.                         |
| Orthochromatic B&W    | Little sensitivity to red. The Spitfire’s red roundel centres go dark and the blue sky lightens.                    |
| 16 mm gun camera      | Coarse grain, bright highlights, darker corners and directional blur. Try **Chase** with the optional **4:3** crop. |
| Wartime newsprint     | A diagonal screen of ink dots on warm paper. Zoom into the saved PNG to see the dots.                               |
| Ektachrome · 1960s    | Cooler shadows and strong greens in the Phantom’s river valley.                                                     |
| Aerial reconnaissance | A sharp monochrome photograph with a red-orange filter and reduced haze over the ground.                            |
| Colour infrared       | Crimson vegetation and dark water. Try the MiG-21 over the Red River or the F-4C over the jungle.                   |

Adjust **Archive condition** on the **Look** tab. It works independently with every process, including Off. At **Pristine** (0%) there is no ageing. Try **Preserved** (33%) for faint fading and dust, **Aged** (67%) for scratches and uneven colour, or **Deteriorated** (100%) for flaking emulsion and a light leak. Return the slider to zero for a fresh print.

Your chosen process and condition follow you across aircraft, camera views and scene presets. Neither changes the crop. Both Standard and Path traced PNGs include the effects. Filenames identify the process, with `Historical` and `Historical-Colour` retained for the original two prints.

## Choose a scene preset

Select the layers menu in the top bar to open **Scene presets**. Each aircraft has three compositions in both the diorama and photo modes.

Press **←** or **→** to cycle through Original and the three named presets. Use **Shift + ←** or **Shift + →** to switch aircraft within the current collection. Both shortcuts wrap around and work with the HUD hidden. When a slider or another menu has focus, its arrow keys still adjust that control.

| Aircraft   | Profile        | Chase                | Third view                      |
| ---------- | -------------- | -------------------- | ------------------------------- |
| Il-2       | First light    | Attack run           | Storm front · Head-on           |
| Stuka      | Frozen Volga   | Bomb release         | Winter dusk · Head-on           |
| Spitfire   | Dawn patrol    | Cloud tops           | Last light · Underside          |
| Hurricane  | Patrol from Hawkinge | Over the beach | Recognition colours · Underside |
| Phantom II | River crossing | Into the valley      | Monsoon break · Head-on         |
| MiG-21PF   | Red River      | Through the overcast | Turning in · Underside          |
| F-5A       | Rice paddies   | Along the Đồng Nai   | Underwing load · Underside      |
| A-1H       | Off Intrepid   | Evening patrol       | Over the gulf · Head-on         |
| Bf 109 F-2 | Over the Dvina | Afternoon sweep      | Breaking away · Underside       |
| Fw 190 A-1 | Channel patrol | Morning scramble     | Bouncing the Circus · Underside |
| P-51D      | Hurry home     | Escorting Sugah      | Bouncing the 109s · Underside   |

Use the gold shuffle button or choose **Random scene** from the menu to generate a new shot of the current aircraft. Each shuffle varies the camera direction, light, weather, visibility, bank and camera settings. All aircraft except the Spitfire also vary their dive angle. The film style, photo crop, grid and output size stay as you set them.

Orbit or adjust the shot to turn it into a **Custom scene**. Hover over the layers icon to see the current scene. Choose **Original scene** to restore the aircraft’s starting composition and conditions. Scene choices leave the saved project defaults untouched.

## Explore the scene

A small indicator shows scenery loading, aircraft assembly and rendering. It clears when the first frame is ready. During photo export, **Save photo** shows the rendering and PNG encoding stages. Both indicators respect the browser’s reduced-motion preference.

Press **?** or click the keyboard button in the top bar for the keyboard and mouse controls. The guide covers the collection, viewer, scenes, film, photo mode, reference photos and, when enabled, live tuning. The shortcut also works with the HUD hidden. Press **?** again or **Esc** to close the guide. While typing in the search box, **?** stays part of your query.

Drag to orbit, scroll or press **+** and **−** to zoom, and right-drag to pan. On a touchscreen use a one-finger drag or a two-finger pinch and drag. Outside photo mode, the crosshair button or **R** restores the camera. **H** toggles the control dock. On narrow screens it starts closed.

Most dioramas open in the afternoon. The Bf 109 starts in mid-morning. On the **Sky** tab, select Clear, Fair, Overcast or Storm. Drag the sun along its arc to set the time from 04:30 to 21:00, then adjust cloud level and visibility. **Aircraft** holds bank and dive. Sun rotation changes the compass direction of the sun independently of its elevation. The Vietnam, Belarus, Pas-de-Calais and Weser panoramas turn with it, so their painted shadows follow the light. Try moving it from +134° to 0° while watching the highlights on the wings. The direct light responds while you drag. Reflected light is refined on release. The **Reset** link on each tab restores only the controls you changed there to their values before your edits. It keeps your framing, photo settings, film and any later changes from Live tuning. It works the same way inside Photo mode. Selecting another aircraft, preset or random scene starts a fresh set of edits.

**Panel relief** changes how the airframe catches light. In Formation, zoom in on the Mustang behind the canopy and rotate the sun. At 0% you see the engraved joints and ordinary finish. At 100% the metal bows between frames, fasteners dimple the skin, and removable covers sit a little proud or recessed. Increase it toward 200% to inspect wear. The [surface profiles](src/skin.ts) alter normals and polish, leaving silhouettes and markings in place. The GLBs include the stock surface normals and roughness.

**Motion blur** tracks the aircraft through a simulated exposure. After you stop orbiting, the near clouds and ground move across the frame a little as the samples build up. Look down over Kursk and compare 1/100 s with 1/1250 s. The aircraft stays sharp and the horizon hardly moves. The shutter also sets the sweep of the propeller blades on the seven WW2 aircraft and the A-1H, assuming 1,800 rpm. Turn motion blur off to see the solid blades. Exposure in EV and depth of field are independent.

**Exhaust shimmer** controls the distortion behind the engines from 0% to 200%. Try **Chase** on the Phantom, F-5A or MiG-21 in Clear weather. Watch a road or river bend behind the jet as you change the slider. Let the view settle after moving the camera. The piston engines produce much shorter trails beside the cowling.

**Surface water** appears in Overcast and Storm. Try Storm on the Mustang. In **Formation**, zoom in on the wing root below the C5 marking. Watch the beads catch the light and look for thin trails running aft across the wing and fuselage. Choose **Pilot** to inspect the canopy. With Motion blur on, compare 1/100 s and 1/2000 s to see how far the larger drops slide during an exposure. Set Surface water to 0% to keep the same sky with dry surfaces. Clear and Fair are always dry.

## Take a photograph

Press **P** or choose the **Photo** tab to enter **Photo mode**. Compose the shot with orbit, pan and zoom, or choose **Formation**, **Cockpit**, **Instruments**, **Pilot**, **Profile**, **Head-on**, **Chase** or **Underside** under **Viewpoint** on the **Photo** tab. Each view sets a starting angle, distance and focal length. Full-aircraft views check the projected silhouette against the current crop and bank, allowing room for the wingtips. Manual zoom can still crop the aircraft. Orbiting switches to Free orbit. Choose a crop and use the optional grid.

The **Reset** link on the **Photo** tab, or **R**, restores exposure, aperture and archive condition to their values before your photo edits, clears tap focus, turns off the grid and restores Standard rendering, ACES and 4K. Your view, orbit, pan, zoom, aspect ratio and focal length stay exactly as framed. Sky, film selection and live tuning settings are preserved. Selecting a scene or aircraft starts a new set of photo edits.

Choose **Instruments** to look over the pilot’s hands at the dials. On the Phantom, **Rear instruments** moves you to the radar operator’s seat. The camera follows the aircraft’s bank. A taller crop includes more of the windscreen. Tap a gauge to focus on its glass.

Choose **Pilot** for a close portrait. Click or tap the helmet, visor or shoulder to focus through the glass. Choose **Cockpit** to see the whole canopy and the second seat on tandem aircraft. A gold circle marks the focus point briefly. The focus stays on that part of the aircraft as you orbit and bank. **Reset focus** returns to the orbit centre. A higher f-number brings more of the airframe into focus. Exposure is controlled independently in EV. For a low sun over the clouds, try Fair around 19:35 with Sun rotation at 0° and orbit a little toward the port side.

The **Photo** tab holds everything for the shot: Frame, Viewpoint, Lens & exposure, Resolution and Render. **Save photo** stays pinned below the tabs and downloads a PNG with no interface or grid. The HD, QHD and 4K settings use 1920, 2560 and 3840 pixels on the long edge. Your Sky, Aircraft and Look choices carry into the photo. Press **Esc** to back out.

**Render** defaults to **Standard**. With hardware WebGL 2 and floating-point colour buffers, **Path traced** starts at HD. Choose 4K after switching render modes. The button shows the sample count and elapsed time. Click it again or press **Esc** to cancel. Returning to the collection or switching aircraft also cancels a pending download. You can compare **AgX** with **ACES** using **Tone** on the **Look** tab.

The [WebGL path tracer](src/pathtrace.ts) builds an acceleration structure for visible opaque geometry in a worker embedded in the offline HTML. It rasterises the first surface with full-resolution paint and panel maps, then traces sunlight, sky light and up to two further surface bounces. Reflections can include parts outside the frame. A depth, paint and normal filter reduces noise in indirect light. Very bright glints may retain noise.

The two modes can differ in brightness, especially on bare metal. Standard uses fill and rim lights and a separate enamel highlight. Path traced folds the enamel into one reflection lobe. Secondary hits use a compact material atlas and interpolated mesh normals, so fine dimples are strongest on surfaces seen directly. Transparent parts, canopy optics and propeller sweep use the shared optical passes and are absent from secondary rays.

On desktop hardware, Standard targets 128 samples at HD and 64 at 4K. Path traced uses 96 and 48 respectively. After 60 seconds for Standard or four minutes for Path traced, sampling finishes on the next complete pair. Preparing the scene and encoding the PNG take additional time. The tracer tiles the ray calculations but still allocates full-size surface buffers.

- [Phantom over the valley](photos/F-4C-Phantom-II.png) was captured at 3840 × 2160. Compare [historical colour](photos/F-4C-Phantom-II-Historical-Colour.png) and [B&W](photos/F-4C-Phantom-II-Historical.png).
- [Kursk in July](photos/Il-2.png) was captured at 3840 × 2160.
- Compare the Il-2 in [historical colour](photos/Il-2-Historical-Colour.png) and [B&W](photos/Il-2-Historical.png) at 3840 × 2160.
- [Winter Stalingrad](photos/Ju-87-D-3.png) was captured at 3840 × 2160.
- Compare the Stuka in [historical colour](photos/Ju-87-D-3-Historical-Colour.png) and [B&W](photos/Ju-87-D-3-Historical.png) at 3840 × 2160.
- [Evening over the Channel](photos/Spitfire-Mk-IX.png) was captured at 3840 × 2160.
- Compare the Spitfire in [historical colour](photos/Spitfire-Mk-IX-Historical-Colour.png) and [B&W](photos/Spitfire-Mk-IX-Historical.png) at 3840 × 2160.
- [Storm front](photos/Storm.png) was captured at 1536 × 1920.
- [Under the wing](photos/Underside.png) was captured at 2560 × 1440.
- [Chase view](photos/Chase.png) was captured at 2560 × 1440.

## Tune a scene

Live tuning is always available in the fifth **Tune** tab. Choose it, or press **D** or **5**, and press **D** or **Esc** to go back. In local development, run `npm run dev` and the project-writing tools are also on. The groups cover atmosphere, clouds, lighting, shadows, aircraft, weathering, camera, film and colour, orbit controls and calibration. Changes appear immediately. **Tab** hides the entire HUD, including the comparison.

- Open **Calibration** and enable **Grey & chrome** to compare an 18% grey sphere and a polished metal sphere with the landscape. The spheres stay out of PNGs and saved settings. On browsers that support GPU timer queries, the section shows the latest GPU time for each pass. Cached passes can take nearly zero time.
- **Before** uses the settings from when you opened the panel. **Set before** saves the current settings for comparison. **After** shows your live edits.
- **Split** shows both looks through one camera. Drag the divider or use the slider. Orbit, zoom, pan, focal length, focus, crop and aircraft pose stay aligned on both sides, even when you resize the window. Selecting an aircraft, a scene preset or **Random** starts a fresh comparison for that scene. Both sides use a single full-size preview so the comparison stays consistent. Return to **After** for progressive refinement. PNG exports always use **After**.
- **Export JSON** saves the current aircraft's settings. **Import JSON** validates the whole preset before applying it. Select the matching aircraft first. Camera position, focus point, crop and PNG size stay under the viewer's control.
- **Reset** in the tuning header restores all controls for the current aircraft. It uses saved project defaults when available and factory settings otherwise. Open a modified section and click its circular arrow to reset only that section. With a saved lock, **Factory defaults** lets you try the original values. These actions leave the project file untouched.
- **Lock to project** writes the current values to [src/project-defaults.json](src/project-defaults.json) on the local Vite server. **Update lock** replaces them and **Unlock** removes the entry and restores factory settings. Other aircraft keep their own defaults. An explicit film selection still follows you between aircraft.

Only locked values carry over into a fresh session or a production build. Review the JSON change and commit it with the project when you want to share a look. On GitHub Pages and in the offline HTML file, use JSON export to keep your edits. Project locking is available only on the local Vite development server.

### Tune weathering

Open the **Tune** tab (**D**) and expand **Weathering**. Each slider runs from 0% to 200%. At 100% the aircraft keeps its original finish. **Overall strength** multiplies the effects below. Set it to zero to see clean paint with the camouflage, insignia, fasteners and panel lines intact. Your individual settings stay in place.

- **Exhaust soot** adjusts carbon and ash from the engine, including the streaks that reach the wing roots on the Stuka and Il-2 and the heat shields behind the Phantom’s twin nozzles.
- **Gun residue** adjusts the smudges on and behind gun openings and fairings. The Hurricane carries intact red gun patches with light residue around them. The F-5A has two cannon ports above the nose and the Skyraider has two on each wing. The F-4C carries no gun pod and the MiG-21PF has no cannon, so both omit this control.
- **Panel relief** also appears on the **Aircraft** tab. Overall strength affects this slider as well.
- **Paint wear** controls chipped edges, scratches and patches of oxidised paint.
- **Walkway wear** adjusts scuffs and dust where the crew steps onto the wing.
- **Oil & grime** controls streaks around access panels, outlets and wheel wells.

For a close comparison, zoom in on a wing root, click **Set before**, choose **Split** and change one slider. Use the circular arrow beside **Weathering** to restore this aircraft’s finish without changing the view or lighting. The sliders affect the viewer and PNG photos. The standalone GLBs use the stock finish.

### Tune shadows

Open **Shadows** and enable **Shadows only** to inspect the opaque surfaces without paint, glass or film. White indicates full visibility, and darker grey indicates more occlusion or less direct sunlight. **Split** compares both masks through the same camera. Leave the Tune tab or hide the HUD to see the regular image. This diagnostic stays out of JSON, project defaults and PNG photos.

- **Shadow strength** and **Shadow softness** control the shadows cast by the aircraft. **Weather coupling** softens and lightens them under cloud cover. As the view refines, the sun is sampled across a disc with a minimum radius of 0.27°. The softness control widens that disc. Shadows stay sharp near a contact point and soften with distance. Close views concentrate the available shadow pixels on visible parts of the aircraft. Turn it off to keep your manual settings as the sky changes.
- **Ambient occlusion** adjusts how much indirect light reaches recesses such as the wing roots, cockpit and exhausts. Set it to zero to disable the baked shading.
- **Contact shading** adds fine shadows where nearby surfaces meet. To see the difference, use **Cockpit**, open **Shadows** and compare 0% with 100% around the seat, canopy rails and fasteners. Only surfaces visible in the current view contribute. This control is independent of baked occlusion.
- **Cloud shadows** vary the direct sunlight across the airframe. Use Fair, Overcast or Storm with cloud level and density above zero. The pattern follows the sun and cloud scale as you change the scene.
- **Shadow colour** tints the light in shaded areas. Neutral white removes the tint. Check this in the normal colour view.
- **Resolution** sets the size of the shadow map. Auto uses 2048 pixels per side on hardware and 1024 on software. Manual choices run from 512 to 4096, subject to device limits. **Shadow bias** fine-tunes the depth offset. Try a slightly more negative value for speckles or move it back toward zero if shadows separate from surfaces.

## Regenerate

Use a recent Node.js release (tested with Node 26). From this directory run the following.

```sh
npm ci
npm run dev
```

- `npm run build` type-checks the code and bundles the viewer into one HTML file.
- `node --import tsx tools/plates.ts` measures the terrain panoramas and rewrites [the plate profiles](src/plateLooks.ts).
- `node --import tsx tools/terrain.ts` fits the [terrain reconstruction filters](tools/terrainFilters.ts) to the bundled landscapes and writes [the weights](assets/terrain.bin). The viewer uses the saved weights offline. The tests reserve the Weser and Volga images for validation.
- `npm run clouds` regenerates the seamless 128³ density texture in `assets/billows.bin` from four scales of cellular noise.
- `npm run model` generates [the Il-2](models/Il-2.glb), [the Stuka](models/Ju-87-D-3.glb), [the Spitfire](models/Spitfire-Mk-IX.glb), [the Hurricane](models/Hurricane-Mk-I.glb), [the Phantom II](models/F-4C-Phantom-II.glb), [the MiG-21PF](models/MiG-21PF-Fishbed-D.glb), [the F-5A](models/F-5A-Freedom-Fighter.glb), [the Skyraider](models/A-1H-Skyraider.glb), [the Bf 109 F-2](models/Bf-109-F-2.glb), [the Fw 190 A-1](models/Fw-190-A-1.glb) and [the P-51D](models/P-51D-15-NA.glb). Rebuild one with `npm run model -- <id>` using `il2`, `stuka`, `spitfire`, `hurricane`, `f4`, `mig21`, `f5a`, `a1h`, `bf109`, `fw190` or `p51`. It traces 40 rays per vertex to bake indirect shadowing, checks nominal dimensions and runs the Khronos glTF validator.
- `npm test` checks the cockpit fittings, instrument maps, pilot poses and materials, scene variations, preset validation, the local project writer and the contents of the production build.
- `npm run check` runs the tests and model generator, then builds the viewer. Run it after any geometry change because occlusion data follows the order of the mesh vertices. The cloud and occlusion data are included. `npm run preview` serves the production build.

The browser and exporter share the same TypeScript geometry and procedural paint generators. Each GLB is in metres with Y up, the nose along negative X and the port wing along positive Z. Each contains the unbanked aircraft and crew. The WW2 models and Skyraider include solid propellers. The Skyraider has separate port and starboard bomb, rack and tank groups. The F-5A names its fuel tanks, napalm canisters and inboard bomb bodies separately. On the Hurricane, the `Propeller` group contains the three Rotol blades. The separate `Spinner` remains in place when you hide them. In a model editor you can hide the Stuka’s `Released bomb` group, any of the Phantom’s four `M117 · released` groups or the MiG-21’s centreline `PTB-490` tank. Embedded colour, metalness, roughness and normal maps describe the paint, fasteners, wear and exposed metal. The viewer derives bump shading from the original height channel and adds environment lighting, canopy reflections, cast shadows and the shutter effect. Use the HTML viewer for weather, atmosphere, camera optics and photo exports.

Rendering is on demand. The browser uses fewer pixels and fewer cloud samples while the camera or controls are moving, then resolves the still at higher quality. PNG captures use a separate quality setting for the cloud pass. A hardware-accelerated browser gives the smoothest controls. A 4K print can take tens of seconds on software WebGL. Use HD on memory-limited devices.

## Publishing

Each push to `main` starts the [GitHub Pages workflow](https://github.com/vip32/3diorama/actions/workflows/pages.yml). It installs the locked dependencies on Node.js 26, type-checks the project, builds the standalone viewer and publishes `dist/`. The last successful deployment stays live if the build fails. To republish the same commit, select **Run workflow** on `main` in GitHub Actions.

For aircraft geometry changes, run `npm run model -- <id>` locally and commit the regenerated occlusion data and GLB with the source changes. The workflow uses the checked-in assets. The photos and downloadable models remain in the repository.

## Adding another aircraft

Coding agents can follow the [add-model skill](.agents/skills/add-model/SKILL.md), which expands these steps into a full checklist with validation.

1. Create a model factory in `src/`. Use metres and the same axis conventions. The optics expect a mesh named `Perspex hood`. The portrait camera uses the seat origin of the `Pilot` group returned by [aviator](src/pilot.ts). The interior camera targets the centre of the `Instrument panel` group created by [dashboard](src/dashboard.ts). Propeller aircraft also need a `Spinner` mesh with `spinnerSides` segments and a `Propeller` group for the solid blades. Omit the `prop` field on a jet.
2. Add factory defaults to [src/settings.ts](src/settings.ts) and a record in [src/models.ts](src/models.ts) with a unique ID, filenames, factory, dimensions, metadata, optional propeller, cockpit, terrain, lighting defaults and eight standard camera presets. Place the reflection `probe` above the cockpit and set `wingSurface` to a representative upper wing height in model coordinates. A second forward-facing crew station can also supply a `rearInstruments` view with `Rear instrument panel` and `Backseater` groups. The selector, detail sheet, framing, PNG names and GLB builder use this catalogue. A new landscape or a different propulsion system needs corresponding renderer support.
3. Add three named compositions and any aircraft-specific random ranges in [src/variations.ts](src/variations.ts). Import at least one credited photo from `assets/references/` in [src/referencePhotos.ts](src/referencePhotos.ts) for the aircraft’s Photos tab.
4. Assign the model a `collection` key, such as `ww2`. For a new collection, add its key and display name to `collections` in [src/models.ts](src/models.ts). Save a landscape preview as `assets/collection/models/your-id.webp`. The collection uses the model’s name, maker, setting and era from the catalogue.
5. Run `npm run model -- your-id` and `npm run build`. The viewer embeds the binary geometry shading maps from `assets/`. Check the model in both modes and in portrait crops.

## Cockpits and aircrew

The [instrument builder](src/dashboard.ts) uses one layout for the engraved markings, raised bezels, recessed glass and switchgear. Each aircraft has its own layout, with separate panels for the two Phantom seats. The readings are fixed for the still scene. The interior camera leaves the forearms and gloves visible while hiding the rest of the near crew member. The exported models contain the complete crew.

[Seats](src/seat.ts) and [side consoles](src/consoleDetails.ts) share a coordinate system with the crew. The [canopy frames](src/canopy.ts) follow the glazing surface, with recessed rubber seals, slotted fasteners and chips along the painted edges. The **Paint wear** and **Grime** sliders affect the frames.

Examples from Photo mode include the [Spitfire panel](photos/Spitfire-Mk-IX-Instruments.png) and the [Phantom rear radar station](photos/F-4C-Rear-Instruments.png).

The layouts interpret the [Spitfire Mk IX cockpit](https://commons.wikimedia.org/wiki/File%3ASpitifire_controls.jpg), [Hurricane Mk I Pilot’s Notes, Figs. 1–4](https://www.t6harvard.com/wp-content/uploads/2020/01/Hurricane1-Merlin-III.pdf#page=15), [Ju 87 D blind-flying panel](https://www.deutscheluftwaffe.de/originale-blindflugtafel-junkers-ju-87-d), [Smithsonian Il-2 cockpit photograph](https://airandspace.si.edu/multimedia-gallery/image/ilyushin-il-2-shturmovik-cockpit), [USAF museum F-4C cockpit](https://www.nationalmuseum.af.mil/Upcoming/Photos/igphoto/2002935912/), a [wartime USAAF P-51D cockpit photograph](https://commons.wikimedia.org/wiki/File:North_American_P-51D_Mustang_cockpit.jpg) and a [MiG-21PFM cockpit photograph](https://commons.wikimedia.org/wiki/File:Cockpit_MiG-21PFM_02.jpg) by Ad Meskens. [Martin-Baker’s Mk5](https://martin-baker.com/ejection-seats/mk5/) provided a reference for the Phantom seat hardware.

The fourteen seated aircrew share a [flight suit builder](src/flightSuit.ts) with separate poses for the controls and rear positions. [Flying helmets](src/flyingHelmet.ts) and [jet helmets](src/jetHelmet.ts) use different geometry for the shells, receivers, lenses and mask fittings. [Flight gear materials](src/flightKit.ts) generate colour, relief and roughness from seeded grain, fabric weave and wear. Tandem crews share one set of maps per aircraft. The GLBs carry the same detail with the height maps converted to tangent-space normals.

The **Pilot** view produced these 2560 px portraits of the [Spitfire](photos/Cockpit.png), [Stuka](photos/Ju-87-Cockpit.png), [Il-2](photos/Il-2-Cockpit.png) and [Phantom](photos/F-4C-Cockpit.png) crews.

## Light and optics

The WebGL 2 [daylight model](src/daylight.ts) integrates light through a spherical atmosphere with Rayleigh and Mie scattering and ozone absorption. It caches three lookup tables for solar transmission, approximate multiple scattering and sky radiance. The aircraft and clouds use the same direct sun colour and visibility-dependent haze. The flight altitude depends on the backdrop. The sun path is illustrative. See [Bruneton’s implementation notes on atmospheric scattering](https://ebruneton.github.io/precomputed_atmospheric_scattering/atmosphere/functions.glsl) for the underlying physics.

The viewer renders a full spherical light map around the aircraft from the same sky shader and cloud density field as the visible background. Three.js prefilters this map for different surface roughnesses. The direct sun is omitted from the light map to avoid counting its energy twice. A second, local cube map captures the aircraft exterior for reflections in the curved hood. These maps are cached across camera moves. The [canopy shader](src/optics.ts) projects downward reflections onto a plane at wing height to account for the distance from the probe to each part of the glass. This approximates the wing shape, particularly on the Stuka’s bent wings.

As a still refines on hardware WebGL 2, glossy aircraft panels can reflect other visible parts of the aircraft. [Screen-space reflections](src/reflections.ts) use the first sample’s colour and depth, with a different reflection direction for each subsequent sample. Rougher surfaces spread the reflection. The sky map remains visible where a ray misses the aircraft, leaves the frame or crosses an uncertain depth edge. The approximation cannot reveal hidden parts. Software rendering and orbit previews skip this step.

In a settled view, the renderer draws the canopy reflection into a buffer cropped to its projected bounds. The depth of the crew and landscape drives focus through the glass. A two-surface Fresnel model combines the reflection with the focused image. On painted surfaces, the outer highlight follows the relief of panel joints and dulls over deposits and chips.

**Bounced light** in the Lighting group scales light from nearby surfaces in the viewer and Standard photographs. The [offline bake](tools/occlusion.ts) traces 40 rays per opaque vertex, recording obstructed directions, nearby reflector colours and the first angular moment of their normals. The viewer rotates these directions with the aircraft and evaluates them against the current light. Bare metal receives its share through reflection, reduced wherever the screen-space ray has already found a surface. The approximation uses average material colours and omits fine reflected details. It complements the existing fill and rim lights.

The browser applies the baked per-vertex occlusion to indirect diffuse and reflected light. [Screen-space contact shading](src/photography.ts) rotates the Three.js GTAO sampling pattern for each exposure and filters by depth to keep nearby surfaces separate. It runs at half resolution in the viewer and full resolution in accelerated Standard exports. The renderer estimates the indirect share of each pixel from the lighting pass, reducing the effect on sunlit paint. A filtered directional shadow map handles self-shadowing. The [cloud shadow pass](src/cloudShadow.ts) integrates the same local bank from the sun, caching the depth range, mean depth and total extinction along each ray. Clouds, the aircraft and nearby ground share that map. The upper cirrus layer can still attenuate the sun when the cumulus are below the aircraft. Distant landscape shadows remain part of the images.

While dragging, the viewer draws the glass directly and defers contact shading and bloom. After a short pause, it draws a full-size preview. When floating-point colour buffers are available, [successive exposures](src/settle.ts) refine the aircraft, shadows and clouds. Opposite pairs of camera positions sample an eight-bladed aperture while keeping the chosen focus plane fixed. A depth-aware blur fills the gaps at very wide apertures, in close-ups and on software renderers. Extreme defocus can still soften a silhouette. Changing the view discards the previous exposure.

The [lens](src/lens.ts) averages the exposures in linear light. Bloom preserves isolated glints by selecting highlights before downsampling. Stopping down adds faint diffraction rays around intense highlights. Slight colour separation grows towards the corners. The result passes through ACES or AgX tone mapping and then film processing. The photo grid, focus marker and controls stay out of the PNG.

[Showroom’s rendering guide](https://github.com/jeantimex/showroom#how-the-renderer-works) informed the reflection projection, layered paint and glass, contact shading and highlight filtering.

The [film shader](src/filmShader.ts) combines spectral weighting in linear light with print and slide curves after tone mapping. These are artistic interpretations of period photographs. The [archive pass](src/archive.ts) applies wear once to the finished image. Dust and scratches stay fixed on the print during progressive sampling. Older presets open with a pristine archive condition.

The two aerial processes reduce atmospheric attenuation over the ground without changing the light on the aircraft. Colour infrared estimates vegetation and water from the RGB terrain plates before adding clouds and the aircraft. It cannot measure near-infrared reflectance. Soil, smoke and buildings can have similar colours to water or foliage. Snow-covered and cloud-only views show much less red.

### Terrain, exhaust and rain

On desktop hardware the viewer [reconstructs the active landscape](src/terrain.ts) at twice the source width and height when you select an aircraft. A typical 1774 × 887 panorama becomes 3548 × 1774, and its 1254 × 1254 overhead tile becomes 2508 × 2508. The filter uses the direction of local edges to keep roads, field boundaries and tree lines distinct. A pyramid of smaller versions reduces flicker in distant views. Switching scenes releases the previous high-resolution textures. Software rendering, coarse-pointer devices and textures exceeding the GPU size limit use the original resolution.

The [exhaust pass](src/exhaust.ts) bends light through a fixed turbulent wake behind each nozzle or bank of exhaust stacks. A depth check keeps objects in front of the wake sharp. The [water film](src/wet.ts) deepens paint colour and narrows highlights. Beads and tapered streaks change the surface normals and roughness across panel seams and markings. At a distance, individual drops fade into the wet finish. Water on the canopy refracts the view through the glass. While dragging, the viewer skips the exhaust and glass refraction. Both Standard and Path traced photographs include these effects. The GLBs keep the dry finish.

### Limits of the simulation

The extra terrain samples are estimates from the existing images. They cannot resolve objects missing from the source. Flight heights, speeds, exhaust spread, water coverage and the [depth of individual dents](assets/art-direction.md#service-wear) are artistic estimates. The wake and rain are frozen for each still. The factory lighting presets retain their fill and rim lights.

Exposure remains an independent EV adjustment. The camera saves a developed PNG. Calibrated film speeds, linear OpenEXR output and volumetric light shafts are possible follow-ups.

## Reference photographs

The offline viewer includes twenty-seven photographs from Wikimedia Commons. Each photo retains its own licence. The links below open the source records. The two Il-2 photographs provide historical context. The [white-arrow photographs](https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-early1943.htm#:~:text=Il-2M%20with%20an%20interesting%20arrow%20emblem) that guided the markings are linked separately in the gallery.

- [F-4Cs releasing bombs in August 1966](https://commons.wikimedia.org/wiki/File:F-4Cs_RB-66C_bombing_Vietnam_1966.jpeg) · U.S. Air Force, 020903-O-9999R-007, public domain.
- [F-4Cs over Southeast Asia in 1966](https://commons.wikimedia.org/wiki/File:F-4Cs_over_Southeast_Asia_1966.jpg) · U.S. Air Force, 110330-F-DW547-004, public domain.
- [F-5 at Biên Hòa, 1968](https://commons.wikimedia.org/wiki/File%3ASouth_Vietnamese_Northrop_F-5_is_armed_at_Bien_Hoa_Air_Base%2C_Vietnam%2C_in_1968_%28176246940%29.jpg) · MSgt Manuel A. Collaso / USAF, 342-C-KE-48560, resized, public domain.
- [South Vietnamese F-5 10515 at Biên Hòa, 1971](https://commons.wikimedia.org/wiki/File:RVNAF_F-5C_at_Bien_Hoa_Air_Base.jpg) · Sgt Jack E. Cavner Jr. / USAF, 342-C-K-44799, resized, public domain.
- [F-5A 64-13314 in flight, circa 1972](https://commons.wikimedia.org/wiki/File:F-5A_VNAF_in_flight_over_Vietnam.jpg) · USAF / Office of Air Force History, public domain.
- [Skyraider 137543 aboard Intrepid, October–November 1966](https://commons.wikimedia.org/wiki/File%3ADouglas_A-1H_Skyraider_of_VA-176_aboard_USS_Intrepid_%28CVS-11%29%2C_circa_in_October_1966.jpg) · U.S. Navy, Dictionary of American Naval Aviation Squadrons, vol. 1, p. 256, public domain.
- [VA-176 landing aboard Intrepid, 1966](https://commons.wikimedia.org/wiki/File%3AA-1H_of_VA-176_lands_on_USS_Intrepid_%28CVS-11%29_in_1966.jpg) · U.S. Navy, 1966 cruise book, public domain.
- [VA-115 Skyraider aboard Kitty Hawk, 1966](https://commons.wikimedia.org/wiki/File:A-1H_VA-115_CVA-63_1966.jpg) · U.S. Navy, public domain.
- [MiG-21PF 4228 landing](https://commons.wikimedia.org/wiki/File:VPAF_MiG-21_landing_with_chute.jpg) · U.S. Air Force, 110330-F-DW547-008, public domain.
- [MiG-21 4324 in Hanoi](https://commons.wikimedia.org/wiki/File:4324_MiG21_with_15_kill_stars.jpg) · kitmasterbloke / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- [Il-2s at Kursk](https://commons.wikimedia.org/wiki/File:RIAN_archive_225_IL-2_attacking.jpg) · RIA Novosti archive, image #225 / Fyodor Levshin / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Il-2 in flight](https://commons.wikimedia.org/wiki/File:Il2_sturmovik.jpg) · Photographer unknown, public domain.
- [Winter camouflage](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-393-1402-06A,_Russland,_Junkers_Ju_87.jpg) · Bundesarchiv, Bild 101I-393-1402-06A / Schalber / [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en).
- [Ju 87 on skis](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-392-1334-04,_Russland,_Junkers_Ju_87,_Wartung.jpg) · Bundesarchiv, Bild 101I-392-1334-04 / Wanderer, W. / [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en).
- [Captured airfield near Stalingrad, 1943](https://commons.wikimedia.org/wiki/File:%D0%A1%D1%82%D0%B0%D0%BB%D0%B8%D0%BD%D0%B3%D1%80%D0%B0%D0%B4%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D0%B1%D0%BB%D0%B0%D1%81%D1%82%D1%8C._%D0%97%D0%B0%D1%85%D0%B2%D0%B0%D1%87%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9_%D0%BD%D0%B5%D0%BC%D0%B5%D1%86%D0%BA%D0%B8%D0%B9_%D0%B0%D1%8D%D1%80%D0%BE%D0%B4%D1%80%D0%BE%D0%BC.jpg) · Sergey Strunnikov, public domain.
- [Spitfire IXc MH434 at Duxford](https://commons.wikimedia.org/wiki/File%3ASupermarine_Spitfire_IXc_%E2%80%98MH434_-_ZD-B%E2%80%99_%28G-ASJV%29_%2836224463622%29.jpg) · Alan Wilson / [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- [Spitfire Mk IX cockpit](https://commons.wikimedia.org/wiki/File:Spitifire_controls.jpg) · Rottweiler, public domain.
- [P2902 at Duxford, 2018](https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_I_%E2%80%98P2902_-_DX-R%E2%80%99_\(G-ROBT\)_\(39464449474\).jpg) · Alan Wilson, resized / [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- [P2902 seen from below, 2018](https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_MkI_P2902_3_\(42707690812\).jpg) · Tony Hisgett, resized / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- [Hurricane N2319 at Lille-Seclin, 10 May 1940](https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_at_Lille-Seclin_-_Royal_Air_Force_-_France_1939-1940_C1512.jpg) · H. Hensser / RAF, IWM C 1512, public domain.
- [The evacuation beaches east of Dunkirk, 26–29 May 1940](https://commons.wikimedia.org/wiki/File:Dunkirk_26-29_May_1940_C1718.jpg) · RAF, IWM C 1718, public domain.
- [JG 54 Bf 109 F maintenance, August 1941](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-390-1220-19,_Russland,_Flugzeug_Me_109_des_JG_54,_Wartung.jpg) · Bundesarchiv, Bild 101I-390-1220-19 / Reiners / [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en).
- [Bf 109 F-4 in Ottawa](https://commons.wikimedia.org/wiki/File:Messerschmitt_Bf_109F-4_02.JPG) · Ahunt, public domain.
- [Fw 190s on an airfield in France, 1942](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-619-2664-07,_Focke-Wulf_Fw_190.jpg) · Bundesarchiv, Bild 101I-619-2664-07 / Kestner / [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/deed.en).
- [Captured Fw 190 A-3 at Farnborough](https://commons.wikimedia.org/wiki/File:A_captured_Focke_Wulf_Fw_190A-3_at_the_Royal_Aircraft_Establishment,_Farnborough,_with_the_RAE%27s_chief_test_pilot,_Wing_Commander_H_J_%22Willie%22_Wilson_at_the_controls,_August_1942._CH6411.jpg) · Royal Air Force official photographer / Imperial War Museums, CH 6411, public domain.
- [357th Fighter Group P-51Ds at Leiston, 1944](https://commons.wikimedia.org/wiki/File:357fg-p51.jpg) · USAAF / National Archives via the Air Force Historical Research Agency, public domain.
- [Glamorous Glen III, winter 1944–45](https://commons.wikimedia.org/wiki/File:P51-1_300.jpg) · U.S. Air Force, public domain.

The Kursk and Spitfire images use Wikimedia’s 960-pixel previews. The gallery preserves the full frame of each image. Only the small navigation thumbnails crop to fit.

## Reconstruction notes

Small fittings such as aerial insulators, light bezels and probe mounts are scaled from photographs and drawings. Their exact dimensions and positions are estimates.

### McDonnell F-4C Phantom II

The [National Museum of the U.S. Air Force](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/2929390/mcdonnell-douglas-f-4c-phantom-ii/) gives the dimensions, engines and external stores. The [USAF three-view drawing](https://commons.wikimedia.org/wiki/File:McDonnell_F-4C_Phantom_II_3-view_line_drawing.png) guided the short nose, cockpit profile, intake shoulders, wing fold and swept tail. The model spans 11.71 m and measures 17.73 m from nose to tail.

The crew’s gear draws on the Smithsonian’s [HGU-2A/P helmet](https://airandspace.si.edu/collection-objects/helmet-flying-protective-type-hgu-2ap-united-states-air-force/nasm_A19790544000) and [K-2B flying suit](https://airandspace.si.edu/collection-objects/suit-flying-type-k-2b-united-states-air-force/nasm_A19790546000). The helmet stripes and sleeve patch are original designs.

The [F-4 crew chief’s diagram](https://12tfw.org/chiefbk.pdf#page=8) and the [flight manual’s lighting diagram](https://www.usaf-sig.org/index.php/references/downloads/4-technical-orders/38-type-specific/51-f-4-phantom-ii-mcdonnell-douglas?download=225%3At-o-1f-4c-1-flight-manual-f-4c-f-4d-f-4e-01-10-1970#page=76) guide the red fin beacon, aft white light, three fuselage lights and rear-facing wingtip lights.

The two 1966 photographs above informed the camouflage layout, wing tanks and spacing of the falling bombs. The tail number draws on aircraft 63-7544 in the release photograph. The valley, smoke and explosions are generated scenery. The aircraft, both crew members and four released bombs are 3D geometry.

### Mikoyan-Gurevich MiG-21PF Fishbed-D

This is an unpainted MiG-21PF of the Vietnam People’s Air Force’s 921st Fighter Regiment, carrying two R-3S missiles on APU-13 rails and a PTB-490 tank on the centreline pylon. The [National Museum of the U.S. Air Force](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195970/mikoyan-gurevich-mig-21pf-fishbed-d/) describes the variant and its Vietnam service. The [MiG-21PF three-view drawing](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-21PF_3-view.svg) by Kaboldy guided the fuselage sections, intake cone, canopy and spine, delta wing, tail surfaces and ventral fin. It also shows two pairs of cooling scoops, with the smaller pair higher and farther aft. The model spans 7.18 m over the wingtip lights and measures 14.93 m from the pitot tip to the fin fairing.

The tactical number 4228 and the nose placement follow the wartime landing photograph above. The museum aircraft 4324 informed the bare-metal finish, missile stations and the insignia on the rear fuselage. The pitot position, pylon spacing, tank dimensions, sight, cockpit layout and Russian stencils are interpretive. The pilot’s helmet and suit are generic. No particular sortie or pilot is identified. The Red River delta, Tam Đảo hills and paddy fields are generated scenery.

### Northrop F-5A Freedom Fighter · Biên Hòa

The [522nd Fighter Squadron profile](https://www.wings-aviation.ch/72-Vietnam/2-Aircraft/Northrop-FreedomFighter/VIE-522-1968-01.png) places F-5A 66-9131 at Biên Hòa around 1968. The [serial history](https://www.crouze.com/baugher/usaf_serials/1966.html#:~:text=9130%2C9131) records its transfer to South Vietnam. The [paint](src/f5aPaint.ts) follows the profile’s tan and two greens, yellow and black checks, fin flag and white 69131. The [1971 photograph of 10515](assets/references/f5a-revetment.jpg) shows the same unit’s markings from the opposite side. Both views show a rectangular red lens on the fin. The upper camouflage pattern, paint shades, stencils and wear are estimates.

The [airframe](src/f5a.ts) follows [NASA CR-2484, Fig. 1](https://ntrs.nasa.gov/api/citations/19750004862/downloads/19750004862.pdf#page=20). The enlarged side drawing measures 1,559 pixels from the pitot to the nozzles, about 109 pixels per metre at 14.308 m overall. The [sections](src/f5aShape.ts) preserve the narrow nose, paired D-shaped intakes, short forward wing fillets and twin J85 shrouds. The 7.696 m basic wing measures 7.87 m across the fuel tanks, following the [International Directory of Military Aircraft](https://www.imagery.vnfawing.com/PDF-Archive/International-Directory-of-Military-Aircraft-1996-97.pdf#page=129). The [cockpit](src/f5aDetails.ts) draws on [Lucio Alfieri’s Spanish F-5 walkaround](https://www.arcair.com/awa01/301-400/awa343-F-5-Alfieri/00.shtm). The panel, seat fittings, readings and pilot’s US-pattern flight gear are interpretations.

The [1968 USAF loading photograph](https://commons.wikimedia.org/wiki/File%3ASouth_Vietnamese_Northrop_F-5_is_armed_at_Bien_Hoa_Air_Base%2C_Vietnam%2C_in_1968_%28176246940%29.jpg) shows three different shapes on one wing. The painted tank at the tip carries fuel. The blunt aluminium canister has a pale joint, a small forward arrow and a red placard. The inboard bomb has a yellow band and folded fins. The [modelled stores](src/f5aStores.ts) repeat that load on the other wing. The photograph does not establish a serial number. This pairing with 69131 and the flight above the Đồng Nai plain are illustrative.

### Douglas A-1H Skyraider · Gulf of Tonkin

The [Navy’s VA-176 history](https://www.history.navy.mil/content/dam/nhhc/research/histories/naval-aviation/dictionary-of-american-naval-aviation-squadrons-volume-1/pdfs/va175-209.pdf#page=5) and [carrier landing photograph](https://commons.wikimedia.org/wiki/File%3AA-1H_of_VA-176_lands_on_USS_Intrepid_%28CVS-11%29_in_1966.jpg) identify AK 409, BuNo 137543, aboard USS *Intrepid* in 1966. The [paintwork](src/a1hPaint.ts) reproduces the squadron’s bee, red lightning bolt, white control surfaces and large black codes. This interpretation shows the aircraft before 9 October, so it omits the victory marking seen in the later deck photograph. The [marking guide](https://cdn.simba-dickie-group.de/downloads/300061505/300061505_Douglas_A-1H_Skyraider.pdf#page=10) helped locate the wing codes.

The [shape tables](src/a1hShape.ts) use the [AD-6 drawing in Replica, page 12](https://nasascale.org/wp-content/uploads/Replica-2002-0203.pdf#page=12). The 1,046 × 1,340 scan measures 931 pixels across the wings and 706 pixels along the profile. Scaling those views separately gives a 15.24 m span and 11.938 m length. The [model](src/a1h.ts) includes the radial engine, four striped blades, oil cooler, wing folds, four cannon and stowed arresting hook. The [instrument panel](src/a1hDetails.ts) simplifies the arrangement of gauges, sight and console fittings. The pilot wears adapted Vietnam-era flight equipment.

The [1966 photograph of 409 on deck](https://commons.wikimedia.org/wiki/File%3ADouglas_A-1H_Skyraider_of_VA-176_aboard_USS_Intrepid_%28CVS-11%29%2C_circa_in_October_1966.jpg) shows the static-pressure boom projecting forward from the fin, the white rudder balance and the position of 09 above AK. The exposed boom measures 45 pixels on the AD-6 side drawing, equivalent to about 0.76 m. A separate radio-compass aerial runs from a lug below the boom to the spine just aft of the blade antenna. [Close-ups of both attachments](https://www.tapatalk.com/groups/hyperscale/looking-for-a-close-up-photo-of-the-pitot-antenna--t535434.html) guided the socket, wire ends and insulator.

The dark blade and dorsal fairing follow [VA-176 aircraft 407 in flight](https://commons.wikimedia.org/wiki/File%3ADouglas_A-1H_Skyraider_of_VA-176_in_flight_over_Vietnam%2C_in_1966.jpg). A [1966 VA-25 side view](https://commons.wikimedia.org/wiki/File%3ADouglas_A-1H_Skyraider_of_VA-25_in_flight%2C_circa_in_1966.jpg) shows the rudder discharge wicks, fin fittings and retracted wheel. [Ed Barthelmes, *A-1 Skyraider Walk Around*](https://www.scribd.com/document/1019146269/Squadron-Signal-Walk-Around-5527-A-1-Skyraider) describes the static boom, retractable tailwheel and four-inch arresting hook bands. The wire gauge, small fittings and colours are estimated from these views.

The landing photograph shows two auxiliary tanks. The [1966 VA-115 photograph](https://commons.wikimedia.org/wiki/File:A-1H_VA-115_CVA-63_1966.jpg) shows another Skyraider with six heavier bombs on the outer racks. The model uses six 500-pound bombs, three per wing, as an illustrative load. The flight, sea and distant carrier are imagined.

### Messerschmitt Bf 109 F-2

White 10 is a Bf 109 F-2 of 7./JG 54 in the first weeks of Operation Barbarossa, in RLM 71 and 02 over 65 with soft mottle on the fuselage sides. The [Bf 109 F-2 three-view drawing](https://commons.wikimedia.org/wiki/File:Messerschmitt_Bf_109_F-2_3-seiten.jpg) guided the fuselage sections, canopy, rounded wingtips, chin oil cooler and unbraced tailplane. The model spans 9.92 m and measures 8.9 m. The drawing places the pitot outboard of the port slat. A [Bf 109 F-4 close-up](https://www.cyberaerobreton.fr/document/pdf-anglais/me109f.pdf#page=156) informed the ceramic fitting where the aerial lead enters the fuselage. The [JG 54 maintenance photograph](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-390-1220-19,_Russland,_Flugzeug_Me_109_des_JG_54,_Wartung.jpg) informed the mottle, cross and fin swastika. The yellow fuselage band, lower cowling and wingtips follow Eastern Front practice in summer 1941 and are assumed for this aircraft. The pilot and Werknummer are unknown. The Berezina plain and fields are generated scenery.

### Focke-Wulf Fw 190 A-1

This is the Fw 190 A-1 of Hauptmann Walter Adolph, Kommandeur of II./JG 26 at Moorsele in August 1941, in RLM 74 and 75 over 76 with a black, white-edged double chevron ahead of the cross and the II. Gruppe bar behind it. The [Fw 190 A three-view drawing](https://commons.wikimedia.org/wiki/File:FW190_A3_3Seiten.jpg) guided the BMW 801 cowling, fuselage sections, hood, wing and tail; Björn Huber’s [A-1 and A-2/A-3 comparison](https://commons.wikimedia.org/wiki/File:Focke-Wulf_Fw_190_A-1_and_A-2-A-3_comparison_profile_line_drawing.jpg) confirms that the A-1 lacks the cooling slots behind the cowl. The model spans 10.51 m and measures 8.8 m. The aerial runs from the canopy pulley to a low, sloping attachment on the fin. The stepped pitot projects from the starboard wing. Adolph flew W.Nr. 0110 028 when he was lost on 18 September 1941. The individual details of his aircraft in August, the exact greys and the fuel triangle position are interpretive. The two wing-root MG 17s are shown without the optional outer MG FF. The Pas-de-Calais farmland and Channel coast are generated scenery.

The German aircraft carry their period national markings, including the swastika on the fin, as a historical depiction.

### North American P-51D Mustang

Hurry Home Honey is P-51D-15-NA 44-14868, C5-T of the 364th Fighter Squadron, 357th Fighter Group, flown by Maj. Richard A. "Pete" Peterson from Leiston. On 25 October 1944 he escorted the crippled B-17 Sugah home from Hamburg, and William Poveroff [photographed the Mustang](https://commons.wikimedia.org/wiki/File:Hurry_Home_Honey_P-51_inflight.jpg) from its waist window. The photograph is linked rather than included because its rights are disputed. The [P-51D three-view drawing](<https://commons.wikimedia.org/wiki/File:North_American_P-51D_Mustang_3-view_line_drawing_(no_specs).png>) guided the Merlin cowl, fuselage sections, bubble hood, laminar-flow wing, ventral radiator scoop and tail. The model spans 11.28 m and measures 9.83 m.

The [AAF training manual, printed page 92](https://www.armyaircorpsmuseum.org/docs/p51-training-manual.pdf#page=94) places the identification lights under the right wingtip. The [underside plan](https://d37tikmwcb2tc.cloudfront.net/plastic_models/file_attachment/82102_0.pdf#page=19) guides their order from front to rear (red, green, amber) and the separate openings for cases and links.

The bare-metal finish, olive drab anti-glare panel, codes, fin serial and the invasion stripes kept under the fuselage follow Poveroff's photograph. The red and yellow checks and banded spinner are washed out in that print, so they follow the 357th's nose markings in the Leiston photograph above. The codes on the starboard side, the red name, the wing star and stripe positions, the exit flap, the panel layout and the dashboard readings are interpretive. The drop tanks have been released and the reflector gunsight is not modelled. The rudder stays unpainted because the group adopted squadron rudder colours after October 1944. The Weser plain and geest farmland are generated scenery.

### Ilyushin Il-2 Sturmovik

This early two-seat aircraft has a straight wing, green and black camouflage, pale blue undersides, a short rear canopy and a white lightning arrow. The [photographs and colour profiles collected by Massimo Tessitori](https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-early1943.htm) and his [three-view drawing](https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/il2-camo/il-2m/il2m-fl-al-3view-whitearrow.jpg) guided the silhouette, markings and paint layout. The [Smithsonian collection](https://airandspace.si.edu/collection-objects/ilyushin-il-2-shturmovik/nasm_A19950142000) gives a span of 14.6 m and a length of 11.6 m. See the [1943 variant notes](https://il2sturmovik.com/museum/sturmoviks/il-2-mod1943/) for the engine and crew configuration. The leather helmet takes cues from [photographs of Soviet flying kit](https://www.vintageflyinghelmets.com/recent-sales-12#:~:text=Scarce%20USSR%20pre-war). The cockpit, crew, armament details and wear are interpretive.

The [Il-2 technical history, page 91](https://massimotessitori.altervista.org/sovietwarplanes/pages/il-2/Rodionov/FROM%20THE%20FIRST%20PROTOTYPES%20TO%20THE%20Il-2.pdf#page=91) identifies the balance weight above the rudder and the white light at the end of the fuselage. The aerial attaches to the fixed fin below the weight.

The landscape evokes the [fighting near Prokhorovka](https://www.ospreypublishing.com/us/osprey-blog/2014/sunday-photo-battle-of-prokhorovka/) in July 1943. The aircraft, unit and tank positions do not represent a documented encounter. The renderer projects two oblique views of the fighting and blends into a third view looking straight down. The tanks, smoke and fields are part of the imagery and may repeat or blend together during an orbit. Only the aircraft and its fittings are included in the exported GLB.

### Junkers Ju 87 D-3

The model is an interpretation of a short-wing Stuka with fixed faired wheels, a three-bladed propeller, slotted trailing surfaces, a glazed tandem cockpit and a heavily worn winter finish. The 11.00 m length and 13.80 m span follow the Italian Air Force’s published specifications. The [RAF Museum’s Ju 87D archive entry](https://www.rafmuseum.org.uk/our-collection/supporting-research/archive-exhibitions/ju-87d/) includes an aircraft diagram from April 1942. The [D-series three-view drawing](https://www.passionair1940.fr/Forces%20en%20presences/Forces%20Axes/Allemagne/JU87/Photos/ju87d2_3v.jpg) and [D-3 type notes](https://il2sturmovik.com/museum/sturmoviks/ju-87-d-3/) informed the contours and equipment. The pitot projects from the starboard wing. The [maintenance photograph](assets/references/ju87-skis.jpg) shows the landing light recessed into the port leading edge. The winter crew’s lined headgear and leather earphone covers draw on [LKpW101 photographs](https://www.flightgear.ch/luftwaffe-lkpw101-1).

[Winter photographs](https://www.gruppofalchi.com/files/1977-AircamAirwar_004_Luftwaffe_GroundAttack_1939-45.pdf#page=34) and [a Bundesarchiv photograph](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_101I-393-1402-06A,_Russland,_Junkers_Ju_87.jpg) informed the livery. The fin swastika and Werknummer stencil follow the placement on a Ju 87 D in a [1943 photograph of a captured airfield near Stalingrad](https://commons.wikimedia.org/wiki/File:%D0%A1%D1%82%D0%B0%D0%BB%D0%B8%D0%BD%D0%B3%D1%80%D0%B0%D0%B4%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D0%B1%D0%BB%D0%B0%D1%81%D1%82%D1%8C._%D0%97%D0%B0%D1%85%D0%B2%D0%B0%D1%87%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9_%D0%BD%D0%B5%D0%BC%D0%B5%D1%86%D0%BA%D0%B8%D0%B9_%D0%B0%D1%8D%D1%80%D0%BE%D0%B4%D1%80%D0%BE%D0%BC.jpg). The individual markings, crew, damage, release pose and city are illustrative. No particular sortie or individual is identified. The winter city uses an oblique [Volga panorama](assets/stalingrad.png) and a [downward aerial](assets/volga.png). Both are generated backgrounds, with a transition at steep viewing angles. The buildings have no individual geometry. Patterns can recur in an orbit.

### Hawker Hurricane Mk I · Operation Dynamo

[Imperial War Museums](https://www.iwm.org.uk/sites/default/files/files/2024-12/SCRAMBLE_exhibition_guide_final.pdf#page=5) identifies P2902 as the Gloster-built Hurricane flown by Pilot Officer Kenneth McGlashan on 31 May 1940. The [245 Squadron patrol history](https://martinaviationpages.com/31-may-1940/#:~:text=P2902) gives the code DX-R and places his forced landing at Leffrinckoucke. The diorama shows the undamaged Hurricane over the Channel with the evacuation beaches in the distance. The pilot uses the existing RAF crew assets, including their later-pattern life jacket. His appearance, instrument readings, flight height, exact track and the positions of the distant boats are illustrative.

The [Mk I three-view](https://commons.wikimedia.org/wiki/File:Hawker_Hurricane_3-view.svg) measures 1,199 pixels across the wings at 1,658 × 1,260. At 98.3 pixels per metre the plan and elevation agree with the [40 ft span and 31 ft 5 in length](https://www.thisdayinaviation.com/tag/group-captain-paul-ward-spencer-bulman-c-b-e-m-c-a-f-c-and-bar/) to about half a percent. The [US recognition manual](https://patcosta.com/wp-content/uploads/2024/07/FM-30-30-Recognition-Pictorial-Manual.pdf#page=81) also gives 31 ft 5 in. The model measures 12.192 × 9.576 m. Its [wing sections](src/hurricaneShape.ts) scale [Clark YH ordinates](https://m-selig.ae.illinois.edu/ads/coord/clarkyh.dat) for the [thick centre section and thinner outer panels](https://www.valka.cz/882-Technicky-popis-Hawker-Hurricane), with 2° incidence and 3½° outer dihedral. The exact sections and fillets are approximate. The [recovery account in FlyPast](https://www.docdroid.net/file/download/l1NW0NM/airworthy-hurricane-survivors-flypast-2017-november-pdf.pdf#page=1) informed the short Rotol installation and restrained wear on a machine with just eight hours’ flying.

The [airframe](src/hurricane.ts) combines metal-skinned wings with a fabric rear fuselage and control surfaces. [Air Ministry A.P. 1564A](https://www.t6harvard.com/wp-content/uploads/2020/01/Hurricane1-Merlin-III.pdf#page=15) guided the [cockpit](src/hurricaneDetails.ts), including the central flying instruments, spade grip and tubular structure. The May photograph of N2319 shows the fabric over the stringers. The [paint](src/hurricanePaint.ts) follows the Temperate Land Scheme with Dark Earth and Dark Green above and Night to port, white to starboard below. The [recognition markings varied in service](https://www.dingeraviation.net/articles/blackandwhite.htm). The two restoration photographs above and a [port-side view](https://www.iwm.org.uk/sites/default/files/2022-10/IWM_SITE_DUX_004834.jpg) guide the full-height fin flash, the split through the radiator and the forward R on both sides. The 36-inch fuselage roundel, 30-inch letters, 8-inch serial, wing roundels, stencil positions and precise camouflage boundaries are estimates. The national markings depict RAF practice during the evacuation. The [underside photograph of P2902](assets/references/hurricane-underside.jpg) locates the identification lamp on the centreline just behind the radiator.

### Supermarine Spitfire Mk IX

The visual reference is Spitfire MH434 in No. 222 Squadron ZD-B markings. This is an interpretation of the restored aircraft, with an imagined pilot and a modelled cockpit. The nominal span is 11.23 m and length is 9.47 m. Cross sections, internal cockpit details, camouflage, rivets, wear, fillets and small fittings are approximations. The model was generated from code, without an imported aircraft mesh.

- [The Old Flying Machine Company](https://ofmc.co.uk/supermarine-spitfire-ixb-mh434/history/) documents the individual aircraft.
- [Italian Air Force specifications](https://www.aeronautica.difesa.it/en/2023/05/26/spitfire-v-ix/) give the nominal dimensions.
- [Eduard's Mk IX guide, page 24](https://www.eduard.com/out/media/R0013-CZ.pdf#page=24) provided the visual reference for the outlines and panel layout.
- [Reference photograph of MH434](https://commons.wikimedia.org/wiki/File%3ASupermarine_Spitfire_IXc_%E2%80%98MH434_-_ZD-B%E2%80%99_%28G-ASJV%29_%2836224463622%29.jpg) shows the squadron markings.
- [Photographs of MH434 from both sides](https://www.noarderljocht.com/mh434.html) show the different positions of the [cowl scoops](https://www.warbirdsinmyworkshop.net/spitfire-mkix-diary-entry?id=65&title=the-spitfire039s-side-cowls), low on the port side and high on the starboard side. The restored aircraft retains the mast without a wire to the tail.
- [Airfix’s MH434 feature](https://uk.airfix.com/community/blog-and-news/news/airfix-advent-special-worlds-most-famous-spitfire) describes the Mylcraine inscription.

In V4, wing stations, fairings, aileron boundaries and the relationship between the radiator intakes and wheel bays were revised using the plan and underside views in the Eduard drawing. The tyres sit in circular openings with curved covers, and the radiator grilles sit behind the inlet lips. The [Noarderljocht flight photographs](https://www.noarderljocht.com/mh434.html) and [banked view of MH434](https://www.noarderljocht.com/duxfords-spitfires.html) informed the placement of the markings and the finish of the restored paint. The photos were used for visual comparison only.

The cockpit and flying gear draw on the [Mk IX cockpit at Prague Kbely](https://commons.wikimedia.org/wiki/File%3ASpitifire_controls.jpg), the [Australian War Memorial’s wired helmet and goggles](https://www.awm.gov.au/collection/C1009822) and the [Smithsonian’s equipment description](https://www.si.edu/object/nasm_A19751485000). The padded collar and yellow panels follow the [1941-pattern life jacket](https://www.awm.gov.au/collection/C114763). The pilot, instrument readings and costume are illustrative. No individual pilot is depicted.

### Weather and artwork

The closest clouds in Fair, Overcast and Storm have volume. A shader samples a 3D density field along each viewing ray. Three scattering orders spread light through each cloud and retain a brighter fringe around backlit edges. Cloud level raises the layer relative to the aircraft. Clear skips this pass. The open sky combines computed light and high cirrus with generated panoramas for the distant cloud banks, weather and English Channel landscape. They can repeat on a full orbit. Lighting, visibility, time of day and the scale of the clouds are artistic approximations.

The [plate analysis](tools/plates.ts) measures low-chroma highlights and shadows, tonal range, noise in smooth areas and nominal pixels per degree. The sky shader adapts the terrain to the current daylight. The lens adds a matching fine texture to the aircraft before applying the shared film stock. The [assumed flight speeds and heights](src/plateFlight.ts) determine how far the ground moves during the exposure.

The built-in image generator produced [channel.png](assets/channel.png), [weather.png](assets/weather.png), [nadir.png](assets/nadir.png), the Hurricane’s [Dunkirk beach](assets/dunkirk.webp) and [open water viewed from above](assets/flotilla.webp), the [Vietnam valley](assets/vietnam.webp), its [overhead view](assets/jungle.webp), the MiG-21’s [Red River delta](assets/delta.webp) and [paddy fields](assets/paddies.webp), the F-5A’s [Đồng Nai plain](assets/dongnai.webp) and [rice fields](assets/lowlands.webp), the Skyraider’s [Gulf of Tonkin](assets/tonkin.webp) and [overhead sea](assets/offshore.webp), the Bf 109’s [Berezina plain](assets/barbarossa.webp) and [fields](assets/fields.webp), the Fw 190’s [Channel coast](assets/kanal.webp) and [Boulonnais farmland](assets/boulonnais.webp), the P-51D’s [Weser plain](assets/weser.webp) and [geest farmland](assets/geest.webp), both winter backgrounds and the three Kursk views ([wide](assets/salient.png), [close](assets/kursk.png) and [overhead](assets/steppe.png)). See [the art direction and prompts](assets/art-direction.md). Library, icon and font notices are included in the standalone HTML.
