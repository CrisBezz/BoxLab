# BoxLab final artist workflow

**Later update:** [Layered PBR paint in .1495](PBR_PAINT_LAYERS_1495.md) integrates the authored-slot base with editable paint overlays. The following is the original .1493 workflow and scope.

Cris requested a Nomad-style PBR slot setup with preview before applying to the whole UV, and a native vertex-paint workflow, on 30 December 2026. These are separate representation choices, not interchangeable layers.

## Texture material slots

1. Select a new or independent unpainted Base object, create complete native UVs.
2. Open UV → Material slots · PBR. Choose PNGs in the individual Base colour, Normal, Roughness, Metalness and Emissive slots. White is available as base. Use a matching square pair for roughness/metalness (equal dimensions).
3. Rotate the lit preview sphere, adjust roughness/metalness/normal/emissive factors. Preview before pressing Apply to whole UV. Cancel leaves native UVs and the object unchanged.
4. Studio displays the actual material; reopening the same authored material through Material slots retains the map choices. Save a native .boxlab project and export its Base geometry to NOM or GLB.
5. Existing imported material resources and editable UV Paint layers are protected, not silently replaced. This workflow authors the existing native NOM material resource, not new raster paint layers. Standard opaque maps, 16–1024 px, aggregate 8 MiB per material. Grayscale scalar maps or exact grayscale RGB/RGBA only; no packed ORM import, transparent materials, custom transforms, AO slot or displacement. Existing separate UV Paint AO and opacity workflows remain supported on their eligible editable objects. GLB packs roughness/metalness losslessly into G/B. Normal maps are OpenGL +Y.

## Native vertex material painting
Select a new independent editable Base mesh (no imported/painted material resource, no loose geometry or live modifiers). A pre-existing native UV layout is optional; colour does not require it. Use **V Paint** on the mode bar. Choose Colour, Roughness or Metalness. Pencil paints with adjustable brush radius/strength and pressure, fingers navigate. Each channel affects the real Studio PBR shading. Fill applies the selected channel to every vertex; each stroke commits one native history transaction. Save/Open retains the actual vertex materials. NOM uses linear u8rgbm and separate u8 roughness/metalness. RGB-only GLB uses linear COLOR_0. The resolution follows vertex density, not texture pixels: start with appropriately subdivided, baked geometry. Current guard is 4,000 vertices and 4,000 fan triangles, no arbitrary topology transfer; painted meshes remain protected from topology operations. Clear paint unlocks the original mesh with Undo available. Standard GLB does not carry per-vertex roughness/metalness. GLB and the GLB-based Helios handoff refuse when scalar vertex channels are authored, rather than silently dropping them. Use Base NOM for all three channels or RGB-only GLB. OBJ export refuses rather than silently dropping colour.

## Direct UV work
Use Surface islands · 3D to pick a chart. Soft UV Tweak drags clearly visible interior nodes with adjustable connected reach; pins and the chart rim remain fixed. Original / Cancel / Apply show the exact candidate before a single native history transaction. Lock selected chart protects it from other edits within that session; green lock markings are not saved project data. Whole-atlas operations are refused while locks are active, and a locked source may be used read-only for compatible cloning. Finish direct UV editing before applying textured materials.

## Retopo
With a locked reference surface and independent Base patch, Fill gap picks a closed internal hole with 6–16 even boundary edges. Pencil drag its central junction on the reference for a live projected all-quad candidate. Apply or Cancel; reference and existing perimeter remain exact. Use the established Extend, Bridge, Clone, Move, Smooth and Relax for other situations. This is not arbitrary auto-quad remeshing.

## Helios
View → Ray Trace → Lights → Full render setup. Save the setup file alongside the matching .boxlab project. Open restores camera, supported material controls and lighting in the matching scene. The source model and authoritative texture maps are unchanged. Lighting-only setup remains freely transferable. Full setup refuses other scenes and temporary render-map replacements; viewport aspect still governs framing.

## Memory
No 2K editable raster cap was added. The [actual memory audit](audits/PAINT_BUDGET_1492.md) shows why: a full 2K layered colour resource reaches 92 MiB before historical edits, maps, filter buffers and GPU allocations; its base64 colour alone exceeds the existing native project limit. Texture-slot source maps and vertex paint have independent conservative bounds.
