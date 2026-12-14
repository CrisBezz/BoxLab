# BoxLab active roadmap
Baseline .1310 clean inward shoulder user PASS; .1309 FAIL; .1308 Quick Sets user PASS. .1311 Quick Set project persistence user PASS; .1312 named picker FAIL; .1313 correction user PASS; .1314 quad spin user PASS, 2026-12-12. Forward work only; old release reports archived.

## Product direction
iPad-first polygon modeller / Nomad companion: Import → Clean → Model → UV → Paint → Export. Maintain direct touch/Pencil interaction, shallow UI, quad-friendly editable topology, Helios as complementary renderer. No Blender-scale feature accumulation, broad sculpting or voxel remesh by default.

## Current milestone
UV1–UV7 progressed to accepted bounded UV7 .1300. Keep unsupported mapped/painted inputs guarded. Preserve accepted inward extrusion (.1279), .1305 Group1 directional corner and .1310 clean A/B inward shoulder, all user PASS. Examine remaining nonplanar/imported cases with concrete evidence before claiming universal coverage. Continue audited Nendo/Silo packages.

- Retopo .1330 groups surface-aware Smooth and the rectangular U/L infill fix. User PASS. .1331 targeted the wrong mesh (FAIL); .1332 reference-only outline and bends passed on iPad. .1333 extends both brushes to bowed rims on the linked reference; check the touch feel before expanding brush controls. Use examples from the user before expanding brush scope or automatically recognizing arbitrary hole layouts.

### Requested Relax / Smooth rollout
1. Modifier Bake access (.1335/.1336 user PASS; .1348 reset visibility and UV-only import support await device): native Mirror and Subdivision from Object Browser → Modifiers. UV6-safe untextured GLB/NOM retain their material; mapped imports remain guarded. Reuse the original evaluator and separate removal history. Device gate: Bake reachable in Object and component modes; preview parity and one Undo. Guarded models explain why rather than mutating data.
2. Main-mode brushes (.1337 device PASS, .1338 radial/pins user PASS): Relax and Smooth in Vertex, Edge and Face with one touch/Pencil brush owner, no linked reference required. Reuses Soft Tweak gesture controls and connected footprint; protect the existing Vertex radial Strength/Whole Model session and Retopo tools. One reversible stroke, no topology changes. .1338 adds optional pins, free-corner Smooth, ridge Relax and Keep Shape subdivision; .1342 adds optional Smooth Brush Bend Limit, accepted in cumulative .1343; Retopo and Whole Mesh remain independent.
3. Modifier previews: .1339 whole-mesh Relax/Smooth and Bake user PASS. .1340 user PASS overall, X/Y/Z not working or visible. .1341 direct axis access and live feedback accepted in cumulative .1343. Keep compatible planar quad scope; audit a real example before extending to arbitrary topology.

