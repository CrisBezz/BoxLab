# Performance bundle: selected-edge gizmo frame work

The .1499 Total Gizmo derived all authoritative edge records twice per RAF: selection existence, then selected-vertex center. Even an unchanged selected edge or an empty Edge mode rebuilt the complete native Map/edge arrays continuously. A camera orbit or idle view needed none of that repeated topology derivation. Historical .1138 cage-selection optimization failed actual iPad acceptance; this change deliberately does **not** alter the cage, render proxies, picker, gestures or modelling owner. Exact primary selection/puck/transform/etc. behavior is retained.

## Bounded implementation

The existing Total Gizmo's presentation lookup now resolves component vertex IDs once per frame and shares them with the center calculation. For real face-only topology, the selected-edge resolver keeps a **single** numeric record of the ordered face lengths/indices (32-bit words), exact selected vertex indices, ordered selection IDs, and the owner identity. Each reuse compares every ordered face index; a synchronous session transition discards the per-frame endpoint list and resolves again before drawing; mesh replacement, same-size in-place mutation, face reordering, changed selection, changed edge/key method, or changed vertex count invalidates it. Actual position vectors remain live and are never cached. The native `edges()` owner still resolves the exact IDs on the first call. Any loose/virtual topology uses the original authoritative reconciliation each time, as do over-budget or unsupported records. No hash collision risk; no mesh-size cap increase. Snapshot maximum 524,288 words (2 MiB) and 16,384 selected edge IDs. Empty plain Edge mode does not rebuild a table to answer a zero-length selection. This cache is only for the overlay; no modelling action or transform ownership uses it.

## Evidence

`node scripts/benchmark-gizmo-edge-frame.mjs`: frozen 1499 selection/center functions and actual revised functions, actual EditableMesh + loose-topology owner, alternating matched CPU samples, seven warmups, 17 samples. Linux x64 Node 24.24.0, no GPU/native iPad claim.

| Faces | Selection | Prior median ms | Current median ms | CPU speed-up | Current topology bytes |
|---:|---|---:|---:|---:|---:|
| 256 | 3 edges | 0.689 | 0.095 | 7.24× | 5,120 |
| 2,304 | 3 edges | 4.773 | 0.487 | 9.81× | 46,080 |
| 9,216 | 3 edges | 23.763 | 2.040 | 11.65× | 184,320 |
| 25,600 | 3 edges | 94.882 | 6.727 | 14.10× | 512,000 |
| 2,304 | Empty | 2.208 | 0.0075 | 295× (tiny denominator) | 0 |
| 2,304 | 128 edges | 4.932 | 0.548 | 9.00× | 46,080 |

Warm edge-table derivations: prior 34 / current 0 for each selected case; prior 17 / current 0 for empty mode. The stage benchmark does not establish whole renderer frame latency or safe iPad capacity.

Real mobile Chromium editor (1366×900, SwiftShader), File Open 2,304-quad curved model and actual Pencil edge tap, existing diagnostics callback measured 26 frames per runtime. Complete gizmo callback mean 17.85→10.53 ms, p95 37.9→22.2 ms (~41% reduction); same full app and source geometry; only comparator page substitutes frozen .1499 presentation functions/lookup. Candidate page serves actual source. This is cloud/headless evidence, not iPad acceptance. Native device comparison in View > Diagnostics > Performance must still check large-model navigation, edge selection, transforms and Save/Open, and overall GPU/renderer memory.

Candidate interaction gate: 2,304 quads opened via actual File, real Pencil edge tap, finger orbit maintains exact geometry and selection and correct live projected anchor, touch exact X move edits only the selected endpoints, one Undo/Redo restores exact positions and faces. Browser fixture queues touch input promptly to avoid headless software-renderer CDP acknowledgements becoming the genuine 500 ms background-hold inversion gesture. First comparison test triggered that hold, then the corrected input burst passed. The native gesture owner is unchanged.
