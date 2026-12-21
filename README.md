# FiveM Native VFX Lab v0.2

Browser-based particle and NUI development sandbox for FiveM (GTA V Legacy, Qbox / QBCore). No FXServer or running game client is needed for the preview.

## Run

The single-file `index.html` includes the compiled RageKit 0.3.1 WebAssembly module and an original particle demo. Open via GitHub Pages or download and open locally. Import a lawful local YPT file and/or your own 2048×1024 Owner Blink PNG atlases (8×4, 31 frames) in the inspector. Files are processed locally; GTA assets and private original atlases are not distributed here.

## Renderer boundaries

RageKit actually parses and simulates particle rules. The browser draws sprite particles using Canvas projection, not the complete Rockstar RAGE graphics engine. GTA shaders, HDR, lighting, occlusion, model/trail particles and native post-processing are not reproduced. Vespucci is supported only as an optional imported static background. NUI callbacks are simulated. No claim of pixel-identical rendering or validated live FiveM compatibility is made.

## Rebuild

The source uses C++20 with RageKit v0.3.1, pinned to commit 9d4110ef0fce900787aaeccb52b67fa5402ff41b; the upstream MIT license is in source/LICENSE-RAGEKIT.txt.

```sh
cd source
# Emscripten 4.0.10 and CMake 3.20+ required
emcmake cmake -S . -B build-wasm -DCMAKE_BUILD_TYPE=Release
cmake --build build-wasm -j 6
cp build-wasm/ragekit-lab.js build-wasm/ragekit-lab.wasm web/
node tests/wasm-test.cjs
python tools/pack.py --output ../index.html
```

This repository is a separate preview tool, not a RAGE:MP resource and not server logic. The public demo is deliberately separated from the private Qbox resource.
