# BoxLab — active development roadmap

Updated 6 December 2026 | Accepted baseline: **v0.36.18.1300 / UV7 PASS**.
This file is the forward-looking queue, not a release log.

## Current milestone and next action

- UV6 and bounded UV7 are accepted. Preserve existing automatic/guided/seam unwrap, native layered/image/scalar paint migration, supported imported GLB/NOM PNG UV0 maps, alpha, material provenance, preview/cancel, one history checkpoint, Undo/Redo, Save/Open and export.
- **Next: complete the Nendo/Silo source and live-UI audit** before implementing new tools. Check current main's actual command wiring, authoritative owners, availability and tests. Remove already implemented equivalents from the proposed M-series; repair or extend existing owners when needed. Historical evidence below is not proof of every current UI route.
- User-directed priorities supersede the queue. Keep .1279 inward extrusion behavior accepted; do not reopen the withdrawn .1280 fallback.

## Nendo / Silo — candidate packages, not yet implementation-ready

Retain the order provisionally; collapse or remove rows after the source audit. Do not start a new kernel for an existing operation.

| ID | Candidate work (only missing or demonstrably deficient portions) |
| --- | --- |
| M1 | Selection intelligence: audit Grow/Shrink, conversion, path, loop/ring/boundary, topology filters and saved selections. Reuse native selection and hold/gesture owners. |
| M2 | Mesh Health extensions: compare current diagnostics, selective repair and issue selection against unmet needs. |
| M3 | Topology refinement: audit existing triangle cleanup and Flip Edge; consider missing generalized edge spin or vertex slide only. |
| M4 | Tighten/Relax: reuse Clean for SubD and Retopo Relax; add ordinary editable-mesh scope only if absent. |
| M5 | Circle/regularize: existing Circle is not a new tool; consider only proven missing radius, spacing or planar controls. Remove package if unnecessary. |
| M6 | Proportional transforms: extend Soft Tweak falloff to persistent Total Gizmo Move/Rotate/Scale if absent. |
| M7 | Surface constraint: evaluate extending reference projection/GeoSnap to ordinary component tools. |
| M8 | Precision: expression/unit input, local/individual transforms and exact dimensions not already supported. |
| M9 | UV refinement: audit existing Stitch, density and island controls; investigate constrained pinning, sewing and optional live preview only where missing. Coordinate with UV8. |
| M10 | Construction: audit Face/Edge Bridge, Shell, Sweep and existing transform owners; consider missing hinge/lift, advanced bridge and sweep variants. |
| M11 | SubD refinement: existing evaluated cage and bake workflows stay; investigate missing crease, levels and preview controls. |
| M12 | Custom primitives: audit Insert, saved assets and generators; consider reusable primitive library. |
| M13 | Modifier management: evaluate common management around existing Mirror, SubD, Live Array and Live Boolean. |
| M14 | Modifier migration only after M13 design/acceptance: selectively expose compatible existing kernels without replacing them. |
| M15 | Deformation: audit Bend/Twist/Taper/Shear/Inflate and implement only missing useful touch-first operations. |
| M16 | Procedural replication: audit Live Array; consider missing template/chain/radial variants. |
| M17 | Strategic: validated JavaScript modelling API using existing geometry/history owners, with controlled execution. |
| M18 | Strategic: custom scripted tools and procedural primitives, after M17. |

## Deduplication evidence from previous roadmap

These are known historical implementations, not new feature requests. Verify current wiring when relevant.

