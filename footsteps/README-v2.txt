EMBER STEPS V2 / FiveM.ro
Local client-only visual resource. Qbox/QBCore independent.
Separate from the preserved V1 resource. Disable V1 before enabling V2.
Development server: ensure fivemro_ember_steps_v2_preview
setr vfx_footsteps_preview_enabled 1
Use /embersteps to toggle local visual preview.
Explicit client integration: exports['fivemro_ember_steps_v2_preview']:setEnabled(true)
No server events or permissions changed. No game state, money, or inventory effects.
Original procedural PNGs, shared world-space quad, contact, cooling and emission math.
Ten footprint slots. Each has up to four soft rising smoke wisps + two tiny embers.
Maximum 160 textured triangle calls, usually fewer because emissions expire independently.
Smoke is a camera-facing vertical textured polygon, not an engine particle dictionary.
Native contact samples foot/toe and ground shape tests. Native RAGE rendering and performance require in-game validation.
Tests: node tests/trail-test.cjs; node tests/native-v2-test.cjs; node tests/ember-emissions.cjs
