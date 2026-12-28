EMBER STEPS V3 / FiveM.ro
Drop-in version for fivemro_ember_steps_v2_preview. The directory name intentionally stays unchanged so the existing server configuration and tester export continue working. Keep V2.2 backup OUTSIDE resources.

Browser: https://kotzu.github.io/fivem-native-vfx-lab/devkit/?effect=ember-steps-v3&build=v3
Browser and native share the exact same trail-core.js, profile texture files,
profile quad dimensions, smoke, sparks, ten-slot cap, and fade parameters.
The browser's animated ped and ground contacts are a procedural preview; the
FiveM client uses actual bones, shoe variation and ground raycasts. Camera,
lighting and renderer may differ.

INSTALL: stop fivemro_ember_steps_v2_preview, back up old folder outside resources,
replace the resource directory with this folder, ensure fivemro_ember_steps_v2_preview.
setr vfx_footsteps_preview_enabled 1
F8: embersteps (toggle)
F8: emberinspect (model/collection/local drawable/texture and active profile)
F8: emberprofile list (available profiles)
F8: emberprofile sport | combat | work | formal | barefoot
Associates current shoe's drawable with that profile, all color variants, using
the real ped model + collection name + local drawable index. The shoe is detected
automatically every 350ms and previously mapped footwear restores its profile.
Optional: emberprofile combat texture (calibrate only current color variant).
emberprofile auto (delete the current drawable's local mapping)
emberprofile auto texture (delete the current texture-specific mapping)
embermap (print all locally calibrated mappings as JSON)
emberdebug (2-second live gait diagnostic)
Local mappings persist through client KVP. To distribute them to all players,
copy the printed JSON object into shoe-map.js after globalThis.EmberShoeMap=
Object.freeze(...);. Then distribute the updated resource and restart it.
Default for unmapped shoes is sport. The profiles are original approximate sole
categories, not extracted shoe geometry. Exact individual outsole patterns require
a separately authored/authorized sole mask and association.

Native V2.2 walking/running visually confirmed by the server owner. V3 tests:
node tests/walk-contact.cjs; node tests/trail-test.cjs;
node tests/native-v2-test.cjs; node tests/ember-emissions.cjs;
node tests/shoe-profile-test.cjs. V3 still requires live FiveM retest.
No YPT file is loaded by this resource. No game state, money or inventory effects.

Lab 2.0 adapter: setLabVariant selects V2/V2.2/V3 and optional shoe-profile preview without modifying saved shoe mappings.
