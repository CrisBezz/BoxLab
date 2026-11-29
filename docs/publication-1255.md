# BoxLab .1255 publication and validation

Local validation: npm test 3,633/3,633 PASS, 0 failures, cancellations or skips (203.081 seconds). Six new checks cover first visible vertex/edge/face mode choice, selection retention until cleared, blocked tools/workspaces/Object/navigation, and hover feedback without a mode/selection mutation. Existing protected inward-extrusion/Knife/selection-launch contracts remain in the full passing suite. Syntax and git diff checks pass; Multi 1.0 remains unchanged.

The workspace Chromium executable was missing and downloading Playwright Chromium returned HTTP 403. No local rendered-browser result is claimed. The existing hosted Topology workflow installs Chromium; it now runs scripts/first-component-mode-headless-1255.mjs to exercise the real page's mouse hover, Vertex/Edge/Face first selection, lit mode button and absence of page errors. Hosted and native iPad acceptance remain pending until explicitly recorded below.

All staged application, tests, workflow and handover files are checked against local Git blob hashes before main publication. Release markers, shell-comparison identity and changed main.js loader are .1255; canonical release-version parent pins are refreshed. The UV mode/radial draft is deferred while this user-directed selection build is tested.

Device: with component selection empty, hover a visible corner/edge/face (mouse or hover-capable Pencil), then press and check the matching mode lights. Select more edges, hold for the existing cycle and use puck tools. Clear selection and choose a different component type. Check Object, navigation and Retopo.
