# UV menu audit — 30 November 2026

## Current ownership

| User task | Existing owner | Current entry |
| --- | --- | --- |
| Inspect islands, move/rotate/scale, pack, density | `src/uv-workspace.js` | UV tools → Open UV Editor |
| Create automatic or face islands | `src/mesh-health.js` with native UV edit/history | UV tools → Make islands |
| Project by object shape or plane | `src/mesh-health.js` | UV tools → Project by shape or plane |
| Re-unwrap one Facegroup | `src/mesh-health.js` | UV tools → Refine a Facegroup |
| Mark/clear seams, cut and stitch at selected edges | `src/mesh-health.js` Edge controls | Edge tools; UV dock points there while retaining selection |
| Remove paint / UVs | `src/mesh-health.js` | UV tools → Reset paint or UVs |

## Findings and changes

The old UV panel placed Facegroup refinement first, then an angle input, nine mixed projection buttons, a help block, destructive reset controls, Editor access and whole-layout transforms. The sequence concealed the common path: inspect an existing layout, make islands when needed, then refine. The .1260 layout puts Inspect & edit first and Make islands second. Projection, Facegroup, help and reset sections collapse. All original control IDs and event handlers remain. The UV radial has been removed. UV from Edge mode locates the existing Edge seam actions without switching selection mode.

This is UI organisation only. An Auto atlas or projection still replaces UV coordinates and requires unpainted compatible Base geometry. The reset controls remove paint or UVs with native Undo. Existing layout transforms remain inside the UV inspection section. The UV Editor retains its own selection and island tools. No seam, atlas, history, painting or topology implementation was duplicated.

## Next decisions

1. Decide whether UV should eventually become an independent editing mode or remain a dock shortcut to Object UV tools and Edge seam actions.
2. Decide whether Edge seam selections should carry into an Object unwrap preview. That needs an explicit selection snapshot and object/topology validation; a mode click currently clears the selection.
3. After device feedback, consider moving whole-layout Rotate/Flip into the UV Editor and showing contextual action availability in the panel. Keep this separate from UV algorithm changes.
