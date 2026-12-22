# FiveM Native VFX Lab v0.14
Browser-based native particle authoring laboratory, separate from the Qbox/QBCore server resource. No server or game client is needed for the preview. No proprietary Rockstar asset, existing server resource or private Owner Blink atlas is distributed.

## VFX Library
The main workspace opens the library of ten distinct published native YPT effects/revisions (Reward Ascension V1, V2, V3 plus Owner Void V1, V1.1, V2, V3, V4, V5, V6). Every card links to its original immutable release inspector and original YPT; V2–V6 also provide the original editable JSON and test resource ZIP. Their native YPT SHA-256 values are in `web/library/catalog.json`; the thumbnails are effect-only, auto-fit stills decoded from the corresponding YPT, not GTA gameplay. V2 and V3 can migrate into the latest editor as editable copies; the original assets are never overwritten. The old technical demo and original local atlas workflow remain available separately without publishing private textures.

The library supports search, published/personal filters, opening editable copies, saving new local snapshots from the editor, downloading each raw project, importing project or backup JSON, collision-safe merges, and downloading a complete archive of published binaries/projects/resources plus all local project snapshots. Personal projects are stored only in this browser (localStorage); export backups to preserve them across devices or browser resets. Adding a published effect is done by adding an immutable release directory and an entry in `tools/build-library.cjs`; build and test using the commands below.

## Reward Ascension / Golden Rare Drop
A dedicated one-shot rare-reward feedback effect, separate from Owner Void. Thirteen authored emitters over two rules: radial floor flash, warm white-gold column, ascending narrow rays, soft rim, crown of sparkles, confirmation burst, glimmering tail. Second rule starts after 460 ms, at the same origin; the reference ped remains visible. The direct browser preview is `/v12/?effect=reward-ascension-v1`. Its native YPT and editable JSON are in the library. Browser rendering is still an approximation.

The Reward Ascension Resource ZIP uses non-networked PTFX attached to the recipient's ped. On a development server, enable `setr vfx_reward_preview_enabled 1` and use `/rewardvfx`. When the trusted reward service has already credited a reward on the server, call `TriggerClientEvent('fivemro:rewardVfx:play', playerSource)`. No payout, chance roll, inventory, client-to-server event, teleport or forced pose is implemented; no actual production server changed. Other clients are not synchronized. Visual events received during playback are coalesced by ignoring duplicates while busy. Native GTA runtime tests (including foot offset while moving) remain necessary.
 
### Reward Ascension V2 — Golden Triumph
The high-impact celebratory version has 16 emitters, a dual floor spark wave, a bright white-gold flash, ascending rays, an aerial crown and falling golden embers. The two rules play on the same player, 540 ms apart. Optional golden dynamic light is enabled by default in the native export only. Direct preview: `/v13/?effect=reward-ascension-v2`. V1 remains immutable at `/v12/?effect=reward-ascension-v1`. No economy logic or sync to observers is implemented. Use an isolated FiveM test environment and never enable both reward preview resources concurrently since they listen to the same event. Native engine validation still required.
 
### Reward Ascension V3 — Radiant Coronation
Replaces granular fireworks with cohesive white-gold shafts, clean luminous rings, a rising halo and a crown arc. Thirteen emitters and around 31 concurrent large, smooth sprites in the sample frames. The six authored, supersampled analytic sprite types are embedded as RGBA pixels in the generated Legacy YPT (four-times subpixel sampling per axis, no Rockstar textures). The editor exposes each smooth sprite type and recompiles, patches the GENERATED dictionary using validated size/offset fields, then decodes that exact output via RageKit before enabling export. The native ZIP includes the same binary. The rings are billboard textures, not actual 3D ground decals. Direct preview: `/v14/?effect=reward-ascension-v3`. Older versions remain immutable. Optional native-only golden illumination remains enabled; GTA runtime and shader validation remain necessary.
 
### Reward Ascension V4 — Cashflow
GTA-inspired white-gold to cash-green reward feedback. Ten emitters, three additional smooth analytic sprite styles (soft surge, silk and wash), no fireworks, crown or scattered sparkles. Two native rules overlap at the same origin with a 300 ms delay so the secondary wave follows the first from feet to upper body. Optional native-only complementary green-white illumination. The moving ellipses are billboard textures, not planar decals. Direct preview: `/v15/?effect=reward-ascension-v4`. Existing releases remain unchanged; real GTA engine validation is still required. Visual-only resource, no award logic or production changes.

### Reward Ascension V5 — Cashflow · Loot Beacon
Preserves V4's ten body emitters and adds two tall loot-beam sprites: a soft cash-green sheath and a warm white/gold core. The 19.5 m geometric height with centre at 9.75 m yields about 18 m of luminous extent including feathered edges. The extended dimensions are patched directly into verified named generated Legacy YPT size keyframes and creation-domain position; therefore no extra browser overlay is needed. The editor allows extended dimensions only for the lootbeam sprite. Wide framing fits the complete beam; Close-up preserves V4's body framing. Direct preview: `/v16/?effect=reward-ascension-v5`. The effect is a billboard, not actual volumetric lighting; verify native GTA shader, bounds/culling, attachment in a test client. No reward logic or changes to the production server.

