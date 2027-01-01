# .1516 — Materials, Helios parity, MM3/MM4

Cris device PASSed .1515 at 13:27 AEST on 1 Jan, then requested Materials instead of UV on the mode dock, complete PBR map use in Helios, MM3/MM4, and additional polish if possible.

## Materials workflow

The existing UV mode ID, tool session, selection and UV owners are unchanged. Materials is the visible dock label/title; the 2D UV editor is still UV Editor. The PBR sources are a compact grid. Material zones can use the existing Pencil Surface Islands picker with a simplified Pick on model workflow: complete chart, private replacement preview, then the established one-checkpoint zone bake. No new gesture owner.

## MM3 — import baked texture sets

Import one local ZIP (stored or bounded deflate with CRC/structure checks) or up to 32 PNG/JPEG files. No external requests, extraction to disk, or graph execution. Review every map role; resolve duplicates and unlabelled normal-map conventions before applying. ORM/ARM G/B unpack into grayscale roughness/metalness, explicit DirectX normal green inversion, explicit base-colour/alpha separation. AO is not a native material slot; packed R is not mislabelled. Exact supported PNG samples and 16-bit height preserved; JPEG is decoded to validated PNG. Up to 2048px, 16 MiB per map, 24 MiB total validated set. Recognize exact BoxLab baked ZIP material.json factors, otherwise use native slot defaults. Cancel/invalid sets retain prior draft. My Materials/native project/export through existing owners.

Material Maker .ptex is a Godot/GLSL node graph. No arbitrary graph interpretation, scripts or community shaders. Use Material Maker's baked texture PNG output. Actual upstream 2048 brick albedo/normal/ORM textures imported successfully in audit; no upstream asset bundled.

## MM4 — geometry-aware smart wear

Existing mesh polygon triangle graph and face-corner UV rasterizer drive actual signed convex/concave dihedrals and surface-distance falloff, local +Y dust weighting, or existing bounded self-AO ray tracer (64px/16 rays, no inter-object AO). Private 256px preview; final 1K/2K bakes colour in linear colour space and scalar roughness/metalness into the atlas. 2K source detail retained. Optional opacity resizes only when required for GLB packing, retains factor; normal, emissive and height untouched. Object-specific baked material does not impersonate a portable procedural recipe. Save base material first, bake placement before Smart Wear. Requires complete current independently editable native UVs, no positive-area overlap, original paint/imported resource guards. No scene change until Apply and one native history checkpoint.

## Helios

Actual native colour, roughness, metalness and normal plus emissive and opacity. Emission sampled independently/additively, alpha coverage also affects shadow transmittance. Height kept as private native 8/16-bit sidecar to validated GLB; render tessellation samples exact repeated height and averages coincident boundary displacements to avoid seams. Maximum 32 subdivisions per side and 65,536 displaced triangles across sources; height strength bounded to 10% of local extent, not exact Nomad physical units. Zero strength exact. Private render setup fingerprint includes sidecar bytes/factors; source mesh, native UV, history, project and NOM bytes unchanged. Modelling viewport does not gain geometric displacement and public GLB still refuses a native height map, since standard GLB has no corresponding core channel. Existing strict guard for unsupported imported native height remains. Standalone HeliosStudio reviewed at 034b6bb; no changes to that project. Edit height through Materials, not a second Helios geometry owner.

## Test evidence

Focused implementation checks: 16 MM3 and adjacent tests; 5 MM4 geometry/UV/codec tests and 10 earlier AO/Blur tests; Helios 5 native geometry/texture tests plus 18 earlier owner tests. Combined release/Helios/renamed UV handoff gates 45/45. Existing UV panel title assertions intentionally renamed to Materials, preserving original session, geometry and history expectations.

Actual iPad-sized browser emulation: direct Pencil island route and existing chart zone bake/undo/export; 1024×768 PBR dock, portrait and 700px compact label fit; MM3 ZIP/Files 2K seven-map import, explicit role review, alpha/ORM unpack, exact DirectX inversion, portable material, exact NOM maps, GLB alpha/emission after Height clear, native Save/Open, network blocked. MM4 rapid live edge/dust controls, Cancel, procedural base to 1K baked UV set, Undo/Redo, real NOM/GLB and Save/Open. MM1/MM2 10 preset, full 1K/2K procedural/recipe/backup/preview/export workflow rechecked after integration. Cold offline procedural Worker, NOM/GLB/project, download failure recovery, explicit release switching passed before final renderer-only adjustment; final offline manifest verified. No device acceptance inferred.

Helios actual seven PBR map UI and genuine renderer texture/BVH data validated. Preliminary true GPU screenshot sampling red emissive centre (233/10/10 vs 10 red when disabled), zero opacity ray passes through, height-0 pixel-identical to undisplaced source, nonzero height visibly changes output; native source geometry/UV/history unchanged. Final exact factor and renderer check follows.

Final integrated pinned Helios actual tablet and GPU capture PASS at source emissive strength 0.65: centre RGB 219.36 / 9.56 / 9.75 with emission, red 9.72 disabled, red 31.52 after black opacity map; zero strength PNG exact, positive height and alpha map output different. 12,288 actual tessellated triangles, scalar factor correct, no JS/shader errors; dense zero-strength source does not consume tessellation budget and positive over-budget refuses atomically. Final pinned direct-island zone workflow also PASS.
Final full exact pinned regression: 4,232/4,232 local tests, zero skips/failures. Final PBR dock/portrait/compact label and preview, map I/O, Undo and Save/Open also passed. Earlier render setup browser entered Helios, then its preset tap timed out while concurrent software-GPU tests were running; exact dedicated render test and existing render-setup unit contract pass, separate hosted suite remains responsible for independent smoke. Do not infer physical iPad PASS.
