# BoxLab active regression checklist
Baseline .1305 Group1 inward extrusion PASS, 2026-12-07; .1300 UV7 PASS. See archive sections before touching protected owners.

## .1518 — final device review
- [ ] Materials → Material slots · PBR: import or create a material, optionally Smart Wear or zone bake. Save map set · ZIP; import that ZIP into another material draft or Helios Texture set, confirm maps and factors. Live placement requires Bake Placement before ZIP; no model/history edit from saving. Save .boxlab for editable layers.
- [ ] Open a real artist project, perform a modelling edit and Undo/Redo, save/open, Check NOM / GLB, and import the chosen supported output into Nomad.
- [ ] One quick Retopo → Materials surface seams/unwrap → Paint check; return to viewport and verify navigation, selection, compact right dock and menus. View → Helios → Studio and standalone launch unchanged.
- [ ] Optional prepare offline and test launch/native NOM; no requirement to reinstall or clear caches. File → Workflow guide identifies current paths. Older device checks below retain exact scope; no blanket acceptance inferred.

## .1517 — iPad acceptance
- [ ] View → Open Helios Studio: external Helios Studio opens in a new tab, return to unchanged BoxLab model. Finger/Pencil; no automatic model transfer. Export GLB… opens existing File options with GLB selected, choose Base/SubD and export to Files before importing in standalone. Height remains embedded-Helios/NOM only.
- [ ] View → Helios (embedded): inspect Materials, scroll, switch to Lights/Camera and return to Materials at the top. Collapse the dock, Studio ↩ returns directly to modelling; trace stops, original model, UV and history unchanged. No new modelling or rendering owner.
- [ ] Compact/Split View: both standalone launch controls fit and are tappable. Existing view look, keyboard disclosure and scrolling remain.

## .1516 — Materials, Helios and MM3/MM4 iPad accepted 1 Jan 15:02 AEST
- [ ] Materials mode bottom icon and panel; standard UV editing, Paint and 2D editor return retained. Material zones → Pick on model → Pencil select visible island → Material for this island; amber preview, Cancel unchanged or Bake zone (one Undo).
- [ ] Material slots → Import texture set; choose multiple PNG/JPEGs or ZIP, review roles, duplicate/unknown normal choice, ORM/ARM and transparent colour + alpha, Use complete set. Apply, My Materials, Save/Open, Nomad with all exact supported maps and compatible GLB after clearing Height. .ptex graph unsupported; export baked maps first.
- [ ] Create or choose a PBR base, Smart Wear: Convex edge, Concave cavity, Occluded dirt or Top dust. Change strength/reach/colour, inspect private preview, Cancel or Bake 1K/2K and Apply. UVs/geometry retained; existing normal/emissive/height exact and opacity factor retained. Bake placement first. Overlapping UV refusal remains.
- [ ] Helios Render → materials: all seven cards appear for canonical authored set, vary Emissive/Opacity in PBR and render; Height strength changes actual private geometry and silhouettes, no modelling mesh change. Height tessellation bounded to 65,536 triangles (<=32 segments), not Nomad's exact tessellation; actual NOM height retained, public GLB requires clearing height.

## .1515 — MM1/MM2 accepted iPad 1 Jan 13:27 AEST
- [ ] UV → Material slots · PBR → Create Material: ten visual presets, live scale/detail/relief/roughness/metalness, colours and seed. Sphere and model update without changing mesh or UVs; Cancel restores draft. Rapid edits/cancel terminate worker safely.
- [ ] Generate full material 1K/2K, optional height (NOM only), Apply to UV, Undo/Redo, Save/Open and NOM; compatible GLB without height and layered Paint. Native UV texture maps, not shader-only export.
- [ ] My Materials save/Use → Edit procedural recipe; regenerate and back up the individual file/library with exact maps and recipe. Project has baked maps independently; save recipe before Apply.

## .1514 — accepted iPad 1 Jan 12:11 AEST
- [ ] Add+ Wedge (no UVs) and default Cube (native UVs). Object radial → Surface Distribution: Wedge source / Cube target, then swap. Independent copies, live preview and Apply, original geometry/UV/parameters unchanged. Test other primitive shapes. Edited Base with stale plain UVs: explain new copies have no UVs, original untouched. Unbaked/painted/imported source guards remain.
- [ ] Multi-select Wedge and Cube, Join: one editable mesh, missing native charts generated and existing charts packed; Undo restores both. All-unmapped still works directly. If safe native atlas cannot be made, explicit Join without UVs confirmation; Cancel unchanged, Undo restores original UVs. Never discard imported material or paint silently.
- [ ] .1513 source/target and linked plain mesh tests below remain required; Wedge refusal corrected in .1514.

## .1513 — iPad acceptance
- [ ] Start with the ordinary UV-mapped Cube and at least two different visible Base objects. Object radial → Surface Distribution: default independent copies selected with visible UV preservation explanation. Tap another target with finger or Pencil without losing the tool; target dropdown/list matches. Select a different scene source; source excluded from Target, same-source tap refuses. Recover by choosing a valid target.
- [ ] Apply preview, verify original objects/material UVs unchanged, independent copies retain native UVs, one Undo/Redo. Plain mesh → Linked remains available; saved single-part My Components still work. Painted/imported/unsupported live sources and hidden or live-modified targets remain guarded, with readable reason.

