# BoxLab active roadmap
Baseline .1308 UV transition + Quick Sets user PASS; .1309 asymmetric inward correction FAIL; .1310 clean shoulder topology pending device, 2026-12-08; .1305 inward corner PASS. Forward work only; old release reports archived.

## Product direction
iPad-first polygon modeller / Nomad companion: Import → Clean → Model → UV → Paint → Export. Maintain direct touch/Pencil interaction, shallow UI, quad-friendly editable topology, Helios as complementary renderer. No Blender-scale feature accumulation, broad sculpting or voxel remesh by default.

## Current milestone
UV1–UV7 progressed to accepted bounded UV7 .1300. Keep unsupported mapped/painted inputs guarded. Preserve accepted inward extrusion (.1279) and .1305 Group1 directional corner correction, confirmed PASS and named a long-needed "holy grail" fix by the user. .1309 added diagonals but left redundant horizontal partitions/vertices, user FAIL. .1310 dissolves same-plane transverse seams and prunes straight non-authored points; test the A/B corner on device before broader claims. Then examine remaining nonplanar/imported cases with concrete evidence and resume Nendo/Silo audit.

## Consolidated modelling queue (candidate scope, not a claim of absence)
| ID | Package | Remaining scope / dependency |
|---|---|---|
| M1 | Selection refinement | Vertex shortest path .1301 PASS; Same Facegroup .1302 PASS. Marked Seams .1306 FAIL, .1307 PASS; .1308 UV entry from selected edges and session Quick Sets PASS; audit persistent named sets and face-material capability before material similarity; reuse existing Grow/Shrink/Connected/Invert/Convert, loop/ring/boundary and crease/geometry filters. |
| M2 | Mesh Health and topology refinement | Existing diagnostics, Safe Repair, normal correction, triangulation, boundary selection, triangle cleanup, Circle, Vertex Slide and Flip Edge are already present. Only verified missing filters, repair access or generalized quad edge spin; no second inspector. |
| M3 | General Relax and proportional transforms | Extend Quad Clean/Retopo Relax and Soft Tweak to ordinary selected geometry and persistent Move/Rotate/Scale falloff if missing. Preserve existing brush/slide/Circle. |
| M4 | Surface-constrained modelling | Audit GeoSnap and Retopo projection; extend original owners for persistent constraint, not another retopo engine. |
| M5 | Precision | Audit arithmetic/unit input, dimensions and individual local transforms; reuse Total Gizmo/type-in/pivot. |
| M6 | UV8 refinement | UV pinning, constrained chart relaxation and live preview only if missing. Existing Stitch, Cut, selective re-unwrap, equal density, packing, numeric transforms and metrics retained. Extend stitching only beyond proven current limits. |
| M7 | Construction extensions | Existing Face/Edge Bridge, Shell, Extrude, Sweep, Revolve and Array retained. Audit Face Lift/Hinge, additional bridge/sweep/intrude variants; prefer shared kernels. |
| M8 | Subdivision and symmetry | Existing evaluated SubD, Mirror, baking and creases retained; audit control cage levels, crease-by-angle/weights and symmetry restoration. |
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
