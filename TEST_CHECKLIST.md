# BoxLab active regression checklist
Baseline .1300 PASS, 2026-12-06. This index does not waive earlier contracts. Search matching archive sections and actual tests before touching a subsystem.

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
| Topology | For Knife/Loop/extrusion/clipping/assembly/seam/weld/selection-owner changes run tests/corner-recess-1183.test.mjs, tests/knife-multiface-1182.test.mjs, tests/many-region-through-1186.test.mjs, tests/face-extrude-launch-1187.test.mjs and full npm test. Preserve exact .1183/.1185 success and genuine invalid Through refusal; no stale selection restoration, no commit on launch. .1279 inward behavior accepted; .1280 failed overlap fallback withdrawn. .1303 wrong-placed diagonal FAIL. .1304 must keep the three actual red-marked outer-to-cap corner edges and remove three straight shoulder edges, with unchanged displayed surface area, volume, metadata, manifold validity and adjacent cuts. |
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
- [ ] .1304 inward corner: on the supplied three-face model repeat the opposite three-face inward cut; check the three red-marked diagonal shoulders remain at the outer/red corners, and the extra straight blue seams disappear. Orbit all corners for shading/overlap, then Undo/Redo and Save/Open. Check .1279 ordinary inward cuts. Await user PASS/FAIL.
- [x] .1301 Vertex Path user PASS (scope as tested by user); protected.
- [x] .1300 user PASS (bounded UV7); .1296 UV6 PASS. Historical pending entries do not override these scoped acceptances.
- [ ] No new device test for documentation reset. Any next runtime build supplies its own 3–6 checks. Historical unconfirmed behavior remains unconfirmed; consult archive for exact scope if touched.

## Historical evidence
[Archive index](docs/archive/2026-12-06-build-1300/README.md) and [reference index](docs/DEVELOPMENT_REFERENCE.md). Original checklist retains every historical test record and pending gate; this summary is a routing aid. Do not delete executable regression tests or downgrade exact behavioral contracts.
