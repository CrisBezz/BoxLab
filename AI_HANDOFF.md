# BoxLab current handoff
Updated 2026-12-07 | Runtime .1305 user PASS; .1303/.1304 failed; .1302 accepted.

## Current state
- main runtime 0.36.18.1305; user PASS, protected directional Group1 inward corner. .1303 and .1304 three-face shoulder fixes user FAIL: transverse cuts/wrong direction remained. .1302 Same Facegroup and .1301 Vertex Path user PASS on 6 December 2026; .1300 UV7 remains accepted.
- UV6 .1296 PASS and UV7 .1300 PASS for bounded supported paths. Native independent Base layered/image/scalar paint and imported single-material GLB/NOM PNG UV0 maps can be migrated through Auto/Guided/Seam Unwrap. Preserve source-corner mapping, editable layers/masks/source recipes, material factors, shared map references, alpha, two-pixel padding, one checkpoint, Undo/Redo, Save/Open/export, nonmutating preview/Cancel/refusal.
- UV7 limits: at most eight square PNG images, 16–1024 px, 2 MiB each source, 8 MiB each output, 24 MiB output pool. Alternate UV sets, transforms, JPEG, displacement, arbitrary attributes, multi-material, stale/overlapping/incomplete correspondence remain guarded. Future expansion is separate, not a reason to drop resources.
- .1279 inward extrusion accepted; .1280 rejected and reverted. User supplied three-face inward shoulder screenshots and model; .1303/.1304 post-cut retopology failed on device. .1305 user PASS ("holy grail" long-needed fix); conditionally uses the existing connected extrusion owner for the three-face corner when a full two-way oriented displayed-surface check matches the finite cut. Unproven cases retain the original cut. .1283 Boolean PASS, .1277 Knife PASS, .1296 UV6 PASS and .1300 UV7 PASS remain protected.
- Retopo: existing reference-only/empty scene workflow, drawn quads/tris/N-gons, ribbons, X/zigzag, guided patches, surface Relax and Save/Open. Retain manual deterministic workflow; no proprietary AI predictor promised.
- Native evaluated Mirror/SubD, linked Make Unique, live Array/Boolean already exist. Production subdivision stays JavaScript; prior WASM comparisons LAB_ONLY.
- Standalone HeliosStudio has separate release state; inspect its main before changing shared integration. Do not assume it matches BoxLab.
- Intermittent right-side visibility previously reported, not conclusively diagnosed; preserve existing diagnostic/stability path. Reopen only on fresh evidence.

## Next work
Build .1305 addresses the .1304 FAIL: the red selected faces move inward and sidewalls must follow that movement. Existing connected extrusion yields six longitudinal quads and a 22-vertex/18-face result for the reproduced 15-vertex/12-face input. The candidate is accepted only if closed, oriented triangle coverage matches the finite cut both ways, surface area and volume agree. Other cuts retain the restored .1279 finite kernel; the failed .1303/.1304 post-cut shoulder rewrite was removed. Group1 in the supplied project names the three target faces. User confirmed PASS .1305; preserve this exact Group1 directional-corner result as a protected modelling contract.
Next /nextbuild: continue source/UI/test audit of proposed gaps in ROADMAP, then implement only confirmed missing/high-value functionality. Circle, Vertex Slide, triangle-pair cleanup, selection Grow/Shrink/Connected/Invert/Convert, Loop/Ring/Boundary, Mesh Health and UV Stitch/equal density are not new tools. See docs/DEVELOPMENT_REFERENCE.md and docs/NENDO_SILO_AUDIT.md.

## Reading
Read AI_WORKFLOW, ROADMAP and TEST_CHECKLIST; recent DEV_HISTORY only. For exact older contracts or build evidence use docs/DEVELOPMENT_REFERENCE.md and the immutable archive index. Protected user device result: .1305 longitudinal sidewalls in the Group1 three-face inward drag; no green-marked transverse cuts. Additional paths still require their own checks. Verify actual main/live before next release.

## Protected owners
Preserve original EditableMesh, scene/history, active/inactive render and project/UV/paint owners; original Multi pin, frozen betas, accepted Pencil gestures, component selection, tool-session/UV/Retopo/paint owners. Detailed historical protections remain searchable in archive. See TEST_CHECKLIST before touching any protected subsystem.
