# FiveM.ro Native VFX Lab 1.1 — test server

Standalone GTA V/FiveM resource. It does not depend on Qbox or QB-Core and never changes gameplay health, inventory, money, permissions, position or animations.

## Install on your existing Qbox test server

1. Extract the three `fivemro_*` resource folders into `resources/[local]/`. This package includes Ember V2.2, 10% smaller than V2.1. Stop and replace the old Ember V2 and tester folders if installed; keep a backup outside resources. Do not duplicate resource folders. The optional folder stays outside resources.
2. Add the following after the framework in server.cfg:

```cfg
setr vfx_footsteps_preview_enabled 1
ensure fivemro_ember_steps_preview
ensure fivemro_ember_steps_v2_preview
ensure fivemro_native_vfx_tester
# Example: use the ACE group already assigned to your admin/owner:
add_ace group.admin command.vfxlab allow
```

If you use a separate owner ACE group, replace `group.admin` with that group. ACE command is restricted server-side. If no owner group is configured, use `add_ace identifier.license:YOUR_LICENSE command.vfxlab allow` with your own license identifier. Do not copy the placeholder literally.
3. In the running server console: `refresh`, then `ensure fivemro_ember_steps_preview`, `ensure fivemro_native_vfx_tester`. The V2 trail is already running on your test server. Restart only if needed.
4. Connect, spawn, and type `/vfxlab` in chat (or `vfxlab` in F8). Choose any preset; Play or Play & hide. Esc hides the menu without stopping. `/vfxstop` stops new emissions and trail; old unlooped particles complete their natural lifespan.

## V1.1 hotfix
Removed the root dark color-scheme (a known source of opaque CEF canvases), explicitly set transparent HTML/body, hide the full document body until opening, and added a ready callback. Native FiveM retest is still required.

## Catalog

17 selectable effects: 6 Blink, 6 Rewards, 3 Heal, 2 Ember Trails. 15 original streamed PTFX dictionaries + two native scripted trails, 21 real ped attachment options. The original Void V1 and V1.1 share the same dictionary filename and cannot both be registered in the same stream directory. V1.1 is default. To test V1, stop the resource, back up V1.1, copy `optional-void-v1/fivemro_owner_void.ypt` into `stream/`, restart the resource and reconnect if the old dictionary is cached. Restore V1.1 using the original ZIP afterward.

## Native test checklist

- Ember V2: play & hide, walk and turn. Verify toe-forward orientation, left/right, smoke rising, fade, ground surface contact. Running and stairs are useful secondary tests.
- Blink V6: test Full body at scale 1, all phases; offset 0 places both phases at same ped, or set a few metres to preview the arrival separately without actual movement.
- Reward V6: inspect camera occlusion, body center and vertical beam.
- Bandage V2: defaults to both hands with palm offset. Test walking/turning and different arm poses. Ensure both bones remain aligned.
- Try female and male freemode ped using the server's own appearance system.
- F8 prints YPT dictionary loads and native return counts. A successful native return is not proof of correct rendering; inspect the actual pixels in-game.
- Effects are local-only; production replication and gameplay triggers are intentionally not included.
- This build has static and mock tests, not validation in a live GTA/FiveM renderer. Dynamic lighting is a tester approximation, not the exact original wrapper for each version.

No GTA model files or textures are redistributed by this package. The streamed effects and Ember textures are original lab assets.
