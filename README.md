# BoxLab

**[Launch BoxLab](https://crisbezz.github.io/BoxLab/)** — the iPad-first, Pencil-friendly polygon modelling companion to Nomad Sculpt. The public link always opens the online edition; no installation or subscription required by BoxLab.

## From mesh to finished model

- **Build:** Add parametric shapes, architectural elements, reusable components or imported OBJ, GLB/glTF and supported Nomad projects.
- **Model:** Vertex, Edge, Face and Object radials; precision transforms, extrude, inset, bevel, cutting, bridging and subdivision. Live modifiers, symmetry, soft selection and brushes, with explicit baking.
- **Retopology:** Draw and edit quads over a locked reference, using patches, ribbons, transitions, live symmetry, surface-aware smoothing and relax.
- **Materials:** Direct on-model UV seam and island editing, automatic atlas unwrap, checker/stretch preview and 2D editing. Seven PBR slots, Poly Haven downloads, procedural materials, texture-set import, material zones, Smart Wear and My Materials.
- **Paint:** Layered UV colour/material painting or vertex colour, roughness and metalness. Source maps up to 2K; the editable paint coverage remains bounded. Export full baked map sets.
- **Present:** Studio viewport and integrated Helios ray tracing, with lighting/render setups, sized PNG output and a link to [standalone Helios Studio](https://crisbezz.github.io/HeliosStudio/).
- **Export:** Native NOM, GLB and OBJ, including supported live Nomad primitives and material maps. The File menu's **Check NOM / GLB** reports compatibility for the selected export geometry before creating a file.

## Getting started

Use one finger to orbit, two fingers to pan/pinch, two-finger tap to undo and three-finger tap to redo. Choose a mode, select geometry and tap the gizmo puck for its tools. **File → Workflow guide** provides the in-app overview.

Save an editable **.boxlab** project to Files/iCloud Drive before export. Exported files are separate snapshots. Use NOM when you need supported native editable information or Height; standard GLB requires baked placement and has no native Height slot. OBJ is geometry-only. In Materials → Material slots, **Save map set · ZIP** saves the complete validated, baked-position map set and factors for reuse in BoxLab or Helios. It does not change your model. Use My Materials portable files for editable recipes and live placement. Preserve separate backups of both My Components and My Materials.

Offline is optional: use **File → Prepare offline**, then Open downloaded build. Offline work opens under `/BoxLab/offline/` and does not take over the public URL. If an older installed offline worker keeps opening a stale build, save your scene and close other BoxLab tabs, then use [the one-time migration entry](https://crisbezz.github.io/BoxLab/live.html) → File → Restore original online link. This retains your downloaded copy and local recovery data. After that, use the normal public URL.

## Release and development

The numbered active release is in [version.json](version.json). The release is tested against the established regression suite, with physical iPad acceptance recorded separately. Built-in guards intentionally refuse unsupported geometry/material combinations rather than discard user data.

Read [AI_WORKFLOW.md](AI_WORKFLOW.md), [AI_HANDOFF.md](AI_HANDOFF.md), [ROADMAP.md](ROADMAP.md), [TEST_CHECKLIST.md](TEST_CHECKLIST.md) and [DEV_HISTORY.md](DEV_HISTORY.md) before maintenance. Main is authoritative. Frozen Beta 2–7 directories remain untouched. The [prior historical README](https://github.com/CrisBezz/BoxLab/blob/26ef096dba7c0f57d3ee1d512d15b363babcb494/README.md) retains the original v0.5 release history and beta links.
