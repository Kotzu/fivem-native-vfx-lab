# FiveM.ro VFX Lab 2.0 — synchronized Browser / Native

One catalog (21 presets, 21 native attachment options), shared world graph, shared trail profiles and transferable JSON settings. Browser: https://kotzu.github.io/fivem-native-vfx-lab/devkit/?effect=void-v7-world&build=lab2

## Install (test server)
Stop the previous tester and Ember resource. Back up the old folders OUTSIDE the resource tree; replace all three fivemro_* folders in resources/[local]/ with the included folders. Leave optional-ypt, optional-void-v1 and tests OUTSIDE the resources directory. Do not copy the optional archives into stream. Do not add a duplicate ensure if already configured.

    setr vfx_footsteps_preview_enabled 1
    ensure fivemro_ember_steps_preview
    ensure fivemro_ember_steps_v2_preview
    ensure fivemro_native_vfx_tester
    add_ace group.admin command.vfxlab allow

Use the ACE group already assigned to your server owner if different.
With the server running, use refresh, then ensure the resources, connect and /vfxlab (or vfxlab in F8). Default selects Void Blink V7. Play & hide to inspect the effect in the game. /vfxstop stops new emissions and trails. No actual teleport, health, money, or inventory changes.

## Native status, deliberately honest
- Void Blink V7 is a distinct original black-smoke/emerald world-space effect with the same authored particle graph and textures in browser and native. Its renderer uses runtime textures and DrawTexturedPoly, NOT custom named PTFX dictionaries. This is a new rendition, not a byte-identical conversion of V6. Test rendering in the live client.
- All four Ember versions can be selected. V2 and V2.2 use their original quad sizes; V3 includes automatic calibrated shoe profiles and manual profile preview. V1 is a separate resource.
- All 16 YPT presets remain in the common catalog and are previewable in browser. The 15 distinct dictionaries are preserved in optional-ypt; old V1 conflicts with V1.1 and is archived separately. No streamed custom YPT by default. Playback is disabled by default until the actual engine accepts the file. V6 has a reported native crash, so normal playback remains quarantined. No claim that V6 has been repaired.
- The V7 and ground effects have static + mocked adapter and browser Three.js tests, not live native proof.

## Experimental diagnostic (only after collecting crash log)
Do not enable on production. Send the original crash dialog and tail of the most recent CitizenFX log first. If it is appropriate to isolate dictionary loading in a test instance, copy ONLY the specific dictionary file into a new stream folder inside fivemro_native_vfx_tester, setr vfx_lab_allow_experimental_ypt 1 and restart the resource. In the native menu choose the effect, explicitly confirm and Load dictionary only; F8 logs BEFORE RequestNamedPtfxAsset, dictionary loaded, or failure. Loading itself may still crash a faulty asset. V6 play remains disabled. Remove file and return convar to 0 afterwards. Other YPT playback is experimental and requires explicit confirmation.

## Preset sync
Browser exports a preset JSON; paste it in native menu > Preset JSON > Import settings. Native export shows JSON for copying; save as .json and load via browser Importă preset JSON. Some arbitrary skeleton bone groups available in browser do not exist in the native 21 group selector; import rejects unsupported ones. Loading/importing a configuration does not start native gameplay.
