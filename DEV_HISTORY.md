# BoxLab development history — current volume

Previous exact history through .1479: [archive](docs/archive/2026-12-30-build-1479/DEV_HISTORY.md). Cris explicitly passed .1470 on iPad at 17:00 AEST 30 Dec (not .1471–.1479). Hosted .1475/.1476/.1477 passed; .1478 initial component tap timed out and identical test passed in cumulative .1479; .1479 full hosted run 52663050428 passed.

### .1480 — multi-edge Curved Stitch (2026-12-30)
- Existing on-model Curved Stitch now accepts complete open connected interface up to 64 explicit shared seams between exactly two compatible native unpainted islands. Pencil trace or tap successive edges; partial, marked, disconnected/branched/closed or ambiguous interfaces refuse, preserving the draft. Existing worker and private checker Original/Cancel/Apply; all selected joins verified, unrelated UVs and topology exact. No arbitrary atlas/mapped/painted stitch.
- Real 60-degree two-edge sample, 1366×900 and 1024×768 actual Pencil/browser, exact separate chart, Undo/Redo; single-edge and flat Stitch legacy browser regressions passed. Final integrated 4,060/4,060 local tests, no failures or skips; actual integrated multi-edge Pencil test passed; 509 offline assets, 7.29 MiB. Hosted and iPad pending.
