# BoxLab current handoff
Updated 2026-12-06 | Runtime .1301 pending device feedback; .1300 accepted.

## Current state
- main runtime 0.36.18.1300; user PASS on 6 December 2026. Previous acceptance record: 8cd1a10ceeab31dfe9b04152ca0426a6d017d62e. Live Pages .1300 was recorded by that handoff; this documentation-only reset does not deploy new runtime bytes.
- UV6 .1296 PASS and UV7 .1300 PASS for bounded supported paths. Native independent Base layered/image/scalar paint and imported single-material GLB/NOM PNG UV0 maps can be migrated through Auto/Guided/Seam Unwrap. Preserve source-corner mapping, editable layers/masks/source recipes, material factors, shared map references, alpha, two-pixel padding, one checkpoint, Undo/Redo, Save/Open/export, nonmutating preview/Cancel/refusal.
- UV7 limits: at most eight square PNG images, 16–1024 px, 2 MiB each source, 8 MiB each output, 24 MiB output pool. Alternate UV sets, transforms, JPEG, displacement, arbitrary attributes, multi-material, stale/overlapping/incomplete correspondence remain guarded. Future expansion is separate, not a reason to drop resources.
- .1279 inward extrusion accepted; .1280 rejected and reverted; no active inward-extrusion redevelopment request. .1283 Boolean PASS, .1277 Knife PASS, .1296 UV6 PASS and .1300 UV7 PASS remain protected along with earlier accepted behavior.
- Retopo: existing reference-only/empty scene workflow, drawn quads/tris/N-gons, ribbons, X/zigzag, guided patches, surface Relax and Save/Open. Retain manual deterministic workflow; no proprietary AI predictor promised.
- Native evaluated Mirror/SubD, linked Make Unique, live Array/Boolean already exist. Production subdivision stays JavaScript; prior WASM comparisons LAB_ONLY.
- Standalone HeliosStudio has separate release state; inspect its main before changing shared integration. Do not assume it matches BoxLab.
- Intermittent right-side visibility previously reported, not conclusively diagnosed; preserve existing diagnostic/stability path. Reopen only on fresh evidence.

## Next work
Build .1301 adds Vertex Path in the existing selection context: select exactly two vertices to select the shortest geometric route along mesh edges. Disconnected endpoints leave selection unchanged. Automated gates are recorded in DEV_HISTORY; device PASS is pending.
Documentation is now separated. Next /nextbuild: continue source/UI/test audit of proposed gaps in ROADMAP, then implement only confirmed missing/high-value functionality. Circle, Vertex Slide, triangle-pair cleanup, selection Grow/Shrink/Connected/Invert/Convert, Loop/Ring/Boundary, Mesh Health and UV Stitch/equal density are not new tools. See docs/DEVELOPMENT_REFERENCE.md and docs/NENDO_SILO_AUDIT.md. Remaining candidate gaps are not certified absent.

## Reading
Read AI_WORKFLOW, ROADMAP and TEST_CHECKLIST; recent DEV_HISTORY only. For exact older contracts or build evidence use docs/DEVELOPMENT_REFERENCE.md and the immutable archive index. Do not read million-character archives at startup. Current user device checks: none for documentation-only work. Verify actual main/live before next release.

## Protected owners
Preserve original EditableMesh, scene/history, active/inactive render and project/UV/paint owners; original Multi pin, frozen betas, accepted Pencil gestures, component selection, tool-session/UV/Retopo/paint owners. Detailed historical protections remain searchable in archive. See TEST_CHECKLIST before touching any protected subsystem.
