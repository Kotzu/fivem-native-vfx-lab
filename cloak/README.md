# Predator Optical Cloak — three variants — browser prototype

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

## Predator V5 appearance

The visual reference is the original Predator camouflage tests and Joel Hynek's first-person description of concentric inward mattes in [the VFX supervisor interview](https://vfxblog.com/2017/06/12/predator-vfx-optical-red-suit-thermal-camera/). The Crysis still reference shows a finer structured surface on hands and weapon, not a fully erased mesh. The Crysis gameplay video did not play in the research browser; no frame-by-frame video comparison is claimed. [CRYENGINE's shader reference](https://www.cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/1048660) describes CloakLayer as a see-through/aberration shader.

V5 adds eight nested insets generated from the actual actor/equipment mask. Each inset samples eight directions and preserves earlier gaps, approximating inward silhouette mattes. Together they rescale the clean environment around the projected actor center. Limb and bag boundaries change the lens layers. Normal-based refraction adds the surface shape; small motion-dependent interference supplements it. No original clothing colors are sampled during held cloak. This is an original real-time approximation, not the film's exact optical process or Crytek's shader implementation.

The body-wide V4 gray contrast treatment has been removed. On a featureless wall the effect retains a narrow optical edge and grazing highlights, while the central body samples the unchanged background. Detailed original wall and floor patterns are enabled for cloak so refraction can be judged against real scene detail; switch Fond cu detalii off to compare the original plain chamber. The backdrop itself remains static. Changing effects restores the original walls and floor.

Three selectable looks (Subtil, Predator, Intens) use the same geometry mask. Procedural walk/run and actual keyboard movement drive a smoothed motion response. The CPU fallback uses the same inset radii and lens concept, with integer pixel sampling, flat normals and a projected-mask center; its appearance remains approximate.

Activation lasts 1.8 s, sweeping bottom-to-top through a shared height mask for body, bags and held objects. Small normal-dependent offsets break up the front along the surface. Deactivation reverses it. Both controls remain below the scene, transitions reverse from their current coverage and the final state persists independently of the timeline loop/speed.

The external preset format remains `optical-cloak-1`; exports add `visualRevision: predator-5`. The post shader also needs `lensCenter`, the actor bounds center projected into normalized framebuffer UVs. Distances use a 720-pixel reference height. Native geometry and clean-frame integration remain outstanding.

Regression checks cover inward masks/gaps, absence of clothing colors at full cloak, a readable narrow edge on a flat background without tinting its central area, stronger motion refraction, attachment masks, rendering failures, context restoration, mobile controls and bounded render targets.

## Predator V6 — motion reveal

Held cloak now blends only 1% of the optical treatment over the clean frame when motion has settled to zero. This is a shader blend weight, not a measured physical invisibility percentage. Walking (motion .5) raises the optical signal to .7525; running (motion 1) raises it to 1. Refraction, surface interference, the thin outline and grazing highlights all follow this signal. The stationary body retains no clothing color or body-wide contrast fill. Ambient idle breathing does not reveal the cloak.

The optical edge width is reduced from 3.5 to .85 reference pixels, its contrast coefficient from .12 to .035 and its grazing highlight coefficient from .06 to .025. Appearance in V5's section describes the underlying lens only; persistent readability at rest is deliberately replaced by near-invisibility in V6.

Movement ramps up exponentially at 12/s and settles at 7/s, using actual elapsed time. The same response drives body, attached bags and held objects. Walk/Run poses demonstrate motion without translation; WASD translation also drives it. Completed activation remains active while stopping removes the optical reveal. The 1.8 s activation/deactivation sweep remains independent and retains its visible traveling front.

Exports carry `visualRevision: predator-6`. GPU tests compare rest/walk/run against the same textured clean frame, require stationary RGB deviation below 2% of running deviation, reject a visible stationary gray edge on a flat frame and verify that movement keeps the interference animated. UI tests exercise Walk → Idle and WASD → stop while checking cloak remains active. All numerical comparisons are controlled test-scene measurements, not universal percentages for arbitrary backgrounds.

## Three preserved variants (V7)

The Variant selector keeps all three looks independently selectable without interrupting an active cloak, changing the camera or resetting optical strength controls:

- **Adaptiv · dezvăluire în mișcare** (`adaptive`): the V6 behavior, near-invisible at rest and revealed by movement. This remains the default.
- **Predator · contur permanent** (`classic`): the previous V5 look, including its 3.5-reference-pixel optical edge, .12 edge contrast and .06 grazing highlight coefficients. Refraction remains visible at rest.
- **Plasmă · referință sticloasă** (`glass`): the supplied visual reference direction, with stronger refractive thickness, perturbed surface normals, environment reflections, grazing highlights, and a cyan moving activation front. The actual arena and its lighting determine the reflected appearance; a bright outdoor reference is not reproduced as an environment photograph.

The glass variant captures the actor-hidden scene from the actor bounds center into a 128² RGBA8 cubemap. Capture refreshes at 4 Hz, on entering the variant, after context reset or after a sufficiently large position change. The post shader reflects the camera ray about view-space surface normals and converts that ray to world space for cubemap lookup. It combines reflection, screen refraction and restrained specular highlights. It never uses the actor's original clothing albedo in the completed optical material. The capture skips repeated shadow-map updates and restores scene, target and XR state on failures.

The CPU fallback approximates reflection from the clean 2D frame and flat triangle normals; it does not produce the WebGL cubemap. Native rendering would also need an appropriate environment-reflection provider in addition to the previously documented clean image and exact geometry inputs. Native support remains unfinished.

`?variant=adaptive|classic|glass` selects an initial variant. `?light=day|studio|night` selects initial lighting; a direct glass preview can use `?effect=optical-cloak-v1&variant=glass&light=day`. The earlier `v=predator5` link selects Classic if no variant is supplied. Exported presets retain `settings.variant` under visual revision `predator-7`; importing a V5 preset without this field selects Classic and a V6 preset selects Adaptive.

Checks cover distinct renders of all three variants, switching back to identical adaptive output in a fixed scene, bounded RGBA8 capture targets, rollback during cube/mask/post failures including XR restoration, glass rendering after context restoration, selection in exported settings, unchanged active state while switching, and glass initialization on a mobile viewport.

## V8 — clean surfaces and physically thinner outlines

The glass surface now uses the mesh's view normals directly. Its high-frequency normal perturbation, procedural ripple offset and nested silhouette-lens offset have been removed from the glass branch. Flat accessory faces therefore keep a smooth, planar optical response instead of showing the repeated rings/cells seen on the test backpack. Scene reflections remain, with lower reflection gain and reduced specular intensity. The continuous additive grazing glow has also been removed.

All three variants default to an actual .45-reference-pixel inner outline width, replacing the adaptive .85, classic 3.5 and glass 1.05 widths. Outline contrast is not used as a substitute for reducing stroke thickness. The movement reveal and activation timing are unchanged. Classic remains the permanently visible refraction variant and Adaptive remains nearly invisible at rest; both remain selectable.

Exports carry `visualRevision: predator-8`. A fixed scene and camera must produce identical held-glass images at different flow times, preventing the previous animated surface pattern from returning. The software fallback also removes procedural glass offsets and uses the narrower outline width.

The Grosime contur control adjusts `settings.edgeWidth` independently of Intensitate contur (`rim`). Its default is .45 reference pixels; presets retain a manually chosen width. Additive grazing highlights in the Predator branches are restricted to this same inner edge band so they cannot broaden it into a halo. Import/export keeps the chosen width. GPU checks compare the occupied contour pixels at .45 versus 3 reference pixels with unchanged intensity to verify that this is a real width adjustment.

## V9 — remove porcelain lighting

Plasma now uses clean-background refraction only. Its synthetic specular lights, environment reflection blend, reflection gain and material highlights have been removed entirely. This removes the opaque-looking white patches on the head and chest. No lighting lobe or shaded fill is applied to the held cloak. The only added edge term is the narrow signed-contrast contour controlled independently by width and intensity; the cyan activation front remains transient.

The unused cubemap, six extra camera renders and reflection uniforms have also been removed. All variants again use three bounded RGBA8 targets. `glass` remains the internal preset key for compatibility; the visible label is now Plasmă · refracție curată. Adaptive and Classic keep their established behaviors and the thin-outline controls remain.

A held Plasma frame with zero contour intensity must exactly equal the clean frame against a uniform background. This regression rejects specular patches, reflection fill and other material shading. Textured-background tests still require a visible refractive difference. Exports carry visual revision `predator-9`.
