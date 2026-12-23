# BoxLab standalone iPad preview (1461)
This is a separate prototype, not a release of the web app or a signed device IPA.
It reuses the accepted .1461 core (Cris iPad PASS, 22 Dec 08:35 AEST).
The iPad reported Save/Open and GLB working in Airplane Mode; the first NOM
export failed because it fetched the donor at export time. No main or Pages
runtime files are modified by this branch.

## Build
On macOS with Xcode 26.2 and XcodeGen:
```sh
npm ci
node native-ios/prepare.mjs
bash native-ios/prepare-icon.sh
cd native-ios
xcodegen generate
xcodebuild -project BoxLab.xcodeproj -scheme BoxLab -sdk iphonesimulator -configuration Debug CODE_SIGNING_ALLOWED=NO build
```
The branch's macOS GitHub Actions workflow builds and runs a fresh simulator UI
smoke test without a developer account. It checks actual output from the native
file bridge, not just an HTML screenshot. The resulting simulator app is not
installable on a physical iPad. The first simulator smoke passed on Xcode 16.4
([run](https://github.com/CrisBezz/BoxLab/actions/runs/51041177283)).
The next gate pins Xcode 26.2 for Apple’s upload SDK requirement, repeats
that smoke test and archives an unsigned Release arm64 device app; its compiled
icon uses the existing opaque BoxLab web icon enlarged to 1024 px. The archive
must omit debug smoke.js. Neither artifact is an installable IPA. No signing
secrets, fees, or App Store submission.

## Native-only packaging
- Generate resources from the checked-out source; pin vendored Three.js 0.179.1,
  include the existing NOM donor, UV WASM, fonts, icons and paint dependencies.
  The original NOM serializer and model/UV/paint owners are unchanged.
- Serve bundled static files at a read-only IPv4 loopback endpoint, with
  external resources blocked by CSP, no proxy or upload routes. This preserves
  secure-context Web Crypto and module/Worker URLs. The existing UV worker
  requires eval for its bundled Emscripten glue; only the local signed package
  can supply script resources. Audit this before production.
- Use the installed HTML release stamp rather than Pages refresh/update logic.
- The generated native copy alone routes .boxlab/GLB/OBJ Save via a native
  document picker and NOM to the iPad share sheet. The native bridge writes
  bounded chunks to a real local file and deletes temporary data after
  cancellation/completion. File input uses WKWebView's system Files picker.
  No claim of ownership of Nomad's file type.
- Existing website File and NOM download paths remain untouched. This prototype
  has no purchases, account or remotely downloaded application code.

## Evidence and remaining gates
Local desktop Chromium used staged assets with external requests blocked and
a mock reply bridge: Text add, lazy UV worker/preview/cancel, .boxlab save and
reopen, NOM and GLB payloads passed. The saved project has one object, NOM
re-parses as a six-face cube, GLB header and length match. This is not WebKit.
The hosted Debug simulator XCTest uses a fresh WebKit data store, writes its
actual exported files to a private Smoke folder, reopens the saved bytes and
validates the outputs. Debug smoke bypasses system UI only; it cannot certify
real Files picker or Nomad handoff on-device. No final App Review promise.

Before TestFlight: simulator and unsigned device archive green, confirm durable
bundle ID before the first upload, signed build setup, privacy and
third-party license/review audit, confirm no external dependencies and native
lifecycle/longer memory stability. Make a single iPad test round:
1. Cold launch installed app in Airplane Mode; verify installed version.
2. Pencil-model; Add Text and UV Auto Unwrap; save from Files to On My iPad.
3. Reopen through Files; export Base GLB and NOM.
4. Confirm distinct checks: valid file, native share offers Nomad (or Save to
   Files fallback), actual Nomad opens and displays it offline.
No Rust migration or live web release is needed for this prototype.
