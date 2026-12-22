# FiveM Native VFX Lab v0.9
Browser-based native particle authoring laboratory, separate from the Qbox/QBCore server resource. No server or game client is needed for the preview. No proprietary Rockstar asset, existing server resource or private Owner Blink atlas is distributed.

## Native VFX Workbench
The separate `native-lab/fivem_vfx_native_lab` resource uses the actual GTA world, Freemode male/female peds, particle natives and scripted camera. Compose stock or streamed particle effects, test departure/arrival movement of a client-local NPC, adjust native scale/tint/alpha/rotation/timing, and save native playback presets. Production server files are untouched. Download the ZIP from the browser editor or source in this repository. Read the included README for isolated, opt-in installation and validation. Mocked Lua 5.4 tests pass; the actual game has NOT been executed. This is not a replacement for the GTA runtime or an assertion of native visual parity.

## Owner Void V5 / Native VFX Creator (experimental)
A distinct original smoke-dominant blink, with charcoal clouds as the primary mass and brief green electrical accents within them. The 16 native emitters (8 per phase) contain multi-lobed smoke with eroded edges, charcoal billows, drifting ash, localized internal green glows, short jagged forked discharges (105 ms particle lifetime), fine sparks and dissipating floor fog. Green filaments and ribbons are excluded from this preset. Collapse at departure, outward burst on arrival, 250 ms blink. No copied film images or Rockstar assets. Readback at 180 ms departure: 272 particles, approximately 2.99 × 3.06 m; at 150 ms arrival: 310 particles, approximately 2.78 × 3.86 m. These are simulation bounds, not in-game measurements. V3 and V4 releases remain available at /v7/ and /v8/.

The browser plays the two decoded native rules at 3.5 m separation with a 90 ms NPC visibility gap. The departure/arrival tabs edit their own rule, and timeline inspection buttons focus each phase. All 128px sprite textures are embedded in the exported YPT; none are browser-only visual decorations. The native ZIP includes the same binary and local Freemode NPC sequence. Optional native dynamic light remains disabled by default (not rendered in browser). No player teleport, no owner permission changes. V1/V2 projects migrate to paired rules; V3 imports default the new shell/spread/peak controls when absent. Qbox/QBCore independent.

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
node tools/make-native-preview.cjs /tmp/fivemro_owner_void_v5_preview
python tools/pack.py --output standalone.html
```
For the hosted site the root index references assets under v9/; those files are compiled artifacts and source web/ contains the original HTML/CSS/JS. On a static host serve the WASM from the same directory as the engine JS. The source licenses are preserved.

## References to native tooling
- [Cfx Catalyst](https://docs.fivem.net/docs/catalyst/) — official native particle editor, node graph, keyframes and Legacy/Enhanced exports. Import the generated YPT for validation; this lab does not claim Catalyst validation has been performed.
- [CodeWalker particle definitions](https://github.com/dexyfex/CodeWalker/blob/master/CodeWalker.Core/GameFiles/Resources/Particle.cs) and [community YPT keyframe research](https://github.com/krzysiula3000/gta-ypt-research/blob/main/KFPs.md) — useful file-layout and field references.
- [ParticleFX Studio](https://particlefx.studio/fivem) and [Rivo](https://rivo.tools/fivem/particle-creator) — examples of browser-to-FiveM export workflows.
