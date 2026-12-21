# FiveM Native VFX Lab v0.6
Browser-based native particle authoring laboratory, separate from the Qbox/QBCore server resource. No server or game client is needed for the preview. No proprietary Rockstar asset, existing server resource or private Owner Blink atlas is distributed.

## Native VFX Workbench
The separate `native-lab/fivem_vfx_native_lab` resource uses the actual GTA world, Freemode male/female peds, particle natives and scripted camera. Compose stock or streamed particle effects, test departure/arrival movement of a client-local NPC, adjust native scale/tint/alpha/rotation/timing, and save native playback presets. Production server files are untouched. Download the ZIP from the browser editor or source in this repository. Read the included README for isolated, opt-in installation and validation. Mocked Lua 5.4 tests pass; the actual game has NOT been executed. This is not a replacement for the GTA runtime or an assertion of native visual parity.

## Owner Void V2 / Native VFX Creator (experimental)
A layered black-and-emerald blink inspired by the broad visual language of dark magic, not a recreation of any film frames or existing assets. The default preset contains 8 original emitter rules and 375 particles per burst: turbulent black smoke, emerald plasma, soft swirling ribbons, dark-core krackle, shadows, diffuse pulse, motes, and ground fog. Initial/peak/end size, aspect, randomized rotation and size, vertical acceleration, lifetime, count, colour and alpha are emitted as native particle keyframes and behaviours. Each rule embeds an original 128 × 128 RGBA sprite. The smoke and ribbons move via particle rotation and size/velocity curves; no unsupported flipbook/clipregion data is assumed.

The browser plays two decoded instances at 3.5 m separation, with 240 ms between their starts, 90 ms NPC visibility gap, editable timing and distance, and timeline inspection buttons. At 160 ms automated readback reports an approximate 2.57 × 2.93 m particle envelope. No browser-only decorative layers are added to the exported effect. Compile writes a Legacy RSC7/68 binary with the RageKit writer, opens those exact bytes and previews the decoded effect. Resource ZIP packages the same generated YPT and a local-only Freemode NPC script with the same departure/arrival timing, distance and scale (quantized by GTA frame/tick scheduling). Save/Open Project preserves authoring values; prior V1 project files migrate their older properties. The test command is disabled unless `setr vfx_preview_enabled 1` is set in an isolated development server. No player teleport, owner permission or production changes.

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
node tools/make-native-preview.cjs /tmp/fivemro_owner_void_v2_preview
python tools/pack.py --output standalone.html
```
For the hosted site the root index references assets under v6/; those files are compiled artifacts and source web/ contains the original HTML/CSS/JS. On a static host serve the WASM from the same directory as the engine JS. The source licenses are preserved.

## References to native tooling
- [Cfx Catalyst](https://docs.fivem.net/docs/catalyst/) — official native particle editor, node graph, keyframes and Legacy/Enhanced exports. Import the generated YPT for validation; this lab does not claim Catalyst validation has been performed.
- [CodeWalker particle definitions](https://github.com/dexyfex/CodeWalker/blob/master/CodeWalker.Core/GameFiles/Resources/Particle.cs) and [community YPT keyframe research](https://github.com/krzysiula3000/gta-ypt-research/blob/main/KFPs.md) — useful file-layout and field references.
- [ParticleFX Studio](https://particlefx.studio/fivem) and [Rivo](https://rivo.tools/fivem/particle-creator) — examples of browser-to-FiveM export workflows.
