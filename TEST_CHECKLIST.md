# BoxLab active regression checklist
Baseline .1305 Group1 inward extrusion PASS, 2026-12-07; .1300 UV7 PASS. See archive sections before touching protected owners.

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
- [ ] .1473 — Draw UV seams, mark two edges, Done then File Save/Open. Reopen Draw UV seams: both magenta guides return; Clear all guides then Undo stroke; preview unwrap and Cancel/Apply. Actual UVs/paint/geometry unchanged until Apply. Legacy project without guides opens normally; changed topology never recalls stale edge identities.
- [ ] .1472 — in UV Surface islands Clone review, Original and shared-UV Apply and Cancel remain reachable beside each other on the right, including narrow viewport; longer explanatory labels wrap. Same preview, overlap confirmation and one undo.
- [ ] .1471 — painted native UV with live Relax/Smooth: attempting Mirror, SubD or separate axes refuses before changing settings. Paint follows preview unchanged; Bake or Reset then enable the topology modifier. Normal native and painted Bake flows still work.
- [ ] .1470 — matching UV charts practice: UV → Surface islands · 3D → pick source → Clone UVs. Pencil select corresponding directed corners on left/right patch. Wrong orientation refused; preview, Original, Cancel, explicitly Apply shared overlap, exact other chart/model and Undo.
- [ ] .1470 — Retopo practice: Pin visible junction, Move, adjust radius then Pencil drag another connected vertex. Cyan weight preview; pinned and disconnected vertices remain fixed; finger orbit, Cancel, Undo/Redo, Save/Open.
- [ ] .1470 — metric architecture practice: Gizmo dimension/precision panel units model/mm/cm/m. Move exact physical distance, Set size, inspect actual dimensions; rotate/scale unchanged; Add+ frame width/height/depth/thickness in chosen units, type exact, preview/Apply/Cancel. Grid labels show physical spacing; save/open preserves units without geometry rescale.
- [ ] .1469 — UV → Surface islands · 3D → select island → Relax: strength, live on-model checker, stretch metric, Original, Apply/Cancel, Undo. Try Re-unwrap marked local island, compare seams, Cancel/Apply, untouched neighboring chart.
- [ ] .1469 — Retopo Pin: Pencil tap one visible vertex (amber); with Smooth/Relax on interior and rim the pin stays fixed; Mirror X displays reflected pin, tap to unpin or Clear pins. Topology change/Undo/Done clear session pins.
- [ ] .1469 — Painted native model with complete UVs: enable Mirror or SubD, inspect live paint, Modifiers → Bake (Mirror sharing confirmation; Cancel retains original). Layered colour and supported scalar maps should remain; Save/Open, GLB/NOM, Undo/Redo. Imported texture/multi-resource and unsupported paint remain protected.
- [ ] .1468 — UV mode → Surface seams: use the default cube or an unpainted mesh; mark two connected visible edges with Pencil. Cyan draft becomes magenta guides on release. Erase or Undo Stroke; finger orbit, cancel, Preview Seam Unwrap, Apply and Undo. The mesh/UVs do not change before Apply.
- [ ] .1468 — UV mode → Surface islands · 3D: on a native Box UV cube, pick an island and try Move, Scale, Rotate. The coloured checker moves directly on the selected surface, other islands and mesh remain unchanged, one Undo per gesture. Done returns to regular UV tools; 2D Editor still works. Painted/imported UVs read-only here.
- [ ] .1468 — Open [native UV bake half-panel](tests/fixtures/native-uv-bake-r5.boxlab). Modifiers: Bake Mirror, explicitly confirm sharing (Cancel retains original); check seam/UVs. Undo and try SubD / Keep Shape or combined; UVs survive native Save/Open and Base GLB/NOM.
- [ ] .1468 — Open the curved painted refinement practice supplied with the release. Modifiers → Whole Mesh Relax/Smooth. Paint follows the evaluated geometry, UVs/maps/layers retained; bake, reopen, Undo/Redo. Do not turn on Mirror/SubD on live painted refinement; guard remains explicit.
- [ ] .1468 — Retopo → Erase on a visible read-only reference with an editable patch. Red face preview during Pencil stroke, lift deletes one transaction, Undo/Redo exact. Mirror X reflects authored deletion. Try a finger orbit and existing quad patch creation afterwards.
- [ ] .1467 device pending, hosted PASS. Earlier scoped outcomes remain exactly archived; no previous physical acceptance inferred.

## Historical evidence
[Exact .1467 checklist / handoff / roadmap / history](docs/archive/2026-12-25-build-1467/README.md), [archive index](docs/archive/README.md) and [reference index](docs/DEVELOPMENT_REFERENCE.md). Preserve all earlier actual-owner and device gates.