## .1512 — iPad acceptance
- [ ] Enable GEO SNAP, move toward another visible polygon edge centre: Midpoint appears, exact world midpoint, slightly away arbitrary Edge, endpoints Vertex. Pencil grab from true source midpoint also possible. No target mutation.
- [ ] Object radial → Transform. Pencil tap source and target faces; short finger tap after placement cycles Move → Rotate → Scale → Move, with no geometry/history/selection change. Finger drag or pinch navigates without cycling; Pencil drag transforms, Pencil tap still cycles. Apply/Undo restores original source, target fixed.
- .1511 user PASS 1 Jan 11:05 AEST.

## .1511 — iPad acceptance
- [ ] Object mode with two visible separate objects; enable GEO SNAP, free centre-puck drag to another object's vertex, edge and face. Actual moving pivot lands in 3D while pressed; target highlighted and untouched. Move away to release, return to reacquire. Finger orbit stays separate. Undo/Redo once, cancel retains prior scene. GEO SNAP off gives regular drag.
- [ ] Place custom local pivot at the preferred source point or Pencil drag on the visible active object with transform gizmo open. Source follows the target; axis and plane constraints retain permitted world/local motion. Reference/locked targets are read-only; hidden objects excluded. Save/Open and existing precise input/Multi unaffected.
- .1510 user PASS 1 Jan 10:41 AEST.

## .1510 — iPad acceptance
- [ ] Apply full PBR material with normal map, edit Repeat/Rotate/Offset then Apply. Choose a separated Facegroup, load a different PBR set, optionally rotate it independently, Preview and Bake. Original material appearance stays on unselected islands, replacement on the target; normal direction follows the rotation. Check Undo/Redo, native Save/Open, NOM/compatible GLB. Existing partial-chart, overlap and incompatible height guards remain.
- [ ] UV → 2D UV Editor → Back to 3D: original UV menu remains visible, reopening and returning repeat safely. Close exits UV mode. No UV/history change merely on return.
- .1509 exact hosted Topology and Pages PASS at 1 Jan 01:14 AEST; prior physical scope unchanged.

## .1509 corrective overnight polish — iPad acceptance
- [ ] Apply a 2K PBR material, Paint → + Layer, add brush strokes and change a material channel; Undo/Redo. While rebuilding the paint session, Preparing paint layers / Cancel replaces stale controls. When ready, tap Bake map set · ZIP; actual full-resolution PNG set downloads. Save project and verify editable layers on reopen, export NOM or compatible GLB.
- [ ] Cancel preparation during a slower restore: return to modelling with the restored project unchanged; reopening Paint succeeds. No 2K preview memory expansion.

## .1508 overnight polish — iPad acceptance
- [ ] On a normal landscape iPad, UV → Auto Unwrap: the PBR entry remains directly below Auto Unwrap, atlas + island/quality review visible without scrolling, material button clearly disabled while preview is pending. Apply or Cancel re-enables it. Zone chooser and Paint/Export shortcuts below the atlas; seam-drawing tool remains unobscured.
- [ ] Select a separated face group/complete island in Face mode then UV: Selected faces is default. If selection cuts through an island, inspect explicit explanation, choose a complete chart instead. Repeated zone bakes preserve earlier unselected map samples.
- .1507 exact Pages success; same user workflow and all prior .1507 checks below remain required. Cris intends to test in January.

## .1507 iPad acceptance
- [ ] Poly Haven → Wood Cabinet Worn Long → 1K including Height → Download full material, inspect and Apply. Genuine opaque supplier recipe allows incidental alpha normalization; the five intended maps survive Save/Open and NOM. Unsupported transparency remains guarded.
- [ ] Open supplied stale-UV object (extruded wood cabinet): Auto Unwrap shows 14 faces / new islands with explicit retained-map warning; Cancel unchanged; Apply new UVs · retain maps, original texture maps retained but placement changes. Undo restores stale prior mapping. Chart-dependent baked maps remain protected.
- [ ] PBR slots readily visible under Auto Unwrap; use a whole-UV base material, choose a separated Facegroup/Island or preselected complete UV islands, load another full PBR material, Preview zone, Bake material zone. Only target is changed, one Undo, native NOM and GLB where compatible. Atlas is baked; not independent live material recipes.
- [ ] Paint next and Export options refuse a pending UV preview; Apply/Cancel first. Paint → UV tools / Export options keep committed paint. Check NOM / GLB reports actual availability without downloading; live placement and NOM-only height advice is specific.
- .1506 scoped PASS 31 Dec 21:56 AEST except Wood Cabinet Worn Long and supplied stale UV project. Exact prior gates in [.1506 checkpoint](docs/archive/2026-12-31-build-1506/TEST_CHECKLIST.md).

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
