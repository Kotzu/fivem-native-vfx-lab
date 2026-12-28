# FiveM.ro VFX Lab 2.1 — Reward Beacon native hotfix

The archived Reward Ascension V6 YPT is unchanged and remains blocked in native by default, as do the other custom YPTs. Reward Ascension V7 · Native Beacon is a new rendition using the same world-space quad renderer as Blink V7 and shared graph/textures with the browser. At scale 1, the 17.5 m beam begins 1.90 m above the model floor, with luminous core, green halo, expanding floor rings and smooth rising ribbons. No custom YPT loaded, no health, monetary, inventory or teleport operation. At larger scales beam length increases but the beam base stays above the head. Other attachments can be previewed via the native bone menu.

## Install on your test server
1. Stop **only** `fivemro_native_vfx_tester` in the server console.
2. Keep the existing Ember resources. Back up the old tester directory OUTSIDE your resources tree.
3. Replace the existing `fivemro_native_vfx_tester` directory with the one in this zip.
4. In server console: `refresh`, then `ensure fivemro_native_vfx_tester`. Do not add a duplicate ensure to server.cfg.
5. In game: `/vfxlab` → Reward → Reward Ascension V7 · Native Beacon → set scale 1.00× → Play & hide. Front camera is close; look up or move camera back to see the full beam. `/vfxstop` stops playback.

Browser preview: https://kotzu.github.io/fivem-native-vfx-lab/devkit/?effect=reward-ascension-v7-world&build=v21
Native renderer adapter, shared graph and browser mesh tests passed locally. No live GTA V/FiveM engine available here, so confirm appearance and stability ingame. Do not enable experimental YPT as a workaround for the disabled V6 Play button.
