# FiveM Native VFX Lab v0.7
Browser-based native particle authoring laboratory, separate from the Qbox/QBCore server resource. No server or game client is needed for the preview. No proprietary Rockstar asset, existing server resource or private Owner Blink atlas is distributed.

## Native VFX Workbench
The separate `native-lab/fivem_vfx_native_lab` resource uses the actual GTA world, Freemode male/female peds, particle natives and scripted camera. Compose stock or streamed particle effects, test departure/arrival movement of a client-local NPC, adjust native scale/tint/alpha/rotation/timing, and save native playback presets. Production server files are untouched. Download the ZIP from the browser editor or source in this repository. Read the included README for isolated, opt-in installation and validation. Mocked Lua 5.4 tests pass; the actual game has NOT been executed. This is not a replacement for the GTA runtime or an assertion of native visual parity.

## Owner Void V3 / Native VFX Creator (experimental)
Two distinct native effect rules, in one Legacy dictionary: `fivemro_owner_void_v3_departure` and `fivemro_owner_void_v3_arrival`. The first draws the turbulent dark energy inward, contracts it and leaves subtle residual smoke; the second expands and dissipates the materialization. There are 14 authored emitters (7 per phase), independent phase editing, staggered emission windows, creation/target domains, target mode, randomized size/life/rotation, acceleration, damping and fade-in curves. Black fractured soot replaces the obvious outlined bubbles; new stretched turbulent wisps don't form closed circles. Every 128px sprite is original and embedded into the YPT. The initial effect reaches approx 1.84 × 2.45 m at 180 ms, arrival about 2.18 × 3.41 m at 150 ms in RageKit readback; numbers are a simulation envelope, not in-game measured bounds.

The browser decodes and plays both distinct rules from the exact exported dictionary. Default distance is 3.5 m, arrival starts at 290 ms, and there is a 90 ms NPC visibility gap. The departure/arrival tabs edit their own rule, and timeline inspection buttons focus each phase. Resource ZIP includes the same YPT + local NPC preview sequence; optional native dynamic light uses `DRAW_LIGHT_WITH_RANGE` with a short envelope (off by default because it is not shown in the browser preview). No player teleport, no owner permission changes. V1/V2 project files duplicate their existing layers into the two phases for migration. Qbox/QBCore independent.

**Validation boundary:** tests cover the binary format, correct layer counts, texture decoding, deterministic reimport, edited values and malformed input. They do NOT establish that the generated rule graph and shader bindings load or look correct in GTA V/FiveM. This is not a native GTA runtime renderer. For engine-side visual validation, use [Cfx Catalyst](https://docs.fivem.net/docs/catalyst/) or an isolated FiveM client; do not deploy experimental YPTs in production.
 
## Real asset import
The default scene displays a textured CC0 human GLB, licensed by Mint (see asset NOTICE); it is an explicitly labeled scale reference, not a GTA asset. WebGL loads the full GLB; a CPU fallback reads the real mesh, UVs and embedded diffuse texture and rasterizes its triangles with depth approximation. Real GTA geometry is optional and appears when a local or authorized HTTPS asset is imported. Native binary .ydr, .ydd, .yft (environment) and .ytd (.ydd index is selectable), or self-contained GLB are decoded locally by the pinned RageKit WebAssembly library. Choose GLB for an assembled environment and a complete posed character. For exterior map placements, select .ymap, .ydr and .ytd together, optionally .ytyp to resolve archetypes. The coordinates retain the real source placement relative to the selected GTA origin; HD/orphan HD entities are imported, MLO instances and other LODs are omitted and missing drawable references are reported. Freemode components can be combined from native files; the exporter does not reconstruct the complete ped outfit/rig or animations. Textures are decoded and embedded into glTF by RageKit and rendered by Three.js. Downloaded files remain in memory; no upload. URL mode requires HTTPS direct file requests with server CORS permission and authorization to use the assets.

## Renderer
WebGL uses depth-tested geometry and particle sprites, with camera, playback, timeline, scale. It uses PBR-style materials, not Rockstar shader bytecode or actual timecycle lighting. Effect rule simulation comes from RageKit v0.3.1; rendering is an approximation, not pixel-identical to FiveM. The original synthetically authored particle demo is a diagnostic only, and the previous schematic scene is opt-in. Actual visual compatibility requires native testing. Owner Blink PNG atlases can be imported separately; NUI preview remains isolated with mock callbacks.

## Rebuild
RageKit 0.3.1 pinned at 9d4110ef0fce900787aaeccb52b67fa5402ff41b (MIT); Three.js 0.180.0 (MIT).
```sh
cd source
# Emscripten 4.0.10 and CMake 3.20+ required
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm -j 6
cp build-wasm/ragekit-lab.js build-wasm/ragekit-lab.wasm web/
cd model-renderer
npm ci
npx esbuild scene.js --bundle --format=iife --minify --legal-comments=inline --outfile=../web/real-scene.js
cd ..
node tests/wasm-test.cjs
node tests/creator-test.cjs
python tests/run-lua-test.py
node tools/make-native-preview.cjs /tmp/fivemro_owner_void_v3_preview
python tools/pack.py --output standalone.html
```
For the hosted site the root index references assets under v7/; those files are compiled artifacts and source web/ contains the original HTML/CSS/JS. On a static host serve the WASM from the same directory as the engine JS. The source licenses are preserved.

## References to native tooling
- [Cfx Catalyst](https://docs.fivem.net/docs/catalyst/) — official native particle editor, node graph, keyframes and Legacy/Enhanced exports. Import the generated YPT for validation; this lab does not claim Catalyst validation has been performed.
- [CodeWalker particle definitions](https://github.com/dexyfex/CodeWalker/blob/master/CodeWalker.Core/GameFiles/Resources/Particle.cs) and [community YPT keyframe research](https://github.com/krzysiula3000/gta-ypt-research/blob/main/KFPs.md) — useful file-layout and field references.
- [ParticleFX Studio](https://particlefx.studio/fivem) and [Rivo](https://rivo.tools/fivem/particle-creator) — examples of browser-to-FiveM export workflows.
