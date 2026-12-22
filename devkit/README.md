# FiveM.ro DevKit — Playground 0.1

Independent browser playground for development of FiveM visual effects and standalone NUI. Separate from all existing native YPT and Qbox resources; no changes to production.

- Original light-weight metric test chamber, dynamic shadows, day/studio/night presets, orbit and follow camera, WASD movement.
- Freemode Male/Female selection loads the source GLBs directly from GTAX's public reference repository, pinned to commit `cda393ef2224dd36b1f2959c7e1c13acc90a697e`. Each source file was checked as GLB 2.0, five meshes, five skins sharing the 128-joint Freemode rig, four textures, no embedded animation clips. They are NOT in this repository. No independent license for Rockstar-owned geometry or textures is asserted; load only with authorization. Users may import their own self-contained GLB files locally.
- Meshes and original bone tags/IDs read from the GLB. Bone picking via the inspector or visible markers; offset/scale; root or both hands. Idle/walk/run/hands previews are procedural and do not claim to be native YCD clips. GLB animation clips can be played if present.
- The existing RageKit WASM decodes the original published YPT files and their embedded textures, and samples the particle rules. The inspector previews the selected rule or paired rules at the attachment. No synthetic replacement particles. Missing texture or unsupported non-sprite rules are not rendered. Native particle lighting, GTA shader techniques, per-particle world/local attachment behavior, collision, original GTA animation and exact alpha blending are NOT replicated. Blink two-phase preview plays in-place (not a teleport).
- Export attachment JSON or native Lua snippet using the dictionary basename and rule(s); native bone IDs resolved to indices by GetPedBoneIndex. Browser root represents the floor, GTA entity origin can differ. The "follow bone rotation" control is a browser preview option; verify native offsets/rotation in FiveM. Existing original FiveM resource ZIPs and the full particle authoring editor are linked.
- NUI overlay accepts self-contained HTML/CSS/JS. Sandboxed frame, external network blocked, mock GetParentResourceName and NUI fetch callbacks, SendNUIMessage and log. It does not execute Lua/Qbox or real gameplay events.

Build: from source/model-renderer with Three.js 0.180.0 and esbuild 0.25.10, bundle the editable `devkit-source/main.js` entrypoint as IIFE using esbuild. Reuse `../v12/ragekit-lab.js` and WASM and `../v18/library/catalog.json` from the existing repository. Third-party Three.js license in the compiled file and LICENSE-THREE.txt.

Model selection is intentionally opt-in; no third-party model is redistributed. Native render parity is not established.
