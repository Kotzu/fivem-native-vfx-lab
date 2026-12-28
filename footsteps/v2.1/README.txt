EMBER STEPS V2.1 / FiveM.ro
Drop-in update for fivemro_ember_steps_v2_preview. Same resource name.
This version preserves the original V2 smoke, particles, 10-footprint limit,
age/fade and high-speed running detection. Native footprint dimensions are 10%
smaller (0.342 x 0.522 m textured quad; the actual visible sole is smaller).
Adaptive slow walking combines toe clearance, recent low-height envelope,
world-space toe movement, per-foot rearming, and settled-foot detection.
No game state, money, or inventory effects; local client only.
INSTALL: stop fivemro_ember_steps_v2_preview, back up its existing folder
outside resources, replace with this folder, ensure fivemro_ember_steps_v2_preview.
setr vfx_footsteps_preview_enabled 1
F8: embersteps (toggle); emberdebug (enable/disable 2-second F8 diagnostic).
Tests: node tests/walk-contact.cjs, tests/trail-test.cjs,
tests/native-v2-test.cjs, tests/ember-emissions.cjs.
Native V2 was visually verified by the server owner. V2.1 adaptive walking
is validated with synthetic gait samples and mock native calls, pending live retest.
