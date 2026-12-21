# FiveM Native VFX Lab v0.5.1
Browser-based native particle authoring laboratory, separate from the Qbox/QBCore server resource. No server or game client is needed for the preview. No proprietary Rockstar asset, existing server resource or private Owner Blink atlas is distributed.

## Native VFX Workbench
The separate `native-lab/fivem_vfx_native_lab` resource uses the actual GTA world, Freemode male/female peds, particle natives and scripted camera. Compose stock or streamed particle effects, test departure/arrival movement of a client-local NPC, adjust native scale/tint/alpha/rotation/timing, and save native playback presets. Production server files are untouched. Download the ZIP from the browser editor or source in this repository. Read the included README for isolated, opt-in installation and validation. Mocked Lua 5.4 tests pass; the actual game has NOT been executed. This is not a replacement for the GTA runtime or an assertion of native visual parity.

## Native VFX Creator (experimental)
The browser viewport can play a single instance or two decoded instances with an editable blink distance and gap. The reference mesh disappears briefly and reappears at the destination; this is a preview, not gameplay code. Create up to eight burst sprite emitter layers with editable count, lifetime, start delay, domain, speed, size curve, color and alpha curve. Three procedural original texture styles are embedded in the resulting dictionary. Compile writes a real Legacy RSC7 version 68 binary with the RageKit writer, immediately reopens those exact bytes, and then previews the decoded effect. Export YPT or a standalone development-only resource ZIP; Save/Open Project preserves authoring values. The test command is intentionally disabled unless `setr vfx_preview_enabled 1` is set in an isolated development server. No owner permission or teleport code is implemented.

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
python tools/pack.py --output standalone.html
```
For the hosted site the root index references assets under v51/; those files are compiled artifacts and source web/ contains the original HTML/CSS/JS. On a static host serve the WASM from the same directory as the engine JS. The source licenses are preserved.
