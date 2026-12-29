# Final BoxLab workflow: CozyBlanket-inspired direct surface editing

29 Dec 2026; requested by Cris specifically before feature freeze. Source of comparison: [Sparseal's original CozyBlanket tool reference](https://sparseal.com/cozyblanket/content/actiondb/). This is a comparison of published artistic interaction, not use of proprietary app code, not a claim of equivalence to original or Pro/AI features. BoxLab .1467 and current production owners were audited. Preserve one geometry/UV/history owner and established iPad/Pencil camera controls.

## Completed in the first quality bundle (.1468)
| Workflow | Existing before this bundle | .1468 capability |
|---|---|---|
| Surface seam drawing | Edge selection → mark/clear → existing Seam Unwrap preview and explicit Apply | Direct Pencil Mark/Erase of visible shared edges, continuous multi-edge stroke, cyan draft/magenta guides, per-stroke local undo; same existing worker preview/Cancel/Apply. Guides session-local; not instant destructive UV rebuild. |
| Direct surface UV placement | 2D UV Editor transforms, checker display | Real model island colors, seams and grid; pick island and direct Move/Scale/Rotate checker on model. Draft is private, one existing UV transaction on release. Complete native unpainted layouts edit; painted/imported inspect only. 2D Editor retained. |
| Retopo deletion | X/zigzag gestures | Explicit Pencil Erase tool, red face preview and single validated deletion; Mirror X uses existing evaluated/welded geometry, reference unchanged. |
| UV/paint continuity | Clear UV/Paint guard for modifier Bake | R5.1 native supported painted Relax/Smooth live + Bake; R5.2 native unpainted UV-preserving subdivision and explicit shared mirror UV Bake. Texture-preserving topology changes remain a separate milestone. |

## Second overnight bundle (.1469)
- C2: on-model local selected-island Relax (private strength + stretch, fixed rim, Original, Apply/Cancel) and Re-unwrap (existing worker, local marked seams and exact neighboring corners, preview checker/new boundaries, Original and single Apply). Still no X/square gesture or auto apply, no painted/imported mutation.
- C4: session-local Pencil Pin Flip and visible markers, honored in direct vertex/Relax/Smooth for both rim and interior; mirrored markers, deterministic clearing after topology/Undo/session close.
- R5.3: native supported painted Mirror/SubD/Keep Shape Bake retains existing intrinsic map bytes, layers and masks by verified new topology binding; shared reflected UVs require confirmation. Imported/evaluated paint constraints remain explicit.

## Third overnight bundle (.1470)
- C3: direct UV match/Clone from explicit directed source and target face corners, oriented topology proof, visible winding markers, private checker/Original/Cancel and explicit shared overlapping Apply. Bounded unpainted native charts only; wrong correspondence refused, source and unrelated charts exact.
- C4: connected on-reference Pencil Move, radius/falloff preview, session pins and disconnected components untouched; same existing reference projection and fold/normal guards.
- R6.1: project physical unit presentation and exact Gizmo/Add+ length entry, persisted with native project; fixed grid cell spacing label correct in selected units, no geometry rescale. Adjustable grid/snap increment still remaining.

## Ordered remaining direct workflows
1. **C2 — Surface UV unwrap and relaxation:** after marked seam preview, extend the now-working guarded local island unwrap and Relax preview toward Pencil X/closed shape (published workflow). Reuse BoxLab marked-seam and selected-island solver, live selected island checker, preserve neighboring charts and paint migration; consider on-model interior pin controls. A stroke alone must not silently destroy valid UVs/textures or topology. Consider direct soft UV tweak using corner mapping and validate stretch, overlaps and unchanged other islands.
2. **C3 — Surface UV matching and precision:** extend delivered explicitly anchored Clone only when safe, curved stitch/merge with preview and seam parity, selected island grid alignment, partial symmetry/locked charts, visual overlap diagnostics. Keep current BoxLabUV and 2D editor. No broad automatic projection rewrite; map coordinates and paint binding only migrate in validated transactions.
3. **C4 — Pencil retopology:** audit existing surface projected vertex drag, quad/tri/N-gon, U/L patches up to proven limits, ribbon, X/zigzag, Relax/Smooth, mirror, and linked-reference owners. Fill real gaps: connected Move/Tweak using existing temporary pins, guarded boundary extend/strip from existing edge, guide-flow patch preview and adjustable density, pair merge/patch clone, visibility lasso and loop information/path distribution. Existing equivalent actions must be reused; choose real ergonomic wins rather than duplicate menu entries.
4. **C5 — Symmetry and complete reference workflow:** adjustable axis/plane with seam snap and weld proof, reference visibility controls, stronger curved and irregular boundary patches, follow reference in all tested orientations; ensure source untouched and complete reference → Retopo → UV → painted/exported NOM/GLB workflow. Test representative dense, asymmetric and stylised samples before broad expansion.

## Remaining quality programme
- R5.3 delivered bounded native paint; remaining imported texture preservation through topology-changing Bake (UV transfer first, bitmap/layer migration with exact source preservation, then normal/scalar/channel-specific audits). No blanket "retains everything" claim. R5.4: curved stitching and measured 2K painting, 4K only if memory allows.
- R6: project units and Gizmo/Add length entry delivered; adjustable grid/snap consistency, parameter reopening for untouched Add+ shapes; user-authored component library and linked assemblies, not pre-made workshop starters.
- R3/R4: native device performance profile in existing monitor, dense model/interchange actual fixtures, local glTF sidecar resources and source origin. Optimize measured bottlenecks only.
- R8: separate Helios render setup persistence, independent size/aspect/quality, clean image capture, compact touch-first polish, actual project examples and final release reliability.
- Nendo/Silo rollout closed M11, optional material-based selection/Face Hinge/scripting not mandatory. Sculta stays separate; Foil not a replacement for BoxLabUV. Native compilation/Rust and full automatic quad remesh/true displacement remain parked.

- .1473 completion: the current direct Pencil seam guide plan is retained by native project/recovery Save/Open for the exact independent object topology, with reversible Clear all guides. UV geometry and maps remain independent until actual unwrap Apply.
