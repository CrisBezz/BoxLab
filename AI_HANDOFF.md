# BoxLab current handoff
Updated 2026-12-29 | .1397–.1456 user PASS; .1392 assembly and .1391 painted handoff user PASS; M11 closed at .1390. Earlier scoped outcomes remain in TEST_CHECKLIST and DEV_HISTORY.

## Current state
- User froze PoseLab/HairLab and returned to BoxLab. .1467 exact hosted Topology run 51678278116 passed (3,991 local/hosted tests), live marker verified 29 Dec. .1467 iPad acceptance not explicitly stated; .1466 and earlier scoped PASS preserved.
- .1468 final quality first bundle: native complete BoxLab UV plus supported colour/layered paint, roughness, metalness and opacity stay attached through live whole-mesh Relax/Smooth and Bake. Existing native UV binding is position-independent. Preview uses actual evaluated surface, existing GLB/NOM live vs baked exact. Imported maps, unsupported channels, combined topology-changing stacks and interactive painting until Bake/reset remain guarded. Other deforms retain their original guards.
- Plain unpainted native UV Bake now preserves Catmull–Clark / Keep Shape / directional SubD and native Mirror face-corner correspondence. Mirror explicitly confirms shared reflected UVs; no silent repack. Ambiguous coincident bindings refuse atomically. Painted/topology-changing/imported map and marked Mirror crease guards retained.
- UV → Surface seams: mark or erase visible shared edges directly with Pencil, live cyan draft and magenta guide, local Undo Stroke, existing Seam Unwrap preview/Cancel/Apply. Guides session-local, not saved; UVs unchanged until Apply. UV → Surface islands · 3D: real island-tinted checker grid, seam boundaries, select a visible island, direct Move/Scale/Rotate private preview then one native UV history transaction. Only unpainted complete native UVs edit; painted/imported inspect only, evaluated topology guarded. Original 2D UV Editor retained. No proprietary Cozy code.
- Retopo → Erase: Pencil stroke paints red temporary face preview; release valid visible patch selection for one reversible delete, weld/evaluated Mirror X remains coherent. Locked reference read-only; mapped/painted patch guarded. Existing X/zigzag removal and Smooth/Relax untouched.
- Existing .1462 R1/R2 offline/recovery, .1463 Open in Nomad, .1464/.1465 measured UV/Retopo, .1466 R4 stale imports/actual NOM/GLB Check, .1467 batched File imports protected. M11 Nendo/Silo selected rollout closed; standalone native/Rust parked. UV1–UV7 and .1345 chart relaxation remain canonical. Previous detailed state and all device evidence [archived exactly](docs/archive/2026-12-25-build-1467/README.md).
- Current user directive 29 Dec 22:22 AEST: as much verified overnight work as practical; direct graphical on-model UV and CozyBlanket Retopo are priorities before final finish. See [specific audit and queue](docs/COZYBLANKET_WORKFLOW_2026-12-29.md). No new third-party proprietary engine, no automatic destructive UV editing.

## Next work
M11 closed; R1/R2 passed. C1/R5.1–2 .1468 final full suite 4,006/4,006, all seven integrated browser gates including offline cold launch/update passed; hosted and physical iPad acceptance pending. Next C2 on-model local unwrap/relax and guide-based Retopo workflow, R5.3 supported painted topology bake, then R6 precision/reuse and R8 finishing. See [roadmap](ROADMAP.md) and [device check](TEST_CHECKLIST.md).

.1305 Group1 and .1310 inward corner, .1308 seam/Quick Sets, .1311 A/B/C persistence, .1313 named selection picker fix, .1314 Quad Spin PASSes are protected. Exact contracts: TEST_CHECKLIST and archive; material similarity needs per-face material slots.

## Reading
Read the active docs and use docs/DEVELOPMENT_REFERENCE.md to find older protected cases.

## Protected owners
Preserve original EditableMesh, scene/history, active/inactive render and project/UV/paint owners; original Multi pin, frozen betas, accepted Pencil gestures, component selection, tool-session/UV/Retopo/paint owners. Detailed historical protections remain searchable in archive. See TEST_CHECKLIST before touching any protected subsystem.
