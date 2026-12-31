# BoxLab active regression checklist
Baseline .1305 Group1 inward extrusion PASS, 2026-12-07; .1300 UV7 PASS. See archive sections before touching protected owners.

## .1506 iPad acceptance
- [ ] UV → Material slots → Material placement: tap Repeat/Rotate/Offset U/V value and enter exact signed decimals (up to four places); invalid values do not change preview; drag slider still works. Apply stores exact native values; Cancel unchanged.
- [ ] Apply a Poly Haven material with height and nonidentity placement. View → Helios Ray Trace; samples progress and texture placement is visible. HUD explains rendering samples placement privately and does not render NOM-only height. Return Studio, reopen placement, original values/maps remain. External GLB still requires appropriate Bake and height removal; NOM retains live state.
- .1505 scoped PASS except Helios, exact type-in requested 31 Dec 21:07 AEST. Original full checks archived [here](docs/archive/2026-12-31-build-1505/TEST_CHECKLIST.md). .1504 private UV handoff and .1505 exact hosted PASS; original device scope preserved.

## .1501 iPad acceptance
- [ ] Import supported ordinary painted NOM, inspect V Paint RGB/roughness/metalness, edit or bake UV material, Undo/Redo and Save/Open; exact Base NOM roundtrip with original fit. Unsupported paint/layers give explicit warning.
- [ ] Import canonical BoxLab PBR NOM, UV → Material slots, change factor and Apply; enter layered Paint, add layer, Save/Open and export NOM/GLB with original maps and placement.

## .1500 PASS and earlier exact contracts
See [.1501 checkpoint](docs/archive/2026-12-31-build-1501/TEST_CHECKLIST.md).

## .1499 iPad acceptance
- [ ] Switch between Vertex/Edge/Face/Object radial menus: Circle at outer top, Clean Vertices outer left, Merge Dist above it, Tube Network outer lower-left in Edge/Object; all repeated labels and targets same tier/angle. Existing Extrude, Bevel, Brush shelf, Delete unchanged; all targets remain tappable. Compare Tube launch/cancel in both modes.

## .1498 MeshUtilz scoped user PASS 31 Dec 16:15 AEST
Exact earlier checks in [.1501 checkpoint](docs/archive/2026-12-31-build-1501/TEST_CHECKLIST.md).

## .1497 iPad acceptance
- [ ] UV → PBR slots, load 2K PNG colour/normal/roughness/metalness/opacity/emissive within 24 MiB combined; Apply, Paint → + Layer, stroke and change channels, Save/Open, Bake map ZIP and NOM/GLB. Live atlas 1024px, baked 2K editable maps; original source normal/emissive untouched, height NOM-only. .1496 exact 800×799 project user PASS; .1497 pending. .1495 FAIL, previous gates [archived](docs/archive/2026-12-31-build-1496/TEST_CHECKLIST.md).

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

## Earlier device queue (preserved)
The exact [.1504 checklist](docs/archive/2026-12-31-build-1504/TEST_CHECKLIST.md#current-device-queue) retains all prior pending device checks, accepted scope, fixtures and gates. They remain outstanding unless separately accepted; do not infer acceptance from this compaction.

## Historical evidence
Older .1468 pending and prior exact PASS entries remain protected in [the .1497 checkpoint](docs/archive/2026-12-31-build-1497/TEST_CHECKLIST.md).
[Exact .1467 checklist / handoff / roadmap / history](docs/archive/2026-12-25-build-1467/README.md), [archive index](docs/archive/README.md) and [reference index](docs/DEVELOPMENT_REFERENCE.md). Preserve all earlier actual-owner and device gates.
