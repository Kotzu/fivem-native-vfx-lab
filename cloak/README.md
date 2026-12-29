# Predator Optical Cloak V4 — browser prototype

VFX Lab now includes Optical Cloak. The browser uses every visible mesh under the actor, its deformed skinned triangles, and every attached object to generate the silhouette. The mask encodes view normals in RG, normalized world height in B and coverage in A. The same geometry depth-tests against arena objects. The clean background is rendered with the whole actor group hidden. The original, clean and mask frames feed the shared refraction shader in shared/cloak.js.

## Preview

Select Predator Cloak and load Male/Female or an embedded GLB. The effect begins switched off, with the character visible. Activate and Deactivate are always available below the scene, including on mobile, with an explicit OPRIT / ACTIV / transition status. Activate runs an 1.8 s bottom-to-top transition and stays cloaked. Deactivate reverses the transition and stays visible, even with timeline Loop enabled. Reversing an unfinished transition starts from its current coverage. The generic timeline is hidden for cloak; activation controls are independent of playback loops. Motion increases shimmer. Toggle Suprapune conturul de verificare to inspect a green silhouette overlay. The arena remains visible in this diagnostic view. Select backpack/dufflebag, tactical vest and a handheld object. The test attachments are original, deliberately simple meshes. They are geometry tests, not imported GTA equipment. Choose Aim in the Ped tab to test aiming. To preview your own outfit, import its rigged GLB. Accessories can be imported separately at their original metre scale with their local origin at the attachment point. Switching accessory type immediately changes the mask. Procedural animation is a preview and does not replace GTA animations.

The WebGL renderer supports skinned meshes, morph targets, material sides and texture alpha cutouts. The CPU fallback uses the actual projected triangles but flat normals and triangle-level transparency. Its appearance and performance are reduced. The browser is not a GTA runtime.

## FiveM compatibility and remaining work

This prototype is **not yet a working native cloak for arbitrary outfits**. The browser geometry is directly available to Three.js. Standard FiveM scripts do not provide this project with the equipped character's skinned triangles. Copying GLSL alone does not solve the mask input. The shared shader and input contract are provided to keep native compositing consistent. No assertion of 1:1 native output or stability has been made.

The development resource native/ inspects the actual local ped and objects recursively attached to it. It includes the current weapon entity, component/prop variations, palette and face features. It exports describeLocalGeometry and validateExactGeometry. It never hides the character. Validation requires matching model, parent and appearance for every entity in a current exact geometry frame. An unsupported accessory, weapon or outfit blocks a prospective activation instead of rendering a capsule/bounding box. Runtime skeleton transforms, head blends/overlays, LODs, animation deformation and visibility/occlusion remain part of the future geometry provider's responsibilities. Appearance signatures do not by themselves prove pixel accuracy.

To finish native integration, prepared matching geometry for equipped clothes and accessories must be registered and animated from the actual runtime skeleton, or an engine-supported exact mask provider must be supplied. The native NUI renderer must receive a clean game framebuffer and depth-correct mask, use this exact shader, and be validated on the target FiveM build. None of those inputs are fabricated here. This resource does not install ReShade, replace GTA shaders, request entity control or change networking/gameplay.

Browser export preserves optical parameters and explicitly sets nativeValidated=false and requires=fivem-exact-geometry-provider. It is not installable as a native visual preset in Lab 3.0. Do not copy it over a working Ember resource. Native finalization remains outstanding.

## Rendering repair
The WebGL2 shader uses revealAmount because active is reserved in GLSL ES 3.00. The mask diagnostic overlays the scene instead of replacing it with black and white. The renderer restores scene state and displays the ordinary scene plus an error message if a shader or framebuffer fails. Reselecting Optical Cloak retries a failed pass.

All three offscreen targets use RGBA8 without optional float extensions, at most 1,500,000 pixels and 2048 pixels per side. The visible canvas is limited to 2,073,600 pixels. Framebuffers are checked after allocation, old equipment mask materials are released, and the mask pass does not update shadow maps. Context restoration resets the cloak targets automatically. Instanced and batched equipment transforms are included in the mask. Refraction waves have their own clock and keep moving while the transition timeline is paused, including in the software preview.

## Reproduce the checks

From this directory:

```sh
npm ci
npx playwright install chromium
npm run build
npm test
npm run test:gpu
npm run test:models
npm run test:browser
```

Set `CHROMIUM_PATH` to an existing Chromium executable to use it instead of Playwright's downloaded browser. Test models are downloaded from the same pinned upstream source as the preview and remain untracked. The GPU suite covers shader compilation, mask overlay, instanced equipment, moving waves, rollback after failure in each of four render passes, incomplete framebuffers, target size limits, and context loss/restoration. The full browser suite uses the actual rigged Freemode models and equipment controls.

## Predator V4 appearance

Three selectable looks (Subtil, Predator, Intens) share the exact same geometry mask. Predator is the default: a persistent normal-driven refractive silhouette at rest, stronger distortion and grazing highlights in motion, and a fine heat-like field instead of broad liquid waves. A curvature-shaped contrast treatment keeps the optical body readable against plain backgrounds without reintroducing clothing textures. Water caustics and the continuous bright silhouette rim have been removed. Procedural walk/run poses and keyboard movement both drive a smoothed motion response.

The 1.8 s activation sweep travels bottom-to-top on a shared world-height mask for body, bags, and held objects. Deactivation travels top-to-bottom. Its normalized half-width is .015, with a pale highlight blended at 30%, matching the visual transition described in the supplied reference. Completed activation stays active and deactivation stays off, regardless of timeline Loop. Manual switching keeps its real-time 1.8 s duration independently of the timeline speed setting. The buttons remain available outside inspector drawers and can reverse a partial transition.

Distortion uses a 720-pixel reference height. Full-cloak rendering samples the clean scene without original clothing colors; actor shadows fade with coverage. The CPU fallback uses the same wave field, coverage timing, motion response, and optical controls, with its documented lower rendering fidelity.

The external preset format remains `optical-cloak-1`; exports add `visualRevision: predator-4`. Native geometry validation is still required.

The GPU regression suite checks that the held camouflage remains visibly different from a plain background, as well as being more visible in motion. Browser checks cover the longer transition and persistence after it has finished.