## Consolidated modelling queue (candidate scope, not a claim of absence)
| ID | Package | Remaining scope / dependency |
|---|---|---|
| M1 | Selection refinement | Vertex shortest path .1301 PASS; Same Facegroup .1302 PASS. Marked Seams .1307 PASS; .1308 UV entry and session Quick Sets PASS; .1311 A/B/C project persistence PASS; .1312 named picker FAIL; .1313 correction PASS. Audit face-material capability before material similarity; reuse existing Grow/Shrink/Connected/Invert/Convert, loop/ring/boundary and crease/geometry filters. |
| M2 | Mesh Health and topology refinement | Existing diagnostics, Safe Repair, normal correction, triangulation, boundary selection, triangle cleanup, Circle, Vertex Slide and Flip Edge are already present. Only verified missing filters, repair access or bounded planar same-group Quad Spin .1314 user PASS; no second inspector. |
| M3 | General Relax and proportional transforms | .1322 cumulative Relax user PASS. .1326 touch-first Vertex Falloff user PASS; slider-only control. .1327 extends the existing model to Edge/Face Gizmo Move, pending device. Keep endpoints/corners full strength and Rotate/Scale, Extrude and Bevel hard for Edge/Face. [Silo Soft Selection precedent](https://nevercenter.com/silo3d/Tutorials/Selection_Tools/Selection_Tools.html). Protect Soft Tweak, Slide and Circle. |
| M4 | Surface-constrained modelling | .1328 Follow Reference for centre-puck Edge/Face Move on a visible linked Base, user PASS. Reuses Retopo picker; GeoSnap remains discrete inference. Verify denser references and useful demand before expanding to more polygons, handles, or faster surface picking. |
| M5 | Precision | .1343 exact arithmetic user PASS; .1344 Base dimensions and guarded world-axis Set size user PASS. Units and individual local transforms remain separate. |
| M6 | UV8 refinement | .1345 native chart Relax and session pins user PASS; .1346 live stretch comparison and view-only Frame Island user PASS. Audit support for additional chart classes only with examples. Existing Stitch, Cut, selective re-unwrap, equal density, packing, numeric transforms and metrics retained. Extend stitching only beyond proven current limits. |
| M7 | Construction extensions | Existing Face/Edge Bridge, Shell, Extrude, Sweep, Revolve and Array retained. .1347 Sweep Finish taper and sections for straight two-point paths await device. Selected-profile Follow Edges now exposes settings and Apply inline; guided drawing stays separate. Await device before further UI changes. Audit Face Lift/Hinge and other bridge/intrude variants before adding kernels. |
| M8 | Subdivision and symmetry | Retopo .1329 adds opt-in world X=0 symmetry with an editable half, visible centre guide and native evaluated Mirror, pending iPad. Verify seam and device feedback before extra axes or repositionable planes. [Workflow precedent](https://sparseal.com/cozyblanket-pro/). Existing SubD, baking and creases retained; audit control cage levels, crease-by-angle/weights and symmetry restoration. |
| M9 | Custom primitives | Audit saved reusable mesh presets and parametric generators; reuse primitive/Insert owner. |
| M10 | Modifier management | Audit existing Object Browser Modifiers, Mirror/SubD/Live Array/Boolean. Unify source/evaluated management only where needed; do not replace evaluators. |
| M11 | Deformation / replication | Audit Bend/Twist/Taper/Shear/Inflate, template arrays and chain replication; reuse transforms/Array. Depends on proven modifier/undo model where live. |
| M12 | Scripting API | Validated transaction-based JavaScript operations and custom tool panels, sandboxed and undoable. Depends on authoritative source owners. |

Detailed initial source evidence: [Nendo/Silo audit](docs/NENDO_SILO_AUDIT.md). No runtime package implementation inferred from documentation work.

## Existing strategic work retained
- UV/paint: review UV7 migration quality on actual models; future transformed/alternate UV, JPEG, displacement, multi-material and arbitrary attributes support separately gated. Preserve paint resources and refusal contracts. UV8 pinned chart relaxation, UV/paint/export interoperability, seam/filter quality remain candidates.
- B/H backlog: reconcile current code and device acceptance against [17 Nov ordered UV/B/H audit](docs/UV_AUDIT_AND_ORDERED_BUILDS_2026-11-17.md) and [coordinated next builds](docs/NEXT_BUILDS_AUDIT_2026-11-17.md). Keep unresolved authored-opacity NOM export/roundtrip, renderer async/material parity, render setup/output, opacity/ORM/AO and bounded displacement candidates. Do not assume every historical B/H item is open or complete. Standalone Helios first where appropriate, then BoxLab integration.
- Performance: measure actual large imported mesh/picker/rebuild/extrude/paint costs on target iPad; keep production JS until full WASM parity/speed/memory evidence. No repeat of rejected workload without substantive new hypothesis.
- Keep interoperability and project persistence robust; quad-remesh or new broad geometry features require concrete use case and feasibility audit. Older tentative plans remain archived, not active instructions.

## Prior candidate numbering and archive continuity
The earlier M1–M18 proposal is preserved at [prior active roadmap](https://github.com/CrisBezz/BoxLab/blob/fce124c7a0bd120aa8c0dec2ef7d7647f827dd61/ROADMAP.md). M1–M12 here consolidate overlapping scopes; earlier M3/M5 existing Vertex Slide/Circle and de-triangulation are not independent new tools. The earlier M13/M14 modifier foundation/migration are both in M10, with migration only after foundation acceptance. M17/M18 scripting correspond to M12, with API validated before custom panels. Original roadmap archive remains [available](docs/archive/ROADMAP_through_1300_2026-12-06.md). Audit any remaining original candidate detail before scheduling; do not treat numbering changes as cancelling work.

## Queue maintenance
Remove completed items from active queue after scoped PASS; record evidence in DEV_HISTORY. Add only confirmed residual scopes, explicit user priorities and dependencies. Never turn this file into a release log. Archive and reconcile prior obligations before deleting a queue item.
