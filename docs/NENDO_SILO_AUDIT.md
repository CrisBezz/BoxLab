# Nendo / Silo consolidation — initial repository evidence
Snapshot 8cd1a10ceeab31dfe9b04152ca0426a6d017d62e, .1300. This is a source/tree and historical-record audit, not a complete live UI execution audit. Nendo's original manual was not fully inspected in the earlier comparison; do not claim all proposed tools were original Nendo commands.

## Remove from new-tool queue
| Recommendation | Existing evidence |
|---|---|
| Circle / Circularise | src/component-circle.js and component-circle-core.js; historical .331/.333/.334, .694 PASS. Existing closed loops/face boundaries; only new variants if demonstrably needed. |
| Vertex Slide | src/vertex-slide-polish.js has drag and exact % with native selection bridge; component-slide.js also exists. Identify current owner before any edits. |
| Grow / Shrink / Connected / Invert / All / Convert | src/advanced-selection.js has click handlers; selection-set-polish.js and selection-conversion-polish.js existing action code. |
| Loop / Ring / Boundary / topology filters | src/select-loop.js, strict-select-loop.js, ring-select.js, select-boundary-structure.js; historical .655/.657/.659 hold candidates. Numerous select-* modules include tris/quads/N-gons, valence, sharp, loose, winding, non-manifold, duplicate, degenerate, connected and other geometry. Audit exact exposed coverage before extending. |
| De-triangulation / Relax | src/quad-pair-cleanup.js existing Quad Cleanup action, quad-clean-core.js and historical Phase A triangle matching/tangent relaxation; Retopo Relax .1223+. Do not add generic duplicate cleanup. |
| Flip / Spin Edge | src/rotate-edge.js and historical .337 Flip Edge for triangle-pair diagonal. Generalized quad spin may be different; audit. |
| Bridge | src/bridge-ui.js, bridge-topology.js, bridge-transactional.js, unequal/open-chain/quad variants, face-bridge-preview.js; .698 Face Bridge PASS and .979 Edge Bridge .978 PASS. |
| Mesh Health / normals / triangulation | src/mesh-health.js, mesh-health-core/repair-core/summary, mesh-normals-triangulate-core, orient-faces, flip-faces; .439–.443 diagnostics/repair/select/normal history. |
| UV Stitch / Cut / density / packing | src/mesh-health.js has Cut/Stitch actions (bounded flat islands, paint guards), src/uv-workspace.js has equalDensity, pack, exact transforms and selected/collected re-unwrap; uv-island-refine.js supports island/facegroup refinement. No second UV store. |
| Basic primitives | src/primitive-factory.js makes cube, plane, cylinder, cone, sphere and torus. |
| Live Array / Mirror / SubD / Boolean / linked instances | Existing source modules and historical accepted live workflows; .1296 UV modifier preparation, .1283 Boolean PASS, .1288 Make Unique. Audit exact modifier UI before proposing unified stack. |
| Soft Tweak / surface Relax | src/vertex-tweak.js/core and Retopo modules; .1264–.1271 documented brush falloff, surface connectivity and contour. Extend, do not clone. |
| Standard transformations/construction | Existing Total Gizmo, Align/Make Planar, Extrude, Inset, Bevel, Edge Extrude, Knife, Fill/Grid Fill, Shell, Revolve, Sweep, Array, Symmetry/Bisect, project/paint/Helios. Historical records and source tree support existence; verify live wiring for target scope. |

## Residual candidates
M1 verification at .1300: `index.html` loads `advanced-selection.js` directly and `drawer-ui.js` loads selection-set and conversion polish; Grow/Shrink/Connected/angle/normal, All/Deselect/Invert and mode conversion are wired to the production bridge. Loop/Ring/Boundary have loaded owners. No shortest-route selection action or UI was found; .1301 adds the vertex route to the existing selection context. Similar/by material and saved sets still need owner-level audit before implementation.
M1 .1302 audit: Facegroup authoring and name reuse are wired in `render-modes.js`, but no existing Select Same Facegroup action. `select-sharp-edges.js` already provides Creased/Uncreased and other edge filters via `face-workflow-layout.js`; selection conversion and Invert are loaded via `drawer-ui.js`. Same Facegroup reuses the original `selectedFacegroupName` validator and selection bridge, without changing Facegroup paint or mesh ownership. Material similarity, saved sets and seam filter coverage remain candidate audits.
See root ROADMAP M1–M12 for priority, dependencies and explicit remaining audit. Before committing a runtime package, classify each proposed command as existing + wired, existing but hidden/disconnected, partial, or missing, citing actual source owner/action/loader and test. No duplicate tools; no full source-level absence assertion yet. Preserve older B/H/UV obligations and .1279 inward extrusion acceptance.