## Self Heal · Bandage and Medkit
Two separate original GTA-style VFX designs, inspired by the common green healing glow and upward medical plus-sign visual vocabulary. Bandage is a localized waist/torso pulse (6 emitters); Medkit is a more pronounced full-body green pulse, multiple ascending plus symbols and a larger confirmation cross (10 emitters). Both use a mathematically authored, antialiased rounded medical plus sprite embedded in the streamed native YPT and editable particle graph. No copied images. Previews: `/v17/?effect=heal-bandage-v1` and `/v17/?effect=heal-medkit-v1`. Independent visual-only resources use server-origin events `fivemro:healVfx:bandage` and `fivemro:healVfx:medkit` after the trusted heal logic completes. Health, inventory, item use and player animations are not modified; local recipient only. For development, enable `setr vfx_heal_preview_enabled 1` and use `/healbandagevfx` or `/healmedkitvfx`. Native GTA visuals, shader and attachment still need testing. Previous Reward and Owner Void versions remain unchanged.

## Native VFX Workbench
The separate `native-lab/fivem_vfx_native_lab` resource uses the actual GTA world, Freemode male/female peds, particle natives and scripted camera. Compose stock or streamed particle effects, test departure/arrival movement of a client-local NPC, adjust native scale/tint/alpha/rotation/timing, and save native playback presets. Production server files are untouched. Download the ZIP from the browser editor or source in this repository. Read the included README for isolated, opt-in installation and validation. Mocked Lua 5.4 tests pass; the actual game has NOT been executed. This is not a replacement for the GTA runtime or an assertion of native visual parity.

## Owner Void V6 / Native VFX Creator (experimental)
A cinematic refinement of V5: distinct charge, contraction, electrical implosion, blink, erupting arrival, reveal and residual smoke phases. The 16 native emitters (8 per phase) preserve a black-dominant cloud. Smoke travels inward faster with staggered growth and shrinkage; brief forked 95–105 ms electrical arcs and fine glowing sparks peak before the 300 ms transition. Arrival has a short dense burst that breaks into larger outward rolling veils, an ash ejection, and a low ground smoke wave. No ribbon or filament sprites in the preset, no copied film imagery or Rockstar assets. Timeline buttons preview charge, implosion, blink, arrival, reveal and dissipation. V3, V4, and V5 remain at /v7/, /v8/, /v9/.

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
node tools/compile-effect.cjs web/reward-preset.js
node tests/reward-test.cjs
node tools/compile-effect.cjs web/reward-celebration-preset.js
node tests/reward-v2-test.cjs
node tools/compile-effect.cjs web/reward-radiance-preset.js
node tests/reward-v3-test.cjs
node tools/compile-effect.cjs web/reward-flow-preset.js
node tests/reward-v4-test.cjs
node tools/compile-effect.cjs web/reward-beacon-preset.js
node tests/reward-v5-test.cjs
node tools/compile-effect.cjs web/heal-bandage-preset.js
node tools/compile-effect.cjs web/heal-medkit-preset.js
node tests/heal-test.cjs
node tools/build-library.cjs
node tools/build-library-preview.cjs  # Python Pillow required
node tests/library-test.cjs
python tests/run-lua-test.py
node tools/make-native-preview.cjs /tmp/fivemro_owner_void_v6_preview
python tools/pack.py --output standalone.html
```
For the hosted site the root index references assets under v17/; those files are compiled artifacts and source web/ contains the original HTML/CSS/JS. On a static host serve the WASM from the same directory as the engine JS. The source licenses are preserved.

## References to native tooling
- [Cfx Catalyst](https://docs.fivem.net/docs/catalyst/) — official native particle editor, node graph, keyframes and Legacy/Enhanced exports. Import the generated YPT for validation; this lab does not claim Catalyst validation has been performed.
- [CodeWalker particle definitions](https://github.com/dexyfex/CodeWalker/blob/master/CodeWalker.Core/GameFiles/Resources/Particle.cs) and [community YPT keyframe research](https://github.com/krzysiula3000/gta-ypt-research/blob/main/KFPs.md) — useful file-layout and field references.
- [ParticleFX Studio](https://particlefx.studio/fivem) and [Rivo](https://rivo.tools/fivem/particle-creator) — examples of browser-to-FiveM export workflows.

### Bandage V2 — Green Hands
New independent palm-local YPT preset, 6 emitters per hand. The native resource starts the same finite rules on each hand bone and updates two small optional green lights at the live palm midpoints. The reference browser positions are estimated from the bundled CC0 GLB palm vertices; animated skeleton and GTA lighting are not simulated. Use `/v18/?effect=heal-bandage-hands-v2` and the separate server-origin `fivemro:healVfx:bandagehands` event (alternate to V1). Native runtime validation still required; no health or item logic. Original Bandage V1 and Medkit preserved.

### Ember Steps — world-space trail lab
Separate test scene and resource at `/footsteps/`: original heat/scorch textures, shared browser/FiveM JS trail core, 10-mark ring, world-space quad projection and age/rank fade. Browser uses procedural movement of bundled CC0 GLB and flat/ramp reference geometry; it does not emulate GTA animation, collision, shaders or the native client. Node tests cover the same core and execute the real client wrapper with mocked Cfx APIs. Test `/embersteps` on an isolated GTA client before production. No gameplay or server changes. The ZIP is separate from the YPT catalogue.
