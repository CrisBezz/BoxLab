# Vertex material → UV material bake

The **V Paint → Bake UV material** control bridges native vertex painting and the layered UV Paint workflow. It is deliberately explicit: direct native vertex paint remains the most compact editable vertex representation, and direct NOM still preserves its original linear vertex channels. Standard GLB has no standard per-vertex roughness or metalness. Converting to UV maps makes all three channels portable using ordinary PBR textures.

## Artist workflow

1. On an independent Base object, enter V Paint; paint Colour, Roughness and Metalness as usual (or Fill a channel). Finish any live modifiers first. Existing imported textures and texture-painted objects are protected.
2. Choose 512 px or 1024 px. Tap **Bake UV material**. Existing complete, in-tile, non-overlapping native UVs are kept without repacking. If no UVs exist, the existing BoxLabUV worker stages a private atlas; it does not write temporary UVs onto the source.
3. Review the three generated map thumbnails. **Cancel bake** leaves original vertex data, UVs, geometry and history unchanged. **Apply bake** replaces vertex material with the standard BoxLab PBR-slot material and unlocks the original mesh. One Undo restores exact vertex data and original UV state. The bake is a raster representation, not a lossless inverse; save a vertex-painted project first if you want an editable vertex master after closing the project.
4. Use UV → Material slots · PBR to inspect the resulting maps, or open UV Paint and add a material layer over the baked base. Save/Open, normal Base NOM and standard GLB/Helios handoff use the existing PBR owners. Source maps are protected beneath Paint layers.

## Representation

Native RGB bytes are linear. The bake interpolates actual V Paint fan triangles in linear light, converts colour to sRGB once, and stores grayscale roughness and metalness as linear bytes. Unpainted scalar defaults are the existing .65 roughness / zero metalness. The ordinary material slots use unity factors for both scalar maps for faithful transfer. Sample centers match existing UV raster/padding; 4px derived gutters fill only unmapped neighbors. The export uses exactly the same native corner UVs and ordinary PNG/PBR resource owner. Roughness/metalness pack into standard GLB G/B; direct vertex scalar GLB still refuses.

Vertex Paint's 4,000 vertex/triangle limit stays in place. The preparation rejects stale/missing/invalid or overlapping *existing* UVs, UV triangles too small to sample at selected size, and face triangulation discrepancies unless an affine planar mapping proves that both 3D triangle representations agree. It also rejects the existing resource/geometry restrictions and caps raster bounding-box work at 2M texel visits. No remeshing, displacement, new vertex scalar export extension, or 2K editable paint stack is introduced. A higher bake resolution helps tiny UV regions but cannot restore missing detail from sparse vertex meshes.
