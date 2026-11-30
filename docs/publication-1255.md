# BoxLab .1255 publication and validation

Local validation: npm test 3,633/3,633 PASS, 0 failures, cancellations or skips (203.081 seconds). Six new checks cover first visible vertex/edge/face mode choice, selection retention until cleared, blocked tools/workspaces/Object/navigation, and hover feedback without a mode/selection mutation. Existing protected inward-extrusion/Knife/selection-launch contracts remain in the full passing suite. Syntax and git diff checks pass; Multi 1.0 remains unchanged.

The workspace Chromium executable was missing and downloading Playwright Chromium returned HTTP 403. No local rendered-browser result is claimed. The existing hosted Topology workflow installs Chromium; it now runs scripts/first-component-mode-headless-1255.mjs to exercise the real page's mouse hover, Vertex/Edge/Face first selection, lit mode button and absence of page errors. Hosted and native iPad acceptance remain pending until explicitly recorded below.

All staged application, tests, workflow and handover files are checked against local Git blob hashes before main publication. Release markers, shell-comparison identity and changed main.js loader are .1255; canonical release-version parent pins are refreshed. The UV mode/radial draft is deferred while this user-directed selection build is tested.

Device: with component selection empty, hover a visible corner/edge/face (mouse or hover-capable Pencil), then press and check the matching mode lights. Select more edges, hold for the existing cycle and use puck tools. Clear selection and choose a different component type. Check Object, navigation and Retopo.


## Hover correction before device handover

The initial hosted run 46325969137 passed Auto Unwrap, modelling and Retopo browsers but failed the new immediate-hover assertion. Local Chromium was subsequently obtained from the official Chrome for Testing storage endpoint after the Playwright CDN refusal. The real page reproduced a camera-change event clearing a stationary cursor preview. The observer now runs at window capture before the zero-pressure Pencil canvas gate and refreshes the retained hover point after camera/mesh redraws. Pointer down, pointer exit and blur clear the point; this supplies no selection or navigation gesture ownership. The main.js correction uses cache key .1255.1 while the release remains .1255.

The corrected local real-browser check passes mouse hover, zero-pressure Pencil hover, no selection/mode change on hover, then Vertex/Edge/Face selection and lit mode buttons with no page errors. Original modelling and Retopo browser scripts pass. Six focused behavior checks additionally cover refreshing the hover after redraw and clearing its retained point on contact. The original 3,633-test full run passed before this observer-lifecycle correction; final hosted regression is required and will be recorded below rather than inferred from that earlier run.


## Final publication verified — 30 November 2026

Runtime commit ef0f084e75664903314c63e223ec0d02476a0036 is on main. Pages run 46327073579 completed SUCCESS. Cache-busted live version.json reports .1255; index.html and main.js?v=0.36.18.1255.1 match local SHA-256 exactly. Topology run 46327074340/job 141548236128 completed SUCCESS: Auto Unwrap, multi-face modelling, Retopo, and the new mouse/Pencil-hover browser check all passed; npm test passed 3,633/3,633 with 0 failures, and the subdivision comparison/artifact steps completed. The corrected local full suite also passed 3,633/3,633 (146.424 seconds); the final active-Drag refusal check and real-browser selection/hover rerun passed before correction publication.

Native iPad acceptance remains pending. .1254 user PASS is protected. Next: collect .1255 selection/hover feedback, then resume the dedicated UV mode and radial using existing UV owners.
