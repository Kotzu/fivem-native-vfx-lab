# FiveM.ro Native VFX Workbench 0.5
Standalone, framework-agnostic **development-only** resource for GTA V Legacy/FiveM. This runs actual game-native particles on a local `mp_m_freemode_01` or `mp_f_freemode_01` ped with a scripted GTA camera. It is not the GitHub Pages renderer.

## Independent QA host
Use a separate licensed GTA V + FiveM client and test FXServer. Do not install on production. Put the **fivem_vfx_native_lab** folder under the test server's resources. In the **test** server.cfg:
```cfg
setr fivem_vfxlab_enabled 1
add_ace group.admin command.vfxlab allow
ensure fivem_vfx_native_lab
```
The second line is an example of a development ACE grant for a group YOU control; assign your test account to that group according to your isolated server configuration. The command uses restricted FiveM ACE; no Qbox/QBCore requirement. This is not a production owner permission system. No global access, routing bucket, weather, player model or teleport changes.

Join the test server, stand in an open, empty area on foot, then run `/vfxlab`. Choose a stock PTFX preset, model, layer configuration, single spawn or blink, and Run. Drag the native viewport to orbit, scroll to zoom, stop to cancel, Esc/× to close. Compare the same camera and effect with browser playback. Native log distinguishes dictionary load and native start results, but only your eyes and game capture confirm visuals.

## Custom YPT workflow
1. Create a YPT in the browser or Cfx Catalyst. **Prefer Catalyst validation** of custom rule/shader data.
2. On the isolated test server, create a SEPARATE streaming resource with `fxmanifest.lua` containing `fx_version 'cerulean'` and `game 'gta5'`. Put the YPT in its `stream/` folder. For Enhanced use the correct Enhanced format and separate stream folder instead; the browser exports Legacy only.
3. Ensure/restart the streaming resource before opening the lab. Choose Custom streamed YPT and set the exact dictionary filename (without extension) and effect rule. Select a single burst first, then test blink.
4. Save the native preset JSON to repeat experiments. A browser authoring project JSON and a native playback preset JSON are DIFFERENT formats.

Compiled experimental YPTs are NOT bundled into this native lab. No existing game asset is distributed. Stock presets refer to existing named game effects: names documented in community lists; native engine behavior, tint overrides, and exact availability can vary by build.

## QA boundary
Lua 5.4 syntax and mocked runtime tests cover opt-in command, local spawn, two-phase playback, cancellation, input validation and cleanup. No actual GTA V process was available to run this resource; native shader binding, native effect playback, visibility and game visual acceptance remain **unverified**. Do not use in production until manually validated. Stock effect tint and alpha overrides may be ignored by some native effects. Native bursts cannot be rewound or individually stopped; Stop cancels future phases and loop handles. The only modified entity is the temporary local NPC; game world and player are unchanged.

Docs: https://docs.fivem.net/docs/catalyst/ ; https://docs.fivem.net/docs/catalyst/example-project/ ; https://docs.fivem.net/natives/
