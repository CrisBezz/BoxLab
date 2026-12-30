# BoxLab paint memory audit (.1492)
Baseline commit 775f1e89d49395561f20963b15f45a6f9a4d4eed, 30 Dec 2026.
Cloud only, no actual Safari/iPad memory or Pencil timing measurements. No runtime changes or increased caps.

## Exact retained payload sizes
One opaque colour raster = 4 bytes/pixel; layered resource retains base, up to three RGBA overlays, flattened RGBA preview, up to three R8 masks. Actual resource = 23 bytes/pixel with all masks. Image recipes retain each original (encoded <=2 MiB) and decoded pixels (<=4 MiB at 1024). Up to three images add <=18 MiB independent of target resolution. Three current R8 scalar channels (roughness, metalness, opacity) are independently 512² = 0.75 MiB total, not included below.

| Colour profile | 512² MiB | 1024² MiB | Hypothetical 2048² MiB |
|---|---:|---:|---:|
| One RGBA raster | 1 | 4 | 16 |
| Layered Base + preview | 2 | 8 | 32 |
| Base + preview + three RGBA overlays | 5 | 20 | 80 |
| Above + three R8 masks | 5.75 | 23 | 92 |
| Above + three maximum retained images | 23.75 | 41 | 110 |
| Full raster resource base64 bytes (all unique) | 7.67 | 30.67 | 122.67 |

Current paintBudget unique/expanded: 512 raster 8/16 MiB, image 24/48; layered 1024 raster 32/64, image 48/96. Each scalar pool independently 4/8 MiB. High-resolution budget gate recognizes exactly 1024² layered resources; 2048 is refused independently by raster, layer, preview, export, adjustments, image projection, AO, filter, brush and project codecs. Native File Save/Open limit 32 MiB ordinary / 96 MiB if 1024² layered paint present. Recovery 3 drafts/128 MiB aggregate/96 MiB individual. Encoded GLB-resource pool also independently capped at 24 MiB. Merely raising MAX_SIZE would not make these coherent.

History stores immutable paint-resource references through checkpoint snapshots (object-management.js) rather than eagerly copying on unrelated edits. Paint edits do replace the full committed colour resource by capturing owned copies of all layers and masks; distinct versions can remain alive in 50 History tokens. One fully layered raster object with 50 distinct committed versions costs up to 287.5 MiB at 512 or 1150 MiB at 1024 before current object, preview, history mesh clones, scalar resources or JS overhead. Hypothetical 2K requires 4600 MiB for equivalent history. **A texture budget alone is insufficient.** Current save pools do not bound total historical paint memory.

Texture allocation in paint-target.js: preview RGBA DataTexture points at active canvas bytes; material mode may own another full RGBA colour map, plus three scalar textures expanded to RGBA8 (1 MiB each), despite committed R8 storage. Current colour CPU texture buffer ownership may reach 8 MiB (1024 primary+material), plus 3 MiB scalars. Potential GPU upload total similar (no mipmaps), GPU residency depends on renderer usage; environment, geometry, additional overlays and future PBR maps separate. Hypothetical 2K colour pair 32 MiB + scalars. Actual brush contact: current RGBA working layer + before snapshot + Float32 per-texel coverage (3 * 4 bytes/pixel): 12 MiB at 1024 or 48 MiB at 2K. Blur nonuniform path allocates two Float64 RGBA atlas buffers: 64 MiB at 1024 or 256 MiB at 2K, plus copied ownership labels (4 B/px) and optional linked neighbor indices (16 B/px). 2-million UV bounding-box raster work guard also constrains layout; 2K full atlas would exceed it. Domain coverage mask, padding, image decoding, AO samples, and on-demand output have their own guards.

## Reproducible cloud measurements
Run one fresh process for each size:
```sh
node --expose-gc scripts/benchmark-paint-budget.mjs 512
node --expose-gc scripts/benchmark-paint-budget.mjs 1024
```
Actual .1492 resource and layer capture, raster dabs, real domain & 8-pass filter, display CPU texture owner, base64 entry, project colour pool encode/decode. Deterministic nonuniform full masks. Node v24.24.0. Single run per size; wall times not iPad performance claims, scheduler noise and JS engine vary. Process RSS includes intentionally retained inputs, old/new edit resources, flattened outputs, encoded strings and decoded copies, not typical app peak. No WebGL GPU heap measurement.

| Operation | 512 ms | 1024 ms |
|---|---:|---:|
| Full resource capture | 101.75 | 240.92 |
| Flatten | 84.42 | 205.20 |
| 100 radius24 dabs | 101.61 | 65.71 |
| Full edited resource capture | 121.40 | 346.91 |
| Raster domain (inset quad) | 137.97 | 120.49 |
| Actual 8-pass blur | 356.54 | 813.68 |
| Actual 4px gutter | 89.93 | 183.83 |
| Resource encode | 1704.51 | 4367.77 |
| Resource parse/decode | 1889.25 | 5287.96 |
| Project colour preflight | 1632.31 | 2437.56 |
| Decode project colour pool | 3115.89 | 11252.73 |
| Peak process RSS (MiB, stress workload) | 367.75 | 1208.18 |

Both benchmark profiles confirmed editable/flattened exact parity, actual native resource encoding/decoding, project colour ref resolution; 2048 remains explicitly refused. Timing variability means the smaller apparently slower brush/domain operation should not be treated as an improvement.

## Recommendation
- Keep normal editing at 512/1024 and keep scalar maps at 512. In existing multi-map work prefer preserving channels instead of growing all maps simultaneously.
- First measure iPad 1024 full-layer scene with all PBR channels: repeated strokes/undo/redo, layer/mask edits and filters, save/open/recovery, render/export, 20–50 edit sequence and terminate/reopen. Capture wall timings and usable frame rate, device model/OS/observed reload/memory failure; WebKit JS heap APIs are not reliable device-total memory metrics.
- Before exposing 2K, pilot a *bounded separate* profile with exact compatible project schema; remove full-stack history duplication via immutable per-layer or tile sharing/delta/incremental composition, preflight colour+scalar+history+working copies, refactor base64 preflight (currently reencodes every paint commit) and add bounded tiled filter/dirty texture upload. Preserve existing true undo and atomic failure; never delete current resource to make room.
- A future one-base or one-overlay 2K pilot raw payload is much less than full 92 MiB (base+preview32, one masked overlay52 MiB) but still unsafe if 50 full-copy revisions or current 2K filters are enabled. Prove a complete round trip at target memory before increasing the cap. No plain upsample/export claimed as higher-detail editing.
