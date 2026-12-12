# BoxLab active regression checklist
Baseline .1305 Group1 inward extrusion PASS, 2026-12-07; .1300 UV7 PASS. This index does not waive earlier contracts. Search matching archive sections and actual tests before touching a subsystem.

## Every runtime build
- [ ] Actual requested tool owner, valid preview/apply/cancel, invalid/refusal unchanged; one Undo step, exact Undo/Redo; selection/state survives as appropriate.
- [ ] Adjacent geometry, selection, scene/history, linked/evaluated object, UV/material/paint and Save/Open/export regressions as relevant.
- [ ] Focused actual-owner tests and full npm test. Preserve semantic assertions; no skipped/narrowed gates. Browser integration where interaction changes.
- [ ] Release markers, changed cache graph/import map, reviewed asset hashes and protected Multi pin; hosted CI/Pages and live bytes verified before reporting shipped.
- [ ] Separate actual native iPad device outcome from automated evidence; short manual list after publication. Never mark untested cases PASS.

## Protected subsystem gates (load relevant historical detail)
| Scope | Required behavior / gates |
|---|---|
| Navigation/input | One-finger orbit, two-finger pan/pinch/twist, two/three-finger Undo/Redo, stable pivot, selection retained, Pencil vs finger ownership, background exit/orbit, gizmo release/recovery. |
| Selection | Modeless first pick and explicit mode lock; hover preview only; Front/Through distinction; concave visible hits; Lasso/DRAG/hold candidates; selection persistence and conversion; no selection stealing active Knife/tool. |
| Topology | For Knife/Loop/extrusion/clipping/assembly/seam/weld/selection-owner changes run tests/corner-recess-1183.test.mjs, tests/knife-multiface-1182.test.mjs, tests/many-region-through-1186.test.mjs, tests/face-extrude-launch-1187.test.mjs and full npm test. Preserve exact .1183/.1185 success and genuine invalid Through refusal; no stale selection restoration, no commit on launch. .1279 inward behavior accepted; .1280 overlap fallback withdrawn. .1303/.1304 shoulder retopology device FAIL. .1305 Group1 inward corner user PASS (protected "holy grail"): six longitudinal quad walls, no transverse shoulder edges. Keep tests/fixtures/inward-group1-1305.boxlab and tests/connected-inward-1305.test.mjs as mandatory actual-owner regressions. Connected corner may replace finite result only with exact two-way oriented displayed-surface coverage, area/volume and manifold parity; restored .1279 kernel remains fallback. |
| Boolean | .1283 PASS: late UI-ready launch, Cut/Union/Intersect on coplanar cubes, original operands on failure; manifold checks, history. |
| Modelling | Vertex/Edge/Face Extrude and Bevel, exact and Repeat, Slide, Bridge, Shell/Sweep, Circle, cleanup, alignment, crease/UV/group metadata; no unrelated topology changes; validated transactional commits. |
| Objects | Original Multi pin; linked shared source, independent placement, Make Unique including final instance, Reference read-only, live Array/Boolean and Mirror/SubD evaluation, Group and empty scene Undo. |
| UV | UV1–7 accepted bounded paths; preserve native polygon/face-corner correspondence, required seams, source flags, quality and worker cancellation. UV6 .1296 PASS: independent/linked prep, imported untextured, Mirror/SubD bake. UV7 .1300 PASS: native layer/mask/image/scalar and eligible imported multiple PNG maps, alpha, padding, provenance, one checkpoint, preview/Cancel, Undo/Redo, Save/Open/export. Unsupported targets refuse without losing resources. Preserve existing island transforms/packing/refinement and fixed images unless explicit migration. |
| Paint | Accepted colour/roughness/metalness/opacity channels, layer previews, masks and recipes, pressure-first dab, brush tools, Smudge/Blur/Sharpen, shadows, Pencil surface strokes/background orbit, palette/dock and gizmo recovery. |
| Retopo | Source read-only, reference occlusion, quad/tri/N-gon/ribbon/patch validation, X/zigzag all tools, surface Relax rim/sharp guards, no inside-out faces, save/reopen, one Undo per gesture, navigation. |
| Export/project | Existing GLB/OBJ/NOM and native project codecs; preserve valid map/UV/group provenance, resources, linked recipes; .1188 warning-only geometry fallback stays export-local, not source mutation. |
| Rendering/UI | Studio/Lit/Helios state restores; accepted map previews and scalar channels, renderer scene data separate; accepted icon positions and compact panels, existing right-side diagnostic and stable composition protections. |
| Performance | Actual-owner parity and measured native device budgets; no unsupported WASM promotion. |

