# BoxLab development history

Previous exact volume: [through .1423](docs/archive/2026-12-20-build-1423/DEV_HISTORY.md). Active history carries recent reliability and acceptance evidence; older scopes also remain in the active handoff, roadmap, and checklist.

### .1406–.1408 — three interchange fixes, one device round (2026-12-20)

Cris passed .1405 on iPad at 11:50 AEST. .1406 lets the existing NOM writer read an exact group-only metadata envelope alongside standard BoxLab-exported GLB tint and optional bounded RGBA PNG alpha. .1407 preserves supported native opaque single PNG colour in GLB Base, with image alpha disabled and original bytes intact. .1408 refuses unrepresentable GLB BLEND/MASK where a solid default or geometry fallback would discard transparency. Unknown extensions, mixed finishes with alpha, and mismatched mapped UVs stay guarded; projects and file formats are unchanged.

All 3,935 local tests and the complete real browser File workflow passed. The striped GLB returned to NOM with byte-identical RGBA, matching UVs and the amber solid; the opaque PNG stayed opaque in GLB; the cutout refused without a download or source edit. All three browser specimens were extracted from the delivery ZIP and compared byte for byte. 

Hosted verification (2026-12-20): [Topology #2518](https://github.com/CrisBezz/BoxLab/actions/runs/50567850038) passed all 3,935 tests, the three File interchange cases and four independent pinned Nomad Link cases. [Pages #6185](https://github.com/CrisBezz/BoxLab/actions/runs/50567848619) deployed exact runtime `c23856e`. iPad/Nomad visual verdict pending.

### .1409–.1411 — GLB finishes in the viewport (2026-12-20)

Cris passed .1408 on iPad at 16:24 AEST. Reproduced the viewport gap: Studio/Solid only requested a native NOM surface, so ordinary imported GLB glass and colour fell back to gray even though handoff preserved them. .1409 previews bounded standard PBR solids, including constant BLEND; .1410 uses matching Base UVs and embedded straight RGBA PNG alpha; .1411 displays opaque PNG without letting unused source alpha cut holes. The existing read-only surface owner keeps picking, mesh, project data and export independent, and releases textures, temporary overlays and transparency cues when switching views. Nonstandard maps/extensions, cutouts, stale UVs, evaluated and painted objects keep the previous fallback/owner.

All 3,938 local tests passed. In the real browser, the specimen extracted from the ZIP passed File Import, Studio/Solid active and inactive previews, Clay cleanup, and byte-identical project saves before and after view changes. Hosted and iPad verification pending.

### .1412–.1414 — imported material maps in Studio (2026-12-20)

Cris passed .1411 on iPad at 16:32 AEST. Reproduced that Studio/Solid's conventional GLB surface rejected standard auxiliary textures and showed a gray default. .1412 uses the original read-only UV0 owner for embedded PNG normal detail with glTF derivative-tangent orientation. .1413 keeps roughness G and metalness B in one linear texture with authored factors and the existing shared reflection pool. .1414 adds standard sRGB emissive PNGs with the authored factor; no bloom. It accepts map-only materials and publishes only after all supported maps are ready. Stale/alternate UVs, authored normal tangents not carried by this preview, transforms, extensions and extra maps remain guarded. No project, export, paint, geometry or Helios changes.

All 3,941 local tests passed. The browser File test rechecked the .1411 panes, then imported the extracted .1414 specimen and verified normal scale, shared linear G/B, sRGB emissive and factors, all three view effects returning after Clay, and byte-identical project saves. Cris passed .1414 on iPad at 17:10 AEST; [Topology full suite](https://github.com/CrisBezz/BoxLab/actions/runs/50592181668) and [exact Pages deployment #6188](https://github.com/CrisBezz/BoxLab/actions/runs/50592180457) passed.

### .1415–.1417 — cutout and occlusion previews (2026-12-20)

Audited the remaining gray fallback for standard MASK and occlusionTexture. .1415 previews PNG cutouts using authored alpha × factor and cutoff; surviving pixels are opaque and write depth. Unmasked cutout shadows/cues are suppressed rather than showing the whole unmasked pane. .1416 reads standard UV0 AO from linear R with authored strength. .1417 shares one texture/decode for matching R/G/B and sampler; mismatched samplers stay separate. Reuses the existing overlay, budget and cleanup. No support added to export, UV paint, evaluated geometry, alternately transformed/unsupported textures or Helios.

All 3,944 local tests passed. The touch-sized browser opened the actual ZIP extract through File, rendered the amber behind the cutouts and confirmed real AO darkening, single reusable ORM texture, Clay cleanup and byte-identical project saves. Rechecked .1411 and .1414 in the same runner. Cris passed .1417 on iPad at 17:21 AEST. [Topology #2521](https://github.com/CrisBezz/BoxLab/actions/runs/50595640006) passed 3,944 tests; [Pages #6189](https://github.com/CrisBezz/BoxLab/actions/runs/50595638598) deployed exact runtime.

### .1418–.1420 — diagnose imported texture channels in UV (2026-12-20)

Reconciled the original Nendo/Silo audit: selected modelling rollout closed with M11 .1390. M12 scripting, Face Hinge and broader topology remain optional; gaps in device evidence are not features promised or accepted. The next bundle continues reliability. .1418 shows the explicitly mapped red occlusion channel independently of green roughness and blue metalness. .1419 shows straight source alpha for compatible embedded RGBA PNG BLEND/MASK. .1420 shows the binary MASK at source texels using factor × alpha and the glTF cutoff; white kept, black cut. Alpha/mask inspection is bounded to UV0 non-interlaced RGBA8 PNGs up to 1024px per side. No implied 3D texture filtering, new editor, modified UVs, change to saved projects, or wider export policy. The .1417 specimen serves the device check without another sample.

All 3,947 local tests passed. A touch-sized browser imported the existing .1417 sample through File, opened the UV workspace, checked raw alpha and authored mask pixels, and read distinct R/G/B images through the existing chooser without changing UVs or history. Earlier Studio/Solid specimens passed in the same run. Cris passed .1420 on iPad at 17:29 AEST. [Topology #2522](https://github.com/CrisBezz/BoxLab/actions/runs/50596509193) passed 3,947 tests; [Pages #6190](https://github.com/CrisBezz/BoxLab/actions/runs/50596508366) deployed exact runtime.

### .1421–.1423 — cutout shadows in Studio (2026-12-20)

The .1417 fallback suppressed all cutout shadows to avoid an opaque rectangle. The cutout overlay now casts in Studio (not Solid), using its same UVs, sampling and alpha cutoff; the ordinary body and backface cue remain suppressed. A wholly clipped constant factor casts nothing. The pinned Three packed shadow shader ignores opacity by default, so fractional textured masks apply the authored factor before the same alpha test in one scoped depth material, sharing the existing image. Normal unit-alpha masks use Three's standard depth path. Switching looks releases the scoped material with its owner, without a second image or any project/UV/file export changes. The Shadow Canopies specimen compares a perforated and solid panel above a matte platform.

All 3,948 local tests passed. File Import of the ZIP extract, directional framebuffer with a factor-free negative control, Solid/Clay cleanup, exact project saves and prior UV/Studio checks passed. Cris passed .1423 on iPad at 17:40 AEST. [Topology #2523](https://github.com/CrisBezz/BoxLab/actions/runs/50597198098) passed all 3,948 tests, the directional shadow comparison and four Nomad Link checks; [Pages #6191](https://github.com/CrisBezz/BoxLab/actions/runs/50597196855) deployed exact runtime.

### .1424–.1426 — embedded JPEG material maps (2026-12-20)

Reproduced the gray fallback for self-contained glTF materials with JPEG auxiliary maps, even though native projects retain their bytes. Enabled inspected UV0 JPEG normal, linear packed occlusion/roughness/metalness, and sRGB emissive in the existing Studio/Solid overlay. Authored factors, sampler, alpha/depth and limits remain; JPEG auxiliaries reuse 1024 px / 2 MiB header preflight and 512 px display decodes, without applying photo orientation. A matching packed RGB source still decodes once. Existing colour JPEG and PNG paths are unchanged. This is display-only, not wider export or automatic UV migration. Unsupported UVs, extensions, stale topology, missing or invalid images still fall back without changing the project.

All 3,949 local tests passed. The touch browser imported the exact ZIP extract and verified all three JPEG panels, linear RGB sharing, Clay cleanup and unchanged saved bytes. Prior PNG, UV and cutout shadow regressions passed. Cris passed .1426 on iPad at 18:07 AEST. [Topology #2524](https://github.com/CrisBezz/BoxLab/actions/runs/50598127710) passed 3,949 tests; [Pages #6192](https://github.com/CrisBezz/BoxLab/actions/runs/50598126326) deployed exact runtime.

### .1427 — Shade Bay handoff and honest NOM AO feedback (2026-12-20)

Built one eight-part architectural specimen (frame, platform, glazing, screen, packed JPEG/emissive soffit, AO-only sage liner). The whole-scene check exposed that NOM could silently omit imported AO and turn an AO-only tinted material into the default finish. The original NOM material mapper now keeps supported opaque base colour/roughness/metalness of AO-only sources, without claiming to export AO. The existing File result names visible objects whose embedded AO maps were omitted; hidden/reference and overridden paint are excluded. Base GLB retains the original maps, alpha cutout and tint, while NOM still refuses the named cutout, now explicitly even when its alpha comes from a texture. No new writer or meshing tools.

All 3,950 local tests passed. Browser opened and resaved the ZIP import on a fresh page, verified Studio appearance and exact Base GLB texture bytes, confirmed named NOM refusal without a download, then exported seven parts with exact JPEG emissive, retained sage finish and named AO omissions. Both export routes and the refusal preserved the source project. Cris passed .1427 on iPad at 18:40 AEST. [Topology #2525](https://github.com/CrisBezz/BoxLab/actions/runs/50601084741) passed the Shade Bay check, four Nomad Link checks and all 3,950 tests; [Pages #6193](https://github.com/CrisBezz/BoxLab/actions/runs/50601083831) deployed exact runtime.

### .1428–.1430 — protect the textured GLB return (2026-12-20)

Audited Shade Bay’s exported GLB back into a fresh BoxLab scene. The previous writer could carry texture references onto Evaluated or stale geometry without matching UV coordinates. The original export owner now refuses standard imported texture maps without matching Base UV0, including incomplete layouts and alternate texture UV sets; no download or source edit. Solids, native finish checks, paint and NOM rules stay unchanged. The successful GLB receipt distinguishes imported GLB/glTF finishes from converted native NOM finishes and counts the mapped objects. One cumulative device round reuses the .1427 sample.

All 3,952 local tests passed. The browser verified the named SubD refusal with no download, exact source project, Base GLB receipts, eight-part File re-import at source dimensions, and returned Studio cutout, glass and packed finishes. The earlier Shade Bay NOM path still passed. Hosted and iPad verification pending.

Hosted [Topology #2526](https://github.com/CrisBezz/BoxLab/actions/runs/50603682539) passed all 3,952 tests, the Shade Bay GLB return and NOM handoff, and four Nomad Link checks. [Pages #6194](https://github.com/CrisBezz/BoxLab/actions/runs/50603681489) deployed the exact .1430 runtime. iPad confirmation pending.
