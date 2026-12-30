# FiveM.ro DevKit — Playground 0.3

Independent browser playground for development of FiveM visual effects and standalone NUI. Separate from all existing native YPT and Qbox resources; no changes to production.

- Original light-weight metric test chamber, dynamic shadows, day/studio/night presets, orbit and follow camera, WASD movement.
- Freemode Male/Female selection loads the source GLBs directly from GTAX's public reference repository, pinned to commit `cda393ef2224dd36b1f2959c7e1c13acc90a697e`. Each source file was checked as GLB 2.0, five meshes, five skins sharing the 128-joint Freemode rig, four textures, no embedded animation clips. They are NOT in this repository. No independent license for Rockstar-owned geometry or textures is asserted; load only with authorization. Users may import their own self-contained GLB files locally.
- Meshes and original bone tags/IDs read from the GLB. Bone picking via the inspector or visible markers; offset/scale; searchable bone groups (all 128 source bone tags), paired hands, feet, forearms, shoulders and calves. Full Body defaults to the model-centered footprint; the authored hands-only bandage preset defaults to Both Hands. Each effect remembers its target for the current editing session. Markers display only when enabled, with all/selected modes. Idle/walk/run/hands previews are procedural and do not claim to be native YCD clips. GLB animation clips can be played if present.
- The existing RageKit WASM decodes the original published YPT files and their embedded textures, and samples the particle rules. The inspector previews the selected rule or paired rules at the attachment. No synthetic replacement particles. Missing texture or unsupported non-sprite rules are not rendered. Native particle lighting, GTA shader techniques, per-particle world/local attachment behavior, collision, original GTA animation and exact alpha blending are NOT replicated. Blink two-phase preview optionally moves the reference ped 3.5 m, with a 90 ms visibility gap; selecting a non-root attachment disables movement. Lua export is visual-only (no actual teleport).
- Export attachment JSON or native Lua snippet using the dictionary basename and rule(s); native bone IDs resolved to indices by GetPedBoneIndex. Full Body in the browser represents the centered footprint; native Lua computes x/y center and minimum z from GetModelDimensions(GetEntityModel(ped)). Native offsets can still differ due to pose and collision bounds. The "follow bone rotation" control is a browser preview option; verify native offsets/rotation in FiveM. Existing original FiveM resource ZIPs and the full particle authoring editor are linked.
- NUI overlay accepts self-contained HTML/CSS/JS. Sandboxed frame, external network blocked, mock GetParentResourceName and NUI fetch callbacks, SendNUIMessage and log. It does not execute Lua/Qbox or real gameplay events.

Build: from source/model-renderer with Three.js 0.180.0 and esbuild 0.25.10, bundle the editable `devkit-source/main.js` entrypoint as IIFE using esbuild. Reuse `../v12/ragekit-lab.js` and WASM and `../v18/library/catalog.json` from the existing repository. Third-party Three.js license in the compiled file and LICENSE-THREE.txt.

Model selection is intentionally opt-in; no third-party model is redistributed. Native render parity is not established. The CPU contingency renderer draws the actual skinned meshes and original particle textures with sampled triangle colors and approximate shadows. WebGL is the intended fast rendering path; CPU is diagnostic and can be slow.

QA: all 15 published YPT SHA-256 values match, every dictionary decodes and sampled rules / embedded textures load. Both GTAX GLBs parse to five skinned meshes and 128 bones after their rest-skin rebind. Live browser verification: Male/Female selection, hand attachment (22 visible sprite instances at 624 ms), Reward Ascension, NUI SendNUIMessage and mock callback, Lua bone-index export, and WASD movement. Live browser lacked WebGL; GPU render parity and native FiveM runtime are untested.

0.2 changes: stable arm pose across blink (shoulder side measured in pose-root coordinates, not actor coordinates); timeline updated before posing. Reward Ascension V6 (Clear Beacon) is a new independent graph with embedded smooth textures, 17.5 m main vertical beam starting at 2.60 m above the authored floor, low-alpha perimeter emitters and ground halos. V5 preserved. The new YPT decoded both rules successfully; 128 bones on both Freemode references were grouped and hand bone local positions matched before/after blink in a regression test. The browser does not guarantee RAGE shader parity.


0.3 changes: responsive viewport-first layout, independent collapsible library and inspector on desktop, mobile drawers, Effect/Ped/Scene tabs, touch movement buttons and dedicated Ground camera. Original 16 YPT entries and resources remain intact. Ember Steps is integrated as a separate world-space effect using the same shared `footsteps/trail-core.js`, same texture assets, 10-print cap, 7.2-second lifetime, 2.4-second age fade. Browser demo uses procedural gait phase and actual rig foot positions projected onto the flat arena, not the native GTA animation/raycast system. Native resource ZIP unchanged. Software fallback draws projected textured ground quads.

0.3 automated tests: JS bundle compiles; HTML/JS ID bindings verified; shared trail integration tested walking/running contact cadence, maximum 10 prints, fade and reset. Native GTA/FiveM render parity remains unverified.

0.3.1 fix: Ember Steps uses image-space texture UVs (toe/top = v0) in the WebGL and software paths. Native UV and GLTF Trail Lab were already image-space; the native ZIP remains unchanged.

0.4: Ember Steps V2 — new original transparent maps, charcoal scorch, irregular hot tread, amber smoke with four rising wisps and two sparse sparks per footprint. Maximum 10 world-space marks, same native contact/age/UV and billboard math. V1 and original ZIP preserved. Native RAGE rendering and performance remain unverified.

## Ember Steps V3 (native + browser)
V3 adds five shoe-sole profiles, shared with the native resource. Select Ember
Steps V3 in the library, then switch the sole type in the Ground trail inspector.
V1 and V2 remain available. Previously emitted footprints retain the old profile
when the selector is changed. Browser uses the exact same V3 textures, geometry
and emission core; real GTA contact detection and shoe ID association are native.
Download V3 through the FiveM ZIP button. Native tester's YPT crashes are being
diagnosed separately; they are not related to this trail.

## VFX Lab 2.0
Uses the common /lab/catalog.json with 21 entries, V7 shared world-space graph, and all four Ember versions. Native YPT files are experimental; V6 is quarantined after a reported client crash. Browser preview remains available. Export and import preset JSON to transfer settings between the two editors. The browser does not emulate RAGE; visual graph and textures are shared for world-space effects.

Ember sole handedness fix: source PNGs are top-down right soles. Left footprints now mirror U, right footprints keep the source orientation. Shared cores and current ZIP downloads use the same correction; foot contacts and toe-forward V coordinates are unchanged.

VFXLab 3.2 adds Blood, Mud, Wet, Poison/GreenSlime, Smoke and Gold alongside Ember. Browser and native load identical styles.js, trail-core.js and transfer textures; native contacts still use real GTA bones and raycasts. The new families remain local visual previews with automatic footwear metadata classification in FiveM.

VFXLab 3.3 refines all six transfer families with complete supersampled sole masks and adds shared visual blood adhesion, rupture and residue driven by sampled foot motion. The existing Ember renderer is preserved.