## Current device queue
- [ ] .1320: Open the [mixed patch](tests/fixtures/vertex-relax-1320-mixed.boxlab). Select the skewed centre and toggle Include Triangles; the point moves only when on. Try Selected and Whole Model; Apply and Undo.
- [x] .1319 user PASS; individual subchecks not separately reported. Original check: open the [curved test panel](tests/fixtures/vertex-relax-1319-curved.boxlab). Select the skewed centre vertex and open Relax. With Follow Surface off, the curved fan stays fixed; turn it on and scrub Strength. The green point follows the local bend, while the rim stays fixed. Apply and Undo once; try Whole Model with Follow Surface on.
- [x] .1318 user PASS; individual subchecks not separately reported. Check: open the [batch test grid](tests/fixtures/vertex-relax-1318.boxlab). In Vertex Multi, select two skewed interior vertices and use Relax → Selected. Compare with Whole Model without leaving the preview; additional eligible interior vertices should move and the rim should not. Apply once and check Undo/Redo.
- [x] .1317 PASS for single-vertex Relax; multi/whole not yet tested. Check: download a fresh [skewed patch](tests/fixtures/vertex-relax-1315.boxlab), then use File → Open .boxlab from Files (save your own scene first). Select the off-centre vertex in Vertex mode; on the radial choose Relax and scrub Strength. The green destination follows Strength, the rim stays fixed, and selecting a rim alone explains that it won't move. Verify Cancel and Apply/Undo/Redo.
- [x] .1316 user FAIL: no visible Relax motion and test project refused by the strict round-trip validator. .1317 tests the actual Open route.
- [x] .1315 user PASS for the build; individual checks not separately reported. Check: open the [skewed quad patch](tests/fixtures/vertex-relax-1315.boxlab) (or move the middle vertex sideways on an unpainted flat 2×2 quad patch). Select the middle vertex and choose Relax from the Vertex radial; it should move toward even spacing while the rim and unselected vertices stay fixed. Undo/Redo should restore each position exactly. Select a rim/corner alone and verify no change. Imported, painted, linked or live-evaluated objects are outside this build.
- [x] .1314 user PASS for the build. Protected contract: flat two-quad shared Edge spins to a diagonal with new Edge selected and Undo/Redo; creased, bent, different Facegroup, imported/painted, and existing opposite Edge refuse; triangle Flip Edge remains. Individual device subchecks were not separately reported.
- [x] .1313 user PASS: In Edge mode, select two edges and type Roof Rim beside Quick A/B/C. Save Named, change the selection, choose Roof Rim and Recall. Save .boxlab, reopen, and Recall again; Clear it. Switch objects and confirm the name is scoped to its owner. Confirm A/B/C and .1310 inward shoulder still work. Accepted.
- [x] .1312 user FAIL: Save Named did not make the saved name selectable in the browser; native select value was assigned before the option existed. .1313 tests the real option ordering.
- [x] .1311 user PASS: Save Quick A and B on an object, Save .boxlab, reopen it, then Recall each in the corresponding component mode. Check Clear and an old project without slots; after editing topology, stale saved indices must refuse. Confirm .1310 inward shoulder remains clean. Accepted.
- [x] .1310 user PASS for clean inward shoulder topology after .1309 FAIL; protect two diagonals, absence of horizontal partitions and four extra points on supplied A fixture. Do not infer unrelated imported cases.
- [x] .1309 user FAIL: 23-vertex/18-face result retained horizontal coplanar edges and extra vertices despite correct diagonal direction. Do not mark its device behavior accepted.
- [x] .1308 user PASS for UV entry with selected seam edges and session Quick Sets A/B/C. Preserve this scope.
- [x] .1307 user PASS for marked seam edge selection; UV mode entry while edges selected was FAIL and is addressed in .1308.
- [x] .1305 Group1 three-face inward corner user PASS: longitudinal sidewall edges, no unwanted transverse shoulder cuts. Automated exact fixture checks geometry, manifold, parity and Undo/Redo. Save/Open and unrelated shapes remain individually gated when touched.
- [x] .1301 Vertex Path user PASS (scope as tested by user); protected.
- [x] .1300 user PASS (bounded UV7); .1296 UV6 PASS. Historical pending entries do not override these scoped acceptances.
- [ ] No new device test for documentation reset. Any next runtime build supplies its own 3–6 checks. Historical unconfirmed behavior remains unconfirmed; consult archive for exact scope if touched.

## Historical evidence
[Archive index](docs/archive/2026-12-06-build-1300/README.md) and [reference index](docs/DEVELOPMENT_REFERENCE.md). Original checklist retains every historical test record and pending gate; this summary is a routing aid. Do not delete executable regression tests or downgrade exact behavioral contracts.
