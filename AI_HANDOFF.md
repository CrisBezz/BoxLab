# BoxLab current handoff
Updated 2026-12-07 | Runtime .1304 pending device feedback; .1303 failed; .1302 accepted.

## Current state
- main runtime 0.36.18.1304; device feedback pending. .1303 three-face shoulder fix user FAIL: angled cuts appeared in wrong places. .1302 Same Facegroup and .1301 Vertex Path user PASS on 6 December 2026; .1300 UV7 remains accepted.
- UV6 .1296 PASS and UV7 .1300 PASS for bounded supported paths. Native independent Base layered/image/scalar paint and imported single-material GLB/NOM PNG UV0 maps can be migrated through Auto/Guided/Seam Unwrap. Preserve source-corner mapping, editable layers/masks/source recipes, material factors, shared map references, alpha, two-pixel padding, one checkpoint, Undo/Redo, Save/Open/export, nonmutating preview/Cancel/refusal.
- UV7 limits: at most eight square PNG images, 16–1024 px, 2 MiB each source, 8 MiB each output, 24 MiB output pool. Alternate UV sets, transforms, JPEG, displacement, arbitrary attributes, multi-material, stale/overlapping/incomplete correspondence remain guarded. Future expansion is separate, not a reason to drop resources.
- .1279 inward extrusion accepted; .1280 rejected and reverted. User supplied a three-face inward shoulder model; .1303 diagonal replacement failed device placement. .1304 removes only the three straight shoulder seams and retains the existing marked outer-to-red corner edges. .1283 Boolean PASS, .1277 Knife PASS, .1296 UV6 PASS and .1300 UV7 PASS remain protected.
- Retopo: existing reference-only/empty scene workflow, drawn quads/tris/N-gons, ribbons, X/zigzag, guided patches, surface Relax and Save/Open. Retain manual deterministic workflow; no proprietary AI predictor promised.
- Native evaluated Mirror/SubD, linked Make Unique, live Array/Boolean already exist. Production subdivision stays JavaScript; prior WASM comparisons LAB_ONLY.
- Standalone HeliosStudio has separate release state; inspect its main before changing shared integration. Do not assume it matches BoxLab.
- Intermittent right-side visibility previously reported, not conclusively diagnosed; preserve existing diagnostic/stability path. Reopen only on fresh evidence.

## Next work
Build .1304 corrects the failed .1303 topology. The supplied mesh already has the three marked diagonal outer-to-red corner edges. The cut owner now joins the adjoining patches across the unwanted straight seams, anchors each displayed fan at the original corner, and checks surface area, volume and manifold validity. Result has 26 vertices/15 faces. Other cuts retain the existing kernel. Device test pending.
Next /nextbuild after feedback: continue source/UI/test audit of proposed gaps in ROADMAP, then implement only confirmed missing/high-value functionality. Circle, Vertex Slide, triangle-pair cleanup, selection Grow/Shrink/Connected/Invert/Convert, Loop/Ring/Boundary, Mesh Health and UV Stitch/equal density are not new tools. See docs/DEVELOPMENT_REFERENCE.md and docs/NENDO_SILO_AUDIT.md.

## Reading
Read AI_WORKFLOW, ROADMAP and TEST_CHECKLIST; recent DEV_HISTORY only. For exact older contracts or build evidence use docs/DEVELOPMENT_REFERENCE.md and the immutable archive index. Current user device checks: .1304 correct corner placement, removed straight shoulder seams, and prior .1279 cuts. Verify actual main/live before next release.

## Protected owners
Preserve original EditableMesh, scene/history, active/inactive render and project/UV/paint owners; original Multi pin, frozen betas, accepted Pencil gestures, component selection, tool-session/UV/Retopo/paint owners. Detailed historical protections remain searchable in archive. See TEST_CHECKLIST before touching any protected subsystem.