- Clean for SubD: triangle-island matching, residual triangle-pair merge and tangent relaxation (.323/.339); Quad Cleanup and Quadify N-gons (.703).
- Circle: Vertex/Edge closed loops (.331), Face boundaries (.333), contextual tools (.334/.336), Face radial PASS (.694).
- Flip Edge: existing Rotate Edge triangle diagonal swap consolidated (.337); Edge Extrude (.423–.427); Grid Fill (.338); Offset Loop (.340).
- Mesh Health: issue counts (.439), Safe Repair (.440), Auto Close (.441), boundary/non-manifold edge selection (.442), winding/normals/triangulation (.443).
- Loop/Ring/Boundary: Edge hold candidates (.655/.657/.659); Face Bridge PASS (.698); Edge Bridge (.976/.978, .979 records PASS).
- Object Join and linked instances (.343–.347); Live Array (.841 onward); SubD Preview (.361), native Mirror/SubD bake (.1292–.1296).
- Stitch UVs (.955), texel density target (.1200), island packing, numerical Move/Scale/Rotate and nudges; Retopo Relax (.1223 onward); multi-face Make Planar (.1244).
- Existing Total Gizmo, Soft Tweak, modeless selection, preselection, native topology kernels, Shell, Sweep, Revolve, Paint and Helios are extensions/owners, not replacements.

## Other retained workstreams

These are retained candidates and prior commitments, not verified outstanding tasks. Audit current owners and acceptance before scheduling.

- **UV/Paint:** UV8 pinned chart relaxation and stretch correction; separately scoped UV7 expansion for transformed/alternate UV sets, JPEG, displacement, multi-material/arbitrary attributes and resources beyond bounded eligibility. Never discard resources to allow unwrap. Paint-aware preview and source-preserving migration remain prerequisites.
- **BoxLab / Helios:** reconcile remaining B/H packages in the [17 Nov ordered queue](docs/UV_AUDIT_AND_ORDERED_BUILDS_2026-11-17.md) and [coordinated audit](docs/NEXT_BUILDS_AUDIT_2026-11-17.md). Prior candidates include authored-opacity NOM handoff, material fidelity, async safety, render setup persistence, output dimensions, additional map controls and bounded displacement. Standalone Helios has its own authoritative repo; inspect both before shared changes.
- **Performance:** measured imported-mesh navigation, picking, rebuild and preview improvements. Production subdivision stays JavaScript until native speed/memory/correctness gates justify WASM; do not repeat rejected .1152 work unchanged.
- **Product direction:** iPad/Pencil-first polygon modeller and Nomad companion; avoid broad sculpting, speculative remeshing and Blender-scale complexity. Keep protected interaction, topology, UV/paint, project and export contracts.

## Documentation maintenance

- ROADMAP.md is an active queue only. Update status in place; remove completed/superseded rows after recording the outcome in DEV_HISTORY.md. Do not prepend release reports or PASS logs here.
- AI_HANDOFF.md describes current state and protected behavior; AI_WORKFLOW.md holds durable development rules; TEST_CHECKLIST.md holds acceptance/regression contracts; DEV_HISTORY.md holds chronological implementation and publication records.
- Keep this roadmap concise (target under 300 lines). Put detailed audits in separate docs files and link them. Archive old snapshots at milestones, never silently delete history.
- The [complete pre-reset roadmap through .1300](docs/archive/ROADMAP_through_1300_2026-12-06.md) is preserved unchanged. Historical roadmap references in other files refer to that snapshot when their headings are no longer here. Consult specific sections only; old recommendations do not override current user decisions.
- The old roadmap had 10,915 lines and mixed historical reports with future plans. The archive retains all of them, including older pending proposals not yet re-audited. Do not assume a historical unchecked item is still open.
- This reset is documentation-only; no runtime version increment or device testing. AI_HANDOFF.md, DEV_HISTORY.md, AI_WORKFLOW.md and TEST_CHECKLIST.md are not compacted in this change.

## References

- [Original snapshot commit](https://github.com/CrisBezz/BoxLab/blob/8cd1a10ceeab31dfe9b04152ca0426a6d017d62e/ROADMAP.md)
- [Archive index](docs/archive/README.md)
- [AI workflow](AI_WORKFLOW.md) · [Handoff](AI_HANDOFF.md) · [History](DEV_HISTORY.md) · [Tests](TEST_CHECKLIST.md)
