# MM1–MM2: procedural materials in BoxLab (.1515)

## Source audit and engineering decision
Cris approved Material Maker-inspired native material creation and editable gallery on 1 Jan 2027, explicitly requiring baked UV textures for NOM export. Audited upstream [RodZill4/material-maker](https://github.com/RodZill4/material-maker/tree/bc8ed144edba4229d50913ad485664b7bc40b6af) at bc8ed14 (2026-12-24): 399 .mmg node-definition files including variants/internal nodes, shader composition and graph/parameter format, ten export target profiles, examples and [MIT licence](https://github.com/RodZill4/material-maker/blob/master/LICENSE.md). Godot renderer uses GDScript, SubViewport/ShaderMaterial and RenderingDevice; the [web entry](https://github.com/RodZill4/material-maker/blob/master/start.gd) cautions about export, painting, high-bit-depth and Safari preview limits. No Godot transplant, cloud service, arbitrary .ptex/GLSL execution, external material assets or blanket community-asset licence claim.

Periodic value noise and running-bond brick math adapted from upstream perlin.mmg/bricks.mmg to bounded JS. MIT notice in src/procedural-material-license.js. Other formulas, channel derivation and UX authored in BoxLab; no Shadertoy/Voronoi third-party shader copied. Material Maker internal normal encoding is not used: generator produces OpenGL tangent RGB8 directly from the same periodic height field. No EXR/DX/ORM import promised.

## Artist workflow
1. On an independent native UV mesh, UV → Material slots · PBR → Create Material.
2. Choose ten actual preset swatches: running bond brick, timber, weathered metal, concrete, stone, ceramic tiles, marble, fabric, terrazzo, leather. Scale, detail, relief, roughness, metalness, base/accent colour, seed or Randomise, optional height. Controls update a 256px private sphere and whole-object preview (zone replacement uses existing sphere until Preview zone). Cancel recipe restores original draft.
3. Select 1K/2K, Generate full material. Base colour/roughness/metalness/OpenGL normal PNG and optional 16-bit height. Atomic slot validation. Material placement and Bake placement, layered Paint, zones and export remain their original owners. Height NOM-only, not geometric displacement; GLB without height and with compatible placement.
4. Save in My Materials or individual .boxlab-material before applying. Use a recipe then Edit procedural recipe to regenerate; file and library backup/restore include bounded versioned recipe and exact baked bytes. Existing files compatible. Applied project contains baked maps/native UVs independent of cache; recipes remain portable material assets, not executable shaders in project/NOM. Editing individual maps or baking placement invalidates the recipe association; post-material factors and live placement remain editable.

## Limits
Cancellable worker; only latest valid generation populates slots. No network or new dependency. Preview 256px, final 1024/2048. Existing <=16 MiB/image, <=24 MiB/set, 24 entries / 48 MiB gallery; over-budget refusal with 1K advice. Existing paint resolution and imported resource guards unchanged. iPad performance needs device review. Manual cloud run 20 default/extreme 2K sets including height within limits (defaults 2.10–12.95 MiB, extremes 6.75–23.26 MiB; kernel 2.4–6.0s concurrent).

## Optional beyond this bundle
MM3 compatible exported map-set batch import then strictly validated .ptex subset. MM4 geometry-aware AO/curvature/cavity wear. No arbitrary graph UI or renderer transplant; return to final BoxLab polish per Cris.
