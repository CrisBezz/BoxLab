# BoxLab .1502 — visual UV workflow
Cris's 31 Dec 16:59 AEST feedback: the unwrap workflow felt like clicking and hoping, with a separate UV Editor needed to inspect results. Approved the audit recommendation at 17:04 AEST.

## Audit
- [Nomad Sculpt UV Unwrap](https://nomadsculpt.com/manual/topology#uv-unwrap): UVAtlas and BFF have shared Face Group choice and inspect-after-unwrap. Two methods' tradeoffs matter, but avoid algorithm jargon and preserve quick visual confirmation. No claim BoxLab implements BFF.
- [Original CozyBlanket](https://sparseal.com/cozyblanket/features/): direct seam drawing/deleting, region selection, gesture-driven unwrapping and island refinement on the model.
- [3DCoat UV workflow](https://3dcoat.com/documentation/manual/workspaces-rooms/uv-workspace/uv-workflow-example/): colour-coded changes after cutting, preview and distortion feedback before applying.
- [Blender UV editing](https://docs.blender.org/manual/en/4.5/modeling/meshes/uv/editing.html): live unwrap, pinning and packing; [stretch overlays](https://docs.blender.org/manual/en/latest/editors/uv/overlays.html). Use the useful feedback, not the desktop UI complexity.
- Existing authoritative owners: watlas/worker and guided planar nets, exact face-corner UV inspector and transactions, direct seam picker/store, direct surface island gestures, UV workspace, overlap/stretch/atlas estimators, paint/import migration. No duplicate UV kernel or proprietary code.

## Artist workflow
1. Select one Base object and UV. Tap Auto Unwrap. Use Facegroups and Use drawn seams are independent choices. Default automatic packing; legacy Guided/Seam Unwrap and detailed packing under Advanced. Planar/face atlas/projections, exact facegroup seams, reset and refinement under More. The existing explicit preparation buttons appear when necessary.
2. Review the actual candidate on the 3D mesh and matching coloured atlas. Islands, checker, stretch (green low → red high; red also indicates detected overlap), Model. Compact summary uses complete mapped faces, islands, proven atlas area only if no detected overlap and within tile, actual max shape stretch. Limits/invalid data reported, never false zeros. Orange UV boundaries. Preview labelled not applied, current layout labelled saved UVs. Underlying viewport look untouched.
3. Draw UV seams with Pencil (finger navigation unchanged). Cyan stroke, magenta guides. On a completed mark/erase/undo/clear, optional default-on bounded debounced live preview uses the existing private unwrap worker; cancel earlier work at stroke start, do not commit. Review updated unwrap closes the drawing palette and retains valid candidate; if no candidate it starts one. Disable Live unwrap preview for heavier models. Apply/Cancel remain explicit, one native history checkpoint, existing paint/native/embedded resource migration unchanged. Apply leaves review visible; Model restores original shading. Edit islands on model enters the existing Pick, Move/Scale/Rotate/Relax/Tweak/Pin/Lock/Clone/Cut/Stitch and Re-unwrap palette; Done returns to visual review. The full 2D UV Editor is optional, never required for ordinary unwrap.
4. Leave UV and enter Paint or export. Existing source map/paint and modifier restrictions remain; review is read-only, bounded at 4,096 faces and complete covered source corners, and uses exact exporter triangle provenance. No geometry or source texture changes on preview, no new atlas solver, no raised budgets.

## Verification
- Two independent owner tests for exact metrics, overlap/outside/unknown values, actual non-pickable geometry, colours, checker uniform, matrix and disposal.
- Real 1024×768 touch browser automatic preview, atlas, modes, Apply/Cancel, Pencil live preview and correct direct island handoff, undo/redo, Facegroups plus drawn guides, native NOM. Existing direct seam and surface tests retain prior assertions. Scripts that use legacy projections now open the intentional More fold.
- Device and deployed hosted verification tracked separately.

Final exact release: 4,180/4,180 local npm; 23 protected topology; 28 release checks. Actual File model→UV→layered Paint→NOM/GLB/reimport, direct seam guides, 2D Relax/Pins, PBR slot round-trip and cold modern/legacy offline passed. Last correction was only canonical release cache pins, validated by final manifest and regression. Physical iPad not yet accepted.
