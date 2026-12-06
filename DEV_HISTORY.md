# BoxLab development history
Current volume: December 2026, from .1300. Older entries: [immutable archive](docs/archive/2026-12-06-build-1300/README.md).

## 2026-12-07 — .1304 corrected three-face shoulder; .1303 user FAIL
User reports .1303 angled cuts in wrong places. Exact saved model and screenshot comparison show the red-marked outer-to-cap corner edges already exist; .1303 added three other diagonals. Reworked the same optional through-kernel retopology to remove the three straight shoulder seams by joining adjacent patches, keeping the displayed triangle fan anchored at each old corner. Exact fixture checks 26 vertices/15 faces, marked edges present, unwanted edges absent, same rendered surface area/volume, closed topology and Undo/Redo. Authored crease keeps its seam. Protected/focused 70/70 PASS; full npm test 3696/3696 PASS, plus added crease test 4/4 focused. Hosted Topology regression run 2431 SUCCESS, with browser UV/modelling/Retopo/component checks passing; live Pages .1304 shell verified. Device .1304 pending.

## 2026-12-06 — .1303 three-face inward shoulder; .1302 user PASS
User accepted Same Facegroup .1302 and supplied a .boxlab model showing straight shoulder seams after inward extrusion. Reproduced the exact 26-vertex/18-face mesh from a three-face raised cube corner followed by opposite three-face negative cut. In the existing through-kernel, conservatively join each cut-face patch to its adjacent wall and split on the diagonal; preserve groups, creases, original mesh, face count, closed topology and exact solid volume. Unsupported shapes keep the established cut. Focused corner/Knife/Through gates 61/61 PASS; full npm test 3696/3696 PASS after correcting the release-owner loader pin. Hosted result pending. Device .1303 pending; next: test three visible diagonals, all-angle overlap, Undo/Redo and Save/Open, then resume M1 audit.

## 2026-12-06 — .1302 Same Facegroup; .1301 user PASS
User confirms .1301 Vertex Path PASS. M1 audit found Facegroup authoring and group-name validation in the original owner but no Select Same Facegroup action; added a read-only group query and contextual selection-panel button, with mixed/ungrouped refusal. Existing bridge changes only selected face indices. Focused owner/UI/release 16/16 PASS, protected topology 23/23 PASS, full npm test 3693/3693 PASS. Hosted Topology regression run 2429 SUCCESS, with browser UV/modelling/Retopo/component checks passing; live Pages shell and changed script .1302 verified. Cloud browser lacks WebGL, so no manual viewport PASS inferred. Device .1302 feedback pending; next audit material similarity, saved sets and seam selection.

## 2026-12-06 — .1301 Vertex Path; device PASS pending
M1 owner audit found Grow/Shrink/Connected/Invert/Convert and Loop/Ring/Boundary loaded; shortest path absent. Extended existing advanced-selection action with Vertex Path, using a read-only length-weighted edge route and selection bridge. Two selected endpoints required; disconnected path leaves selection intact. Protected topology gates and final full npm test 3691/3691 PASS; release loader graph and reviewed asset hashes updated. Device PASS pending. Next: device feedback, then audit remaining M1 scopes.

## 2026-12-06 — documentation reset (no runtime release)
User requested all development documents and workflows be made efficient. Archived exact Git blobs of the five original core documents at the accepted .1300 baseline 8cd1a10ceeab31dfe9b04152ca0426a6d017d62e; replaced active files with concise forward roadmap, current handoff, workflow, regression index and rolling history. Added targeted reference index and preliminary source-based Nendo/Silo duplicate register. No geometry, UI, tests, cache markers or frozen beta changes. Next: complete candidate source/UI/test audit and implement one confirmed gap. No device test required.

## 2026-12-06 — .1300 user PASS
Bounded UV7 accepted: native layered/image/scalar and eligible imported multi-map PNG UV0 migration; alpha, source provenance, one checkpoint, padding, safe refusals. .1296 UV6 PASS remains protected. Exact release records, test evidence and older history are in archive.

## Entry format for future builds
Date / build / user PASS or FAIL scope; changed owners and reason; actual focused/full/hosted results and live verification; short device status; next action. Keep one entry per meaningful milestone, link detailed reports rather than copy them. Rotate at month boundary or 24 KB; retain exact previous volume and index link.
