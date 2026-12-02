## .1280 — guarded shallow inward recess for older closed meshes; .1279 user PASS

Cris confirms .1279 UV nudge PASS and reports recurring inward extrusion refusal on an attached BoxLab OBJ (.892 export; 88 vertices, 74 faces). The exact source mesh is now tests/fixtures/inward-recess-1280.obj. The strict prism cutter rejects shallow single faces 23/33 and their three-face set because its global seam conformance creates remote four-owner edges and local duplicate faces; unchanged source passes validateThrough. No geometry was committed on refusal. A no-cut global conformance trial itself fails on this source, identifying older geometric T-junctions despite topologically closed indices.

For that diagnosed input only, if strict negative prism assembly fails invalid-edge-or-face-topology, independent selected faces with no shared source vertex and no opposite-wall contact use EditableMesh.extrudeFace on a clone. It retains original indices away from the recess, uses the native history/selection owner, and must pass validateThrough before returning. Deep Through cuts, joined selections, invalid sources and ordinary successful prism cuts continue on the strict path. No general relaxation of topology validation; output remains closed and source immutable. This is a bounded shallow-recess repair, not a claim that all intersecting geometry is solvable.

New test covers attached OBJ single faces and three-face selection, closed output/volume, source immutability, real Face session Undo/Redo, and through-contact refusal. Protected .1182/.1183/.1186 suites pass. .1276 UV hint and .1265 radial visual check remain separately unconfirmed.

Device: reopen the supplied model, select the previously blocked faces and drag inward a modest depth; check visible recess, repeat on a separate face, Undo/Redo. Try a deep Through cut and verify the existing strict result/refusal. Reply PASS/FAIL.

Next: device feedback on source mesh; keep protected inward/Through/Knife baselines.

## .1279 — one pixel UV island nudges; .1278 user PASS

Cris confirms .1278 Exact Rotate PASS. Protect numeric selected-island rotation, negative angles, read-only/empty selection gating and native Undo. .1276 UV hint and .1265 radial balance remain without separate device PASS.

In UV Editor → Exact Move / Scale / Rotate, four U−/U+/V−/V+ buttons nudge the selected island by one map pixel per tap at the selected 1024 or 2048 Map size. Positive U moves right, positive V moves up in stored UV coordinates. Each tap calls the existing guarded Move/history owner with a fresh object/mesh/payload context; no new transform kernel, topology or image operation. Buttons are disabled without an editable selected island and unsupported map sizes refuse. Finger pan, Pencil drag, numeric Move/Scale/Rotate, packing, paint and UV image anchoring remain with existing owners.

Device check: open UV Editor on an editable mapped Base mesh and select an island. Set Map 1024, expand Exact Move / Scale / Rotate, tap U+ and V+; the island should shift slightly while the map image stays fixed. Set Map 2048 and compare a smaller step; Undo/Redo. Clear selection and confirm nudge buttons disable. Reply PASS/FAIL.

Next: use device feedback for further UV editing controls while protecting .1277 Knife and .1278 Exact Rotate PASSes.

## .1278 — exact UV island rotation; .1277 user PASS

Cris confirms .1277 Knife fix PASS. Armed Knife retains the viewport through repeated boundary cuts; protect against automatic component inference, hover and background selection while Knife is active. .1276 UV hint and .1265 radial balance still have no distinct device PASS.

UV Editor's existing Exact Move / Scale disclosure now includes Angle ° and Rotate. It sends a finite numeric angle to the existing selected-island rotation owner, which already supplies island pivot, topology/payload validation, native history, Undo/Redo and export/paint continuity. Default angle is 90° on editor open; negative angles rotate the opposite way. Invalid or blank values are refused without a commit; controls remain disabled without an editable selected island. Pencil rotation and finger navigation retain their original owners. No unwrap, seam, geometry or texture changes.

Device check: open UV Editor on an editable mapped Base mesh, select an island, expand Exact Move / Scale / Rotate and enter 90° then Rotate. Check the selected island turns around its centre and other islands stay put; Undo/Redo. Enter -45° and check the opposite turn; clear selection and confirm numeric Rotate disables. Reply PASS/FAIL.

Next: use iPad feedback to guide functional UV control. Keep Knife .1277 PASS protected.

## .1277 — Knife retains viewport ownership while armed; .1276 device status pending

User reports Face → Select → Knife reactivates automatic selection and stops Knife. The armed Knife owner is separate from main's `directTool`, so the first-component hover/inference, window background tap and native canvas selection could still act on the next Pencil/mouse contact. Those three main viewport routes now yield while `__boxlabKnifeTool.armed()` is true. Knife still owns its boundary snap, drag, commit, repeat and Done/disarm behavior; ordinary component hover/selection returns after disarming. No cutting kernel or topology change. .1276 has not received a user PASS; .1265 radial visual check remains unconfirmed.

Device check: Face → Select → Knife; touch near a vertex or edge and drag between two face boundaries. Confirm Knife remains active, commits the cut, and permits a second cut without reopening. Tap Done and confirm ordinary hover selection returns. Undo/Redo the cut. Reply PASS/FAIL.

Next: obtain device feedback on Knife and .1276 UV hint, then resume functional UV control.

## .1276 — UV Editor Pack all hint reflects its actual limit; .1275 user PASS

Cris passed .1275. The no-selection hint in UV Editor now checks the existing Pack all disabled state. For layouts beyond the existing 4096-island limit it says Pack all supports up to 4096 islands rather than claiming the disabled action remains available. On supported editable layouts the original hint stays. Packing, selection, UV coordinates, history and paint remain unchanged. .1265 radial visual check remains separately unconfirmed. .1276 awaits device feedback.

Device check: open UV Editor with a normal editable layout, clear selection and confirm the hint says Pack all remains available; Pack all and Undo. If you have a project with over 4096 islands, confirm the hint states the limit and Pack all is disabled. Reply PASS/FAIL.

Next: review UV Editor guidance from iPad feedback; prioritize functional UV control rather than expanding status text.

## .1275 — UV Editor action guidance; .1274 user PASS

Cris passed .1274. The UV Editor now displays a short hint beside selection status: when no island is selected, it names island actions and notes Pack all remains available; read-only UVs explain that an editable mesh is required; unavailable layouts say so. The existing selected-island and edit gates, UV transforms, packing, images, native history and paint are unchanged. .1265 radial visual check remains separately unconfirmed. .1275 awaits device feedback.

Device check: open UV Editor on a mapped Base mesh; with no island selected, read the hint, then select an island and see it disappear. Clear selection, Pack all, Undo; check Move/Scale/Rotate enable only after selection. On imported read-only UVs, confirm the hint explains why edits are unavailable. Reply PASS/FAIL.

Next: continue contextual UV clarity from iPad feedback, preserving existing unwrap/edit owners.

## .1274 — contextual UV island creation guidance; .1273 user PASS

Cris passed .1273. In the existing right-side UV tools panel, Make islands now displays a brief reason whenever Auto atlas and Face atlas cannot run: no object, locked/reference/procedural mesh, imported data, missing edit history or existing paint. When paint is the blocker it explicitly says projection remains available. The notice disappears when creation is available. The existing `nativeReady` and paint gates, UV Editor, project/unwrap actions, topology, paint and history are unchanged; a small pure helper describes their state. .1265 radial visual check remains separately unconfirmed. .1274 awaits device feedback.

Device check: open UV tools on an unpainted editable Base cube: Make islands has no warning. Add paint and reopen: see the clear-paint explanation; Auto atlas remains disabled, planar projection remains available. Inspect an imported or reference object and check that the menu explains why new islands are unavailable while UV Editor inspection still works where UVs exist. Reply PASS/FAIL.

Next: after device feedback, consider a focused UV Editor action availability improvement; keep projection maths and paint unchanged.

## .1273 — Soft Tweak updates only influenced vertices while dragging; .1272 user PASS

Cris passed .1272. Each Soft Tweak stroke now records the vertex indices with positive connected-surface falloff once at contact; subsequent pointer moves iterate only those indices rather than scanning the full mesh. The fallback full-array `applyTweak` API and its original smooth falloff remain available to other callers. The same initial snapshot, position maths, surface heat, ring, drag guide, cancellation and one native Undo entry are retained. A 20,000-vertex sparse-weight regression verifies repeated absolute drags and untouched vertices. .1265 radial visual check remains separately unconfirmed. .1273 awaits device feedback.

Device check: on a reasonably dense mesh use a small brush and drag quickly, then release; compare responsiveness with .1272, check the final shape, Undo/Redo once and cancel a second stroke. Resize radius with three fingers and verify the heat stays aligned. Reply PASS/FAIL.

Next: assess dense-mesh brush feel on iPad before further optimisations; preserve connected-surface isolation.

## .1272 — Soft Tweak drag guide; .1271 user PASS

Cris passed .1271. While the fixed-contact Soft Tweak brush is dragging, a thin cyan line now joins its anchored centre to the current pointer with a small endpoint. The guide follows raw pointer moves independently of the paced mesh preview, and clears on release, cancellation, mode/tool exit and blur. It is a visual aid: connected-surface weights, ring radius and falloff, strength, heat, geometry and one-step Undo retain their existing owners. .1265 radial visual check remains separately unconfirmed. .1272 awaits device feedback.

Device check: Vertex → Soft Tweak, touch a surface and drag well outside the ring; verify the ring stays put while a line reaches the Pencil/pointer. Release, cancel another stroke, then Done; the line should disappear every time. Check Undo once. Reply PASS/FAIL.

Next: use iPad feedback to judge whether further drag guidance is useful before expanding modelling behavior.

## .1271 — Soft Tweak ring stays at the touched brush centre; .1270 user PASS

Cris passed .1270. During a Tweak drag, the influence weights remain fixed at the initial surface contact, but the visual ring formerly followed the dragging pointer. The ring now remains on that original screen contact until the stroke ends, and its outer radius and half-influence contour use the radius and Falloff sampled at stroke start. This makes the preview agree with the vertices and heat map being moved. Free hover and the three-finger radius gesture still track normally between strokes. Mesh deformation, connected-surface reach, Strength, Undo/Redo and cancellation are unchanged. .1265 radial visual check remains separately unconfirmed. .1271 awaits device feedback.

Device check: enter Vertex → Soft Tweak; touch a surface and drag the Pencil or pointer well outside the brush ring. The ring and heat should stay centred on first contact while vertices move with the drag. Release, then hover elsewhere and confirm the ring follows again. Try Undo and a three-finger radius change. Reply PASS/FAIL.

Next: tune brush preview/drag guidance from iPad feedback, preserving fixed-contact influence.

## .1270 — visible Soft Tweak half-influence contour; .1269 user PASS

Cris passed .1269. The Soft Tweak brush ring now includes a dashed inner contour at the distance where the currently selected Falloff drops to half influence. At default 50 it lies at half the outer radius; at 0 it moves inward, at 100 outward. It updates on hover, Falloff slider input, and the existing three-finger radius gesture. The actual connected-surface falloff, stroke deformation, heat, cancellation and history remain owned by their .1269/.1268 code; the contour is visual only and shows radial brush distance, while mesh connectivity can make actual heat stop earlier. .1265 radial visual check remains separately unconfirmed. .1270 awaits device feedback.

Device check: arm Soft Tweak and hover a mouse/Pencil over the viewport. Set Falloff 0, 50, 100 and watch the dashed inner ring move inward, centre and outward while the outer radius stays fixed. Resize with three fingers, make one stroke and Undo, then Done. Reply PASS/FAIL.

Next: assess brush feel and contour visibility on iPad before changing modelling behavior.

## .1269 — adjustable Soft Tweak falloff; .1268 user PASS

Cris passed .1268. Soft Tweak now has a Falloff slider (0–100, default 50) beside Radius and Strength in its floating panel. The default keeps the original smooth connected-surface weights; lower values concentrate deformation toward the brush centre and higher values spread influence within the same radius. The heat overlay uses exactly the selected influence; falloff is sampled at stroke start. Disconnected surfaces and vertices at or beyond the radius remain unaffected. The native Undo/cancel and .1268 preview pacing remain. .1265 radial visual check remains separately unconfirmed. .1269 awaits device feedback.

Device check: in Vertex → Soft Tweak, compare a similar stroke at Falloff 0, 50 and 100 on a quad grid, watching the heat map and the vertices near the brush edge. Check the radius does not change, then Undo/Redo and Done. Reply PASS/FAIL.

Next: refine brush response based on device feedback; keep the original falloff as default.

## .1268 — Soft Tweak preview pacing; .1267 user PASS

Cris passed .1267. Soft Tweak still updates vertex positions for each pointer move, but queues the costly mesh rebuild and heat update at most once per animation frame. Releasing a stroke flushes the latest position before the single native history entry; cancelling restores the original vertices and flushes any pending frame so a stale preview cannot draw afterwards. Radius, strength, connected-surface falloff, Pencil interaction and other modes retain their owners. .1265 radial visual check remains separately unconfirmed. .1268 awaits device feedback.

Device check: Tweak a reasonably dense mesh using a fast Pencil drag, then release; check the surface and heat track without delayed jumps and the final position matches release. Undo/Redo once. Start a second drag then cancel or exit and confirm it restores cleanly. Reply PASS/FAIL.

Next: use iPad feedback to decide whether a more local mesh preview is warranted; preserve native rendering and Undo.

## .1267 — viewport Soft Tweak controls and strength; .1266 user PASS

Cris passed .1266. While Soft Tweak is armed, its existing control row moves into a compact floating viewport panel so Radius and Done remain reachable in Focus View. A Strength slider (10–100%, default 100%) scales each stroke's screen-plane displacement; the heat preview reflects the same strength. Strength is fixed at stroke start, so a completed stroke still has one native Undo entry and cancellation restores the original vertices. Disarming moves the single control row back to Vertex tools. The three-finger vertical Radius gesture and .1266 connected-surface falloff remain. .1265 radial balance has no separate PASS yet; .1267 awaits device feedback.

Device check: choose Soft Tweak from the Vertex radial in Focus View. Confirm the floating Radius/Strength/Done panel is reachable; at 100% make a stroke, Undo, repeat at 25% with a similar drag and compare movement and heat. Resize Radius with three fingers, then Done and confirm the panel leaves the viewport and normal selection returns. Reply PASS/FAIL.

Next: review iPad brush feel and panel placement; revisit dense-mesh draw performance if measured lag is reported.

## .1266 — Soft Tweak follows connected surface; .1264 PASS reaffirmed

Cris confirmed .1264 PASS again and asked /nextbuild. .1265 radial balancing remains awaiting its distinct visual PASS. Soft Tweak now measures falloff along connected face edges from the touched polygon, including its full quad/n-gon and rendered diagonals. A physically close but disconnected or opposite-side vertex no longer joins a small brush unless a short connected surface path reaches it. The existing screen-parallel drag, radius gesture, heat overlay, cancellation and one-step Undo remain owned by the same tool. .1266 awaits device feedback.

Device check: on a thin closed mesh, Tweak a front face with a small radius and confirm nearby rear vertices stay still; increase radius to reach around the side. On a quad grid, drag near a face centre and verify all nearby corners fall off smoothly, heat follows the same influence, and Undo/Redo restores it. Check .1265's evenly spaced Vertex radial and Soft Tweak icon if not yet reviewed. Reply PASS/FAIL.

Next: tune surface falloff and dense-mesh responsiveness from iPad feedback; retain the .1265 radial visual check separately.

## .1265 — balanced Vertex radial and Soft Tweak icon; .1264 user PASS

Cris passed Soft Tweak and requested an icon and a balanced outer Vertex radial. The seven existing outer actions now occupy equal angular intervals around the ring; each retains its target and click owner. Soft Tweak has a radius and drag icon matching the Vertex radial style. Face, Edge and Object radial layouts and tool actions are unchanged. .1265 awaits iPad feedback.

Device check: open the Vertex puck radial and inspect the full outer ring: seven evenly spaced tools with a visible Soft Tweak icon. Tap Soft Tweak, make a stroke, resize with three fingers, then Undo; confirm the previous .1264 behavior. Reply PASS/FAIL.

Next: device feedback on radial legibility and Soft Tweak brush feel.

## .1264 — Vertex Soft Tweak brush; .1263 user PASS

Cris passed the UV shape stretch readout and requested a soft selection tweak tool. Vertex radial and the Vertex tools panel now expose Soft Tweak. When armed, contact on the active visible surface centres a radial falloff on the Base mesh; screen-parallel dragging moves nearby vertices, with the centre hot and radius edge cold. A live blue/yellow/red surface heat overlay and a viewport brush ring preview the falloff during the stroke. The existing three-finger vertical Paint gesture resizes the brush radius, with the ring visible while resizing; the panel slider also sets radius. Each completed drag creates one native Undo entry, while pointer cancellation, tool exit and blur restore the starting vertices. The tool only acts on an editable independent Base mesh without live Mirror/SubD or procedural links. Other Vertex selection and transform tools retain their owners. .1264 awaits iPad feedback.

Device check: enter Vertex, open the puck radial and choose Soft Tweak. Hover Pencil/mouse and observe the radius ring. Drag on a cube/quad grid; centre vertices should move farther than edge vertices and the surface heat preview should fade outward. Three-finger vertical drag should resize the visible ring; Undo/Redo should restore the stroke. Done Tweak should return to normal Vertex selection and finger navigation. Reply PASS/FAIL.

Next: device feedback on brush feel, heat visibility, Pencil contact and dense-mesh responsiveness; tune falloff and display without altering native selection.

## .1263 — UV shape stretch readout; .1262 user PASS

Cris passed the UV overlap count. The UV Editor now reports the worst local UV shape stretch ratio across the complete saved mesh, the responsible face, and the selected island’s worst ratio. A 1.00× ratio preserves triangle shape, regardless of uniform island scale or rotation; larger values flag uneven U/V scaling or shear. It triangulates source polygons for this read-only measurement and reports collapsed UVs or an oversized check rather than a misleading ratio. The existing density and overlap measurements remain separate. Native UVs, Paint, export, history and geometry are untouched. .1263 awaits device feedback.

Device check: open UV Editor on a simple cube; note Shape stretch max. Select an island and compare island shape stretch. Use UV Scale with a uniform factor: the ratio should stay the same. Use a layout with stretched U or V to see the ratio rise; Undo should restore it. Reply PASS/FAIL.

Next: contextual availability and clarity of the current UV tools menu, then UV mode interaction decisions after user feedback.

## .1262 — read-only UV overlap count; .1261 user PASS

Cris passed the explicit component mode lock. The UV Editor now reports how many distinct faces have positive-area overlap in the saved face-corner UV layout, beside the existing UV area sum. Adjacent faces touching only at a seam are excluded. Concave polygons are triangulated with the existing Three.js utility. The check is bounded to 20,000 triangles and 250,000 candidate pairs; it says “Overlap check too large” if exceeded rather than claiming no overlap. It runs when the native UV report refreshes, including Undo/Redo, and changes no UVs, textures, history or paint. .1262 awaits device feedback.

Device check: open UV Editor with separate islands and see Overlapping faces 0; move one island over another and check a nonzero count, Undo and check 0 again. Touching seams should stay 0. Confirm normal orbit, selection and Paint still work. Reply PASS/FAIL.

Next: UV surface stretch assessment, then contextual menu availability; revisit the UV mode interaction after user feedback.

## .1261 — explicit component mode lock; .1260 user PASS

Cris passed the UV menu build and requested a deliberate Vertex, Edge or Face button choice to constrain hover and subsequent picks to that type. A directly chosen component button turns blue; automatic hover inference remains white. The lock stays through selection changes and releases when the selection is cleared, returning to free hover inference. A tap on a different mesh component while the locked selection is still empty leaves the lock in place. Existing UV, Paint, Retopo and Object workspaces retain their owners. .1261 awaits device feedback.

Device check: tap Edge and verify blue, hover/tap a face and verify it stays Edge; select an edge, then Deselect or tap blank space and verify white. Hover a face and verify Face is inferred with a white icon. Repeat for Vertex and Face; test selection clear after gizmo cancel. Reply PASS/FAIL.

Next: user review of component lock and current UV menu arrangement.

## .1260 — UV radial removed; existing UV menu reorganised

Cris passed .1259 and asked to remove the UV radial while reconsidering the interaction. The UV dock button now directly opens/closes the original UV tools panel from Object/Face/Vertex. From Edge it keeps Edge mode and selected edges, locating the existing seam controls. No floating UV radial remains. The right-side UV panel groups existing controls as Inspect & edit, Make islands, Project by shape or plane, Refine a Facegroup, Projection help and Reset paint or UVs. Projection/refinement/help/reset sections collapse; common Editor and Auto atlas access are first. Original controls and IDs retain all click owners, validation and history. Audit: docs/UV_MENU_AUDIT_2026-11-30.md. .1260 awaits device feedback.

Device check: tap UV from Object or Face and inspect the reorganised right-side menu. Open UV Editor, Back to 3D, try Auto atlas on an unpainted cube and Undo. Expand the projection and reset sections without applying reset. From Edge with edges selected, tap UV and confirm Edge selection remains and seam actions can be reached. Close UV and check the prior mode returns. Reply PASS/FAIL.

Next: await the user's UV mode interaction decision; preserve the current panel owners and edge selection until then.

## .1259 — Edge seam actions in UV mode; .1258 user PASS

Cris passed .1258. From Edge mode, the UV button now opens a four-action seam radial without switching to Object or transferring the selection. Mark Seams, Clear Seams, Cut UVs and Stitch UVs click their existing Edge controls, preserving their native validation, history, preview and refusal paths. Tap UV again to reopen; Done closes the radial and keeps Edge mode and its selected edges. From Object/Face/Vertex, the existing UV projection session and radial are unchanged. This is a selection-preserving UI handoff; there is no second UV operation owner.

Device check: select an internal edge and tap UV, Mark Seams, tap UV again and Clear Seams; confirm the edge stays selected. With a suitable unpainted UV island, try Cut UVs and Undo, then Stitch UVs where two compatible islands meet. Done should retain Edge mode. Enter UV from Object and confirm Auto atlas and Editor still work. Reply PASS/FAIL.

Next: bring selected edge seam guidance into the Object UV unwrap flow without losing source selection, then island manipulation radial.

## .1258 — dedicated UV entry and radial; .1257 user PASS

Cris passed the hover and highlight settings in .1257. Add a UV button to the existing bottom mode dock. It opens the original UV tools session from Object context and presents a radial launcher for UV Editor, Auto atlas, Face atlas, Box, Cylinder, Sphere, Torus, three planar projections and Facegroup refinement. Every radial action clicks its original control; the existing UV panel retains the join angle, Facegroup choice, help, clear paint, preview and Undo ownership. Tap UV again to reopen the radial; Done closes the workspace and restores the previous component mode. Existing Edge seam mark/cut/stitch actions remain in Edge mode until a later focused build. No UV kernel, image or history paths change. .1258 awaits device feedback.

Device check: from Face mode tap UV, choose Auto atlas on an unpainted cube and open UV Editor. Back to 3D, tap UV again and inspect the radial. Try Box and a planar projection with Undo, then Done and confirm Face mode returns. Check Paint and Retopo modes still open. Reply PASS/FAIL.

Next: move Edge seam workflows into UV mode without losing their selected edge set, then expand the UV Editor island manipulation radial.

## .1257 — selection appearance settings; .1256 user PASS

Cris passed .1256. View → General Settings now offers Hover selection, Hover colour, Edge axis colours and Selection highlight colour. Defaults preserve existing behaviour. Preferences persist in the existing settings storage. Turning hover off suppresses both mint preview and first-contact mode inference; when on, the chosen hover colour draws Vertex/Edge/Face previews. Turning edge axis colours off renders selected edges with the shared Face/Vertex highlight colour; unselected edges and transform axis guides retain their normal appearance. Changing the highlight colour updates Face, Vertex and selected Edge visuals. No selection geometry or transform maths changed. Next: collect device feedback, then dedicated UV mode/radial.

Device check: change hover colour and verify Vertex/Edge/Face previews; turn Hover selection off and verify no preview or automatic mode switch, then on. Turn Edge axis colours off, select three differently oriented edges and compare them with Face/Vertex selection, change the Selection highlight colour, refresh and confirm preferences persist. Reply PASS/FAIL.

## .1256 — compact mode buttons and auto hover after gizmo cancel

Cris passed .1255 auto selection and requested square icons with labels below in the bottom mode dock. The six existing mode entries retain their owners and order; their icons now sit in square outlines above visible labels, including the compact layout. The dock is narrower. After a component gizmo move and selection clear, an armed transform no longer blocks the first-component hover classifier. Existing selected components, direct tools, navigation and workspaces still gate inference; choosing a different mode goes through its original button and disarms the transform. No transform maths or selection kernel changed. .1255 is user-PASS; .1256 awaits device feedback.

Device check: inspect the bottom mode dock in landscape and compact view; move a Face/Edge/Vertex with the gizmo, tap empty space to clear selection, then hover a different component and tap it. The preview should return and the appropriate mode light up. Check a selected component still holds its mode, then Undo the move. Reply PASS/FAIL. Next: the dedicated UV mode and radial menu from the agreed UV plan.

## .1255 — first component tap selects the mode; .1254 user PASS

Cris passed .1254. Before the UV mode build, the user requests an additional way to enter component modes: the first contact on a corner, edge or face chooses Vertex, Edge or Face, then the selected mode stays active for subsequent selections. Native main background classification now resolves this before normal picking/hold processing: the existing Vertex assist (22 CSS pixel radius) wins, otherwise the existing visible screen-edge picker (12 CSS pixels), otherwise the active surface selects Face. It clicks the original mode button, so its highlight, cycle and tool context follow the original owners. A nonempty component selection locks the mode; clearing it allows another first contact. Object, active tools, Lasso, Paint, Retopo, UV, touch navigation and evaluated Mirror/SubD retain their existing route. Mouse/Pencil hover previews that same candidate in mint before pressing; no mode or selection changes on hover. The preview clears on navigation, selection rebuild, pointer exit and blur. No geometry/history mutation is introduced by mode inference.

The dedicated UV mode/radial is still pending, superseded for this build by the user's selection request. Draft adapter is parked outside the repository and is not shipped. Next: collect .1255 device feedback, then resume dedicated UV entry/radial before graphical seams and saved seam intent.

Hover correction: observe at window capture before the Pencil hover gate, retain the hover point through camera/mesh redraws, and clear it on contact/exit/blur. Corrected main.js uses .1255.1; see docs/publication-1255.md for browser/CI evidence.

Device check: hover with mouse or hover-capable Pencil and check a corner/edge/face preview without selecting. Clear component selection, tap a visible corner and confirm Vertex lights; clear, tap an edge and confirm Edge; add edges and hold for the normal cycle, then open the puck tools. Clear, tap a face interior and confirm Face. Check explicit Object, navigation and Retopo still work. Reply PASS/FAIL.

## .1254 — selected island bounds fill readout

Cris passed .1253 compact Paint Adjust panel. Continue UV4 chart-quality feedback with a read-only selected-island measure in the existing UV Editor: the sum of every saved face polygon's UV area divided by that island's bounding rectangle area. A triangle fills 50% of its rectangle; a rectangular island fills 100%. The label explicitly says “bounds fill sum” because stacked or overlapping faces can exceed 100%; this is not unique texture coverage or a stretch/overlap verdict. The measure includes faces beyond the bounded preview, updates on selection and UV edits, and leaves native UVs, image pixels, history, packing, and Paint unchanged. A collapsed rectangle yields no fill readout.

Device check: select a triangular or irregular island in UV Editor; note bounds fill sum beneath the controls. Select a rectangular island for comparison, then Move/Rotate/Scale an island and Undo/Redo. The readout should follow its saved layout without changing the texture or mesh. Reply PASS/FAIL. Next UV4 quality work: actual overlap and surface stretch assessment.

## .1253 — compact Paint Adjust panel

Cris passed .1252 radial Adjust access, but found the dialog too wide and large relative to standard BoxLab menus. Keep the existing single adjustment owner and fourteen controls. The dialog is now 300 px wide with 12 px base text, compact 82 px labels, 32 px slider touch height, smaller spacing and a 38 px sticky action row. It scrolls inside the available viewport height and respects the bottom safe area. No adjustment maths, source snapshot, preview, Apply, Cancel, Undo or button availability changed. Repin its Paint loader and release shell for Safari.

Device check: Paint radial → Adjust. Compare width/text with BoxLab menus; scroll through all fourteen controls, including Detail at the bottom, and check Reset/Cancel/Apply remain reachable. Preview Blur and Sharpness; Apply then Undo. Reply PASS/FAIL.

## .1252 — one Adjust button in Layers; Adjust on Paint radial

The user reported .1251 duplicated Adjust layer inside Layers and requested radial access. The new contextual-header shortcut was visible in the Layers page alongside the existing selected-layer Adjust button. Remove that header shortcut; keep the original selected-layer button and its sole adjustment dialog owner. Add Adjust as the eleventh Paint tool-wheel action, evenly arranged on a 310 px ring with intact 48 × 52 px touch targets. The radial action mirrors the existing button disabled state for non-colour channels and AO and opens the same preview/Apply/Cancel/Undo flow. Brush Blur/Sharpen, Layers and UV remain intact. .1251 is not a device PASS; this is a user correction.

Device check: open Paint tools wheel and tap Adjust. Blur/Sharpness preview then Cancel; reopen, Apply and Undo. Enter Layers and check only one Adjust layer button there. Switch to Roughness and confirm radial Adjust is disabled; return to Colour. Reply PASS/FAIL.

## .1251 — direct selected-layer Adjust access in Paint

Cris passed .1250 selected UV island bounds and pixel dimensions. The recent Paint feedback showed that whole-layer Blur and Sharpness were difficult to find in Layers. The original Adjust layer dialog remains the sole adjustment owner; Paint's contextual header now has a direct Adjust layer button alongside Tools. It opens the same selected colour layer/Base preview with Blur, Sharpness, Definition, tone controls, Apply/Cancel and one Undo. The shortcut mirrors the original button's disabled state for scalar channels and AO. The Layers route, brush Blur/Sharpen tools, raster/history/texture ownership and UV Editor remain unchanged.

Device check: enter Paint with Colour selected; tap Adjust layer in the Paint contextual header, try Blur and Sharpness, Cancel once, then reopen and Apply. One Undo should restore the layer. Switch to Roughness or Metalness and confirm the shortcut is disabled; return to Colour and confirm the Layers → Adjust layer route still opens the same dialog. Reply PASS/FAIL.

## .1250 — selected UV island bounds and pixel dimensions

Cris passed .1249 full-layout UV area readout. Selecting an island in UV Editor now adds its full-corner U/V bounds and bounding-box width × height in pixels at the chosen 1024/2048 map size below the controls. It measures the complete island even if the canvas omits faces beyond its preview budget. Changing the Map choice updates only the readout; it does not resize maps or move UVs. Pack all still uses the chosen map size and gap. The .1249 area sum remains, and no mesh, texture image or history entry changes from reading these dimensions.

Device check: select an island in UV Editor and note its U/V bounds and pixel size. Switch Map from 1024 to 2048: pixel dimensions should double while UV bounds and island stay put. Move or rotate the island, confirm the readout updates after commit, and Undo/Redo. Check Pack all with Rotate charts remains usable. Reply PASS/FAIL.

## .1249 — full-layout UV area readout

Cris passed .1248 Rotate charts in UV Editor Pack all. The UV Editor now shows a read-only UV area sum immediately below its controls. It measures every face in the complete saved face-corner channel, including faces omitted from the bounded canvas preview, and refreshes after Pack all, Undo/Redo and other UV edits. The number is the sum of the face areas in 0–1 tile units, not unique painted coverage: stacked or overlapping charts may make it exceed 100%. The island count and outside-tile corner count are shown alongside it. No UV coordinates, mesh, image, history or pack behavior changes.

Device check: in UV Editor note the UV area sum with several islands, Pack all with Rotate charts off, Undo, then turn Rotate charts on and Pack all. Compare the percentages and inspect island outlines. Undo/Redo should restore the corresponding readout and layout. On a deliberately stacked layout the area sum may exceed actual coverage; the label should remain “UV area sum.” Reply PASS/FAIL.

## .1248 — optional 90° chart rotation in UV Editor Pack all

Cris passed .1247, including pixel-gutter repacking and the Safari refresh bypass. UV Editor → Pack all now offers an unchecked Rotate charts option. When enabled, the existing UV island packer tries 90° orientation within its grid cells and uses it only if the common island scale improves over the accepted unrotated grid/shelf result. This retains each chart's shape, winding, corner ownership, chosen pixel gap and 0–1 bounds. The default unchecked path is unchanged; Undo/Redo uses the native UV history transaction. Paint images stay fixed, so inspect a painted layout before repacking.

Device check: use a mesh with both long horizontal and tall vertical UV islands. In UV Editor, Pack all with Rotate charts off, then Undo. Turn it on and Pack all again; at least one chart should turn and the islands should use more tile space with the selected pixel gaps. Undo/Redo, return to 3D, and check that the mesh and texture image remain intact. Reply PASS/FAIL with a screenshot if an island overlaps or flips.

## .1247 — repack existing UV islands with pixel gutters

Cris passed .1246 X deletion across all Retopo tools. UV Editor → Pack all now offers 1024/2048 map size and 2/4/8/16 pixel gap choices, defaulting to 1024 and 8 pixels. This uses the existing island packer and native UV history owner. Each chart retains its internal shape and corner correspondence, and its bounding box is separated from other charts by at least the chosen gap in the selected map's UV scale. It moves existing UV coordinates within tile 0–1; texture images remain fixed. It does not create new seams, change mesh faces, or resize paint maps. Existing stale-payload and invalid-target refusals remain. The original packer default is retained for other callers.

Safari refresh: GitHub Pages returns a 600-second HTML cache header; meta tags cannot flush that cache. When the fresh version manifest reports a newer build, the early bootstrap now navigates from a cached directory URL to explicit index.html with a unique reload query. Existing retry and frozen-beta path behavior remain. No service worker is registered by BoxLab. This bypasses the stale page without deleting user data or clearing unrelated Safari storage.

Device check: on a mesh with several UV islands, open UV Editor, select 2048 and 16 px, Pack all, inspect the gaps and Undo/Redo. Repeat at 1024 and 2 px and compare the spacing. Confirm a Retopo Quad/Tri/N-gon X and zigzag still work after returning to 3D.

## .1246 — X deletes any visible Retopo face in every tool

Cris passed .1245. X on an existing visible Retopo face now deletes that face in Quad, Tri, N-gon, Vertex or Relax mode, independent of its side count. The shared gesture runs after zigzag and before mode-specific fill. Vertex/Relax use their untouched stroke-start mesh and discard temporary live movement before committing a single Undo step. X over open space in Vertex/Relax makes no edit; choose a face tool to fill a new gap. Quad, Tri and N-gon keep their respective bounded-gap creation behavior. Overlapping or occluded faces are refused.

Device check: make a Quad, select Vertex and X it; Undo. Repeat with Relax. Make a Tri and X it in Quad mode, then a five-sided N-gon and X it in Tri mode. Confirm that X over empty reference space in Vertex/Relax makes no mesh change, while X inside a bounded gap in its selected face mode still creates the face.

## .1245 — zigzag in every Retopo tool

Cris passed .1244 and reported zigzag only worked with Quad selected. The single edge gesture now runs before the tool-specific completion path for Quad, Tri, N-gon, Vertex and Relax. Vertex and Relax still work normally for other strokes; if the stroke is a zigzag, transient live vertex movement is restored before the validated edge edit commits. One Undo restores the original patch. The existing three-to-sixteen crossing and convex surface checks remain unchanged.

Device check: create two adjacent quads, then select Tri and zigzag across their shared edge. Undo and repeat with N-gon, Vertex and Relax selected. Each should produce one N-gon from the two quads. Try a normal Vertex drag and Relax brush afterward; both should still work.

## .1244 — longer zigzags, even N-gon quad fill and selected-face planarisation

Cris passed .1243. A clean zigzag with three through sixteen alternating crossings along one visible Retopo edge now dissolves the internal edge to a validated polygon, or deletes the outside face. In N-gon mode, a six or eight sided valid outline, tapped corner set, open boundary closure or X-filled hole is divided into two or three welded quads, choosing the least skewed valid rotation on the reference. Five and seven sides remain N-gons. Eight boundary vertices cannot become exactly two conforming quads without a T-junction, so the eight-sided case uses three. No invalid division is committed.

Outside Retopo, the existing Face > Make Planar command now works on multiple selected faces in one Undo step. It iteratively shares vertex movements between adjacent faces, preserves selection, checks planarity and refuses excessive movement or a folded neighbour. The status reports the number of vertices moved. This is a final surface-edit operation; it does not promise to stay on a Retopo reference.

Device check: draw a five-crossing zigzag across an internal quad edge and Undo. In N-gon mode X a six-sided gap (two quads), then an eight-sided gap (three quads); test Undo and reference snapping. Outside Retopo, select two adjacent warped quads and choose Face > Make Planar; inspect both faces, the movement report and Undo. Try a sharply folded selection and confirm refusal.

## .1243 — X polygon gaps and internal edge dissolve

Cris passed .1242. Tri and N-gon X gestures now trace the smallest valid visible bounded gap even if its boundary vertex branches into another patch. X on a filled face of the selected type deletes it; both operations use one Undo step. A zigzag across one internal edge joins the two adjacent faces into a single polygon, preserving the outer boundary vertices and refusing a nonconvex, overlapping or off-surface result. A zigzag on an outside edge still deletes its one face. The surface reference is unchanged.

Device check: in Tri mode X an empty triangular gap, X the resulting Tri to remove it, then Undo. Repeat with a five-sided N-gon gap touching another patch. In Quad mode zigzag across an internal edge between two quads: expect one six-sided face with the same outside boundary; Undo restores both faces. Confirm a zigzag on an outer edge still removes its face.

## .1242 — one-line Tri and N-gon boundary closure

Cris passed .1241 but could not close an open Tri or N-gon with a single line. In the selected polygon mode, a straight Pencil stroke from one visible boundary corner to another now follows the existing open boundary path and supplies the missing side. Tri requires exactly two existing edges; N-gon requires four or more. A direct existing edge, occupied area or ambiguous competing path refuses. The face uses native surface validation and one Undo step; closed outlines, tapped corners, X fill and Quad gestures retain their previous behavior.

Device check: with Tri selected, draw a line between the loose endpoints of a two-edge triangle. Repeat in N-gon mode with a four-edge open chain. Check surface snapping and Undo/Redo, then confirm closed outlines and a normal Quad still work.

## .1241 — Relax polygons and cross-fill bounded Tri/N-gon gaps

Cris passed .1240 drawing but reported that Tri/N-gon fill gestures and Relax did not work. The shared quad Relax intentionally protected all vertices touching a non-quad face. Keep its quad rules and add a local polygon pass that accepts only improved face regularity, stable normals, intact convex corners and surface-projected moves. In Tri or N-gon mode, one cross in a bounded hole now chooses the smallest containing boundary loop, fills a matching face and keeps Undo; a cross on an existing face of that type deletes it. Ambiguous or uncovered gaps refuse.

Device check: cross an enclosed three-edge gap in Tri mode and a five-edge gap in N-gon mode, then Undo/Redo. Brush an uneven Tri and N-gon with Relax, inspect live surface snapping and Undo. Confirm the Quad ribbon and its Relax still work.

## .1240 — draw triangle and N-gon outlines

Cris passed .1239 quads but reported that Tri and N-gon could not be drawn. They previously accepted only stationary corner taps. Both now sample closed Pencil outlines, identify three or five-plus distinct sides, snap corners to the visible reference and commit one native face with Undo. Tapping corners remains available; invalid outlines leave the mesh untouched. Keep Quad stroke behavior and the accepted .1239 fix.

Device check: choose Tri and draw a closed triangle in one stroke. Choose N-gon and draw a closed five-sided outline in one stroke. Undo/Redo both; also try tapped corners.

## .1239 — restore Retopo face creation

The .1238 iPad drawing test failed. The new face validation used an unbound THREE identifier when checking proposed surface faces, so a completed quad stroke could throw before commit. Create the validation centre from an existing vertex vector. Keep the .1238 Tri, N-gon and Relax changes. Browser drawing check covers reference selection, closed quad stroke, editing, Undo/Redo and source preservation.

Device check: refresh and reopen the same reference, draw a closed Quad, add an adjacent quad, then Undo/Redo. Try Tri and N-gon separately.

## .1238 — explicit triangle and N-gon faces, guided boundary Relax

Cris requested occasional triangle and N-gon faces. Retopo now offers Tri (three tapped corners) and N-gon (five or more tapped corners, then Finish face), with surface visibility and convexity checks, shared boundary winding and native Undo. Quad stays selected on entry. Relax also nudges nearly straight boundary runs toward the adjacent inner row along the edge tangent, then snaps each accepted movement to the reference. Sharp corners and curved boundary bends keep their prior protection.

Device check: draw and Undo a Tri and a five-corner N-gon on the reference. Relax a slightly uneven straight outer edge near an inner row with varying pressure and inspect surface snapping and Undo.

## .1237 — stronger boundary Relax

Cris passed .1236 performance. Retopo Relax now reaches farther along the outer edge and applies a stronger pressure response with a larger safe move limit. Each candidate continues to project onto the reference and passes the existing quad quality and flip guards.

Device check: brush an uneven outer edge gently, then with more Pencil pressure. Check visible smoothing, source snapping, Undo/Redo and whether a sharp corner stays in place.

## .1236 — build multi-quad Retopo patches on one private candidate

Cris passed .1235 patch quality. A ribbon or area patch now copies the editable mesh once, then assembles its cells on that private candidate. The resulting patch still runs the existing shape, topology and surface checks before Preview or commit. Single-quad gestures keep their own transactional copy. This reduces repeated copying on dense patches.

Device check: build a 4 × 2 patch with Preview on, Apply, then Undo and Redo. Extend a longer boundary ribbon and compare responsiveness with .1235.

## .1235 — favour rectilinear Retopo patches

The .1234 device screenshot showed a pinched and fanned patch. Evaluate snapped cell corner angles and opposite-edge balance before assembly and prefer the strongest nearby boundary split when filling a two-sided patch. Preview and immediate creation share the same quality gate.

Device check: redraw the 4 × 2 patch with Preview patches on, inspect spacing and corners, then Apply and Undo. Try a strongly tapered outline and check that it cannot create a pinched grid.

## .1234 — preview guided Retopo patches

Cris passed .1233 Quad colour. Enable Preview patches in Retopo to inspect the proposed grid for multi-quad boundary patches and ribbons. Apply patch validates and commits the result in one Undo step. Cancel patch discards the preview. The option starts off to preserve the immediate drawing workflow.

Device check: enable Preview patches, outline a ribbon along an existing boundary, inspect the divisions, and cancel. Redraw, Apply patch, then Undo.

## .1233 — choose the Retopo quad colour

Cris passed .1232 Boolean amber. The Retopo panel now has a native Quad colour picker. It updates existing and new quads immediately and remembers the chosen colour as a browser preference. Boolean amber is the default.

Device check: change Quad colour, draw a quad, then refresh and reopen the project to check the colour is remembered.

## .1232 — Boolean amber Retopo fill

Cris passed .1231 reference shading. Retopo quad fill now uses the Boolean A/source amber (#F3B34A), with the existing dark outlines and opaque shaded reference.

Device check: reopen a project in Retopo and compare the amber quad fill to the Boolean A/source preview.

## .1231 — restore surface definition in Retopo

The .1230 iPad result is FAIL because the reference became a pale silhouette. Use camera-relative key and fill with dedicated smooth normals and a geometric fallback. The geometry retains its original normal attribute for regular viewing. The reopened-project browser check reads rendered pixels for highlight and shadow contrast.

Device check: reopen the same head project, zoom to the eyelid and cheek and orbit. Verify that the pale reference has visible relief under the existing lilac quads. Add one quad to the saved patch.

## .1230 — preserve pale Retopo reference shading after Open

The .1229 iPad screenshot showed the restored Retopo overlay on a flat dark reference. Retopo now uses the existing MatCap texture for its opaque smooth reference material. It no longer relies on scene lighting or exposure to shade this display surface. Scope is Retopo display only. Project association and normal View materials are retained. Browser smoke checks the pale material after reopening a linked Retopo project.

Device check: reopen the same project, orbit the head, verify the pale smooth reference and lilac quad overlay, then add a quad to the saved Retopo mesh.

## .1229 — reopen and continue Retopo projects

Cris passed .1228. The project codec saves an optional Retopo reference ID. Open resumes Retopo when the saved active editable mesh has a visible linked source. Retopo also resumes saved associations on tool entry. For older projects select a mesh named Retopo or Retopo N before choosing its locked reference in Retopo. Saving again writes the association. Missing reference links are omitted on Save.

Reduced editing work: reuse locked unmodified reference geometry across rebuilds, dispose replaced original material clones, avoid scene snapshots on ordinary Quad and Relax contacts, read object IDs without syncing the entire editable mesh, and reject distant vertices before reference raycasts. These are verified sources of extra work, but the reported iPad slowdown has no confirmed heap diagnosis.

Device check: save with Retopo active, reopen, and add a quad to the same object. Then work on a dense reference using several Quad and Relax strokes and compare responsiveness.

## .1228 — Retopo edge-delete and loop gestures

Cris passed .1227. In Quad mode a single zigzag with three alternating crossings along one visible edge deletes that edge and its incident faces, following BoxLab Delete Edge behavior. A short straight inward drag from a visible edge adds the connected opposite-edge loop using the starting edge position. Loop vertices project to the reference and invalid rings refuse before modifying the mesh. Both gestures use one Undo step.

Device check: zigzag across one interior edge, check the adjacent faces are removed, then Undo. Drag from halfway along an edge into the first quad and lift. Check the loop runs through the row, then Undo. Retest the full-row cut stroke.

## .1227 — live pressure Relax and straight-segment Quad preview

Cris passed .1226. Relax now updates on contact and movement, with pressure controlling move strength. Pointer capture cancellation restores the original vertices and finishing gives one Undo step. Quad uses pressure-independent positions, skips coalesced startup samples and tiny starting motion, displays a fitted straight-segment preview, and downsamples long strokes. Near-silhouette outlines can start off the surface and try a small inward corner recovery. The existing front-visible surface and invalid-patch checks still gate commits.

Device check: look for visible movement before Pencil lift, compare soft and firm pressure, and Undo a stroke. Draw a light-start Quad outline near the silhouette and check the segmented preview and reference snap.

## .1226 — Retopo Relax works along outer edges

Cris passed .1224 stroke cuts and straighter patches, and .1225 surface validation. Retopo Relax now redistributes vertices along smooth boundary runs. The tighter rim falloff distinguishes a stroke on the edge from a nearby interior stroke. The boundary step runs along the rim tangent and snaps to the reference. Corners, creases and sharp folds remain fixed. The brush commits one Undo step.

Device check: brush a crowded outer edge on a curved reference, orbit to confirm the vertices still sit on the surface, then Undo/Redo. Also brush the middle of a patch and check the cut and invalid-patch gestures from .1224 and .1225.

## .1225 — Retopo rejects flipped and unsupported faces

Cris passed Relax in .1223 and reported occasional inside-out quad patches. The reference picker handles reversed source winding. Before committing newly drawn faces, validate front-facing convex screen winding, reference contact at every corner, and nearby surface at edge midpoints and center. A bad cell rejects the entire stroke before topology or history changes. Existing cut validation remains in its own owner.

Device check: redraw a patch that used to flip, try a stroke across a hole, and verify a valid curved patch still snaps and takes one Undo.

## .1224 — Retopo stroke cuts and straighter patches

Draw across a complete connected row in Retopo Quad mode to split each crossed quad through opposite edges. Reuses the native Loop Cut topology, projects crossings onto the reference, and rolls back incomplete or invalid cuts. Each committed stroke is one Undo step with shared cut vertices. Success tests cover crosswise and lengthwise cuts in sequence. Existing X and outline gestures remain available.

New U and L outline patches straighten the sketched borders in the current view before snapping the grid to the surface. New spacing balances existing segment lengths with uniform intervals. Deep sideways outlines can add multiple rows sized from the median existing edge spacing. Existing boundary coordinates and shared vertices stay fixed. Device checks: cut a neck patch vertically and horizontally with two strokes, then sketch a deep U along three existing segments and inspect the grid and Undo.

## .1223 — surface-constrained Retopo Relax brush

Select Relax in Retopo, then sweep the Pencil across uneven quad spacing. The brush uses the existing Quad Clean flow solver with localized falloff and reference projection. It relaxes visible interior quad vertices, holds the patch rim and protected sharp features, and rejects off-surface, folded or poorer solutions. The preview shows the brush footprint. A successful stroke changes vertex positions only and is one Undo step. Finger navigation and Quad gestures retain their .1222 behavior.

Device check: build an uneven quad grid over a curved reference, brush the inner row, and orbit to check the moved points stay on the surface. Check the rim, then Undo/Redo. The curved-reference fixture tests projection, rim preservation, cancellation and one-step history.

## .1222 — Retopo X delete and boundary-sized patches

Cris passed .1221. Drawing X over a visible quad deletes it. A cross in an enclosed gap still fills it. The sideways U now uses the full identified run of existing boundary segments, including runs longer than 16. For lengthways ribbons, draw a deep U from one boundary edge back to its other corner. Adjacent quad depth estimates cell length up to 128 cells. For a grid, draw the two missing sides across from two connected boundary runs that meet at a corner. Each run sets the grid count along its axis. The stroke determines the far edges and the grid points snap to the reference. Each patch is validated and committed as one Undo step.

Device checks: X delete and Undo; trace a wide U and a deep U, then draw two sides opposite a 3-by-5 boundary and check all 15 faces and one-step Undo.

## .1221 — Retopo line, cross and ribbon gestures

A line can finish a quad bounded by three connected edges. An X drawn in one continuous stroke fills an enclosed four-edge hole. An open U drawn between the ends of a row of boundary segments adds a single welded ribbon. Existing segment lengths determine the spacing along the outer stroke. Each outer point projects to the reference, and the entire row commits as one undoable edit. Ambiguous paths are skipped. The ribbon follows up to 16 boundary segments and preserves the existing segment count.

Device check: close a three-edge gap with a line, draw a continuous X inside a four-edge hole, then draw a U beside five boundary segments and Undo/Redo the five-quad result.

## .1220 — complete open Retopo quad strokes

Cris passed .1219 and requested forgiving two- and three-sided strokes. Start and end near visible boundary corners. On release BoxLab fits the drawn sides and uses one or two connected existing boundary edges to close the face. The quad builder validates the result before a single Undo step. Competing valid paths of the same length are skipped. Closed outlines and the opaque reference overlay retain their .1219 behavior.

Device check: extend a quad with a loose U stroke, then leave a one-cell L-shaped gap and close it with two drawn sides. End slightly off the existing corner and check that it welds. Undo/Redo the last quad.

## .1219 — forgiving Retopo strokes and opaque-reference overlay

Cris passed .1218 and reported that only about one in fifteen outlines committed, and curved references hid the quad fills. Closed outlines now accept smaller quads, a larger closing gap, and more hand-drawn variation. Corner snap radius scales down on small strokes to avoid collapsing nearby corners onto an existing vertex. The quad builder continues to validate topology.

Retopo uses a uniform lilac fill and dark polygon edges drawn over the opaque reference. Triangle shading and internal diagonals are absent from the quad display. Back-facing polygons and edges are culled. Display changes do not move modelling vertices. Device check: draw several small rounded quads, orbit around a curved patch and confirm solid uninterrupted fills, then Undo/Redo. Shared-edge partial outlines remain next.

## .1218 — draw a quad in one stroke

Cris confirmed .1217 PASS after reducing the reference below 250,000 triangles. Retopo selects the source directly in the viewport and defaults to Quad. Draw one closed four-sided Pencil or mouse stroke. The existing reference picker projects the interpreted corners and snaps to nearby visible topology. The existing native quad builder and history transaction commit one face. Four corner taps still work, and Vertex remains available for point editing. A cancelled, open or ambiguous stroke leaves geometry and history unchanged.

Retopo displays a pale, smoothly shaded reference and lilac output with 2.7-pixel dark edges. The styling belongs to Retopo display and leaves native mesh data and saved materials alone. Device check: draw the outline, Undo/Redo, orbit with fingers, then Done. Next: complete three-, two- and one-sided strokes using unique existing boundary paths.

## .1217 — pick the Retopo source on the model

Cris reported .1216 FAIL and requested Retopo → tap the object → start modelling. The Retopo button now prompts for a viewport tap. The existing scene hit picker resolves the nearest visible object, including locked imports in a reference-only scene. A finger, Pencil or mouse can choose the source. The choice leaves geometry and history intact, the next Pencil or mouse tap places a point, and finger drags still navigate. The Objects list returns to its ordinary selection behavior and Retopo has no source dropdown. Vertex, Quad, Done and the separate output mesh remain.

Device check: open Retopo, tap the source directly, place a vertex or draw a quad, then Undo. Repeat with the cube deleted and only the imported reference visible.

## .1216 — keep Retopo open after Objects selection

The .1215 hosted browser check caught the deferred Object mode restoration closing Retopo after the reference row opened it from Object mode. The existing restoration handler now yields to active Retopo, as it already does for Paint. The reference-only browser check requires the Quad control to remain visible and usable after selecting the source in Objects. Cube deletion was accepted by Cris. Device check: delete the cube, tap the reference name in Objects, then use Vertex or Quad and Undo.

## .1215 — choose a Retopo reference from Objects

Cris confirms cube deletion works and reports that the remaining reference cannot be selected. A single tap on a reference name in Objects now opens Retopo with that source selected, including in a reference-only scene. The source stays read-only. The existing Reference picker and Multi selection retain their roles. Tapping the current source again keeps the current tool and draft. Hidden sources require Show before use.

Device check: import as Reference, delete the cube, tap the reference name in Objects, and place a vertex or draw a quad. Undo should return to the reference-only scene. Next roadmap build remains Retopo boundary extension.

## .1214 — empty first-object Undo token

Continue the .1213 empty/reference-only scene change. When a scene checkpoint starts with activeId null and the caller omits a mesh token, use an empty native carrier instead of the newly created live mesh. This lets Add → Cube → Apply → Undo return to truly empty state; ordinary nonempty transactions and explicit tokens retain their previous paths. Extend the native-owner test for this case. The hosted smoke now uses the real Add/Cube/Apply workflow and verifies Undo/Redo, then actual empty/reference-only project Open. Earlier smoke failures were test assumptions about an active cube vertex and Add creating a cube immediately; do not restore those assumptions or the last-object restriction. .1213 runtime passed all 3,571 local tests, and browser checks reached successful reference-only Quad and Delete All/Undo/Redo before the Add-menu test correction. Final application release .1214. .1212 PASS remains protected; .1213 is not a device-accepted baseline.

Device checks remain: delete the default cube leaving a reference and use Retopo; delete all objects and Undo/Redo; Add/Import after empty; save/open empty or reference-only projects.

## .1213 — empty and reference-only scenes

Cris confirms .1212 PASS but cannot delete the default cube when only references remain. Authorizes deleting every scene object. Remove the last-object guard in per-row, global and Multi deletion. All paths now delegate to the Object Manager batch deletion transaction, with one scene checkpoint after the result is staged. Do not force-activate a locked reference as a replacement. With no unlocked editable object, activeId is null and the existing live mesh is an empty, unlisted carrier; it is not an extra object. Suppress the gizmo/modelling controls while no editable object is active. Add/Import can create new objects normally. Native scene history restores empty/reference-only snapshots as well as populated scenes.

Permit empty/reference-only .boxlab Save/Open through the existing codec and scene replacement owner. Empty scenes must have no active ID/selection. Preserve all resource/format/topology validation. The scene UI loads the updated codec; unchanged legacy paint consumers retain their existing codec pin since their nonempty serialization behavior is unchanged. No modelling kernel or protected Multi transform changes. Retopo's first Vertex/Quad scene checkpoint now supports a null previous active object, so a scene containing only a locked reference can produce a separate editable Retopo mesh and Undo back to reference-only.

Tests: actual deletion/restore/history owners cover one-step Delete All, deletion of the last editable object, last-reference deletion and codec round trips. Hosted browser extends actual OBJ Reference import with real cube Delete, reference-only Quad, Multi All Delete/Undo/Redo, Add after empty, actual empty/reference-only .boxlab Open, and reference-only Vertex/Undo/Redo. Existing Retopo/UV/modelling browser gates remain. The prior Delete shortcut test now protects the unified one-checkpoint owner rather than the removed pre-delete checkpoint route. .1212 accepted target selection/immutability remains protected. Next modelling roadmap remains Retopo boundary extension.

Device: import Reference → delete original Cube → Retopo; delete all through Multi → All → Delete; Undo/Redo; Add/Import into an empty scene; save/open empty or reference-only projects.

## .1212 — choose imported read-only Retopo references

Cris confirms .1211 general Retopo PASS, but imported Reference objects cannot be activated and therefore could not be chosen as Retopo sources. Preserve read-only import/Outliner behavior: never unlock or activate a Reference as editable. Add a Reference picker to the existing Retopo panel listing visible polygon objects, including locked imports. Its chosen source is independent of the active editable object. Until the first Retopo commit, validate against the entry editable object; the chosen source only supplies the cached surface picker. First Vertex/Quad commit creates the ordinary separate editable Retopo object through the existing history owner. Source geometry, kind and lock flag remain unchanged. A target change cancels partial corners and starts a fresh session without a geometry/history commit. Closing/reopening with the Retopo object active resumes the same pair during this page session. Hidden/missing references refuse; initial entry can fall back to a visible mesh if the active object has no polygon surface.

Audit main3e40672865a99fc19622d7a2aa54d4bc154e5392. Only Retopo source selection/lifecycle changes; import, Outliner activation/locking, source render/materials and modelling kernels remain untouched. Retain the 250,000-triangle reference limit and existing page-session-only pair lifetime. Tests cover inactive locked reference Vertex/Quad placement, projection onto the actual chosen surface rather than the editable cube, immutable sources, target switching, Undo/Redo and hidden/missing refusal. Extend the hosted smoke through actual OBJ Import as Reference, failed native activation, Retopo picker selection and quad creation/Undo/Redo while the imported object stays locked. Existing R1/R2 gates remain.

Device: import as Reference → Retopo → Reference picker → choose imported name → Vertex or Quad. Create and move vertices/create a quad; verify a separate Retopo object, unchanged locked reference and Undo/Redo. Next roadmap build remains boundary extension/strips, then surface refinement and deterministic guided patches.

## .1211 — R2 Retopo quad construction

Cris confirms .1210 PASS; protect first-point session retention, surface placement/drag, Pencil/finger routing, cancellation, native Undo/Redo and unchanged reference geometry. Main at audit: c9b5a3eada48ea8b002a6e5e2f2a9b3e0a912542. Retopo now has Vertex, Quad, Clear corners and Done. Vertex remains the initial/default tool. Quad stages four surface taps, snapping to existing visible retopo vertices. Numbered teal corners and a line preview follow native camera navigation. Four valid corners create one native quad in one Undo step. Existing corner indices are reused so adjoining quads share an actual boundary edge rather than overlapping disconnected points. The first quad can create the separate Retopo object directly; source stays unchanged. Clear, tool switch, Escape, history and close discard partial corners without editing topology/history. Stale object/mesh context invalidates the draft.

Reuse existing applyGridFill for one-cell assembly and quadTopologyAudit for mesh validity. The new adapter only prepares ordered surface corners and guards crossed/collapsed/duplicate corners, duplicate faces, interior-edge reuse and inconsistent shared-edge winding on a private native mesh. Existing modelling kernels and render materials stay unchanged. Existing reference picker, occlusion, native Vertex rendering, scene/object/mesh history and input owner remain authoritative. No separate quad renderer or modelling kernel. No drag-edge extrusion, strips, Relax, guided multi-cell patches, pair serialization or baking claimed. Adjoining quads currently extend a patch by tapping the shared pair and two new corners. Next: efficient boundary extension/strips, then surface refinement and deterministic guided patches before expanded UV manipulation.

Tests: extend the production-owner fixture and hosted Retopo browser smoke for partial-corner atomicity, direct first quad creation, two joined quads with six vertices, one-step Undo/Redo, duplicate refusal and Clear. Preserve R1 browser coverage. Device: reference → Retopo → Quad → tap four corners in boundary order; create the adjoining quad using two shared corners. Orbit with fingers, clear a partial quad, move a corner in Vertex, Undo/Redo and Done. .1211 physical Pencil acceptance pending.

## .1210 — retain Retopo during native selection refresh

Hosted .1209 browser smoke caught the first-point object activation silently closing Retopo: Object Manager clears component selection by programmatically clicking the already-active Vertex button. Preserve that same-mode programmatic refresh while real mode clicks and programmatic changes to another mode still exit Retopo. Protect it in the actual-owner fixture and assert that Retopo remains active immediately after first-point creation in the browser smoke. .1209 passed all 3,560 local tests but failed this hosted gate; it is not an accepted device baseline. Existing UV and modelling browser gates passed. Final runtime is .1210; the R1 scope and ordered queue below remain authoritative. No quad tools added.

Device: active reference → Retopo → several points → drag a point → Undo/Redo → Done. Retopo should stay open throughout editing and the source should remain unchanged.

## .1209 — R1 Retopo surface-vertex workspace — 23 November 2026

Cris confirms .1208 PASS and requests original CozyBlanket-style manual retopology, deterministic guided patches and expanded UV tools. Current priority is Retopo foundations first, then reuse interaction patterns for UV editing; projection and UV constraints remain separate. Add a Retopo entry beside Paint in the mode bar. It is a focused workspace backed by native Vertex mode, not a new selection type or modelling kernel.

Choose an active visible polygon object, enter Retopo and tap its surface with Pencil or primary mouse. The first point creates a separate ordinary editable Retopo object. Subsequent taps add loose vertices; dragging an existing visible vertex reprojects it onto the nearest reference shell. Fingers retain native navigation. Native point rendering, loose topology, mesh/object history, selections and object management are reused. Source geometry is untouched. The cached reference picker uses existing EditableMesh triangulation and is disposed on exit. Initially bounded to 250,000 reference triangles; no million-face performance claim. Vertex occlusion is tested at the vertex's projected location. Background contacts/free drags do not create points. Cancel, Escape, blur or a new touch rolls back a pending move; no history for cancelled/no-op edits. Done retains geometry and restores the previous component mode. Re-entering with the same Retopo object active resumes the pair during this page session. The pair is not serialized yet; ordinary loose geometry uses existing project persistence. Do not claim saved retopo-session restoration.

R1 is vertex placement/movement only. No quad drawing, strips, Relax, automatic patches or baking claimed. Queue: R2 quad construction/edge extension; R3 strips and surface Move/Relax/pins/symmetry; R4 deterministic four-boundary patches with compatible opposite subdivisions and preview/Apply; then share manipulation/selection patterns with UV refinement, on-model seam strokes and packing. No proprietary predictor or identical AI-result claim.

Automated coverage: production picker and actual session owner execute nearest shell, hidden vertices, source immutability, invalid reference bounds, object creation, native-shaped history, move Undo/Redo, cancellation, empty/free drags, touch pass-through and stale-context guards. New real-browser smoke script is included in existing hosted regression CI. Local Chromium cannot launch because this environment rejects its singleton socket; this is not a browser PASS. Physical iPad/Pencil acceptance remains pending.

Device check: active cube or curved reference → Retopo; Pencil tap several points, drag one across a corner, orbit with fingers, Undo/Redo, then Done. Source remains unchanged; retopo vertices are a separate object. Return to Retopo with that object active to resume. Quad tools follow after R1 acceptance.

## .1208 — UV5D re-unwrap collected islands together

Cris confirms .1207 PASS. In UV Editor, Add Island collects the currently selected island, Remove Island toggles it out, Clear Set empties the collection and Re-unwrap Together runs the existing bounded worker on the collected faces. Collected islands are highlighted. Compatible adjacent faces can join; marked seams and solver-required cuts remain. Results fit inside the combined old bounds and are overlap-checked against the complete layout. Other island coordinates remain exact. Existing unpainted Base eligibility, cancellation, stale context guards and one UV Undo step apply. UV/history refresh clears the collection. The result reports its patch count.

Device check: select one island, Add Island, select another, Add Island, then Re-unwrap Together. Inspect joined compatible faces, unchanged islands and Undo/Redo. Repeat with a marked connecting seam to retain the split.

## .1207 — repair Facegroup refinement entry

Cris reports .1206 FAIL with the complete tile 0–1 UV prerequisite. Reuse source corner UVs after a group-label-only signature change when all ordered polygon vertex lists still match exactly. Inspect and validate the private compatible payload, then preserve other region corners in the original refinement transaction. Actual connectivity changes fail the correspondence check.

If a usable complete starting layout is absent, Re-unwrap Facegroup now starts the existing whole-object Guided Unwrap preview. It requires Apply UVs to create that initial layout; Cancel retains the original data. Complete supported layouts still refine only the selected group. Unpainted Base eligibility remains.

Device check: retry the failing group. If Guided preview is offered, review and Apply UVs, then refine the group. Also assign or rename groups after unwrapping and retry refinement. Verify Undo/Redo and the unaffected groups.

## .1206 — UV5C Facegroup refinement

Cris confirms .1205 PASS. Paint → UV now offers a Facegroup selector and Re-unwrap Facegroup. The selected group uses the existing patch preparation, worker, fit validation and UV transaction. It can join fragmented charts within a group, follows internal seam marks and fits into the old group bounds. Other groups retain exact UV coordinates. Overlap or invalid results are refused before commit. Unpainted Base geometry with complete tile 0–1 UVs is supported. Close cancels a pending job. Group/object/topology/UV/seam changes invalidate the result.

Device check: select a group in Paint → UV, tap Re-unwrap Facegroup, inspect the result in UV Editor and Undo/Redo. Try a group spread over several charts and one with a marked internal seam. Other groups should keep their positions.

## .1205 — Paint radial UV entry and seam icons

Cris confirms .1204 PASS. UV tools now open from the centre of the Paint radial. Remove the Object radial UV entry and hide the old Object drawer launcher. The Paint action closes its active session before opening existing UV tools. Missing-UV Paint entry continues to open UV preparation. The existing Edge Mark Seams and Clear Seams actions now have distinct icons. Cris clarified that “Paint Seam” meant Clear Seams.

Device check: Paint radial → UV opens the right-side menu; Close restores the entry view. Edge → Mark Seams and Clear Seams have distinct icons and still consume selected edges.

## .1204 — UV5B marked cuts within a selected island

Cris confirms .1203 PASS. Protect local refinement and locked-island coordinates. Re-unwrap Island now consumes existing Edge-mode seam marks inside the selected island, maps their vertex indices into the worker patch and verifies the required cuts both before and after fitting. Marks on the patch boundary or other islands are ignored. A change to seam marks while the worker runs invalidates the candidate. Existing unpainted Base eligibility and one-step UV history remain. Build .1203 completed 3,545 local tests with zero failures.

Device check: mark an internal shared edge in Edge mode, open UV Editor, select the island containing it and choose Re-unwrap Island. Confirm the marked edge becomes a split and other islands retain their positions. Undo/Redo.

## .1203 — UV5A re-unwrap a selected island

Cris confirms .1202 PASS. Protect the right-docked UV menu, restoration of the entry view on Close and the B2 guided-chart Paint regression. UV Editor now offers Re-unwrap Island on a selected island of an unpainted Base mesh. The existing worker re-unwraps the selected source faces, fits the result into their original UV bounds and checks the complete layout for overlaps before a single Undo step. All other island coordinates remain exact. A new local cut can yield multiple islands. Whole-layout, imported and painted refinement and selected merge remain separate.

Device check: on an unpainted Base object with several islands, open UV Editor, tap an island and choose Re-unwrap Island. Compare the other islands and use Undo/Redo.

## .1202 — UV menu placement and B2 paint regression

Cris reports .1201 FAIL because the required exit is the UV menu Close button. Capture the display mode at UV menu entry and restore it when closing that session, including after an unwrap switches to UV Checker. Dock the existing scrollable UV menu at the upper right in both top-layer and fallback paths.

Continue the B2 roadmap with a regression using actual xatlas Guided Unwrap, two multi-face charts, a marked shared seam and the existing Pencil Paint UI. Exercise continuous Colour, Roughness, Metalness and Opacity, cancellation, Done/navigation, Undo/Redo and UV preservation. No change to the paint raster.

Device check: enter UV from Studio, apply an unwrap, examine the checker with the menu at the right, then tap Close without opening UV Editor. Repeat from Solid. Paint a continuous stroke across the seam between two charts and check Done/Undo/Redo.

## .1201 — restore 3D view after UV editing

Back to 3D and Escape restore the render look captured when UV Editor opened. If Apply UVs automatically enabled UV Checker during the same UV session, returning restores the look before that temporary checker. An explicitly selected UV Checker is retained when there was no automatic switch. Build .1200 completed 3,542 local regression tests with zero failures.

Device check: enter UV Editor from Studio, then from Solid or MatCap, and check each return. Also apply an unwrap from Studio, open UV Editor from the automatic checker, and check that Back to 3D restores Studio.

## .1200 — UV4B texel density target

Resume the UV roadmap after the selection and toolbar builds. Object → UV now offers Texels/unit for Auto, Guided and Seam Unwrap. Blank uses automatic fit. A positive target sets the area-averaged UV density in model units at the selected map size. Packing retains the requested gutters and chart rotation setting, with bounded retries and validation before preview. A target that cannot fit within the packing limits returns a message and keeps the existing UVs. Apply, Cancel and Undo use the existing UV transaction. Existing-layout repack remains separate work.

Device check: unwrap an unpainted mesh with Auto density and note the achieved value. Enter a lower value and rerun, then inspect the new readout and Apply/Undo. Try a target well above the original result and confirm no Apply is offered.

## .1199 — Geo Snap in Select Options

Remove the Axis Snap button and the separate Snap Options at top left preference. The existing Geo Snap input sits directly below FRONT and follows Select Options at top left. When both top-left preferences are enabled, Select Options sits eight pixels beneath Mode Select.

Device check: toggle GEO SNAP and confirm highlighting and geometry snapping, then toggle Select Options at top left with Mode Select both on and off.

## .1198 — axis inference for Move and Extrude

Cris confirms .1197 PASS. Protect additive Pencil Vertex taps, including setback vertices and tap-to-toggle. The component Move gizmo now checks nearby coordinates along the active axis when GEO is enabled and the pointer has no direct geometry reference. Selected vertices are excluded. Local axes use the active pivot frame. Face Extrude uses the same coordinate-based behavior along the face normal, with Through contact retaining priority and Repeat bypassing inference.

Device check: enable GEO, select a component and drag a Move axis toward the coordinate of an unselected vertex off the drag rail. Look for the yellow guide and alignment. Repeat with GEO off and verify free travel along the rail. Repeat in Local orientation, then extrude a face toward the height of an off-rail vertex and check both GEO settings.

## .1197 — keep the Vertex group on Pencil taps

Cris reports .1196 FAIL: after selecting two or three vertices, a setback vertex can replace the selection. The production event fixture reproduced [0,1,2] becoming [3]. Pencil background classification had used the polygon ray even when Vertex Pick Assist claimed the projected marker. Window release cleared the selection before the document picker added the vertex. Pencil background classification now honors the same Vertex Pick Assist hit as the main viewport owner. The regression also checks that tapping the same marker again removes it and tapping empty space still clears.

Device: repeat the failing sequence on the same model using Pencil. The rear tap should add to the group; tap it again to toggle it off. Check an empty-canvas tap still clears. FRONT still controls depth selection.

## .1196 — Pencil and collapsed-puck Vertex taps

Cris reports FAIL on .1195 because multiple Vertex taps are still intermittent on iPad. The picker now recognizes Pencil contact from the primary button or pressure, matching viewport contact detection. A precise tap on an unselected vertex under the collapsed puck can add it to the selection. Tapping the puck away from another vertex still opens the gizmo. Existing depth policy, additive selection and grouped Bevel remain.

Device: tap several vertices with Pencil, including behind the puck when they overlap; tap a selected marker again to remove it. Tap the puck clear of other markers and confirm gizmo activation. Bevel the resulting group. Physical iPad acceptance pending.

## .1195 verification

Runtime 37c103974c61569d0b8467bde55dfe6eeb9f5337 is on main. Local 3,537/3,537 passed. Hosted 44302516087 passed UV1–UV4A plus real mouse taps on visible and occluded cube corners, grouped bevel on both selected vertices with legacy Multi off, and Undo/Redo. Initial hosted assertion assumed selection array order; fixed it to compare membership. iPad acceptance pending.

## .1195 — Vertex picking and multi-vertex Bevel

Cris reports that farther vertices were hard to include in a multi-selection and selected vertices did not bevel together. Vertex taps now rank rendered marker centers, with depth as the tie break. FRONT now works in Vertex mode: on rejects occluded markers, off permits selecting through the surface. Bevel drag uses the same picker and the complete additive selection. Drag a selected vertex to bevel the group; dragging an unselected vertex will not replace it. Retains existing Bevel topology, preview, undo and safety checks.

Device: select near and setback corners in Vertex mode. For a hidden corner switch FRONT off. Bevel from a selected corner and check both cuts plus Undo/Redo. The preceding .1194 UV packing build passed 3,536 local tests and its hosted UV browser checks.

## .1194 — UV4A packing controls and quality — 18 November 2026

BoxLab .1193 selected-edge seams is user PASS and protected. Auto, Seam and Guided Unwrap now offer a 1024 or 2048 target map, 2/4/8/16 pixel gutters and chart rotation on/off. The map size is the reference for UV packing and diagnostics, not the Paint texture size. xatlas packs padded charts; the export retains an explicit tile border and compensates dilation for its actual atlas dimensions. Changing inputs discards the pending preview. Applied UV coordinates use the existing project/history path.

The preview reports island count, coverage, area-averaged density in texels per model unit, peak per-triangle anisotropy and the overlap check. A density target and repacking existing layouts are follow-up work within UV4. Seam marks, Facegroup cuts, and existing paint safety remain in effect.

Device: open Object → UV on an unpainted object, set 2048 and 8 px, run an unwrap and review the quality summary. Toggle rotation or change the gutter to discard the preview, rerun and apply. In UV Editor inspect the gaps between islands and Undo to recover the previous UVs.

## .1193 verification

Runtime dd2ad26cccd1a7b9fbd4a97284c4785b0205f2bc fast-forwarded to main. Hosted run 44298603730 passed browser UV1–UV3 workflow and multi-face modelling. Cylinder, torus and planar ring seam enforcement passed. The local full run passed 3,533 of 3,535; the two failures were stale Edge radial counts. Both corrected test files passed on focused rerun, including the compact ring non-intersection assertion for all 74 tools. iPad acceptance pending.

## .1193 — UV3 selected-edge seams — 18 November 2026

Helios Studio 0.1.6 H2 user PASS protected. In BoxLab Edge mode, Mark Seams and Clear Seams consume the existing selection, including loops and paths, without editing the mesh. Object → UV → Seam Unwrap uses the marks, and Guided Unwrap combines them with Facegroups. Magenta shows marked seams; cyan and orange retain the group and automatic seam conventions. Marks are per-object session guides tied to current face topology. They are not serialized. Applied UVs use existing history and persistence.

Planar net growth omits marked adjacencies. The worker checks both UV endpoints after packing and will retry with incompatible chart material IDs if coincident positions defeat a requested split. This fallback can introduce additional seams. The main thread verifies the marks again before preview. Auto Unwrap ignores marks. UV1/UV2 target restrictions still apply.

Device: choose shared edges or a loop, Mark Seams, switch to Object → UV → Seam Unwrap and review the magenta edges. Cancel or apply, Undo, then clear the same marks in Edge mode. Try Guided Unwrap with marks on a grouped Base model. Automated fixtures cover a cylinder slit, torus loop, and planar ring.

## .1192 device PASS — 18 November 2026

Cris confirms PASS. Protect connected Guided Unwrap patches, including a one-group cube net, Facegroup boundaries, and the preview/apply workflow. Next ordered work is H2 in Helios Studio, followed by UV3 in BoxLab.

## .1192 release verification

Runtime c48b99bf5c74979b3d6f55e4b597dc9452861063 is live on GitHub Pages. The live shell displayed v0.36.18.1192. All 18 staged files matched the tested local Git blob hashes. Local regression passed 3,534/3,534. Hosted run 44271707165 passed the real-browser Auto/Guided worker, one-patch cube, Apply/Cancel/Undo/Redo, NOM export and multi-face modelling checks. Local WASM fixtures passed one island on the one-group cube and six islands across six connected multi-face regions. Guided base paint and native export passed. Physical iPad test pending.

## .1192 — connected Guided Unwrap patches — 18 November 2026

Addresses the .1191 qualified PASS. Guided Unwrap unfolds planar polygons across shared same-region edges in the worker. Each accepted hinge preserves shared UV edge endpoints and face scale. Growth cuts when attaching a face would overlap the net. The original WASM atlas packs and validates the result before preview, with corner mapping, region boundaries, nonoverlap and float32 checks retained. If the model has warped polygons, exceeds the net overlap budget, or cannot produce a better validated net, use the existing Guided charting. Auto Unwrap still uses its original solver path. Preview shows how many connected regions were split when applicable.

Device: one Facegroup on a cube should yield one connected UV island. On a grouped mesh, review cyan borders, orange cuts, and patch count. Cancel, Apply, Undo/Redo and paint across a retained edge on a fresh unpainted Base mesh. Existing painted layouts remain protected. No general curved-surface island-count guarantee.

## .1191 device feedback — qualified PASS — 18 November 2026

Cris accepts the Guided preview and Facegroup-border behavior in principle. Patch cohesion remains open: the one-group cube returns six face islands, and a shape with six facegroups still produces too many islands for useful painting. Do not treat six charts on a one-group cube as a quality success. Local WASM reproduced six charts both for the one-group cube and for a cube split into two groups, including trials with higher chart growth cost and zero normal penalties. No runtime change in this feedback entry.

Prioritize connected UV patches within Facegroups. Try unfolding along shared polygon edges, choosing cuts only as needed for overlap, topology or stretch. Acceptance: one connected non-overlapping net on a one-group cube, measured island counts per group on a multi-group model, intact Facegroup borders and corner UV mapping, Paint continuity inside a patch, and the existing preview/Apply/Cancel/Undo/export checks.

## .1191 validation and live release — 18 November 2026

Runtime 616bf70734fd582f67c74e06e7d3c8e7ff5bb513 fast-forwarded to main. All 20 staged files matched the local Git blob hashes. Final local suite 3,531/3,531 PASS with zero failures or skips. The initial local run caught stale cache-contract hashes, which were refreshed and checked in the full rerun. Hosted Topology 44262727463 passed the real-browser Auto/Guided worker, Apply/Cancel/Undo/Redo, NOM export and multi-face modelling workflow checks.

The live BoxLab Pages shell displayed v0.36.18.1191 and referenced mesh-health.js with the .1191 cache pin. The live cloud-browser renderer could not create a WebGL context, so the interactive verification is from GitHub's WebGL-enabled browser run. Device checks are listed in TEST_CHECKLIST.md.

## .1191 / UV2 — Facegroup Guided Unwrap — 18 November 2026

User confirms .1190 / B1 PASS. Protect independent Helios map upload, replacement and Restore, surface-opacity Reset, and the browser modelling regression. UV2 adds Guided Unwrap next to Auto Unwrap under Object → UV. Edge-connected same-label faces form solver regions. Guided keeps region borders separate and permits extra cuts inside a region. Cyan shows Facegroup borders. Orange shows solver cuts and open mesh edges. Valid closed or holed groups can unwrap. Preview uses the UV1 worker, overlap checks and existing Apply/Cancel/Undo owner. Original Facegroups and editable polygons are preserved. Guided requires an independent unpainted Base mesh and at least one Facegroup. Auto ignores groups, and the strict Facegroup command retains its original behavior. H2 is next in the ordered queue, then UV3 selected-edge seams.

## .1190 / B1 publication verified — 18 November 2026

Runtime425a0ed17a84114c4bb75510441d24d2f6158927 fast-forwarded to main. Final local npm suite3,528/3,528 PASS,0 failures/cancelled/skipped (240.677s); focused texture5/5, mapping/reset6/6, shell15/15 PASS. Rebuilt existing tracer; syntax/diff clean; all25 changed local runtime/test/config files byte-match staged source. Hosted Topology44240312218/job134586312630 real-browser UV1 worker/history/NOM and multi-face radial Extrude/inward Exact/UndoRedo/direct Inset launch both PASS; full hosted npm/subdivision steps still in progress at this observation, no full hosted PASS claimed. Main Topology44240769619 likewise running. Initial browser fixture opened radial before selection-change sync; waiting two animation frames resolved it without app changes. Initial full run found stale visible test-list .1189 labels; updated .1190 labels and final full suite passed unchanged tests.

Pages44240769369 build134587839991/deploy134588006824/report SUCCESS. Cache-busted live version.json, index.html, pathtrace-mode.js and rebuilt helios-tracer.bundle.js byte-match tested source. BoxLab .1190 ready for physical iPad check: per-material upload/replace/Restore independence; Surface opacity Reset restores original default; return to multi-face Extrude inward and UndoRedo; UV1 Auto Unwrap smoke. Do not infer .1190 device PASS yet. Helios Studio0.1.5 user PASS and BoxLab .1189 UV1 PASS protected. Next ordered build UV2 guided Facegroups; H2 remains later for complete request ordering. Source modelling kernels/protected Multi1.0 unchanged.

# .1190 / B1 — shared Helios texture safety and opacity Reset — 18 November 2026

User confirms Helios Studio0.1.5 PASS /nextbuild. Selectively ported H1 runtime cb4e68d04f3837f12266468e3cca59450ae9081a allocator lease/free-slot/release/decode cancellation into BoxLab vendor. No wholesale replacement: packed roughness/metalness channel helper, independent metalness slot, source UV transforms and surface/emitter opacity retain original BoxLab owners. Import stages layer mapping and releases every reservation on overflow/image-write failure. Upload publishes new material layer/flags after success, releases failed new reservations, reuses a material slot across channels, and refuses concurrent same-material uploads. Restore releases occupied and pending leases; disposed tracer rejects late output. Dock upload records its original tracer/generation before awaiting and avoids saving a map to a replacement scene. Full H2 request ordering remains queued, not claimed complete.

Dock Reset now includes surfaceOpacity separately from emissiveOpacity. Existing texture size1024/eight-layer memory bound unchanged. Rebuilt existing Helios bundle; parent/tracer cache pins1190. UV1 worker/adapter owner URLs remain1189 intentionally; protected Multi1.0 unchanged; no modelling kernel edits (rolling release pins only).

New actual TypeScript owner tests cover eight→nine, non-next free reuse, untouched occupied bytes, failed decode and lease reuse, importer capacity/write rollback, real BoxLab adapter upload/replacement/Restore and metalness state. Existing mapping guard assertion moved to shared allocator instead of upload-only count guard; behavioral protection retained. Actual dock reset test checks separate saved surface/emitter defaults. Added CI full-app browser fixture: real selection bridge sets two diagonal grid faces, radial Extrude proxy and exact-input browser events, inward commit, Undo/Redo, direct Inset selection retention. Fixture selection uses production bridge, not physical pointer hit-testing; geometry kernel tortures remain protected Node gates. Final full/hosted validation and live proof follows; do not infer device acceptance yet.

DEVICE1190: Helios VIEW upload/replace maps on multiple surfaces, Restore and confirm other surfaces unchanged; lower Surface opacity then Reset restores original opacity; return modelling multi-face Extrude inward/UndoRedo; Auto Unwrap smoke. Accepted .1189 UV1 and standalone .1.5 PASS protected. Next UV2 guided Facegroups after B1 acceptance; H2 async ordering remains later in queue.

## 18 November 2026 — H1 standalone 0.1.5 published; B1 ready

HeliosStudio runtime cb4e68d04f3837f12266468e3cca59450ae9081a implements explicit eight-slot leases/free reuse/overflow, upload reservation rollback and private import resource staging. Local7/7 actual-owner tests/type-check/build PASS; hosted44235671140 build134571085734/deploy134571260760 SUCCESS including frozen Bun install and tests. Live production bundle checked for new guards. Standalone iPad acceptance pending. BoxLab .1189 user PASS protected; no BoxLab runtime or vendor changes in H1. Next B1 selectively ports allocator/import/upload safety while preserving BoxLab packed metalness and surface opacity, fixes surface-opacity Reset, and adds browser select→Extrude→Undo protection; split narrow runtime scopes if needed. H2 still owns full request-ordering safety. Do not overwrite diverged BoxLab models/textures with standalone wholesale. UV2 guided Facegroups follows B1 in agreed priority.

## 18 November 2026 — .1189 UV1 user PASS; H1 standalone next

Cris confirms UV1 .1189 PASS /nextbuild. Protect bounded Auto Unwrap checker/seam preview, Apply/Cancel, original polygon/Facegroup retention, Undo/Redo, existing native UV/Paint/export contracts; no imported/painted or guided-seam capability inferred. H1 is being implemented in standalone Helios Studio0.1.5: explicit eight-slot leases/free reuse/overflow and allocation/import rollback. Per the authoritative ordered queue, B1 separately ports the validated repair to BoxLab and adds surface-opacity Reset/browser modelling workflow coverage. BoxLab runtime remains .1189; do not claim its older vendor allocator is repaired by H1. Next UV capability UV2 guided Facegroups remains high priority.

## .1189 / UV1 publication verified — 18 November 2026

Runtime e5a4afdaa69207a5420906619705922d1fd5f9de fast-forwarded to main; PR251 merged. Full final local suite3,522/3,522 PASS,0 failures/cancelled/skipped (289.902s). Focused UV29/29 and UI lifecycle fixtures9/9 PASS. Exact staged source hosted Topology44229706330/job134551443450 completed SUCCESS, including real-browser module worker/private checker+seam preview/Cancel/Apply/geometry retention/UndoRedo/NOM UV export, full npm test and existing subdivision comparison/report. Pages44230354388 completed SUCCESS. Nine cache-busted live files byte-match tested tree: version.json, index.html, mesh-health.js, auto-unwrap-worker.js, auto-unwrap-core.js, auto-unwrap-workflow.js, imported-uv-edit.js, uv-vendor/watlas.js and uv-vendor/watlas.wasm.base64. All33 local runtime/test/config changes matched staged source; diff check clean. Existing inward/Knife/many-region modelling owners unchanged; their tests remain in full passing suite.

Device acceptance pending: independent unpainted native Base object, Mirror/SubD off → Object→UV→Auto Unwrap; orbit checker/orange seams, Cancel and confirm old UVs; repeat Apply UVs, open UV Editor/Paint, Undo/Redo, NOMAD handoff. UV1 does not unwrap imported/material-bearing/painted/linked/evaluated targets or implement guided Facegroups/selected seams. Preserve .1188 user PASS. Next ordered queue H1; next UV capability UV2 guided groups, then UV3 selected seams.

# .1189 / UV1 — bounded worker Auto Unwrap — 18 November 2026

User invokes UV1 /nextbuild. Adds Object→UV→Auto Unwrap using pinned watlas/xatlas WASM in a disposable module worker. No groups required. Existing exporter-owned triangulation metadata maps every result back to original face corners; editable vertices/polygon faces/Facegroups/creases remain unchanged. Polygon-output binding path was found unreliable and is not used. A fixed1000-unit export-local extent avoids native absolute-area epsilon dropping valid thin corner-relief triangles; no world-coordinate/topology edit. Cube, ring with hole, concave n-gon, curved strip, sphere, torus, cylinder and a corner-relieved recessed solid pass real WASM validation. Inconsistent winding/non-manifold edges, collapsed triangles, incomplete/cross-polygon correspondence, UV folds/float32 collapse and unintended triangle overlaps are refused rather than silently losing geometry.

Private preview adds checker surface and orange UV seams without touching source UVs/history. Apply uses existing commitNativeUV and scene checkpoint; Cancel/close/target/payload/settings changes terminate worker/discard result. Old Facegroup preview and new Auto preview cancel each other; no competing persistent UV owner. In-place UV edits are guarded as well as payload replacement. Imported/material-bearing/painted/evaluated/linked targets remain protected and refused in UV1; later Guided/selected-seam/import/reprojection rows remain queued. Existing strict Facegroup/projection/editor owners retain behavior. Import-map aliases route old1075 and unversioned imported-uv-edit callers to1189, preserving one runtime owner.

Limits:4096 faces,20,000 vertices/corners,18,000 source render triangles,250,000 unique overlap comparisons,45s worker timeout. Emscripten glue caps linear-heap growth at128MiB (additional JS/preview memory exists). Worker termination releases native heap. Locally shipped MIT-licensed JS plus base64 WASM transport, pinned source/SHA in src/uv-vendor/UPSTREAM.txt; no external CDN or SharedArrayBuffer requirement. Geometry mappings/bytes validated; base64 transport uses explicit wasmBinary initialization via narrowly documented glue changes, no native algorithm modifications.

New actual-WASM, lifecycle, quality, history, project, GLB/NOM and original1024 Paint→native-map export tests pass. Prior full run found a VM fixture missing the newly installed actual workflow; fixture now includes it without weakening read-only assertions. Real-browser CI on staged source96d699e9 passed module worker loading, private preview, Cancel, Apply, exact geometry retention, Undo/Redo and NOM UV export. Final scale/guard revision is being rechecked before publication; full final suite/publication proof follows. Source code release markers1189; no physical-iPad PASS inferred.

DEVICE: Object mode→UV→Auto Unwrap; orbit checker/orange seams; Apply UVs→UV Editor/Paint; Cancel leaves old UVs; Undo/Redo; NOMAD export. Start with cube then sphere/torus and a modest recessed unpainted Base model. Existing .1188 user PASS protected. Next queue item H1 texture-slot safety; UV2 guided Facegroups and UV3 selected seams remain next UV capabilities, not claimed delivered here.

## 17 November 2026 — UV/painting priority and unified B / H / UV progression

User explicitly prioritizes robust automatic unwrap into usable large patches, Facegroup-guided regions and selected-edge seam control, with painting/UV work above optional renderer features. [Detailed UV audit and authoritative ordered queue](docs/UV_AUDIT_AND_ORDERED_BUILDS_2026-11-17.md) supersedes the previous audit's priority order. Next recommended runtime capability: UV1 bounded worker-based Auto Unwrap with preview/Apply/Undo using an external xatlas adapter; then H1 shared texture safety, B1 integration/workflow protection, UV2 guided groups, H2 async safety, UV3 selected seams and UV4 packing/quality, followed by painting/refinement/import/reprojection/export. Full25-row progression has explicit dependencies and useful completion gates.

Confirmed current Facegroup planner demands an already disk-shaped patch and refuses a closed one-group cube and planar ring; current Auto atlas is projection-based. Existing strict core/workflow tests9/9 PASS; retain their mode contracts while adding explicit Guided semantics. Isolated watlas WASM Node feasibility: cube6 charts, ring1 chart, source correspondence checked on ring; no BoxLab integration or iPad performance claimed. Preserve editable quads and current face-corner UV/history/paint owners. Verify explicit seam enforcement and temporary-triangle correspondence before adoption; xatlas material IDs are hard boundaries, not arbitrary soft preferences. Imported/painted target preservation, worker cancellation, pixel gutters and quality metrics are scheduled capabilities, not implemented claims. Audit only; runtime versions unchanged.

## 17 November 2026 — .1188 user PASS and coordinated next-build audit

Cris confirms current .1188 PASS; protect warning-based NOMAD export of incompatible-UV geometry and preservation of source UV/paint data. No separate .1187-only device result is invented. Detailed current-source audit: [BoxLab and Helios Studio next builds](docs/NEXT_BUILDS_AUDIT_2026-11-17.md). Recommended next BoxLab build: real-browser selection/radial/Extrude/inward/Undo coverage; shared texture-slot repair and small surface-opacity Reset repair; then measured modelling/navigation performance, authored-opacity NOMAD handoff and accepted Helios setup/fidelity work. Shared allocator wraparound reproduced in both repos with non-GPU dependencies; Helios async/material-fidelity gaps audited. BoxLab .1188 hosted Topology44082843031 now confirmed SUCCESS. Production WASM remains unpromoted; do not repeat .1152 workload. Audit only—runtime stays .1188, no queued feature implemented. Full prior suite3507 PASS; no unchanged runtime retest claimed.

## .1188 publication verified

Runtime `36b47e2b88e2823e5911ae0ad1dde4d34198b262` published to main. Pages44082841702 completed SUCCESS; build/deploy/report jobs successful. Cache-busted live version.json, index.html, export-as-panel.js and nomad-packed-maps.js byte-match tested checkout. Full local suite3,507/3,507 PASS, zero failures/cancelled/skipped (93.407s); focused NOMAD warning/strict UV10/10 PASS. Syntax/diff pass; staged new test Git blob verified against local before fast-forward. Hosted Topology44082843031 was in progress at last observation; no hosted pass claimed. Strict native writer and modelling kernels unchanged. Device ready: edited UV model→File NOMAD downloads with warning, open in Nomad to inspect geometry/facegroups; valid UV model retains textures; BoxLab project still retains source UV/paint. .1187 device status remains unreported, .1186 FAIL preserved.

# .1188 — warning-based NOMAD geometry fallback for mismatched UVs — 17 November 2026

User asks that stale UVs warn rather than block NOMAD export. File NOMAD now explicitly requests allowGeometryFallback from the existing async map adapter. Preflight identifies stale/evaluated/SubD/partial/invalid UV correspondence, or maps without UVs, before paint preparation/conversion. Only affected export-local objects omit glbPassthrough and colour/roughness/metalness/opacity paint resources; source objects, paint, stored UVs and history remain intact. Valid objects keep UV/maps in mixed scenes. Existing geometry resolver, native writer, facegroups and container validation remain authoritative. Strict default adapter/core callers still reject invalid UV transfer; there is no catch-all suppression of geometry/template/budget errors. Existing native NOM format uses its established neutral UV placeholders for untextured geometry; no usable source UVs/textures are transferred for fallback objects.

Download status starts with WARNING and count; a persistent File note identifies affected objects/reasons and says original UVs/paint remain in the project. It does not silently discard source data or require a confirmation dialog. Removed premature File-level opacity refusal so mismatch fallback can strip opacity locally; valid-UV opacity remains refused by native core as before. Export loader and changed async adapter cache pins refreshed.

Focused10/10 PASS: topology mismatch, partial UV, SubD, mixed valid+stale scene, unchanged source/resource identity, facegroup retention, real File NOMAD download and persistent warning; original strict UV writer contracts retained. Full regression/publication follows. Device: edit an old UV model then File→NOMAD; verify download plus warning and import geometry/facegroups; verify valid UV model retains textures; return to BoxLab and confirm UV/paint data remains. .1187 awaits device selection-retention result; no unreported PASS inferred.

## .1187 publication verified

Runtime `1418d544507bd49c107e77f4fa550e3a798fff47` on main; Pages44080441872 build/report/deploy jobs SUCCESS. Cache-busted live version.json, index.html, main.js and total-gizmo.js byte-match tested checkout. Full suite3,501/3,501 PASS, zero failures/cancelled/skipped (132.339s); focused launch plus protected inward/Knife/many-region23/23 PASS. Syntax/diff pass; staged new test Git blob verified against local before main fast-forward. .1186 FAIL recorded for selection lost on launch; no new device PASS claimed. Hosted Topology44080443039 was in progress at last observation; no hosted pass claimed. Kernel geometry unchanged. Native button and radial launch retain multi-face selections; context guards prevent restoration into another object/mesh/mode. Device ready: multi-select → Extrude retains highlight, inward/through drag, Undo/Redo, Inset retention and repeat with another selection. VM owner tests cover transitions; local full Chromium launch blocked by environment socket policy.

# .1187 — preserve multi-face selection when launching Extrude/Inset — 17 November 2026

User marks .1186 FAIL: selected faces become unselected when choosing Extrude, before geometry can be tested. Audit found main.js native setDirectTool explicitly calls clearSelection on Extrude/Inset arming; normal newer document interception can avoid that legacy path, but its fallback semantics were wrong. Native arming now preserves an existing Face selection (including primary and full index array), while switching from another component mode still clears incompatible selection. Radial launch snapshots faces before hub closure/proxy click and restores them afterward only when mode, mesh and active-object identities still match. No deferred resurrection across object changes and no geometry/history operation on launch. Both Extrude and Inset covered. Existing direct controller and geometry owners remain authoritative; through-kernel unchanged from .1186.

New tests/face-extrude-launch-1187.test.mjs exercises actual native setDirectTool, actual radial click handler with a selection-clearing proxy, changed-object refusal, real direct click → selected pair → inward drag → one Undo/exact source restore. VM fixtures test owner behavior, not whole-browser propagation; local Chromium launch was blocked by environment socket restrictions, so no physical-browser pass claimed. Protected Knife/corner/many-region tests remain mandatory. Focused23/23 PASS; full suite/publication follows. Device: select multiple faces → radial Extrude and check all stay highlighted; drag inward/through; Undo/Redo; launch Inset; Done then select another group and repeat. .1186 is FAIL for selection launch, .1185 PASS retained.

## .1186 publication verified

Runtime `38933e322fbf25ef166f1a94d92c040db78ba43f` published to main. Pages `44078558910` build/report/deploy jobs SUCCESS; cache-busted live version.json, index.html, through-kernel.js and multi-face-direct.js byte-match tested checkout. Full final suite3,496/3,496 PASS, zero failures/cancelled/skipped (205.707s). Focused new/protected18/18, original Through12/12, release10/10 and shell/asset15/15 PASS; syntax/diff pass. First full run exposed stale release assertions and visible checklist labels; corrected without weakening behavioral tests, then full suite rerun PASS. Remote staged kernel/test blob hashes verified before fast-forward. Hosted Topology44078559787 was in progress at last observation; no hosted pass claimed. AI_WORKFLOW now explicitly requires large-region tests beside earlier inward gates. .1185 user PASS protected. Exact five-face screenshot topology not reproduced without source mesh; device repeat is required. If it persists, request saved BoxLab model rather than declaring every topology fixed. Known cost: repeated bounded trials may be slow for large dense selections.

# .1186 — scale corner-contact repair to large inward selections — 17 November 2026

User confirms .1185 PASS; reports five selected regions on a densely cut patterned solid cannot extrude through the rear surface. Reproduced a related size-dependent failure: 18 checkerboard regions on a closed 6x6 grid fail at shallow and through depths because corner relief stops after eight passes. Existing five-recess sloped fixture succeeds already, so screenshot parity is not claimed without the source model. Repair now bounds retries by the finite set of selected source vertices; each retry must still add at least one previously untreated corner. No change to cutter geometry, strict closed/manifold/winding validation, invalid Through refusals or tiny finite corner-web policy. Source remains immutable on trial/failure. Existing single-face and vertex-only contracts remain protected.

New tests/many-region-through-1186.test.mjs covers18 and32 corner-contact regions through the back, expected removed volume and absence of surviving caps, five recessed regions in a sloped dense pattern, real drag/commit plus exact Undo/Redo. Focused new/protected18/18 PASS (20.094s). Full suite/publication evidence follows. This extends correctness to larger selections; repeated trial rebuilding remains a performance limitation. Device: repeat attached five-region cut through; try a large checker selection; Undo/Redo; shallow vertex-touch recess and Knife snapping smoke. If original five-region failure persists, obtain the saved BoxLab mesh to reproduce its exact topology.

## .1185 publication verified

Runtime `f78d6e2b9f3d37a574fdef85cb520210b102856f` on main; Pages `44015332998` completed SUCCESS. Cache-busted live version.json, index.html and knife-tool.js byte-match tested checkout. Full local suite 3,492/3,492 PASS, zero failures/cancelled/skips (98.330s); focused Knife/protected inward/release81/81 PASS; syntax/diff pass. Hosted Topology `44015333203` was in progress at last query; no hosted PASS claimed. Inward kernel and protected test files remain byte-unchanged. Ready for device responsiveness/marker stability checks while snap holds, changed snap refresh, release/Undo and inward-extrusion smoke. User .1184 PASS protected.

# .1185 — reuse fixed-snap Knife preview validation — 17 November 2026

User confirms .1184 PASS and invokes /nextbuild. Protect accepted crossing markers, face count, red invalid paths, snapping, preview cancellation and one-step commit/Undo. Narrow next build avoids repeating the private cutting trial when the snapped endpoint is unchanged. A per-drag single-entry cache retains ONLY validity, segment count and crossing marker data—not the private mesh/history snapshot. Exact key includes snap kind/type/vertex/edge parameter, screen/world position and camera world/projection matrices and projection type. No approximate quantization or topology cache across drags.

Source/object/mode validation still runs before cache lookup. Snap/camera changes revalidate; unsnapped state clears the cache; source edits disarm; release always runs a fresh original commit. Invalid feedback may be reused only for the identical state and refreshes when endpoint becomes valid. Existing one-frame scheduling/cancellation remains. Through-kernel and protected inward regression files are byte-unchanged.

Focused Knife/protected inward/release81/81 PASS. New measured-work test:20 small moves around a fixed midpoint require1 source clone rather than20; changed snap, projection and world camera force new trials. Source edit cancels and invalid→valid refreshes; release still makes exactly1 Undo. Syntax/diff pass. Full suite/publication evidence follows. Device: hover/jitter around vertex/MID snap and check stable markers; move to another edge and verify refresh; release/Undo, invalid red and vertex-only inward extrusion smoke. This saves redundant work while snap holds, not a claim that all large-mesh preview costs are eliminated.

## .1184 publication verified

Runtime `411abfbb0dbe708291d49892fa3320adbf4cf18a` on main. Cache-busted live version.json, index.html and knife-tool.js byte-match tested checkout. Full local regression 3,489/3,489 PASS, zero failures/cancelled/skips (268.612s); focused Knife/protected inward-extrusion/release78/78 PASS; syntax/diff pass. Pages `44008803008` live files verified. Hosted Topology `44008803522` was in progress at last query; no hosted PASS claimed. New preview test Git blob verified against release branch. Inward kernel and protected regression files are byte-unchanged from accepted .1183. Device checks ready: crossing markers and face count, red invalid path, release/one-step Undo, cancel cleanup and inward-extrusion smoke.

# .1184 — live Knife crossing / validity preview — 17 November 2026

User invokes /nextbuild after accepting suggested preview refinement. Existing Knife guide now shows markers at each interior crossed edge and a live face count for a valid snapped stroke. Invalid snapped paths render red with a refusal message; unsnapped guides stay neutral. Original endpoint END/MID/PERP/EDGE colours and snapping stay. Crossings come directly from the existing successful multi-face commit result, not a second screen/topology planner.

Preview executes the existing cutting owner on a private mesh clone; live source, selection/history/redo are untouched. It reuses the per-drag ray picker and coalesces raw Pencil moves to one evaluation per animation frame. Pending previews cancel on release/cancel/disarm/context change; all crossing markers clear with the guide. Release independently uses original transactional commit and one Undo checkpoint. No through-kernel, topology or cavity behavior changes; release/cache closure repinned. The .1183 inward-extrusion protected contract in AI_WORKFLOW remains mandatory.

Focused Knife/corner-recess/release78/78 PASS, including two crossing markers/three-face count, immutable source and history before release, red gap/refusal with redo retained, queued update coalescing and no late markers after cancel, all previous Knife snap/transaction tests and protected inward regressions. Syntax/diff pass. Full suite and publication evidence follow. Device: drag across several faces and inspect crossings/count before release; invalid gap/path turns red; release makes one cut/Undo; END/MID/PERP, Done/cancel and vertex-only inward extrusion smoke.

## .1183 user PASS — protected inward-extrusion regression contract — 17 November 2026

User confirms .1183 PASS and explicitly asks that the recurring inward-extrusion defect not return. Protect tests/corner-recess-1183.test.mjs and tests/knife-multiface-1182.test.mjs as required behavioral release gates. They cover vertex-only simultaneous selections, four diagonal directions, successive recesses next to an existing cavity, Knife-created diagonal faces, real preview/commit/Undo, closed/manifold output, exact depth and unchanged input. Genuine invalid Through four-owner refusal remains protected separately. Do not remove, skip, narrow or change these success expectations to accommodate a regression. A deliberate user-approved behavior change must explicitly revise the contract; ordinary refactors must preserve it.

For any Knife, Loop, extrusion, clipping, assembly, seam/weld or selection-owner change, run these tests and the full npm test suite before publication. CI through-regression.yml runs npm test on main pushes and PRs for src/tests/runtime asset changes; package.json includes every tests/*.test.mjs, including these files. Verified 17 November: targeted14/14 PASS. This is documentation/protection only; application remains .1183, no new runtime build or device test required.

Suggested next .1184 (not implemented): multi-face Knife preview feedback—mark crossed edges and distinguish a valid continuous face strip from a refused path before release. Preserve current snap/transaction/history owners; no new cutting kernel.

## .1183 publication verified

Runtime `d219b872bf7b4b12281ddd18663aacbd98f3368c` on main. Cache-busted live version.json, index.html, through-kernel.js and logo-viewcube.js byte-match tested checkout. Full local regression 3,486/3,486 PASS, zero failures/cancelled/skips (123.589s); focused junction/Knife/Through/navigator/release123/123 PASS; syntax/diff pass. Pages `43865009858` live files verified. Hosted Topology `43865010458` was in progress at last query; no hosted PASS claimed. New regression test blob verified against release branch. Device checks ready for vertex-only multi-selection inward, sequential diagonal recess, Knife source faces, UndoRedo and six labelled/half-sensitive viewcube navigation. Tiny diagnosed corner relief is deliberate finite geometry; closure validator was not weakened.

# .1183 — vertex-touching inward recesses and calmer labelled navigator — 16 November 2026

User accepts .1182 multi-face Knife but reports inward extrusion failures; further screenshot/tests identify both Loop/Knife faces and simultaneous selections touching only at one vertex, plus successive diagonal recesses. Reproduced on closedGrid4: after face21 recess -.096, four diagonal neighbours refused invalid-edge-or-face-topology. Normals/status are valid; exact corner-only cavity contact welds into a four-owner vertical edge. Do NOT weaken validateThrough or revive retired handlers.

Existing buildNegativeExtrude now retries ONLY diagnosed output four-owner contacts (no boundaries/degenerate/duplicate faces), matching bad-edge endpoint positions to original selected source corners. Those corners alone get a tiny finite corner relief, at most128*existing eps and1% adjacent edge length; too-small junctions refuse. All other footprint/depth stays unchanged; original source stays immutable. Bounded8 retries, original clipping/assembly/manifold and vertex-fan validation remain authoritative. Corner-only retries skip optional rectangular-shoulder retopology so the tiny valid junction stays intact. Ordinary successful cuts retain exact original path; genuine buildThrough four-owner refusal remains protected. This is a tolerance-sized geometric corner treatment, not merely status relabelling or invalid topology acceptance.

Navigator adds Front/Back/Left/Right/Top/Bottom text centred on each face with projected face-plane orientation, front-side culling and outlined text. Face labels do not consume pointer input. Exact original geometry/lighting/corners retained. orbitFromLogo uses half its prior angular gain; viewport orbit unchanged. Lock/Home/Extents/Floor retain owners.

Focused extrusion/Knife/Through/navigator/release123/123 PASS, including diagonal selections in four directions, sequential cavity neighbours, real UI preview/commit/Undo, Knife-created vertex-only pairs, exact recess depth, closed topology and bounded volume delta; face labels and exact half angular gain. Syntax/diff pass. Full regression/publication evidence follows. User .1182 ordinary multi-cut acceptance protected, its inward case fixed here; .1181 PASS remains. Device: two faces sharing only a vertex inward together; screenshot sequential diagonal recess; Knife split faces inward and UndoRedo; six view labels and half-sensitive drag, lock/Home smoke.

## .1182 publication verified

Runtime `781df44a0deee1537f0f8831b51a9bcf45ffb0be` published on main. Cache-busted live version.json, index.html and knife-tool.js byte-match tested checkout. Full local regression 3,477/3,477 PASS, zero failures/cancelled/skips (128.045s); final amended per-drag picker reuse/cancellation covered by Knife/release rerun 68/68 PASS. Changed JS syntax/diff pass; new test Git blob verified. Pages `43862424166` live files verified; hosted Topology `43862425457` was in progress at last query, no hosted PASS claimed. Device checks ready: straight multi-face drag with edge/vertex snapping, inference MID/PERP, folded strip, one-step Undo/Redo and normal Knife session exits. Sketch was not attached, so no exact sketch parity claimed. User .1181 PASS recorded and protected.

# .1182 — Knife across connected visible face strips — 16 November 2026

User requests Face > Knife across multiple edges with existing edge/vertex snaps; sketch was not received in this thread, so scope is a straight drag across a connected visible face strip. User separately confirms .1181 PASS; protect exact Plane/Grid footprint continuity and prior grid/navigation behavior. Original Knife owner/cleanDiagonal/connectVertices remain authoritative. End snap search now includes the currently visible face beyond start-incident faces; END/MID/PERP/EDGE priority and release hysteresis stay original.

Single-face cuts retain original path. Longer strokes plan perspective-correct shared-edge crossings along the screen segment against unchanged source. Visible hit depth rejects covered crossings; each interval must lie in a source face containing both boundary endpoints, refusing gaps/disconnected/ambiguous paths. All shared endpoints resolve once, then existing validated diagonals commit together. One history checkpoint; any failed split restores the entire source including groups/creases/loose metadata and preserves redo. Existing object/mode/geometry stale-source checks, cancellation and persistent Knife session retained. A per-drag picker is reused for endpoint motion and released on cancel/release; strip planning reuses one picker, not one geometry allocation per crossed edge. No second topology kernel.

Final focused Knife + release checks 68/68 PASS, including perspective/ortho strips, folded surfaces, END/MID endpoints, hidden back faces, disconnected gaps, late failure rollback, groups/creases and exact Undo/Redo; all original Knife tests retained. Syntax/diff pass. Full regression/publication evidence follows. Device: straight drag boundary-to-boundary across several visible faces; END/edge snaps and MID/PERP with inference on; one Undo/Redo for whole stroke; folded strip and normal single-face Knife, Done/cancel/navigation. .1181 PASS protected.

## .1181 publication verified

Runtime `bcaa902d4774533206c17c3338849095495c1c8c` on main; Pages `43860500128` completed SUCCESS. Cache-busted live version.json, index.html, viewport-grid.js, ground-polish.js and render-modes.js byte-match tested checkout. Full local suite 3,470/3,470 PASS, zero failures/cancelled/skips (124.857s); focused geometry/floor/ortho/release 12/12 PASS; changed JS syntax/diff pass. Hosted Topology `43860500509` was in progress at last query; no hosted PASS claimed. Device checks ready for same-height/centre/footprint Plane↔Grid swaps and moved/resized model updates, retained 0.1/1-unit grid, ortho/Home and no refresh flash. .1180 user PASS protected.

# .1181 — continuous Plane / Grid footprint in 3D — 16 November 2026

User confirms .1180 PASS, but requests exact 3D Plane/Grid continuity. Audit: Studio floor follows visible model bounds, minimum span24, at bounds.min.y-.025; grid was fixed span12 at y=-1.55. The same GridHelper now fits the existing Studio floor world centre, height and actual rectangular footprint in perspective. Render-modes refreshStudio publishes its final floor transform to the existing ground owner; camera/ground synchronization also follows it. No duplicate model bounds/floor-size calculations or second grid.

viewport-grid fits the existing helper by regenerating only its line geometry when floor footprint/centre changes, disposing prior geometry; unchanged camera updates reuse it. Lines are clipped to floor edges and remain world-aligned every0.1, major every1, with accepted white/pale colours, without scaling cell size. Original startup hidden state, Plane/Grid/Off visibility, Clean View, six ortho plane normals, lock/Paint/history/Multi remain. Perspective return now intentionally fits the live floor instead of restoring obsolete fixed grid placement. Orthographic plane orientation remains the .1179 owner.

Focused grid/floor/ortho/release 12/12 PASS: exact translated floor world bounds/height, rectangular resize, world0.1 coordinates, unchanged geometry reuse, initial hidden state and original grid palettes. Syntax/diff pass. Full regression/publication evidence follows. Device: repeatedly cycle Plane→Grid→Off→Plane in 3D; same centre/height/extent; move/resize/import model then compare; verify0.1/1-unit lines, six ortho/Home and refresh no grid flash.

## .1180 publication verified

Runtime `8e51ea121756f7f033b4451c007f302bb07e852b` on main; Pages `43858930604` completed SUCCESS. Cache-busted live version.json, index.html, main.js and new viewport-grid.js byte-match tested checkout. Full local suite 3,469/3,469 PASS, zero failures/cancelled/skips (126.170s); focused grid geometry/floor/ortho/release 11/11 PASS; syntax/diff pass. New factory/test Git blob hashes verified against release branch. Hosted Topology `43858931353` was in progress at last query; no hosted PASS claimed. Native startup flash/major-minor contrast checks ready. .1179 PASS protected; six orthographic orientations and 3D ground grid remain accepted baseline.

# .1180 — startup grid hidden and decimal subdivisions — 16 November 2026

User confirms .1179 PASS for stronger grid, all six orthographic planes and 3D floor replacement; reports initial grid flash and requests 0.1 subdivisions / white 1-unit major lines. Original GridHelper is now constructed once through viewport-grid.js: span 12, divisions 120 (0.1-unit cells), four vertex colours per line pair, every tenth line white 0xf1f4f8 and minors pale 0x697481. Main uses this single factory in place of its original GridHelper constructor; no second helper or overlaid major grid. Original -1.55 ground height retained. Geometry holds 484 vertices; no dynamic rebuild or per-frame allocation added.

Factory sets visible=false BEFORE scene.add and first render. The existing ground presentation owner alone exposes grid when Grid is selected, removing the default Three visible=true startup flash. Plane/Grid/Off preference, .1179 ortho orientation/restoration, Clean View and floor/contact exclusion retained. Main loader and new module cache graph reviewed. Protected modelling, Multi, orbit lock, navigator and Paint unchanged.

Focused geometry/floor/ortho/release checks 11/11 PASS. Actual geometry verifies all 121 coordinates per axis, 0.1 spacing, every 1-unit major and both exact vertex palettes; initial hidden state and original main scene wiring checked. Full regression/publication evidence follows. Device: refresh in default Plane mode without grid flash; select Grid, count 10 cells across 1-unit cube width and inspect major/minor contrast; six ortho views/Home restore; Plane/Grid/Off and lock smoke.

## .1179 publication verified

Runtime `b5831f5eb1901fcc8ed5bec4f6f22aa43c771aa4` published on main. Pages `43857253919` completed SUCCESS. Cache-busted live version.json, index.html, main.js and ground-polish.js byte-match tested checkout. Full local regression 3,468/3,468 PASS, zero failures/cancelled/skips (125.640s); focused floor/orthographic/release 10/10 PASS; syntax/diff checks pass. Hosted Topology `43857254985` was queued at last query; no hosted PASS claimed. Ready for native contrast and six-view checks; .1178 user PASS protected. New runtime uses original grid only, with restored 3D ground transform and retained floor/contact exclusion.

# .1179 — brighter grid and six orthographic planes — 16 November 2026

User confirms .1178 PASS: protect four navigator action corners, orbit lock preserving two-finger pan/twist/pinch, Home/Extents/Floor owners and cube appearance. GridHelper remains the only grid owner: line colours raised to centre 0x9aa8bb / minor 0x627085, opacity Studio .5 / other modes .65. Original 12-unit span, 24 divisions retained. Grid mode continues to hide solid Studio floor and contact shadow, including in 3D; Plane/Grid/Off and Clean View behavior remain original.

Ground presentation now tracks original controls change events through one lightweight callback (no frame polling or scene traversal per gesture). Dominant camera axis selects XY for Front/Rear and YZ for Left/Right at origin; Top/Bottom retain XZ ground. Exact original grid position/quaternion are kept in a WeakMap and restored when perspective returns. Initial/apply synchronizes immediately; replacement controls detach prior listener. No new grid, geometry/helper allocation per frame, saved state, input owner or modelling changes. Main/ground parent loader pins and release graph refreshed. Protected Multi untouched.

Focused floor lifecycle, all six orthographic normals, perspective restoration, floor exclusion and release checks 10/10 PASS; syntax/diff pass. Full regression/publication evidence follows. Device: select Grid, inspect stronger contrast; tap Front/Rear/Left/Right/Top/Bottom; Home returns ground grid without solid floor; Plane and Off still cycle, lock/navigation and startup smoke. Native visual strength remains device acceptance.

## .1178 publication verified

Runtime `737170b5479dea03312368fe133fc301fc37eac3` is on main. Cache-busted live version.json, index.html, logo-viewcube.js, free-orbit-controls.js and viewport-toolbar-controls.js byte-match tested checkout. Full local suite 3,467/3,467 PASS, zero failures/cancelled/skips (130.454s); focused action/gesture/release 20/20 PASS; syntax/diff checks pass. Pages `43855652696` built successfully and live bytes are verified. Hosted Topology `43855655522` was in progress at last query; no hosted PASS claimed. New test file Git blob and all edited runtime assets verified against release branch. Native corner layout/targets and locked gestures remain device checks. .1177 native startup flash acceptance still unconfirmed; no PASS inferred.

# .1178 — viewcube action corners and orbit lock — 16 November 2026

User requests Nomad-style viewcube controls. Existing navigator now has four 38px corner buttons: upper-left orbit lock, upper-right original frameAllBtn (Extents), lower-left original floorToggleBtn (Plane/Grid/Off), lower-right Home glyph replacing 3D, using the same setView('axon') owner. Frame/Floor DOM nodes and listeners move from the top bar; toolbar decoration now leaves navigator-owned buttons in place. No proxy duplicate or second frame/floor implementation. Cube SVG keeps accepted 112.5px size and mode lighting; host shifts left to fit corners within right safe area. Home means the existing axon/perspective return, not new saved cameras.

FreeOrbitControls owns orbitLocked and setOrbitLocked: stop residual spin on toggle, suppress only _rotateLeft/_rotateUp tumble. Existing two-contact direct view-axis twist, original pan projection and pinch remain enabled. Logo drag also refuses tumbling while locked; explicit face taps/Home/Extents remain available. Lock is session-only, initially unlocked; button exposes pressed state and Unlock label. No new raw viewport pointer listener, saved-project data, history or geometry changes. Main/topbar/view module loader keys refreshed for changed nested owners. Protected Multi1.0 unchanged.

Focused navigator/action-reuse/real camera gesture/release checks 20/20 PASS. Tests exercise locked combined pan/pinch/twist with both anchors preserved, blocked single-contact movement, unlock restoration, original Extents/Floor listeners and Home callback. Syntax/diff pass. Full regression/publication evidence follows. Device checks: four corners, Lock→single-finger orbit blocked→two-finger pan/twist/pinch→Unlock; Extents fits, Home returns axon; Plane/Grid/Off cycles; normal logo taps/drag, Paint and top/bottom panel positions. .1177 startup fix native acceptance not inferred from this feature request.

## .1177 publication and validation verified

Runtime `6edf877ce79f120526d3ed2184fb45a4f8a4da75` published; Pages `43852201610` completed SUCCESS. Cache-busted live version.json, index.html and viewport-toolbar-shell.css byte-match tested checkout. Full local suite ran 3,465 checks: 3,464 PASS / 1 FAIL (128.560s); sole failure was toolbar-startup-983's exact old logo markup lacking the newly required width/height. Corrected that assertion in `84cb25dca5d396f70619bb87208a17d4addca004`; rerun affected startup/first-paint/release tests 10/10 PASS. No runtime changes followed the full suite. No unqualified rerun-full-suite PASS claimed. Hosted Topology `43852201664` was in progress at last query; no hosted result claimed. Native refresh flash acceptance pending; .1176 user PASS protected. Device checks: repeated refresh with tools hidden, logo stays small; toggle Hide Tools off/on; accepted panel positions and Paint entry remain.

# .1177 — eliminate pre-module tools and oversized-logo flashes — 16 November 2026

User confirms .1176 PASS; protect accepted mixed top/bottom panel placement and all earlier navigator/Paint/modelling behavior. Reviewed supplied refresh recording: transient old drawer and oversized header logo occur before module styling settles. Root cause in source: Focus drawer display:none only installed by view-modes.js, and header logo 34px dimensions only by topbar-layout.js. Both now exist in the render-blocking viewport-toolbar-shell.css, before body paint; logo also has HTML width=34 height=34 for intrinsic space before image decode. Header alignment/gap matches final layout. Existing html.boxlab-focus-view gate remains; original Focus toggle can reveal tools. No startup timeout, blanket app hiding, second UI/renderer, or gesture/history changes. Original late rules match the early state exactly. Repin changed stylesheet and release/cache closure.

Focused first-paint/release checks 7/7 PASS; new tests check shell Focus state, stylesheet-before-body placement, scoped drawer hiding, original toggle and matching HTML/early/late logo dimensions. Full local regression and publication evidence follow. Native device gate: refresh repeatedly, watch for old tools/oversized logo, toggle Hide Tools off/on, then check accepted panel placement/Paint/navigation. Supplied recording stays out of repo.

## .1176 publication verified

Runtime `8913f783b1210617092134cfe8e2b5d294cc826c` published on main. Pages `43850878723` completed SUCCESS. Cache-busted live version.json, index.html and general-settings.js byte-match tested checkout. Full local regression 3,463/3,463 PASS, zero failures/cancelled/skips (124.840s); focused placement/toolbar/release 14/14 PASS. Syntax and diff checks pass. Hosted Topology `43850879381` was in progress at last query; no hosted PASS claimed. Device checks ready: Mode-only top lets bottom Select and Snap slide into the released bottom slot; mixed settings, all bottom, reload/rotation and 8px gaps. .1175 user PASS protected.

# .1176 — close vacant bottom panel slots — 16 November 2026

User confirms .1175 PASS: protect vertical top-left stack, 8px gaps, bottom Snap/Select gap and Paint in Mode Select. When Mode is moved to top, its old bottom reserved height is now released. Bottom Select sits at the original status-lane anchor (desktop 27px / compact 25px plus safe-area policy); bottom Snap follows above it by its actual height + 8px. If Select is also at top, Snap occupies the released Select slot. Existing .1175 measured top ordering and Snap offset already handle moved Snap/Select; the new class-scoped anchor completes all mixed combinations. Returning Mode to bottom restores its accepted reserved slot. Original nodes, listeners, Paint/history/modelling/Multi/Helios untouched.

Focused preferences/placement/toolbar/release checks pass 14/14, including all eight placement combinations, resized heights and both desktop/compact anchor rules. Full local suite and publication evidence follow. Device: Mode only at top => Snap and Select lower with no vacant Mode slot; toggle Snap/Select top choices; restore all bottom; reload/rotate and verify status lane and 8px gaps.

## .1175 publication verified

Runtime `32aa77e52631274dbdee9383ddc5f6d3fa8667c4` published on main. Pages `43848212921` completed SUCCESS. Cache-busted live version.json and general-settings.js byte-match the tested checkout; release .1175 confirmed. Full local regression 3,462/3,462 PASS; final amended placement/release checks 13/13 PASS. Hosted Topology `43848213169` was in progress at last query; no hosted PASS claimed. Ready for device checks of vertical left stack, tighter bottom rail gap, mixed choices and persistence. Paint visibility user-confirmed.

# .1175 — left-edge panel stack and bottom spacing — 16 November 2026

User rejects .1174 horizontal placement. Enabled top panels now stack VERTICALLY along the left edge in Mode / Snap / Select order; all left edges stay 8px from the viewport and each gap is 8px. Placement measures actual panel heights and updates on resize. Mixed checkbox choices skip panels located at the bottom. Bottom Snap placement now uses the actual shorter Select panel height after Paint moved, eliminating the retired Paint-button gap; when Select is at top, bottom Snap uses its empty rail position. Paint remains in Mode Select, and user explicitly confirms it is visible. No Paint behavior changes.

Final focused placement/preferences/toolbar/release checks: 13/13 PASS; all eight placement combinations and bottom offset are checked. Syntax/diff checks pass. Full local regression: 3,462/3,462 PASS, zero failures/cancelled/skips (119.553s). Final bottom-spacing amendment is covered by the 13/13 focused checks. Publication proof will follow. Preserve .1173 navigator PASS and prior modelling/history/Multi protections. Device: all top enabled gives Mode then Snap then Select down the left; all off gives a tight 8px Snap/Select gap; mixed settings and reload/rotation keep left alignment. Paint opens and Done exits.

## .1174 publication verified

Runtime `c49bf4ba625f0d0cde60a1579539493e9e052c8a` is on main. Pages `43842223919` completed successfully. Cache-busted live version.json, index.html, general-settings.js and viewport-paint.js byte-match the tested checkout. Full local regression: 3,462/3,462 PASS; final Paint highlight/release checks: 8/8 PASS. Hosted Topology `43842225103` was still running at this evidence point; no hosted PASS claimed. Ready for iPad checks listed below; .1173 user PASS protected.

# .1174 — Mode Paint and optional top-left panels — 16 November 2026

User confirms .1173 PASS; protect navigator size, lighting and navigation. Move the original Paint entry into Mode Select, retaining the UV painter and Done owner, with an active Paint highlight. VIEW General Settings adds persisted Mode select at top left and Select options at top left choices alongside Snap. Original panels remain in place; measured widths place enabled panels horizontally in Mode / Snap / Select order, with 8px top/left inset and 8px gaps. Disabled choices retain bottom placement. No modelling, history, Multi1.0 or Helios changes.

Validation: full local suite 3,462/3,462 PASS, zero failures/cancelled/skips (104.616s); final Paint/release focused 8/8 PASS, placement/preferences 3/3 PASS and shell/toolbar/release 25/25 PASS. Syntax and diff checks pass. Browser visual run was unavailable because Chromium could not create its process singleton socket; no native iPad acceptance claimed. Initial stale release/CSS assertions were corrected without removing behavioral coverage.

Device checks: Paint from Mode Select then Done; toggle each placement; enable all three and inspect ordering/gaps; reload and rotate to verify persistence and spacing. Publication is via the connected GitHub release branch, followed by a guarded fast-forward of main and live-byte verification.

## .1173 release verification

Runtime `769013d193920dd5a9d566ed3c462fed5e161b99` is published. Focused checks
pass 36/36; full local regression passes 3,461/3,461, zero failures/cancelled/skips
(95.053s). Syntax and diff checks pass. Pages `43803174039` succeeds on that runtime.
Hosted Topology `43803174834` remains in progress at this evidence point; no hosted
PASS claimed. User device checks: 25% smaller footprint; Studio light-angle changes,
Solid/MatCap/Helios lighting preview; retained orbit, face taps and axis colours.
This evidence supersedes pending-validation text below. Visual acceptance pending.

# .1173 — smaller navigator and viewport lighting — 16 November 2026

Navigator width is reduced exactly 25%, from 150px to 112.5px; the existing 3D
button remains touch-sized. SVG diffuse shading reads the viewport scene's visible
directional, hemisphere and ambient lights, including hidden-parent exclusion and
current intensity/colour/direction. MatCap uses view-relative soft lighting. The
lighting signature refreshes at most 10Hz; orientation remains frame-synchronous.
No new WebGL context, textures, shadow maps or ray-trace pass is allocated. Helios
mode retains a lightweight lit navigator preview, not actual path tracing. Lighting
is diffuse preview shading, not full material/environment/shadow parity.

Preserve world-axis hues (.1172), supplied OBJ/crease-only outlines (.1171 PASS),
logo drag/pivot/cancel/tap behavior (.1170 PASS), orthographic/Helios camera support,
and all earlier protected modelling/material behavior. Tests cover visible light
rigs, live intensity, hemisphere gradient, MatCap view normals and orbit/projection.
Device checks: verify smaller footprint; Studio lighting/angle changes shade logo;
switch Solid/MatCap/Helios and orbit; verify colours, face taps and drag control.
Validation/publication evidence will follow the release run.

# .1172 — world-axis logo colours — 16 November 2026

Cris confirms `.1171 PASS`: protect supplied OBJ geometry, clean crease outlines,
logo drag/viewport sync and face-tap orthographic navigation. Correct the 90-degree
colour orientation: +X/Right red, -X/Left dark red; +Z/Front blue, -Z/Back dark blue;
+Y/Top green, -Y/Bottom dark green. This matches world XYZ colours and the top-left
logo from the default view. Geometry, camera directions and pointer behavior retain
their existing owners. Original Front-red/Left-blue convention is superseded by
this requested world-coordinate correction.

Mode-matched navigator shading is a possible next narrow feature. The 3D geometry
is projected into SVG; genuine Helios rendering would require a dedicated render
path and a bounded GPU/performance design. No lighting or tracing feature added here.
Focused checks and publication evidence follow the build run; device check: default
view matches header logo colours, opposite sides are darker, six taps and drag work.

## .1171 release verification

Runtime `d58bd2005909ecd83b74ea8c47db3e6c2b4ea6b0` is published. Final full local
regression passes 3,459/3,459, zero failures/cancelled/skips (92.398s). The two
initial failures were stale comparison labels; current heading/expectation corrected,
historical records preserved, affected 20/20 pass. Geometry/orbit/Helios/release
focused checks pass; Pages `43797910778` succeeds. Hosted Topology `43797911182`
is still running at this evidence point. OBJ seam appearance remains device-pending;
`.1170 PASS` interaction behavior is protected. This supersedes pending local and
publication notes in the historical entry below. No hosted full-suite PASS claimed.

# .1171 — supplied OBJ logo geometry and clean feature edges — 16 November 2026

Cris confirms `.1170 PASS`: protect logo drag-to-orbit, viewport orientation sync,
face-tap orthographic views and perspective return. Remaining visual FAIL is the
unwanted overlap/seam lines in the generated bar geometry. Replace that geometry
with the supplied BOXLAB_VIEWCUBE.obj (80 vertices, 78 quads, closed/manifold).
Source is retained at icons/boxlab-viewcube-source.obj; exact indexed vertex/face
data is embedded in the existing navigator owner, with uniform display scaling.

Adjacent coplanar edges are omitted from the outline; real crease edges remain.
Back-facing surfaces are culled before depth-sorted SVG display. Six colours and
view ownership derive from each surface's dominant centroid axis. Existing pointer,
cancellation, movement threshold and authoritative orbit owner are unchanged.
Protected Multi, modelling, Helios tracer bundle and saved project formats remain.

Focused geometry/orbit/projection checks pass; full regression and publication
status pending. Device checks: examine all six openings and marked seam locations;
drag logo and viewport; tap six faces; check ortho/perspective and Helios navigation.

# .1170 — rotatable 3D logo orbit navigator — 16 November 2026

`.1169 FAIL`: a static arrangement of view buttons does not meet the requested
3D navigator behavior. Replace its presentation and input owner: six actual hollow
box frames share a centre, rotate in sync with the viewport camera, and use depth-sorted
projected surfaces. Drag the logo to orbit through the existing FreeOrbitControls
rotation methods; a movement threshold separates taps from drags. Tap a visible box
surface for its orthographic direction. Drag from an orthographic view returns to
perspective. Cancellation/capture loss never selects a view. No second WebGL context.
Keep `.1168 PASS` and prior material/map behavior protected. This supersedes .1169's
static selector, not its orthographic projection or Helios ray support.

Focused orbit/projection/Helios/release checks pass 18/18; syntax and diff checks
pass. Full regression and hosted publication results remain pending. Device checks:
logo follows viewport orbit; logo drag orbits viewport; six face taps snap to ortho;
short taps versus drags/cancels; viewport/Pencil selection and Helios navigation smoke.

# .1169 — logo orthographic navigator — 16 November 2026

User confirms `.1168 PASS`; protect surface/emitter opacity and prior map-session
persistence. The first draft adds a top-right six-hollow-box logo navigator with
Front red / Back dark red, Left blue / Right dark blue, Top green / Bottom dark
green. Click a box to use the existing directional-view owner with orthographic
projection; 3D returns perspective. No saved camera objects are added.

The shared camera identity is retained for existing tools and ray picking. The
projection helper supplies orthographic bounds, zoom and resize updates; screen-size
selection markers account for orthographic span. Helios camera synchronization and
primary rays support the same projection. The six-box composition is an initial
visual draft for user refinement, with labels and keyboard activation. Existing
Object/Helios panels retain their higher layer priority. Protected Multi unchanged.

Local validation: direct parallel-ray, zoom and perspective-restore test passes;
tracer rebuild and syntax checks pass. Full regression and hosted publication status
must be checked before declaring the build ready. Device appearance/navigation,
selection and Helios visual acceptance remain pending.



## GitHub publication method — verified 15 November 2026

Use connected GitHub tools when shell HTTPS git push has no credentials. A shell username/token error does not mean repository access is missing. `github_create_blob` silently truncated file contents above 20,000 bytes in a verified `.1166` publication, even when base64 was supplied in chunks. For files over 20,000 bytes, use `github_update_file` with the complete UTF-8 file content and current file SHA; verify the returned Git blob SHA against local `git hash-object` and fetch it again from `main`. Use create_blob/tree/commit/ref only for smaller assets or when their final tree has been verified. Never publish partial content chunks. Preserve concurrent remote work; inspect `main` again if the expected SHA fails. Verify Actions/Pages and live release/cache markers afterward. Standing push/publish authorization is already granted; do not ask again for routine BoxLab releases.
# Current handoff — BoxLab .1168 + Helios Studio 0.1.4 — 15 November 2026

BoxLab `.1167 PASS` protects replacement-map persistence through PBR/Helios mode changes, Restore ordering and scene identity scoping. Build `.1168` adds a separate scalar Surface opacity control for non-emissive imported materials in the existing VIEW > Helios Materials dock. It uses the imported GLB material's scalar opacity as its initial value, updates the Three.js PBR preview and GPU path tracer (including shadow visibility), and remains render-session-only. Emissive surfaces continue to use their independent Emitter opacity setting and pass-through behavior. This does not add an opacity texture map or change BoxLab project materials. The standalone Helios Studio repo remains at its accepted `0.1.4` base commit `0e79c5163e5d87703d369250e1a9fff9e2b9085f`; `.1168` is an integrated BoxLab extension. BoxLab owns modelling, project files and saved scene materials. Keep the existing Helios importer, dock, adapter, Three.js material owner and bundled tracer as feature owners.

## .1166 packed metalness map behavior

- glTF metallic-roughness data uses packed G for roughness and B for metalness. The
  importer now writes both source maps independently into those channels instead of
  choosing one map when both are present.
- The dock shows an active grayscale Metalness preview; Change replaces only packed
  B. Roughness replacement updates only G. Atlas edge processing, the remaining
  scalar channel, albedo, normal and the preset underneath the edited channel stay
  intact. Restore preset maps clears the render-session overrides.
- The existing texture-array layer is reused. Tracing reads B through the established
  `hasCustomMetalness` flag; the PBR preview shares one packed DataTexture for both
  Three.js roughnessMap and metalnessMap. No second texture owner or duplicate image
  allocation was added. This remains render-only; BoxLab project material data is
  unchanged.
- BoxLab `.1165 PASS` protects the accepted 0.1.4 map preview/replacement, UV
  transforms, relief, emitter opacity and `.1164` menu styling. `.1163 PASS` protects
  the 28-material gallery and its render-session-only behavior.
- The `.1166` bundle is built from the `.1165` vendored Helios 0.1.4 base plus the
  documented BoxLab extension in `src/helios-vendor/UPSTREAM.txt`. Preserve
  `src/multi-object-transform.js?v=0.36.1.0` and all modelling/Paint/UV owners.

## .1168 validation and hands-on status

Focused regressions cover the opacity control/adapter, PBR material transparency,
path-tracer coverage/shadow attenuation, emitter opacity separation, existing map
controls, `.1167` mode-switch persistence and release cache closure. Focused Helios
and release tests pass 36/36; full local `npm test` passes 3,455/3,455 (118.917s),
zero failures/cancelled/skips. The tracer bundle rebuild, changed-JS syntax checks,
release asset contract and `git diff --check` pass. Hosted Topology `43696493623`
passes 3,455/3,455 on runtime commit `b0097ecfd7e0a2cc11378c25252da2faa6008a2e`;
headless Chromium comparison reports 11/11 exact parity, aggregate `LAB_ONLY`, with
artifact `subdivision-wasm-headless-43696493623` (ID `14155021519`). Pages run
`43696493446` succeeds on the same release commit. Repository `version.json` on main
is `.1168`. Native iPad visual acceptance remains pending. Hands-on checks are in
TEST_CHECKLIST.md.

## .1167 protected PASS

Cris confirms `.1167 PASS`. Protect replacement-map persistence through PBR/Helios
switches, Restore-before-replacement replay order, and discarding overrides after the
BoxLab object identity set changes. Map overrides remain transient.

## .1167 validation

Focused lifecycle regressions cover mode-switch replacement persistence, Restore ordering and stale scene identity: 29/29 Helios/release tests pass. Full local `npm test` passes 3,453/3,453 (118.807s), zero failures/cancelled/skips. Changed-module syntax checks and `git diff --check` pass. Hosted Topology regression `43692331821` passes 3,453/3,453; the headless Chromium subdivision comparison reports 11/11 exact parity, aggregate `LAB_ONLY`. Pages run `43692331687` succeeded on runtime commit `79b644d1cbf4c150215c624daa7a653e582aa0f1`. Main/live release markers were `.1167`; user confirms `.1167 PASS` and it is protected.

## Mapping and limits

Imported UV attributes remain authoritative; only missing UVs receive the existing
box projection. Nothing unwraps the mesh automatically. Normal/height relief changes
shading and does not displace the silhouette. True geometric displacement needs a
bounded subdivision/BVH update design and representative iPad memory/performance
checks. Material map changes remain render-session-only.

The `.1166` baseline validation was focused 26/26 and full `npm test` 3,450/3,450; its bundle/build and hosted Topology `43688283714` plus Pages `43688546947` passed. See DEV_HISTORY.md for the full `.1166` release record. `.1168` runtime changes: `helios-dock.js`, `helios-vendor/boxlab-entry.ts`, `helios-vendor/engine/models.ts`, `helios-vendor/engine/pathTracer.ts`, `helios-vendor/types/studio.ts`, and rebuilt `helios-tracer.bundle.js`; release/cache closure also refreshes `index.html`, `pathtrace-mode.js`, `drawer-ui.js`, `face-workflow-layout.js`, and `shell-comparison.js`. Preserve `src/multi-object-transform.js?v=0.36.1.0`. Live deployment evidence will be recorded here after publication.

---

# .1164 BoxLab Helios menu visual normalization — 15 November 2026

Cris confirms `.1164 PASS`. The integrated dock uses neutral BoxLab active-button
colors, no blue selected border, neutral outputs/focus states and shared control
corners. Protect this with the `.1163 PASS` material behavior. Earlier detailed
history below retains the original release evidence and previous cross-repo status.

---

# .1159 — Helios right-side menu — 14 November 2026

Current release target `.1159` moves the Helios controls from the bottom dock into a right-side BoxLab-style panel. User says `.1158` styling is much better and does not obscure the mode controls, but the bottom dock is itself obscured by them. Treat palette/type styling as accepted and bottom placement as failed. The right panel uses the existing BoxLab right-panel pattern, upper-right safe-area placement and a scrollable body. Existing Lights, Materials, Ray Tracer and Camera controls/actions remain owned by `src/helios-dock.js` and the Helios adapter; no duplicate renderer or project/scene workflow.

Upstream remains `CrisBezz/HeliosStudio` commit `3ca8ac22b011f42ed83555720cc6cd71e6b57329`; bundle build remains `npm run build:helios-tracer` with pinned `esbuild@0.25.0`. Preserve `.1156` and `.1157` user PASSes and the `.1158` visual styling acceptance. `.1159` focused Helios/release checks pass 17/17; full local and hosted Topology regression pass 3,440/3,440 with zero failures/cancelled/skips. Hosted Chromium comparison completes 11/11 parity; aggregate remains `LAB_ONLY` and artifact `subdivision-wasm-headless-43535835773` (ID `14088514733`) is uploaded. Pages run `43535834843` succeeds; runtime commit `a328e77a4350cece6a690e0e0f3623bc50898510`. Live title/version marker and Helios dock cache pin are `.1159`. Browser can verify panel placement but cannot create WebGL here; native iPad right-panel and trace acceptance remain pending. Manual checks are in TEST_CHECKLIST. Protected Multi transform stays at `src/multi-object-transform.js?v=0.36.1.0`.

---

# .1153 — Safari BoxLab project filename compatibility — 13 November 2026

Current release target is .1153. Safari was observed appending `.json` to the requested `BoxLab_Model.boxlab` filename, while Chrome saves the expected `.boxlab`. The existing authoritative `src/object-management.js` emits valid JSON content using a Blob typed `application/json`; Safari infers and appends that extension. Keep the JSON payload and round-trip verification, but download it as `application/octet-stream`. `.boxlab.json` files already saved by Safari remain accepted by Open, and their full suffix is stripped when setting the project name. `src/object-management.js` and its `index.html` plus `drawer-ui.js` loader references refresh together. `src/multi-object-transform.js?v=0.36.1.0` and all modelling owners remain untouched.

The .1152 device comparison is recorded below and remains LAB_ONLY: all 11 pairings had exact parity, while the 4,096-face row showed 0% median timing reduction. The page automatically runs every workload after the user starts Compare; Node and hosted CI also run correctness/parity checks. Only a real iPad Safari session can verify Safari's final filename and provide target-device timing; current remote runner has no access to the user's iPad. Focused save/open and release checks pass 30/30. Full local suite passes 3,435/3,435 (79.436s), zero failures/cancelled/skips. Runtime commit `b90e8c940d7ea07de66551e9ec1c5a8f03031322`; hosted Topology `43322391711` passes 3,435/3,435 (223.126s), zero failures/cancelled/skips; Pages `43322391266` succeeds. Six changed live assets byte-match source. Physical Safari save/open check remains pending. Keep the .1152 raw report private.

---

# .1152 — compare denser source topology at the same output cap — 12 November 2026

The .1152 runtime release is on main at `350604a5ebdfe62433f9003fbe45da7169a02fad`. User .1151 PASS protects the four-region inward shoulder diagonal joins and the existing single-region repair. This build extends the same existing subdivision comparison page with a 4,096-source-face level-1 case (4,225 source vertices), alongside the accepted 1,024-source-face level-2 case. Both produce exactly 16,384 faces, allowing input-topology size to vary at a fixed output size. Original nine workloads and phase-profile Run remain unchanged.

This is bounded lab evidence only. Existing candidate remains `src/subdivision-wasm-lab.js?v=0.36.18.1150`, binary .1148; production `src/subdivision.js` stays authoritative JavaScript. No performance, RAM, editable-capacity, viewport or WASM promotion claim. The comparison retains 2 warm-up pairs, 5 alternating measured pairs, exact output checks, 1,200ms guard, cancellation, 16MiB linear-memory cap and 16,384-face output cap. Candidate source-vertex cap is20,000; the 4,225-vertex case is within it.

Cache closure .1152: shell -> `shell-comparison.js` and Performance monitor; monitor -> lab UI .1152 -> comparison page .1152 -> unchanged candidate .1150. Index/release version, drawer/Face workflow nested release pin .1152 are refreshed together. `src/multi-object-transform.js?v=0.36.1.0` remains byte-identical; prior through-kernel .1151, Edge selection .1145, gizmo .1142, Paint, accepted .1151 corners, and .1150 native comparison PASS remain protected.

Focused comparison/release tests: 22/22 PASS, including compiled 4,096-face/level-1 exact parity, preserved 1,024-face/level-2, 11-case page workflow, and release/cache contracts. Full local suite passes 3,435/3,435 (245.152s), zero failures/cancelled/skips. Hosted Topology run `43223351459` passes 3,435/3,435 (261.364s), zero failures/cancelled/skips; Pages run `43223344279` succeeds. Eight changed live assets (`index.html`, `version.json`, benchmark page, and five updated JS owners) byte-match source. Native iPad report (iPadOS 27.2, DPR 2; 2026-11-12T22:23:54Z) received: all 11 workloads have exact coordinate/order/index/crease/group parity and unchanged sources. The 4,096-source/level-1 row (16,384 output) is JS median 7 ms/p95 8 ms versus WASM median 7 ms/p95 7 ms: 0% median reduction, row decision FAIL for speed. The 1,024-source/level-2 row is CONDITIONAL at JS 9/11 ms versus WASM 8/11 ms. Overall report remains LAB_ONLY; 306 ms initialization is excluded from warm pairs. This is a timing classification, not an execution or parity failure. No performance promotion. Raw JSON remains private; do not repeat this workload to chase a better score. User has not explicitly sent PASS/FAIL for the workflow.

---

# .1151 — inward shoulder corner repair and 1,024-face comparison — protected PASS — 12 November 2026

Accepted .1151 behavior is protected. User confirms PASS for inward shoulder corners across disconnected regions. User screenshot on iPad showed inward face extrusion over four disconnected selected regions producing plain quad shoulder corners. Repo audit found the existing conservative .1131 repair in `src/through-kernel.js` only ran when the entire selection formed one connected band. It now partitions selected faces by shared edges and applies the same guarded planner to each independently eligible band. Existing clipping, face selection, operation owner and kernel remain unchanged; ineligible/concave/mixed/creased groups retain prior output. Four-region generated reproduction verifies the expected diagonal joins, unchanged source and exact volume; original .1131 single-band regression suite remains active.

The same .1151 adds one 1,024-source-face, level-2 comparison case (16,384 output faces) to the existing bounded JS/WASM comparison page. Original nine workloads and separate phase-profile Run button are unchanged. Candidate and WASM binary remain .1150/.1148; production subdivision remains JavaScript. Do not infer speed, memory capacity, or promotion from the workload addition. Collect one native iPad comparison if useful; preserve raw user reports privately.

Cache closure: shell -> Performance monitor -> existing benchmark -> unchanged candidate .1150; shell -> comparison panel; index/drawer + multi-face/sequential fallback -> `through-kernel.js?v=0.36.18.1151`. Release markers are .1151. Frozen Multi transform `.js?v=0.36.1.0`, protected Edge selection .1145, gizmo .1142, Paint interactions and WASM binary1148 remain unchanged. Existing .1150 native comparison PASS remains protected.

Focused corner/benchmark/release tests: 19/19 PASS. Final full local suite passes 3,434/3,434 (86.804s), zero failures/cancelled/skips. Hosted Topology run `43216291191` on runtime commit `3bae9317db41c0a63a715da4dc569e4df9d07155` passes 3,434/3,434 (324.024s), zero failures/cancelled/skips. Corrected Pages build/deploy run `43216644179` on final docs commit `547f26019b32bbf122c22a704ab582ea3b919cb3` succeeds. Eleven live release/cache-busted assets byte-match current source. The screenshot-class four-region diagonal-corner repair and prior single-region behavior are protected. The optional .1151 1,024-face/level-2 case was added for bounded evaluation; no timing, capacity or WASM promotion claim is inferred. Production JS stays authoritative.

# .1150 — write edge and face-edge inputs directly to WASM memory; .1149 native report reviewed — 12 November 2026

User supplied a native .1149 comparison; its result was mixed. Exact parity passed, while timing rows did not establish a consistent promotion result. Keep that original report private; it is not included in the repository. Continue evaluating only the bounded lab candidate. Production subdivision stays on the authoritative JavaScript owner until complete-operation device speed, memory and reliability gates justify a change. Protect .1145 edge selection, .1142 puck/gizmo, prior accepted Paint interactions and `src/multi-object-transform.js?v=0.36.1.0`.

Audit of .1149 `src/subdivision-wasm-lab.js` found two remaining avoidable flattened-input buffers: six scalar edge fields per `mesh.edges()` row and one edge ID per face corner. .1150 keeps the same canonical `mesh.edges()` output and ordering, adjacency/CSR computation, edge-ID map, checks, caps, output owner, WASM function and exact-operation timing. It reserves equally sized spans and writes those inputs directly into the existing WASM memory. It removes only the growable `edgeData` and `faceEdges` staging arrays; source topology, arithmetic, production JS, binary, metadata and independent EditableMesh output are unchanged. No new kernel or live WASM route.

The existing actual-page comparison remains9 bounded workloads, two warm-up pairs/five alternating measured pairs, exact output checks,1,200ms guard, cancellation and memory/reliability caveats. .1150 desktop run is noisy: six REVIEW, one CONDITIONAL, two FAIL; all9 parity rows pass, but the largest JS/WASM samples vary too much for a performance conclusion. Preserve its one raw generated report at `docs/performance-subdivision-wasm-1150.json`; do not repeat for a better chart or infer native improvement. The comparison now labels generated downloads and report as .1150. Binary remains the unchanged .1148 module; no UV/scene/GPU/full-memory or editable-capacity result.

Release marker/cache chain .1150: shell -> Performance monitor -> lab UI -> existing benchmark page -> candidate; release-version -> Face workflow -> drawer, and existing shell comparison. Original mesh import map1140, production subdivision alias1147, imported native kernel code, gizmo1142, Edge selection1145, Paint1137/radial1135, cage930, protected Multi0.36.1.0 and the WASM binary1148 remain unchanged. New focused tests verify the bytes delivered in edge and face-edge WASM spans against canonical source topology for a non-manifold/n-gon fixture, exact output parity and current release/download labels. Focused34/34 PASS; full local Node suite3432/3432 PASS (130.025s); syntax, diff and protected-byte checks PASS. Runtime commit `3d83610e0288bed03efafefe87607b6b70ff547d`. Hosted Topology `43201001744` succeeded:3,432/3,432 (227.044s); Pages `43201001018` succeeded. Nine changed live assets (`version.json`, `index.html`, the six updated JS owners, and the existing comparison page) byte-match this source. User PASS protects the .1150 native comparison workflow and return-to-model smoke (SubD preview, Move, Undo/Redo, and edge DRAG -> puck -> gizmo). All nine native workload pairs report exact parity. Overall performance decision is `LAB_ONLY`: most small workloads remain FAIL/INCONCLUSIVE and larger workloads are REVIEW/CONDITIONAL. Treat the PASS as workflow/correctness acceptance, not performance promotion. Keep the uploaded iPad report private; do not add the raw report or its measurements to the repository.

DEVICE1150 PASS: comparison workflow and return-to-model smoke are protected. Do not repeat this benchmark to improve its score; its overall result remains LAB_ONLY. Future work should target a separately evidenced bottleneck and retain JavaScript production subdivision until the complete-operation performance, memory and reliability gates pass.

---

# .1149 — reduce subdivision bridge coordinate allocations — 12 November 2026

Audited main `5de50994` (runtime .1148 `d90e98a1`), current release markers, live shell, cache graph and existing subdivision/mesh/lab owners. User `/nextbuild` authorizes this narrow follow-up. Existing public .1147 profiling and .1148 complete-operation trial identify bridge preparation/reconstruction as candidate overhead; this build removes specific temporary coordinate arrays found by source audit. Device evidence was reviewed privately and is not part of this publication. No overall UI PASS, safe capacity or promotion inferred. .1146 packing remains rejected. Protect .1145 edge selection and .1142 puck/gizmo acceptance.

Only `src/subdivision-wasm-lab.js` changes computation plumbing: validate all coordinate axes directly, reserve the same Float64 input span and write coordinates there once (no growable JS coordinate staging array); reconstruct independently owned Three Vector3 values directly on an empty-vertex real EditableMesh rather than allocating triplet arrays for its constructor to discard. The existing constructor still owns face copies and crease/group normalization. Initial input clone, CSR/topology preparation, edge ordering, caps, per-level calls, arithmetic, metadata and full-operation timing boundaries are retained. The original 1,733-byte WAT/WASM binary is byte-identical and remains pinned1148; production `src/subdivision.js`, mesh, main, selection, gizmo, Paint, Multi1.0 and frozen betas are unchanged. No new kernel, live route, UV path, global factory or ownership shortcut. Final output never aliases source or WASM memory. This removes specific temporary allocations, not measured total heap usage.

Actual-page desktop driver `scripts/benchmark-subdivision-wasm-1149.mjs` preserves raw results in `docs/performance-subdivision-wasm-1149.json`. Single run after this code change: 3 REVIEW, 3 CONDITIONAL, 3 FAIL; all nine exact checks PASS. Largest JS median29.775ms versus WASM16.807ms, 43.55% reduction (REVIEW); p95 61.166/24.310ms shows variability. Different runtime/session from historical .1148 desktop: do not claim old-vs-new causal percentage or retry until green. Same two warm-up pairs/five alternating measured pairs, 16/64/256 source quads, levels1–3, output<=16,384, 1,200ms guard and acceptance thresholds retained. Extra linear memory is unchanged (~1.44MiB at largest); full Safari heap/GPU are unmeasured, <=10% comparable-memory and reliability/unaffected-path gates remain unresolved. This remains LAB_ONLY; no speed/capacity/navigation improvement ships in live modelling. Native .1149 complete comparison is the next decision, not more blind lab tuning.

Release markers1149 and changed loader closure reviewed: shell -> Performance monitor -> lab UI -> original1036 benchmark -> candidate1149; release-version -> Face workflow -> drawer and existing comparison panel1149. Production subdivision aliases1147, mesh aliases1140, main1144, Edge1145, gizmo1142, Paint1137/radial1135, cage930 and Multi0.36.1.0 retained. Tests add real editable Vector3/output ownership across explicit WASM memory growth/overwrite, frozen-source parity, clone/Move isolation, metadata normalization and all-axis nonfinite refusal before kernel invocation; original1148 parity/unavailable/cancel/page/binary tests remain active. Focused32/32 PASS; final full local3,430/3,430 PASS, zero failures/cancelled/skips (89.699s). Syntax, diff checks and nine protected production/kernel file comparisons PASS. Runtime `b995e59566f9ca414d27f734613a6de7afa297ba`, runtime tree `f4e725d6a61d5d32d47b43b26aff4a29f5f3c0ed`. Pages43186272095 build131074094611/deploy131074296564 SUCCESS; nine cache-busted live assets byte-match the release source. Hosted topology43186273655/job131074093956 SUCCESS:3,430/3,430 PASS, zero failures/cancelled/skips (308.870s), runtime checkout verified. `docs/publication-1149.json` holds exact evidence. Native1149 comparison remains pending.

DEVICE1149: VIEW > Diagnostics > Performance Lab > Profile subdivision > Compare JS / WASM; let all9 finish, Download JSON and share. FAIL/INCONCLUSIVE are valid results. Return to model: SubD preview, Move/UndoRedo and edge DRAG -> puck -> gizmo smoke. No larger stress fixture or packing repeat required. Do not promote from desktop or short timing-only wins.

---

# .1148 — complete bounded subdivision JS/WASM trial; .1147 iPad profile recorded — 12 November 2026

FINAL .1148 local validation/publication: focused84/84 PASS including unchanged1140 mesh-loading contract; final clean full local3,428/3,428 PASS,0 failures/cancelled/skips (110.041s). This supersedes the pre-fix one-failure run, without weakening that test. Runtimed90e98a1633ee48a52af64c3df4a10daeffcfba2, tested tree060c56e95301c6e194171b89969685bbdd576198. Pages43123360382 build130869138330/deploy130869342489 SUCCESS. Eight checked live cache-busted assets byte-match source: version.json, index.html, Performance monitor, lab UI, original benchmark page, new lab module, actual1733-byte WASM kernel and unchanged production subdivision owner. Protected main/mesh/subdivision/Edge sweep/gizmo/Multi remain byte-identical to1147. docs/publication-1148.json records hosted regression43123361515/job130869137926 status and exact evidence. Desktop mixed/largest FAIL, native iPad comparison pending; no production promotion or speed/capacity claim. Ready for Profile subdivision -> Compare JS / WASM -> Download JSON, then ordinary modelling smoke. This final proof update changes documents only, retaining tested runtime bytes.

Audited main4c43b3d3/runtime6e691aca, current1147 shell/script/import-map graph, AI workflow/handoff/checklist/roadmap/recent history and original subdivision/mesh/benchmark owners. User .1147 iPad profile preserved at docs/performance-subdivision-ipad-1147.json: all9 baseline cases completed, source/output parity PASS; largest256-source L3->16384 faces median12ms,5-sample assembly25ms/vertex-points14ms/edges7ms totals. Timer~1ms. This is profiling correctness, not a blanket UI/native speed PASS. Do not infer navigation lag/capacity solved. .1145 selection and .1142 puck/gizmo remain protected; .1146 packing pilot remains rejected.

User /nextbuild now implements a real complete-operation subdivision WASM comparison, opt-in ONLY on SAME docs/subdivision-benchmark-1036.html. Performance Lab > Profile subdivision > Compare JS / WASM. Existing JS phase Run benchmark and exports retained; page1148 with mutually disabled run buttons, cancellation/hidden-tab/error recovery, full JSON download. Original9 cases16/64/256 source quads, levels1–3, output<=16384 faces,1200ms single-operation guard unchanged. Comparison2 warm-up pairs +5 alternating measured pairs per case. Unresolved zero timing medians INCONCLUSIVE, never Infinity/false PASS. Partial/error comparisons never download as success.

New src/subdivision-wasm-lab.js wraps real mesh.edges, finite input/index checks, CSR topology/incident-face/edge preparation, bulk copy to retained linear memory, ONE compiled batch per level, independent EditableMesh reconstruction and original-order crease/group propagation. Compiled src/wasm/subdivision-step.wasm (1733 bytes), human-readable WAT port of original .1147 Catmull–Clark formulas; F64 operation order retained, face points/edge points/vertex points and quad indices generated in WASM. Boundary, 1/2/3+ crease rules, stable tie order and original face/edge indexing tested. Lab port is a benchmark candidate, NOT another live modelling owner. Production src/subdivision.js/main/mesh/UV kernel unchanged. No live WASM route; no UV interpolation path. No editable-capacity, GPU, scene/cage/history or gesture claim.

End-to-end candidate timing starts BEFORE input/size preflight and initial clone; includes input conversion/validation, allocations/CSR/mesh.edges, copies, WASM, materialization of independently owned output, metadata and intermediate levels. Same authoritative uninstrumented JS subdivide is reference. Every measured/warm-up pair checks EXACT coordinates including sign/order, face indices, crease/group insertion/order and source snapshot outside timing. Report retains raw5 pairs/order, per-level preparation+copy/kernel/reconstruction, required/committed linear memory and raw output-coordinate/index byte proxies. JS temporary staging, Vector3/array/Map object heaps, GC/GPU and total Safari RAM are not measured; do not call compact proxies total memory or infer safe capacity. Module hard limit16MiB, output cap16384, source vertices<=20000. Comparison validates bounds BEFORE invoking potentially expensive JS baseline; standalone candidate also caps before clone/allocation. Cancel is cooperative between synchronous calls, cannot interrupt one step. Fetch/cache/compile/instantiate time and binary bytes reported separately; unsupported/network/invalid module -> clear unavailable, production JS unaffected.

Build npm run build:wasm:subdivision uses already pinned dev-only wabt1.0.39; source-to-binary exact reproducibility regression, no compiler/CDN runtime dependency. Existing body pilot build untouched. No C/Rust toolchain adopted before proof of value; small WAT module reuses established build path. WAT is authoritative port source; raw temporary loop-generation helper is not required to reproduce binary.

Desktop actual-page driver scripts/benchmark-subdivision-wasm-1148.mjs -> docs/performance-subdivision-wasm-1148.json is MIXED and NOT accepted for promotion. Final largest256/L3 JS29.066ms versus WASM42.295ms (-45.51% reduction, FAIL). Two rows REVIEW>=25%, two CONDITIONAL10–24%, five FAIL incl largest. Short desktop cases and large sample variance are not native acceptance; allocation/GC or scheduling contributions are not independently measured. Initial prototype raw report retained docs/performance-subdivision-wasm-trial-1148.json (largest FAIL -33.6%); pre-alias run retained docs/performance-subdivision-wasm-pre-alias-1148.json (largest FAIL -29.84%). Reruns follow code changes: adding all-operation preflight timing/caps, then repairing constructor/import-map contract. No gate/warm-up/sample change, no retries to green. Final driver and candidate share canonical mesh module, matching browser import-map identity. Do not cherry-pick middle/kernel-only wins. Extra retained WASM at largest~1.44MiB; not comparable to1146's different-size body fixture or total RAM. Memory/reliability/native gates remain separate. All9 rows exact correctness PASS. Next collect complete iPad comparison; reject port if gains do not repay bridge/reconstruction and extra memory. No production promotion based on desktop REVIEW rows.


Full-suite audit caught the new module's explicit mesh.js?v=0.12.1140 import missing the protected shell map's source-key coverage. Repaired new lab module to use EXISTING unversioned ./mesh.js alias; app and standalone page already map this to canonical1140, preserving two established constructor identities. Did not weaken body-packing1140 test or add a third identity. Add that four-test file to focused coverage:84/84 PASS. Pre-fix full run had ONE failure (3427PASS/3428 total); it is superseded only after clean final full validation. Zero-median clock cases are explicitly INCONCLUSIVE. Expanded crease tests include all12 cube edges (3+ branch) and equal-strength two-edge ties.

Six new regressions execute actual compiled module: all9 irregular grids/levels; exact fractional geometry/boundaries/n-gons/nonmanifold/isolated vertices/crease strengths incl >1 and stable ties/groups; output independence under memory reuse/source immutability; source/output/level/index/finite guards, unavailable loaders, cancellation/parity rejection; complete raw pairs/stages/memory; deterministic WAT binary; actual page full9-case JSON plus cancel/unavailable recovery. Existing1147 page-test/desktop harness mocks only add new button ID. No original behavioural coverage removed. Focused84/84 PASS; full validation follows.

Release1148 markers and canonical release-version -> Face workflow -> drawer/comparison closure refreshed; Performance monitor -> lab UI -> original benchmark page1148 -> new candidate/binary1148 reviewed. Production subdivision import map/alias1147 and source unchanged; profile source1147, mesh aliases1140, main/picker1144, Edge sweep1145, Pencil gate1100, gizmo1142, Paint1137/radial1135, cage930 and Multi0.36.1.0 retained exactly. Frozen betas untouched. Standalone benchmark continues canonical mesh1140 mapping. Initial WAT syntax errors were fixed before validation; no compiler/library install added beyond existing wabt.

DEVICE1148: VIEW > Diagnostics > Performance Lab > Profile subdivision > Compare JS / WASM. Let bounded9 cases finish; Download JSON and share. FAIL/INCONCLUSIVE/REVIEW are timing results, not app errors or promotion. Return to app; normal SubD preview, Move/UndoRedo and concave selection/puck gizmo smoke. Native benchmark correctness/speed/memory pending; no further packing trial required. Next follow complete device evidence; keep JS authoritative unless full-operation and memory/control gates support explicit promotion.

---

# .1147 — profile the existing subdivision owner; .1146 iPad packing candidate rejected — 12 November 2026

FINAL .1147 local validation/publication: focused74/74 PASS; full local3,422/3,422 PASS,0 failures/cancelled/skips (267.112s). Runtime6e691aca8167db11e8ca6116cecb8461494931e2, tested tree5b662aab11e3a2251ddefa46962b3933fa2c5458. Pages43118910661 build130854033271/deploy130854247009 SUCCESS. Six checked cache-busted live assets byte-match source: version.json, index.html, Performance monitor, lab UI, subdivision owner and original1036 benchmark page upgraded1147. Current main/protected mesh/Edge/gizmo/Multi bytes unchanged. docs/publication-1147.json records hosted regression43118911555/job130854029567 status and exact evidence. Diagnostic-only phase baseline; no WASM promotion/speed gain/capacity result. Target iPad subdivision profile pending;1146 iPad packing FAIL is now preserved and rejected. Ready for Profile subdivision -> Run -> Download JSON, then return to ordinary SubD/Move/UndoRedo/selection smoke. This final proof update changes documentation only, retaining validated runtime bytes.

Current source audited from main8e808c34/runtime9d340e55, release1146 and live script/import-map pins. User supplied all3 target-iPad reports, now preserved exactly in docs/performance-wasm-body-ipad-1146.json. Positions/normals correctness PASS; COMPLETE body speed gate FAIL at10k/50k/100k: JS medians1/2/3ms versus WASM2/2/4ms, extra retained WASM0.625/2.875/5.75MiB. Millisecond quantization prevents precise percentage claims. This rejects the packing bridge for production, not WASM generally. No user blanket functional PASS for1146 was stated; do not convert benchmark correctness into native UI/performance/capacity acceptance. Protect existing1145 selection PASS and1142 puck/gizmo workflow.

Audit found existing docs/subdivision-benchmark-1036.html (and separate UV1038) already calls the authoritative Catmull–Clark owner. Reuse/upgrade1036, not a parallel subdivision/WASM kernel. Add Profile subdivision link in existing VIEW > Diagnostics > Performance Lab; same original historical page and File test-list link remain. Page now1147, two warmups/five ordered samples per existing9 cases, phase raw spans, source immutability and production-output/count checks, Download JSON, Cancel, error/hidden-tab control recovery. Original caps remain16/64/256 source quads, levels1–3,16384 output faces,1200ms single-operation stop (now applies to warmups too). Calls remain synchronous between yields: Cancel takes effect at next yield, cannot interrupt one running step. No project/live selection/history/resources touched.

src/subdivision.js adds optional observer to SAME private catmullClarkStep and diagnostic-only profileSubdivide export. Stage boundaries: initial input clone, per-step clone, mesh.edges, face points, edge points, adjacency, vertex points, assembly incl result EditableMesh construction/crease/group propagation. No arithmetic, ordering, topology, UV algorithm, crease/group handling or production signatures changed. No alternate subdivision implementation. Ordinary subdivide/catmullClark/subdivideWithCornerUVs pass no observer: no timers/phase allocations; only optional null checks at stage boundaries. The diagnostic total includes clocks/callbacks; spans include allocations/GC and observer overhead, not pure kernel cost. UV interpolation excluded. Zero spans reflect timer granularity, not zero work; do not add phase medians. This is BASELINE_ONLY, no WASM speed gain or full gesture/GPU/capacity claim.

scripts/benchmark-subdivision-profile-1147.mjs drives ACTUAL page script with minimal DOM and native imported owner, retaining9 raw rows at docs/performance-subdivision-profile-1147.json. Largest256-source L3 ->16384 faces median74.73ms in first desktop run; assembly largest accumulated span170.57ms across5 samples, vertex points68.01ms. Baseline/no candidate, no desktop acceptance extrapolated. Next collect same bounded iPad JSON, then choose target using full owner time AND bridge/memory costs. Assembly dominance suggests moving arithmetic alone may not repay conversion. Do not optimize this benchmark until green or declare navigation lag diagnosed from synthetic subdivision. Existing complete viewport report/trace remains owner for real scene stalls.

Two new regression tests execute SAME production/profiled outputs for boundaries, fractional/full creases, facegroups, n-gons and levels0–3 without source mutation, verify phase count/order, and execute actual page for9-case JSON export, five samples, Cancel/hidden-tab recovery. Existing1036 geometry assertions retained, one import-contract assertion updated for reviewed diagnostic export/pin. Original UV1037/1038 and topology tests remain active.

Release1147 markers and canonical release-version -> Face workflow -> drawer/comparison closure refreshed. Performance monitor -> lab UI1147; pilot WASMJS/binary1146 unchanged. Import map redirects both unversioned subdivision and explicit historical1037 key to1147, so unchanged main/Multi/export parents resolve same reviewed current owner without disturbing protected files/pins. Standalone benchmark pins subdivision1147 and maps mesh to accepted1140. Main/picker1144, Edge paint1145, original Pencil gate1100, gizmo1142, mesh aliases1140, Paint1137/radial1135, cage930 and Multi0.36.1.0 retained. Validation/publication follows.

DEVICE1147: VIEW > Diagnostics > Performance Lab > Profile subdivision (new tab). Run benchmark, Download JSON and share. Optionally Cancel and rerun. Return to model: SubD preview plus Move/UndoRedo and Face DRAG -> puck -> gizmo smoke. No new WASM speed test or speedup expected; this identifies a worthwhile heavier target. Next follow iPad profile; keep packing candidate rejected.

---

# .1146 — real opt-in JS/WASM pilot; .1145 protected PASS — 11 November 2026

FINAL .1146 local validation and publication: focused75/75 PASS; full local3,420/3,420 PASS,0 failures/cancelled/skips (170.077s). Runtime9d340e55bfbf40f4b3ff6fbc33025e2f41eb8a9e, tested treed3a44bbc9732eff19f7287dd02a8cecae9908da8. Pages43023878707 build130533558603/deploy130533784772 SUCCESS. Six live cache-busted assets byte-match source: version.json, index.html, Performance monitor, lab UI, WASM pilot JS and actual133-byte WASM binary. Protected main/mesh/Edge sweep/gizmo/Multi remain byte-identical to .1145. docs/publication-1146.json records hosted regression43023879760/job130533555072 status and final evidence. All desktop timing gates FAIL honestly; the module stays opt-in lab-only. Native iPad measurements remain pending, with no speed or editable-capacity claim. This proof update changes documents only, retaining validated runtime bytes. Build complete/live/ready for10k/50k Compare JS / WASM -> Download JSON and accepted selection/gizmo smoke.

User PASS protects .1145 Visible Edge sweep responsiveness and existing .1141 concave front targeting, .1142 Face DRAG -> puck -> transform gizmo, .1143/.1144 picker work. User asks whether WASM has been ruled out: NO. The JS work was prerequisite measured waste removal; current direction now advances from B0/B1 to W0/W1 proof of value, not an indefinite queue of tiny JS tweaks.

Audited current main296116de/runtime61ad9281, markers1145, script/cache graph, existing Performance Lab1096/UI1106 and mesh1140 packing owner. No runtime WASM module existed. Read BOXLAB_WASM_PERFORMANCE_HANDOFF.md: retain JS fallback, complete transfer/allocation/kernel/copyback costs, exact parity, raw matched samples, memory proxies and native iPad gates. Reuse VIEW > Diagnostics > Performance Lab; new Compare JS / WASM is opt-in only. No production mesh, picker, gesture, cage, history, Paint, export or modelling kernel changes. Existing baseline and viewport reports remain available.

W0: checked-in src/wasm/body-pack.wat and reproducible body-pack.wasm, built by npm run build:wasm with exact dev-only wabt1.0.39. No compiler/CDN runtime dependency. Fetch bytes then WebAssembly.instantiate avoids MIME-specific streaming dependence. Reports binary bytes and fetch/compile/instantiate duration, including browser cache if applicable. Failure reports UNAVAILABLE and JavaScript remains active. Original app never routes to WASM. Maximum linear memory16MiB; fixture sizes10k/50k/100k; no worker/shared-memory/cross-origin requirements.

W1 pilot packs the original fan index order from Float64 editable positions to independent Float32 geometry and calls the same Three computeVertexNormals. JS reference is original mesh.triangulatedGeometry, unchanged. Every pair checks byte-exact positions AND normals outside timing; fixture fingerprint unchanged, outputs disposed. Two warm-up pairs then seven alternating JS/WASM measured pairs. WASM total includes input conversion/allocation, fan indices, bulk memory writes, kernel call, independent copyback and original Three geometry/normals. JSON retains raw samples/order, stage times, initialization and committed/required linear memory plus output-byte proxy. This is complete CPU BODY construction, not full scene/cage rebuild, GPU, navigation or editable capacity. Extra retained linear memory is additional overhead; never call these figures total Safari RAM.

Gates fixed before native testing: >=25% complete body reduction -> REVIEW only,10–24% CONDITIONAL,<10% FAIL; exact parity mandatory. Neither REVIEW nor conditional permits production promotion: target iPad reliability, complete-app controls and memory acceptance still required. Historical <=10% comparable-memory overhead budget and <=5% unaffected-path regression gates remain promotion requirements; this pilot has EXTRA linear memory and fails the current speed gate. No WASM speed/capacity claim.

Desktop first run scripts/benchmark-wasm-body-1146.mjs -> docs/performance-wasm-body-1146.json FAIL all3 sizes:10k -13.37%,50k -11.82%,100k -165.57% median reduction (negative=slower). Original raw samples retained, no retries to green or threshold relaxation. Extra committed linear memory0.625/2.875/5.75MiB respectively. Do not promote THIS packing-only bridge: newly optimized JS1140 is cheap and transfer/validation costs dominate. These are noisy short desktop Node samples, not iPad verdicts or evidence against WASM globally. Next: collect target-device JSON, then identify a heavier batch/resident-data operation from real profiling; prefer existing owner, avoid duplicate topology kernels. Do not merely optimize this lab until its chart turns green.

Five new regression tests cover actual compiled module parity across cube/n-gon/degenerate/empty faces, independently owned output despite later memory reuse, invalid index rejection, unavailable/network/invalid-module fallback, alternating report samples/cancellation/parity rejection, deterministic source-to-binary reproducibility and actual UI failure/export/control recovery. Existing lab baseline/viewport tests retained. Release1146 shell and Performance monitor -> lab UI -> pilot -> binary closure reviewed/repinned; core1096 unchanged. Canonical release-version -> Face workflow -> drawer/comparison1146. Protected main/picker1144, Edge paint1145, original Pencil gate1100, gizmo1142, mesh aliases1140, Paint1137/radial1135, cage930 and Multi0.36.1.0 unchanged. Validation/publication proof follows.

DEVICE1146: open VIEW > Diagnostics > Performance Lab; Compare JS / WASM at10k, Download JSON; repeat50k only if comfortable. A FAIL report is a valid measured result, not app failure. Confirm model unchanged, Cancel recovers controls, normal selection/navigation and Face DRAG puck -> gizmo still work. Share JSON for next decision. Native performance and memory acceptance pending.

---

# .1145 — Visible Edge sweep uses accepted first-hit policy; .1144 protected PASS — 11 November 2026

FINAL .1145 publication/validation VERIFIED through connected GitHub: hosted Topology43020923451 / job130523627342 checked out runtime61ad928196c8a131281eee03e151feba1f680f0b and completed3,415/3,415 PASS,0 failures/cancelled/skips (188.654s); exact log totals inspected. Local focused56/56 PASS. Local full run started but its final totals were unavailable after workspace transport disconnected; do not claim a completed local full run. Pages43020923245 build/deploy SUCCESS. Current main version.json, HTML title/data/visible marker, Edge paint1145 pin and source blobs match the tested published release; main/picker1144, original Pencil gate1100 and gizmo1142 retained. No direct public-CDN byte comparison completed: workspace was unavailable and alternate fetch tools could not read Pages; no20-file live-byte identity claimed. See docs/publication-1145.json. Build complete/published/ready for Pencil Edge sweep -> release/navigation, Visible/Through targeting and accepted Face DRAG -> gizmo tests. Only the sampler policy ships; bounds experiment is fully rejected/restored, its five correctness tests explicitly historical. Continue from remote main; reconnect/clone rather than trust disconnected scratch state. This final proof changes continuity documents only, retaining tested runtime bytes.

Validation .1145 checkpoint: focused56/56 PASS, including THREE shipping sampler checks, five explicitly REJECTED-candidate checks, existing floating-edge/Pencil/concave/Paint/Face DRAG and release contracts. Matched shipping sampler benchmark all5 rows PASS; unsuccessful bounds work is archived and fully reverted. Syntax/diff clean; full suite running. Prior .1144 hosted Topology43014495229 now SUCCESS.

User .1144 PASS /nextbuild protects its picking/responsiveness, .1141 concave visibility, .1143 first-visible taps and .1142 Face DRAG -> puck -> gizmo. Audit main67914ac11b2592d2a4b582d702344ed7b643f3a9/runtime379251cd, release1144, original Pencil routing, component-multi-init, Edge paint sampler and main/shared picker. Component Multi is intentionally auto-enabled by component-multi-init314; Edge sweep is live existing behaviour, not a new hidden tool. Visible hitIndices fetched full stack then kept only first ID.

Shipping ONLY original edge-paint-select.hitIndices call policy: Visible EDGE requests existing main pickHits with through:false,firstOnly:true. Through and Face retain EXACT original call/options (no new flag). Existing ID uniqueness/filtering/first-selection, depth/FRONT logic and entire gesture/paint/history/selection/raycast owners unchanged. Vertex fallback unchanged. No new event listeners, gesture thresholds, UI, projection/ranking/occlusion algorithm, topology/cache/body/cage/UV/transform change. Main/shared picker remain accepted1144; original Pencil gate is byte-exact accepted1144 (SHA-25625ff2840401dd5b33c8bd66a8b3f9972d4a743bf4dd86f8f4bfcb37bafc93ce8), NOT the rejected bounds experiment.

Matched scripts/benchmark-edge-sweep-1145.mjs -> docs/performance-edge-sweep-1145.json PASS all5 rows. Actual hitIndices source (old frozen tests/fixtures/performance/edge-paint-hit-1144.mjs) + SAME native bridge/accepted1144 picker/body/proxies in both owners.25 warmups,9 alternating paired samples; includes complete ID filtering/projection/clipping/ranking/real body rays.1024-face1.502->0.504ms (2.98x),4096-face10.658->3.246ms (3.28x),16384-face94.569->16.308ms (5.80x); body rays7/17/41 ->1. IDs exact; background/Through controls pass<=20% regression gate. Largest>=1.2x met. Warm EDGE SELECTION SAMPLE only, excludes gesture dispatch, selection mutation/rebuild/controllers/GPU/native delivery. No UV brush, full stroke, first-tap, finger-navigation/capacity or WASM speed claim.

Initial sampler variant passed firstOnly:false on Through/Face as well; its Through CPU control failed<=20%. Keep original report docs/performance-edge-sweep-trial-1145.json as rejected, no samples/gates changed. Final branches preserve old Through/Face options exactly and request firstOnly solely for Visible Edge. Three shipping regressions execute actual old/new sampler and main bridge, IDs/ray counts/Through/misses/live camera refresh, ACTUAL Pencil Edge pending->paint->release and no orbit/history/source changes, Face FRONT/Through without Edge flag, and rejected navigation code absence. New tests do not reimplement sampler actions. Existing floating-edge/deferred-orbit/concave/Paint/DRAG checks remain active.

REJECTED Pencil navigation bounds experiment: audit found original gate builds temporary geometry for mesh/background classification. Conservative fresh bounds guard achieved large miss gains but final100K model-hit control30.945->37.210ms (+20.25%) failed<=20% limit. Do NOT ship/reintroduce based on miss-only wins. Runtime gate fully restored. All trial/harness/phase raw data archived docs/performance-pencil-background-rejected-1145.json. Frozen full rejected gate tests/fixtures/performance/pencil-bounds-rejected-1145.js is TEST-ONLY; five clearly named rejected-experiment checks preserve correctness/Float32 bounds/invalid-data/history/gesture evidence, not native or shipping acceptance. Test helper pencil-selection-runtime gains optional gateSource injection for this historical fixture; default ALL existing tests still load real unchanged runtime. Original classifier frozen separately for reproducible benchmarks. scripts/benchmark-pencil-background-1145.mjs explicitly benchmarks rejected fixture, writes rerun report, never overwrites archived decisions.

Harness lesson: initial vm-global-proxy timing disproportionately charged new Number/Array loops while geometry methods ran native. Controlled exact-source vm/native audit and raw FAIL results remain in archive. Final comparison uses native-compiled exact source functions with injected state for BOTH owners; classifier correctness also compared with isolated VM. Gates stayed fixed. Subsequent native unconditional validation and lazy Box3 candidates failed surface controls; scalar min/max final also failed100K hit by~0.25 percentage points. Phase audit identified extra prefix cost/geometry variance; no threshold relaxation or retry-to-green. Do not infer background/finger gesture lag solved. New clean sampler is separate accepted-owner reuse after rejecting this line.

Release1145 markers/Edge paint pin and canonical release-version -> Face workflow -> drawer/opt-in comparison closure refreshed. Main/picker1144, original Pencil gate1100, gizmo1142, Paint1137, radial CSS/helper1135, mesh aliases1140, cage930 and EXACT main.addCage1137/1139, Multi0.36.1.0 and all modelling/frozen sources retained. No new UI/diagnostic. Full validation/publication proof follows; .1145 native sweep responsiveness pending.

DEVICE1145: Pencil sweep across several unselected Edges adds the intended visible edges without orbit stealing contact; release/cancel then navigation remain usable. If using explicit Through selection, it still includes rear edges; Visible must retain concave front targeting. Face DRAG -> tap puck -> gizmo and Move/UndoRedo smoke. No new Pencil background-navigation speed test or UV-brush change ships. Next follow native result, then profile actual remaining controller/rebuild cost; bounds classifier experiment remains rejected until model-hit no-regression gates can be met.

---

# .1144 — reduce temporary allocations in original Edge projection; .1143 protected PASS — 11 November 2026

FINAL .1144 validation/publication VERIFIED: full local3,407/3,407 PASS,0 failures/cancelled/skips (333.523s); focused43/43 PASS; all6 matched complete warm-picker benchmark rows PASS. Rejected finite/frozen-table-only first trial retained FAIL; final invocation-local scratch candidate is the only shipped change. Runtime379251cd198d55441e5cff7cf5acd46fb1c16396, tested tree02c6502583c90852030c1c08099ed0aed132ae5c. Pages43014493676 build/deploy SUCCESS. All20 checked cache-busted live URLs byte-match source, including main/helper/loader closure1144, both benchmark reports and retained gizmo1142/Edge paint1141, mesh aliases1140, cage/Multi/Paint/radial/Through owners. See docs/publication-1144.json. Hosted Topology43014495229 / job130502058201 still in progress at proof; no hosted PASS claimed. Build complete/live/ready for same-model first/repeated Edge taps, concave targeting after navigation and accepted Face DRAG -> gizmo smoke. .1143 user PASS protected; .1144 native responsiveness pending. Final proof changes documentation only, retaining validated runtime bytes.

Validation .1144 checkpoint: focused43/43 PASS including allocation/parity, accepted first-visible/concave/exact convex/tool picking, Face native bridge, .1142 puck, .1139 cage and release contract. Matched complete warm picker benchmark all6 rows PASS; rejected first trial retained FAIL. Syntax/diff clean; full suite running. Prior .1143 hosted Topology43011579520 now SUCCESS.

User “Perfect! PASS /nextbuild” accepts .1143 Edge picking/responsiveness. Protect exact accepted first-visible policy, concave targeting, multi-edge selection and .1142 Face DRAG -> puck -> gizmo. Audit mainaa593ca76f5f7f236ce7193b8db4269a7384d6a1/runtime8757cfca, release1143, shared projection/visibility owner and existing benchmark. Remaining picker still creates two endpoint Vector3s and four Vector4s per edge, per-edge clip-plane arrays and finite-test arrays. No fresh cache/BVH/event owner needed.

Only existing edge-screen-picking changes functionally: six invocation-local scratch vectors (two endpoints/four homogeneous clip vectors), reset completely for each proxy; candidate world points/screens remain independently allocated exactly as before. Replace array-based finite checks with the same eight scalar checks; iterate SAME six planes in SAME order using plane index/axis/sign instead of per-edge arrays. All matrix multiplication/interpolation/clipping bounds, near/far policy,12px target, quarter-pixel/depth/index order, body visibility/tolerances, firstOnly/default full stacks/Through unchanged. No retained projections or shared cross-call scratch, source writes, selection/history, listeners, cage/batch/body/UV/topology/transform change. Main source changes only the helper import pin.

Exact accepted .1143 picker frozen TEST-ONLY at tests/fixtures/performance/edge-picker-1143.mjs, SHA-2562d5d8245d577fe384e4d8098467472e7546489d6bfcf16bb9df5bb5a56d7e504. Four new regressions compare first/full/Through results across cameras/transformed parents/repeated live edits, unchanged source, invalid coordinates/projection, zero-length and near/behind/far clipping; execute actual picker with counted Three vector subclasses to prove FOUR clip-vector constructions per invocation rather than per proxy, new scratch each call, and identical output. Independent candidate hit points retain identity under full-stack visibility. Existing .1143 firstOnly, .1141 concave, .954 exact convex/Flip/Pencil and .1062 tools remain active. Initial focused23/23 PASS; full validation follows.

Matched scripts/benchmark-edge-allocation-1144.mjs -> docs/performance-edge-allocation-1144.json PASS all6 rows. SAME accepted firstOnly/Through/full-stack options in BOTH owners; real irregular grids/body/proxies and Three raycasts.25 equal warmups +9 alternating paired samples; includes complete shared projection/clipping/ranking/visibility CPU, excludes setup/counters/rebuild/controller/GPU/native delivery.1024-face1.886->0.749ms (2.52x),4096-face8.223->5.080ms (1.62x),16384-face37.008->20.560ms (1.80x). Largest >=1.2x gate and all <=20% control gates pass. Body raycasts IDENTICAL (single hits1->1, full-stack17->17), so this is additional projection work reduction, not a repeat claim of .1143 raycast savings. Paired current-run numbers cannot be summed with prior-run timings. Warm picker only; no first-tap/full-app/navigation/capacity or WASM claim.

Rejected first trial: scalar finite tests + frozen six-plane table without scratch reuse gave largest34.652->31.119ms (1.114x), below>=1.2x. Exact report retained docs/performance-edge-allocation-trial-1144.json as FAIL/rejected; no gate or sample changed. Final candidate replaces table iteration and reuses invocation-local vectors; same benchmark protocol/gates. Do not ship per-operation/allocation-count-only changes without useful complete measured-stage improvement or infer native acceptance from CPU parity.

Release1144 shell/main/picker keys and canonical release-version -> Face workflow -> drawer/opt-in comparison closure refreshed. Protected gizmo1142, Edge paint1141, Paint1137, radial CSS/helper1135, mesh aliases1140, cage930 and EXACT main.addCage1137/1139, Multi0.36.1.0 and all modelling/frozen sources retained. No new diagnostic/UI. Final checks/publication proof follow.

DEVICE1144: FIRST/repeated taps/add/remove on same dense model remain responsive; concave visible edges still win. Orbit/zoom then select another edge, try Split/Bevel and Undo/Redo. Face DRAG -> tap puck -> gizmo and Paint background tap smoke. .1143 user PASS protected; .1144 native responsiveness pending. Next follow device result and profile remaining actual controller/rebuild/native delivery before another CPU/WASM stage; do not claim general gesture-onset lag solved.

---

# .1143 — stop native Edge pick at first visible hit; .1142 protected PASS — 11 November 2026

FINAL .1143 validation/publication VERIFIED: full local3,403/3,403 PASS,0 failures/cancelled/skips (171.925s); focused43/43 PASS; all6 matched warmed-picker benchmark rows PASS. Initial two-warmup small-case FAIL retained with protocol explanation; no cold/native speedup inferred. Runtime8757cfca86143ab381fc262364d58604d26ac3c5, tested treef88b39236113c59e0d5cef7990df4ada67a8839c. Pages43011578191 build/deploy SUCCESS. All20 checked cache-busted live URLs byte-match source, including main/picker/loaders1143, both benchmark reports, retained gizmo1142 and Edge paint1141, separate mesh aliases1140 and cage/Multi/Paint/radial/Through owners. See docs/publication-1143.json. Hosted Topology43011579520 / job130492224135 still in progress at proof; no hosted PASS claimed. Build complete/live/ready for first/repeated dense Edge taps, concave visibility, multi-edge add/remove and accepted Face DRAG puck smoke. .1142 user PASS protected; .1143 native first-tap/responsiveness pending. Final proof changes documentation only, retaining validated runtime bytes.

Validation .1143 checkpoint: focused43/43 PASS (new/accepted Edge picking and tool delegation, Face native hit-stack, .1142 puck, .1139 cage and release contracts). Matched warm picker benchmark all6 rows PASS with failed two-warmup trial retained. Full suite running; syntax/diff clean, no runtime changes after measured candidate except cache pins. Prior .1142 hosted Topology43002753942 now SUCCESS.

User .1142 PASS /nextbuild protects Face DRAG -> tap puck -> transform gizmo, as well as .1141 concave selection and .1139 multi-edge responsiveness. Baseline mainb57e44857747ecab666e008412166f5f4888d5e2/runtime10a83e6a, release1142. Audit current native picker/main bridge/Pencil gate/component toggle/tool delegation and existing performance owners. Normal pickKind consumes only hits[0], but shared picker raycasts all12px candidates before ranking. This is a scoped redundant-work opportunity, not a diagnosed cause of general orbit/Object Browser lag.

Only shared edge-screen-picking and main single-hit caller change functionally. Project/clip ALL proxies and rank by the EXACT accepted quarter-pixel proximity/depth/index order, then apply original .1141 closest-edge-point body occlusion in that order. New optional firstOnly flag stops AFTER first accepted visible hit; main.pickKind requests it. Hidden leading candidates are still rejected, hidden-only remains a miss, and the existing body/material/tolerance/loose-scaffold rules remain. Default pickHits returns the complete identical stack; Through bypass and Edge paint's full-hit route unchanged. Face picker ignores the option and retains original hit filtering/order. No cache, spatial acceleration, new picker event owner, listeners, selection/history writes, cage/membership experiment, topology/UV/material or transform changes.

Exact accepted picker frozen TEST-ONLY under tests/fixtures/performance/edge-picker-1142.mjs (SHA-2564bcb0edeea2c1435d0c859ebdfc4eab25000ecf1d609a1ea5e4015bac2942102). New shared fixture uses existing irregular grid + real rendered body/proxy geometries and Three raycasts. Four regressions compare full and first-prefix results across perspective/orthographic/Through/misses, live camera/geometry changes and unchanged source; actual main native single pick makes ONE body raycast while actual pickHits preserves all original calls/results; a closer hidden candidate is skipped and hidden-only safely exhausts. Frozen provenance/runtime exclusion asserted. Existing .954 exact convex fixture/Flip/Pencil and .1062 Split/Bevel/Slide/Offset/Extrude, .1141 occlusion tests remain active. First focused19/19 PASS.

Matched scripts/benchmark-edge-first-hit-1143.mjs -> docs/performance-edge-first-hit-1143.json PASS all6 timing/correctness rows. Complete shared picker CPU includes projection/clipping/ranking and REAL body raycasts; excludes setup/counters/rebuild/controller/selection mutation/GPU/native delivery.25 equal warmups +9 alternating paired samples.1024-face hit1.525->0.896ms (1.70x),4096-face9.581->4.472ms (2.14x),16384-face73.065->19.173ms (3.81x); body calls7/17/41 ->1. Background/Through/default full-stack controls pass <=20% regression gate; full stacks unchanged. Largest gain gate >=1.2x met. This is warm picker CPU only, NOT whole tap/viewport/navigation/capacity or WASM benefit. Native first-tap/through/concave/multi-edge benefit remains pending.

Initial TWO-warmup trial failed small-hit <=20% gate:2.431->2.945ms while candidate samples fell from~3.0 to~0.8ms by final samples. Keep exact failed report in docs/performance-edge-first-hit-trial-1143.json; no deletion or relabelling as PASS. Revised equal25-warmup protocol stabilizes the measured warm stage; gates unchanged and script records why. Do not infer cold-start improvement or hide the failed small case. Runtime bytes unchanged between trials except subsequent cache pins. Native acceptance is separate; do not repeat .1138's CPU-only acceptance mistake.

Release1143 markers/main/picker pins and canonical release-version -> Face workflow -> drawer/opt-in comparison closure refreshed. Gizmo1142, Edge paint1141, Paint1137, radial CSS/helper1135, two mesh identities1140, cage930 and EXACT main.addCage1137/1139, Multi0.36.1.0, modelling/frozen files retained. No new UI/diagnostic. Final regression/publication proof follows.

DEVICE1143: load same dense model and compare FIRST and repeated Edge taps/add/remove; concave visible edges must still win and hidden edges never steal taps. Try Split/Bevel and Undo/Redo; default Visible/explicit Through painting if used; Face DRAG -> puck -> gizmo stays accepted. Navigation/Paint quick smoke. Next follow native result, then profile remaining actual rebuild/controller or gesture-onset cost before another CPU/WASM stage; do not extrapolate picker-only numbers.

---

# .1142 — Face DRAG puck opens transform gizmo; .1141 protected PASS — 11 November 2026

FINAL .1142 validation/publication VERIFIED: full local3,399/3,399 PASS,0 failures/cancelled/skips (147.999s); focused33/33 PASS; syntax/diff clean. Runtime10a83e6a16c08ad27cdc7a91743703b75dd2d1a4, tested treea6be0a9e4ff080cf37d6e62a44ab2780287cefe9. Pages43002753452 build/deploy SUCCESS. All18 checked cache-busted live URLs byte-match tested source, including gizmo1142 and release loader closure, unchanged gesture helper1130, accepted main/Edge paint/picker1141, mesh aliases1140, cage/Multi/Paint/radial/Through owners. See docs/publication-1142.json. Hosted Topology43002753942 / job130462649442 still in progress at proof; no hosted PASS claimed. Build complete/live/ready for Face DRAG -> TAP puck -> full gizmo, Move/UndoRedo and drag/cancel smoke. .1141 concave selection PASS protected; .1142 native puck/gizmo acceptance pending. Final proof changes documentation only, retaining validated runtime bytes.

Validation .1142 checkpoint: focused33/33 PASS including actual DRAG-puck callback/controller, Face FRONT/DRAG/Lasso, accepted1141 Edge visibility,1139 cage,1137 Paint and reviewed loader contracts. Syntax/diff clean. Full local confirmation running; no full .1142 result claimed yet.

User says “PASS BUT” for .1141: protect accepted concave-edge targeting and existing multi-edge responsiveness. Separate requested correction: Face DRAG selection -> click ready puck must leave DRAG and open the GIZMO, not the Face radial tools. Supersedes .1130's tools-menu destination only. Baseline main0bf57b40707f8907c4441673b133e32c1520ffef/runtimea8d2a436, release1141, live publication and all3399 local checks/hosted regression accepted. Audit original selection-input-controls, edge-paint-select stroke completion, drag-selection-puck and total-gizmo callback/state/sync; no duplicate owner needed.

One functional change in the existing total-gizmo bindDragSelectionPuck onFinish: setHubState transform instead of tools, then original frame sync. Retain the original tap-only finish helper, movement/cancellation/capture/stale-anchor gates, DRAG disable owner and selection key. No new event listeners, selection changes, geometry/history or transform engine. Original axes/planes/rings/Move/Scale/Rotate become visible for selected faces; radial remains accessible from existing corner shortcut. Dragging or cancelling the ready puck still does not exit DRAG. After subtracting every selected face, tap exits DRAG and the gizmo stays hidden because no transform target exists; no empty Face-tools fallback opens.

Updated existing .1130 integration expectations for the explicitly requested destination; replace its hand-written callback imitation with extraction/execution of the ACTUAL total-gizmo binding, real selection-input policy and original gesture helper/controller/frame sync. Covers drag then return, cancellation, tap, synchronous preference-change sync, persistent transform state on later frames, unchanged selected IDs, empty-selection keyboard activation and stale-object hiding. Existing additive/subtractive stroke, source/history, FRONT/Through/Lasso and cancellation checks retained. Targeted17/17 PASS. Full regression and publication proof follow. No native Safari pointer or rendered-gizmo PASS inferred from Node tests.

Release1142 markers, total-gizmo shell pin and canonical release-version -> Face workflow -> drawer / opt-in comparison cache closure refreshed. Unchanged drag-selection-puck remains1130; accepted main/Edge paint/picker remain1141, separate mesh aliases1140, Paint1137, radial CSS/helper1135, protected Multi0.36.1.0 and all topology/frozen files retained. No performance or menu-layout changes.

DEVICE1142: Face DRAG add several faces -> release shows puck only -> TAP puck opens full transform gizmo and turns DRAG off, no radial. Move selected faces and Undo/Redo. Re-enter DRAG, subtract faces; moving/cancelling puck keeps DRAG active. Existing corner shortcut still opens Face radial. Concave-edge selection .1141 PASS remains protected. Next follow device result, then resume measured performance work without redoing accepted selection/UI owners.

---

# .1141 — surface-visible concave Edge picking; .1140 user PASS — 11 November 2026

FINAL .1141 validation/publication VERIFIED: full corrected local suite3,399/3,399 PASS,0 failures/cancelled/skips (304.383s); focused36/36, corrected Face/bridge17/17 and strengthened picker5/5 PASS. Initial .494 spelling-only failure is resolved; no assertions dropped. Runtime a8d2a4362a5179e2aa1b98bccad15f9c9849a874, tested tree17e5adb2dee8bc3d1f13a8987d869a1dcec9634f. Pages43000370589 build/deploy SUCCESS. All17 checked cache-busted live URLs byte-match source, including repaired picker/Edge paint/main/loader closure, both unchanged .1140 mesh aliases and retained cage/Multi/Paint/gizmo/radial/Through owners. See docs/publication-1141.json. Hosted Topology43000370358 / job130454708478 subsequently completed SUCCESS, including npm test; prior pending status is superseded. Build complete/live/ready for DEVICE1141 same-model concave targeting, multi-edge responsiveness, tools/UndoRedo and navigation. .1140 user PASS protected; newly repaired concave targeting remains native-pending. This final proof changes continuity documents only, retaining validated runtime bytes.

Validation checkpoint .1141: initial full run3,398/3,399 (one stale .494 exact two-argument signature assertion, not a behavioural failure). Updated that assertion to the optional policy signature; all original Face hit-stack/diagnostic behaviour tests remain. Corrected Face/bridge/new-picker17/17 PASS; strengthened real L-section test executes original History Undo/Redo, new5/5 PASS. Runtime bytes unchanged after the initial full run. Full corrected confirmation running; do not claim a completed full green run yet. Prior .1140 hosted Topology42964789178 is now SUCCESS. No unresolved behaviour failure from local checks; native concave-targeting acceptance still pending.

User reports “1140 PASS” with a separate concave Edge targeting defect: rear/through edges steal taps from the intended visible recessed edge. Protect .1140 body packing, .1139 multi-edge responsiveness, accepted Paint/radial/navigation/history behaviour; do not treat this report as concave-picking acceptance. Baseline main 5eee15f23094daf2da12d19233a91d7b9477fdf6 / runtime e9becf7594873b9829e0a34dd02865ed65542242, release1140. Audit original .954 edge-screen-picking, main native bridge, Pencil gate, component toggle, Edge paint and .1062 tool delegation. The shared picker has not changed since .954: it ranks all projected lines within12 CSS pixels without testing body occlusion. This reproduces the reported failure class; exact user model/native event reproduction is unavailable. Do not attribute it to .1140 body packing, which retains exact positions/normals/ray hits.

Repair ONLY existing picker and its original bridge/Edge paint wiring. Candidates keep original homogeneous clipping, perspective-correct closest world point,12px target and quarter-pixel/depth tie ranking. Before accepting a candidate, raycast the current visible body at the nearest point ON THE EDGE, with far distance just before that point (scale-relative tolerance). Testing at the offset contact would incorrectly reject a visible recessed edge beside a near rim. Hidden parent bodies, face pickers and selection overlays do not occlude. Loose scaffolds with no body remain pickable. No cached geometry/visibility results; current transformed proxies/body are read on every call. Explicit Through Edge painting passes an optional through flag through existing pickHits bridge and bypasses visibility; ordinary taps/tools/Visible painting reject hidden edges, including when no visible edge remains. Face FRONT/DRAG policy unchanged.

Five new real-Three/actual-bridge regressions cover closer hidden-edge theft versus recessed visible line, three model scales and perspective/orthographic cameras, near-rim offset contact, hidden bodies/proxies/overlays, hidden-only miss, transformed parents, loose scaffolds, closed L-section concave edge and current-coordinate/rebuild refresh, source immutability, original History Undo/Redo with freshly rebuilt body resources, and actual Edge paint Visible/Through switching. Existing .954 exact supplied OBJ/Flip/selection/Pencil tests and .1062 Split/Bevel/Extrude/Slide/Offset tests remain active. Focused36/36 PASS including accepted .1139 cage, .1140 packing, .1137 Paint and release contracts. Full suite/publication follow. Native Safari/iPad targeting and responsiveness remain DEVICE1141 pending; no full-app performance claim.

Protected main.addCage EXACT .1137/.1139, body geometry .1140, listeners/gesture timers, topology/cleanup/UV/history, Paint1137, radial/gizmo1135, Multi0.36.1.0 and frozen betas untouched. Main changes are picker import, optional hit-policy forwarding and bridge signature only. Release1141 markers/main/Edge paint and picker pins refreshed, plus canonical release-version -> Face workflow -> drawer and opt-in comparison cache closure. Mesh core/importer aliases stay separately at .1140; do not collapse their constructors. Reviewed asset references/hashes updated only for changed owners and their loading closure.

DEVICE1141: SAME concave model -> tap inside/recessed edges from several angles and zoom levels; rear edges must not steal Visible taps. Add/remove several edges remains quick; try Split or Bevel on intended edge and Undo/Redo. If using Edge paint selection, Visible versus explicit Through still differs. Finger orbit/pan/pinch and locked Paint background-tap radial smoke. Next follow device result before another performance/WASM build; profile remaining actual rebuild/controller cost after this targeting gate. Build validation/publication status below.

---

# .1140 — body-buffer packing; .1139 multi-edge PASS protected — 11 November 2026

Publication .1140 VERIFIED: runtime e9becf7594873b9829e0a34dd02865ed65542242, tested tree2fe9048f05bf6e72337b38a534bad38d2ab85c7e; Pages42964788923 SUCCESS. All19 cache-busted live URLs (including BOTH mesh aliases, unchanged main/cage/Multi/Paint/radial/topology owners) byte-match tested source. Full3,394/3,394, focused27/27 and body benchmark3/3 PASS. Hosted Topology42964789178 still in progress at proof; no hosted PASS claimed. See docs/publication-1140.json. Build complete/live/ready for testing. Native1140 overall responsiveness pending; .1139 selection user PASS protected.

Validation .1140 FINAL: full3,394/3,394 PASS (0 failures/skips), focused27/27 PASS; matched body benchmark all3 timing/correctness rows PASS. Syntax/diff clean. No runtime changes after benchmark. Previous .1139 hosted Topology42960221112 now SUCCESS; .1139 native multi-edge PASS protected. Publication proof follows; native .1140 overall responsiveness is not established by Node stage timings.

User confirms “selecting multiple edges is much quicker in this build :) /nextbuild”. Record .1139 as protected native multi-edge PASS, superseding previous pending comparison notes. .1138 remains rejected. Audit current main f21befb05a2bb14874f666471ba00c05b0e1af72 (tree f7c703d9ce1f4c74ecfd604fa216e55475e82c78), release1139, loader graph, existing benchmark and original geometry/selection/batch owners. Current addCage remains EXACT .1137/.1139; no Set-selection experiment, overlay, picking, listener, topology, history or radial/Paint changes.

First trial skipped unchanged Vertex marker matrix writes using per-batch snapshots. Real updateScreenSpaceSelection CPU benchmark (camera-distance scaling included) failed its >=1.2x stationary target: 4,225 markers 2.724->2.567ms (1.061x); moving 2.770->2.843ms. Candidate entirely reverted; no marker cache ships. Do not reintroduce on upload-count-only evidence or call this native speedup.

Shipping only allocation/packing inside the EXISTING EditableMesh.triangulatedGeometry owner: count fan triangles, allocate one exact Float32 position buffer, write original face[0]/face[i]/face[i+1] order directly and retain original computeVertexNormals. No new triangulation/modelling kernel, indexing/welding, normals algorithm, geometry cache, selection state, topology/UV/material change or source mutation. Independent geometry on every call and original disposal semantics retained. Byte-exact positions/normals, triangle order/winding and actual ray-hit parity tested, plus empty/loose/degenerate polygons, coordinate/face edits and independent resources.

Matched scripts/benchmark-body-packing-1140.mjs -> docs/performance-body-packing-1140.json PASS (2 warmups,9 alternating paired samples, actual allocation+packing+Three normals). 100,000 triangles body construction23.638->9.331ms (2.533x), identical buffers. Other10k/50k controls pass no-regression gate. This is BODY construction CPU only: excludes cage/selected-edge overlays/controllers/render/GPU/native event delivery and does not establish whole-selection/navigation, safe capacity or WASM benefit. Native .1140 remains pending. Existing .1139 selection PASS stays protected.

Cache audit: mesh had both .12 core and .21.2 importer identities plus unversioned imports through shell map. Preserve those TWO identities: shell import map routes unversioned and legacy .12 to mesh.js?v=0.12.1140; legacy .21.2 to mesh.js?v=0.21.2.1140. Do not collapse importer/core constructors. Parent modules remain byte-identical; refreshed shell/main key and standard release-version -> Face workflow -> drawer/comparison closure. New map test covers every current direct mesh import and aliases; reviewed target hashes updated only for changed bytes. Paint1137, radial/gizmo1135, Multi0.36.1.0, geometry tools and frozen betas retained.

DEVICE1140: same model multi-edge add/remove stays responsive; Vertex/Face selection and Move with Undo/Redo; imported textured model appearance, navigation and Save/Open smoke. Existing Paint tap/radial workflow remains. No new UI or extra performance-monitor panel. Next profile actual remaining full controller/rebuild/native cost before choosing another CPU/WASM change; do not extrapolate body-only timings. Focused27/27 PASS; full suite/publication follow below.

---

# .1139 — reject .1138 native performance result; restore .1137 cage — 11 November 2026

Publication .1139 VERIFIED: runtime f3f07506c53f72f40a64b1ff63fddee3b595b444, tested tree 38b15cdceb165da2efa9180b519ec7167dc3976c; Pages42960220419 SUCCESS; all16 cache-busted live files byte-match source. Full3,390/3,390 and focused31/31 PASS. Hosted Topology42960221112 still in progress at proof; no hosted PASS claimed. See docs/publication-1139.json. Build live and ready for same-model multi-edge comparison. Native responsiveness remains pending, root cause unconfirmed; .1138 user FAIL recorded, prior accepted Paint/radial behaviour protected.

Validation .1139: full suite 3,390/3,390 PASS (0 failures/skips), focused release/cage/Paint 31/31 PASS; syntax and diff checks clean. Exact .1137 cage rollback verified, real selected-edge highlight geometry/disposal exercised. Native multi-edge responsiveness remains pending same-model device comparison.

User .1138 FAIL: “Multi edge selection seems very slow now.” Treat this as a native acceptance failure; do NOT protect .1138 or continue the selection-set optimisation on the strength of Node timings. Audit current main3ebbdfa71407b6aa141460de5c33287664ea9055/runtimeb6da7f20, markers/pins and actual multi-edge/cage/overlay paths. Revert ONLY addCage to the EXACT frozen .1137 implementation (verified byte-for-byte). Main background-tap Paint .1137, interruption recovery .1136, accepted radial .1135 and all topology/picking/listener/Multi1.0 owners remain. This rollback is for controlled same-model comparison, NOT proof the native slowness root cause is fixed. .1137 is the previous accepted build, not a demonstrated fast native multi-edge baseline.

The .1138 benchmark explicitly excluded real selected-edge CylinderGeometry overlays, real axis styling, other render/controller hooks and GPU. It established CPU membership lookup improvement in a partial harness, but did not validate the complete user multi-selection interaction. Exact .1138 addCage retained ONLY under tests/fixtures/performance/cage-selection-1138.js; no runtime import. Historical optimisation tests now explicitly instantiate this frozen UNShipped candidate, preserving all old correctness/operation checks without pretending the candidate is current runtime. Historical .1138 benchmark script freezes candidate too, and reports separate cpuResult versus nativeAcceptance FAIL / shippingDecision REJECTED / overall REJECTED. Original timing rows remain untouched. Publication1138 metadata updated to native FAIL; no retroactive CPU or native PASS assertion.

Two corrective regressions assert current addCage exactly equals .1137 and never loads experiment; exercise REAL original selected-edge overlay geometry, axis material, centre/scale metadata/order and disposal. Existing indexed raycast/material/crease/loop/batch tests retained. First focused22/22 PASS. No new performance optimisation, diagnostic UI, topology change or listener removal is bundled with rollback. Future profiling must include actual incremental multi-edge selection/rebuild/highlight/controller costs and native evidence before another speed claim. Request same-model .1139 comparison; if still slow, determine whether adding edges or transforming an existing selection is slow and obtain relevant model/performance trace. Do not infer cause solely from one Node stage.

Release .1139 markers/main key and canonical release-version -> Face workflow -> drawer/opt-in comparison refreshed. Reviewed asset hashes for exact changed owners only; Paint1137 and radial/gizmo1135/Multi0.36.1.0 pins retained. Final full checks/publication proof follow below. Device .1139: repeat SAME multi-edge selection on SAME model, compare .1138; selection/highlights/UndoRedo and navigation smoke; keep Paint tap/radial behaviour. .1138 stays FAIL; .1139 native outcome pending. No native repair or speedup claimed until user confirms.

---

# .1138 — one membership snapshot per dense component cage rebuild — 11 November 2026

User authorizes /nextbuild following recommendation to return to measured large-mesh performance. Audit current main376bf45a933ecb361ec6589176cda89eab0bcf2b, runtimef64e59f6, release1137, current script pins, existing .1097/.1116 benchmarks, actual main cage/body/selection owners and Multi render observer. .1137 user PASS (background-tap locked Paint loop), .1136 interruption recovery, .1135 packed grey-ring radials and all prior modelling/selection PASSes protected. No more menu redesign or diagnostic UI by default.

Initial profile: body triangulation much smaller than cage/proxy reconstruction. Trial face-picker material sharing and direct typed positions did not consistently meet a useful largest-fixture whole-build gain; neither candidate ships. Follow-up with REAL dense Edge/Vertex selections found original selectionHas -> selectionIndices clones and scans selection for every corresponding proxy. Existing group benchmark used a false selection stub and omitted this case; extend same harness to execute original selection helpers and supply real component selections. One runtime change, only main.addCage: snapshot selected type and a local Set from original selectionIndices ONCE for Edge/Vertex; use membership tests in original edge/vertex loops. No retained cache/invalidation, reordering, topology or new modelling kernel. Generic selectionIndices/selectionHas unchanged. Other selection types do not materialize an array. Original node types, geometry, proxy IDs, selected materials/orders, loops/creases, batches, visibility, Multi save/history observers, disposal, overlays and all gesture/listener owners retained.

Freeze exact .1137 addCage in tests/fixtures/performance/cage-selection-1137.js. New four regressions compare full proxy/batch positions/order/selected flags/visibility and identical save/history clone counts across all modes, unusual/duplicate/index-fallback selections, authored crease, fresh in-place and replaced selection/mode changes in same owner, group/hidden/solo. Count actual selectionIndices calls/entries separately. Existing .810/.851/.930 geometry/raycast/style/instance disposal assertions retained; fixture now supplies actual selection.indices matching its pre-existing selected IDs rather than only a selectionHas stub. Test harness isolates mesh/selection inputs and restores clone instrumentation on disposal; initial shared-input fixture coupled counters across A/B instances, corrected without weakening parity assertions.

Matched benchmark scripts/benchmark-cage-selection-1138.mjs -> docs/performance-cage-selection-1138.json PASS. Original production functions in Node VM, body-add Multi observer + cage/proxy/batch construction and Face pickers. Three warmups/nine alternating paired samples, correctness and operation counts untimed. Setup/disposal, browser/GPU/native events, other scene hooks, real axis styling and selected-edge OVERLAY GEOMETRY excluded by existing neutral/no-op harness; do NOT call this whole render/preview, general orbit/Object Browser, safe mesh capacity or WASM speedup. No user model/geometry committed. Dense1024-face Vertex99.96->38.09ms (2.62x), Edge183.40->35.23ms (5.21x);4096-face Vertex658.48->156.00ms (4.22x), Edge2081.89->158.40ms (13.14x). For4096 faces,4225 Vertex/8320 Edge selection-array materializations become ONE per reconstruction (75% selected). Unselected Vertex/Face/Object controls pass <=15% regression gate; their timing variation is not claimed as dense-selection improvement. All dense cases exceed1.2x measured-stage gate; exact signatures and unchanged source mesh pass. Native benefit pending. No extra timing counters or monitor added to runtime.

Focused new/existing cage checks15/15 PASS. Final full suite, loader contracts and publication proof follow below. Release1138 markers/main pin and canonical release-version -> Face workflow -> drawer/opt-in comparison refreshed; reviewed hashes only for changed owners. Paint1137, radial/gizmo/compact1135, helper1134, geometry/cut/picking and Multi0.36.1.0 sources/pins retained. No visual redesign/browser visual gate needed; cloud WebGL remains unavailable as previously recorded. Device1138: same dense model, select many Edge/Vertex components, transform/rebuild response; change selection and switch modes (fresh highlights); Cancel and Undo/Redo, navigation and original concave picking/cleanup smoke if convenient. .1137 Paint tap loop remains accepted. Next profile remaining ACTUAL render/overlay/controller or gesture-onset cost before choosing another optimization/WASM stage; this specific array-copy hotspot needs no WASM.

Previous .1137 hosted Topology42947844360 is now SUCCESS, superseding its older pending publication proof; user .1137 PASS remains protected.

Initial full run3,387/3,388: sole failure was the legacy .809 cage fixture lacking selectionIndices after the owner began using the original reader directly. Fixture now executes that real helper and supplies the same pre-existing selected ID2; edge-enumeration/style/geometry assertions retained. Corrected nearby cage/performance checks32/32 PASS; full rerun in progress. Runtime source unchanged by this correction.

Validation .1138 FINAL: full suite3,388/3,388 PASS (0 failures/skips; node --test --test-concurrency=4 tests/*.test.mjs), focused release/cage/Paint36/36 and corrected legacy-cage32/32 PASS. Benchmark all7 rows correctness/operations/timing PASS; exact frozen .1137 function provenance verified against main376bf45a. Syntax and diff clean. Initial legacy fixture-only failure is resolved with original assertions retained. No runtime changes after matched benchmark beyond release loading graph. Publication proof follows below; native large-selection benefit pending device result.

Publication .1138 VERIFIED: runtimeb6da7f2085983782166de1ce6336c1800b4d0f6e, tested tree02f7ab356e7834f2e1abe2d519153fba9e5640a7. Pages42951845471 SUCCESS. All16 cache-busted live markers/shell/main/loaders/benchmark/protected Paint/radial/Multi/topology files byte-match tested source. Main1138 and retained Paint1137/gizmo1135/Multi0.36.1.0 pins explicitly verified from repository. See docs/publication-1138.json and matched performance report. Full final3,388/3,388 PASS (0 failures/skips), focused36/36 plus corrected legacy32/32, benchmark all7 correctness/operation/timing rows PASS. Hosted Topology42951845732 in progress at proof; no hosted PASS claimed. Build .1138 complete/live/ready for same-model dense Edge/Vertex selection checks. CPU harness excludes selected-edge overlay geometry/GPU/other scene work; native improvement pending, no general orbit/capacity/WASM claim. .1137 user PASS protected.

---

# .1137 user PASS; next recommendation: measured large-mesh performance — 11 November 2026

User confirms .1137 PASS. Protect background-tap Paint radial reopening, repeated tap/paint/hide loop, persistent locked Paint session and existing navigation/Undo/Redo/Done behaviour. Together with .1135/.1136 PASSes, the packed grey-ring menus, relative movement and interruption recovery are accepted. Runtime stays .1137; this is documentation only, not a new build or a performance claim.

User asks what is next, without requesting another /nextbuild yet. Recommend returning to large-mesh performance, beginning with remaining dense preview/rebuild/controller cost using existing benchmark and profiling owners. General gesture-onset/Object Browser lag was never claimed solved by cut-specific .1122-.1132 gains. Audit current main, benchmark same fixture before/after, choose one confirmed expensive owner and preserve exact topology, metadata, selection/history and listener behaviour. Ship a performance change only with measured benefit and correctness gates; WASM is a candidate for a proven CPU hotspot, not an assumed fix for browser memory or every interaction delay. Do not add another menu redesign or diagnostic UI as the default next task. Await user direction /nextbuild for implementation.

---

# .1137 — tap background to reopen Paint tools; .1136 protected PASS — 11 November 2026

User .1136 PASS protected, alongside .1135 packed grey-ring UI and original locked Paint workflow. User explicitly replaces Paint background LONG PRESS with a simple background click/tap: select tool -> paint hides radial -> background tap restores radial -> keep painting, remain in Paint until Done (existing explicit bottom-mode exits retained). Audit baseline main8a5064f34a442aee0584421ca7c032e07da701c1, runtime7dad7694, release1136; original main window-capture background owner, Pencil semantic gate, Paint surface/tool/session owners and .965/.1094 tests inspected. Do not add parallel raw click or pointer listeners.

Reuse main beginBackgroundTap/window-capture pointerup. While Paint owns the session, track a background-only candidate with original8px movement/secondary-contact cancellation plus Paint API/session generation, mesh and object/mode context. On stationary release, revalidate same session/context and original Paint.isBackgroundPoint then call original Paint.showTools. Never clear/invert selection, exit Paint, switch tool, capture pointer or push history. Actual Paint surface stroke owner still hides the radial on accepted paint contact and ignores empty background. Hint now says Tap empty background for tools. Small read-only sessionKey getter uses original opening generation to reject a tap spanning Done/reopen or history restoration.

Paint no longer arms the500ms hold timer; a stationary longer press can still open on release. Non-Paint tap-clear/500ms hold-invert and tool background exits retain original owners/timing. Paint completion always returns before modelling/tool exit paths, including when its session ended mid-contact. Cancelled/moved/multitouch/blurred contacts do not reopen tools. Original semantic Pencil background notification yields while Paint is active: raw window-capture completion remains sole owner and works regardless of semantic notification order. Paint lock, active object, channels, tool choice, UV/material pixels and Undo/Redo ownership retained. .1136 ring capture-loss recovery, .1135 layout/artwork/hit areas, FRONT/DRAG, geometry and Multi0.36.1.0 untouched.

Four new owner tests cover Pencil/mouse/finger quick release, no timer dependency, repeated/duplicate releases,15 refusal cases (navigation including drag-return, cancellation, secondary/non-primary, surface/blocked input, stale session/context/mesh, blur/right click), actual Paint UI two moving strokes -> main background tap -> original radial twice -> Done/reopen guard, and actual Pencil semantic listener before/after release without duplicate tools. Background taps add no history; only two strokes do. Historical .965 Paint hold expectation is explicitly superseded by user request; same move/secondary/surface/closed gates and selection assertions preserved. Nearby main background/locked-Paint tests33/33 PASS. Node real UI/paint/raycast owners with controlled DOM/events do not establish native Safari pointer delivery; full suite/publication proof follows below.

Release1137 markers and both main/viewport-paint shell pins refreshed; canonical release-version -> Face workflow -> drawer and opt-in comparison updated. Reviewed hashes only for changed sources/cache graph. Accepted radial styles/gizmo/compact/decorator/gesture and all modelling kernel pins remain. No browser visual check required for unchanged layout; native simple-tap workflow is the user gate. Device1137: select Brush/Smudge, paint, tap empty background (no hold), inspect radial, repeat; finger orbit/pan/pinch must not reopen; Undo/Redo while Paint stays active, Done exits. .1136 PASS protected; .1137 awaiting device feedback.

Previous .1136 hosted Topology42929336726 is now SUCCESS; user .1136 PASS is recorded as protected, superseding prior pending proof.

Validation .1137: full local3,384/3,384 PASS (0 failures/skips), focused38/38 PASS (background gesture, Paint lock, actual Paint stroke/radial loop, semantic Pencil ordering and reviewed release contracts). Final JS syntax and diff clean. No geometry, renderer, brush kernel or accepted radial layout changes. Publication proof pending below; native quick-tap feel remains a device check.

Publication .1137 VERIFIED: runtimef64e59f61373970fe106937dbb0ae4c288a2e9cb, tested treee95b44999c788cade45cc61aa7ad0670178c301b. Pages42947844211 SUCCESS. All13 cache-busted live markers/shell/main/Paint/loaders/protected files byte-match tested source; main1137 and Paint1137 pins verified from repository after publication, accepted radial/gizmo1135 and Multi0.36.1.0 retained. See docs/publication-1137.json. Full local3,384/3,384 and focused38/38 PASS. Hosted Topology42947844360 remains in progress at proof; no hosted result claimed. Build .1137 complete/live/ready for background-tap device checks. .1136 user PASS protected; native .1137 quick-tap UX pending user result. No full cloud-WebGL interaction claim.

---

# .1136 — Paint radial drag interruption recovery; .1135 protected PASS — 11 November 2026

User .1135 PASS is protected: all five packed menus, light-grey shaded annular move rings/arrows, independent Paint centre/X actions, unchanged icon/hit-box dimensions and model-relative movement. /nextbuild audit baseline current main c5f2d5812af79fdefc3febcdfbdbdf2682115bd8, runtime72c06e22, shell/live1135, original Paint placement/contact lifecycle, accepted modelling radial-move helper and tests. Next narrow reliability audit found Paint radialDrag has no lostpointercapture/blur/stopped cleanup; unlike accepted modelling owner, pointercancel retained partial drag and a fresh ring contact could replace an unfinished one. Reproduced three production-UI-owner regressions before repair, including stale position-following after capture loss and retained capture through Done/reopen. No native .1135 functional FAIL is inferred from these synthetic interruption cases.

Repair only original viewport-paint ring owner. Begin refuses overlapping contacts and snapshots last completed relative offset/position plus capture owner. End clears drag state BEFORE releasePointerCapture to prevent synchronous lost-capture reentry. Normal pointerup retains completed offset. pointercancel/lostpointercapture/blur/pagehide/stopped restore previous completed offset, release capture and allow existing projected model-following to resume. Existing pagehide persisted handling remains authoritative (cancel uncommitted brush stroke without closing Paint); ordinary exit still closes through original owner. Wrong pointer IDs are ignored. No ring/CSS/placement algorithm changes, new gesture owner or dependency. Painting canvas contact, channel/texture kernels, history, selection, geometry, transforms and .1135 artwork/targets/annulus/pins untouched. Modelling radial helper remains .1134; Multi0.36.1.0 and all earlier PASSes protected.

New three actual Paint-UI tests use generated cube/real camera and original frame/placement/paint owners: capture loss rollback and continued following plus successful fresh stroke; cancelled/blurred/BFCache-persisted gestures restore last COMMITTED offset and ignore second contact; Done during drag clears capture, reopen follows view, fresh completed drag survives synchronous lostpointercapture during intentional release. Menu movement/recovery adds no history entry and keeps controls/Paint active; fresh stroke commits one. Node event/DOM doubles do not establish native browser timing or iPad interruption delivery. Focused recovery/placement/stroke checks7/7 PASS. Final suite/publication proof follows below.

Release .1136 markers and viewport-paint shell key refreshed; canonical release-version -> Face workflow -> drawer and opt-in comparison aligned. Only changed sources/cache graph hashes reviewed. Accepted .1135 radial CSS/compact/decorator/Total Gizmo source and pins retained; no visual redesign. Existing presentation gallery .1135 remains the accepted reference. No new browser visual check needed for unchanged presentation; cloud WebGL remains unavailable as recorded previously.

Device .1136: drag Paint grey ring normally then orbit/pan/zoom; Done/reopen and repeat; paint continuous strokes and Undo/Redo. Optional interruption check only if convenient: leave/return to browser while dragging, then verify ring can be dragged again and follows model. Automated tests cover synthetic cancellation/capture-loss rather than asking user to manufacture raw pointer events. Next continue a scoped owner audit or measured performance work; preserve accepted radial styling. Native .1136 acceptance pending; .1135 PASS protected.

Previous .1135 hosted Topology42926256151 is now SUCCESS, superseding its older pending proof. .1135 native PASS is explicitly supplied by user and protected.

Validation .1136: full local3,380/3,380 PASS (0 failures/skips), focused recovery/placement/stroke7/7 and release/comparison/annulus/recovery25/25 PASS. Three new recovery cases failed against the unchanged .1135 owner before repair. Final syntax and git diff --check clean. Protected .1135 visual owners and accepted modelling radial helper unchanged. Publication proof pending below; native .1136 interruption behaviour remains to be checked on device.

Publication .1136 VERIFIED: runtime7dad7694b2208aeac92d8aec2e447d85da39a520, tested tree7da1bd833e937652e25521bfc3c5dad746791d46. Pages42929335601 SUCCESS. All12 cache-busted live shell/changed/loading/protected files byte-match tested source; main markers and Paint1136 pin verified, accepted Total Gizmo/CSS1135 and Multi0.36.1.0 retained. See docs/publication-1136.json. Full local3,380/3,380 plus focused recovery/stroke/release checks PASS. Hosted Topology42929336726 in progress at proof; no hosted PASS claimed. Build .1136 complete/live/ready for short device checks. .1135 user PASS protected. No new visual acceptance claim needed for unchanged UI; native interruption delivery remains device-specific.

---

# .1135 — sketch-led packed radials and shaded centre drag rings — 11 November 2026

User .1134 PASS is protected (relative menu dragging/following, Paint circular controls, all tool actions). Audit current main c4f73dd9221b2c75f3700c06aeae90bdcef9aa6c and uploaded IMG_8439 sketch; existing final CSS, compact-label decorator, total-gizmo projection, Paint drag owner and original tool-centre actions retained. User explicitly requests staggered tighter organisation and a light grey continuous shaded drag ring with cardinal arrows around the centre in all five modes. Do not restore the separate above-centre move buttons. Centre X closes modelling menus; original Paint centre opens current brush controls.

Same72 modelling and10 Paint targets,40px circular frames/28px glyphs and full captions/tooltips retained. Original primary Extrude12/Bevel3 and tool order remain. Existing label decorator now publishes presentation-only packed XY variables: inner84px (allows centre annulus clearance), outer16-direction staggered envelope +/-134X,+/-140Y with112 diagonal and56 shoulder coordinates; sparse Vertex angles interpolate within the same ordered perimeter. Full normal50x54 rectangular hit areas remain disjoint. Envelope318x334 versus386x390 in dense .1134 modes (~29.5% less bounding area), without smaller icons. Paint uses252px wheel, centre126 and ten explicit staggered offsets; existing48x52 targets retained. Compact uses same packed coordinates at140px bound; original <=400px same-button grid remains, with grouped centre/ring above the mode-specific grid and matching placement bounds. Short panes may need scrolling/available space; no native tiny-pane acceptance inferred.

Each original drag button is now an SVG44px-outer/30px-inner evenodd annulus, shaded light grey with four small arrows. Button and SVG backgrounds are pointer-transparent; ONLY filled annular path receives input. Centre circle56px sits in the transparent hole and retains its original separate event owner; arrows are decorative. This avoids rectangular drag overlays swallowing centre taps. Paint ring delegates to existing begin/move/end radial drag; modelling ring delegates to accepted .1134 per-mode relative-offset helper unchanged. Camera-following, close/reopen offsets, pointer capture/cancellation and transform anchors remain with original owners. No new gesture owner, geometry, selection, history, renderer or modelling kernel. Multi0.36.1.0, FRONT/DRAG/puck, cut/corner and Paint kernels/pins protected.

Refresh .1135 markers and only changed asset/parent keys: final CSS, compact CSS/JS, label decorator -> total-gizmo, viewport-paint, canonical release-version -> Face workflow -> drawer and opt-in comparison. Accepted radial-move helper retains1134 source/pin. Reviewed contract updated for these exact changed sources/loader pins only. Existing pairwise rectangle/compact tests now execute actual packed-position owner, with all72 counts/action identity assertions retained. New annulus tests check all target rectangles clear the44.5px shaded/stroked ring, cardinal muscle-memory positions, original decorator nodes and shared evenodd path/centre actions. Full validation and publication proof follow below; no native Safari/Pencil visual acceptance claimed.

Device .1135: inspect all five packed menus; drag different parts of grey ring, then orbit/pan/zoom (still follows); centre X closes each modelling ring without moving it; Paint centre opens controls, ring drags, Material/brush strokes work; launch Extrude/Bevel and check Undo/Redo. Native acceptance pending. Next follow user PASS/FAIL; .1134 user PASS remains protected except the explicitly superseded spacing/handle design.

Validation .1135: full local3,377/3,377 PASS (0 failures/skips), focused20/20 and final annulus/release/compact13/13 PASS. Syntax and git diff --check clean. Final CSS explicitly overrides the original transform-only SVG visibility rule for the tools drag ring; regression protects this. Browser live app inspection on .1134 established cloud WebGL is disabled (THREE context creation fails), so no full-app cloud gesture/renderer acceptance is claimed. Source-based presentation proof docs/radial-preview-1135.html uses original markup/base/final CSS, artwork and packed-position owner; browser visual review and publication proof pending below. Native .1135 acceptance remains pending; .1134 user PASS protected.

Publication .1135 VERIFIED: runtime72c06e22c4b7e6f3e0d17878933c342b2678aa59, tested treef7c3f061412966b6245eb1b34aa57956359bc9d0. Pages42926256122 SUCCESS. All15 cache-busted live marker/shell/changed/loading/protected/gallery files byte-match tested source; main version marker verified. See docs/publication-1135.json. Browser presentation review inspected Edge/Face/Vertex/Object/Paint using original markup/CSS/artwork/position owner. Actual DOM hit tests at8 annular directions in Edge and Paint hit the annular path; centre hits original Close Edge button / Paint hide-tools control. This verifies browser SVG drawing/hit surfaces, not full app gesture/navigation or native Safari/Pencil acceptance: cloud WebGL disabled as recorded above. Full local3,377/3,377 and final focused checks PASS. Hosted Topology42926256151 still in progress at proof, no hosted result claimed. Build .1135 complete/live/ready for device testing. .1134 user PASS protected; .1135 awaiting user feedback.

---

# .1134 — closer rings and movable radial menus — 11 November 2026

Audit baseline main 3f2de7f32e3d62ef3c3f43c44f131eddecb3569c (.1133). User requests tighter orbits in all modes, circular central Paint controls, an arrow move handle above those controls, then the same drag capability in Vertex/Edge/Face/Object. .1133 native acceptance is NOT inferred. Earlier user .1132/.1131/.1130/.1129 PASSes remain protected.

Authoritative owners retained: final radial-compact.css controls presentation, total-gizmo owns modelling picker projection, viewport-paint owns Paint placement and its existing relative drag offset. All 72 modelling tools and 10 Paint targets, original artwork/actions, primary angular slots (Extrude12/Bevel3), material swatch and centre controls remain. Modelling normal inner radius78 (was80), Face/Edge outer168 (was176), Vertex/Object155 (was160); 50x54 targets with unchanged40px circular frames/28px artwork and two caption lines. Paint268px wheel (was292), centre134/radius106,48x52 targets with unchanged frames/artwork. Compact native coordinates and bounds updated together; extra-narrow retains original same-button grid. Pairwise target checks remain active. Earlier spacing iterations overlapped targets; only the validated final dimensions ship.

Paint centre explicitly56x56 circular, with independent32px four-arrow move button above it. Existing Paint drag/window capture and projected object following remain unchanged. Controls-panel handle retains its original accessible location. New small radial-move helper owns ONLY modelling move-button contacts at window capture, with independent session offsets per mode. Pointerup commits the presentation offset; cancel/lost capture/stale mode restores previous offset. Other pointer IDs are ignored. Tools-only projection adds offset before viewport fitting; transforms stay on selection. Closing/reopening a ring retains its mode offset; camera navigation continues following selection. No geometry, topology, history, selection, navigation or renderer owner changes. Protected Multi0.36.1.0 and accepted topology/FRONT/DRAG/Paint kernels untouched.

Release .1134 markers and changed shell pins refreshed, including compact CSS/JS, final radial CSS, total-gizmo -> radial-move and viewport-paint. Canonical release-version / Face workflow / drawer and opt-in comparison cache graph aligned. Reviewed asset hashes updated only for changed owners/pins. Existing radial/compact coordinate tests updated for explicitly requested dimensions; actual picker/transform routing harness uses original move helper. New tests cover per-mode offsets, model-relative projection, unrelated pointers, cancellation and stale mode. Full validation/publication status follows below; no native Safari/Pencil visual acceptance claimed.

Device .1134: inspect closer Vertex/Edge/Face/Object/Paint rings and captions; drag four-arrow handles, then orbit/pan/zoom to check continued following; close/reopen and change modes; Paint circular centre opens current controls and brush/material strokes still work; launch Extrude/Bevel and check transform anchors plus Undo/Redo. Next follow user PASS/FAIL; .1133 and .1134 visual acceptance remain pending.

Validation .1134: full local 3,374/3,374 PASS (0 failures/skips), focused73/73 PASS; final original-slot restoration and reviewed assets/routing checks41/41 PASS, final CSS/release8/8 PASS; JS syntax and diff clean. Earlier suite runs exposed test-slice initialization assumptions and stale reviewed pins; original bind placement/cache graph were corrected, with no geometry assertion removed. Previous .1133 hosted Topology42901626255 and Pages42901625348 both SUCCESS. Publication verification pending; native iPad visual/Pencil acceptance remains pending.

Publication .1134 VERIFIED: runtime b13848847e5ae0bfc5545e36e7a6c3e1a331707e, tested tree3aa8472065e84620328e61cfac9086abbe6caa35. Pages42917728017 SUCCESS. All13 cache-busted live shell/changed/loading/protected files byte-match tested source (docs/publication-1134.json). Repository main release markers/pins explicitly verified; Multi0.36.1.0 preserved. Hosted Topology42917732567 remains in progress at this proof; no hosted PASS claimed. Full local3,374/3,374 PASS plus final focused checks recorded above. Build .1134 is complete, live and ready for device testing; native visual/Pencil acceptance remains pending.

---

# .1133 — tighter modelling radial orbits; .1132 protected PASS — 11 November 2026

User .1132 PASS is protected. User requests tighter orbit distances without shrinking icon artwork, and explicitly authorizes this build plus the following /nextbuild. Split requested presentation work into modelling rings .1133, then Paint wheel .1134. Audit baseline main6a42d5068dd210bcb46f4e9ad4f10fee2085d4b5 and live .1132, original total-gizmo markup, final radial CSS, compact placement and existing geometry/action tests. Previous .1130 layout dimensions are intentionally superseded only where this request requires closer spacing; accepted selection/DRAG/puck, painted highlight, FRONT, gestures and all modelling/Paint kernels remain protected.

Keep original72 target buttons, full labels, tooltips, glyph artwork,40px frames,28px normal artwork and52x56 normal hit rectangles. Extrude stays12 o'clock, Bevel3 o'clock and all primary inner slots/radius80 remain. Face outer tools plus original FACEGROUP now share16 equally spaced22.5-degree slots at radius176; FACEGROUP remains the same dock-owned button, not a new tool. Edge Join Coplanar returns to22.5degrees between Circle and Loop; Vertex Merge Dist/Clean Vertices follow the shared Face directions292.5/270. Face/Edge outer radius194->176; sparse Vertex/Object outer radius194->160. Overall target-envelope diameter440->404/372px,8.2%/15.5% smaller (about16%/29% less area), without smaller icons. Corresponding faint guides follow new circles. No large UI cleanup or duplicate input owner.

Existing compact placement accepts optional mode, caps radius176 or160 instead of230, retains original viewport bounds/opt-in policy,44px compact targets and extra-narrow same-button grid. Gizmo passes current mode only when fitting tool picker; transforms remain anchored to selection. Original labels/actions and model/history owners untouched. .1132 Through/index, .1131 corner repair, .1118 outward corner and .1116 Loop sources/pins preserved; protected Multi0.36.1.0 unchanged.

Updated existing all72-target nonintersection test and old Face/Facegroup angular/count checks for the explicitly requested arrangement, retaining full target-count, glyph, primary-slot and original action delegation assertions. Focused radial/compact/Facegroup/Vertex/release checks PASS; final full local3,372/3,372 PASS (0 failures/skips), focused39/39 PASS, syntax and diff clean. Initial full3,371/3,372 exposed shared outer-direction drift; fixed original Vertex slots rather than weakening that consistency test. Publication pending below. Presentation-only gallery docs/radial-preview-1133.html regenerated from original ring markup and artwork. A local SVG geometry render with original vector glyphs was inspected; it demonstrates layout, not native Safari/Pencil or browser CSS raster proof. Prior browser URL-policy limitation is not bypassed. Native .1133 acceptance pending.

Cache closure: final radial CSS, total-gizmo and compact-layout -> shell .1133, plus canonical release-version -> Face workflow -> drawer; reviewed asset hashes updated only for changed owners. Unchanged main/DRAG/puck/Paint/glyph and topology pins retained. Paint retains its292px wheel until the separately authorized .1134 follow-up.

Device .1133: open Vertex/Edge/Face/Object rings, inspect dense outer captions and unchanged icon size; launch Extrude/Bevel/Loop/FACEGROUP and cancel; verify DRAG puck and navigation; narrow-pane grid/transform smoke. Do not record .1133 user PASS merely because .1134 follows. Continue directly to Paint wheel tightening after publication, as explicitly authorized.

---

# .1132 — indexed assembly vertex search; .1131 protected PASS — 10 November 2026

User confirms .1131 PASS and requests /nextbuild. Protect inward rectangular-band diagonal shoulder joins and .1130 painted selection, subtractive DRAG/puck and compact radials; .1129 FRONT, rail order, .1121 Through frames, .1118 outward corners, Loop .1116 and Multi 0.36.1.0 remain protected. Audit main037c9bfa35c95d66f694943b2363761691f02ffc, runtime393d446c, release/pins and live .1131. Previous runtime hosted Topology42803412136 and Pages42803411971 both SUCCESS; earlier pending native .1131 entries superseded by user PASS.

Next measured bottleneck: assemble still scans all vertices on each distinct uncached coordinate query after .1125 reuse. Initial3456-face probe spent215.78ms of650.75ms in vertex assembly. Repair that same owner with an invocation-local sorted XYZ broad phase on assemblies starting with >=2048 vertices; smaller assemblies retain the original inline findIndex. Query shortest conservatively expanded coordinate interval, check all three bounds, then apply the original distanceTo<=eps predicate and return the lowest matching original ID. Every canonical/direct append is inserted before the next uncached query. Existing coordinate-query cache and canonical beyond-eps endpoint guard remain. No rounding grid, new welding tolerance, changed edge split, moved vertex or persistent mesh cache.

Unsafe/nonpositive/nonfinite tolerance, coordinates or bounds retain the original linear predicate. Index/query cache discarded after each assembly; original-ID semantics, clipping/classification, seam conformance, metadata/creases, validation, refusal, selected caps and clean topology/history owners stay intact. This is a cut-specific JS optimization, not a new modelling kernel, WASM integration, native lag/capacity solution or listener removal. Additional transient storage is linear in vertices; sorted insertion can still be linear, so no worst-case complexity claim.

Frozen exact .1131 assemble under tests/fixtures/performance. Profiling helper instruments both original and indexed exact distance predicates; timings have no per-predicate counters. Historical .1125 benchmark now fixes its after-owner to that frozen assemble (same .1125 lookup) instead of silently measuring future runtime. New benchmark scripts/benchmark-through-vertex-index-1132.mjs writes docs/performance-through-vertex-index-1132.json, comparing complete current negative-cut kernels with only assemble swapped. Three warmups, nine alternating paired samples; separate untimed counts. Includes clipping/assembly/validation/compaction; excludes controller, contact inference, history, rendering, browser/GPU/iPad.

Six new cases cover seeded parity across scales, earliest-ID ties/duplicates/epsilon boundaries, late direct and actual canonical appends, unsafe/extreme values, exact complete inward/Through geometry/metadata/cap IDs/source, >=10x indexed predicate reduction, and unchanged small-model predicate count. Existing .1131 corner and .1125 canonical endpoint/history tests remain active. Initial focused topology123/123 PASS; final suite/benchmark and publication proof follow below. Early all-size indexing slowed the384-face fixture; retained original small-model path. Mid-size indexing did not consistently reach the10% whole-cut timing gate even after removing candidate-loop callbacks. Final eligibility is >=2048 initial vertices, retaining the original inline search below that threshold. Do not present failed iterations as shipped speedups.

Release cache closure: kernel -> multi-face-direct/sequential-through-fallback -> drawer, plus canonical release-version/Face workflow and shell/comparison .1132. Unchanged .1130 selection/UI, .1129 component tap, uniform-inset/loose-bootstrap .1127, .1118 corners, .1116 Loop and protected Multi pins retained. Asset contract reviewed only for changed owners. No visual/input redesign.

Device .1132: compare repeated inward and Through previews on the same many-face model; inspect .1131 corner diagonals and accepted exit frames; vary distance, Cancel, then Done/Undo/Redo; confirm ordinary small cube cuts. Keep same model/device/settings for performance comparison. Native benefit pending. Next optimize only measured remaining owner costs, preserving accepted clean geometry; WASM remains evidence-gated.


Final paired benchmark PASS:384/1536/3456-face cube complete-cut medians58.28/221.53/597.29ms ->47.81/221.18/488.58ms. Only3456-face fixture uses the index (3458 initial vertices):1.22x speedup,18.2% less time, exact distance predicates5,994,449 ->3,458. Smaller fixtures retain the original inline search and identical predicate counts76,241/1,189,649; their wall-time variation is not claimed as an optimization gain. Correctness, >=10x indexed distance-predicate reduction, >=1.1x indexed complete-cut timing and <=15% small-model regression gates all PASS. Initial full local3,372/3,372 PASS before final2048 cutoff; final full local3,372/3,372 PASS (0 failures/skips); JS syntax and git diff --check clean. Publication proof follows.



.1132 publication verified: runtime 374c1dc0bd545fba38296214cdadfc37faf82fb2, tested tree 8a7eb8a0e47b67f52f54d01a582ecdbd7ff9adf9. Pages42810965560 SUCCESS. All17 cache-busted live shell/kernel/loaders/report/protected files byte-match tested local source. Final full local3,372/3,372 PASS (0 failures/skips), syntax and diff clean; paired benchmark PASS with18.2% less complete-cut time on the indexed3456-face fixture and exact geometry. Hosted Topology42810966491 still running at proof; no hosted result claimed. User .1131 PASS and earlier .1130/.1129/icon/cut protections recorded. No native performance or WASM/capacity claim. Ready .1132: same many-face inward/Through preview; corner/frame joins; Cancel and Done/UndoRedo; ordinary small cube cuts. Await native PASS/FAIL.


---

# .1131 — inward rectangular-band shoulder corners — 10 November 2026

User .1130 PASS is protected: painted-face selection overlay, subtractive DRAG, completed-stroke puck with tap-only tools transition, and compact Vertex/Edge/Face/Object/Paint radials. FRONT .1129 and Select / Lasso / Drag / Front / Paint order remain protected. Current audit baseline main cba11f6e079ca880bc85452b73ef4713483a69e4; runtime .1130 174dd12b281d56f708c2c96da22b698f08c6c7fb. User screenshot requests diagonal corner joins on the shoulders of an inward-extruded rectangular band, matching the green marks. Exact project was not supplied; generated rectangular-band and hollow-collar fixtures reproduce this class.

Audit: closed negative multi-face extrusion is owned by buildNegativeExtrude in through-kernel, not the accepted outward connected-corner planner. The inward cut already produces correct physical surfaces, but leaves square clipping joins on planar annular shoulders. Reuse the existing Through exit quad-frame planner for an optional final retopology of newly generated rectangular shoulder patches. Use existing boundary positions; four side quads meet at actual corner-to-corner diagonal edges, with unchanged cut volume and surface. Corresponding authored subdivisions are preserved. Existing assemble and validateThrough remain authoritative; no parallel modelling kernel, Boolean rewrite or new input owner.

Conservative eligibility: one-row parallel rectangular bands with four convex corners and equal corresponding boundary runs. Preserve original vertices, boundary creases, facegroups and neighboring seams. Mixed patch groups, authored internal creases, pre-existing coplanar faces, concave loops, unequal collapsed runs and unsafe candidates retain the original valid cut. Candidate assembly/validation failure also retains the original. Accepted .1120 concave inward source-plane behavior, .1121 Through exit frames, .1118 outward corners, .1116 Loop and protected Multi 0.36.1.0 remain intact.

Eight new regressions compare repaired and legacy output: actual diagonal edges and four wall quads, subdivisions, equal volume/unchanged nonwall surface, metadata/crease preservation, exact fallback snapshots, transformed band, actual progressive preview/Cancel/Done/Undo/Redo, and hollow collar with existing front rim preserved. Targeted topology 122/122 PASS; focused release checks PASS. Final full local 3,366/3,366 PASS (0 failures/skips); syntax and git diff --check clean. Initial run caught only a stale release-version asset-contract pin; corrected reviewed pin, focused contract9/9 and full rerun PASS. Publication pending below. Geometry plot inspected for square-before versus diagonal-after joins; no native Safari/Pencil acceptance inferred.

Cache closure only: through-kernel -> multi-face-direct and sequential-through-fallback -> drawer; shell pins and canonical release-version -> Face workflow -> drawer refreshed to .1131. Unchanged uniform-inset/loose-bootstrap .1127, .1130 UI owners, .1129 component tap, outward .1118, Loop .1116 and Multi pins retained. Legacy bootstrap test now uses reviewed parent-loader pin while still asserting original singleton bootstrap and uniform-inset child pins. Reviewed asset contract updated for changed owners only.

Device test .1131: repeat screenshot inward band and inspect all four shoulder diagonals; vary inward depth and Cancel; Done then Undo/Redo; smoke accepted outward corners and Through exit frames. .1130 PASS remains protected. Native corner acceptance pending user feedback. Publication proof follows.


.1131 publication verified: runtime 393d446c1d3ec14653a53c6b608c833285ef6a8c, tested tree e9ed438ec8026b18b7af5cf0769367963cb965b6. Pages42803411971 SUCCESS. All16 cache-busted live shell/kernel/loaders/protected files byte-match tested local source. Full final local3,366/3,366 PASS (0 failures/skips), focused release13/13 and corrected cache contract9/9 PASS, syntax and diff clean. Hosted Topology42803412136 still running at proof; no hosted PASS claimed. Exact screenshot project unavailable; generated band and hollow-collar fixtures plus inspected geometry comparison establish diagonal topology in this class, not native Safari/Pencil acceptance. User .1130 PASS protected. Build .1131 live and ready: same inward shoulder corners, vary depth/Cancel, Done/Undo/Redo, outward/Through smoke. Await user PASS/FAIL.


---

# .1130 — selection overlay, subtractive DRAG, tap-to-tools puck and compact radials — 10 November 2026

User .1129 FRONT PASS protected, along with .1128 icon order Select / Lasso / Drag / Front / Paint and previous navigation/history/Paint/cut PASSes. User requests painted-face double-surface artefact repair, DRAG deselection, puck after the first completed drag with tap-only exit to contextual tools, and compact circular frames for Vertex/Edge/Face/Object/Paint radials. Audit current main 7c4d915c98b219871fb08ab04ffa4fbf1d21ed2f; shared selection, glyph and event owners retained.

Original main selectedMaterial was exactly coplanar with the body/painted surface and wrote depth. It now uses negative polygon offset and no depth writes, retaining depth testing, opacity, colour and DoubleSide. No geometry, normals, UV, map, material export or history changes. This removes the identified coplanar-depth conflict; native painted selection appearance remains a device gate, not a Node raster/GPU proof.

Existing edge-paint-select owns Face DRAG. An unselected first hit adds for the whole stroke; selected first hit subtracts for the whole stroke. Re-crossing faces never toggles. Existing sample/coalescing/batched selection owner, FRONT visibility, cancellation rollback, same-context guard, controls and history are retained. The earlier selected-seed-always-add expectation is superseded explicitly by this requested deselection behavior. Historical tests now use an unselected seed for add/cancellation checks and continue checking one publication per sample; new subtraction checks keep other selections intact, preserve redo, cancel exactly and cover erasing all.

Selection input owner stores a session-only ready puck after a completed stroke moving >=4 CSS px, scoped to mesh/object. DRAG stays on. Original gizmo shows only its original puck; selection-centre projection remains authoritative, with last stroke screen position when empty. A small puck-owned binder recognises pointerup taps (<8px, no previous threshold movement), refuses drag/cancel/lost capture/stale anchor and supports keyboard activation. Tap exits DRAG through setDrag(false), then original setHubState('tools') opens the contextual ring. Empty selection can show disabled tools at the same anchor. Cancel the previous RAF before synchronous sync so this does not create a second gizmo frame loop. No duplicate canvas selection, modelling, transform or history owner.

New radial-compact.css is the final presentation owner over original icon artwork. Original 72 modelling buttons/targets/angles remain, including Extrude 12 / Bevel 3 and FACEGROUP mid tier. Normal inner/mid/outer radii 80/134/194 CSS px; 40px circular icon frames, 28px artwork and 52x56 targets with two small caption lines. Overall widest outer footprint 546->440px (~19% reduction). All 72 rectangle pairs checked for no overlap. Original full names preserved in caption/aria-label/title on the same buttons; no action replacement. Compact mode retains its original adaptive placement, target sizing and labels-off policy, including zero-margin extra-narrow grid tiles. The existing compact owner reads new Paint wheel layout-size metadata so the292px source coordinates are not scaled/shifted a second time; legacy350px fallback is retained. Compact Material swatch remains visible. Paint uses original ten buttons at centre146/radius114 in a 292px wheel (was350); original controls/drag handle/material swatch retained. docs/radial-preview-1130.html is a generated presentation QA gallery using original ring/paint markup, glyph CSS and new final stylesheet; not a second app/interaction implementation.

Changed owners and their reverse loader closure refreshed to .1130, including compact-layout, selection policy -> toolbar -> topbar, shared release-version -> Face workflow -> drawer, main/gizmo/paint selector/viewport painter. Two new gizmo helper imports and final CSS have reviewed asset contracts. Protected Multi transform 0.36.1.0, Through .1125, corners .1118, Loop .1116, component tap .1129 and all geometry kernels unchanged. No old asset pin cleanup. Original per-mode artwork sheets retained as glyph owners.

Validation so far: 111 focused radial/selection/session checks PASS; final release/selection run 53/53 PASS, including 8 new refinement/layout cases. Initial full local 3,357/3,357 PASS; compact native-coordinate/grid preservation follow-up focused18/18 PASS; final full local 3,358/3,358 PASS (0 failures/skips), JS syntax and git diff --check clean. Runtime publication verified below; browser visual review blocked as recorded below. Browser cannot reach executor localhost; visual gallery will be reviewed on hosted release. No native Safari/Pencil/GPU acceptance claimed. Device .1130: select painted face/orbit and check stable highlight; DRAG add/remove/re-cross; puck after stroke, drag puck stays DRAG, tap puck opens tools; inspect all five compact menus and launch one existing tool each. Next follows user feedback. .1129 PASS and icon-order PASS are protected.


.1130 publication verified: runtime 174dd12b281d56f708c2c96da22b698f08c6c7fb, tested tree 013514dd8973d1a95665c600c284d0875c4d2025. Pages 42795206477 SUCCESS. All21 cache-busted live shell/changed/loader/gallery/protected files byte-match tested source, including repaired DRAG policy/puck, final CSS, main selection material and protected .1129 component tap/Multi/topology sources. Full final local3,358/3,358 PASS (0 failures/skips), syntax and diff clean. Hosted Topology42795207167 still running at proof; no hosted PASS claimed.

Visual QA limitation: executor localhost was unreachable from cloud browser; subsequent browser page acquisition was blocked by the browser URL security policy. Stopped browser work without policy workarounds. No browser visual or native Safari/GPU/Pencil acceptance claimed. Generated presentation gallery is published for direct review, but automated rectangle checks do not establish visual polish or prove the painted-face pixel repair. Device gate remains: painted selection/orbit; DRAG add and subtract by seed; puck appears after stroke and drag keeps DRAG; tap enters tools; inspect/launch tools across Vertex/Edge/Face/Object/Paint and narrow-pane layout. Build .1130 complete and live, ready for these checks. User .1129 FRONT and .1128 icon-order PASSes protected.

---

# .1129 — FRONT single-tap rear deselection repaired — 10 November 2026

User .1128 icon order PASS protected: Select / Lasso / Drag / Front / Paint. FRONT remains user FAIL through .1128; clarified exact sequence: tap unselected front face in front of selected rear face removes rear instead of adding front. Uploaded FRONT FAIL.boxlab confirms ordinary first-open 8-vertex/6-quad cube at +/-0.5 with standard topology. Uploaded project remains private and is not committed. Audit main 59f08ed332f1654aa23e161effa9b0c2b7b3b42e and current loader graph before changing code.

Reproduced cause: src/component-tap-toggle.js is installed by src/direct-bevel.js at document capture. Its Face hit helper raycasts only selected faces, finds rear, removes it immediately and stopImmediatePropagation prevents main adding front. This is a different live owner from .1127 transform/region/persistent handlers; previous tests omitted it. Existing selected-component owner now uses authoritative bridge.pick('face',event) under FRONT and only consumes a selected primary visible face. Null/rejected or unselected visible hit yields without selected-only fallback. FRONT off keeps original behavior; Vertex/Edge helpers, transforms/direct-tool gates, gesture timing, geometry/history and accepted DRAG/navigation untouched. No new pointer handler or modelling kernel.

Three new tests load the full actual component-tap owner at document capture with real main Three raycasts and a generated ordinary cube matching uploaded topology/scale. All six viewpoints preserve selected rear while adding front, then toggle only the selected visible face off. Rejected main hit cannot fall through; FRONT-off legacy path retained. Mutation restores old helper and reproduces exact rear deselection. Mesh and Undo/Redo unchanged. Downstream selection storage/render is controlled; not a native Safari/WebGL acceptance claim. Existing Edge selected-component tests stay active.

Cache closure: component-tap-toggle -> direct-bevel -> shell at .1129; shell/release-version -> Face workflow -> drawer refreshed canonically. Accepted toolbar/topbar .1128 source/pins remain. Main, selection policy, Multi 0.36.1.0, Through .1125, corners .1118, Loop .1116, Paint .1123 unchanged. Opt-in comparison instructions updated, prior historical evidence retained. Reviewed asset hashes updated only for changed sources and loader keys.

Focused 57/57 PASS; full local 3,349/3,349 PASS (0 failures/skips), syntax and git diff --check clean. Runtime publication verified below. Previous .1128 corrected hosted Topology 42771696247 and Pages 42771696753 both SUCCESS; .1128 icon-order user PASS remains protected. Native FRONT acceptance remains pending. Device: select cube face, orbit it behind opposite unselected face, tap front (both selected), tap front again (rear retained); DRAG and finger orbit/pan/pinch smoke. Next follows native feedback; accepted icon order and .1126 gesture/DRAG PASSes remain protected.


.1129 publication verified: runtime 6a5e4fbdabb6d2520e3050a5646e9921fc08dd48, tested tree 1516b88dad0e3cbd63822dd69cf0f781bb8cfc69. Pages 42778402869 SUCCESS; all 11 cache-busted live shell/repaired/loader/presentation/protected files byte-match tested local source. Live .1129. Full local 3,349/3,349 PASS; focused 57/57 PASS; no failures/skips. Hosted Topology 42778404071 still running at proof, so no hosted result claimed. Native FRONT retest remains pending; user icon order PASS and previous DRAG/navigation PASSes protected. Ready: rear face selected, orbit behind unselected front, tap front adds it without removing rear, tap front again removes only front; DRAG/navigation smoke. Do not infer native acceptance from Node checks.

---

# .1128 — requested icon order; FRONT still FAIL — 10 November 2026

Current focus: reproduce native single-Pencil-tap through-selection before further picker changes. User explicitly reports .1127 FRONT FAIL and identifies single Pencil taps (not Lasso/DRAG). Do not treat previous Node fixture PASSes as native acceptance. Asked for the failing .boxlab project and useful tap/recording context; source model is not yet supplied. Existing nearest-hit main path and .1127 transform/region/persistent guards remain unchanged. Audit also checked armed Face controller, main tap completion, transform-upgrade, rotate, body/picker generation and scene object activation; no new reproduced root cause established. Do not claim a FRONT fix in this release.

Only user-facing change: Select / Lasso / Drag / Front / Paint, top to bottom. Original artwork, dimensions, spacing and handlers retained. CSS order changed in existing toolbar owner; topbar loader refreshed. Shell release markers and canonical release-version loader chain refreshed to .1128; unchanged picker/bootstrap/modelling/Paint/Loop/Multi pins preserved. Existing rail-order regression now asserts the user's revised sequence; no behavior assertion removed. Opt-in comparison instructions no longer claim FRONT repaired.

Protect accepted .1126 DRAG, DRAG-off directional/hold and finger navigation checks; icons accepted, new order awaits device check. .1125 and earlier cut/Paint PASSes remain protected. src/multi-object-transform.js?v=0.36.1.0 unchanged. .1127 hosted Topology 42758751675 is now SUCCESS, superseding its earlier pending status, but FRONT is explicitly native FAIL.

Validation: focused 40/40 PASS; full local 3,345/3,346 PASS with the sole failure a second legacy rail-order assertion in viewport-controls-718. Updated that assertion to the requested new order, retaining all spacing/listener/artwork assertions. Corrected focused 42/42 PASS. Runtime 3913c0ffc8a5044022906adff5852615ab2db76c, tree ad54cf2266fdc76187b6942af6e79cd13ead6275 published to main; Pages 42771576524 and hosted Topology 42771577290 initially running. No full corrected-suite/native FRONT PASS claimed. Next: use supplied project and exact tap/tool/selection state to reproduce FRONT; preserve independent selection owners and history. Do not add another competing pointer handler or speculative filtering layer.


.1128 publication proof: runtime 3913c0ffc8a5044022906adff5852615ab2db76c, validation correction 317c55f232aa9191a55c31cfece0600897e2d33c. Pages 42771576524 SUCCESS. Nine cache-busted live files (version, shell, topbar, toolbar, drawer, Face layout, comparison, main picker and protected Multi) byte-match tested local source. Live marker .1128. Corrected focused 42/42 PASS; initial full 3,345/3,346 with sole obsolete icon-order assertion corrected. Corrected hosted Topology 42771696247 still running and correction Pages 42771696753 waiting at proof; runtime assets are identical between those two commits. No native FRONT success or full corrected suite claimed. Ready to test only icon order and existing DRAG/navigation smoke. FRONT remains FAIL pending failing .boxlab and exact tap/tool/selection reproduction.

---

# .1127 — FRONT legacy-owner handoff and Paint rail order — 10 November 2026

User reports .1126 check 1 FRONT FAIL (still selecting/retaining the through face instead of the front). Checks 2/3/4 PASS: explicit Pencil DRAG, DRAG-off directional/hold selection, finger orbit/pan/pinch are protected. Icons accepted. User requests Paint at the bottom. Do not record a blanket .1126 PASS.

Audit current main fc0cef759ce0daf482cb205a2857bd5b72cdf109 and .1126 runtime 5c709bf8e6633c24591a17885240e4af462f2a2b. The shared main FRONT picker already takes only the nearest normal-checked hit. Found a separate live bypass: loose-bootstrap installs legacy Face transform at canvas capture; when the gizmo is hidden it raycasts only selected faces and consumes a Pencil press even when an unselected front surface occludes the selected face. The .1126 controlled picker/paint fixture did not install this consumer, so its passing checks did not cover that event handoff. The original region-selection fallback has the same selected-only pattern; persistent armed fallback had an independent unfiltered picker.

Repair the existing three owners: with FRONT on they consult __boxlabSelectionBridge.pick('face',event); transform/region owners only claim a selected face if that shared visible hit belongs to their selected set. Rejected/no hit does not fall back through. FRONT off retains original selected-only/through behaviour. No new raw event owner, modelling kernel, topology edit or history change. FRONT policy/defaults and accepted DRAG/navigation paths stay unchanged. Paint now order 4, FRONT 2, DRAG 3 after Lasso 0 / Select 1. Existing icon artwork, dimensions and spacing retained.

Refresh loose-bootstrap and both routes into it (index and multi-face-direct -> uniform-inset), plus changed children. A second stale bootstrap module identity could otherwise install the old globally guarded Face transform before the repaired version. Lasso stays on .1126; Through .1125, corner .1118, Loop .1116, Paint .1123 and Multi 0.36.1.0 remain protected. Multi Face source changes only its bootstrap dependency URL.

Five new tests cover real Three main picking + installed legacy transform event consumption on an occluded selected face, original FRONT-off path, actual region helper, persistent picker refusal, requested rail order and single bootstrap URL chain. Native FRONT acceptance remains pending; this repairs a reproduced bypass but the user's exact model has not been reproduced in Safari. Do not claim the full native fault resolved solely from Node tests. If still failing request the project plus exact tap/Lasso/tool/selection context. Initial full run 3,343/3,345 PASS: caught an inconsistent bootstrap token during the loader-chain refresh and an overlooked short .1126 diagnostic title. Synchronized both bootstrap routes and updated the current comparison title/instructions; preserved historical evidence tags. Corrected focused selection/toolbar/bootstrap/release/diagnostic run 60/60 PASS. Final full local suite 3,346/3,346 PASS (0 failures/skips). Published runtime 3f9ff006dea650afebf51afdab7819d51db5c39d, tested tree 70b3631b97b1a65ffb6a20975ccf97bb61e572fa. Pages 42758751026 SUCCESS. Fresh live fetches of all 16 checked shell/selection/bootstrap/UI/protected files byte-match local source. Cloud Chrome confirms .1127 and visible rail order Lasso / Select / FRONT / DRAG / Paint, 50px button pitch, FRONT on / DRAG off. WebGL is disabled in that browser (GL_VENDOR/GL_RENDERER Disabled), so this verifies toolbar rendering only, not native 3D/Pencil picking. Hosted Topology 42758751675 was still running at proof; no hosted result claimed. Local full 3,346/3,346 PASS. Native FRONT retest remains required; .1126 checks 2/3/4 PASS stay protected.

---

# .1126 — FRONT visibility and explicit Face DRAG selection — 10 November 2026

User confirms .1125 PASS and requests two controls beside Lasso/Select/UV Paint: FRONT with a face-normal icon, and DRAG with three faces crossed by a dashed selection stroke. Protect .1125 vertex reuse, .1124 seam search, matching clean front/back quad frames and all prior cut/Paint/history/gesture PASSes. Audited main 7ed155dfd63ec3ba01700242b8eb4f645c85100d; runtime .1125 4c3b4d73, hosted Topology 42745143904 PASS 3,329/3,329 and Pages 42745143587 SUCCESS. Earlier pending native-.1125 entries are superseded by this user PASS.

Audit found hidden Visible/Through controls plus the original edge-paint-select owner. Main face raycasts were double-sided and the armed Face controller deliberately favoured already-selected hits, including an obscured face. New selection-input-controls supplies ONE session-level Face policy and two controls on the existing action rail. FRONT starts ON, DRAG OFF; both are scoped/enabled in Face mode, no project schema/local-storage changes. Original Vertex/Edge depth behaviour remains. FRONT filters actual nearest raycast hits, checks triangle normals in world space with a normal matrix, and never skips an occluding back-facing surface to pick a farther face. Main taps/pickHits, Face paint and visible Lasso share this policy. With FRONT off retain original depth/selected-hit behaviour. Explicit Grow/Loop/All commands and existing selected sets are not silently culled. The armed Face controller honours the primary visible hit when FRONT is on; protected legacy selected-hit/sequential behaviour remains when off. This is scoped to the active object's existing pick surfaces; not a new scene/model kernel.

DRAG is owned by existing edge-paint-select, using window capture before document hold/modelling consumers. A valid Pencil/mouse Face down adds its seed without toggling an existing selection off, then samples coalesced/path positions and adds faces. Publication batches once per event through the original bridge set owner; optional primary argument preserves the last added face and old callers keep their default. No mesh checkpoint, geometry edit or redo clearing. Explicit DRAG prevents modeless hold/grow/scrub/orbit for that stroke; OFF restores their original routing. Original legacy Edge/Vertex paint owner remains intact. Finger navigation, Lasso, UV Paint and active tool ownership retain their paths. DRAG enable refuses a busy tool/UV Paint, disarms idle Face/main/transform owners via their real APIs, and exits Lasso. Lasso/tool/mode activation exits DRAG. Tool/mode clicks are observed at window capture, before original document-capture tool owners can consume them. Gizmo and floating input hide under explicit Face DRAG via the original gizmo owner, so the seed face cannot accidentally activate a transform.

Pointer completion is window-capture-owned, with exact control-state restoration. Cancel/lost capture/secondary touch/blur/pagehide/settings changes roll back the stroke to its seed only in the same mesh/object/mode; context changes never restore stale indices. A fresh down retires a missed old release, including reused pointer IDs/background downs. Empty-space initial Pencil contacts and fingers remain navigation. Sampling is bounded to 256 subdivisions per segment at a nominal 4 CSS px; extremely tiny faces can still need a closer/slower pass. Original Facegroup/material-paint owners are not replaced. DRAG does not erase/toggle faces or act as UV painting.

Requested native SVG artwork uses the existing 22px icon/small-label rail. Original Lasso/Select/UV Paint order retained, FRONT/DRAG appended. Five-button action rail height is 256px; Snap offset increases by the exact 100px addition, preserving accepted .1104 base spacings/widths. Short-height layout bounds and scrolls the action rail without shrinking targets. Existing Snap inputs and hidden depth buttons/listeners remain. Reviewed .718 spacing expectation updated only for the two requested buttons. No broader UI cleanup.

Twelve new production-owner tests cover real main Three raycasts/front/back occlusion, armed selected-face priority, already-selected seeds, fast/coalesced sampled strokes, FRONT-off through selection, OFF delegation, same-context cancellation/lost capture/secondary touch/preferences/blur/pagehide, stale mesh refusal, actual Lasso policy/mutual exclusion, SVG/control state and busy/disarm gates, gizmo suppression, batched primary/default compatibility missed-release recovery and pre-document tool switching. Existing Face/Lasso/Pencil/modeless/toolbar checks passed 454 before the final additional recovery case; all 11 new cases then passed; a final window-capture tool-switch regression brings the new total to 12. Final release/front/toolbar checks 52/52 PASS. Initial full run 3,339/3,340 PASS exposed a legacy gizmo-test extraction boundary including new setup declarations; moved setup outside the repeatedly executed function boundary without weakening its checks. Corrected focused selection/gizmo/toolbar/release run 32/32 PASS. Final full local suite 3,341/3,341 PASS (0 failures/skips). Initial runtime 241fe3998c14e98331e9781f7dc5d6f6f4995909, tree 670ddab006a7afd45ab6be4450e3f3a5a2b9edd0. Browser UI review found dark text inherited from generic active-button CSS; FRONT/DRAG now use explicit high-contrast active colours. Toolbar and topbar cache keys use .1126.1 to refresh that correction; app release remains .1126. Cloud Chrome reports GL_VENDOR/GL_RENDERER Disabled and cannot create WebGL, so browser checks cover rendered toolbar only, not 3D/Pencil interaction. Corrected runtime 5c709bf8e6633c24591a17885240e4af462f2a2b, tested tree 52c99935e6324f13dd34524d4e9440e966c6e9b6. Pages 42752898193 SUCCESS; hosted Topology 42752898828 SUCCESS, 3,341/3,341 PASS. All 18 checked live shell/selection/UI/protected assets byte-match local source. Browser confirms .1126, FRONT on/DRAG off, white-on-blue active icon, 256px rail and 8px Snap gap. Contrast/release focused checks 37/37 PASS; final selection/toolbar smoke 17/17 PASS. Native 3D/Pencil acceptance remains pending because cloud WebGL is disabled. Native iPad acceptance remains pending. Node tests use real picking plus controlled UI/render dependencies; do not claim native Safari/Pencil validation from them.

All cut kernels/validators/cache/seam code, protected Multi transform 0.36.1.0, corner planner .1118, Loop .1116, Paint .1123 and their pins remain unchanged. Changed picker/Face controller/paint-selection/Lasso/gizmo/topbar/toolbar/release loader chains refreshed to .1126, including the new policy child. Source and cache keys reviewed before updating the asset contract.

Device .1126: clear selection, FRONT on then tap/Lasso overlapping visible faces; back faces must not be selected. Enable DRAG and paint across neighbouring faces starting on a selected face; no orbit/grow or model movement. Turn DRAG off and confirm original hold plus directional selection gestures. Compare FRONT off through Lasso/DRAG, then restore FRONT on. Finger orbit/pan/pinch and UV Paint still work; check rail icons/spacing on iPad. Next step follows native selection feedback; general viewport lag/WASM work remains open, no performance-capacity claim in this selection release.

---

# .1125 — per-assembly vertex-query reuse; .1124 protected PASS — 10 November 2026

User confirms .1124 PASS and requests /nextbuild. Protect accepted seam-search speedup, exact cut geometry/front-back quad frames, Cancel/Done/UndoRedo and previous .1123 Paint acceptance. Audited main 8b1e136775f8144022e74f14b9728258cd307d9f, runtime .1124 6b98b21c, hosted Topology 42719166232 PASS 3,323/3,323 and Pages 42719165535 SUCCESS. Earlier native-.1124-pending entries below are historical and superseded by this user PASS.

Remaining measured work: assemble repeatedly runs the original full vertex findIndex for identical coordinates across neighbouring staged polygons. Add ONE local Map to that same owner, keyed by exact JavaScript coordinate values (no rounding/welding grid). Cache only a verified eps match from the original first-ID scan, a newly appended exact point, or a canonical result actually within eps. Existing private assembly only appends vertices and never moves existing positions, so no later appended ID can supersede an already verified lowest matching ID. Cache lifetime ends before compaction/return; every new preview/assembly starts fresh. Nonfinite coordinates/tolerance and negative tolerance keep the original uncached path. Entries are bounded by distinct cacheable staged query coordinates, not a memory-capacity claim.

IMPORTANT canonical guard: canonicalEdgeSplit has its own endpoint t threshold. It can return an endpoint farther than eps; do NOT cache that non-match. A later appended real match can then correctly win a repeated query. Regression restores naive unconditional canonical caching and proves that wrong geometry returns. Original exact distance predicate, earliest-ID semantics, all edge scans/splits, .1124 seam index, clipping/coalescing/classification, winding/validation/refusal gates, metadata/creases, warped anchors and history/event owners remain. No new modelling kernel, persistent mesh cache, listener removal or WASM claim. Protected Multi transform 0.36.1.0, corner planner .1118, Loop .1116 and Paint .1123 source/pins untouched. Changed kernel/release loading chains coherently refreshed to .1125.

Frozen exact .1124 assemble under tests/fixtures/performance/through-assembly-1124.js. Existing production-owner profiling helper accepts that baseline and counts original linear-scan distance calls separately from timings. Six new tests cover exact .1124 inward/THROUGH output/order/metadata/creases/cap IDs/source, fresh transformed/edited assemblies and refusals, first tolerance match versus later exact vertex, the canonical endpoint mutation trap, >=3x scan-count reduction, and actual preview Cancel/Done/single-step UndoRedo. Existing .1124/.1123 parity and necessary T-junction checks stay active. 123 focused topology checks, 40 release checks and the full local suite 3,329/3,329 PASS (0 failures/skips). Runtime release 4c3b4d730eba7ec65b69e826fb10e176c1aa016b, tested tree ba90031587cc3c47153159847db077f2e6282af9. Pages 42745143587 succeeded; all 12 fresh live release/kernel/loader/shell and protected Multi/corner/Loop/Paint files byte-match the tested source. Hosted Topology 42745143904 passed 3,329/3,329 (0 failures/skips). Native .1125 acceptance pending. Syntax and git diff --check clean.

Reproduce node scripts/benchmark-through-vertex-reuse-1125.mjs; docs/performance-through-vertex-reuse-1125.json. Actual complete negative-cut kernel, .1124 versus current in the SAME paired Node VM run; two warmups/five alternating paired repetitions. Timings have NO per-distance/seam counters; operation counts use separate untimed calls and count only the original findIndex predicate (not Map access or canonical-result verification). 384/1536/3456-face shared-index cube whole-cut medians 34.36/202.53/625.66ms → 30.25/139.08/391.31ms (1.14x/1.46x/1.60x); linear-scan comparisons 302936/4750712/23960216 → 76241/1189649/5994449 (~4x fewer). Vertex-stage medians 7.27/87.39/381.54ms → 5.25/33.00/135.48ms. Exact correctness, >=3x scan reduction and >=1.1x whole-cut timing gates all PASS. Do not compare wall times across historical host runs. Includes clipping/assembly/validation/compaction, excludes controller/contact planning/history/events/render/browser/GPU/iPad; native gain not yet measured. Original .1124 benchmark script now explicitly uses frozen .1124 as its after-owner so a rerun does not silently measure .1125 instead.

Device .1125: same many-face inward and THROUGH cuts; inspect matching front/back joins and clean walls; Cancel then Done/UndoRedo; repeat another depth/selection to check fresh results. .1124 remains protected. Next measure remaining dominant cut/controller/render work before another optimisation. General gesture-onset/Object Browser lag, safe capacity and WASM integration are NOT claimed solved by this cut-specific release.

---

# .1124 — indexed output-seam search for inward/THROUGH assembly; .1123 protected PASS — 10 November 2026

User confirms .1123 PASS and requests /nextbuild. Protect independent Sharpen-only Apply, Before/Reset/Cancel, layer history and all earlier Paint acceptance; .1122 validator and .1121 four-quad back frames remain accepted. Audited main 7f8797772e43a060ea46a31a962bb66f0e09cd44 and live .1123. Runtime 59195e15, hosted Topology 42617412595 PASS 3,316/3,316 and Pages 42617411588 SUCCESS are verified. Earlier native-.1123-pending notes below are historical and superseded by this user PASS.

Measured bottleneck: final assemble seam conformance projected every used vertex against every output edge, even on untouched distant faces. Initial 3,456-face grid probe spent ~8.5s in this pass. Keep authoritative assemble, canonicalEdgeSplit and the exact final t/endpoint/distance test. New invocation-local seamVertexCandidates builds three sorted coordinate lists over the finished used-vertex set. Each edge queries the shortest expanded axis interval, rejects only points clearly outside its conservative 3D bounds (2*eps plus coordinate-rounding headroom), and restores ORIGINAL used order before the unchanged exact predicate and stable t sort. Thus near-epsilon seams and equal-t ties keep original ordering. Nonfinite bounds/unsupported index values conservatively fall back to the original complete candidate list. No index survives an assembly; no geometry is moved by the index. Narrowing is a broad phase, not a new modelling kernel or a validation shortcut. Worst-case candidate work is NOT promised linear. Temporary 3V index records plus query lists; no capacity claim.

All cutters, clipping/classification, boundary coalescing, vertex reuse/canonical split, strict topology/refusal gates, metadata/creases, warped fan anchors, selections, gesture listeners and preview/history owners remain unchanged. Through and negative cuts share this same assemble owner. Multi transform 0.36.1.0, corner planner .1118, Loop .1116 and Paint .1123 source/pins remain protected. Changed kernel import chains, shared release-owner chain and shell markers refreshed coherently to .1124; reviewed asset hashes updated only after source/pin review.

Frozen exact .1123 assemble under tests/fixtures/performance/through-assembly-1123.js. Seven production-owner tests compare exact vertices/indices/groups/creases/cap indices/reasons/source, framed and gridded inward/THROUGH cuts, transformed/corner-band geometry, bounds/order near epsilon, collapsed-seam refusal, necessary T-junction insertion on BOTH incident edges, and actual preview Cancel/Done/single-step UndoRedo. All 116 focused topology checks and 40 release checks passed. Full local suite: 3,323/3,323 PASS; final seven new checks also pass after helper instrumentation refinement. Syntax and diff checks clean. Runtime .1124 published as 6b98b21cad01091a919f06d33c3d7d4a7d67b598, tested tree 536bee064c3eea155e255076566a87b11e3e297d. Pages 42719165535 succeeded. All 12 fresh live release/kernel/loader/shell and protected Multi/corner/Loop/Paint files byte-match the tested checkout. Hosted Topology 42719166232 succeeded with 3,323/3,323 PASS (0 failures/skips); native .1124 acceptance remains pending.

Reproduce node scripts/benchmark-through-assembly-1124.mjs; docs/performance-through-assembly-1124.json. Actual complete negative-cut kernel in Node VM, two warmups/three alternating paired repetitions; compares the exact .1123 assembly with identical remaining kernel code. Timing calls have NO per-predicate counters; counts use separate untimed calls. 384/864/1536-face shared-index cube medians 124.20/535.25/1677.10ms → 22.34/57.60/128.88ms (5.56x/9.29x/13.01x). Exact seam projection predicates 602176/3013696/9486400 → 0 on these regular-grid fixtures: broad-phase work/indexing still occurs, and the separate T-junction test proves necessary interior candidates are retained. Correctness, >=100x predicate-reduction and >=1.25x complete-cut timing gates all PASS. Includes clipping/classification/assembly/validation/compaction; excludes controller/contact planning, history/events/render/browser/GPU/iPad. Not an orbit-lag, native speedup, capacity or WASM claim. Earlier exploratory timings with per-predicate instrumentation/shared load are not the final report.

Device .1124: same many-face model inward extrusion and THROUGH response; inspect accepted front/back corner joins and clean walls; Cancel and Done/UndoRedo; ordinary navigation and a quick Sharpen-only Apply smoke. Next measured target is remaining vertex reuse/assembly or other dominant work, without dropping listeners or weakening topology gates. Original general gesture-onset/UI lag is not claimed solved by this cut-specific change.

---

# .1123 — Sharpen-only layer adjustments; .1122 protected PASS — 9 November 2026

User confirms .1122 PASS. Protect its linear Through validation, accepted front/back quad frames, outward corner walls, strict refusal rules and Cancel/Done/UndoRedo. Audited main 3ec4f0b38aafe5e052cb6d96444c32423b79a342; .1122 hosted Topology 42606306279 and Pages 42606306035 succeeded, live marker/shell and release pins verified. Native .1122 is accepted, not pending.

User reports Adjust layer → Sharpness alone does not arm Apply, but Brightness +1 does. Existing dialog correctly requires changed output pixels; do not simply force-enable Apply or create empty history. Reproduced a cause in the original adjustment owner: byte rounding of its one-pass soft sample erases a low-contrast one-byte detail, making every sharpness output identical. Keep the shared seam-aware filter and request optional precise floating-point output ONLY for that fine sample; final adjusted pixels still clamp/round to bytes once. Default filter output, brush Sharpen, Blur/Definition, colour controls, alpha/hidden RGB, domain/seam constraints and history owners retain their paths. Fully flat/clipped images or too-small changes can still correctly produce no pixel change. Exact user image was not supplied; native acceptance of that image remains pending.

Three regressions reproduce the rounded identity and independent detail change, exercise the actual dialog debounce/Apply/Before/Reset, and run real selected-layer Apply with one Undo checkpoint and exact Undo/Redo. Existing adjustment tests cover all sliders, seam isolation, alpha, image conversion, cancellation and stale-source rollback. Cache-refresh chain: index → viewport-paint → paint-adjustments-ui → paint-adjustments → paint-core all use .1123 where changed; unrelated existing default-only filter imports keep accepted pins. Shell comparison/current release markers updated; reviewed byte hashes updated only for changed assets. Multi transform 0.36.1.0, Through/corner kernels and Loop remain untouched.

Validation: full local rerun 3,315 PASS / 1 FAIL (3,316 total); the sole failure identified the nested Face layout release-version loader still at .1122. Corrected that pin and its drawer parent, preserving one canonical release-owner URL. All 37 final focused Paint/adjustment/release/loader/comparison checks PASS; syntax and git diff --check clean. Earlier staging run also caught stale shell keys and a hardcoded previous-release comparison expectation; the latter now uses the existing current-release value while retaining old-record preservation assertions. Publication verified 10 November 2026: runtime commit 59195e151ff9056b2fbd418f1762ef1f12665830, tree 6b4bb39999bed89f044fd9cfa2709744c6f64c26. Hosted Topology 42617412595 passed all 3,316 / 3,316 tests (0 failures/skips); Pages 42617411588 succeeded. Fresh live version.json, index, viewport-paint, adjustment UI/engine/filter, drawer, Face layout, shell comparison and protected Multi transform byte-match the tested checkout. Native .1123 remains pending; .1122 user PASS stays protected. No new performance speedup claimed in .1123. Next performance work remains measurement of clipping/assembly/render; preserve geometry checks and listeners. This narrow release handles the Paint report first.

Device .1123: a detailed painted/image layer → Adjust layer → change ONLY Sharpness, wait for preview and Apply; Undo/Redo; reopen and check Before, Reset/Cancel and a combined Brightness adjustment. Confirm ordinary painting and Done remain usable. .1122 PASS is protected.

---

# .1122 — linear edge indexing for Through vertex-fan validation; .1121 protected PASS — 9 November 2026

User confirms1121 PASS and requests /nextbuild. Protect accepted four-quad back-face surrounds, matching front corner joins, actual topology budgets, inward/Through/Cancel/UndoRedo and earlier1118 outward corner/1116 preview/Loop/1119 inference behaviours. Native1121 acceptance is no longer pending. Earlier1120 remains provisional rather than retroactively recording PASS. Audit current mainca97b49e/release1121 and live1121; hosted1121 Topology42603073225 SUCCESS. Existing known shallow coplanar-rim refusal remains open, not bypassed.

Performance audit found original validateThrough builds the same closed-manifold vertex-fan connectivity by scanning EVERY mesh edge for EVERY vertex. It is used before/after private cuts and Through planning. Keep authoritative validator and all base topology, edge-winding, finite/repeated-index/area and bow-tie rules. New invocation-local incidentEdges index references each edge use at its two endpoints once, in the SAME original edge order. Per-vertex adjacency/DFS, incident/face ordering and exact first refusal/details remain. No retained cache, new validation/kernel, removed gate/listener, source mutation or changed cutting/reconstruction. Temporary linear index uses2E edge-use references plus per-vertex arrays, not a memory-capacity claim. .1121 frame and .1120 exact start plane algorithms are unchanged, as are protected Multi transform0.36.1.0,1118 corner planner and1116 Loop pins/source.

Frozen exact1121 validation owner under tests/fixtures/performance/through-validation-1121.js; five production-owner parity tests cover valid closed/disconnected shells, bow-tie first refusal, malformed/boundary/duplicate/winding/nonfinite/zero-area cases with full details, edits/cuts/restoration/labels/creases/source immutability, vertex/face permutations and instrumented edge-map traversal. Test-only helper executes actual owner text with counted Maps. Existing Through/corner/exit/history regressions remain active. Do not weaken legacy geometry checks while improving performance.

Reproduce node scripts/benchmark-through-validation-1122.mjs; docs/performance-through-validation-1122.json. Closed shared-index grid cubes384/1536/6144 Faces,2 warmups/5 alternating paired repetitions. Exact valid results/source unchanged. Whole-edge-map visits296448/4724736/75522048→768/3072/12288; edge-map enumerations386/1538/6146→1. Node full-validator medians3.345→1.101/37.521→6.006/479.782→22.497ms. Includes foundation checks, fresh index and DFS; excludes cutting/clipping/assembly, render/history/events/browser/GPU/iPad. Counts refer to indexed edge-map traversal; local per-endpoint adjacency visits remain2E. No end-to-end extrusion or native speedup, safe capacity or WASM promotion claimed. Early-invalid input still refuses before fan indexing. Initial timing lead based on dense Earcut-cap fixture was unsuitable because some high-density generated cap faces are degenerate; measured/operation-count fixtures use genuinely valid all-quad shared-index cubes instead.

Focused180/180 and full local suite3,313/3,313 PASS; syntax and git diff --check clean. Release1122 markers and both kernel import chains refreshed; reviewed asset hashes/pins retain protected unrelated assets. 1122 publication pending verification. Native1122 pending. Device: same many-face model inward extrusion and THROUGH responsiveness; confirm accepted front/back corner joins and outward clean walls; Cancel and Done/UndoRedo; ordinary navigation. Next performance decision follows remaining measured work; clipping/assembly/render may still dominate. Geometry correctness and strict refusal gates remain mandatory.

---

# .1121 — matching quad surrounds on eligible THROUGH back faces — 9 November 2026

User says1120 is “not quite a pass but good enough for now”; record PROVISIONAL, not a protected PASS. .1118 outward clean-quad PASS and earlier protections remain. User asks back-face reconstruction matching front, with four green short corner joins. Audit main1c9f67a0/release1120; current kernel preserves clipped exit strips but does not reconnect an enclosed opening to the outer Face corners. Hosted1120 Topology42601007737 SUCCESS; this does not imply native acceptance. Screenshot remains private.

Small pure quadExitFrame helper belongs to the original Through kernel and is called from BOTH buildNegativeExtrude and buildThrough at affected shell-Face reconstruction. Eligibility: source/target four-sided, strictly convex planar target opposite/parallel to source, whole projected opening strictly inside target, exit depth reached. Four corner-correspondence candidates are checked for convex nonzero positively wound quads and exact annular area; choose shortest valid corner joins. Emits FOUR real surround quads using only original outer corners/projected opening corners. No added planning vertices, masking, triangulation/fan, high-sided replacement Face, global Quad Clean or new modelling kernel. Where eligibility fails, retain original clipping. No general symmetry promise for warped/triangulated/multiple-Face exits or preservation of a front layout that differs from this four-quad frame. Minimum quad/tri annulus count with8 fixed boundary vertices is4 Faces; this scoped reconstruction attains it.

Existing canonical assembly/conforming neighbour boundaries, negative-cut groups, crease filtering, source isolation, strict validity, cavity/ordered exits and .1120 exact start plane remain. .1118 planner and .1116 Loop source/pins, .1119 inference, gesture/history listeners and protected Multi transform0.36.1.0 unchanged. New back frame follows existing source surface exactly; planar/parallel guards refuse reconstructing warped surfaces. Existing fallback clips unsupported shapes. Original buildThrough metadata semantics are retained, not newly advertised as a rich-attribute repair.

Five new tests cover actual negative and Through owners: back surround equals reflected front topology;4 real exit quads/16 total quads/16 vertices/32 edges/exact volume6; metadata for negative cut; shallow recess keeps back quad; rotated/scaled/translated exact volume; actual preview Cancel and single-checkpoint UndoRedo. Actual front/back wireframe from generated mesh reviewed locally and matches four green corner-join layout. No user geometry/images committed. Focused175/175 and full local suite3,308/3,308 PASS; syntax and git diff --check clean. 1121 publication verified: runtime7971f9c6003f3934c1251b8870358fae84381c20, exact tested tree5c81f45218c72767b8a2e9328ebc57d738a30455; Pages42603072020 SUCCESS. Fresh live version.json/index.html/Through kernel/Face direct/sequential fallback/drawer/face workflow/shell comparison/protected corner planner all byte-match tested source. Hosted Topology42603073225 still running at proof; final local3,308/3,308 PASS. Native1121 pending.

Device: inset rectangular face THROUGH a flat back quad; orbit and compare front/back four corner joins, verify opening and no extra wire grid; UndoRedo; try original photographed opening; check a shallow recess and accepted outward corner extrusion. If original exit spans several source Faces, request its saved project before broadening local exit reconstruction. Native1120 remains provisional; known additional shallow coplanar-rim refusal from1120 remains open. Next: native exit-frame feedback with clean topology counts/strict validation preserved.

---

# .1120 — exact inward cutter start plane repairs both corner cases — 9 November 2026

User reports two failures on1119 and explicitly requests both fixed: connected corner-band inward extrusion, and a single corner Face refusing direct inward/THROUGH while outward-first can work. .1118 clean outward corner PASS stays protected; no blanket .1119 PASS inferred. Current main7fae521c/release1119 and live1119 audited; .1119 hosted Topology42595144462 SUCCESS. Images remain private. Synthetic segmented L-profile fixtures reproduce both direct refusals, not the exact photographed scene or its successful outward-first sequence.

Confirmed root in authoritative buildNegativeExtrude/through-kernel: cutter starts eps*32 OUTSIDE the selected source plane. At a concave corner a later cutter removes a narrow sliver from an adjoining wall outside the represented solid; classification cannot supply that missing wall and validation rejects open edges. Measured failed band boundary spans y1→1.00006596969 at x1 (eps2.06155e-6). Fix starts at the EXACT source plane. Existing split tolerances, finite depth/Through targets, clipping, insideSolid, conservative boundary coalescing, canonical seam assembly, metadata and strict closed/winding/bow-tie validation remain. No validation bypass, Boolean replacement, new model kernel, added triangulation or global simplification. Both controller and sequential fallback import the same1120 kernel; refresh fallback's drawer parent too. .1118 positive corner planner/source/pin and .1116 Loop commit stay unchanged, as do .1119 inference behaviour and protected Multi transform0.36.1.0.

Ten new tests: mutation restores exactly the old start-plane expression and reproduces BOTH refusals; inward depths.02/.1/.3/.49; exact analytic removed volumes; direct single-Face recess and full THROUGH; directed manifold/no orphan vertices; progressive previews and Cancel/Done/UndoRedo with one publish/checkpoint; rotated/scaled band; clean count budgets. All-quad gridded source band/recess results134/138 Faces and ZERO triangles; no whole-wall fan or extra partition grid. Existing collinear seam vertices on polygon boundaries remain necessary to neighbouring source cuts. Generic older fixture has pre-existing source end-cap triangles; not generated repaired walls. Actual synthetic wireframes reviewed locally with all-quad source caps. Exact photographed source still requires native acceptance. Do not infer universal minimum topology or general collision-solver support.

Additional local probe: reverse source ordering and subdivisions2/3/4 all cut successfully. A synthetic extra outward rim can still refuse a shallow subsequent cut with duplicate/nonmanifold faces; deep THROUGH succeeds. This pre-existing separate coplanar-wall case is not repaired by deleting duplicates or weakening gates; retain conservative refusal and do not claim all possible inward Boolean cases solved. Source corner-band and direct single-Face repros are repaired. Prior802 dense seam/779 clean seam/742 negative/warped/cavity/Through and outward1118 regressions remain active.

Validation: initial focused184/184 and full3,302/3,302 PASS; final added all-quad count case10/10 PASS, final full suite3,303/3,303 PASS; syntax and git diff --check clean. Release1120 markers and kernel→direct/fallback→drawer loader chain reviewed; protected pins retained. 1120 publication verified: runtime515cb7bc7606543541a3a8331ebe91e5dda4f9d7, exact tested treed71c081da4efafbfa08f8fd6a9a53c7082ec393f; Pages42601006273 SUCCESS. Fresh live version.json/index.html/Through kernel/Face direct/sequential fallback/drawer/face workflow/shell comparison/protected corner planner all byte-match tested source. Hosted Topology42601007737 still running at proof; final local3,303/3,303 PASS. Extra old-expression probes confirm direct THROUGH at1.4/2 also failed before this repair. Native1120 pending. Device: original corner band inward; original single Face inward then THROUGH directly WITHOUT outward-first; inspect clean walls/opening; Cancel, Done and UndoRedo; confirm accepted outward corner extrusion. Next: native feedback on both exact scenes; retain clean geometry/strict topology contracts.

---

# .1119 — Face inference projection reuse; .1118 protected PASS — 9 November 2026

User confirms “PERFECT PASS!” for .1118 and requests /nextbuild. Protect its clean corner-wall quads, no extra wall vertices/fan diagonals, winding/collapse refusal, Cancel/Done/UndoRedo and .1116 one-publish/Loop fixes. .1117 remains FAIL. .1118 hosted Topology42593578371 and Pages42593577345 both succeeded; native .1118 acceptance is no longer pending. Global CLEAN contract remains minimum necessary topology while preserving purposeful input boundaries/attributes.

Audit current main523da7b6/release1118 and live1118: original multi-face-direct referenceUnderPointer projects unselected vertices once, then reprojects both endpoints for every eligible edge, calling getBoundingClientRect each time. .1119 reuses one fresh viewport rectangle and an invocation-local numeric-index projection array. Same screenPoint maths, vertex/edge/face priority, radii, original traversal/tie order, selected-component exclusion, edge enumeration and face raycasts. Face fallback retains its original setPointer/bounds read. No retained cache, new picker/kernel, topology change, removed listener or scheduling change. Inference OFF and numeric Exact still bypass the search entirely. Accepted corner planner source and .1118 child pin remain byte-identical; protected Multi transform0.36.1.0 remains unchanged.

Four production-owner regression cases compare exact .1118 inference functions against current results for Vertex/Edge/Face/misses and broad screen samples; camera/resize/mesh/selection changes; disabled/Exact bypass; unchanged model/history; and operation counts. tests/fixtures/performance/face-inference-1118.js freezes only the exact two old functions, not a runtime implementation. Existing clean-wall/geometry/refusal/selection/history suites remain active.

Reproduce node scripts/benchmark-face-inference-1119.mjs; report docs/performance-face-inference-1119.json. Two warmups/ten alternating pairs, complete physical Edge-reference search. 576/2304/9216-face grids: bounds3025/11809/46657→1 each; projections3025/11809/46657→625/2401/9409. Node median0.926→0.698/3.745→2.136/16.389→10.420ms; exact reference results match. Stub rectangle getter has no browser layout cost; excludes rendering/history/event delivery/GPU/iPad. No native performance/capacity or WASM speedup claim. Vertex-only hits save bound reads but not projection count; face fallback allocation/raycast and remaining rebuild costs are unchanged.

Validation: focused74/74 and full local suite3,293/3,293 PASS; syntax and git diff --check clean. Release .1119 shell/direct/drawer/face-workflow/canonical release-version loader pins reviewed; unchanged planner1118 and Loop1116 retained. Publication verified: runtime38210a82c8c5d5e10d97f826e1be986fac91ca43, exact tested treee936513ad49e40d413aa7e9057c37c2525339edc; Pages42595144497 SUCCESS. Fresh live version.json/index.html/Face direct/corner planner/drawer/face workflow/shell comparison all byte-match source. Hosted Topology42595144462 still running at proof; local3,293/3,293 PASS. Connected geometry and complete event/commit/history tail are byte-identical to protected .1118. Native .1119 pending. Device: Geometry snap ON, Face Extrude/Inset toward existing vertices/edges/faces on a many-face model; orbit/resize and repeat; Geometry OFF/Exact; accepted L-corner clean walls; Cancel and Done/UndoRedo. Next optimisation/WASM decision requires measured remaining work; preserve original owners and clean-topology count gates.

---

# .1118 — clean quad corner walls; .1117 user FAIL — 9 November 2026

User reports MASSIVE FAIL on .1117: whole-wall triangle fans are not acceptable clean geometry. .1117 is NOT a protected PASS despite geometric validity tests. User's standing CLEAN requirement for ALL tools: use the least necessary vertices/edges/quads/tris/Faces to represent the intended result, preserving purposeful input boundaries and required attributes. Validity alone is insufficient; topology count budgets and actual wireframe review are acceptance gates. Do not hide diagonals, turn a fan into a high-sided Face, or triangulate an entire patch merely to pass manifold checks. Prior .1116 and earlier PASSes remain protected.

Audit shows .1117's straight-run/miter-position correction solves the fold; whole-wall Earcut/conformance was unnecessary. .1118 removes that triangulation path and restores the original one-to-one boundary-edge quad connectivity using the corrected positions. No new wall vertices. Real mesh Faces are quads, not display-hidden triangles. Fresh checks require strict quad convexity/positive winding, exact boundary/internal edge ownership and annulus area; existing simple/nested contour/cap-order checks remain. Unsupported offsets are refused transactionally, never silently re-triangulated. Existing scoped support (positive planar one-quad-wide concave closed bands) remains; no general 3D offset/collision solver or global simplification of unselected geometry is claimed.

Minimum-count contract: each annular wall has2N fixed boundary vertices/2N boundary edges and no interior vertices. For quads/tris, Euler implies2Q+T=2N and Q+T>=N. The all-quad strip attainsN Faces per wall, the lower bound under those constraints. Existing cuts remain meaningful instead of being dissolved globally. Exact old/new vertex coordinates and original Faces match; each wall quad uses the original boundary segment and its corresponding offset segment. Four new cases assert real topology, zero generated wall triangles, minimum wall count, no extra wall vertices/orphans and removal of exactly2N fan diagonals. Geometry/cancel/history/refusal checks from .1117 and .1116's one-publish/Loop performance checks remain active; passing those old tests is not acceptance of .1117's failed output.

Reproducible scripts/benchmark-clean-corner-1118.mjs writes docs/performance-clean-corner-1118.json, using frozen exact .1117 planner for comparison.20/40/120 selected Faces: generated wall Faces80→40/160→80/480→240; total edges294→254/594→514/1794→1554; total vertices120/240/720 unchanged. Wall triangles0, all generated wall Faces quads. Timings are synthetic Node owner costs excluding render/history/browser/GPU/iPad, not a native speedup claim. Side-by-side synthetic wireframe inspected locally: failed long triangle fans versus boundary-matched quad wall strips; source cap triangulation in the generic fixture is pre-existing and unchanged. No user model/screenshot committed.

Authoritative connected-extrusion owner, cap labels/creases, selection, Cancel/UndoRedo, supported-collapse refusal/status and source/metadata eligibility stay intact. No global Quad Clean, mesh/picking kernel, material masking, gesture/listener or protected Multi transform change. All runtime/cache markers .1118; unchanged Loop commit .1116 retained. Focused54/54, geometry/count25/25 and full local suite3,289/3,289 PASS; git diff --check clean. Publication verified: runtime8218a63b1a5594fd338e23601e8220b6dc0fb596, tree267de4dc8ba5fcee2bb3b6853719b3825ccc5a86; Pages42593577345 SUCCESS. Fresh live version.json/index.html/Face direct/corner planner/drawer/face workflow all byte-match tested source. Hosted Topology42593578371 still running at proof; local3,289/3,289 PASS. Native .1118 acceptance pending. Next native: repeat the same corner extrusion and inspect actual wall wireframe; pull past previous failure distance; Cancel and Done/UndoRedo; confirm ordinary convex extrusion and Loop navigation. Clean geometry is a required outcome, not an optional follow-up tool.

---

# .1117 — planar concave-band extrusion repair — 9 November 2026

User authorizes /nextbuild and observes valid previews feel more responsive; this is not proof broken geometry caused the lag. .1116 PASS remains protected. Generated segmented L-prism fixture reproduces the screenshot class: old connected miter output remains topologically closed while selected Faces reverse and side-wall triangles overlap at a large offset. Exact photographed mesh was not supplied; no native .1117 acceptance yet.

Original multi-face-direct remains the extrusion owner. It now stages all region positions/indices before mutation and calls one pure corner-wall planner. Scoped support: positive, one-quad-wide closed bands bounded by two parallel separated planar loops, with perpendicular cross-band links and a concave profile. Straight boundary runs are reparameterized between their existing miter-corner anchors, keeping selected cap Faces ordered as the offset exceeds small-face spacing. The two planar side walls are rebuilt as polygon-with-hole TRIANGLES using existing Three ShapeUtils triangulation. Original cap Face IDs and labels, crease map, corner positions, selection/commit/history owners and .1116 single-preview publish stay intact. Convex/ordinary selections retain exact legacy geometry; single-Face/Inset/closed-negative Through and unsupported nonplanar/wide-band layouts retain their existing paths. This is a scoped repair, not a global offset/Boolean solver.

Wall planner preserves ALL original and offset boundary segments. Triangulate non-collinear corner rings first, remove zero-area planning triangles, then split spanning edges at the same existing contour vertices before checking exact edge ownership and area. Bare Earcut over long collinear rings, or discarding degenerate bridge triangles without conforming their spanning edges, produced missing/T-junction edges at aligned offsets during development; do not repeat that shortcut. Guards require simple nested contours with no cross-ring intersections, positive selected-Face triangle areas, nonzero consistently wound wall triangles, expected annulus area and boundary/internal edge counts1/2. Supported offsets that collapse/overlap/refuse valid boundary reconstruction return a visible blocked reason before model mutation; no history entry or false commit. Dragging back to valid distance recovers. General remote collisions/nonplanar bands are not solved by this build.

Thirteen independent new cases cover old-failure reproduction; signed cap areas; pairwise wall-triangle overlap via independent clipping; directed manifold edges; offsets .02/.1/.25/.4/.6/1/2; scaled/rotated strips; narrow U-notch closure refusal; repeat preview/Cancel/selection/labels/creases and commit/UndoRedo. .1116 production main-selection-bridge tests still prove one scene rebuild per preview and legacy convex geometry parity. Existing side-face undefined labels normalize to null through History.clone as before; effective-label checks respect that contract. No modelling/Quad Clean/gesture kernel, GPU material, two-sided masking or protected Multi transform change.

Reproducible scripts/benchmark-corner-extrusion-1117.mjs writes docs/performance-corner-extrusion-1117.json: repaired owner only,2 warmups/10 samples;20/40/120 selected Faces median2.399/3.159/9.118ms in Node. Includes fresh planner and final edge enumeration, excludes clone/setup/render/cage/history/inference/browser/GPU/iPad. Invalid old geometry is not a speedup baseline; no causal lag fix or capacity claim. Walls may have more Faces because triangles replace the overlapping quads. Preserve prior Loop pending-reader and one-publish optimizations.

Release .1117 shell markers, Face direct/new planner child key and canonical release-version loader chain updated. Unchanged Loop commit retains .1116 pin; no baseline pin cleanup. Focused50/50 PASS, including the refusal-message refresh; original full geometry suite3,284/3,284 and corrected full suite3,285/3,285 PASS. Mixed-region invalid-offset refusal checked atomically; git diff --check clean. Final UI review found main/tool refresh could overwrite a blocked-corner explanation. The existing status owner now preserves the refusal while dragging; valid motion clears it. Direct module cache key is .1117.1 (app release remains .1117). Initial geometry runtime fe373a87a053d67a1591aae826fdadd7ba469074 and Pages42588702773 succeeded with all six live shell/geometry assets matching. Corrected focused50/50 and full3,285/3,285 PASS; Final corrected publication verified: geometry runtimefe373a87a053d67a1591aae826fdadd7ba469074 had hosted Topology42588703219 SUCCESS (3,284/3,284). UI correction runtimefa832a1dc1e2f9c359abe9280ab2a8e015e922ef, tested tree647bfb3d730bb07b9c3030c804e6a8410088519d; corrected local full3,285/3,285 and focused50/50 PASS. Corrected Pages42589349998 succeeded; fresh live version.json/index.html/Face direct(.1117.1)/corner planner/drawer/face workflow all byte-match tested source. Corrected hosted Topology42589350539 was still running at proof, so no result claimed for that run. Native .1117 corner acceptance remains pending; no measured causal lag claim. Initial validation caught an accidental unchanged Loop pin advance; restored .1116 and re-ran reviewed contracts without changing Loop source or protections. Next native: recreate selected L-step strip, pull farther than previous failing distance, inspect both inside corners; Cancel, Done/UndoRedo and ordinary convex extrusion. Request source project only if this scoped fixture does not match the native result.

---

# .1116 protected PASS; concave-corner extrusion defect open — 9 November 2026

User confirms .1116 PASS; protect Loop-cut navigation/pending refresh and one-publish Face previews, selection/Cancel/UndoRedo with prior PASSes. This does not accept concave-corner extrusion geometry. New screenshots show a38-face connected strip wrapping an L-shaped step: further extrusion displays apparent overlapping/back-facing side walls at the inside corner. Screenshots remain private; exact new mesh/selection not supplied, so intersection/winding cause is not yet reproduced.

Source audit: multi-face-direct extrudeConnectedFaceSelection averages incident selected-face normals with miter scaling, then blindly emits one quad per region boundary edge. It has no positive-extrusion side-wall intersection/collapse check. Closed-edge topology gates alone do not prove geometric non-intersection. Likely failure is a folded/intersecting inside-corner offset as extrusion exceeds local small-face spacing; confirm with a segmented L-step fixture before coding. Do not merely flip normals, enable two-sided material, delete arbitrary faces or use Quad Clean as a substitute.

Next topology fix should remain in this authoritative owner: reproduce progressive corner extrusion; detect side-wall collapse/intersections; implement valid corner-aware trim/reconstruction where supported and transactional refusal/last-valid preview where not. Preserve face winding, boundary ownership, labels/creases/UV eligibility, connected selection, exact distance/readback, history and .1116 CPU repairs. General large offsets may need topology changes or safe limits; no blanket auto-repair promise. No runtime change/new build in this acceptance/audit record. Current .1116 is published; no new hands-on test until a concrete corner repair build.

---

# .1116 — Loop pending refresh and Face preview CPU repairs — 9 November 2026

User .1115 PASS is protected, including Loose Vertices correctness, but dense Loop Cut navigation and Face-band extrusion preview remain slow. New screenshot confirms .1115,2,426 vertices/2,424 faces; supplied GLB stays private and is not committed. Current import-owner harness yields2,426 vertices/2,472 reconstructed faces; representative120-face elevation band is a source workload, not a reproduction of the exact screenshot selection or native timing.

Confirmed CPU issue1: Edge Loop settings sync runs every animation frame and calls original LoopCutCommit.pending→currentYellowEdgeKeys. That helper rebuilt mesh.edges() for EVERY displayed edge, even non-yellow ones. One fresh enumerated edge list per helper invocation now serves the same index/color/key loop. No retained cache or changed selection/commit semantics. Existing Loop settings scheduling, EXACT/native commit/slide/history, pointer listeners and guards remain. Supplied-model Node paired sample:4,896 enumerations/7,168.99ms→1/5.46ms; exact pending key arrays match. Synthetic576-face grid5 interleaved samples: median217.69→0.56ms (1,200→1 enumerations).

Confirmed CPU issue2: direct Face pointermove restored source, called selectionBridge.set (rendering restored geometry), then calculated extrusion and rendered again. Controller now queues preview Face IDs locally until calculation finishes and calls that SAME main selection bridge to publish/render once. Inset continues original render path; bridge refusal/non-rendering legacy return falls back to original cage render. Begin/finish/pick/snapping/threshold/topology/Through/kernel/history owners remain unchanged. Negative-cut/blocked selections retain their original IDs; no new renderer, silent main/bridge API change or event consumer. .1114/.1115 inspector sources and protected Multi transform unchanged.

Eight new production-owner checks use actual direct controller and actual main selection bridge: single/connected positive and closed-negative preview, repeat updates, Cancel, exact final mesh/selection, one history entry and Undo/Redo parity; fallback render; Loop key parity across mesh edits and unchanged commit/listener tail. Frozen exact .1115 sources under tests/fixtures/performance. Reproducible scripts/benchmark-dense-edit-1116.mjs accepts optional LOCAL model; report docs/performance-dense-edit-1116.json contains only aggregates. Synthetic24-face band preview median70.53→36.43ms across5 interleaved samples; supplied120-face band one paired sample264.33→164.84ms; completed preview scene rebuilds2→1 with exact final rendered snapshots. Two preview warmups; source clone/setup and initial drag-begin render excluded. Measured render workload includes body triangulation, cage/pickers and Multi save/history observer; other scene hooks, inference picking (Exact synthetic pointer), browser/GPU/native iPad excluded. Node measurements confirm CPU waste, not GPU attribution or an iPad speedup. Remaining~165ms CPU source preview cost is material; do not declare dense editing fully solved or infer WASM/capacity gains.

Release .1116 shell markers, Loop commit/Face direct module pins and canonical release-version parent chain updated; main.js and accepted modelling/cleanup/picking/gesture sources unchanged. Focused40/40, final dense/commit16/16 and full local suite3,272/3,272 pass; git diff --check clean. Publication verified: runtime commitd35dd6d6c56b74ccd6885a57c8916e4bf5b27e8a, exact tested tree9153cb6b1b874319e0514397b51b914005d8a8bc. Pages42572822736 succeeded; cache-busted live version.json/index.html/Loop commit/Face direct/drawer/face workflow all byte-match tested source. Hosted Topology42572823144 was still running at this proof; local3,272/3,272 and focused40/40 pass, no hosted PASS claimed yet. Native .1116 performance acceptance remains pending; remaining preview CPU cost is not closed by these source measurements. Native .1116 pending. Device: supplied model→Loop Cut repeatedly, slide/EXACT and navigate with settings open; Face band→Extrude outward and inward→Done; Cancel restores, Undo/Redo restores exactly; confirm concave selections/Quad Clean and Paint/save filename remain. If preview remains slow, profile remaining scene/cage/inference work rather than remove listeners or assume GPU/WASM causality.

---

# .1115 — bounded candidate search for Loose Vertices — 9 November 2026

User confirms .1114 PASS and requests /nextbuild. Protect its navigation/Object Browser/vertex inspection/concave-selection/Quad Clean behaviour alongside .1113 filename and all earlier PASSes. Native .1114 acceptance is no longer pending; historical pending notes below are superseded.

Audit found original Loose Vertices inspection matches each face-used snapshot vertex to every unused live marker, quadratic in dense Vertex-mode scenes. Preserve authoritative snapshot mapping: manager.objects/saveActive, marker traversal and original numeric live index ordering are unchanged. No direct-live index shortcut, persistence/link/history change or removed listener. Existing mesh snapshot synchronization can remain expensive and is outside this build.

Original inspector now builds a fresh widest-axis sorted marker index once per call. Binary bounds compare the same squared axis distance to the existing tolerance squared; candidates are restored to original marker order before the unchanged nearest-unused distance loop. Any match accepted by the original full 3D distance must survive the axis bound. Equal-distance/duplicate-coordinate/index ties retain original order and used-index exclusion. No retained cache. Nonfinite axis positions or tolerance fall back to the original full search. Dense coincident/one-axis-degenerate distributions may retain quadratic worst case; this is not a guarantee for every mesh or Object-mode pauses without vertex markers.

Frozen baseline tests/fixtures/performance/loose-vertices-1114.js is exact0ff80afde6c110c337ea657ec702257cfc623e15 source. Seven production-module cases compare complete reports, selection/status/title callbacks, compacted snapshot IDs, isolated/wire markers, tolerance edges, nearest misses, large coordinates, nonfinite/overflow data, duplicate ties, seeded random data and edits/restoration. Apply/sync/listener/timer and manager-reader tails remain byte-identical. No model mutation. Existing mesh kernels, selection/cleanup rules, .1114 lookup/inspectors and protected Multi transform are unchanged.

Reproducible scripts/benchmark-loose-inspection-1115.mjs writes docs/performance-loose-inspection-1115.json; two warmups/five interleaved repeats, complete inspect including traversal/sorting/fresh index. 1,000 markers44.39→3.84ms (500,499→12,999 full-distance checks);4,096 markers807.45→24.48ms (8,390,655→133,119). Exact paired report parity. Synthetic Node CPU excludes unchanged manager snapshot/history synchronization, whole event chain, native iPad latency and GPU. No WASM, capacity or end-to-end performance PASS claimed.

Release .1115 shell markers, Loose Vertices loader and existing release-version parent chain refreshed. Accepted .1114 inspector/shared-lookup pins and .1113 Object Management remain. Focused60/60 and full local suite3,264/3,264 pass; git diff --check clean. Publication verified: runtime0a0561fef5573978ad788388fd03fa2137e47bc1 and exact tested tree3d0a662e5293e2d2025be7664de7b2b39ede3f13. Pages42561585787 succeeded; cache-busted live version.json/index.html/Loose Vertices/drawer/face workflow/shell comparison all byte-match tested source. Documentation commitcb5e191868947c361e25e5095127995634f07d73 retains identical app files. Hosted Topology42561586176 was still in progress at this proof; local3,264/3,264 and focused60/60 pass, no hosted PASS claimed yet. Native .1115 acceptance remains pending. Native .1115 pending. Device: same dense model in Vertex mode, lift/restart orbit/pan/pinch and selection; Select Loose Vertices with some isolated/wire points; move a point/Undo/Redo and repeat selection; confirm Object Browser and accepted concave/Quad Clean behaviour. Then measure any remaining bottleneck before a WASM decision.

---

# .1114 — fresh vertex-face incidence removes repeated scans — 9 November 2026

User authorizes next scoped performance build after protected .1112 and .1113 PASSes. Audit found valence/classification disconnectedFaceFan and Cleanable straightCandidate scanned every face for every vertex on each unchanged release/state listener. Reuse each original inspector; do not remove listeners or change topology rules.

A small shared read-only vertexFaceIncidence helper builds ordered, unique face membership once per inspector call. Duplicate corners retain original includes semantics; non-array faces and invalid indices are ignored as before for valid inspected vertices. Each inspection rebuilds from current mesh; no identity cache, invalidation scheme or geometry/history mutation. Existing fan adjacency/traversal, owner validation, valence/boundary/non-manifold and collinearity/crease/loose protections remain unchanged. Original event listeners, timers, apply/selection/render paths remain byte-identical. Actual Clean Vertices/Quad Clean/concave selection/mesh kernel and protected Multi transform are unchanged. This is JavaScript inspection work, no WASM kernel or memory/capacity claim.

Frozen exact .1113 inspector sources are under tests/fixtures/performance, baseline commitab3a40bce743d82f0ef2fcf571521ea66cb6e543. New production-module harness checks all selections, split fans, concavity, non-manifold edges, repeated corners, loose/creased topology, in-place edits/restoration and unchanged listener tails. Reproducible script scripts/benchmark-vertex-inspection-1114.mjs writes docs/performance-vertex-inspection-1114.json: two warmups/five interleaved repeats, full inspect calls including fresh lookup. 1,000-face median valence131.44→10.50ms/classification122.67→7.55ms/cleanable135.95→0.87ms; 2,000-face481.95→15.04/520.28→18.50/452.11→1.11ms. Exact paired classifications match. Synthetic Node CPU measurements exclude full app event chains, browser/GPU and native iPad latency; no end-to-end performance PASS is claimed.

Release .1114 markers, three inspector child keys, shared lookup keys and complete existing release-version parent chain refreshed. Object Management .1113 and sharp-edge .1112 pins/source retained. Focused checks53/53 and full local suite3,257/3,257 pass; final release/checklist recheck19/19 and git diff --check clean. Publication verified: runtime9106f925852ec4ac78bfe6fd645eb2f1c17e27c0, identical app from documentation commitd4a4b2855c76c636560f6f1936a18dc444cab328. Pages42559892531 succeeded; cache-busted live version.json/index.html/shared lookup/three inspectors/face workflow/drawer all byte-match tested source. Initial Pages42559525177 built but stalled in deployment and was superseded/cancelled; logs unavailable (BlobNotFound), cause unproven. Hosted Topology42559525521 subsequently completed SUCCESS (3,257/3,257). Local3,257/3,257 and focused53/53 passed; native .1114 acceptance remains pending. Native .1114 acceptance pending. Device: same model lift/restart orbit→pan→pinch; Object Browser open/select/delete; Vertex boundary/interior/non-manifold/valence/cleanable selections then safe edit/Undo/Redo and concave selection/Quad Clean smoke. Next follow device result; profile any remaining expensive owner before choosing WASM. Preserve filename and all earlier PASSes.

---

# .1113 protected PASS — 9 November 2026

User confirms .1113 PASS: retain opened .boxlab filename for repeated saves; editable File name remains the existing owner. Protect this alongside .1112 navigation/Object Browser/classification/cleanup acceptance and all earlier PASSes. Hosted Topology42556110002 completed successfully; local suite3,244/3,244 and verified Pages42556109744 publication remain recorded below. No new runtime build for this acceptance.

Next recommended scoped build: audit remaining vertex valence/classification/cleanable inspectors for repeated topology construction using the .1112 source profile as a lead. Preserve every listener and classification/concave/quad-clean rule; measure production-owner parity and matched before/after cost before choosing a repair. Existing Node measurements are not iPad latency measurements. Resume WASM only for a demonstrated remaining CPU hotspot, with JavaScript baseline and correctness/end-to-end gates; no speculative kernel migration or capacity claim.

---

# .1113 — retain project filename on Open / Save — 9 November 2026

User confirms .1112 PASS; protect its navigation, Object Browser and selection/cleanup behaviour. Pages42543352991 succeeded and live .1112 shell/module bytes matched main. No quantitative iPad speedup is inferred.

Existing Save uses #exportFileName and already retains it across repeated saves. Successful Open now sets that SAME field from the selected file name, stripping the final .boxlab extension case-insensitively. Assignment follows validated scene replacement and UI restoration. Cancelled, malformed and refused opens retain the previous name. User edits still choose a different save name. Original filename sanitization, download mechanism, project codec, model/history owners and protected Multi transform are unchanged. Browser downloads may add a duplicate-file suffix; this does not grant direct overwrite access.

Release .1113 markers, changed Object Management pin and existing release-version loader chain refreshed; unchanged sharp-edge owner retains .1112 pin. Prior PASSes retained. Native .1113 filename acceptance pending. Next: Open a named project, Save twice, edit File name and Save; cancel another Open and confirm the current name stays. Validation: 41 focused checks and final full local suite3,244/3,244 PASS; git diff --check clean. Initial cache-contract failures exposed the older drawer Object Management import; both runtime loader URLs now match .1113 and the reviewed contract. Protected Multi and sharp-edge sources unchanged. Publication verified: runtime commit7f14e21d447eaabdbfc985b603f0a94dd3593e6e; Pages42556109744 succeeded. Cache-busted live version.json, index.html, Object Management, drawer and face workflow match tested main. Hosted Topology42556110002 was still running at this documentation update; final local full suite3,244/3,244 passed. Native filename acceptance remains pending.

---

# .1112 — eliminate Edge Classification repeated edge builds — 9 November 2026

User confirms continuous contact navigation is smooth; lifting/restarting and object-list actions lag, with Performance off and in Safari too. User requires preserving listeners and concave/quad correctness. Audit of release inspectors on a generated1000-quad grid measured ~1341ms total in Node, dominated by select-sharp-edges (~796ms), then vertex-valence/classification/cleanable (~140–150ms each). Harness omitted one unresolved dependency and one DOM-stub path; this is a source benchmark, not an iPad reproduction or complete release-handler profile.

The sharp-edge inspect loop already holds m.edges(), but calls m.edgeCrease(index), which rebuilds the entire list on each edge. .1112 reads the SAME creases Map via the SAME edgeKey using the current enumerated edge; legacy fallback remains for external meshes without the native map API. One edge enumeration per inspection replaces E+1. All listeners, timers, sync/apply owners, crease threshold and face-angle/topology classification rules are retained. Concave selection and quad-cleanup source/pins unchanged. Protected Multi transform untouched. Remaining vertex inspection costs are separate future targets; iPad end-to-end gain unproven.

Focused classification/release checks11/11 and full local suite3,243/3,243 pass; diff check clean. Repeated desktop harness: sharp-edge callback5.8ms versus796ms, measured aggregate551ms versus1341ms; remaining vertex inspectors dominate. These are synthetic source measurements, not native speedup claims. Hosted Topology42542754611 passed3,243/3,243 on runtime commitfe58b5054e144488303a6d26fe03b669e23bfc5c. Initial Pages42542754045 built successfully but deploy remained in progress when this documentation followup was prepared; deploy logs were unavailable (BlobNotFound), cause unproven. Verify the latest Pages deployment before release completion. Native1112 acceptance pending. Device: compare lift/restart orbit→pan→pinch and Object Browser open/select/delete; check sharp/smooth/creased/uncreased selection after crease changes and Undo/Redo; confirm concave selection and quad cleanup still behave. Then reset Performance and capture report. Native1112 pending; prior PASSes retained.

---

# .1111 — callback and scheduler diagnosis — 9 November 2026

User FAILs .1110 performance: possibly worse. Report records10 gaps/max3212ms and first-move event delivery1084ms; camera response remains0–2ms, texture decode15ms/display38ms and one29ms rebuild. No improvement or regression causality inferred from unmatched manual windows. .1110 copy-removal correctness remains covered, but performance gate is FAIL and latency cause OPEN.

.1111 extends existing opt-in Performance owner: complete main animation callback including controls.update, named recurring gizmo/origin/sweep/Clean View callbacks and monitor-refresh timings;100ms heartbeat records timer lateness separately from animation gaps. Last120 timings per owner,80 trace entries, callback spans>=50ms and timer lateness>=250ms. Hidden-document heartbeat pauses, Reset clears timing baselines, Close clears timers. Async browser work, uninstrumented handlers and GPU/compositor can still cause unexplained gaps; timing correlation alone is not attribution. Existing owners/scheduling retained; protected Multi transform untouched.

Corrected focused checks15/15 pass; initial full local run3235 PASS/2 FAIL exposed timer-count and Sweep cache-key/source-version assumptions. Both contracts corrected without runtime changes; final hosted Topology42535732491 passed3,237/3,237. Runtime commit d1320a07edde7986c1dc0d0273bed79edec83c21; Pages42535731949 succeeded. Native1111 acceptance pending. Device: same textured model → Performance Reset → orbit/pan/pinch and a short hands-off interval → download report; confirm navigation and controls remain usable. This is a diagnostic build, not a claimed performance fix. Prior PASSes retained; native1111 pending.

---

# .1110 — origin marker avoids mesh/history saves — 9 November 2026

.1109 iPad trace: seven long gaps, maximum2244ms, no rebuild/texture stages; one navigation submission2235ms overlaps2241ms frame gap. Two-finger movement-to-camera0–1ms. This does not prove the blocking owner. Code audit found origin marker updateMarker → activeObject → manager.objects → saveActive copying live mesh/settings/history every animation frame, including hidden component modes. .1110 exposes the existing manager activeObject identity through its API and uses it ONLY for the marker display read, after mode/camera guards. The origin module selection-ID wrapper also uses existing groupMetadata instead of the saving objects getter; it needs only IDs/group membership. Existing action-side activeObject reads and saveActive semantics remain. Original ensureOrigin retains lazy origin initialization and live-mesh fallback. No protected Multi transform change or new modelling owner. Device performance gain remains unmeasured.

Focused origin/cage checks pass14/14; corrected release/origin checks pass7/7. Initial local suite3235 PASS/1 FAIL was only a fixture key incorrectly expecting unchanged performance-core at1110 instead of1109; corrected fixture, runtime unchanged. Final hosted Topology42522798783 succeeded on release commit9758777a55d4875f01c62d10f3e527b247955a5a; Pages42522798112 succeeded. Protected Multi transform unchanged; diff check clean. Device: compare orbit→pan→pinch on the same textured model, confirm origin marker follows selection and Move/Undo/Redo, then reset Performance and download report. Native acceptance pending; .1104 spacing/.1102 scene and modes and prior Paint PASSes protected.

---

# .1109 — measure two-finger gesture onset — 8 November 2026

User confirms .1108 orbit is prompt, pan hesitates and pinch zoom hesitates longer. Its report has no stage/rebuild work, four long frame gaps (max 2302ms), and navigation-submit max11ms. This does not identify the delay cause or prove gaps occurred during gestures. Audit confirms main uses FreeOrbitControls, which preserves Three pointer ownership and customizes two-finger dolly/pan. Existing passive monitor now traces touch-contact, first-touch-move and navigation-onset intervals, contact count, controls enabled state and comparable event timestamp delivery age. Contact-to-move includes deliberate user waiting; timestamp age is not hardware-to-screen latency. No navigation behavior fix is claimed. Protected Multi transform and .1104/.1102 PASSes remain unchanged.

.1109 full local regression passes 3,234/3,234; diff check clean. Published runtime commit `5e2d9f0b8c046d36e4a31c0d99b809113a5dce28`; Pages run `42476135397` and hosted Topology `42476135706` succeeded. Device: reset Performance with textured model visible; orbit, pan then pinch; download report and describe delay. Native acceptance pending.

---

# .1108 — correlate pauses with stage timing — 8 November 2026

Current published release is .1108. Runtime commit `5601dda6e52bc0e7c898e5ed19ff7a1b16eb5e12`, tree `357ac8ab9f2d39c55306626d527d27057b969260`. The new .1107 iPad report has 1,002 vertices / 1,000 faces, 3 textures, 59.97 FPS and 17 ms p95. It records seven frame gaps >=1,000 ms (max 3,243 ms), navigation-submit max 3,243 ms, texture decode 3,253 ms and time-until-visible 3,274 ms. These aggregate values are close but have no timestamps; overlap and cause are unproven. Camera-change mean is 0.058 ms (max 1 ms); typical input-to-submit p95 is 10–11 ms. The report classifies two gestures as pan+zoom and none as pure zoom, despite 88 zoom update samples, so pinch was not isolated.

Build .1108 extends the existing opt-in Performance monitor with an 80-entry timestamped timing trace: stage start/end spans, >=1,000 ms frame gaps and >=250 ms navigation-submit spans. It is intended to show temporal overlap, not prove causality. The existing model/render/navigation owners remain authoritative; no optimization, GPU/compositor conclusion or WASM gain is claimed. `src/multi-object-transform.js?v=0.36.1.0` remains protected and unchanged.

Runtime markers and relevant cache pins are .1108. Focused performance/release checks pass 23/23; full local `npm test` passes 3,233/3,233; `git diff --check` is clean. Hosted Topology run `42473921978` passed 3,233/3,233; Pages run `42473921522` succeeded; the live app displays `v0.36.18.1108`. Native .1108 acceptance is pending.

Device check: open VIEW → Diagnostics → Performance, reset after the textured model is fully visible, perform separate orbit, two-finger pan and pinch, then download the report. Compare `timingTrace` start/end intervals for texture stages, frame gaps and slow navigation submits. Keep pure pinch stationary at the midpoint if possible. Confirm visible model and controls remain usable. GPU execution and browser/compositor presentation remain unmeasured.

---

# .1104 — top Snap gap and left-rail alignment — 8 November 2026

Current main advances from .1103 to .1104. User reports the .1103 spacing is not yet right. Screenshot diagnosis: `#viewportWrap` already starts below the topbar, but General Settings added the topbar height again to the Snap box's local `top`, leaving a visibly oversized gap. In Focus view, the existing mode dock is at `left:8px` while the rails remain at `left:16px`. .1104 places the top Snap box at `top:8px` inside the viewport and moves both rails to the existing Focus dock's `left:8px`. Existing 8px lower gaps and equal rail widths remain.

Only the existing General Settings placement rule, compact toolbar owner and their loader pins change. No renderer, scene/model state, mode-button owner, right-side UI, or Multi transform changes. Keep Snap and action boxes as separate viewport children. User confirms .1104 spacing PASS; protect the corrected Snap top gap, Focus alignment, rail widths and lower gaps along with the scene display and mode-button PASSes. .1103 spacing remains incomplete and is not a PASS.

Release markers and affected parent/child cache pins are .1104. Focused toolbar/release checks pass 34/34; full local `npm test` passes 3,224/3,224; `git diff --check` is clean. Hosted Topology run `42448808630` passed 3,224/3,224; Pages run `42448808498` succeeded. Protected `src/multi-object-transform.js?v=0.36.1.0` remains untouched. User has accepted .1104 spacing; the next priority is a controlled Performance capture while orbiting/panning/zooming an already-textured model, using the existing VIEW → Diagnostics → Performance owner. Decide on an optimization only after the report identifies repeated decode or costly preview/render work.

---

# .1099 — measure imported UV texture delay — 7 November 2026

Build .1099 adds opt-in timings to the existing VIEW → Diagnostics → Performance monitor for imported UV images. It measures each image's decode/preparation wall time, including async browser bitmap decoding, and elapsed time from UV overlay construction until the overlay is enabled and replaces the grey body material. Existing rendering/import ownership and visibility behavior are unchanged; this is diagnosis, not an optimization. Surface-enable time is not proof of when the next GPU frame has finished drawing.

Audit found the authoritative flow in `src/render-modes.js` and `src/uv-image-surface-preview.js`: the original UV overlay starts hidden and only replaces the grey body after required source images decode. The prior `uv-preview` stage measured synchronous preview setup and omitted that asynchronous wait. .1098 report: iPad Chrome, 1366×886/DPR2, 1,002 vertices/1,000 faces; 81 rebuilds averaged 56.877 ms (max1,150), Scene hooks47.432 ms (max1,139), cage8.049 ms, UV preview4.481 ms, render mode4.815 ms; 120 frame intervals averaged8.342 ms (p95 9). The report is INCONCLUSIVE for performance comparison: operation sequence was not recorded and no matching before/after workload exists. These aggregate values do not establish a speedup or cause. Raw user report/model stays private.

Device check: enable VIEW → Diagnostics → Performance, Reset, import the same UV-painted NOM/GLB, wait for its image, then use Performance Lab → Download viewport report. Inspect `texture-decode` and `texture-display` mean/max/sample counts. `texture-display` starts when the overlay is constructed and ends when it is enabled; `texture-decode` spans source preparation and async decoder wait. Repeat the same import for a useful comparison. Confirm the model remains textured and paintable. Keep report operation sequence and model/settings consistent. No optimization or WASM gain is claimed until measurement identifies a bottleneck and a controlled comparison demonstrates improvement.

Protected: .1097 cage/group behavior and all-mode picking; .1096 Performance Lab; .1095 two-sided imported Colour Paint; prior navigation, selection, Undo/Redo and Paint PASSes; `src/multi-object-transform.js?v=0.36.1.0` remains byte-identical. Runtime release markers are .1099. Changed runtime owners are performance monitor/core, shell comparison and render-modes → UV image surface. The existing shell/drawer/face-workflow release-version loader chain is refreshed to .1099; unchanged Multi remains pinned at .1098. The protected Multi transform remains byte-identical. Full local suite passed 3,216 / 3,216 on runtime commit `80cd97abe82d73f7e72bef0ecbe9a5cfed8f867e`; `git diff --check` was clean. Hosted run `42424611168` initially reported 3,215 / 3,216 because the test harness used 100 immediate turns while async PNG preparation ran. Test-only fix waits for a decoder-start event. GitHub API tree creation briefly produced an incomplete intermediate commit `db008449`; it was repaired by `167d909cc44eeee4d0be8823659c42651e2cfa7b`, which restores the full tree from .1099 plus the fixed test. Current `main` and local checkout are complete and clean. Final hosted Topology `42425598493` passed 3,216 / 3,216; Pages `42425597657` succeeded; live .1099 marker, changed runtime assets and handoff files byte-match the repo. Focused corrected suite passes 19 / 19. .1098 native acceptance and .1099 device acceptance remain pending. Standing approval to push and publish future BoxLab releases remains active.

---

# .1097 protected native PASS — dense-model comparison still pending — 7 November 2026

User confirms `.1097 PASS` and supplies a viewport report. Protect native behaviour, all selection modes/group visibility/Undo and imported Paint checks alongside prior PASSes. This accepts the repair's behaviour; do not infer a measured dense-model speedup from this report.

Received .1097 report: latest active mesh8 vertices/6 faces, Undo3;98 rebuild samples, mean2.112 ms/max11 ms; cage mean0.255 ms/max3 ms. Last120 frame samples:16.825 ms mean (~59.44FPS), p9522 ms. Earlier .1096 report's latest active mesh was1,002 vertices/1,000 faces, with6 rebuild samples averaging312 ms and cage298.333 ms. Same browser/viewport/DPR, but different latest mesh counts and unknown mesh/mode distribution across each retained timing window. Therefore these are NOT a controlled before/after pair; no percentage gain, capacity promotion or WASM performance PASS is established. Raw report/browser identification remains private; only aggregate evidence is recorded.

Next measurement uses existing .1097; no new build is needed: activate the same1,000-face imported model, match prior mode/settings, Reset Performance AFTER activation, select/edit/Undo/Redo several times on that model, then Download viewport report before switching back to the cube. Confirm report still identifies1,002 vertices/1,000 faces. Compare cage and total rebuild cost only after workload equivalence. Existing Node A/B correctness/copy-count evidence remains valid; target-iPad dense speedup is unquantified. Do not choose another optimisation/WASM kernel until this comparison or equivalent matched workload evidence is available.

No runtime changes or new release for this acceptance record. Current live build remains .1097.

---

# .1097 — remove cage-triggered mesh/history copies — 7 November 2026

`.1096 PASS` is protected, including its Performance Lab and native report exports. Actual iPad evidence: 1,000-face scene averaged312 ms/rebuild, of which cage/highlights298.333 ms (~95.6%); geometry1.333 ms. This build follows the first measured JavaScript bottleneck fix (B1) in the WASM roadmap. No WASM kernel is promoted without target-device evidence.

Audit main `d3396cdda49dcf5b9699defe83198295da338d3e` found the repeated write: every original addCage edge/vertex/picker/batch root.add passes through Multi's existing render observer, which reads Object Selection.wholeGroupId. Its original selectedWholeGroupId → selectedObjects/groupMembers → manager.objects chain calls saveActive, cloning active geometry AND every Undo/Redo mesh on each proxy addition. Existing cage batching does not remove this group-context read. Do not reimplement cage batching or replace picking as a remedy.

Narrow repair in the two original owners: Multi exposes groupMetadata(), freshly deriving only id/groupId from its authoritative objects array without saveActive or mesh/history/settings access. Original selectedWholeGroupId uses that metadata for selected/full group membership, with the old objects API fallback for legacy managers. Explicit chosen arrays retain their original meaning. No cached membership or parallel scene model. Original manager.objects getter and saveActive, scene/activation/export/history transactions remain intact; body insertion still synchronizes once. Main addCage, every picking proxy, batches, geometry/material/raycast contracts and input handlers are unchanged. Protected multi-object-transform.js remains byte-identical at 0.36.1.0; Paint sources and ownership remain unchanged.

Evidence: 12 new production-owner cases exercise actual addCage/face pickers, Multi observer, saveActive/captureHistory, group reader and real Three geometry. Exact proxy geometry/style/visibility and ray hits match for all four modes, whole-group/ordinary selection; hidden/solo exclusion retained. Metadata cannot touch linked/reference geometry/history/settings, returns non-aliasing fresh data and follows membership/scene replacement/empty selection without cache invalidation. Legacy fallback covered. 133 focused checks pass across this suite, group UX/persistence/context, linked instances, Paint ownership, existing monitor/cage and ALL release/checklist/cache tests.

Reproducible interleaved A/B: node scripts/benchmark-cage-group-1097.mjs; frozen exact .1096 group reader in test fixture. Real body observer + complete cage construction with one Undo mesh; two warm-ups/five repeats each. Node CPU medians:400 faces147.37→19.25 ms (-86.9%);1,024 faces606.24→46.38 ms (-92.3%). At1,024 faces saves4,227→1 and mesh/history clones8,454→2. Exact paired proxy snapshots match. Report docs/performance-cage-group-1097.json contains raw timings/counts/scope. Excludes other Group hooks, GPU, full app, source model and iPad timing; decision INCONCLUSIVE pending same-device report. No claim of improved safe editable capacity or total RAM. Raw user reports/model remain private; only prior aggregate iPad evidence is recorded.

Release .1097 markers, shell test-list/provenance and both canonical release-version loader paths/parents refreshed. Only changed functional owners Multi/Object Management get new pins; unchanged main/cage/Performance Lab/Paint assets retain their accepted URLs. Hosted completion: runtime commit `022d790e7ca79e24cd6ad0e1f3fb856e6cec66f2`, Topology `42368562276`, job `128391734922`: 3,211 PASS / 0 FAIL. Identical runtime published from docs-only commit `50ccbf4ddbb741db752ba36e768326b7b256879a`; Pages `42369028258`, deploy job `128393207893`, succeeded. Eight cache-busted live files (version/index, Multi, Object Management, checklist, drawer, face workflow and release owner) byte-match source. Initial Pages `42368561913` built but deploy remained in progress while live stayed .1096, then was cancelled/superseded by the fresh publication. Its in-progress logs were unavailable (BlobNotFound); cause is unproven. No functional changes were made during publication retry. Main/cage, Paint, Performance Lab and protected Multi transform retain their accepted sources/pins. Same-model iPad report remains the performance gate. Native .1097 acceptance pending.

Device gate: same model/settings as .1096 → VIEW → Performance → Reset; select/change selection/edit/Undo/Redo several times, then Lab → Download viewport report. Compare cage/rebuild against298/312 ms baseline. Check Vertex/Edge/Face/Object picking and gizmo, ordinary/group selection with suppressed group cage, hide/solo restore, and imported Paint remains usable. Preserve all prior PASSes. Next optimisation/WASM decision follows actual iPad report; further Paint features deferred.

---

# .1096 protected native PASS — iPad performance evidence — 7 November 2026

User confirms `.1096 PASS` and supplies both baseline and live viewport JSON reports. Protect the baseline lab, export controls and accepted ordinary navigation/Undo behaviour. This accepts the measurement build, not a speedup or increased editable mesh capacity. No runtime changes or new build in this acceptance record.

Measured iPad Chrome, 1366×886 at DPR2: 10k-triangle fixture CPU samples [2,2,2,3,2] ms; median 2 ms, p95 3 ms; input fingerprint b5ae5c54, output ead56015, CPU position/normal bytes 720,000. The supplied report has no comparable stored baseline: no before/after performance gain can be calculated. Original uploaded reports remain private; retain aggregate evidence here, not model geometry or raw browser identification.

Actual scene snapshot: 1,002 vertices / 1,000 faces; 6 rebuilds averaging 312 ms (max347). Cage/highlights mean298.333 ms (max322), body geometry1.333 ms (max3), scene hooks9.833 ms (max17), inactive0.25 ms. Cage accounts for approximately95.6% of mean rebuild time. Last120 frame intervals average16.675 ms (~59.97FPS), p9517 ms; latest CPU render-submit2 ms,7 draw calls,6,006 rendered triangles and2,007 renderer geometry resources. These frame samples do not erase the measured ~0.3-second rebuild stalls, and resource counts are not RAM bytes. Counts describe this captured scene only, not an upper mesh-capacity test.

Next `/nextbuild` priority: profile and repair the authoritative addCage/selection-highlight path, including hidden picking geometry and repeated topology work, while retaining existing cage batching and picking semantics. Main addCage still constructs per-edge inputs before batching and includes face pick/highlight work; the aggregate cage phase alone does not identify the exact subroutine. Measure the same user's scene/settings before/after, preserve selections, all modes, Paint, Undo/Redo and protected Multi transform. Do not accelerate triangle-normal packing in WASM merely because it has a baseline: present evidence ranks cage rebuilding first. Further WASM kernel promotion requires measured end-to-end gain and correctness; Paint expansion remains deferred.

---

# .1096 — performance baseline lab (B0) — 7 November 2026

User confirms `.1095 PASS`; two-sided imported colour Paint is protected. User reprioritizes dense imported-object performance ahead of further Paint work. The user's WASM handoff starts at B0: baseline before a compiled kernel. No WASM or modelling algorithm change in this build.

Audit current main `814b1550`: original opt-in Performance monitor is under VIEW → Diagnostics (not File, despite older handoff wording). Existing stages already distinguish display, body geometry, scene hooks, inactive bodies and cage; existing cage batching/SubD caching remain intact. `EditableMesh.triangulatedGeometry` is the authoritative body packing/allocation/normal owner. No measured hotspot has yet justified a WASM candidate.

Extend only the existing panel with lazy-loaded Performance Lab. Separate versioned irregular shared-vertex triangle fixtures: 10k/50k/100k. Two warm-ups and five measured repeats call the actual body builder; hash/check output every repeat, dispose temporary geometries, yield between runs and cancel on Close/background or Cancel. No fixture is inserted into the user's scene; no model/history/selection mutation. Report contains deterministic fixture/output fingerprints, raw timings, median/p95, scoped CPU position/normal bytes, browser/viewport metadata, release and pre-benchmark monitor snapshot. Optional same-device baseline storage compares only matching protocol/input/output/environment and reports descriptive percentage change. Always INCONCLUSIVE: no candidate or end-to-end performance/capacity PASS claimed. Memory is not total RAM. Renderer counters are not GPU timings.

Download JSON exports fixture report. Download viewport report exports current monitor counts/timings without model geometry, so the actual slow imported scene can be diagnosed. Reports stay on device until the user shares them. Storage refusal and cancelled runs are handled. Monitoring stays opt-in; fixture code loads only when the panel opens. No new renderer, pointer handler, mesh limit, Paint budget or modelling kernel. Protected Multi transform remains byte-identical at 0.36.1.0. Changed monitor/child pins and release contract reviewed.

Validation: 48 focused checks pass (five new lab cases plus existing monitor, phases/cage and release contracts). Covers real-owner repeated output/disposal, read-only fixtures, cancellation/output mismatch, timing statistics, exact comparison guards, UI JSON export, storage refusal and detached-panel refusal. Reproducible Node baseline: `node scripts/benchmark-dense-body.mjs`; example report in `docs/performance-1096-node-baseline.json`. It is CPU-only Node evidence, not iPad performance. Hosted completion: final runtime commit `487c2508d07c6544e501374e09399ab1d82f1ccf`, Topology `42365645271` job `128383010256`: 3,199 PASS / 0 FAIL. Pages `42365644696` succeeded. Nine cache-busted live files (version, shell, monitor, lab UI/core, checklist, release owner, drawer and face workflow loader) byte-match source. Cloud Chrome confirms live .1096 lab open/run, kept baseline/repeat comparison and JSON download. Its WebGL context is disabled (also on .1095), so cloud checks do not establish viewport rendering/navigation acceptance. Native iPad measurement received; user confirms `.1096 PASS` (see acceptance record above).

Release audit lesson: first hosted `42364790801` had five release/checklist failures (3,194/3,199 passed), then `42365247854` had one current release-pin failure (3,198/3,199 passed). Lab cases passed in both. Correct the actual shell-comparison identity and preserve old .1095 checklist provenance; update BOTH direct and nested canonical release-version URLs, face-workflow-layout parent and drawer parent to .1096. No assertions were weakened. Run all `tests/release*.test.mjs`, shell comparison, performance and displacement marker tests together for future bumps: final local 48/48 PASS. First Pages run was cancelled and superseded. The accepted .1095 Paint/interaction sources remain untouched; protected Multi transform is unchanged.

Next device gate: VIEW → Diagnostics → Performance → Performance Lab. Run 10k, Keep as baseline, repeat, Download JSON; advance to 50k if comfortable. Cancel a run/Close and confirm original scene/navigation/Undo still work. With the slow imported model, Reset, orbit/edit briefly, then Download viewport report. Share reports before selecting the first optimisation/WASM candidate. Further Paint expansion deferred. `.1096` native acceptance is user-confirmed PASS and protected; see measured next target above.

---

# Session checkpoint — .1095 protected PASS; performance is next — 7 November 2026

User confirms `.1095 PASS` and explicitly prioritizes dense imported-object performance ahead of further Paint features. Protect two-sided imported colour Paint and earlier accepted behaviour.

Next `/nextbuild`: start the WASM performance roadmap at B0. The user's BOXLAB_WASM_PERFORMANCE_HANDOFF.md explicitly starts with baseline instrumentation, repeatable fixtures, JSON export and target-iPad measurement before a compiled kernel. Audit found the existing opt-in File → Performance monitor already records display/body/scene/inactive/cage CPU stages, frame intervals and renderer counts. Extend that owner; do not create a second monitor or modelling kernel. EditableMesh.triangulatedGeometry is the existing body packing/normal owner. Cage batching and SubD caching already exist and must not be reimplemented. No measured bottleneck or WASM speedup has yet been established.

This session's workspace became unavailable before implementation could be written or tested. No .1096 runtime build was published; live remains .1095. The drafted baseline lab is NOT repository code. Resume from main, implement the narrow B0 lab, verify correctness/cancellation/report export and ordinary app behaviour, then publish through the normal checks. Do not claim an optimisation or larger editable capacity from a CPU microbenchmark. Record CPU buffers as scoped proxies, not total RAM, and require same-device end-to-end evidence before promoting any WASM candidate.

---

# Current build — .1095 two-sided imported colour Paint — 7 November 2026

User confirms `.1094 PASS` for retaining Paint on object taps and using Done/the four bottom mode buttons as exits. Protect that behaviour alongside `.1093` supported imported colour Paint, `.1091` seams and earlier native PASSes. Remaining user report: `Stephane.nom` cannot enter Paint despite valid UVs.

Actual private file audit: 1,002 vertices, 1,000 faces, one opaque 1024² PNG (1,119,845 encoded bytes), UV coordinates inside the 0–1 tile, and `nomadMaterial.two_sided=1`. The imported-colour adapter rejected `source.doubleSided`; changing only that flag made the original file eligible. The UVs and resolution were not the blocker. Never commit the supplied model or portrait.

`.1095` removes only that sidedness refusal for otherwise supported imported colour textures. Pass the existing source flag into both initial/channel and lit Paint materials. Carry it through export-local material metadata; GLB writes doubleSided and includes it in material deduplication, NOM writes two_sided=1. Save/Open retains the original imported payload/flag and authored pixels through existing pools. Opacity still enables its existing two-sided transparent path; opaque two-sided materials keep depth-write and opaque rendering. One-sided controls retain their previous behaviour. Other material/UV/map/size guards stay intact; no schema, texture-budget, topology, camera, input or modelling-kernel changes. Main/Multi/Object-mode-retain assets stay pinned at accepted .1094; protected Multi transform remains at 0.36.1.0.

Focused validation: 51 PASS / 0 FAIL across imported textures/project/both actual exporters, Paint mode ownership, UV padding, image resources, opacity and release contracts. Two new synthetic NOM/GLB cases check two-sided initial/lit preview, opaque depth settings, source pixels, Save/Open and both writer flags; existing one-sided cases assert false/not-on export flags. Local private-file integration opens Stephane.nom at 1024², renders with DoubleSide, commits a stroke and leaves original image bytes exact. This is integration evidence, not native iPad acceptance. Hosted Topology `42359449442`, job `128364498292`, runtime commit `98b5d43dbed480e599cd8fa26793972221b0e5b8`: 3,194 PASS / 0 FAIL. Pages `42359448474` succeeded. Cache-busted version/index and ten import/Paint/export modules (12 files total) byte-match source. Native `.1095` acceptance pending.

Next: import Stephane.nom on iPad, enter Paint without reprojection/clearing, paint/Undo/Redo/Done/reopen and Save/Open; inspect NOM/GLB round-trip including sidedness. Preserve `.1094` mode behaviour. Continue remaining imported PBR/transform coverage before measured performance/WASM work.

## .1094 — previous release, protected native PASS — 7 November 2026

User confirms `.1093 PASS` for imported colour-texture Paint, preserving original image/UVs, new strokes, Done/reopen, Save/Open and NOM/GLB round-trip within the documented single-map scope. Protect that result alongside `.1091` seams, `.1090` live Paint visibility and `.1088` Facegroups. New interaction requirement: object taps must stay in Paint; Done or the four bottom mode buttons exit.

Audit found independent object activation in `multi-object.js` and ordinary selection/transform entry in `main.js` still ran on events that Paint intentionally leaves available for navigation. Those paths could activate another object or rebuild the active body and invalidate Paint. Guard the existing object activation owner, pending touch completion and original canvas selection entry when Paint is active, without consuming navigation events. Direct Outliner activation is also guarded; forced lifecycle replacement retains its existing path. The old deferred Object-mode restoration now yields while Paint is active so it cannot synthesize a mode-button click.

The original Paint mode-button capture listener previously blocked every selection-mode change and demanded Done. It now closes Paint and allows the original Vertex/Edge/Face/Object click action to continue. Done, background palette access, existing Undo/Redo/history reopening and lifecycle cancellation remain original owners. No new pointer consumer, modelling kernel, camera control or history transaction. Keep protected `multi-object-transform.js?v=0.36.1.0` unchanged.

Focused validation: 40 PASS / 0 FAIL across seven new ownership cases, original touch activation/navigation, Paint strokes, history/contact/pressure and release contracts. Covers pen/mouse/touch with Multi on/off, queued pre-Paint touch, direct activation, all four mode exits, original canvas selection and delayed Object restoration. Hosted Topology `42356365552`, job `128355227218`, runtime commit `33fdbb20822661fc427bb32cdcceba9a55c82af4`: 3,192 PASS / 0 FAIL. Pages `42356365346` succeeded. Cache-busted version/index, main, multi-object, object-mode-retain, viewport-paint and drawer-ui (seven files) byte-match the published source.; user confirms `.1094 PASS`; mode ownership is protected.

Next: device object taps and finger navigation stay in Paint; each bottom mode button exits to its requested mode; Done exits and completed paint survives. After acceptance return to remaining imported material coverage before measured performance/WASM work.

## .1093 — previous release, protected native PASS — 7 November 2026

`.1091` image-seam repair is user-confirmed PASS and protected, alongside `.1090` Paint visibility and `.1088` Facegroups. User requests painted UV NOM/GLB import as the next build.

Audit found imported encoded images and native colour inspection already retained by the original import owners, while Paint/project eligibility deliberately excluded every embedded image. `.1093` adds a bounded seed adapter using the existing UV material source resolver and editable-image decoder. Supports independent opaque single-material NOM/GLB UV0 colour maps, square 512 or 1024, PNG/JPEG up to 2 MiB encoded, unchanged 0–1 UVs. Multiple materials, extra PBR maps, unsupported texture transforms/attributes, two-sided/unlit materials and true native colour transparency remain refused before mutation. GLB OPAQUE and native colour-alpha-off ignore alpha using the original opaque PNG conversion. Native colour-alpha-on requires decoded pixels fully opaque. This is colour-texture painting, not full imported PBR editing.

Opening decodes a transient base, bakes material colour factors in linear light and seeds the existing layer; no resource/checkpoint until the first edit. Original encoded image/UV payload stays intact. First stroke creates the original Paint resource/history transaction, and Save/Open carries original import plus edited pixels through existing pools. Existing export owners use composed paint. Source roughness/metalness constants are preserved in preview and colour-only NOM/GLB export; authored scalar maps remain authoritative. Supported converted native NOM colour can export to GLB; other native PBR payloads retain their original export refusal. Retire the native image preview only when the Paint surface takes over, avoiding competing overlays. Stale target/channel changes or closing during decode cannot open/publish a late session. Source files, kernels, project schema and budgets remain unchanged.

New integration tests exercise NOM/GLB at 512/1024, exact initial pixels, no opening history/resource, original image preservation, stroke and untouched pixels, Save/Open and prepared colour export, factor conversion, rejected transforms/maps/transparency and cancellation during decode. Focused validation: 37 PASS / 0 FAIL across imported textures, existing imported UV Paint, seam padding, Paint/image export and release contracts. Hosted Topology `42351396825`, job `128340123666`, runtime commit `3e09b066be0a59ca4592a64c854fe6b775286ed4`: 3,185 PASS / 0 FAIL. Pages `42351396724` succeeded; cache-busted version/index and ten import/Paint/export modules (12 files total) byte-match source. Local/main trees match. `.1092` was an intermediate build, superseded by the fresh `.1093` cache graph and export closure; no `.1092` native PASS is inferred. User confirms `.1093 PASS`; imported colour-texture Paint is protected.

Next: device import a compatible painted NOM/GLB, paint over it, Done/reopen, Save/Open and export/reimport. No need to recreate UVs. Continue remaining textured-material coverage before performance/WASM benchmarks.

## .1091 — protected native PASS

User confirms `.1091 PASS` on 7 November 2026. Protect the image-seam repair, existing saved-image workflow, Paint/history/Done-reopen and NOM/GLB round-trip acceptance. Next priority: imported textured NOM/GLB Paint, followed by measured performance/WASM work. No new runtime build for this acceptance record.

# Current build — .1091 image seam padding alignment — 7 November 2026

User confirms `.1090 PASS`; protect immediate Brush/Fill viewport visibility, Done/reopen/history and the earlier `.1088` Facegroups PASS. Remaining report: an image placed with Paint + Image on a Nomad facegroup-unwrapped sphere has thin dotted seams after Done. The supplied private `.boxlab` reproduction contains 98 vertices, 96 quads, 1024² colour and a retained editable image recipe; do not commit the user project or portrait.

Audit found `projectPaintImage` samples `(pixel+.5)/size`, while the padding coverage mask used `pixel/(size-1)`. On the supplied face-corner UVs those masks disagree on 3,124 texels (1,229 blank gutters incorrectly protected, 1,895 image-covered texels treated as gutters). `.1091` repairs only padding coverage bounds and sample coordinates to match image projection. Original filter/brush domain coordinates remain unchanged. Existing source pixels, alpha, image recipe, UVs, topology, history and 1024² cap remain intact; live Pencil preview still avoids per-frame padding.

Focused padding/live-preview/release tests pass 18/18; additional image projection/wrapping/rasterization tests pass 18/18. Surrounding image-resource/export tests passed 21/21 (overlapping coverage). The strengthened thin diagonal fixture fails six gutter samples with the previous code and passes with the repair; final padding suite passes 6/6. Supplied-project padding changes 12,205 gutter RGB texels without alpha/source mutation; old versus corrected derived outputs differ at 4,817 RGB texels. Runtime hosted Topology `42345128728` passed 3,178/3,178. Pages `42345450668` succeeded on `f04a6c2d93f9560b9c6cfcff15db6f0f9fadf6c8`; live version/index and five affected Paint assets match source. Final strengthened-fixture hosted run `42345451098` (job `128322079814`) passed 3,178/3,178 with zero failures. Native visual acceptance remains pending.

Next: inspect the supplied project after Done, orbit/zoom, image edits and NOM/GLB export/reimport. After `.1091` native acceptance continue imported textured NOM/GLB Paint, then performance/WASM benchmarks.

# Current build — .1090 live Paint viewport refresh — 7 November 2026

`.1088` repeated-name Nomad Facegroups remains a protected native PASS. `.1089` added four-texel RGB dilation for committed Paint preview and GLB/NOM export, but the user reports a native FAIL: paint updates the material layer list while the viewport stays unchanged. Root cause found in `src/paint-target.js`: the active Paint surface explicitly disables padding to avoid per-frame dilation, but its no-padding branch returned the source without copying changed in-place pixels into the persistent display texture. The editable resource/layer data and thumbnails updated, while the model map remained stale.

`.1090` fixes that existing preview owner: with padding disabled, copy the current source pixels into the display texture and mark it dirty; the four-texel padded path remains unchanged and is still used for committed preview/export. Added coverage for same-buffer live updates and a real viewport stroke asserting display-texture bytes match live and committed Paint pixels. Do not rerun padding on each live Pencil frame. Keep source bytes, UVs, alpha, history, export behavior, and 512²/1024² caps unchanged. Keep `src/multi-object-transform.js?v=0.36.1.0` untouched.

Focused validation: 33/33 pass across live preview and padding checks, real viewport paint, export and image-resource paths, and reviewed release/cache contracts. `.1090` is live: Pages run `42337036973` succeeded, and cache-busted `version.json`, `index.html`, Paint target/core/UI, Render Modes and test-list bytes match the repository. Hosted Topology rerun `42337591263` (job `128297928568`, commit `311209e7024a530ae577962808ee3cd367bb7e75`) passed **3,177/3,177, zero failures**. The first `.1090` hosted failure was a stale historical `.1041` test hard-coding `.1089` for the current release and shell-comparison pin; it now reads `version.json` and compares the pin dynamically. Pages run `42337590652` also succeeded after the test correction. The older `.1089` failed-run log endpoint still closes before returning its body; its original cause remains unknown. Native iPad/Safari acceptance remains pending.

2048² remains out of scope: one RGBA map is 16 MiB before layers, working/history buffers, GPU copies or exports. Existing budgets do not measure total iPad/browser memory; no telemetry establishes ordinary use is at the browser ceiling. WASM may accelerate measured CPU work, but cannot reduce texture bytes or browser/GPU limits. Keep imported textured Paint ahead of WASM benchmarking.

## Current next step — hands-on check `.1090`

On iPad/Safari, verify Brush and Fill edits appear immediately, match the layer thumbnail, and remain after Done/reopen. Recheck the `.1089` edge-padding benefit and NOM/GLB export/reimport. After native PASS, continue imported textured NOM/GLB Paint before WASM feasibility work. `.1088 PASS` remains protected; `.1089` viewport visibility is a recorded FAIL; `.1090` native acceptance is pending.

## .1074 — brush controls and Pencil onset — 4 November 2026

.1073 native FAIL: strokes started at the upper right with Size 256 and a large head. The first moving pressure sample could still stamp an oversized head. .1074 confirms it against the next distinct moving sample and uses the lower reading for the initial segment. Later samples retain normal dynamics. Taps retain release behaviour.

Brush tip settings are visible in Brush controls. Independent Pencil Size and Opacity toggles use the sliders as ceilings. Size 256 gives the full size range. Defaults remain pressure sizing on and opacity dynamics off. Fill uses slider opacity and hides pressure options.

Native gate: test light Size 256 strokes with both brushes, all four toggle combinations, deliberate taps and combined channels. User device PASS for .1074 on 4 November 2026. Pencil stroke onset no longer produces the large dab. Protect the two-sample onset handling and independent Size/Opacity pressure controls. Standing main/Pages push authorization applies.

## .1073 — defer the positive Pencil-down stamp — 3 November 2026

USER .1072 FAIL: screenshot visibly reports v0.36.18.1072 and shows round thick caps followed by thin strokes. Zero-pressure/stale-pressure handling was insufficient. Do NOT claim .1072 repaired the native onset, or explain this as stale cache. Auto removal remains retained (14 sliders), but no unrelated device PASS is inferred.

Audit found createStroke.start always emits an immediate dab. The main painter still called it on every positive initial event; a large first reported pressure followed by light movement therefore permanently stamped the cap. No actual device event-pressure trace was supplied: a high-positive-down/light-motion stream reproduces this failure pattern, but is not a claim about Safari's exact reported values. Existing .1072 tests exercised zero starts and genuine constant-low starts, not a positive first-sample spike or uncommitted preview pixels.

Repair only original viewport UI/painter owners. Pencil input marks deferPenStart; mouse/direct API strokes remain immediate. Pencil down claims/captures the existing Paint contact and suspends orbit, but does not start the original BoxLab/Klecks path or stamp visible pixels. Stationary samples update the latest pressure without ink. On the first positive moving sample, start the SAME path at the contact origin using the MOVING sample's pressure at both ends of that first segment, discarding the unsettled down pressure. If the origin was unpressured, start at the current pressured location so no bridge is painted across unpressured travel. No timer, artificial pressure floor, motion threshold or new input owner.

A deliberate stationary tap stamps on release with the latest pressure from that contact; an all-zero contact still creates no pixels/resources/history. Pending cancellation/lost release disposes the same original transaction and restores controls. Fill and image placement retain their existing immediate pressure-independent paths. All multi-channel scratch layers share the same deferred path. No-op finish now refreshes the original material preview after discarding scratch layers, so a pending/no-ink contact cannot leave a temporary scalar preview displayed. Existing single checkpoint, stencil/alpha, tool/radial/camera and gizmo owners remain. Native acceptance is still required.

Three new integration tests use the actual UI and painter: .9 down followed by .035 motion must match a .035 reference PIXEL FOR PIXEL in Colour/Roughness/Metalness, in BOTH brush paths; draft viewport texture must remain white on down (not merely resource undefined until commit). Stationary .9→.04 settling remains visibly unpainted until release and matches a .04 tap; pending positive cancellation with pressure sizing disabled leaves no resources/history and restores controls. Prior .1072 zero onset/no bridge, .1047 Paint-not-orbit/Done-reopen, .1059 colour-focus/lost-release and all-channel tests remain active.

Focused: 23 PASS / 0 FAIL across onset, existing pressure/contact/all-channel cases; 14 release/cache/radial checks PASS / 0 FAIL. Only main viewport/painter and release loader pins refresh to .1073; original raster kernel .1071, stroke/Bezier .896, 14-control adjustment UI/helper .1072, importer .1070, camera .1057, edge .1062, palette .1061 and protected Multi1.0 remain unchanged. No broad UI cleanup or parallel stroke implementation.

Validation complete: 37 focused checks PASS; hosted full regression 3156 PASS / 0 FAIL (run 41635394374, job 125915185206, runtime commit bb9ea4fb34d965a51b00619c844a4bd21d1c28fe). Pages run 41635392457 succeeded. Live version.json, index.html, viewport-paint.js, viewport-paint-core.js and shell-comparison.js bytes match the .1073 runtime sources. Native Pencil acceptance remains PENDING; no device PASS inferred. Device: repeat the long light lines from the supplied .1072 screenshot; first moving stroke should not acquire a large round head. Firm-to-light starts; deliberate tap/lift (tap inks on release), both brushes, combined Colour/Roughness/Metalness, Undo/Redo, Done/reopen and finger navigation. Next: native onset feedback; if failure remains, collect first-event pressure/motion evidence before another speculative algorithm change. Earlier native adjustment/import/layout gates remain pending. Standing direct-main push/publish authorization remains active.

## .1072 — first-contact Pencil pressure and removal of Auto — 3 November 2026

User reports an unwanted dab on the first touch even when lowering Pencil lightly. During this same build user explicitly requests removal of the useless Auto slider. No .1071 device PASS inferred; .1070 import/.1068 layer layout and .1071 native adjustment gates remain pending. .1069 Home Screen and earlier functional PASSes stay protected.

Audit found the authoritative viewport point adapter initialized lastPressure to 1, ignored zero pressure, and substituted previous positive pressure or 1 for first contact. A zero-pressure Pencil down could therefore stamp a full/stale-size brush immediately. Reset pressure to 0 on each fresh Pencil down (including lost-release recovery). Finite current pressure, including zero, updates the per-contact value and is clamped to 0–1; missing initial pressure stays zero. Only pointer-up retains last current-contact pressure to finish the existing tail. Mouse still uses 1. No arbitrary dead zone, delay or minimum-force threshold was added; actual low positive pressure remains low.

Original viewport painter now skips zero-pressure sampled dabs even if pressure→size is disabled. Its existing stroke stores waitingPressure until the first positive sample, then restarts the SAME original path at that actual location. Stationary pressure rise therefore paints intentionally without requiring pointer movement; unpressured travel does not draw a bridge from the initial touch. Both BoxLab/Klecks, multi-channel scratch layers, cancel/missed-up recovery, stroke history, contact capture and navigation owners remain original. Fill and image placement retain their pressure-independent behaviour. No raster kernel, camera, gizmo, mesh or new raw-pointer owner.

Remove Auto from the shared PAINT_ADJUSTMENTS descriptor and delete its unused histogram/percentile transform. Native panel therefore shows exactly 14 sliders; all remaining settings, cached filters, Before/Reset/Cancel/Apply and image conversion warning remain. Old applied pixels stay baked; no project migration or stored slider state exists. Tests explicitly reject a future reintroduction of auto settings. Re-pin adjustment helper→UI→viewport and current painter/release loader graph to .1072; original .1071 raster kernel remains untouched and pinned. New docs/paint-adjustments-1072.html exercises the current 14-control panel; .1071 proof/history remains historical.

Focused validation: 32 PASS / 0 FAIL across five new first-pressure tests, .1071 adjustment suite, all-channel tools, .1059 contact recovery and radial workflow; 9 release/cache checks PASS. New coverage tests zero contacts with pressure sizing on/off and both brush paths, no scalar/history resources, stationary onset, genuine small positive dabs versus firm dabs, zero/unknown contacts after firm strokes, no unpressured bridge, cancel/control restoration, mouse taps and Fill. Original positive-pressure zero-buttons coalesced movement and colour-focus/lost-release recovery remain covered. Auto absence and all 14 remaining slider effects/neutral/cancel/apply behaviour are covered.

Initial hosted Topology 41629906235 reported 3,152 PASS / 1 FAIL: historical paint-orbit-pressure-1047 explicitly required an all-zero-pressure tap to paint. This is the behaviour the user now asks to remove. Updated that original test to retain claimed/prevented Pencil contact, orbit-disabled ownership and Done/reopen assertions, add zero-pressure no-resource/no-history assertions, then require positive stationary pressure to paint exactly one checkpoint. Corrected focused run 8 PASS / 0 FAIL. Runtime code unchanged; application release remains .1072. Pages 41629904112 succeeded and all seven checked live files byte-match runtime e208f92bfbab99bb586dbe55c2e71e7b0905aa94. Browser fixture shows exactly 14 sliders starting with Exposure, no Auto, working Exposure/Brightness preview and Cancel leaving zero edits. Proof docs/paint-pressure-auto-1072-proof-1793706371075.jpg. Corrected hosted Topology 41631063517 (job 125900450459) passed 3,153 / 3,153, zero failures. Corrected Pages 41631063109 succeeded; runtime source remains byte-identical to e208f92bfbab99bb586dbe55c2e71e7b0905aa94 (tree 3474aa71ba7e8ffcc003394e92e159e54a5e8f02), with reviewed historical-test correction in 932cf514e46124bc2ee4206c3e1e0e135aa7f769. Seven live marker/shell/Paint/adjustment/fixture files byte-match tested runtime. 42 unique focused cases PASS / 0 FAIL. Browser inspection confirms exactly 14 sliders, Exposure first, no Auto; Exposure/Brightness preview enables Apply and Cancel retains zero edits. Archived proof docs/paint-pressure-auto-1072-proof-1793706371075.jpg. Native iPad first-touch pressure acceptance remains pending; no .1071/.1070/.1068 device PASS is inferred. Next: light start after firm stroke with pressure sizing enabled, both brushes/multi-channel paint, intentional taps/Fill/navigation, and remaining adjustment Apply/Cancel smoke. Device: gently lower Pencil then increase pressure; no large starting blob. Make a firm stroke then a light start, try both brushes and Colour with Roughness/Metalness. Deliberate tap, Fill, Undo/Redo, Done/reopen and finger navigation. Adjust layer starts with Exposure and has no Auto; remaining sliders/Apply/Cancel still work. Next: native first-contact and adjustment feedback before deferred height benchmarks. Standing direct-main push/publish authorization remains active.

## .1071 — Sharpen brush and selected-layer adjustments — 3 November 2026

User requests Sharpen paint tool, whole-image Blur/Sharpen and usual art adjustment sliders. User explicitly chose SELECTED LAYER over combined colour texture. This is new work, not a PASS for .1070 resize or .1068 layer layout; both native gates remain pending. .1069 Home Screen icon PASS and earlier protected Paint/camera/gizmo/edge behaviours remain.

Audit: original paint-core blurSnapshot, filter-domain/seam graph, viewport-paint-core resource/history and image-to-paint conversion already own this functionality. Extend them, not a second painter. New Sharpen action uses original one-pass premultiplied blur target as an unsharp reference; original Amount scales strength (8 = 1×), Opacity/Size/tips/pressure/contact cancellation remain original. Alpha/coverage is preserved. All Colour/Roughness/Metalness combinations and mask painting use original 512/1024 layers, stencil, filtered-domain and single-history transaction. Existing Blur/Smudge output remains protected. New inline Sharpen icon joins existing Paint radial; Brush retains first slot, other tools remain ordered. Tool routing now uses paintTools.length rather than hardcoded five tools.

Selected layer settings gains Adjust layer. Native modal blocks background input without adding a raw gesture owner. All 15 controls are present: Auto, Exposure (±3 stops), Brilliance, Highlights, Shadows, Contrast, Brightness, Black point, Saturation, Vibrance, Warmth, Tint, Blur, Sharpness, Definition. Own bounded editor formulas, not claimed Apple Photos algorithm parity. Colour layers/Base only; scalar-only and mask contexts refuse global colour adjustment. Mask, layer opacity/blend/order/visibility and other layers/scalar maps remain unchanged. Blur/Sharpness/Definition use original face/seam-aware read neighbourhood; UV atlas neighbours are never treated as connected surfaces. All controls preserve source alpha and transparent RGB.

Preview always renders from the opening raw layer snapshot (no repeated cumulative slider application). Auto uses alpha-weighted 1st/99th luminance percentiles; Exposure uses linear-light gain; separate fine/broad local detail targets reuse the existing kernel. Spatial targets and histogram are cached; input is debounced 160ms. Before/Reset/Cancel create no scene checkpoint. Apply preflights original pool/binding and makes ONE existing checkpoint. Neutral/no-op creates no history. Stale selection/resource/topology or checkpoint refusal cannot publish partial pixels. Existing imagePreview slot carries temporary layer candidate; existing commit owns publication. Tick/close retain original scene ownership.

IMPORTANT scope communicated to user BEFORE implementation: applying adjustments to an editable image uses the EXISTING rasterizeImagePaintLayer path, retaining its current placed/wrapped pixels as paint rather than trying to reconstruct a curved wrap from a flat image recipe. Dialog explicitly says Apply converts the image to paint; one Undo restores editable source/placement. Preview/Cancel keep the exact recipe; masks and settings remain. No source-image recipe mismatch, second projection, schema or save codec added. Applied adjustment values are baked pixels; reopening starts at neutral.

New paint-adjustments.js is a bounded colour transform helper sharing the original filter kernel. paint-adjustments-ui.js owns only native modal controls; access stays in original Paint layer panel. Main viewport/core/kernel pins .1071; accepted importer .1070, palette .1061, layer-list .1050, camera .1057, edge .1062, icon .1069 and protected Multi1.0 remain. Existing older standalone kernel consumers keep their previous URLs/semantics; reviewed hashes updated for the additive filter export and opt-in Sharpen path.

Validation: completed focused runs 27, 14 and 13 PASS / 0 FAIL (overlapping), plus original layer/mask nearby 14 PASS / 0 FAIL. Eight new tests cover all slider effects/neutral bounds, alpha, disconnected islands, brush sharpening/cancel, selected-layer preview/apply/Save-Open/Undo-Redo, stale/checkpoint refusal, explicit image conversion/Undo, actual UI access and one-step combined Colour/Roughness/Metalness Sharpen. Development-host 1024 helper sample: first spatial+tone render ~494ms, cached mixed ~129ms, cached detail-only ~49ms; excludes UV-domain construction and is NOT iPad frame-time evidence. Optimized away per-pixel iterators and caches filter targets. First spatial preview may pause; native device responsiveness remains a gate.

Add docs/paint-adjustments-1071.html to exercise the production modal/pixel helper on a generated browser sample without touching the app project; actual scene/history integration is separately tested above. Hosted Topology 41623847723 (job 125876122694) passed 3,148 / 3,148, zero failures. Pages 41623847372 succeeded. Runtime bf16f04a84780fce20c346eb047bee96843479ef, tree c6e612c1029ea1dda746fd347c5da6da5179c3d0: live version.json, index.html, viewport Paint UI/core, original paint kernel, both adjustment modules and browser fixture byte-match the checked source. 61 unique focused cases passed across successful focused runs. Real Chromium production-modal fixture confirms all 15 sliders, completed brightness and combined Exposure/Blur/Sharpness/Definition previews, Before disables Apply/restores original, Reset clears controls without edits, Cancel retains zero edits, and Apply closes with exactly one edit. Screenshot docs/paint-adjustments-1071-proof-1793703817744.jpg shows all 15 control names, explicit image-conversion notice and reachable footer. This generated-sample fixture validates real DOM/controls/pixel helper; actual painter resource/history/Save-Open and image conversion are covered by integration tests, not a claim of native iPad/WebGL acceptance. Native iPad responsiveness, Sharpen gestures and global layer adjustments remain pending; .1070 import and .1068 layer layout device gates remain pending.

Device: Paint radial → Sharpen; compare edge detail, Size/Opacity/Amount, combined channel previews and Undo. Layers → selected layer settings → Adjust layer; try tone/colour and Blur/Sharpness/Definition; Before, Reset, Cancel; reopen and Apply then one Undo/Redo. Image conversion warning, mask/blend/other-layer preservation, Save/Open, Done/reopen and Pencil/finger navigation. Next: native adjustment/import/layout feedback before deferred height benchmark work. Standing direct-main commit/push/Pages authorization remains active.

## .1070 — proportional incoming Paint image resize — 3 November 2026

User .1069 PASS protects approved three-box Safari/Home Screen icon installation and launch. No separate .1068 native Paint-row layout PASS inferred. User requests incoming images larger than 1024 × 1024 fit proportionally with longest side 1024, and asks whether files are live linked.

Audit: authoritative paint-image-source owns PNG/JPEG header preflight, browser decode, exact encoded bytes and decoded pixels; original File input refused >2 MiB or >1024 per side. Image recipes embed source bytes/pixels in the existing project pools: no path/URL live link. Add importResizedPaintImage in that same stateless module for the file-input path only. Strict inspectPaintImage/capturePaintImageSource/importPaintImage stay bounded to the original 1024-side/2 MiB stored source, and alpha tip size/bytes are unchanged. Existing image layers, save/export and projection owners remain authoritative.

Incoming files are preflighted before decode: PNG/JPEG, at most 16 MiB encoded, 8192 per side and 24 × 1024² pixels. Small images within stored budgets use the exact original import with no enlargement/re-encoding. Otherwise snapshot source before await; request high-quality bounded ImageBitmap, explicitly fit via canvas even if resize options are ignored, encode PNG with alpha or JPEG at .92 quality, validate stored dimensions/format/2 MiB budget, release bitmap/canvas and decode the normalized encoding through the existing importer. JPEG retained pixel cache therefore matches its saved lossy encoding. No crop, stretch, new EXIF/orientation policy, live-link mechanism, resource schema or pool-budget increase. Normalized PNG that still exceeds 2 MiB is refused with explanation; unsupported/truncated/extreme inputs refuse before allocation or leave the scene unchanged. Existing stale request/selection/session guard remains in the File input.

Only viewport Paint uses the new .1070 importer URL. Existing alpha/capture consumers retain their .907 stateless URL and original semantics; reviewed hashes for the shared file are updated for both URLs. Parent viewport Paint .1070 and release/cache chain refreshed; .1066 core, .1068 layer CSS, gestures/camera/gizmo, icon assets and protected Multi1.0 retained. Add isolated docs/image-import-resize-1070.html for real browser PNG/JPEG scaling, alpha, row orientation, small-source byte equality and reopened pixel checks; no project/WebGL mutation.

Validation: focused importer/source/alpha/UI/image-layer/Base/history/project/NOM and release checks pass (individual runs 29, 17 and 9, zero failures; overlapping coverage). New importer tests exercise landscape, portrait, square, rounding/one-pixel aspect, exact small images, ignored decoder resizing, HTML and Offscreen encoder paths, JPEG storage/cache, before-await snapshot, bounds and failure cleanup. Real Chromium browser fixture: 4 / 4 PASS for PNG 2048×1024→1024×512, PNG 1200×2400→512×1024, JPEG 4032×3024→1024×768 and unchanged PNG 64×32. Actual browser encoders/decoders verified row orientation, PNG alpha, exact small-source bytes and reopened normalized pixel equality. Screenshot docs/image-import-resize-1070-proof-1793698823423.jpg. Hosted Topology 41612660143 (job 125838188025): 3,140 PASS / 0 FAIL. Unique focused cases 43 PASS / 0 FAIL. Pages 41612658677 succeeded. Runtime 11584f64f44e2b63a73e7cec2f731c6905b605c8, tree 7b7ec1f34cf879d0654f39543dc87a3665960fba: live version.json, index.html, viewport-paint.js, paint-image-source.js and browser fixture byte-match the checked source. Native iPad import/placement/Save-Open acceptance remains pending. .1069 Home Screen user PASS protected; no additional .1068 layout PASS inferred.

Device: + Image with a large landscape and portrait PNG/JPEG; proportions remain correct, no cropping. Place/Apply, Undo/Redo, Save/Open and Edit image; stored copy remains embedded. Try a transparent PNG and a small image; alpha stays and small images are not enlarged. Input safety caps above remain. Next: native image-import feedback; .1068 layout acceptance and .1064 height timings remain pending. Standing direct-main push/publish authorization remains active.

## .1069 — approved three-box Home Screen icon — 3 November 2026

User approved the edited Three Box Symbol (green upper hollow box, blue lower-left, red lower-right, bottom-centre notch) and requested it for File → Add BoxLab to Home Screen. Protect this artwork choice; this approval is NOT a device PASS for the .1068 Paint layout repair, whose native acceptance remains pending. .1066 and earlier functional PASSes remain protected.

Audit: src/pwa-install.js already owns the File button, deferred native beforeinstallprompt and Safari Share → Add to Home Screen guidance. Preserve that owner and its exact source/pin. index.html and manifest.webmanifest still referenced the old .28.3 SVG. Replace active links with opaque square PNG exports of the approved image: 180px apple-touch-icon, 192/512px manifest icons and 32px favicon in icons/boxlab-1069-*.png. Versioned filenames and refreshed manifest URL avoid reusing old icon URLs. Keep relative start_url ./, standalone display, background/theme and original install path. Add apple-mobile-web-app-title BoxLab. No fake native install, share-sheet interception, new handler or service worker. Retain legacy icon.svg and frozen betas without changes; they are no longer active main-shell icons.

Export only: direct proportional downsampling of the approved raster, opaque RGB, no artwork regeneration/crop/rounding. icons/README.md records provenance and sizes. Only release/cache metadata in drawer-ui/face-workflow-layout and screen comparison updates; protected Paint UI/core, camera, gizmo, edge tools and Multi1.0 retain accepted bytes/pins. Reviewed asset contract includes all installed PNGs and refreshed manifest/parent loader URLs.

Validation: 15 focused release/cache/identity/frozen tests PASS, zero failures. Actual original install owner executed in a VM: Safari guidance, deferred native prompt once, then Safari fallback PASS. All four PNG signatures, declared dimensions, 8-bit RGB/opaque format and manifest start/display checked. 180px export visually reviewed. Hosted Topology 41606348676 (job 125817017568) passed 3,133 / 3,133, zero failures. Pages 41606347317 completed successfully. Runtime f732a77e03d3e5aab499fc35c328b533dfbce3c7, tree 944a598cf334315239edb605522ed5761f3bf110: live version.json, index.html, manifest.webmanifest, all four PNG icons and shell-comparison.js byte-match the checked release. Native Safari Add to Home Screen preview/launch acceptance remains pending; .1068 Paint layout device gate remains pending.

Device: open .1069 in Safari, File → Add BoxLab to Home Screen, then Safari Share → Add to Home Screen; preview must show the approved three-box icon and BoxLab name. Add it and launch the Home Screen web app. Existing saved shortcuts may retain their previous icon; test a newly added shortcut rather than promising automatic replacement. Also confirm .1068 Paint layer rows remain readable/scrollable with settings open. Next: native install-icon/layout feedback, then deferred .1064 height timings. Standing direct-main push/publish authorization remains active.

## .1068 — expanded Paint settings without compressed layer rows — 3 November 2026

User FAIL .1067: screenshot shows layer rows compressed into thin strips after removing the Selected layer settings disclosure. Do NOT protect .1067 layout as accepted; .1066 Base/mask/channel tools and earlier interaction PASSes remain protected. Keep the requested settings open rather than reinstating a disclosure.

Audit: Layers is a height-capped CSS grid with an overflow-auto layer list. Expanded section consumes intrinsic space while default auto grid tracks allow the scrollable list and overflow-hidden row tracks to shrink toward zero. The previous DOM/state tests and green full suite did not verify CSS row dimensions and missed this failure. Repair only existing viewport-paint CSS: max-content auto rows/start alignment in the outer Layers grid, max-content rows plus 52px minimum in the list, and 52px minimum row height. Retain 42vh panel/200px list caps and scrolling, right dock, open settings, control IDs/listeners and protected .1066 core/pin. No new panels, gesture/layout polling or modelling changes.

Add docs/paint-panel-layout-1068.html as an isolated rendering regression fixture, not a second Paint UI owner. It extracts current Paint Layers markup/styles and uses the actual createPaintLayerList module in four independent 320×620/320×450/220×450 iframe cases with 2/4 rows. Reports real computed row heights, list viewport and reachability of the last row/settings; comparison removes only the repair rules to reproduce .1067 sizing. No project/WebGL required. Cloud browser cannot create WebGL; fixture is needed for real browser sizing evidence. Local Chromium download was unavailable (truncated vendor download); no claim of native iPad reproduction from DOM mocks. Focused checks: 38 PASS / 0 FAIL across actual layer/Base/mask UI, contact/palette and release/cache wiring. Real Chromium layout fixture: all four 2/4-row compact cases PASS with 52px rows, 107/200px list viewports and last-row/settings reachability. Removing only the repair rules reproduced .1067 in every case: 2px rows and a zero-height list viewport. Browser proof: docs/paint-panel-layout-1068-proof-1793692954936.jpg. Hosted Topology 41599816025 passed 3,133 / 3,133, zero failures; focused checks 38 PASS / 0 FAIL. Pages 41599815167 succeeded. Runtime 9d40c1407400c5f44bd64939bcb0e27b8f1a402d: live marker, shell, Paint UI and layout fixture byte-match the release tree. Native iPad visibility/scroll acceptance remains pending; .1067 remains FAIL.

Device: Paint with 2–4 layers shows full readable rows, names/thumbnails and selection; scroll list/panel to lower layers/settings; settings remain open, footer/Done reachable; Done/reopen and ordinary mask/paint smoke. Next: native compact/iPad layout acceptance before returning to deferred height benchmarks. Standing push/publish authorization remains active.

## .1067 — selected layer settings stay open — 3 November 2026

User .1066 PASS protects Base → Layer, maskable Base paint, shared scalar stencil, combined Colour/Roughness/Metalness tools and earlier accepted Paint/camera/layout/edge behaviour. User requests Selected layer settings always open instead of a pull-out/disclosure.

Audit found one native details/summary in viewport-paint.js, plus two callbacks forcing it open. Replace only that wrapper with a labelled section and heading, preserving the actual controls, IDs, listeners, layer-list focus shortcuts and scroll bounds. Remove the two obsolete open assignments. Existing context eligibility remains: colour layer settings are hidden for scalar-only channel editing, and invalid/Base/AO actions retain original disabled states. No painter core, masks, history, resource, geometry or gesture changes; painter-core .1066 source and cache pin retained. Existing UI tests now assert section visibility instead of disclosure.open.

Focused checks: 38 PASS / 0 FAIL across actual Paint layer/mask/Base UI, contacts, palette and release/cache contracts. Hosted Topology 41588914712 passed 3,133 / 3,133, zero failures; focused checks 38 PASS / 0 FAIL. Pages 41588914085 succeeded. Runtime 7cae3dc4a1dda76912e68444cdccd16f852d6b74: live version.json, index.html, viewport-paint.js and shell-comparison.js byte-match the release tree. User .1066 PASS remains protected; device confirmation of the non-collapsible settings presentation is pending. Device: enter Paint and see Selected layer settings without expanding; select Base then an overlay and use Base → Layer/+ Mask or opacity/blend; Done/reopen leaves settings expanded and footer reachable by scrolling. Next: device feedback; collect real .1064 height decode timings before displacement preview work. Standing push/publish authorization remains active.

## .1066 — lift Base paint to a maskable layer — 2 November 2026

User additionally requests making Base into its own layer so it can be masked. Audit: Base is deliberately opaque/unmaskable; existing appendPaintLayer/captureLayeredColourResource and original layer mask can represent the requested result without a schema change. Add one Base → Layer command in Selected layer settings, visible only with Base selected in Colour. It lifts exact Base pixels into an opaque normal Base paint overlay, inserted BELOW every existing overlay, then leaves an opaque white backing. Composition remains byte-identical until layer/mask edits. Original masks, blend modes, image recipes, ordering, scalar maps and native UVs remain untouched. The new layer is selected and normal + Mask becomes available.

The existing painter owns all selection, preflight, checkpoint and resource publication; original stack/compositor/source pins are retained. One Undo restores old Base and Redo restores the editable layer. Preserve three-overlay cap and pool budgets: full stack disables command with merge/remove guidance. Quota/checkpoint/stale/scalar and staged-image refusal preserve resources, current placement and history. An explicit user conversion can create a white layer from an empty white Base; no automatic source image baking or UV change is implied. .1065 tool/channel/shared-stencil behaviour remains included; all earlier protected device PASSes remain.

Focused checks passed for 512/1024 exact before/after pixels, mask hide with raw pixels retained, Undo/Redo, Save/Open, decoded NOM pixels, mixed/masked/image overlay recipes/order, full-slot/quota/checkpoint/stale refusal, actual UI and staged-image preservation. Final focused validation: 54 PASS / 0 FAIL, including Base conversion, shared masks/channel tools, merge/image handling, contact/camera/layout/edge protections and release/cache contracts. Hosted .1066 Topology 41444218912 passed 3,133 / 3,133 (zero failures); final focused checks 54 PASS / 0 FAIL. Pages 41444218237 succeeded. Runtime 0e83c6fd9b1c5da250226fe8ef7a81a8d17ddf93: live version.json, index.html, viewport-paint.js, viewport-paint-core.js and shell-comparison.js byte-match the release tree. Native device acceptance for Base conversion and the included .1065 combined tools/shared stencil remains pending. Device: select a painted Base colour → Selected layer settings → Base → Layer; appearance stays, Base paint selects; + Mask → Hide/Reveal/Grey. Undo/Redo and Save/Open. Also test .1065 Fill/Eraser/Smudge/Blur with Colour plus Roughness+Metalness, map previews, Done/reopen and navigation. Next: device feedback on Base/masks and combined tools; .1064 height benchmark still awaits real iPad source timing before displacement preview work. Standing push/publish authorization remains active.

## .1065 final release validation — 2 November 2026

Runtime 47d806a621a45ce0a238d782d412179fbbff3dd7. Focused 80 PASS / 0 FAIL. Hosted Topology 41442368061: 3,127 PASS / 0 FAIL. Pages 41442366714 succeeded; live marker, shell, Paint UI, Paint core and screen comparison match the runtime tree. Native iPad/Safari acceptance remained pending at that release. User added maskable Base requirement during publication; .1066 includes this accepted implementation scope, not a claimed device PASS. Shared stencil scope remains as explained to user: current colour-layer mask limits NEW scalar edits and does not retroactively hide/reveal committed scalar maps.

## .1065 — all-channel Paint tools and shared mask stencil — 2 November 2026

User requests Brush's combined Colour/Roughness/Metalness choice for Fill, Eraser, Smudge, Blur and Mask; explicitly chooses Shared mask over separate masks. User was informed before implementation: reuse the selected colour-layer mask as a stencil for NEW scalar edits; Colour retains existing non-destructive layer-mask behaviour, while previously committed scalar paint is not retroactively hidden/revealed by later mask edits. No independent per-channel masks or scalar-layer schema is introduced. This scope is visible in Mask UI/help. .1063 Paint/displacement inspection PASS and earlier interaction, layout, camera/gizmo and edge-tool PASSes remain protected.

Audit found multiPaintChannels restricted to action==='paint'; Fill did not retain scalar scratch layers, filters and smudge pickup only ran on the primary layer, and quick tool controls moved the channel dropdown but left combined toggles behind. Extend those existing owners: same single stroke/history transaction, per-channel raster layers, original face/facegroup/hold grow/shrink coverage plans, resolution-specific original filter domains, and pickup/work-budget resets on every selected channel. Eraser restores Roughness255/Metalness0 while retaining original Colour erase semantics. 1024 colour radius scales to the 512 scalar UV footprint (minimum one scalar texel). All secondary resources validate/preflight before one checkpoint; cancel, source loss, channel changes and checkpoint failures retain committed maps.

Reuse the existing selected-layer mask for new scalar edits: blend scratch R8 against committed values using shared mask coverage; 1024 masks area-average their 2×2 samples into 512 scalar pixels, honour enabled/inverted, and omit blocked no-op resources/history. Lit/scalar preview matches the filtered result; no-mask preview keeps the original direct RGBA path. Mask add/edit/remove accepts scalar mode when an overlay is selected, retaining the existing above-Base requirement. Hide/Reveal/Grey Brush commands prepare Brush through the original action-change/cancellation owner, so a preceding Blur/Fill cannot silently remain active while painting the mask. Combined toggles are reparented into each tool's quick controls and Mask page (original nodes/listeners); Material header preserves active tool and radial Material still prepares Brush per protected contact repair. Existing scalar export/project pools, raw resources, compositor, kernels, contact/camera and history owners retained; no resource/schema version changes. Updated three former tests that expected scalar masks to be inaccessible or ignored; all unrelated assertions remain.

Focused validation: 80 PASS / 0 FAIL across actual combined tools, shared stencil, independent scalar equality, face/group/hold coverage, UI contact, masks, filters, quotas, history/cancellation and release/cache/protected camera/edge/layout checks. Hosted .1065 regression and deployment succeeded; see final validation above. Device: Colour primary → enable Roughness+Metalness in Fill/Eraser/Smudge/Blur controls; use contrasting multi-channel marks for filters, inspect map previews. Test Face/Object Fill, then one Undo/Redo for all maps. On an overlay add shared Mask, hide/reveal/grey, then make new scalar/multi-channel edits and toggle inversion. Done/reopen, Material colour change, continuous Pencil painting, finger orbit and gizmo smoke. Scalar edits already committed remain unchanged when editing the stencil. Next: device feedback on tools, then collect .1064 native height timings before any displacement preview implementation. Standing push/publish authorization remains active.

## .1064 final release validation — 2 November 2026

Runtime 0020409bcb96ac57633994fc4d2c5c2a5886cbb9. Focused 37 PASS / 0 FAIL; hosted Topology 41439672043: 3,115 PASS / 0 FAIL. Pages 41439671709 succeeded; live marker, shell, native-height benchmark HTML/UI/helper and PNG owner byte-match the release. Native device benchmark results remain pending. User steered ongoing work to all-channel Paint tools before device testing this benchmark; no device PASS inferred for .1064.

## .1064 — isolated native height decode benchmark — 2 November 2026

User PASS after the disposable-cube unwrap/Paint check closes .1063 Paint device acceptance. Protect accepted Colour/Metalness/Roughness Paint alongside .1063 native displacement inspection, .1062 convex edge-tool picking, .1061 right Layers/object-following palette, .1059 Material contact recovery and .1057 editor-camera/gizmo ownership. Earlier .1063 pending-Paint notes are superseded by this PASS.

Audit: retained native images/settings already have authoritative owners. Preserved .1041 feasibility page tests generated 8-bit maps, not raw 16-bit heights. No production height decoder existed; extend the existing nomad-scalar-png owner using its CRC table and Paeth predictor. New decodeNomadHeightPNG returns exact 8/16-bit grayscale integer samples, original row order and raw min/max, with bounded streaming inflation, CRC/chunk/order/filter checks, 8 MiB encoded/2048-square caps. Unsupported colour/alpha/palette/interlace/animation is refused. No gamma, resampling, material strength/midpoint, projection or world-space conversion is applied. Existing PNG export/opaque-colour function bytes and app consumer pins remain unchanged; only the isolated benchmark imports the new .1064 export. This avoids refreshing the accepted Paint/render graph for an unused export.

New docs/native-height-benchmark-1064.html reads local NOM/PNG; NOM uses readNomadImport and explicit material displacement slots, without parsing geometry, requiring UVs or touching the open app. NOM limits remain 128 MiB container/24 MiB retained images/256 materials; selected PNG decoder adds its smaller source cap. Three decodes yield between runs and stop AFTER a run exceeds 1.2 seconds; not a hard interruption. Report includes original settings, exact bit depth/range/low-byte count, decode samples and known array bytes (not total memory). Tiny bundled 2×2 sample checks all four exact 16-bit values each run and is explicitly not performance evidence. Device/source timing must be sent back before the next preview decision. No viewport displacement ships; .1041 benchmark and original subdivision/renderer remain untouched.

Focused validation: 37 PASS / 0 FAIL across lossless height/PNG/export/inspection/UI, release wiring and protected Paint/camera/edge targeting. Hosted .1064 regression and deployment succeeded; see final validation above. Device: open the native height benchmark from File → Screen comparison / test list (or direct link), verify tiny sample, choose a native NOM containing displacement (no unwrap), measure and Copy report. Unsupported formats must explain refusal. Optional accepted Paint/camera/convex Split smoke. Next: assess real iPad height decode timings together with the existing geometry/render feasibility results before any bounded displacement preview; preserve original renderer/SubD owners, UV seams and native material transforms.

## .1063 device PASS — 2 November 2026

User confirms PASS for native NOM displacement inspection. Protect its displayed retained source settings and unchanged raw maps. Paint regression is NOT device-accepted in this build: the test object lacks a suitable UV unwrap, so Paint could not be tested. Prior accepted Paint behaviour remains protected. For an isolated Paint smoke test use a fresh disposable cube, Object radial → UV → Face atlas, then UV Paint. Do not replace the imported displacement sample UVs merely to test Paint; retained textures depend on them. Runtime remains .1063; no code changes.

## .1063 — native NOM displacement inspection — 2 November 2026

User .1062 PASS is protected: native convex edge picking within Split and other edge tools, canonical Offset loader, accepted Paint layout/contact and UV help. Standing authorization to validate, commit and push each BoxLab stage directly to origin/main and Pages remains in force.

Audit found native displacement images/settings already retained by nomad-material-resource and displayed raw by the UV image adapter. Existing adapter now appends retained source strength, midpoint, world-space flag, projection and exact source image byte count to Displacement inspection status. Missing fields explicitly say not recorded; no invented defaults, world-unit conversion, map extraction, image resampling or 3D displacement preview. Raw tile/mapping warning remains. Original bytes and metadata remain authoritative; triplanar is reported rather than applied. No new decoder, renderer, subdivision or modelling owner.

Focused validation: 34 PASS / 0 FAIL. Hosted Topology 41425188802: 3,107 PASS / 0 FAIL. Pages 41425187798 succeeded. Runtime commit dc33b47b03dc2cef5ae7bdc776bbbfd45caf69da; live version.json, index.html, nomad-uv-image-choices.js, uv-workspace.js and mesh-health.js byte-match the release tree. Native device acceptance remains pending. Device: import a native NOM with displacement, open UV Editor, enable image reference and select Displacement; inspect settings and raw-map warning; switch maps and reopen; confirm Paint and convex Split remain accepted. Next: benchmark-gated displacement preview planning using existing subdivision/UV owners, with no heavy preview before performance acceptance.

# BoxLab current handoff — build .1062

## .1062 — native edge picking inside edge tools — 2 November 2026

User .1061 PASS protects right Layers dock and object-following Paint palette, plus accepted Paint and UV help. New request: SELECT EDGE → SPLIT → SELECT EDGE still misses convex edges; audit other tool-then-edge actions for the general selection fix.

Audit confirmed .954 main edge-screen-picking ranks rendered cage lines by CSS-pixel proximity, then depth; Split and direct Bevel still used world-radius raycast depth ordering. Edge Extrude had the same old picker; Edge Slide and Offset Loop tested selected proxies in selection-list order. Those existing owners now prefer __boxlabSelectionBridge.pick('edge',event), including native misses; selected-edge drag starts require the native winning edge to belong to the selection. Existing world-radius fallback remains only when no native bridge picker is available (standalone/bootstrap compatibility). No new picker/kernel, threshold, gesture or history owner. Loop Cut already uses main's native picker; Edge paint and component-toggle already share it; Sweep Follow Edges and Add Vertex use screen-distance snapping for their distinct cross-object/point payloads, so no equivalent world-depth picker was replaced there. One-shot Rotate/Collapse act on preselection. Legacy edge-toggle-repair is not loaded.

Offset Loop had two module URLs (drawer .671 and loose-bootstrap .0.32.19). Both now resolve the same .1062 URL so UI listeners/module execute once. Refreshed the bootstrap→uniform-inset→multi-face-direct cache chain only; modelling logic and protected Multi1.0 remain unchanged. Split's retained fixed old cache assertion now checks its reviewed runtime asset reference.

Regression executes each actual tool picker on the supplied .954 convex OBJ (twelve previously depth-stolen midpoints) at 0.1/1/10 scales, verifies native misses and rejects neighbouring unselected edge steals. Actual Split button→two native edge taps commits exactly one canonical insertFaceSegment split and preserves exact History Undo/Redo snapshots. Final focused run: 115 PASS / 0 FAIL across tool/native convex picking, Split transaction, tool eligibility/session behavior, cache/release wiring, UV help and protected Paint layout/contact. Hosted Topology `41422973800` passed 3,106 / 3,106. Pages `41422972772` succeeded; live `.1062` marker, shell and all five repaired tool modules match the release commit. Device acceptance pending for convex Split taps, other edge-tool targeting, Undo/Redo/exit/navigation and accepted Paint layout. Device: Split two opposite convex-face edges, repeat after orbit/zoom; Bevel/Edge Slide/Offset Loop and boundary Edge Extrude pick the edge under the Pencil; Undo/Redo, Done/background exit and navigation; quick accepted Paint layout smoke. Keep eligibility/face adjacency/boundary checks intact.

# BoxLab current handoff — build .1061

## .1061 — right Paint layers and object-following palette — 2 November 2026

User .1060 PASS protects UV help/Projection help, accepted Paint .1059 and .1057 camera/Done-reentry behavior. New user request (annotated screenshot): Layers on the right like the object menu; open Paint radial clear of the object and follow it like the gizmo.

Audit: one tool-session-ui Paint dock owns original panel/layers/footer; viewport-paint owns palette, drag handle and frame loop. Existing gizmo projection patterns use the editor camera but no reusable object-bounds layout helper exists. Move the existing Paint-only dock to right:8px/left:auto; other session placement/restoration stays authoritative. Add presentation-only paint-palette-layout helper: cache editable mesh bounds once at Paint open, project eight corners through the authoritative camera, prefer placement to the left, choose another side to avoid model/right panel/selection controls when space allows, clamp to viewport when cramped. Reuse Paint's frame loop for view-following; keep a dragged palette offset relative to the object. Recompute placement for wheel/material/control sizes; freeze auto-placement during live strokes/drag and focused native material-input editing; new Paint session resets safe placement. No new frame loop, gesture owner, modelling kernel, pivot or history owner. Model itself is never moved by placement.

Final focused run: 94 PASS / 0 FAIL across Paint layout/contact/material workflow, right dock, object radial, UV help and release/cache wiring. Real Three camera projection test covers pan/orbit/zoom, dock avoidance, bounds and no vertex mutation. Real Paint UI test covers frame following, manual offset, resize, Done/reopen and unchanged history/navigation state. Updated former left-dock assertions to explicit right-dock expectations requested by user; preserved footer/listeners/ordinary-session checks. Hosted Topology `41419359928` passed 3,103 / 3,103. Pages `41419359664` succeeded; live `.1061` marker, shell, viewport-paint.js, tool-session-ui.js and paint-palette-layout.js match the release tree. Device acceptance pending for right Layers dock, palette clearance/following, manual drag and accepted Paint workflow. Device: Layers at right; open Tools beside model; orbit/pan/zoom with menu visible; drag menu then move view; Material/Metalness continuous paint and Done/reopen; quick UV help smoke. On cramped screens placement minimizes overlap while keeping controls reachable.

# BoxLab current handoff — build .1060

## .1060 — touch-accessible UV help — 2 November 2026

User /nextbuild selects the queued UV help slice after .1059 device PASS. Audit found long gesture footer in uv-workspace.js and projection notes in mesh-health.js; no shared generic help owner exists. Use native details/summary disclosures in those original surfaces, with touch/keyboard activation and visible focus; no extra popup layer or gesture owner. UV help contains existing navigation/history instructions, dynamic Move/Scale/Rotate Pencil hint, map-reference and layout-action explanations. Escape closes help before exiting the editor; help closes on workspace exit and resets collapsed on entry. Projection help exposes method guidance previously in long notes/native titles. Base-only/replaces-UV/clear-paint warnings, 4096-face and 20,000-corner caps, curved-face stretching warning, clear-paint consequences, dynamic errors/status and action labels stay visible.

Original canvas/control ownership, header/Back to 3D, selection, UV transforms, Undo/Redo and Paint remain intact. Paint .1059 source and cache pin are unchanged; its device PASS and protected Multi1.0 remain protected. Focused run: 97 PASS / 0 FAIL, covering workspace help/Escape/close/reopen with unchanged view/history, UV transforms/navigation, atlas/projection, workspace layering, Paint contact/Material recovery and release/cache wiring. Hosted Topology `41387557443` passed 3,101 / 3,101. Corrected Pages `41387557387` succeeded; live `.1060` marker, index, UV workspace and Mesh Health match the release sources. Device acceptance pending for UV help, Projection help, return/reopen and accepted Paint smoke. Device: open UV Editor→expand UV help→switch Move/Scale/Rotate→close help→pan/pinch/UndoRedo→Back to 3D and reopen; UV or Mesh Health→Projection help while warnings remain visible. Then quick accepted Paint Material/Metalness smoke.

## .1059 device PASS — 2 November 2026

User confirms PASS after the Material colour-edit contact repair. Protect the tested Material→colour change→continuous Metalness paint, repeated strokes/colour changes without Done, and retained .1057 camera/gizmo/Done-re-entry behavior. .1058 remains a historical failed attempt, superseded by .1059. Runtime remains .1059; no new app build from this acceptance entry. Hosted regression: 3,100 PASS / 0 FAIL; published runtime cc84d1ed2d41a9d54c5aab0dd0af52de1d7d1c98.

User asks what is next, without /nextbuild. Recommended next narrow build follows the recorded .1043 queue: audit existing UV Editor and Mesh Health UV help, then move long gesture instructions into touch-accessible contextual help using existing owners. Keep action labels, errors, scope/cap warnings and Paint PASSes intact. Later resume the native NOM displacement payload/settings audit before any displacement preview, with performance benchmarks before heavy subdivision work. No new runtime implementation authorized by this status question alone.

# BoxLab current handoff — build .1059

## .1059 — Paint contact recovery after Material colour editing — 2 November 2026

User FAIL on .1058: still one dab followed by lock-up. Do not protect .1058 as accepted; its menu equivalence test was insufficient to cover native pointer delivery. .1057 camera/Done-re-entry PASS remains protected.

Audit of the existing viewport-paint pointer owner found: a retained contact causes all later pointerdown events to be swallowed; positive-pressure pen movement is rejected solely for buttons=0; intentional release clears contact only after calling releasePointerCapture; the native colour control can retain focus as the stroke begins. Repair within that owner: fresh Pencil down cancels an unfinished previous contact; clear stored contact before releasing capture; accept pressure-positive moves/coalesced samples even when buttons=0; blur focused palette input before beginning the stroke; capture the viewport before hiding the palette. Existing stroke cancellation, rollback, history, touch/palm and orbit owners retained.

Regression executes the UI with missed pointerup, synchronous lostpointercapture on intentional release, native-input blur callback and pressure-positive/buttons-zero coalesced movement. It verifies a moving trail exceeds a dab, repeated metallic strokes commit, controls restore and Paint remains active. These reproduce code-level failure cases, not a confirmed trace of iPad native colour-picker events. Final focused run: 66 PASS / 0 FAIL across pointer recovery, radial Material, Paint tools/channels, Pencil pressure, camera ownership, release contracts, comparison UI and shared bootstrap tests. Hosted Topology `41384738678` passed 3,100 / 3,100. Pages `41384738314` succeeded; live `.1059` marker, index and viewport-paint.js match the release source. Native iPad Material/colour-picker lock-up acceptance remains pending; .1058 was FAIL and .1057 camera/Done-re-entry PASS stays protected. Device check: radial Material→change colour→draw continuous strokes with Metalness; repeat colour changes without Done; then Done/reopen and gizmo/orbit.

# BoxLab current handoff — build .1058

## .1058 — radial Material uses the working Brush entry — 2 November 2026

User PASS protects .1057 editor-camera ownership repair, multi-channel Done/re-entry and aligned gizmo. New residual FAIL: opening Material from the Paint radial, changing colour then painting makes one blob and becomes unresponsive until Done/reopen. Selecting Brush before changing colour works. Audit: radial Material directly called showMaterialMenu, bypassing the Brush action change that clears image stage, cancels stroke/capture and synchronizes tool/fill state. Radial Material now calls the same selectPaintTool('paint') owner as Brush. Header Material still edits the current tool's material settings. No new Paint or navigation owner.

Regression executes the real UI: Fill→Material prepares Brush; Material cancels a stale active Pencil contact; colour edits plus two moving metallic strokes commit separately with controls restored and Paint active. Focused Paint/camera/release checks: 35 PASS; bootstrap/cache/release checks: 36 PASS after preserving the unchanged modelling bootstrap cache keys. Hosted Topology `41381820929` passed 3,098 / 3,098. Pages `41381821044` succeeded; live `.1058` marker, index and viewport-paint.js match the release source. Device acceptance pending for radial Material colour changes and repeated Metalness strokes. Device: radial Material→change colour→paint continuous strokes with Metalness, repeat; then check Brush, Done/reopen and gizmo. .1057 hosted Topology had 3,096 PASS / 1 FAIL from old .1056 visible comparison labels; .1058 aligns those visible labels with the actual release. Earlier device PASS is protected, not inferred from CI.

# BoxLab current handoff — build .1057

## .1057 — keep the editor camera authoritative — 2 November 2026

Repeated user FAIL: multi-channel Colour/Roughness/Metalness Paint → Done → re-enter displaces gizmo and turns paint contacts into orbit. Colour-only re-entry is protected PASS. Root cause found in `bridge-topology.js`: global PerspectiveCamera.updateProjectionMatrix observer overwrote bridge.camera for every perspective camera. Metallic PMREM generation constructs its own PerspectiveCamera, stealing the editor camera reference used by gizmo projection and painting raycasts. Main already publishes camera and OrbitControls together. Observer now accepts projection updates only from controls.object once controls exist; startup fallback remains. Existing modelling, Paint, PMREM and transform owners retained. The .1056 matrix refresh alone did not repair this camera identity fault.

Regression uses real Three.js perspective cameras across three reflection/clone cycles and confirms the bridge retains editor identity. Focused camera/release/bootstrap checks: 37 PASS; material painting/reflections/orbit checks: 15 PASS. Full local suite ended without a final summary after reporting one bootstrap cache-pin assertion; that pin was corrected and its focused tests rerun successfully. No full-suite PASS claimed; hosted regression and deployment pending. Protected Multi1.0 unchanged. Device acceptance pending: multi-channel paint → Done → reopen → paint; switch brushes and Pencil orbit; repeat three times; check Colour-only, previews and shadows.

# BoxLab current handoff — build .1056

User reports that during UV Paint testing, changing brushes and orbiting with Pencil can leave the Total Gizmo displaced far from the selected object. The issue has recurred while orbiting, so the failure is treated as a camera/gizmo synchronization problem, not a brush action moving the object. Existing owners were audited: `viewport-paint` changes tool state and ends strokes; `pencil-orbit-gate` owns Pencil routing; `total-gizmo` continuously projects the active selection. `.1056` refreshes the Three.js camera world matrix inside the gizmo frame owner immediately before projecting the anchor, so a separate orbit frame cannot leave it using the prior view matrix.

`.1056` updates the release markers and direct cache pins. Pages deployed `.1056`, but the first hosted Topology run failed: 33 legacy gizmo harness cases lacked the new camera method, and the release-version loader pin remained `.1055`. Both are corrected in the pending follow-up; await the rerun and live-byte check before device testing. No local tests were added or run. Do not claim the issue fixed until the iPad orbit check passes. Protect map preview/update PASSes, separate paint channels/toolbars, Smudge improvement and all earlier accepted Paint behavior. `src/multi-object-transform.js?v=0.36.1.0` remains protected and unchanged.

Standing BoxLab authorization: the user has authorized every development-stage push to `origin/main` and GitHub Pages publication. Do not ask again for routine BoxLab release publication; complete the required checks and verify the live release.

## .1056 hands-on device checks

1. Enter UV Paint, switch Brush → Eraser/Smudge → Brush, and paint after each change.
2. While Paint is active, orbit around the model with Pencil and confirm the gizmo stays anchored to the selected object throughout and after orbiting.
3. Press Done; confirm the complete Total Gizmo remains over the object and Move/Rotate/Scale work.
4. Recheck Roughness/Metalness previews and live updates; compare shadows on Metalness-only and Colour+Metalness surfaces.

---

## .1043 — contextual Paint help and app-wide copy audit — 31 October 2026

Current target: BoxLab 0.36.18.1043. User .1040 PASS protects textured SubD on
multiple NOM objects, visibility in Studio/Solid and existing VIEW/navigation. .1041
remains a synthetic displacement feasibility report only; actual NOM displacement data
and settings still need a source audit before any preview implementation.

.1042's draggable contextual Paint panel is preserved. .1043 removes repeated brush,
Fill, blur, roughness and metalness help lines from the quick panel and adds one small
“i” button with a touch-toggleable, tool/scope/channel-aware popover. Existing controls,
Paint state, Pencil ownership and history are reused. The File import note now accurately
states that NOM imports supported material maps. The app-wide copy audit found further
candidates in the UV Editor gesture footer, Mesh Health UV guidance, short modelling
session notes, and hover-only native title explanations. Keep destructive/reset warnings,
import/export outcomes, live validation/status, accessible control names and essential
scope/cap warnings visible. Native `title` alone is not usable on iPad; future help must
have an explicit touch and keyboard path.

Focused Paint/help, release-contract, release-owner and shell-comparison checks pass.
Full Node suite: 3,086 PASS / 0 FAIL / 0 skipped; changed JS syntax and `git diff --check`
pass. App changes are published on GitHub `main` at `3e3f8c95c3fd62400f0d1ccc22c514cad1977d49`;
Pages deployment succeeded (workflow 41246780287). Topology regression 41246780922 is
still running. Native iPad acceptance remains pending; see the top of TEST_CHECKLIST.md.
The complete release record is in DEV_HISTORY_1043.md; the full pre-existing DEV_HISTORY.md
was retained intact.

Next: obtain combined .1042/.1043 iPad results. On PASS, continue the app-wide help
migration in small slices, starting with UV Editor and Mesh Health UV panels; then resume
the NOM displacement payload/settings audit. Keep the existing 20,000-corner and image
budgets. Do not add another renderer or subdivision kernel. Protected
`src/multi-object-transform.js?v=0.36.1.0` remains unchanged.

## .1035 — pre-decode native colour alpha OFF repair — 31 October 2026

USER .1034 FAIL: screenshot shows right cube cyan/black checker on visible .1034.
.1033 standalone material PASS remains protected; .1034 shader-only claim was
insufficient. Three map_fragment multiplies RGB by sampled RGB, and alpha by
sampled alpha componentwise; it does NOT itself multiply RGB by sampled alpha.
Shader string tests cannot prove RGB survived browser PNG decode/resize.

Existing surface owner now passes an explicit alpha-OFF flag to its default
surface decoder. Existing nomad-scalar-png owner makes a transient opaque PNG
BEFORE createImageBitmap: unfilters original pixels, keeps original RGB including
alpha-zero pixels, sets preview alpha255, and recompresses. Shared GLB/UV decoder
has no native dependency. Explicit alpha ON and auxiliary channels keep original
decoding; source bytes, material metadata, UVs, Save/Open/NOM remain unchanged.
No source texture rewrite, canvas RGB recovery, new renderer or modelling kernel.

Supported pre-decode path: noninterlaced 8-bit RGBA/grayscale-alpha PNG; tRNS
transparency stripped for other native PNG types. Profiles/colour chunks retained.
Bounds: encoded source/output8MiB, dimensions2048 and4M source pixels, inflate output
exact expected scanline length; CRC/truncation/filter/animation/16bit-alpha refusals.
Unsupported alpha-OFF conversion keeps original body fallback, no black-map guess.
Existing GPU preview limits/lifetimes and .1033 standalone reservation remain intact.

Regression checks inspect actual browser-input PNG from original .1029 fixture:
all alpha-OFF texels exactly [55,175,220,255]; alpha ON still [55,175,220,0/255].
All five PNG filters tested with varied hidden RGB, tRNS and grayscale-alpha,
malformed/oversized/inflate overflow refused. Actual surface default decoder and
source-exact NOM roundtrip covered. Corrected .1034 alpha-ON test: default Three
onBeforeCompile is a no-op; Three expands map_fragment after that hook. .1034 CI
41152868866 FAILED; repair supersedes it only after passing validation/publication.
Restore DEV_HISTORY content from3397d287, which .1034 documentation accidentally
replaced, then retain .1034 entry and append this repair. Other old docs kept intact.
Reviewed cache closure repinned; stale .1034 index-only keys reconciled with owners.
Restore original five-step structural A/B checklist (1034 extra material step broke
completion); material check stays in build instructions. Correct stale1033 titles
and preserve1033/1034 result logs. Original13 checklist regression tests PASS.

DEVICE1035: use original docs/samples/NOM_COLOUR_ALPHA_1029.nom, Studio and Solid.
RIGHT solid cyan, no black squares; LEFT checker transparency; MIDDLE combined
alpha plus opacity. Switch/reopen VIEW; original .1032 seven-cube Colour cyan;
.1033 standalone sample unchanged. Move/UndoRedo and Save/Open/NOM retention.
Native iPad/GPU appearance acceptance still pending; do not claim device success.
Displacement remains deferred; next step is actual device validation before more work.
Validation: Node22 full suite3064 PASS/0FAIL (216.65s); focused13 material tests
and final13 checklist tests PASS. git diff --check clean. CI41154726829 and Pages41154726211 SUCCESS; live bytes verified. .1034 iPad FAIL remains recorded; .1035 GPU/device acceptance pending.

## .1034 — native colour alpha OFF shader correction — 31 October 2026

Current runtime target: 0.36.18.1034. Parent .1033 user PASS is protected,
including standalone PBR maps, seven-object import and VIEW stability.

Audit found the precise alpha-OFF defect in the existing native UV surface owner:
the RGB-only map shader hook was installed only when opacityMode() ran. A native
colour texture with use_color_opacity=false and no separate opacity map therefore
fell through to Three's default diffuseColor *= sampledDiffuseColor, multiplying
the constant cyan RGB by the image's checker alpha and producing black squares.
The original owner now installs the RGB-only shader hook for every supported lit
native colour surface with colour alpha OFF. opacityMode reuses the same hook when
a separate opacity map/factor also controls transparency. Explicit colour alpha ON
keeps Three's original RGBA sampling path; opacity, depth-write, shadow and source
byte behaviour are otherwise unchanged. No decoder rewrite or image re-encoding.

New actual-owner tests cover alpha OFF without a separate opacity map and explicit
alpha ON retaining RGBA. In-app TEST LIST adds the original comparison file:
docs/samples/NOM_COLOUR_ALPHA_1029.nom (left alpha ON, middle combined opacity,
right alpha OFF). Existing seven-object and standalone-map samples remain unchanged.
Displacement remains inspection/retention only.

Validation/publication status: source/test changes committed to main; local suite
not available in this connected session. Hosted CI and Pages/live byte verification
are pending and must be checked before calling this build fully released.
Native iPad/GPU appearance acceptance is pending.

DEVICE1034: import NOM_COLOUR_ALPHA_1029.nom in Studio and Solid. Right cube must be
solid cyan with no checker/black squares; left cube retains checker transparency;
middle retains combined colour-alpha plus separate opacity. Switch VIEW modes,
orbit, select/Move/UndoRedo, and verify prior .1033 standalone-map sample still works.
Next: confirm .1034 alpha behaviour, then separately benchmark displacement/subdivision
before implementation. Do not fold displacement into this shader correction.

## .1033 user PASS protected — 31 October 2026

User replied PASS after .1033 standalone-material test build. Protect accepted
standalone normal/emissive/roughness/metalness/opacity preview through existing
owners, six supported mapped cubes, seven-object loading, VIEW stability and
previous accepted behaviour. No new application build in this update.
This PASS does not close the separately deferred displacement preview or the
original .1032 alpha-OFF colour discrepancy (new .1033 sample uses opaque RGB).
Next narrow build: repair original alpha-OFF colour bitmap decode/resampling,
preserving RGB beneath transparent pixels without changing retained source bytes.
Then audit displacement preview subdivision/performance gates before implementation.
Current status: .1033 LIVE, user PASS; awaiting next /nextbuild for runtime work.
Optional regression: original .1032 Colour cube should eventually be solid cyan
with colour opacity OFF; enabling opacity should reveal its alpha checker.

Publication: application commit bbe1896581176abdfb297404161d5023b3d9a26a,
reviewed tree 8554d21a5068f6f38b0feb1d825bcd0c043643b0, fetched main verified.
Pages41150967831 SUCCESS; live version/shell/material/overlay/render/test-list and
91,528-byte sample all byte-identical. See docs/publication-1033.md. Hosted
Topology regression41150968538 completed SUCCESS. .1033 LIVE and READY FOR TESTING.
Manual iPad appearance acceptance remains pending; .1032 loading/VIEW PASS protected.

## .1033 — standalone native material maps — 31 October 2026

Current build: 0.36.18.1033. Parent main: 1cd744b63ff35cafea7a56b01c0cfbd81b53645f.
Reuses nomad-material-resource and uv-image-surface-preview: Studio/Solid now
accept normal, emissive, roughness, metalness and opacity maps without a colour
image, using native constant color (white default), roughness .25, metalness 0.
No generated colour texture or parallel renderer. Invalid existing colour bindings,
unlit, unsupported projections/materials and displacement-only keep prior fallback.
Map-only overlay replaces body only after a successful decode; failed/late work
releases the original owner and reservation. Source images/UVs/materials remain exact.

Protect explicit .1032 user PASS: seven-cube visibility/spacing and VIEW stability.
Four colour surfaces remain protected; up to eight map-only surfaces share original
aggregate ceilings: 15M decoded pixels, 80k UV corners, 32MiB encoded sources.
Per-map limits unchanged. Parent loader changes are cache-pin-only. main.js and
multi-object-transform remain untouched; no broad UI changes.

Fresh comparison: docs/samples/NOM_STANDALONE_MAPS_1033.nom. Seven independent
named cubes, same accepted spacing; TRUE opaque RGB checker for Colour and
Emissive. .1032 fixture remains immutable. Displacement stays retention/inspection
only, pending subdivision/performance work. Original .1032 alpha-OFF cyan/black
bitmap discrepancy remains OPEN and is not fixed by the new sample.

Hands-on pending: import new sample, verify all seven cubes and six supported
material channels in Studio/Solid; inspect gloss/reflections while orbiting.
Check opacity holes and shadows, switch/reopen all VIEW modes, Move/Undo/Redo,
Save/Open and export NOM. User PASS required for actual iPad/GPU appearance.
Next: address alpha-OFF bitmap decoding separately after this material validation.
Validation: Node22 full suite 3058 PASS, 0 FAIL (102.29s); final additional budget check and all four .1033 focused tests PASS on Node22. Existing 30 native material tests PASS. git diff --check clean. Hosted CI41150968538 and Pages41150967831 SUCCESS; live bytes verified.

## .1032 user PASS — loading/VIEW accepted; material gaps observed — 31 October 2026

User explicitly: “1032 PASS > all 7 cubes visible, no problems with view mode
disappearing.” Protect seven-object visibility/spacing, VIEW startup preservation,
all original mode actions/reopen and .1030 accepted behaviour. This is NOT native
standalone-PBR/displacement/opaque-colour-alpha acceptance. No new build this update.

User screenshots: BoxLab shows only Colour cube textured, other six plain. Nomad
shows Normal/Emissive/scalar/Opacity/Displacement effects; Colour cube solid cyan.
Source audit confirms native nomadColourSurfaceSource returns null without color;
nomadPBRSurfaceSources and original UV overlay consequently cannot activate other
maps by themselves. Seven-object fixture intentionally assigns exactly one slot
per cube. Therefore this exposes the remaining no-colour-map viewport dependency;
retained maps were not lost. Extend the SAME resource/material overlay owners for
supported normal/emissive/roughness/metalness/opacity without requiring a color map.
Displacement remains separately deferred behind subdivision/performance gates.

Important fixture finding: 01Colour PNG is128x128 with EXACTLY ONE RGB value
[55,175,220], and alpha0/255 checker. Every fixture material has use_color_opacity=0.
Nomad's uniform cyan is expected: the checker is ALPHA, not a colour pattern. Do
not call this missing colour texture or change Nomad bindings based on appearance.
BoxLab's checker/black squares despite alphaOFF is a separate discrepancy. Native
plan requests unpremultiplied bitmap but browser decode/resampling may lose RGB
under alpha0; exact cause not verified on iPad. Do not claim it fixed from a mocked
bitmap test. Investigate original decoder, keep source bytes unchanged, and use a
real opaque RGB colour-checker in the next comparison fixture to avoid ambiguity.

Status: current LIVE1032; explicit loading/VIEW PASS protected. Material viewport
gap and alphaOFF colour discrepancy OPEN. No runtime/code/new build this update.
Next scoped build: audit no-colour native base material path, preserve accepted
1032 UI, add meaningful per-channel sample and actual owner coverage; investigate
alphaOFF colour separately, retaining displacement as inspection/export-only.
Possible checks now: UV Editor Image on Normal/Opacity/Displacement cubes confirms
retained references; no repeated loading/VIEW regression test or reinstall needed.

## .1032 publication and final retest proof — 31 October 2026

Application runtime674828d515e5db3d6aa87fcf4f4fff94de47199a/tree41917b2d matched
validated local04d6863c tree;29 uploaded blobs verified. Final sample/test correction
b73818ed3deeec1280838e6c39c3b011cde08eb1/treeb667f741 matched validated local86f6be0e.
Application JS remains byte-identical to674828d5. Final sample blob:
4a9a16d419f4068487a2d093a9850f838bc6ecbd (91,588bytes). Spaced rows keep every cube
clear of size1 startup cube AFTER original2-unit import fit; actual File test asserts
that separation for all7. Import ADDS seven named cubes; an existing cube may remain.

Pages41147618892 SUCCESS. All8 checked public paths match final app/sample content:
shell/manifest,render owner,shared image resolver,UV workspace,native adapter,test
list and final spaced sample (sample rechecked after final deployment). Live cloud
DOM: title1032,all12 looks including Cavity/Silhouette,Studio->Solid->Studio status,
close/reopen retains list. Cloud WebGL remains disabled; screenshot API timed out.
This is UI/DOM activation evidence, not GPU/iPad pixel or material acceptance.

Full Node24.22.1:3055PASS/0FAIL/0skip/0cancel (107.44s), final fixture-only6PASS.
Full final CI-matching Node22.23.4:3055PASS/0FAIL/0skip/0cancel (100.18s).
Old hosted41146362394 failed on the two cross-Node compressed-demo-byte comparisons;
reproduced3053PASS/2FAIL on Node22. Replaced ONLY demo-equivalence assertions with
independent exact geometry/UV/material bindings,CRC/PNG pixels and literal16-bit
bytes. Production source-byte round-trip assertions stay unchanged. Corrected hosted
rerun41147618975 was in_progress at this proof; its final result is recorded in
`docs/publication-1032-ci.md`. Do not cite the superseded failed run as current CI.

GitHub upload/ref errors were transient: reuploaded two orphan blobs,verified exact
tree; REST-created correction commit was initially unavailable to GraphQL ref update.
Anchored it via repair/1032-fixture-validation,then expected-main non-forced update
succeeded. Keep this recovery reference; no force push or permission bypass used.

Build .1032 LIVE / READY FOR NATIVE RETEST once final hosted result below is checked.
.1031 user FAIL remains recorded; .1030 is last user-accepted build. No .1032 PASS
inferred. DEVICE: VIEW all12 before import,Studio/Solid/reopen; import FINAL sample
01Colour through07Displacement; select a cube,radialUV->UV Editor->Image shows its
ONE raw map;BackTo3D/Close and recheckVIEW. Exact original iPad whole-menu failure
cause remains unproven; repaired deterministic overwrite/ready-host defects covered.
No new feature work until repair feedback.

## .1032 — VIEW startup repair and seven-object retest — 31 October 2026

User .1031 FAIL: “7 Objects did not load” and VIEW modes “seem to have been
removed. BIG FAIL”. Stop feature rollout; .1030 remains the last accepted build.
Baseline main0c18e678/runtime80e2d61d. The .1031 sample ACTUALLY contains ONE cube
with seven maps, not seven objects. No importer object-loss reproduction found;
replace unclear retest with an explicit seven-object fixture instead of pretending
the original file contained seven. Keep .1031 failed/pending device gate visible.

VIEW source/buttons were not intentionally removed. Cloud browser on live1031
shows all12 look controls, but cloud WebGL is disabled, so this does NOT refute
native feedback or prove GPU operation. Concrete owner flaw reproduced: installUI
uses host.innerHTML, deleting Cavity/Silhouette if their independent owners run
first; dataset.ready also prevents restoring an emptied host. Two new real-owner
DOM tests FAIL against1031 source and PASS after repair. Exact iPad whole-menu
failure cause remains unproven; no speculative CSS/compositor or cache diagnosis.

Original render-modes installer now adds only missing base buttons from its same
10-button template, preserving existing Cavity/Silhouette nodes/listeners. Per-host
delegation binds ONCE. Native VIEW open re-runs this idempotent installer, restoring
missing/cleared base controls without polling, new render engine or geometry changes.
Original Facegroup controls and actual setMode actions retained. No shader/light/
material/selection/history/input/CSS/frozen/main/Multi implementation changes.

Native raw-image inspection adapter moved OUT of shared uv-image-preview into
workspace-only nomad-uv-image-choices. Shared image controller receives its resolver
as an option; GLB/3D paths retain original resolver and decoder. This removes the
inspection dependency from the render-mode graph; NOT a claim that it caused the
reported failure. Existing1031 seven-slot/byte/16-bit/cancel/UV read-only tests stay
active through the original workspace adapter. No duplicate decoder or image pool.

New docs/samples/NOM_SEVEN_OBJECTS_1032.nom: SEVEN independent cubes in two rows,
named01 Colour,02 Normal,03 Emissive,04 Roughness,05 Metalness,06 Opacity,
07 Displacement. Each contains ONE exact raw map reference for UV Image inspection.
Non-colour cubes may have ordinary solid 3D shading; this is a loading/inspection
fixture, not a claim of no-colour-map PBR or displacement rendering support.
Actual File dispatcher->fit->manager adds all7; checked sample matches generator.
Existing1031 one-cube fixture remains reproducible; do not overwrite it silently.

85 focused PASS/0FAIL/0skip, including4 new regressions, actual imported7 and
workspace/VIEW/native/GLB/release protection. Reviewed reverse-loader pins1032 and
canonical recovery chain; other runtime JS edits are pins only. Full local Node24.22.1:3055 PASS/0FAIL/0skip/0cancel (107.16s). No runtime/test edits after full-suite start. Publication and final CI evidence: docs/publication-1032.md and docs/publication-1032-ci.md; native .1032 acceptance is not inferred.
In-app test list explicitly distinguishes seven OBJECTS from seven MAPS.
DEVICE1032 first openVIEW before import: all12 looks including Cavity/Silhouette;
Studio->Solid->Studio and close/reopen. Import new sample: seven named cubes;
select a cube,Object radialUV->UV Editor->Image to see its ONE map,BackTo3D/Close,
recheckVIEW. Orbit/UndoRedo and accepted1030 transform sample sanity.
Next ONLY device repair feedback; defer new native material/performance features.

## .1031 publication verified — 30 October 2026

Runtime80e2d61d505226073af7f27f3842c40ec3f8b3dd; fetched origin/main tree
8c1f7130f0c55f6e9ef72683bef5c5fee931f4ed equals validated local6ba8ee98 tree.
All25 changed blobs hash-verified before expected-main/non-forced update.
Pages41058750880 completed SUCCESS.9/9 fresh live byte matches: shell/manifest,
UV image resolver/workspace,Mesh Health,test list,drawer,unchanged native material
plan and sample NOM (74,396bytes; retry after one transient503).
Full local Node24.22.1:3051 PASS/0FAIL/0skip/0cancel (121.47s), focused79PASS.
No runtime/test edits after full-suite start. Hosted topology41058751078 was
in_progress at proof; no hosted full PASS claimed. Native appearance gate pending.
This proof is documentation-only; runtime/contract stay exactly validated.

Build .1031 LIVE / READY FOR TESTING. User .1030 PASS protected. In Object mode
select sample cube -> radial UV -> UV Editor -> Image -> inspect7 named maps.
Raw image references, no material transforms/factors; displacement inspection only.
Pan/zoom/switch,Back to3D/Close/reopen; SaveOpen.boxlab and NOMAD preserve maps.
Next native viewer feedback then audit no-colour-map material preview; bounded
subdivision/displacement and benchmark decision remain deferred.

## .1031 — native NOM images in the existing UV Editor — 30 October 2026

User .1030 PASS /nextbuild protects per-map UV translation/rotation, accepted
native PBR/alpha/opacity/retention and round trips. Baseline main fceec6ea /
runtime caf0dede. Hosted .1030 regression41052704373 now completed SUCCESS.
Current numbered release .1031; validation/publication follows below.

Audit: UV workspace's original Image button/dropdown/controller/canvas only
resolved GLB resources. Native NOM materials already retain encoded maps and have
3D preview owners; reconnect the original viewer rather than add another inspector.
Existing importedUVImageChoices now resolves native resources via original
nomadMaterialMaps validation. Workspace requests Colour, Normal, Emissive,
Roughness, Metalness, Opacity and Displacement. Each option uses actual slot/name
and original bytes; native separate scalar images have NO inferred GLB G/B channel.
Default callers stay colour-only; GLB map resolution/packed-channel policy unchanged.

This is RAW image inspection in tile0–1. Explicit native status says inspection
only and material mapping not applied: no tiling/rotation/factors baked here, no
3D displacement support implied. PNG/JPEG signature/MIME and 8MiB default source
bounds remain; original decoder caps visual output at1024square. Sixteen-bit source
is retained unchanged despite the bounded browser image preview. Invalid resources
return no choices; invalid/unsupported image or oversize omits that reference only.
Safe option.textContent, original selection/pan/zoom, read-only native UV controls,
serial generation cancellation, late bitmap release, reopen/reset and source/history
remain. No raw-pointer/rendering/modelling/UV/export kernel or schema changes.

Five new real-owner tests cover all7 exact references/name safety/budgets/MIME,
no-colour input, late switch/close/failed decode, actual readonly UV workspace
buttons/canvas and exact pooled/inline SaveOpen/native NOM roundtrip/sample bytes.
79 focused PASS/0FAIL/0skip incl accepted native1030/1025–1029, GLB image/surface/
packed scalar/workspace/release checks. Full local Node24.22.1 suite:3051 PASS/0FAIL/0skip/0cancel (121.47s). No runtime/test edits after full-suite start. Publication verified in docs/publication-1031.md; no native browser/GPU appearance acceptance inferred. Reverse cache graph and canonical
release pins reviewed; parent changes are pin-only. Main/Multi1.0/frozen betas,
1030 material plan and actual3D/shadow implementations unchanged.

Generic sample docs/samples/NOM_MAP_INSPECTION_1031.nom is one cube with all7 maps,
including 16-bit triplanar displacement retained for inspection/export. In-app test
list updated; prior .1030 ratings retained, no new A/B batch.
DEVICE1031 import sample -> Object radial UV -> UV Editor -> Image; choose all7
images. Pan/zoom and switch; Back to3D/Close/reopen; SaveOpen.boxlab and NOMAD keep
maps. Retest accepted1030 viewport sample if convenient. Next native viewer feedback,
then audit supported PBR materials lacking a colour texture; subdivision/displacement
still needs its separate bounded performance/benchmark decision.

## .1030 publication verified — 30 October 2026

Runtime commit caf0dede9640b6fffefec02b501f670ba06d12db; fetched origin/main tree
8f0661e08a9319c8fa49b59546281d39b0993dfa matches validated local 1edf7cf4 tree.
All44 uploaded blob hashes verified before expected-main, non-forced ref update.
GitHub Pages41052704232 completed SUCCESS. Eight fresh public files byte-match:
version.json,index.html,native material plan,UV image overlay,drawer/face-layout
canonical loader chain,in-app test list and downloadable NOM transform sample.
Full local3046 PASS/0FAIL/0skip/0cancel (214.23s); final15 transform/release/cache/
identity checks PASS after the parent pin-only correction. Hosted topology41052704373
was in_progress at proof time; no hosted full PASS or native GPU acceptance claimed.
No functional runtime/test changes after the full suite started. This publication
proof is docs-only; runtime and asset contract remain byte-identical.

Build .1030 LIVE / READY FOR TESTING. User .1029 PASS protected. DEVICE1030 import
sample,compare original/offset/sideways repeated arrow in BoxLab and Nomad;
Studio/Solid/orbit,MoveUndoRedo,looks/back,SaveOpen.boxlab,NOMAD/Nomad. Accepted
colour-alpha1029 sample unchanged. Next follow native texture-transform feedback;
triplanar/displacement and their performance gates remain separately deferred.

## .1030 — native NOM texture translation and rotation — 30 October 2026

User explicitly reports .1029 PASS and /nextbuild. Protect colour-image alpha,
combined separate opacity/scalars, solid OFF control, source retention and all
accepted .1025–.1028 PBR/round-trip/lighting behaviours. Baseline main/runtime
6dff6e5a415b09b065b19f6e8285bac7d9ce684d. Current numbered release .1030.

Audit found native texture transforms already retained but viewport deliberately
refused nonzero offsets/rotation. Existing nomad-material-resource plan and
uv-image-surface-preview remain authoritative. Verified convention against
stephomi/nomad-link commit08391c8e00f274913c673e2459ed5a2e059a0ac0,
blender/nomad_blender_link/__init__.py set_mapping_transform: radians, native
UV origin at top left, scale THEN rotation THEN offset about UV zero. Conjugating
its Blender mapping by V -> 1-V gives native matrix rows:
[cos(r)*sx, sin(r)*sy, offsetX]; [-sin(r)*sx, cos(r)*sy, offsetY]; [0,0,1].
Three automatic texture transforms have a different order under nonuniform scale;
use its original per-texture matrix with matrixAutoUpdate=false, not baked UV edits.
Each colour/normal/roughness/metalness/emissive/opacity map has its own transform.
UV Image/always-unlit stay colour-only, now with supported colour transforms.
Malformed/nonfinite or Float32-overflow scale/offset remains retained-only; invalid
auxiliary skips only that map. Auto/UV projection, budgets, exact source bytes,
original picking/geometry/history, serial decode/cancel/disposal, transparency and
Studio shadow owners unchanged. No new renderer, UV/modelling kernel or UI reskin.
Triplanar/displacement/refraction/additive/dithering remain separately unsupported.

Four new actual-owner/real-Three tests check independent Blender-conjugate golden
UV positions, both rotation signs, signed/nonuniform scale, every map matrix and
colour space/alpha, unchanged UVs/source, malformed input and late cancellation,
UV Image/unlit and byte-identical pooled/inline SaveOpen and native NOM parse/export.
Older .1025–.1028 nonzero-transform refusal fixtures now use nonfinite transforms;
the same refusal assertions stay active and new tests cover the expanded capability.
41 focused checks PASS/0FAIL/0skip including release/cache/identity protection.
Full local Node24.22.1 suite: 3046 PASS/0FAIL/0skip/0cancel (214.23s). Final canonical parent-loader/cache checks rerun: 11 PASS after a pin-only correction to drawer -> face-layout -> release-version. No functional runtime/test changes after full-suite start. Publication verified: see docs/publication-1030.md; no GPU/iPad PASS claimed.

Generic docs/samples/NOM_TEXTURE_TRANSFORM_1030.nom (76,188 bytes): cyan arrow on
four coloured quadrants. Left original, middle offset[.25,.125], right scale[2,1]
then pi/2 rotation with offset[0,2]. Same source image; compare SAME file in Nomad.
In-app test list updated; earlier .1029 ratings retained; no new A/B batch.
Reviewed reverse loader graph and canonical release/recovery pins .1030; other
runtime JS changes are import pins only. Main/Multi1.0/frozen betas untouched.

DEVICE1030: import sample in Studio/Solid, compare original/shifted/sideways repeated
arrow with Nomad; orbit/select/Move/UndoRedo; switch looks, SaveOpen.boxlab and
NOMAD/Nomad comparison. Accepted .1029 colour-alpha sample should stay unchanged.
Next: native transform feedback, then audit remaining sampler/projection gaps;
displacement/subdivision needs its separate bounded performance/benchmark decision.

## .1029 — native NOM colour-image alpha — 30 October 2026

User corrects initial1028 FAIL: “1028 PASS - refresh took some time but it worked
eventually :) /nextbuild”. This supersedes the initial report; protect accepted
1028 grayscale opacity/blending/backface/shadow handling plus1027 emission and
1026/1025 PBR/retention. Refresh lag is an observation, not evidence of opacity
failure; verify new shell/manifest/pins/live bytes, no speculative refresh changes.
Baseline main797f3538 / runtime d781f169.

Audit: native material already retains use_color_opacity. Extend existing resource
plan and UV overlay only: explicit true/1 opts into colour-image alpha in lit native
Studio/Solid. false/0/absent stays solid unless existing opacity map/scalar applies.
Unknown flags retain prior opaque inspection/refusal; no truthiness coercion.
Three's ORIGINAL RGBA map shader now runs for opted-in surfaces, multiplying image
alpha with existing linear alphaMap and factorOpacity * blending material opacity.
Accepted1028 RGB-only shader stays for colour-alpha OFF when opacity is otherwise
active. Native lit colour requests existing unpremultiplied bitmap path even when
alpha OFF so nonzero RGB under zero alpha survives; no pixel rewrite/re-encode.
Existing serial cancellation, preview budgets, source bytes, normal/scalar/emission,
selection/picking/history, shadow/backface lifetime and both Studio owners retained.
Unlit/UV Image retain prior colour-only policy; refraction/additive/dithering/native
vertex opacity remain unsupported. Transparency sorting limitations unchanged.
No geometry/subdivision/extra renderer/light or global material change.

Four new real-owner/Three/actual RGBA PNG checks cover explicit flag semantics,
RGBA vs RGB-only shader routing, combined independent map/scalar factors, solid OFF
control, raw zero/full alpha+nonzero RGB and unpremultiplied decoder/cancellation,
unlit/UV Image and exact pooled SaveOpen/native NOM bytes.1028 test now accepts
explicit flag1 per new feature and still rejects invalid2; all previous map/shadow/
cleanup assertions retained.35 focused PASS/0FAIL/0skip. Full final local Node24.22.1 suite3042 PASS/
0FAIL/0skip/0cancel (222.31s); no runtime/test edits after full-suite start.
Syntax/diff clean. No native GPU/iPad visual acceptance inferred.
Reviewed reverse-loader cache closure; most changes import pins only. Protected
main/Multi1.0/frozen betas, decoder and both1028 Studio shadow owners unchanged.
In-app list includes1029 checks; prior1028 ratings retained; no A/B batch required.

Generic docs/samples/NOM_COLOUR_ALPHA_1029.nom: left alpha ON checker holes; middle
same image x separate2x opacity map x uniform65% (factorOpacity .8); right same image
alpha OFF, solid. Fixture is test-only RGBA PNG construction plus original native
writer; original production opaque PNG encoders untouched. No user artwork.
DEVICE1029 Studio/Solid orbit: left checker holes,middle combined transparency,
right solid cyan; select/Move/UndoRedo,looks/back,SaveOpen.boxlab,NOMAD/Nomad.
Accepted1028 and1027 samples unchanged. User .1029 PASS recorded on 30 October 2026.
Next native colour-alpha feedback, then audit native texture translation/rotation
sampling through same owner; displacement/subdivision remains separately deferred.

## .1028 — native NOM opacity viewport — 30 October 2026

Publication verified: runtime d781f169d8e594107147fa61081fa751a9dcb15a;
fetched origin/main treedc71f74e7ea3d495382cd651870cf4616bdfa0e6 exactly matches
validated/uploaded files. All45 changed blobs hash-verified before non-forced,
expected-main update.9/9 fresh live byte matches: shell/manifest,native resource,
UV surface/decoder,render-modes,late Studio scene fix,test list and NOM sample.
Pages41033460133 and hosted topology41033461559 were in_progress at last query;
no hosted full PASS claimed. Broad local3038PASS and final focused31PASS remain
validation. Build1028 LIVE / READY for native opacity testing; native GPU/iPad
appearance gate remains pending. This publication proof changes documentation only.

User explicitly reports “1027 PASS /nextbuild”. Protect accepted emissive1027,
normal/scalars1026, colour/tiling/retention1025 and underside lighting1024.
Baseline mainfb2fc2de / runtimef1b4405f. Repo/source audit confirms original native
resource/UV overlay/decoder and render-modes are authoritative.

Studio/Solid lit native surfaces now preview separate opaque grayscale opacity maps
(linear alphaMap <=512square, saved factorOpacity * material blending opacity) and
simple blending material uniform opacity including zero. Original colour still
required. Opaque base or blending only; other native types and use_color_opacity
remain retained-only for opacity; accepted opaque colour/PBR inspection is preserved
for colour-alpha files. Per-map repeat/sampler and combined8MiB/4surfaces/20k corners
remain. Unlit/UV Image keep prior colour-only policy; source bytes/settings untouched.
Unsupported/failed opacity retains accepted colour/PBR and original opacity fallback;
late cancellation closes image and cannot activate transparency.

One scoped original Standard material shader hook ignores colour-map alpha while
sampling RGB, because native colour alpha is opt-in/deferred. Original bitmap decode
requests unpremultiplied RGB for these surfaces without changing sRGB conversion.
No canvas alpha rewrite/re-encode: that rejected approach loses RGB at alpha0 through
canvas premultiplication. Shader uses installed Three0.179.1 map chunk/cache key.
Native transparency uses existing alpha blending/depthWritefalse; original mesh
picking remains solid. Transparent self/intersecting sorting and optical refraction
fidelity are NOT claimed. Original orange backface cue hides for confirmed translucent
surfaces and restores on disposal. Mesh shadows disabled (not transparent shadows);
both original Studio refresh owners respect overlay lifetime flag so it cannot re-enable solid
shadows. General floor contact cue remains unchanged. No geometry/history/input,
extra renderer/light, global material override or duplicate owner.

Six new owner/real-Three tests cover guards/budgets/factors/sampling, material and
shader semantics, uniform+map and zero alpha, failure/late disposal, decoder options,
actual Studio/Solid/rig and late pointer-release scene-refresh cleanup and exact pooled project/NOM byte roundtrip.
31 final focused PASS/0FAIL/0skip. Broad local Node24.22.1 suite3038 PASS/
0FAIL/0skip/0cancel (199.52s), following earlier3038PASS. Final focused31 rerun
covers backward-compatible opaque colour-alpha fallback and serializable UUID
opacity ownership (no circular userData). Syntax/diff clean; no native GPU PASS.
Reviewed reverse-loader pins include original decoder/UV/export/paint parents;
most changes are cache references only. Main/Multi1.0/frozen betas, actual light
code and accepted1027 emission behavior retained. In-app checklist includes1028.
Generic sample docs/samples/NOM_OPACITY_1028.nom uses original native writer;
left grayscale checker opacity, middle35% uniform, right opaque control.

DEVICE1028: import sample Studio/Solid, orbit and inspect checker holes/middle
transparency/control; no orange fill through transparent areas. Select/Move/UndoRedo,
switch looks/back; Save/Open.boxlab and NOMAD/Nomad retain opacity settings/maps.
Also reimport accepted1027 emissive sample for quick sanity. No new A/B batch.
Next: native opacity feedback, then audit colour-alpha support/remaining transform
sampling before displacement; displacement subdivision remains separately deferred.

Sources: official Nomad material manual https://nomadsculpt.com/manual/material
and stephomi/nomad-link blender/nomad_blender_link/__init__.py: separate non-colour
opacity and opt-in colour alpha; implementation uses bounded grayscale only.

## .1027 — native NOM emissive viewport — 30 October 2026

Publication verified: runtime f1b4405fcdbde50384f2b07c51d535ee8e3bce8e;
fetched origin/main tree6de75a1f9b6abab77cdc9453d11c6fc769f32a5d exactly matches
tested/uploaded tree. All40 changed blobs hash-verified before expected-main,
non-forced update. Seven fresh live files byte-match: shell/manifest, material
resource/overlay/import owner/test list and downloadable sample. Pages41030968556
and hosted topology41030969386 were in_progress at last query; no hosted PASS
claimed. Full local3032PASS remains validation. Build1027 LIVE / READY for native
emissive testing. No runtime edits after full suite; native visual gate pending.

User explicitly reports “1026 PASS /nextbuild”. Protect accepted native normal,
roughness/metalness, colour/5x tiling, retained source bytes and round trips, and
1024 underside lighting. Baseline main b07c2859 / runtime 68320e5c.

Audit: existing nomad-material-resource and uv-image-surface-preview own native map
planning/decoding/material lifetime. Extend those owners only: supported opaque
UV/Auto emissive texture in Studio/Solid, sRGB image, saved linear factorEmissive
RGB and factorEmissiveStrength, independent repeat/sampler. Saved zero values remain
zero. Invalid factors/projections or exhausted combined8MiB budget remain retained-
only; failed/late auxiliary decode keeps accepted colour/PBR and cleans up normally.
Emission is surface brightness, with no added scene light/bloom/renderer. Colour
source still required; always_unlit and UV Image remain colour-only inspection.
Opacity/displacement display and translated/rotated/triplanar sampling stay deferred.
Original source bytes/material JSON/export/codec and geometry/picking/history retained.
Four native surfaces/20k corners; emissive1024square uses original serial decoder.

Four new real-owner tests cover plan/factors/tiling/budget/refusals, actual Three
sRGB emissiveMap/intensity and existing data maps, late/failure/unlit cleanup, and
byte-identical pooled SaveOpen/NOM. Original1025/1026 tests unchanged.25 focused
checks PASS/0FAIL/0skip. Full local Node24.22.1:3032 PASS/0FAIL/0skip/0cancel
(185.63s); four new tests also rerun after adding explicit zero-factor assertions.
Syntax/diff clean; no native GPU/iPad emissive acceptance inferred.
Reviewed reverse-loader cache closure; most changes are pins only. Main/Multi1.0,
frozen betas, actual1024 lighting and paint/reflection code unchanged. Existing
in-app test list includes1027 checks; no new A/B batch required.

Generic sample: docs/samples/NOM_EMISSIVE_1027.nom, regenerated by the existing
nomadPBRFixture({emissive:true}) and native writer. Left cube adds blue emissive
factor/strength2 to normal+roughness, middle PBR and right colour controls unchanged.
DEVICE1027: import sample Studio/Solid and orbit below; left emissive remains bright,
other cubes retain normal/scalar shading; switch looks/back. Save/Open.boxlab and
NOMAD reopen in Nomad retain it. Check accepted1026 sample still looks the same.
Next: native emissive feedback; opacity display needs separate scoped audit, while
subdivision/displacement remains deferred. Publication proof follows below.

## .1026 — native NOM normal / roughness / metalness viewport — 30 October 2026

User explicitly PASSes1025 and requests /nextbuild. Protect accepted native colour/
5x tiling,retained maps/SaveOpen/NOM/source-unit pipeline and1024 lighting. Baseline
mainb20f630d/runtimeb7507920. Audit original resource/UV-image/decoder and existing
paint reflection pool925; no parallel material/geometry/picking/history owner.

Existing Studio/Solid NOM colour overlay adds linear tangent normalMap (factorNormal,
normal_neg_y/legacy flip_y),separate opaque GRAYSCALE roughness/metalness maps and
saved factorRoughness/factorMetalness. Independent supported UV/Auto/repeat sampling.
Data decode uses no colour conversion/premultiplication; scalar canvas replicates
validated grey into RGB for Three G/B reads. Coloured/translucent scalars stay
retained-only rather than guessing a channel. Colour appears first; failed/unsupported
auxiliary keeps it. Always-unlit and UV Image remain accepted colour-only inspection.
Metallic map materials reuse exact925 shared/refcounted room PMREM if scene has no
explicit environment; material-only,unavailable GPU gracefully uses direct lights.
Original source bytes,bit depth,material JSON,codec/import/export behavior unchanged.

Bounds4native surfaces/20k corners each; colour+normal1024square/scalars512square;
combined unique encoded choices<=8MiB per surface. Original24MiB retained pool.
Opacity/emissive/displacement still retained-only; colour source still required;
translation/rotation/triplanar remain unsupported display. No new dense geometry,
new startup default or change to1024 floor/lights/navigation/Pivot/selection/Paint.
NOM import status now describes supported normal/grayscale scalar preview honestly.

Six new actual-owner/real-Three tests cover plans/factors/Y/per-map transforms,
linear decoder/grayscale/alpha/refusals,cancel/late/no-extra-start,reflection cleanup/
explicit environment,unlit/UVImage,SaveOpen/NOM byte stability and actual Studio/Solid
integration/picking/source geometry. Existing1025 colour-only baseline fixtures made
explicitly colour-only; ALL original colour assertions/all-map retention tests kept.
157 focused PASS/0FAIL/0skip. Final full local Node24.22.1 suite3028 PASS/0FAIL/
0skip/0cancel (183.48s); changed JS syntax/diff clean. Cloud WebGL was disabled during1025; no new browser/GPU or
native1026 visual acceptance claimed. Details/docs/nomad-pbr-preview-1026.md.

Generic ready-to-import NOM_PBR_1026.nom (79,292bytes) supplied separately:3 cubes,
normal+roughness / metallic+roughness / colour control. Original procedural128maps,
no private artwork; regenerate from tests/helpers/nomad-pbr-fixture.mjs. No user asks
to construct backend fixtures. Reviewed1026 child/parent/cache closure incl original
UV decoder->workspace/Lab/exports and canonical release->face-layout->drawer; most
changes are pins only. Protected main/Multi1.0/frozen betas and actual1024 lighting
bytes unchanged. No new A/B batch.
Published runtime68320e5cec753747de8ecb5697158aa536cd5428; fetched origin/main tree
7b59ab712d2d6229c6dbf89e691e5b8a7825ce6b exactly matches tested/uploaded source.
All44 changed blobs hash-verified before non-forced expected-main update. Pages
41025737253 SUCCESS;9/9 fresh live files byte-match: shell/manifest,native resource,
decoder,UV surface,import/render owners and unchanged reflection925/Multi1.0.
Hosted41025737405 in_progress at proof; no hosted full PASS claimed. Full local3028
PASS/0FAIL/0skip remains final validation. Build1026 LIVE / READY for native PBR test.
No runtime edits after final full suite; no rendered-browser/iPad acceptance inferred.
DEVICE1026 import sample Studio/Solid,left normal/roughness relief,middle metallic
variation while orbiting,right colour control; SaveOpen.boxlab + NOMAD/Nomad sanity,
old MAP TEST colour/5x accepted. Next native feedback then emissive preview through
same owner; opacity/displacement display deferred.

## .1025 — native NOM map retention and viewport colour — 30 October 2026

User .1024 PASS protected; current baseline main4c45138c/runtimed90b3154.
User requests returning to native NOM texture viewport work and /nextbuild.
Audit confirms1015 importer ignored material/images; existing UV image overlay,
resource pool/codec and native NOM exporter are authoritative. See
`docs/nomad-material-retention-1025.md` for implementation and exact scope.

Native source:'nomad' resource stores material JSON + encoded referenced images,
original UVs and import fit. Resource envelopev4 uses EXISTING24MiB image pool/
transport; strict BoxLab UVv3 and GLBv1/v2 unchanged. No fake GLB provenance.
Original NOM writer copies every native texture slot/byte/settings (including
opacity/emissive/16-bit displacement and separate scalar maps),remaps image indices,
never enters GLB packed conversion. Export-local fit reversal preserves source
world positions/units. Existing topology signature refuses stale textured export;
resources remain saved/Undo-restorable. Native UV editing remains refused initially.

Studio/Solid auto-display supported opaque PNG/JPEG UV/Auto colour maps via original
UV overlay/buildGeometry/decode/disposal with scene-lit Standard material. Original
UV Image is unlit inspection. Existing normals,scalar material constants and scene
lighting retained; other texture maps NOT displayed yet. Original body picking,
selection/history/geometry and1024 lighting unchanged. Source UVs retained; scale
5x5 respected. Rotation/translation,triplanar,transparency are retained-only. Native
node/procedural structure/local-triplanar fidelity after baked transforms not claimed.
Budget4 surfaces/20,000corners each/8MiB source image/1024square decoded preview.
Hidden/reference/linked/modifier/procedural guards retained. Textured native GLB
export explicitly refuses rather than dropping maps; NOMAD/.boxlab retain them.
Untextured NOM geometry/UV GLB path retained. REIMPORT original.nom; old projects
cannot recover maps previously discarded by1015.

Six new actual-owner/real-Three tests cover all slots/raw hashes/16-bit/pooled+inline
SaveOpen/browser NOM export/source units,dispatcher/malformed/stale refusal,lit5x
surface/picking/active+inactive guards/cancel/disposal/display budgets. Original
synthetic paint-warning fixture now has valid empty material; original assertions
retained,new tests explicitly reject invalid material/image refs.159 focused checks
PASS; final full local Node24.22.1 suite3022 PASS/0FAIL/0skip/0cancel (110.32s).
Syntax/diff clean.
Real MAP TEST and MAP TEST(1) both File-import->fit->pooled SaveOpen->browser NOM->
parse PASS: exact colour image hash/settings and5x5 repeat,source worldpositions
within2e-6;496v/504f Cube and7911v/7916f Text preserved. Private files not committed.
No rendered-browser/native iPad or complete PBR/vertex-paint fidelity claim.

Reviewed1025 resource/codec/paint/export/import/render/overlay parents and canonical
release->face-layout->drawer/UV Lab closure; most parent diffs are import pins only.
Accepted1024 actual light code,main/Multi1.0/frozen betas and geometry kernels remain.
No new A/B test batch.
Published runtime b75079208f1b1fc3ca9546c8854c0ea8a954af6d; fetched origin/main tree
80fdac209d1a9778c7a8650fe870b901c8fc2bf3 equals tested/uploaded tree exactly.
All39 changed blobs verified before non-forced expected-main update. Pages
41012329078 SUCCESS; hosted full regression41012329141 completed SUCCESS.
18/27 fresh live file byte matches; remaining9 requests timed out at network proxy,
not counted PASS. Live browser separately confirms title/data/visible1025 and all
six render/import/export/codec-parent/release shell pins1025. Browser's WebGL is
explicitly DISABLED,so no rendered startup/texture visual or native iPad PASS claim.
Build1025 DEPLOYED / READY for native colour/round-trip testing. No runtime edits
after final full3022PASS. Publication proof is documentation-only.
DEVICE1025 reimport MAP TEST.nom in Studio/Solid; colour patterned cube visible with
correct5x tiling,orbit/select/Move. SaveOpen.boxlab retains texture. Export NOMAD,
open in Nomad and compare texture/tiling. Switch looks/UndoRedo;1024 underside and
floor cycle sanity. Next native colour feedback,then normal/scalar/emissive preview
through same retained-resource owner; opacity/displacement display remain deferred.

## .1024 user PASS — 30 October 2026

User explicitly reports “1024 PASS”. Protect accepted Studio/Solid underside
readability: original render owner underside fill .95 Studio/1.6 Solid, unchanged
ambient and Studio controls; Solid remains shadow-free. .1023 PASS retained.
Hosted full regression41009577601 now completed SUCCESS (rechecked after feedback).
Runtime remains d90b3154 / build0.36.18.1024; acceptance documentation only, no new
runtime build or mandatory hands-on test. Next await user direction; NOM texture/
PBR retention remains queued. Existing navigation/Pivot/floor protections retained.

## .1024 — readable underside lighting for Studio and Solid — 30 October 2026

User explicitly PASSes .1023: protect stronger grid, Pivot-only shortcuts and
selected-Face/shared-edge alignment. Baseline main7515be61/runtimeb45a3a9a.
User requests readable underside under full360 orbit without excessive ambient,
and suggests shadow-free Solid for modelling.

Audit: existing Solid uses original Standard material, overhead key3.2 and
hemisphere1.2 with dark ground colour; Studio adds three above-model directional
lights. Original render-modes owner now adds ONE reusable shadow-free directional
underside fill outside the Studio rig,opposing original base key (-4,-7,-5).
Studio intensity .95; Solid1.6. Direction is independent of model position/scale.
No increase to hemisphere intensity/ground colour or emissive material, no extra
shadow map/renderer/frame callback/input owner. Original Studio default, floor,
shadows, Key/Fill/Rim controls and Studio polish light-discovery remain unchanged.
Solid retains shadowMap disabled. Fill hidden in every other look; repeated mode/
body updates reuse it. Active/inactive/paint surfaces share existing scene lights.
No geometry, selection, history, UV/Paint data, Pivot or navigation changes.

46 focused checks PASS/0FAIL/0skip, including2 new actual-owner/real-Three tests:
all six Solid principal normals receive directional energy, bottom/top direct
strength ratio .5, original ambient unchanged, no added shadow, mode isolation,
Studio original3 directional lights, reuse and model-resource preservation.
Existing render/Facegroups/committed paint/floor-contact/release/identity/comparison
checks pass; syntax/whitespace clean. Floor test's isolated syncStudio harness now
stubs the new lighting helper only; all ground assertions retained. No browser/
native iPad appearance or full-suite performance claim from these math/Node checks.

Reviewed1024 direct render pin and shell markers,comparison migration retains1023
ratings; canonical release->face-layout->drawer cache closure refreshed (import-only).
Multi1.0 remains exact Beta6/pin1.0; frozen betas and all other runtime owners retained.
Published runtime d90b31541ad3c621c8cdd88977f036ce3ef9555f; fetched origin/main tree
fd6ca02e4b1e8ce074016a2869ecf47544155382 exactly matches tested/uploaded tree.
All13 changed blobs hash-verified before non-forced expected-main update.
Pages41009576824 SUCCESS;12/12 fresh live files byte-match tested source: shell,
manifest,render owner,canonical cache graph,comparison and unchanged Multi/Pivot/
ground/Studio-polish. Hosted41009577601 in_progress at proof,not claimed PASS.
Build1024 LIVE / READY for iPad lighting-balance testing. No native visual PASS.
DEVICE1024: Studio orbit below model, judge underside readability and shape contrast;
VIEW->Solid repeat full orbit, shadow-free modelling; switch Studio/Solid/Facegroups
and back, floor/grid/off sanity; move model/orbit and confirm consistent fill.
Next native lighting-balance feedback; NOM texture/PBR retention separately queued.

## .1023 — grid visibility / Pivot shortcuts / selected-Face edge snap — 30 October 2026

User1022 PASS protects top-right plane/grid/off cycle and contact-shadow hiding.
User reports Object/Edge pivot-edge alignment works well; protect those workflows.
User requests10% stronger grid,only two pivot icons during Pivot editing,and repair
of selected-Face edge alignment. Baseline main035072b2 / runtime4c10c95f (.1022).

Original ground-polish opacity increases relatively10%: Studio .18->.198,other looks
.34->.374. Original floor cycle/axes/Clean masks/contact shadow owners unchanged.
Original corner-controls hides all shortcut buttons/groups except Pivot and
World/Local while editing; original mode-specific visibility returns on exit.
Actual RGB gizmo axes/planes/rings preview and centre/Y turning remain visible and
unchanged. Pivot artwork/toolbar/history actions unchanged; no duplicate controls.

Reproduced Face error: a ray on a shared polygon edge can select the neighbour's
render triangle,using its normal even when another face is selected. Face placement
now requests selected polygons; per-drag surface/probes retain the latched polygon.
Nearest-surface depth ties prefer selected face. Filtering ray hits alone was
insufficient because exact boundary rays sometimes hit only ONE adjacent triangle.
Read-only fallback recovers selected neighbour ONLY on the same actual shared edge
of that already-visible nearest body,using original mesh edgeKey/faceNormal and a
bounded numerical tolerance. Front-facing check retained; no through-object picking,
new triangulation,diagonal snaps,geometry/history kernel or material edit. Unrelated
selected polygons and occluded/back faces cannot become targets. Object/Edge initial
picking stays unrestricted; all modes retain existing14/20px magnet and X/Z sign
selection with greenY normal. Draft/cancel/one-checkpoint/UndoRedo/SaveOpen retained.

76 focused checks PASS/0FAIL/0skip;3 new checks include reproduced pre-fix Face normal
and shortcut-visibility failures plus tilted-edge Object/Edge/Face mouse/Pencil/touch
parity and unselected/hidden-face refusal. Grid opacity assertions added to original
floor-owner tests. Original pivot projection/selection/history/codec/cancel/occlusion,
corner/toolbar/Objects/Clean/snap/release/cache/identity/comparison checks pass.
Syntax/whitespace clean. No full-suite/rendered-browser/native iPad PASS claimed.
Reviewed1023 ground+shared corner+pivot parents,TotalGizmo,object-management,
viewport-toolbar->topbar,face-layout->drawer and recovery/comparison cache closure.
Other import-parent changes are pins only. Transform owners/Multi1.0/frozen betas,
accepted floor/render/studio-polish and navigation/Paint/UV unchanged.

Published runtimeb45a3a9acd6f15b2d394e6c8f14ddd9fec1314e9; tested/uploaded tree
bf59592796d15b1623a58be8a443ef471b38301f equals fetched origin/main exactly.
All21 blobs hash-verified before non-forced expected-main update. Pages40996655063
SUCCESS;18/18 fresh live files byte-match tested source: shell/manifest,ground,
pivot/corner/TotalGizmo and parent/cache graph plus unchanged transform/Multi1.0/
accepted render/Studio-polish owners. Hosted40996655551 in_progress at proof;
no full-suite/native iPad PASS claimed. Build1023 LIVE / READY for testing.
DEVICE1023: grid subtly clearer; Pivot edit shows ONLY Pivot
and World/Local shortcuts,exit restores original icons; Face select->Pivot->drag
across face and to real edges,X/Z aligns and Y stays selected-face normal,model
still. Include shared-edge start and rotated face; Object/Edge quick parity; finish,
Local transform and UndoRedo. Next native Face feedback; NOM texture/PBR queued.

## .1022 — top-right floor/grid/off toggle; .1021 PASS — 30 October 2026

User explicitly PASSes1021; protect Pivot icon blue bottom-left/green up/red
bottom-right and yellow centre ring. No broader1019 device acceptance inferred.
Baseline main d655f56e / runtime d8ae5d4c. User requests top-right three-state
floor icon: light-grey filled plane -> gridded plane -> unfilled outline -> plane.

Original shell adds ONE40px button before VIEW with24px plane artwork from startup;
original toolbar order/hydration keeps this same node. Existing ground-polish owner
holds a session-only plane/grid/off choice (fresh load starts plane), binds one native
click handler and synchronizes artwork/accessible current+next-state labels. No new
raw pointer owner, renderer, ground mesh, duplicate controls or history entry.
Original grid and Studio floor are mutually exclusive; off hides both and Studio's
separate contact-shadow decal. Original studio-polish refresh respects this choice;
render-modes uses the same state when initializing/synchronizing its floor directly,
without adding a per-body scene traversal. Existing floor placement/shadows/lights,
grid opacity and axes unchanged. Floor remains original Studio-only surface; other
looks retain their prior no-plane behavior. Grid is available across looks. Choice
survives look switches/bridge updates within session. Existing Clean View still hides
grid/axes temporarily and restores chosen grid on exit; it does not change preference.

54 focused checks PASS/0FAIL/0skip; four new actual ground-owner/button/Studio-polish/
render-sync tests cover cycle/icons, early input/late bridge, one listener, invalid
state refusal, no extra scene objects/model transforms, Clean/View restoration and
contact decal not reappearing after pointer-driven polish. Existing toolbar shell
count/order fixture expanded ONLY for requested new button; legacy fallback and all
original action/hydration assertions retained. Existing render/Studio/compact/Objects/
snap/release/cache/identity/comparison checks pass. JS syntax/whitespace clean.
No full-suite, rendered-browser or native iPad PASS claimed.1021 user PASS protected.
Reviewed1022 shell/recovery/comparison,toolbar->topbar,ground+studio-polish->face-layout
->drawer and render-mode pins/hashes. Icon/corner/TotalGizmo1021,local-pivot1019,
transform owners,protected Multi1.0,frozen betas/navigation/Paint/UV unchanged.

Published runtime4c10c95fec6c71eaf0c5c4d77cbf94082962553e; tested/uploaded tree
00f84fc40b976aa8e16be1ccb959c9d0f706bba9 equals fetched origin/main exactly.
All18 blobs hash-verified before non-forced expected-main update. Pages40995326471
SUCCESS;16/16 fresh live files byte-match tested source: shell/manifest,new ground/
Studio/toolbar owners,parent/cache graph and unchanged accepted Pivot icon,Total
Gizmo,local-pivot and protected Multi1.0. Hosted40995327653 in_progress at proof;
no full-suite/native iPad PASS claimed. Build1022 LIVE / READY for testing.
DEVICE1022 in Studio: inspect filled grey plane icon before
VIEW; tap to grid (plane/contact shadow disappear), tap to off (grid disappears),
tap to plane (original floor/shadow return). Orbit after each; check repeated cycle,
Studio->Solid->Studio retains choice, Clean View hides/restores selected grid.
Next: native1022 feedback; NOM texture/PBR retention remains separately queued.

## .1021 — Pivot icon colour order — 30 October 2026

User requests blue bottom-left, green up, red bottom-right to match the gizmo.
Baseline main bdd1b712 / runtime6a05d771 (.1020). Swap ONLY the two lower
arrow stroke colours in original gizmoIcons.pivot; green arrow and yellow centre
ring retained. Original icon size, button/actions and pivot/transform owners unchanged.
Refresh the same reviewed shared-icon parent/cache graph as1020; preserve comparison
ratings including1020. Protected Multi1.0/frozen betas unchanged.
37 focused corner/release/identity/comparison checks PASS,0FAIL/0skip; syntax and
whitespace clean. SVG colour order and unchanged action/other-icon bytes verified.
Initial identity run needed the declared Three dependency; final rerun passes.
Published runtime d8ae5d4c4baaa67ef11a1ad89139c451adeb2299; tested tree
26aa26a19e43db0fea9ea69d9a6a4fa4f1c2e844 matches fetched origin/main exactly.
All16 blobs hash-verified before expected-main non-forced update. Pages40991382103
SUCCESS;14/14 fresh live files byte-match tested checkout, including corrected icon,
shared parent/cache graph and unchanged local-pivot/Multi1.0. Hosted40991382283
in_progress at proof; no full-suite/native device PASS claimed. Build1021 LIVE /
READY for testing. Native1021 icon-order check pending. Prior1017
alignment/1018 preview PASS protected;1019 device edge-snap acceptance still pending.
Next: verify icon colours in normal/active state, then existing Pivot toggle sanity.
NOM texture/PBR retention remains separately queued.

.1020 publication verified — 30 October 2026:
Runtime6a05d77159aa6ee54670c49958b013c5c532964c; tested/uploaded tree
947a0f265f8e273d6f1fe5b90ca67526b7ffdb7d exactly matches fetched origin/main.
All16 blobs hash-verified before non-forced expected-main update. Pages40985099430
build/deploy SUCCESS;14/14 fresh live files match tested runtime: shell/manifest,
RGB Pivot icon and shared import parents,comparison/recovery/canonical loader graph,
unchanged local-pivot and protected Multi1.0.35 focused checks PASS/0FAIL/0skip;
syntax/whitespace clean. Exact SVG inspected24px/enlarged normal/pressed/disabled;
no actual browser/native icon acceptance inferred. Hosted40985099175 in_progress
at proof,not claimed PASS; .1019 full local3007PASS remains baseline,no redundant
full local icon-only rerun. Build1020 LIVE / READY for icon review. Other icon bytes,
action function,pivot alignment/surface drag/edge snap/transform owners unchanged.
All four handoff documents current;.1018 preview/.1017 alignment PASS protected;
.1019 native edge-snap acceptance still pending. DEVICE1020 RGB arrows/yellow centre
ring,normal/active colours,Pivot toggle and existing face placement sanity.

## .1020 — RGB miniature gizmo Pivot icon — 30 October 2026

User requests red/green/blue Pivot artwork with a small yellow circle, resembling
a tiny gizmo. Baseline maind8be0f4/runtime380b61c (.1019). Change ONLY the original
gizmoIcons.pivot SVG: green upward Y, red lower-left X, blue lower-right Z arrows,
small yellow centre ring. Explicit child stroke/fill keeps colours through existing
normal/pressed button colour inheritance; original24px SVG and40px button retained.
No duplicate button, action/label/listener/layout/pivot/geometry/history change.
Other shared icons remain exact. All import parents of shared gizmo-corner-controls
repinned together (TotalGizmo,object-management,viewport-toolbar->topbar,drawer),
plus original release/cache closure. Import-only changes outside SVG owner.

35 focused corner/release/cache/identity/comparison checks PASS; syntax/whitespace
clean. Exact SVG rendered/visually inspected at24px and enlarged in normal,pressed
and disabled states. All other icon artwork and action-function bytes unchanged;
no actual browser/native pixel acceptance claimed. Build1020 LIVE / READY.
.1018 preview PASS/.1017 alignment PASS protected;
.1019 face-drag/edge-snap native acceptance remains pending, no PASS inferred from
this icon request. .1019 full local3007PASS remains baseline, no duplicate full
rerun for icon-only work. DEVICE1020: inspect RGB arrows/yellow ring at normal size,
tap Pivot on/off and verify colours remain; existing face-drag/edge-snap sanity.
Next native feedback; NOM texture/PBR retention separately queued.

.1019 publication verified — 30 October 2026:
Runtime380b61c927e08be121a613ae2db04e89b1390aaa; uploaded/tested tree
4c5ceba0aa70ccadfc93b2669de54f1f1a061af3 exactly matches fetched origin/main.
All14 blobs hash-verified before non-forced expected-main update. Pages40981504272
build/deploy SUCCESS;13/13 fresh live files byte-match tested runtime: shell,
manifest,pivot,gizmo,comparison,canonical loader/recovery graph and unchanged corner,
origin,transform-upgrade,protected Multi1.0.62 focused checks PASS; full local
Node24.22.1:3007 PASS/0FAIL/0skip/0cancel (208.94s), superseding the initial local
in-progress note. Hosted40981504381 remains in_progress at proof,not claimed PASS.
Build1019 LIVE / READY for native iPad face-drag/edge-snap testing. All four handoff
documents current;.1018 preview PASS and .1017 alignment PASS protected. Existing
original-centre/Y turn, per-object WorldLocal, history and SaveOpen owners retained.
No native app/browser visual/feel result inferred from Node projection tests.
DEVICE1019: Pivot->press/drag on a face->approach real edges: actual gizmo moves,
X or Z aligns to edge,Y remains face normal,model still; release then centre/Y
manual turn,Pivot finish,Local transforms,UndoRedo/SaveOpen. New contact on another
face changes normal. NOM texture/PBR retention remains separately queued.

## .1019 — surface-drag local pivot and face-edge alignment — 30 October 2026

User .1018 PASS protects visible actual-gizmo pivot rotation preview; .1017 GIZMO
ALIGN PASS retained. User now requests live pivot movement across a face and edge
alignment of X or Z while Y remains its face normal. Baseline main7e5429d/runtime
bd11e9c, release1018. This is the next narrow user-authorized build.

Original gizmo-local-pivot owner extends its existing window-capture placement,
move/completion listeners. Drag starts on a visible ACTIVE Base face, captures the
pointer and updates only the transient pivot draft on each move. Same actual Total
Gizmo projection previews its position/arrows/planes/front rings and matching hit
paths BEFORE release. One face is latched per contact so crossing a shared edge
cannot flip green Y onto the neighbour; release and start on another face to change
faces. Off-surface/occluded movement holds the last valid placement. Geometry and
selection never move during edit; original Pivot finish commits ONE scene checkpoint.

Real polygon boundaries come from existing renderer triangle ownership metadata,
or a cached read-only lookup of original Base fan ordering when geometry counts
match. No new triangulation, render-mesh rebuild or triangle-diagonal snapping.
Screen magnet enters14 CSSpx/releases20px, with3px corner preference; perspective
interpolation puts pivot on the actual edge under the pointer. Visibility probes
inside that boundary use the same actual body picker; hidden/inactive occluders
cannot become snap targets. X or Z and its sign are chosen closest to the starting
face-aligned frame; the right-handed frame retains exact green Y normal. Non-tangent
warped edges safely decline alignment rather than rotate Y away from the face.
Status names the snapped axis. Leaving the magnet restores the stroke's unsnapped
tangent orientation. Centre->Y turning remains accepted and does not move geometry.

Pointer cancellation/lost capture restores the pre-drag draft; Escape/pagehide
abandons edit and restores controls/listeners. Secondary contacts cannot replace
the active placement. Original per-object record/history/project codec/WorldLocal/
transform owners remain authoritative; Multi1.0, resource/NOM/Paint/navigation,
accepted icons and frozen betas unchanged. No second preview gizmo or pointer owner.

Seven new actual-owner/math/projection tests cover touch/Pencil/mouse live surface
drag, true boundaries versus fan diagonals, axis/sign/normal, oblique silhouette,
visibility, perspective depth, second pointers, cancel/lost/Escape/pagehide cleanup,
original UndoRedo/SaveOpen and actual Total Gizmo paths/hit proxies before release.
The earlier1017 synthetic placement test now emits its real pointerup BEFORE centre
input; all prior geometry/history/transform assertions retained. JSON SaveOpen
compares canonical scalar records because JSON normalizes -0 to0; no codec change.
Validation:62 focused checks PASS/0FAIL/0skip; full local Node24.22.1 suite
3007 PASS/0FAIL/0skip/0cancel (208.94s), syntax/whitespace clean. The earlier
local in-progress note is superseded by that completed result. Hosted full
regression remains separately tracked; no native iPad tactile/visual acceptance
inferred. Build1019 LIVE / READY for native iPad preview/snap acceptance.

Reviewed1019 shell/recovery/comparison and TotalGizmo->pivot child cache closure;
canonical release->face-layout->drawer pins updated. Other transform owners retain
1017 bytes/pins. DEVICE1019: Pivot -> press/drag on face -> approach different edges,
watch actual gizmo move/snap X or Z while greenY remains normal and model still.
Release -> centre/Y manual turn still works -> Pivot finish -> Local transform;
UndoRedo and SaveOpen sanity. Start on another face for a new normal. Next native
feedback, then separately queued NOM texture/PBR retention. No new A/B test batch.

.1018 publication verified — 30 October 2026:
Runtime bd11e9c249b02bd2d1979bcaad2a1b76b7756272; uploaded tree
5f40a8362a19d300967b3024a5d2ed4fdaff3acb exactly matches tested local tree
and fetched origin/main. All12 blobs hash-verified before non-forced expected-main
update. Pages40974848411 SUCCESS;11/11 fresh live files byte-match tested checkout:
shell/manifest/gizmo/comparison/drawer/face-layout/recovery plus unchanged pivot,
transform-upgrade and protected Multi1.0.55 focused checks PASS/0FAIL/0skip; syntax
and whitespace clean. Hosted40974848994 still in_progress at proof, not claimed PASS.
Build1018 LIVE / READY for native preview acceptance. User .1017 alignment PASS
protected. Device: actual RGB gizmo visible through face placement and greenY turn;
model stays still; finish then Local transforms, Cancel/UndoRedo sanity. No native
visual/feel acceptance inferred. NOM texture retention remains separately queued.

## .1018 — live gizmo preview during pivot editing — 30 October 2026

User explicitly reports “GIZMO ALIGN = PASS”; protect .1017 face alignment. This is
alignment acceptance, not a blanket PASS for every .1017 Save/Open/transform gate.
User requests seeing the actual gizmo while turning its pivot.

Audit baseline main c140e6f/runtime6053092d: original live draft frame already drives
Total Gizmo arrows, plane pads and front rotation arcs on every render frame. Two
pivot-edit CSS rules hid axes/heads/planes/scale/screen and non-Y rings, leaving no
useful X/Z orientation feedback. Remove ONLY those hiding rules: the same actual
gizmo now previews its changing draft orientation during placement and Y turning.
Existing centre/Y-only pivot input interception, geometry isolation, finish/cancel,
original history, per-object frame and World/Local owners are unchanged. No duplicate
preview gizmo, pointer listener, renderer or transform kernel. Multi1.0, native NOM,
accepted transforms/navigation/Paint and frozen betas remain unchanged.

Validation:55 focused checks PASS/0FAIL/0skip; syntax and whitespace clean. Covers
actual pivot edit/scene history, transform directions, front rings/hit proxies,
corner controls, shell identity/cache graph and comparison migration. No native
iPad visual acceptance inferred. Browser rendering unavailable in this environment;
no new browser installation attempted for this CSS-only change.

Status: .1018 LIVE / READY for iPad preview testing. .1017 alignment PASS
protected; NOM material/texture retention remains separately queued. Shell release,
comparison and canonical release-loader pins updated; unchanged pivot/transform
implementation and child cache keys retained. Next: publish after focused checks,
then iPad preview acceptance. DEVICE1018: Pivot -> face -> centre -> greenY turn;
watch actual RGB gizmo turn while model stays still. Finish -> Local transform;
Cancel/UndoRedo and World/Local sanity. No repeat A/B screen batch required.

.1017 publication verified — 30 October 2026:
Runtime6053092da3e9770e9975e8c698fbabfe2f46bb86; tested/uploaded tree
e8ee3cb39efaa387ddede24246f5124b93fa80b5 exactly matches fetched origin/main.
All21 blobs hash-verified before atomic non-forced expected-main update. Pages40970022761
completed SUCCESS;17/17 fresh live files byte-match tested checkout: shell/manifest,
new pivot/corners/Total Gizmo/transform owner, origin, icon import parents, canonical
release/cache graph and protected Multi1.0/NOM decoder. Final local Node24.22.1:
3000 PASS/0FAIL/0skip/0cancel (117.43s); final focused25 PASS including cache/scene
replacement checks; syntax/whitespace clean. Hosted40970023491 remains in_progress
at proof,not claimed PASS. Build1017 LIVE / READY for native iPad acceptance.
Exact SVG icon QA only; app/browser/native pixel/feel remains ungraded as recorded.
All four handoff documents current;1016 PASS protected. Scope: independent Base
objects; Multi/group stays original World workflow. DEVICE1017 Pivot->active face
(Y normal/XZ tangent)->centre->greenY turn->Pivot finish, then Local transforms;
World/Local and object recall; UndoRedo and .boxlab Save/Open. NOM texture display
remains separately queued, not added in this gizmo build.

## .1017 — per-object local gizmo pivot workflow — 30 October 2026

Status:1017 LIVE / READY for testing; runtime6053092d. Baseline main951f445c,
runtime25cef857 (.1016 USER PASS protected). User requests removing gizmo Undo/Redo,
face-normal pivot placement, centre-enabled Y twist, World/Local and per-object recall.
Interpretation stated before work: Y follows face normal; XZ lies tangent to face.

Existing object-origin record is the SOLE pivot position owner. New small
gizmo-local-pivot module (src/gizmo-local-pivot.js) edits a transient draft, then
replaces flat origin fields x/y/z/qx/qy/qz/qw/gizmoLocal through original object-history
checkpoint. No parallel modelling/pivot/history kernel or project resource channel.
Existing flat origin spreads already preserve fields across scene capture/restore,
Duplicate and .boxlab codec; no scene version bump. setOrigin now preserves optional
flat fields, preventing original preset/move owners from erasing orientation.

Bottom-right corner pair now Pivot Edit (tiny axes inside ring) and World/Local
(globe/axes artwork); no gizmo Undo/Redo buttons. Header/history gestures unchanged.
Pivot Edit: tap ACTIVE visible face -> exact surface point + geometric face normal;
centre press enables Y turn, drag green Y ring (or centre horizontally); Pivot button
finishes. Geometry/selection untouched during draft; whole edit is one original scene
checkpoint. Escape/pagehide discard; pointer cancel rolls back current spin only.
Canvas navigation/raw touch history is paused ONLY during explicit edit and restored
on exit. Other gizmo shortcuts disabled during edit; Pivot/space remain available.
Click outside gizmo/canvas commits before other UI. Selection changes safely finish.

Ray pick reuses renderer's actual visible Base body/normal transform; nearer inactive
body blocks placement. No new mesh triangulation, phantom through-object picking,
normal painting or UV edits. Current editing gate: one independent unlocked Base
object, no reference/linked/evaluated/procedural/Paint/active modelling session.
Multi/group keeps original World pivot behaviour; local editing refused for Multi.

Local returns stored position and orthonormal quaternion; World uses original
selection centre/world axes. Each object remembers its frame and space choice.
Existing Total Gizmo uses same frame for anchor/arrows/plane pads/front ring paths
AND hit proxies. Original transform-upgrade owns local projected Move, quaternion
Rotate, basis-space Scale and Exact; frozen start frame prevents accumulation/drift.
Object moves/rotates carry origin/frame, including while World displayed; cancel
restores geometry AND origin. Component transforms affect only selected vertices
about same custom frame; object origin itself remains fixed for component edits.
Grey screen ball remains view-axis; explicit axes/1016 direction/detents retained.
No duplicate gesture or transform kernel; protected Multi1.0/frozen betas untouched.

Seven new module/actual-owner tests + one updated corner test: face handedness,
visible picking/occlusion, draft placement/Y twist, actual scene UndoRedo, SaveOpen,
object recall/WorldLocal, refusals, component selection, Exact Move/Rotate/Scale,
real projected drags/cancel/nonaccumulation and shortcut state. 36 focused PASS;
final focused25 PASS including frame-cache/replacement checks. Final local
Node24.22.1:3000 PASS/0FAIL/0skip/0cancel (117.43s); syntax/whitespace clean.
Frame projection reuses the manager's stable mutable scene array (not object
references), avoiding repeated getter-triggered mesh copies; replacement objects
after history restore remain visible. No unmeasured speed/capacity claim.
Standalone exact SVG icons rendered/inspected; actual browser QA unavailable because
Chromium absent and browser download returned truncated archives. No rendered app or
native iPad acceptance claimed. Original test712 replaces ONLY requested Undo/Redo
shortcut assertions with Pivot/space coverage; toolbar/history behaviour retained.

Reviewed1017 shell/recovery/comparison, Total Gizmo->new pivot+corner child,
transform-upgrade and release->face-layout->drawer->object-origin graph. Icon-only
import parents object-management/viewport-toolbar-controls/topbar repinned together;
those parents have import-only changes. Comparison retains1016 ratings/A default.
NOM1015 importer/resources/renderer/navigation/Paint/UV/geometry unchanged.
DEVICE1017: inspect bottom-right icons; Pivot->face->centre->greenY->Pivot, model must
stay still until exit and transform. Local XYZ Move/Rotate/Scale/Exact about chosen
point; World/Local toggle, other object and back; UndoRedo and SaveOpen preserve frame.
Local feature acceptance pending. NOM texture-map import/display remains unimplemented
and separately queued; .1016 PASS retained. See docs/publication-1017.md.

## .1016 user PASS — 30 October 2026

User explicitly replies “PASS” to shipped .1016 gizmo repair. Current build1016
(runtime25cef857) is LIVE / USER ACCEPTED. Protect accepted Object rotation/scale
directions, explicit handle constraints over Axis Snap, component touch/Pencil/mouse
handoff and existing history/selection behaviour. This supersedes earlier1016
pending native acceptance notes; no separate1015 native NOM acceptance inferred.
No runtime, release markers or cache pins changed for this acceptance record.
No fresh automated run or mandatory hands-on test needed for documentation only.
Next recorded candidate remains native NOM texture/PBR retention with Save/Open/NOM
round-trip verification, separately scoped from rendering/displacement preview.
No new feature build requested by PASS alone.

.1016 publication verified — 30 October 2026:
Runtime25cef85786cab23110e7d95d4776e05a8f3053d9; tested/uploaded tree
9d729ee31107db225a9851206746aa37df91856a exactly matches fetched origin/main.
All15 blobs hash-verified before atomic non-forced expected-main update. Pages40958753692
completed SUCCESS;12/12 fresh live byte matches: manifest,shell,transform-upgrade,
object-origin,drawer,face-layout,bootstrap,release,comparison and unchanged Total Gizmo,
Multi1.0 and NOM decoder. Full local Node24.22.1:2992 PASS/0FAIL/0skip/0cancel
(114.10s);40 focused PASS,syntax/whitespace clean. Hosted40958754318 remains
in_progress at proof,not claimed PASS. .1016 LIVE / READY for native iPad tests;
no user acceptance inferred. All four handoff documents updated; retained NOM/PBR
proposal remains separate. DEVICE1016: Object rings/greyball direction and scale
outward/inward from all quadrants; multi-vertex/edge/face Move/Rotate/Scale with
finger/Pencil; selections,UndoRedo,tap/cancel and Multi/group sanity.

## .1016 — gizmo direction and component-touch repair — 30 October 2026

Status:1016 LIVE / USER ACCEPTED; runtime25cef857. Baseline main97a294d0/runtime
6511ca38 (.1015). User reports opposite Object rotation/scale and component gizmos
not acting. No1015 native PASS inferred;1014 acceptance and1015 NOM affine fix retained.

Audited original Total Gizmo onHandleDown -> transform-upgrade semantic owner and
Object/Multi fallback -> original object-origin. Confirmed component touch refused
at semantic begin; Object falls back to synthetic pen, component intentionally blocks
canvas replay. Remove touch rejection ONLY from explicit semantic begin; actual canvas
touch gate/Orbit owner remains. Pencil/mouse path retained; no new pointer listener.

Explicit gizmo constraints now outrank Axis Snap in BOTH existing transform owners;
only Auto opts into inference. Previously Axis Snap could replace XYZ or uniform/free
with an unrelated drag-inferred axis. XYZ gizmo rotation corrects screen winding by
axis dot camera view direction; opposite camera side/inverted view supported. Grey
View-axis ball stays original camera-axis rotation. Uniform scale uses radius change
from initial centre in every quadrant (outward grows/inward shrinks); axis scale uses
original projected positive rail. Legacy canvas gestures retain previous mapping.
Object-origin/Multi reuse same existing pivot/origin/history/geometry owners; protected
multi-object-transform.js1.0 unchanged. No duplicate modelling kernel or UI reskin.

Semantic component tap/cancel now explicitly resets transient gizmo state because
owner window-capture completion consumes raw event before Total Gizmo sees it. Cancel
restores original vertices; tap does not create history or open Exact entry. Committed
drags retain original completion/Exact. Selection and ordinary undo/redo stay owners.

Six new tests execute actual owners and Total Gizmo semantic handoff with touch,
Pencil/mouse, Vertex/Edge/Face selected-only moves, XYZ clockwise90 across both camera
sides/inverted views/Axis Snap ON, uniform scale all quadrants, Multi/group pivots/
origins/scale/cancel and tap reset. First3 tests fail against pre-fix owners. Historical
rotate-owner helper expected Z quaternion changes +90 to -90 for clockwise screen
motion facing +Z; all selection/history/legacy assertions retained (requested fix).
40 focused checks PASS; full local Node24.22.1:2992 PASS/0FAIL/0skip/0cancel
(114.10s). Syntax/whitespace clean. No native Safari feel claimed.

Reviewed1016 shell/bootstrap/release/comparison, transform-upgrade and
release->face-layout->drawer->object-origin cache graph. Total Gizmo visual1012 bytes/
pin unchanged, importer/decoder1015 unchanged, comparison migrates1015 ratings with
A default/no repeat A/B. FrozenBeta2–7, accepted navigation/Paint/NOM/resource/UV/kernel
owners unchanged. DEVICE1016 Object XYZ rings from front/back and grey View ball;
orange ring outward/inward on left/right/top/bottom; select several vertices, edge
or face -> expand gizmo -> Move/Rotate/Scale with finger/Pencil; selection/UndoRedo/
Cancel and Multi/group sanity. Next follow native feedback, then NOM map-retention
proposal separately. Publication evidence: docs/publication-1016.md.

.1015 publication verified — 29 October 2026:
Runtime6511ca38297fb7b5e9f2bf51f029dffe3e6cfb2d; tested/uploaded tree
b60c4c6ae0f673e21f9271a4df47d7bd7dcf42f0 exactly matches fetched origin/main.
All14 blobs verified before atomic non-forced expected-main update. Pages40869617898
completed SUCCESS; all10 fresh live files byte-match tested checkout (shell,manifest,
importer,decoder,release loader chain,comparison and protected Multi1.0). Full local
Node24.22.1:2986 PASS/0FAIL/0skip/0cancel (113.42s),23 focused checks PASS,
syntax/whitespace clean. Hosted40869618748 still in_progress at proof; not claimed PASS.
Build1015 LIVE / READY for native import retest; device acceptance pending.

Second user upload MAP TEST(1).nom (2,805,852bytes) contains ONLY Cube496v/504f with
UVs; Text is absent. It imports on both pre-fix1014 and patched1015. Original first
MAP TEST.nom (3,271,012bytes) includes live Text7911v/7916f with rounded affine w:
pre-fix refuses, patched imports BOTH objects. This comparison confirms the failing
saved Text transform, not proof that validating text rewrites/fixes its matrix.
No editable native-text semantics or texture/material preservation added. User files
remain unchanged and are not committed into repository. Native texture/PBR retention
is still the separate next proposal. DEVICE1015 original first file is meaningful
regression test; second cube-only copy is useful geometry/UV sanity check.

## .1015 — native NOM affine-row rounding repair — 29 October 2026

Status:1015 LIVE / READY for testing; runtime6511ca38. Baseline main0ca3c2f9, live1014
runtime8a33141c / USER PASS retained. User reports “NOM Tex: invalid affine
transform” and supplies MAP TEST.nom. Reproduced on actual file at Text node:
float32 matrix[15]=0.9999997615814209 (2 float32 ULPs below1); exact affine-tail
validation incorrectly refused this saved polygon geometry. No texture-map cause.

Original nomad-import-core remains sole parser/geometry owner. Accept ONLY absolute
1e-6 deviations from [0,0,0,1] at column-major indices3/7/11/15; canonicalize copied
Matrix4 row BEFORE parent composition. Upper3x3 and translation unchanged; source
JSON/bytes never mutated. Bound is independent of large translation/scale. Finite
16-element/type, singularity, limits, UV/index/hierarchy and atomic parse-before-add
checks retained. Larger perspective/non-affine drift, zero w, invalid values and
singular transforms still refuse. No generic transform/Array/geometry-owner change.

Actual source now decodes Cube496v/504f and Text7911v/7916f, BOTH with UVs. Existing
.boxlab Save/Open -> NOM export -> reimport retains their counts/UV presence; source
bytes unchanged. Scene lights/cameras omitted and sculpt-layer flatten warning remain.
Paint/materials/textures/masks remain unsupported by native import; this build does
NOT implement the retained-map proposal. User artwork not copied into repository;
regression uses only exact failing matrix with independent upstream geometry fixture.

Two new actual parser/dispatcher tests cover sample transform/mirror/source/UV,
positive/negative row drift at parent+child, canonical placement and refusal of
perspective/invalid/singular rows (including huge translation). 23 focused checks
PASS; full local Node24.22.1 regression2986 PASS/0FAIL/0skip/0cancel (113.42s).
Syntax/whitespace clean. Native iPad device acceptance pending.
Reviewed1015 shell/bootstrap/release/comparison, import->decoder and canonical
release->face-layout->drawer cache closure. Existing comparison ratings migrate1014;
A default/no repeat A/B gate. Protected Multi1.0/frozen Beta2–7,1014 unfiltered picker,
1012 gizmo/compact,1011 navigation,1010 Paint/gestures, resource/export owners unchanged.

DEVICE1015: refresh to1015; import original MAP TEST.nom, inspect Cube/Text relative
placement and UV Editor. Undo/Redo import; Save/Open .boxlab and NOM geometry/UV export.
User clarifies Text is a live, non-validated Nomad text object; saved polygon
shape imports, not editable Nomad text semantics. Validation may rewrite its matrix
but that workaround is untested and is not required by this bounded repair.
No texture/PBR transfer promise. Next follow native import feedback, then separately
scope native NOM retained-map resources/round-trip. See docs/publication-1015.md.

## Texture/PBR priority and retained-map proposal — 29 October 2026

Current runtime remains .1014 LIVE / USER PASS. User explicitly corrects earlier
vertex-paint recommendation: low-poly BoxLab needs UVs, embedded textures and PBR;
vertex colours are secondary/deferred until mesh density becomes practical. This
supersedes the painted-vertex-colour next-build proposal below. No new build asked
for or implemented during this strategy discussion.

User asks whether opacity/displacement/emissive can be retained without display,
or should be implemented. Recommendation (proposal, not shipped): preserve all
native NOM map slots first as an encoded material resource bundle, independently
of renderer support. Retain original encoded bytes/bit depth, slot/image/material
associations, UV set/transforms/sampling/channel packing, colour-space semantics,
factors and displacement strength/midpoint/world/projection settings. Keep original
import scale/unit semantics; do not silently apply world displacement values to a
rescaled mesh. Reuse existing resource pools/codecs/export owners with truthful
native NOM provenance; no fake GLB provenance or second material/paint kernel.

Pass-through acceptance gate: NOM import -> .boxlab Save/Open -> NOM export retains
map byte hashes, assignments and settings when supported source mapping is unchanged.
UV/topology edits must track compatibility and clearly flag invalid bindings; no
silent resource deletion, re-encoding/resizing or false preview/round-trip claims.
Memory budgets still apply; retain unused maps encoded, avoid eager GPU decode.
Slots can show available preview versus retained-for-export status.

Audit: project-glb-resources already pools/preserves imported GLB bytes + material
JSON; nomad-export-core/nativeMaterialMaps and nomad-displacement-map already export
supported GLB-derived emissive/displacement data. Native NOM import still explicitly
ignores paint/material/image resources. Existing surface preview accepts opaque
materials and currently uses a colour MeshBasicMaterial overlay. Therefore current
BoxLab is not a complete native NOM PBR viewer; reconnect/extend original owners.
Existing native export has strict source/projection/sampler/material limits, so raw
retention and corresponding native NOM export support need explicit tests first.

Rendering recommendation after retention: base colour + normal/roughness/metalness;
emissive preview early (self-lit appearance, not automatic scene lighting/bloom),
opacity next (cutout then blending/sorting/picking/shadows), displacement retained
only initially. Displacement moves existing vertices; detailed results need enough
vertices, not mandatory automatic subdivision. Later optional bounded render-only
subdivision/displacement must preserve editable Base and pass device memory/speed
benchmarks. No dense preview or performance benefit implied in current build.
Primary renderer reference: https://threejs.org/docs/pages/MeshStandardMaterial.html .

Next narrow candidate is native NOM texture/material retention and round-trip
validation; scope preview additions separately as audit permits. This is a recorded
recommendation, not implementation authorization for a new feature build. No
runtime/release/cache changes and no new hands-on tests this session.

## .1014 user PASS / next recommendation — 29 October 2026

Current: .1014 LIVE and USER ACCEPTED. User explicitly: “PERFECT 1014 PASS”.
Protect the unfiltered native mesh chooser and accepted NOM selection/import flow;
do not reinstate accept filtering, wildcard MIME workarounds or duplicate pickers.
This supersedes earlier .1014 pending-picker notes below. It does not add paint,
materials or editable layers to the geometry/UV-only implementation.
Runtime8a33141c, publication docs/publication-1014.md. Hosted full regression
40827907551 now completed SUCCESS; Pages40827906168 SUCCESS (rechecked).
User's positive right-side-screen observation remains recorded; no new A/B batch.

User asks “Whats next?”; this is a roadmap discussion, not a new feature build.
Recommended next narrow candidate: native NOM painted-colour preservation, so the
imported mesh can retain Nomad appearance. Audit existing vertex-colour preview,
project codec and GLB/NOM export owners plus source-layer compositing first; define
bounded supported channels before implementation. Reuse existing resource/geometry
owners, no duplicate renderer or paint kernel. Subsequent stages: roughness/metalness,
then embedded image textures and richer layer/repeat support. Those are proposals,
not features shipped or automatic commitments. .1011 gesture/.1012 gizmo/compact
individual feel has no separate explicit grading beyond supplied build feedback.
No runtime code, release version, cache pins or new build changed in this session.
No new mandatory device test. Optional confidence check: imported NOM -> Save/Open
.boxlab and mapped UV Editor; this is existing .1013 geometry/UV scope, not colour.

## .1014 — unfiltered native file chooser for NOM — 29 October 2026

Status: .1014 LIVE / READY for testing. Runtime8a33141c; Pages40827906168 SUCCESS;
10/10 live byte matches. See docs/publication-1014.md. Baseline maind5bf9f6a/runtime2e31ed3d (.1013).
User reports NOM files GREYED OUT in iPad Files before selection. This blocks native
1013 acceptance before decoder runs; do not treat as a parse failure or native PASS.

Audit: only #importMeshInput shell attribute sets its type restriction; importer
and later modules never rewrite accept. Existing project Open already uses an
unfiltered input. Remove ONLY accept=".obj,.glb,.gltf,.nom" from original mesh chooser.
No wildcard MIME replacement, guessed NOM MIME/UTType, duplicate picker, renaming,
permissions flow or new JS file handler. Button still names supported formats;
original dispatcher refuses unrelated extensions before reading and original NOM
parser validates signature/sections/geometry after selection. Importer/core bytes
and1013 cache pins retained, including limits and geometry/UV-only scope.

This targets native type filtering; exact iPad Files/provider cause not proven.
HTML Standard explains accept is a native picker hint, using platform type tables:
https://html.spec.whatwg.org/multipage/input.html#attr-input-accept . Historical
WebKit229456 documents greyed-out iOS files with wildcard filtering; resolved bug
is not a diagnosis of current device. Never substitute accept="*/*" here.
https://bugs.webkit.org/show_bug.cgi?id=229456 . Native picker validation remains
pending; no DOM/Node claim that Safari's actual chooser has been repaired.

26 focused checks PASS: original NOM decoder/actual dispatch/codec/GLB/NOM tests,
import controls, current release/assets/identity; one new guard asserts the same
shell chooser is unfiltered and unrelated files are refused before reads/adds.
Syntax/whitespace clean. Shell-only feature fix; full local baseline1013 had2983
PASS, not rerun for unchanged decoder/geometry. Hosted CI result recorded at proof.
Canonical1014 release/bootstrap/comparison + release->face-layout->drawer pins
reviewed; comparison migrates1013 with ratings intact, A default unchanged.
Protected Multi1.0/frozenbetas, NOM importer/export/donor,1012 gizmo+compact,
1011 navigation and1010 Paint/three-finger code remain unchanged.

DEVICE1014: refresh to1014; File Import -> NOM should be selectable, then original
native geometry import should run. Try existing OBJ/GLB once. If still grey, report
whether file is local/iCloud/another provider; don't change decoding based on an
unopened file. Broader native NOM geometry/UV gate and paint/material stage remain
as recorded in1013. User's positive right-side observation retained.
Publication evidence: docs/publication-1014.md (verified).

.1014 publication verified — 29 October 2026:
Runtime8a33141cc957ce054294a9a08141257d6c11d39a; tested/uploaded tree
e7d18056cc99d81c0f0618a5f70674ad89101d31. All12 blobs hash-verified before atomic
non-forced expected-main update; fetched main tree exactly matches local checkout.
Pages40827906168 completed SUCCESS.10/10 cache-busted live files match, including
unfiltered shell, release-loader chain and unchanged importer/decoder/Multi1.0.
26 focused checks PASS,syntax/whitespace clean. Full local1013 baseline2983 PASS
retained; no fresh full local run for shell-only change. Hosted40827907551 still
in_progress at proof,not claimed PASS. .1014 LIVE/READY for native chooser retest;
actual iPad Files selectability and subsequent NOM import remain pending.

## .1013 — native NOM polygon import — 29 October 2026

Status: .1013 LIVE / READY for testing. Runtime2e31ed3d; Pages40821570325 SUCCESS;
19/19 live byte matches. Publication:docs/publication-1013.md.
Full local Node24.22.1:2983 PASS/0FAIL/0skip/0cancel (105.64s).
Syntax/whitespace clean.30 focused +19 release-focused +14 final review checks PASS.
Protected Multi1.0, native NOM exporter/donor,1012 gizmo/compact,1011 navigation and
1010 Paint/three-finger owners remain unchanged. Publication/live verification complete; proof below.
 Baseline main4fd7510f / live1012 runtimeb6a6d9d8. Publication evidence:
docs/publication-1013.md; detailed scope/reference:docs/nomad-import-1013.md.

User reports “right side screen issue seems to be fixed!!”. Record explicit positive
native observation/no current recurrence, not a proven permanent engine diagnosis
or blanket .1012 gizmo/compact PASS. .1010 PASS and .1009 completed A/B/A acceptance
remain protected; .1011 gesture feel/.1012 gizmo+compact checks not explicitly graded.

User requests native NOM import and supplies creator Stephane's nom_file.py.
Audit confirms native EXPORT already exists; Import currently OBJ/GLB/GLTF only.
Use current upstream08391c8e (28October), blob6dcb1eab, plus adapter for hierarchy,
triangle/FaceMeta/UV conventions. New independent browser parser in nomad-import-core,
not Python runtime or copied upstream module. Existing export-template header reader,
NOM writer/donor and all Paint/geometry/export owners unchanged. No second modelling
kernel. File chooser/dispatcher/addImported remain authoritative; new format only.

Support raw/zero/legacy/current LZ4 typed geometry arrays, safe modern/legacy headers,
thumbnail beforeJSON/afterbin, native quads and negative-fourth triangles (plus own
export repeated-third compatibility), names, parent transforms, visibility, mirrored
winding+UV correspondence, facegroups and per-corner UV seams. Main saved shape,
active-level topology fallback, baked triplanar if supplied. All geometry decoded/
validated before first manager call. Native indexed topology bypasses existing OBJ/
GLB weld/reconstruction, retaining coincident disconnected indices. Existing common
fit/manager/history/reference owners handle import. File info/status state geometry+
UV only: paint/materials/textures/masks not imported; sculpt layers flatten to saved
shape. Lights/cameras omitted with note. Repeat hints/unbaked procedural/missing
compressed multires topology refuse whole import with actionable save/validate hint.
Limits128MiB file/16MiB JSON/64MiB requested decoded arrays/500k vertices+faces total/
512objects/4096nodes/depth128; not an iPad performance guarantee.

Native UV-only source=boxlab envelope (existing version/schema) survives original
UV Editor/Paint/project/GLB/NOM owners. No fake GLB provenance, new codec or image
schema. Native noUV remains plain geometry. FaceMeta hidden faces imported visible
with note; hidden objects retain visibility. Source file untouched, previous scene
retained. File Import includes .nom and concise scope note before file selection.

9 new checks: independent upstream-writer+nativeLZ4 fixtures verified by upstream
reader (raw7/chunked7/legacy5), malformed lengths/signatures/limits/type/compression,
active fallback/emptylevels/procedural/refusal, saved shape warnings, actual File
route/fit/names/visibility/index preservation/reference, UV SaveOpen/GLB/NOM reimport.
Genuine donor2642v/2640f compressed native geometry and preJSON thumbnail decode.
30 focused checks PASS;19 release-focused PASS;final complete suite2983 PASS/0FAIL (105.64s).

Reviewed1013 cache closure:import-mesh/new core, release/bootstrap/comparison and
canonical release->face-layout->drawer parents. Original import stamp882 retained.
Old comparison ratings preserved by migration1012;A default/no new comparison ask.
Protected Multi1.0, frozen betas, navigation1011, Paint/three-finger1010 and accepted
1012 gizmo/compact code, NOM export and donor all unchanged. No broad UI cleanup.

DEVICE1013: File Import a small low-poly .nom; inspect named objects/relative placement,
quads/triangles/facegroups; UV Editor if source mapped. Reference locks; Save .boxlab,
reopen and export NOM to confirm shape/UVs. Texture/paint appearance is NOT supported
by this stage; File note/status makes this explicit. If rejected, send exact error
and source NOM for targeted compatibility work. No fresh A/B testing required.
Next: native NOM device gate, then staged paint/material/layer/repeat support as
requested; keep positive right-side observation and historical limits honest.

.1013 publication verified — 29 October 2026:
Runtime2e31ed3d96cf1e40b37505a7c3435c6eead0b19f; tested/uploaded tree
01d04607dce98d508d35442488db1e91a0cb8a92. All16 blobs hash-verified before atomic
non-forced expected-main update; fetched main exactly matches local tested tree.
Pages40821570325 completed SUCCESS.19/19 cache-busted live files match the tested
checkout, including new decoder/importer/release loaders and protected NOM exporter/
donor,1012 gizmo/compact,1011 navigation and1010 Paint/three-finger/Multi1.0.
Local2983 PASS/0FAIL/0skip/0cancel (105.64s),final7 release checks PASS.
Hosted40821571190 in_progress at proof,not claimed PASS. .1013 LIVE/READY for native
NOM geometry/UV checks. Native1013 acceptance pending; geometry-only scope retained.
User positive right-side observation recorded without inferring all1012 features PASS.

## .1012 — view-axis rotation ball and optional compact Split View — 29 October 2026

Status: .1012 LIVE / READY for testing. Runtime b6a6d9d8; Pages40819129157 SUCCESS.
17/17 live byte matches; baseline2c6899d3. Full proof: docs/publication-1012.md.
Full local Node24.22.1: 2974 PASS / 0 FAIL / 0 skipped / 0 cancelled (104.38s).
Syntax/whitespace clean. Protected Multi1.0, frozen betas, main/free-orbit1011,
Paint/three-finger1010 unchanged. Publication verified below.

Publication and final regression evidence: docs/publication-1012.md.
User .1010 PASS and completed .1009 A/B/A PASS remain protected; no .1011 or .1012
native acceptance inferred. No repeat comparison batch requested; A stays default.

User's final grey-circle clarification is authoritative: rotate the OBJECT around the
SCREEN/VIEW axis after aligning the camera. This is NOT a 3D arcball or camera orbit.
Audit found this already in transform-upgrade (single/components) and object-origin
(Multi/groups); reuse their existing View quaternion, pivot/origin, selection and
history owners. Explicit kind=screen now prevents Axis Snap inferring XYZ for this
handle only. Other constraints, angle detents, Exact-entry behavior and kernels stay.
An earlier unshipped 3D trackball prototype was discarded following clarification;
no trackball helper, second transform kernel or new raw pointer listener ships.

Total Gizmo replaces old small white View ring with a 52 CSSpx grey rotation ball:
very faint neutral fill, dark charcoal outline, slight yellow active highlight. It is
behind existing XYZ arcs/arrows/pads/scale nodes/Move centre; those retain priority.
XYZ paths AND their hit proxies contain only the camera-facing semicircle; no rear
hit geometry, closing chord or opaque occluding disc. Face-on limb stays a full ring.
Orange Scale circle, corner controls, projected axes, clipping/singularity refusal,
Extrude planes and original Exact flow retained. Reference: IMG_8352.png and
44FFE5E2-ECFA-4300-B539-7F13E195BAAE.png supplied in current chat. Dark/light SVG
projection preview inspected; not a Safari pixel/hit-testing or native acceptance claim.

Split View: original portrait gate offers Continue in compact view. Explicit choice
persists for this browser session (storage-denied fallback stays in memory). Active
only in narrow panes; widening restores normal labels/layout automatically. New
compact-layout.js + scoped CSS are presentation only. Original mode/tool/Paint nodes,
textContent, selected artwork, dispatch and disabled states stay authoritative; labels
remain accessible as aria-label/title. Radials fit within pane, icon-only targets >=44px;
extra-narrow <=400px uses the same original tool buttons as a four-column icon grid.
Only tool-picker centre is fitted; transform gizmo remains on selected geometry.
Paint radial 292px /48px targets, shorter layer list and single-column brush settings;
original LEFT dock, labels/values and Done/Undo/Redo retained. No renderer, backing
size, model, history, reparenting, synthetic resize, polling or gesture changes.
Existing sizing observer handles revealed app/real pane resize. BFCache return
reconnects decoration observer; pagehide disconnects it. Reference split screenshot
195C705C-0E7B-4E54-9369-5B8DB758DF2E.png. iPad feel/visual parity still pending.

Reviewed cache closure: total-gizmo, transform-upgrade, object-origin via drawer,
canonical release-version via face-workflow-layout/drawer, bootstrap and comparison
pins .1012; new compact assets .1012. Comparison only code labels/log migration1011;
old ratings and structure unchanged. Internal old module stamps intentionally stay.
Main/free-orbit1011, Paint/three-finger1010, accepted icon CSS and protected Multi1.0
and frozen Beta2–7 remain byte/pin unchanged. No large UI cleanup applied.

Validation: 9 new actual-owner/presentation checks; 35 focused +22 contract/corner
checks pass. Final complete suite:2974 PASS/0FAIL/0skip/0cancel (104.38s). Older
.358 object-origin fixed-pin assertion now uses reviewed asset contract for the
explicitly requested owner change; protected Multi1.0 assertion unchanged. .712
screen-circle assertion follows new grey markup but retains View owner and Move
centre/corner protections. .961 checks open front path without closing rear chord;
.570 checks original proxy routing while grey ball uses its own filled hit region.

DEVICE1012: inspect gizmo over dark background/light object while orbiting; no rear
arcs. Drag grey interior around centre: object rotates about aligned view, subtle
yellow press; Move centre/XYZ/Scale still work. UndoRedo; try Multi/group. Split View
portrait notice -> Continue compact; mode/tool/Paint icons fit, choose tool/Paint,
Done; resize pane/full screen restores normal labels. Navigation and Paint gestures
from1010/1011 remain; native1011 feel and1012 checks pending explicit PASS.

Next: respond to native gizmo/compact feedback, keep visibility fault watch honest;
no new A/B batches or unsupported permanent compositor repair claim.

.1012 publication verified — 29 October 2026:
Runtime b6a6d9d8c26f594a73b24ad82803afedd469566b; tested/uploaded tree
5b091b02c0efcaa67d076f8f1648a78c0bd28bbd. All22 blobs verified before atomic,
non-forced expected-main update; fetched main exactly matches tested local tree.
Pages40819129157 completed SUCCESS.17/17 cache-busted live files byte-match,
including all changed runtime/loader assets plus protected navigation/Paint/Multi.
Local2974 PASS/0FAIL/0skip/0cancel (104.38s), final7 release checks PASS.
Hosted40819129612 in_progress at proof; not claimed PASS.10 protected navigation,
Paint, Multi and icon files are byte-identical to baseline. .1012 LIVE/READY for
native gizmo/compact checks; no native1011/1012 PASS inferred. See publication proof.

## .1011 — immediate navigation and two-finger anchored twist — 29 October2026

Current:1011 LIVE,runtimef9899386,tested treeb72a6e24;Pages40807730838 SUCCESS,
11/11 live byte matches. Local2965 PASS;hosted CI in_progress at proof.
Publication evidence:docs/publication-1011.md.1010 PASS protected,1011 feel pending.

User “1010 PASS” protects unrestricted one-finger orbit,Studio3finger light,Paint
vertical size/preview,presets/larger radius and original history/navigation behavior.
User explicitly reverses inertia preference: remove its tail. Do not preserve1010
inertia as a required device feature. Current1010 acceptance is explicit,not pending.

Baseline main82ef8f85/runtime7afc6a61;live1010 shell/manifest verified before changes.
Main disables native damping:orbit,pan and dolly stop on release. Existing free-orbit
subclass remains sole rotation extension to Three0.179.1;one-finger full3D tumble
and native pointer/Pencil gate/target/history owners retained. No new gesture listener.

Interpret requested two-finger rotation as SCREEN-PLANE TWIST around held contact,
not a new mesh-picked3D orbit centre. This interpretation was stated to user while
working. Extend SAME _handleTouchStartDollyPan/_handleTouchMoveDollyPan owners:
track contact pair,derive signed twist/pinch,rotate camera up and reuse original
Three dolly and pan projection. Compensate off-centre rotation/zoom with a similarity
mapping in CSS/page coordinates. Less-moving contact is anchor,including at zoom
limits. On controls target-depth plane both contacts track their screen positions;
no surface hit/raycast/scene/model/selection mutation. Empty viewport also works.

Both fingers moving together PAN;separation PINCH;relative angle TWIST,simultaneously.
Either finger can stay planted while other arcs around it. Works after inverted or
oblique orbit and with canvas offsets/page scroll;no ground-bound reset. Contacts
closer than12px safely rebase rather than undefined angle/zero dolly. Native cancel/
lift returns to one-finger state;disabled controls refuse moves. Original tap threshold
continues2fingerUndo/3fingerRedo;1010 three-finger commands untouched.

Changes narrow:main default/import pin and free-orbit controller.1011 shell/recovery/
canonical release-loader layout+drawer pins reviewed;comparison only code labels and
log migration1010,old ratings/PASSes unchanged. Paint/presets/preview/raster,lighting,
Multi1.0,frozen betas,modelling/UV/accepted appearance and sizing bytes/pins unchanged.
58 focused checks PASS,including10 new actual native pointer/controller checks:
either anchor,inverted/oblique camera,parallel pan,pinch+twist,limits,near-coincident
refusal/cancel,disabled move and zero drift. Original1010/Paint/history checks retained.
Full local Node24.22.1:2965 PASS/0FAIL/0skip/0cancel (111.97s).
Syntax/whitespace clean. Publication proof:docs/publication-1011.md. Native1011 feel pending.

DEVICE1011:one-finger orbit/flick→lift stops immediately;two fingers translate/pinch;
hold either finger and arc other→view twists around held point. Combine all3;lift one
and continue one-finger orbit. Check2tapUndo/3tapRedo and1010 light/brush gestures.
Next:device feedback on twist interpretation/feel.1009 A/B complete,PASS protected;
A default retained,no repeat batch or rendering-root-cause claim.

## .1010 — free orbit and three-finger light / brush controls — 29 October2026

Current:1010 LIVE,runtime7afc6a61,tested tree0630b732;Pages40780100247 SUCCESS,
18/18 live files byte-match. Local2955 PASS;hosted CI in_progress at proof.
Publication evidence:docs/publication-1010.md.1009 comparison PASS protected.

Baseline main8e00f2b8/runtime1e34c432, live1009. User explicitly requests free orbit,
inertia,3-finger horizontal light rotation,Paint vertical size + stroke preview,
larger brush and more standard tips. This authorizes changing former upright orbit
behavior; no unrelated modelling or UI cleanup. Audit original main touch/tap owner,
Three0.179.1 OrbitControls,Studio light-angle owner199 and production Paint/alpha.

FreeOrbitControls subclasses SAME Three controller; only rotation math becomes
camera-relative quaternion tumble across both poles, including inverted views.
Native pointer registration/Pencil gate/pan/pinch/wheel/target/change events retained.
Original damping.08 provides inertia; next contact,disabled tool or external camera
view change stops spin. No second pointer owner,model rotation/kernel or ground move.
Never clear native pan/dolly on ordinary idle rotation updates: this was caught and
corrected during1010 validation, now explicitly tested including upside-down pan.

Main's existing touchstart/move/end/tap owner delegates3-finger commands to a pure
state helper (NO listeners). Third finger pauses navigation;12px threshold locks first
dominant direction. Horizontal rotates original Studio angle (.5degrees/CSSpx,wrap
±180) via existing setter/UI/persistence; unlit looks need Studio/material preview to
see lighting. Vertical IN Paint sets same radius control exponentially:UP larger/DOWN
smaller. Fill,image placement,AO,stroke/drag/busy sessions refuse size changes. Controls
restore only after ALL contacts lift; cancel/blur/pagehide/hidden restore safely.
Two-finger tap Undo and three-finger tap Redo retain original history owners; moved
or4-finger gestures never become Redo. Finger1 orbit/finger2 pan+pinch retained.

Paint original raster/settings radius1–256texels (old48); maximum diameter512texels.
Only NEW >48 ordinary/Blur strokes gain8million raster-pixel work window,renewed
per input with SAME snapshot/coverage/history; existing Smudge budget retained.
No silent resize,new texture schema or history entry for changing settings. Built-in
Soft round/Hard round/Flat/Chisel/Dry bristle use original hardness/alpha-tip raster;
imported PNG tips/rotation retained. No airbrush/time-accumulation promise.

Vertical size drag shows a top-centre noninteractive preview card with actual original
raster stroke,selected colour/opacity/hardness/tip and radius readout. Preview represents
a1024texel chart at quarter scale,NOT guaranteed world/screen surface footprint across
UV densities. One queued frame uses latest size; lift/cancel/Done hides and suppresses
late draws. No mesh hit proxy,scene/paint-resource/history mutation. Cancel restores
pre-drag size; ordinary release keeps size. Existing LEFT Paint settings preserved.

Reviewed1010 reverse cache graph:main + new controls/helper;production Paint/raster/
new preset/preview;shared Lab/session imports (pins only),shell/recovery/release and
layout/drawer canonical release-loader parents. Unchanged assets retain older keys.
Protected Multi1.0/frozenBeta2–7/geometry/UV/Fill1004/accepted icons unchanged. Runtime
comparison1010 only code labels + migration1009;both structures/default/resolution intact.

User1009 A/B/A explicitly ALL PASS now protected:5 complete A +5 complete B,0 rated
FAIL;20 unrated excluded. Both shell/checklist1009,actual/saved1x. See exact IDs and
limits in docs/shell-comparison-results-1009.md. Keep A default,comparison gate complete;
no B superiority/permanent engine repair inferred. Historical pixel fault watch remains.
Initial publication was held while user's experiment ran; experiment is now complete
and1010 is published after validation under existing standing authorization.

Tests execute real Three rotation/native pan/dolly,actual main tap handler,command
axis/drain/cancel,production Paint UI and pixel raster/preview,presets,large brush work
renewal,cancel and ONE Undo.928 history fixture now stops extraction before new command
initialization and injects actual helper; all original history assertions retained.
896 invalid-radius fixture49→257 follows deliberate new limit. Full/focused results and
publication proof in docs/publication-1010.md. Full local Node24.22.1:
2955 PASS/0FAIL/0skip/0cancel (117.01s),including10 new actual-owner checks.
Syntax/whitespace clean. Native iPad1010 feel remains pending.

DEVICE1010: continuous1finger tumble past top/bottom;flick/re-touch stops;pan/pinch
and view buttons still work.3finger horizontal Studio drag rotates light without model
motion or Redo. In UV Paint vertical3finger UP enlarges/DOWN shrinks with stroke sample;
lift hides preview and settings remain. Try five tip presets/large Pencil stroke;
UndoRedo one stroke,3finger TAP Redo,Done/navigation. No repeat A/B batch required now.
Next respond to native1010 gesture/brush feel; broader brushes/refinements stay staged.

## .1009 — immutable loaded-shell identity; OBJ release writer removed — 28 October 2026

Current:1009 LIVE, runtime1e34c432; Pages40683927107 SUCCESS; all9 live files
byte-match tested tree20cb43c1. Local2945 PASS; hosted CI in_progress at proof.
See docs/publication-1009.md. Screen beta gate remains OPEN.

Baseline main cf5f8da7 / runtime09b73cc0, live1008 markers and existing pins audited.
Original classic head release-bootstrap captures the initial HTML title synchronously
as non-writable/non-configurable __boxlabLoadedShellVersion BEFORE comparison and
modelling modules. Existing release-version prefers that value, restores both label
text and data-release-version and observes that attribute; public stamp cannot adopt
an arbitrary version. version.json remains available-latest only. Existing startup
cache-recovery/retry and app-return behavior retained; no new updater/repaint owner.

Remove ONLY secondary app label/dataset/title writes from scene-obj-export-238.
Its internal450 stamp, OBJ headers/filenames/MIME, Base/SubD geometry/preflight,
source/history and event routing remain unchanged. Original comparison reads immutable
shell identity, stamps executed1009 independently, preserves1006/1007/1008 records,
ratings/notes/first failures exactly, and starts fresh unrated1009 loads. In-app guidance
now says alternate A/B with original explicit reload controls, same1x/orientation/cube.
Neither profile structure nor default changes; no pixel repair/native PASS claimed.

Reviewed1009 cache closure: bootstrap/release/comparison, canonical direct+nested OBJ
and its conformance parent, canonical direct+nested release and layout/drawer parents.
CSS1008 retained unchanged. Protected Multi1.0, frozen betas, main/sizing/debug, original
Fill1004 PASS and accepted modelling/Paint/UV owners untouched. Previous1008 A4PASS/2FAIL
and B5PASS observations remain protected for THOSE runs; beta screen gate stays OPEN.

48 focused checks PASS/0FAIL/0skip. Five new checks cover actual exporter before/after
release initialization, Base/SubD output equality/source isolation, early immutable
capture, adversarial metadata + manifest/offline returns, comparison identity and exact
1008 evidence retention. Re-running new exporter regression against pre-fix wrapper
fails as expected. Existing canonical-loader tests follow reviewed1009 pins; no semantic
protection removed. Full local Node24.22.1:2945 PASS/0FAIL/0skip/0cancel (117.67s).
Publication proof: docs/publication-1009.md.

DEVICE1009: visible app and checklist both1009; Copy current environment/new rated
observations shellRelease1009, old1008 observations450 remain historical (do not rewrite).
Alternate A/B inside app without app-switch/recovery, startup FIRST; retain resolution
and orientation. Original checklist Hide/UV Back/Paint Done still usable. Follow with B
selection/navigation/gizmo/UV/Paint/UndoRedo/SaveOpen parity before default adoption.
Next act on interleaved native evidence; no speculative compositor or UI reskin change.

## .1008 native comparison results — 28 October 2026

User supplied Copy results at2026-10-28T11:41:00.510Z (21:41 Brisbane).
A/current:6 complete .1008 runs:2 all-five FAIL,4 all-five PASS;1 additional
unrated .1008 load excluded. B/separated:5 complete all-five PASS,0 FAIL;
1 four-of-five PASS (Paint unrated) and1 unrated load excluded from complete count.
Older .1006 partial/unrated records excluded. Protect the reported PASS observations
for those runs; they do not erase A failures or establish permanent screen repair.
See docs/shell-comparison-results-1008.md for run IDs, audit and next gate.

Both profiles report1366x886 CSS viewport, DPR2,1366x826 canvas CSS/backing,
requested1 and savedStartup1. A failed twice after saved1x startup: first-allocation
1x is NOT sufficient prevention. A canvas parent viewportWrap; B parent
boxlabComparisonCanvasSurface confirms actual structural switch without dimensions
change. A first-failure snapshot is STARTUP: closed VIEW / hidden gizmo there are
expected states, NOT proof those nodes were incorrectly hidden at later checks.

All new observations say checklistRelease1008 but shellRelease450. Audited live-main
source: src/scene-obj-export-238.js lines5-11 hardcode450 and overwrite BOTH label
text and dataset.releaseVersion. The diagnostic reads that mutable dataset; therefore
450 is contaminated metadata, NOT evidence an old450 HTML shell was loaded. .1008
running-shell identity fix is incomplete: release-version can capture contaminated
data depending on module order; current test only covers text overwrite, not dataset
mutation by the real exporter. Next narrow runtime work must remove secondary release
writes/use an immutable initial shell identity and regression-test the actual writer.
Do not change OBJ geometry/export behavior or ask for repeated cache clearing.

Decision: B is promising, not proven. A failed then had4 healthy runs BEFORE B;
time/order confounding prevents attributing B health solely to separation. Keep beta
screen gate OPEN. Next native gate: interleave A/B through original in-app reload
controls (same1x/orientation/default cube; startup first), then B navigation/selection/
gizmo/UV/Paint/UndoRedo/save-open parity before adopting B as default. No wholesale
interface reskin or duplicate tool/renderer/kernel. No additional runtime shipped in
this feedback session; .1008 remains live. No tests rerun for documentation only.

## .1008 — honest running version + explicit checklist Hide/dock — 28 October 2026

User screenshot ECB0936F-F359-4A03-BAC0-4A49881698AB.png shows visible1007, A,
UV Editor, checklist still upper-left covering Back to3D. A startup/VIEW/gizmo
PASS buttons are selected for that observed run; UV blocked, not a compositor FAIL.
Do not ask for another identical screenshot or repeat cache clearing.

Audit found a concrete version-owner defect: refresh() stamped network version.json
latest into label/title on pageshow/visibilitychange without loading that release.
Thus visible1007 ALONE did not prove1007 shell/script/CSS. Old UV instruction text
in screenshot is consistent with older checklist code; CSS :has failure is NOT
established. Record outcome as user blocked, not proof of a WebKit selector failure.

Original release-version now retains loaded HTML data-release-version on refresh;
network latest exposed separately in original API.latest. No automatic reload/heal
or new updater. Original startup release-bootstrap recovery retained. Audited second
release import under face-workflow-layout935; repin SAME release owner to1008 so
both direct/nested imports resolve to one module URL, plus parent layout/drawer cache
closure. Only import-key changes in layout/drawer; no UI/tool reimplementation.

Checklist title and small reopen button bake their OWN .1008 code stamp, independent
of app/network label. Explicit Hide list completely hides original section; small
left-centre TEST LIST .1008 reopens full list, preserving results/notes. Both profiles
identical controls. In-app UV instructions explain Hide. App-scoped MutationObserver
reads actual original UV workspace creation/hidden state and sets inline lower-left
dock; on close clears inline docking. No :has dependency/polling/raw-pointer owner,
viewport resize, renderer or model/history/UV/Back owner changes. Observer absent
in normal unopened runner, stops on Hide/pagehide and resumes on reopen/pageshow.
Retain1006/1007 logs with original per-run release; new1008 load remains unrated.

37 focused comparison/UV/top-layer/release checks PASS, including new actual-owner
Hide/reopen/dock/lifecycle,1007 provenance, canonical loading and old-shell/new-server
return behavior. Syntax/whitespace clean. Full-suite/publication evidence follows in
docs/publication-1008.md. Protected Fill/Multi/frozen/runtime modelling unchanged.

DEVICE1008: browser reload once; CHECKLIST HEADER itself must say .1008. Reopen UV
Editor in A; checklist parks below toolbar. Hide list must reveal ALL upper controls;
Back to3D uses original button. TEST LIST reopens ratings, earlier1006/1007 records
remain in Copy. Same B check; resume comparison. Current UV block remains pending
native retest; original screen beta blocker OPEN, no permanent pixel repair claimed.

## .1007 — unblock UV Back to 3D beneath comparison checklist — 28 October 2026

User cannot complete A's UV return check: the left checklist covers original Back
to3D, including its collapsed header. This is a checklist-placement failure, not
native rendering acceptance/failure. Audited current main0d0074f0/runtime2f23e802,
full required documents and original UV workspace.hidden/Back callback ownership.

Only while original #boxlabUVWorkspace is NOT hidden, shared A/B checklist parks
in lower-left between50dvh and bottom140px/safe inset. Expanded and collapsed list
both clear the upper UV toolbar. Original UV hidden state drives CSS :has; closing
returns original upper placement. No observer/polling, viewport resize, canvas/model/
editor/Back owner modification or automatic display recovery. Both profile structures,
renderer resolution, original tool IDs/listeners/history, Fill PASS and Multi1.0 retained.
In-app UV step explains the docking; Collapse remains available for extra room.

1007 log reader accepts1006 records and stamps their original release, preserving
partial ratings, notes and first-failure evidence exactly. New1007 load is separate
and unrated; never copy earlier passes into a fresh startup. Same bounded key30loads,
no log clearing.1007 shell/new script/CSS/recovery pins and hashes reviewed.
34 focused checks PASS/0FAIL/0skip: comparison/persistence/migration, original UV
workspace/Back/navigation/top-layer lifecycle, VIEW and release contracts. Syntax/diff
clean. No new full local suite claim; prior1006 full2935 remains historical evidence.
Publication evidence: docs/publication-1007.md. Screen beta gate remains OPEN.

DEVICE1007: reopen A UV Editor; full checklist should park lower-left, Back to3D
visible/clickable at top. Collapse/reopen list, Back, then check same B flow. Existing
1006 ratings remain in Copy results; subsequent loads start new unrated entries.
Resume A/B comparison in app, keeping resolution unchanged. No repeated Fill test.

## .1006 — controlled shell comparison with in-app test list — 28 October 2026

Published runtime2f23e8021fb9d17c01d2ece9ff802f2a8113e10d, tested/uploaded tree
d0985e5829b08483cbb814e5f15419a3f858974d (all11 blob hashes matched before atomic
non-forced main update). Fetched main/tree verified; Pages40663446569 and hosted
regression40663447564 SUCCESS. Eight live release/shell/new assets/main/sizing/
recovery files byte-match local. Five final release-contract checks PASS.
Cloud Chrome UI-only smoke confirms rendered checklist, rating/notes persistence
across actual A→B reload, copied log, exact shared viewport bounds and centre-canvas
hit routing, original SELECT and visible Facegroups settings. WebGL disabled in this
browser for both old1005 and1006, so NO cloud modelling/native iPad repair proof.
1006 LIVE and ready for device comparison; screen beta blocker remains OPEN.

User explicitly authorizes /nextbuild and requires instructions INSIDE the app:
switching away to chat can heal the native fault and invalidates observation.
Audited main a70b0f9c/runtime698ef508, workflow/full handoff/checklist/roadmap and
recent history, live1005 markers/pins and actual canvas/UI/VIEW/input/paint-overlay
owners. No comparison runner existed.1004 Fill user PASS remains protected;
1005 screen FAIL is a beta blocker. No permanent rendering repair claimed.

New File > Screen comparison / test list. Direct test URLs use shellTest=current
(A) or shellTest=separated (B). Default entry keeps existing structure; test entry
opens SAME left checklist before modelling modules execute, including on reload.
B alone moves SAME original #viewport canvas into #boxlabComparisonCanvasSurface,
a sibling immediately before original #viewportWrap within #app. Canvas and UI now
have separate viewport surfaces. Same viewport dimensions/topbar offsets, same
canvas ID/listeners/backing-size owner/renderer/model/history/selection/tool nodes.
Original UI wrapper stays in place; transparent pointer-pass-through empty space,
actual controls and UV canvas remain interactive; original gizmo SVG hit proxies
and noninteractive root/status retain their own rules. No blanket reparenting of
UI, extra canvas/renderer, GPU hints, forced repaint or new gesture owner. Original
Paint image overlay follows canvas parent and matching viewport coordinates.

A/B changes only on EXPLICIT full reload; no live profile swap that could heal
failure before comparison. In-app startup/status/toolbar, VIEW Facegroups, gizmo
right side, UV Editor return and Paint return/navigation checks have PASS/FAIL,
notes, Collapse/Test list, per-profile completed/failed counts and Copy results.
Initial/rated-unset loads never become passes. First failure stays recorded even
if a step is rerated; evidence reads original debug snapshot without enabling it,
without refresh, bounded fields only. Actual CSS/backing/DPR/requested/saved startup
resolution recorded with each rating. No automatic resolution change. Keep same
resolution/orientation/default cube in both profiles; aim5 completed loads each.

Last30 loads persist locally under boxlab.shell-comparison.v1, build-tagged/bounded.
Storage denial/corruption/no-op writes handled honestly; failed persistence refuses
in-app reload, Copy has selectable in-panel fallback. Project must be saved first:
explicit transient discard acknowledgement and original busy-state guards precede
Reload/Switch/Exit. Scene edits are NOT transported across reload; no autosave,
project/schema/history mutation or automatic reset. Exit removes test query on next
reload; default normal app returns and results retained. No app switching needed
until completed results are copied. URLs survive original release-cache recovery.

Changed runtime only NEW shell-comparison.js/CSS and original HTML/recovery keys1006;
all existing modelling/Paint/Fill/main1005/sizing1005/debug1005/VIEW998/Multi1.0 and
frozen beta bytes/pins retained. Reviewed asset contract adds two new exact assets;
no blanket repinning. Nine new actual-owner tests plus41 nearby checks:50 focused
PASS, no failures/skips. Full local2935 PASS/0 FAIL/0skip (102.51s).
Publication results: docs/publication-1006.md.
Local browser executable installation unavailable (download was not valid zip);
no local rendered or native iPad success inferred from Node/DOM tests.

DEVICE1006: Save real project. File > Screen comparison / test list > acknowledge
test scene disposable > Start A current + reload. Follow list; rate startup BEFORE
opening menus/collapsing. Complete checks, reload same shell up to5 loads, Switch B
and repeat without leaving browser or changing resolution. Record FAIL immediately;
aim5 each, may switch early on failure. Copy results AFTER testing, then send chat.
Native visibility gate remains OPEN; do not infer full beta readiness from one good
run or claim canvas/UI separation proved an engine cause. If both fail, reduce shell
further from evidence rather than wholesale reskin or repeated cosmetic patches.

## .1005 device feedback — Fill PASS; screen FAIL — 28 October 2026

User explicitly PASSes Fill behaviour. Protect1004 Face/Facegroup/Whole object Fill,
hold expansion, original raster/input/history owners and current accepted UI; no
new Fill changes requested. This acceptance supersedes pending Fill gates below.
User explicitly FAILs screen behaviour: Facegroup menu still empty. During refresh,
bottom-right startup messages normally settle to Face mode / nothing selected / Multi;
absence of that message lets user identify the failed right region immediately.
This is a useful startup symptom before opening the menu, not proof of an empty
selection/group model, failed status writer or a specific browser-engine cause.
Original main.updateStatus owns status text; existing Multi initialization can update
its wording. Status footer and VIEW use different UI owners; no missing shared action
or confirmed common application clip established. No speculative runtime/CSS repair.
Fresh saved1x launch is NOT verified by this feedback alone: no savedStartup/requested/
backing dimensions supplied. Confirm whether Keep1x on reload was enabled before the
failed refresh before declaring first-allocation1x disproven. Prior live1x recurrence
and current screen FAIL retained; do not claim1005 repaired visibility or request the
same old diagnostics. Current runtime1005; no new build or tests in this feedback update.
User now identifies this as a blocker for the next beta and asks whether an interface
rebuild is appropriate. Recommended next engineering direction: controlled shell
isolation/reconstruction with existing tool/DOM/action owners, same accepted appearance,
and native startup/reload comparison; no wholesale reskin or duplicate kernels.
This is a proposal, not implemented or claimed to guarantee a rendering repair.

## .1005 continuation audit — 28 October 2026

Audited current main dbc716d4 (runtime 698ef508); no runtime changes or new build.
Fresh local Node24.22.1 full regression: 2926 PASS / 0 FAIL / 0 skipped (109.81s).
Hosted regression40626823442 and Pages40626977468 completed SUCCESS.
Live version/index/main/viewport-sizing/gesture-debug all byte-match current main;
release markers and reviewed1005 sizing/debug/parent pins agree; protected Multi1.0 retained.
Existing1004 Face/Facegroup/Whole object Fill and1005 saved-startup1x reuse their
original owners. Neither has new device acceptance; right-region visibility remains OPEN.
Next: DEVICE1005 saved1x fresh reload, then DEVICE1004 Pencil Fill/hold/UndoRedo.
Obtain that result before another speculative rendering change; do not infer a repair
from automated regression or healthy DOM/hit tests. No PASS inferred from this audit.

## .1005 — opt-in startup 1x, after .1004 recurrence — 28 October 2026

User reports right-side failure following refresh to1004. Report03:21:34Z confirms
requested1x AND actual1366x826 backing (CSS1366x826/DPR2). No stale release or failed
live resolution switch. Startup logged at1489/pageshow3188; at7715 canvas2732x1652,
then1x requested7831 and1366x826 by11190. Thus failure persists in captured1x state,
but this launch began at2x. Earlier1x stability is NOT a reliable repair. Current-
resolution-only/2048 WebGL-backing-limit explanation is insufficient. Initial2x
allocation remains a hypothesis, not proven cause. Do not say1x cannot fail.

Capture: Studio/Face, no session/Paint, VIEW correctly closed/hidden with zero bounds,
no atmosphere, UV workspace absent. Visible DOM gizmo196x196 at753.69/408.77;
its right edge949.69 is short of earlier1024CSS cutoff. This report does not capture
where visible gizmo pixels disappear. Toolbar DOM/hits healthy; no visual success
inferred. Nothing ties fault to new1004 fill.1004 feature acceptance remains pending.

New File -> UI Debug -> Keep1× on reload explicitly saves1x launch preference and
applies current1x. Same button becomes Use normal on reload to remove preference.
Original temporary Test1×/Restore normal controls retained. Debug off/pagehide now
restore SAVED launch preference (normal when none), rather than always clearing1x.
Default normal capped2 unchanged for users who do not opt in. localStorage denial/
invalid values fall back to normal; failed save reported honestly, no false success.
Snapshot includes savedStartup; debug-startup now records requested/saved/backing size.
No automatic blink/reload, CSS/GPU-hint/menu/gizmo/geometry/history/paint changes.

Original sizing owner reads preference before binding; existing main immediate
resize now reads initialized owner request, so FIRST full drawing-buffer allocation
can be1x, not initial2x followed by delayed downgrade. Coalesced sizing remains only
lifecycle owner. Explicit change refusal while tools/Paint/drag/probes busy retained.
Tests execute actual first main allocation (1366x826x1, no2x intermediate), saved
binding restart, reset/pagehide/default restoration, storage failure/invalid values,
actual buttons/snapshot and nearby viewport/UV/Paint. Publication/results recorded
in docs/publication-1005.md. No native pixel repair claimed; right-region gate OPEN.

DEVICE1005: Finish tools -> File/UI Debug -> Keep1× on reload. Confirm button reads
Use normal on reload, then refresh ONCE. Inspect right toolbar/menu/gizmo immediately
and after normal navigation. Copy report if failure returns; savedStartup1 plus
requested1/backing1366x826 establishes fresh1x launch. Debug off keeps saved1x. Use
normal on reload restores original resolution if wanted. No repeated cache-clearing
or identical old diagnostics requested.1004 Fill behavior retained; not marked PASS.

## .1004 — UV Paint Fill Face / Facegroup and hold expansion — 28 October 2026

User reports1x seems to stay healthy and explicitly parks right-region testing unless
it recurs. Record provisional1x stability only, not proven root cause/permanent fix.
Keep1003 sizing/debug bytes and default automatic DPR unchanged;1x is still temporary
and resets on reload/Debug off/pagehide. Resume requested UV Paint fill expansion.

Original Fill radial sector remains in its accepted position/artwork. Compact LEFT
settings add Face (default), Facegroup and Whole object scope. Pencil/mouse tap fills
clicked original polygon, not one rendered triangle. Face hold420ms expands preview
to connected coplanar region; up grows/down shrinks from fixed planar base in30px
steps with18px neutral band (max32 steps); right uses original Face Loop and left
Face Ring. Direction reversal recomputes baseline pixels rather than accumulating
opacity. Before hold, movement>8px cancels tap. Release commits one original paint
checkpoint; cancel/scope/tool/body/history loss restores baseline and clears timer.
Fingers still navigate. Scope changes never alter modelling selection or Facegroups.

Facegroup scope shows SAME orange non-pickable boundary preview as UV seam review;
click fills all same-name faces on target, including disconnected patches. Ungrouped
faces refuse with assignment hint. Scope exit/Done/body loss disposes overlay;
world matrix follows original body. UV review now shares extracted original boundary
renderer, retaining its exact seams/colour/timer/unwrap/cancellation behavior.

Copied existing read-only Coplanar inspect, quad-strip trace and Grow/Shrink math to
shared face-selection-regions; ORIGINAL selection UI owners call those same functions.
No duplicate geometry kernel or selection simulation. Raster original fill accepts
optional texel mask and baseline replacement; coverage/alpha/opacity/scalar/mask,
resource/pool validation, scene history, SaveOpen/export remain original owners.
Face masks use original UV texel ownership; require non-overlapping, nondegenerate
UVs in tile0–1, original bounded geometry/work limits. Shared/ambiguous boundary
texels stay conservative; no painting onto a different face's owned interior texels.
Whole object fill retains earlier behavior. Existing image-colour refusal retained.

Reviewed1004 reverse cache closure: shared modules, selection owners/Coplanar drawer,
paint raster/core/UI and Lab loaders, UV workflow/MeshHealth, shell/recovery. Internal
stamps retained. Main1003, viewport sizing/debug1003, accepted uniform Facegroups1002,
SVG/gizmo/right-region composition, palette, Multi1.0 and frozen releases unchanged.
Tests: actual region/painter/UI/UndoRedo/subset SaveOpen, preview reversal/opacity,
all-name group fill/overlay cleanup, original selection gestures and paint suite.
Legacy926/927 UI fixtures now explicitly choose Whole object for their full-texture
assertions; original pixel/UndoRedo/SaveOpen/native-export protections retained.
Test adapters import extracted real selection functions; no behavioral assertions
removed. Results and publication evidence: docs/publication-1004.md.

DEVICE1004: UV Paint -> Fill -> Face; tap one polygon, then hold on coplanar patch,
slide up/down and right/left, release; reversing/shrinking removes abandoned preview.
UndoRedo one gesture. Choose Facegroup: orange boundaries visible; tap named group,
only that group's faces fill; Brush/Done removes boundaries. Whole object still fills
all; SaveOpen retains paint. No new right-side diagnostic test requested. If earlier
fault returns after reload, existing1x control remains available; do not call it fixed.
Current1004 feature acceptance pending native Pencil test.

## .1003 — explicit render-resolution diagnostic; .1002 PASS protected — 28 October 2026

User requests further attempts after model change. Implement controlled1x versus
normal DPR through ORIGINAL viewport-sizing owner; default remains automatic capped2.
File -> UI Debug -> Test1× render resolution toggles temporary cap1; same button
restores normal. Disabled Debug and pagehide restore automatic. No localStorage,
renderer replacement, CSS resize, model/history edits, forced canvas visibility,
synthetic resize or per-frame polling. Only original coalesced resize callback writes
backing buffer. Genuine resize/tool/mode lifecycle keeps requested cap. Disposing
sizing cancels pending frames, removes API/listeners and restores prior API identity.

Button refuses Paint, active tool/session/drag, disabled orbit controls, existing
canvas probe/refresh. Exit operation before scale change; restoration on Debug off
always works. Snapshot includes requested cap and actual backing dimensions. Compare
right-region pixels immediately after1x AND after repeating failing workflow; then
restore normal and repeat. A single recovery on either switch may merely reflect
buffer reallocation, not prove DPR dependence. Native pixel result remains pending;
this is diagnostic, not claimed permanent gizmo/menu fix. Earlier both-mode evidence
retained; no repeated Studio-versus-Facegroups diagnosis needed.

Main changes viewport-sizing import key ONLY; sizing/debug owners changed, shell/
recovery keys1003 reviewed. Existing .999 resize allocation/renderer/camera code,
.1002 unlit Facegroups, palette, modelling/UV/Paint, Multi1.0 and frozen bytes retained.
Tests execute actual scale API and debug button (busy refusal, switch/restore,
snapshot, Debug off), original viewport sizes/coalescing/pagehide/cleanup and unchanged
scene/history contracts. Validation/publication: docs/publication-1003.md.

DEVICE1003: while fault visible, finish tool -> File/UI Debug -> Test1× render
resolution. Inspect right gizmo/menu; repeat original failing workflow at1x. Restore
normal resolution and repeat. Copy report while affected. Report whether1x prevents
recurrence, both switches only recover temporarily, or neither helps. Debug off
restores normal;1x intentionally looks softer. Fill Face/Facegroup remains unshipped.

## .1002 user PASS; shared gizmo/menu audit — 28 October 2026

User PASS1002 protects uniform Facegroup colour including undersides; Studio
lighting remains separate. User requests another investigation of gizmo/menu loss.
Both Studio and Facegroups affected; do not repeat that comparison. No new runtime
fix established. Gizmo local SVG overflow:hidden moves with original196px root;
VIEW fixed external sibling under app has different ancestry. No shared application
clip or scissor call established that explains both lost surfaces. Do not remove
protected SVG clipping speculatively. Prior UV screenshot cutoff near1024 CSS /
2048 physical pixels at DPR2 suggests a resolution-dependent paint/composition
hypothesis, not proof of GPU/texture-limit/WebKit cause. Next narrow diagnostic
candidate: explicit temporary1x versus automatic2x rendering using authoritative
viewport sizing owner, preserving CSS size/model/history and restoring on exit.
Not implemented; do not claim diagnostic controls exist or a fix is ready.

Current live1002; no new runtime build in this audit.69 focused tests belong to
1002 material change, not pixel-loss proof. Fill Face/Facegroup remains requested
and unshipped. No new device test required in this audit; do not ask for repeated
hidden-gizmo reports or identical Studio/Facegroups comparison.

## .1002 — uniform Facegroup colours, including undersides — 28 October 2026

User screenshot4DED25F9 shows bottom faces nearly black in Facegroups and requests
equalized shading. Original render-modes facegroupMaterial now uses unlit
MeshBasicMaterial with vertexColors and toneMapped:false instead of lit Standard.
Every front-facing polygon displays its existing group palette colour independent
of light/normal orientation. Original FrontSide, polygon offset, backface diagnostic,
palette/list/name data, selection/brush/history, other VIEW materials and renderer
lights remain unchanged. Bottom faces can now be read while orbiting underneath.
This deliberately flattens Facegroups shading; Studio retains original depth/lighting.

Scope is only original material plus reviewed render/shell/recovery1002 pins and
release markers. No UI/composition/gizmo changes; blank VIEW/right-region recurrence
stays OPEN. .1000 feature and .1001 functional acceptance retained. Requested UV
Fill Face/Facegroup with expansion remains active but unshipped; do not claim it
was included here. Validation/publication: docs/publication-1002.md.

DEVICE1002: Facegroups -> orbit below mesh; assigned undersides show same group
colour as upper faces. Paint/erase groups, UndoRedo; list colours remain consistent.
Switch Studio -> Facegroups: Studio lighting returns, group view is evenly coloured.
Current1002 native appearance acceptance pending; right-region fault still separate.

## .1001 recurrence — blank Facegroups VIEW and right-region gizmo loss — 28 October 2026

User previously PASSed1001, now reports Facegroups VIEW blank and gizmo disappears
on right, without former bottom-right ground tonal line. Reopen native visibility
gate; retain1000 feature acceptance and1001 functional/UV-specific PASS only.
Screenshot0BC723EC-C3F4-4F53-BFD5-EA081926119F.png visibly confirms1001, Facegroups
colours, Edge mode, full top-right toolbar and empty open VIEW frame. Gizmo is
visible near centre in this screenshot; disappearance at right is user-observed,
not captured as a clipped gizmo here. No new debug report supplied.

Source explanation:999 retired screen-wide DOM multiply vignette; render-modes
shows Studio floor/lights/shadows ONLY in Studio, not Facegroups. Thus absence of
old ground line in Facegroups is not proof of recovery and cannot reliably signal
UI health.1001 only removed UV workspace isolation/containment; VIEW and gizmo
runtime unchanged. Neither finding proves root cause of blank menu/gizmo loss.

No new runtime build or speculative CSS repair in this evidence update. Current
release1001. Prioritize this recurrence before implementing requested Fill Face /
Fill Facegroup; that request remains active and unshipped. Next useful device
comparison: close VIEW, move same visible gizmo across right region, then compare
Studio versus Facegroups without reload/app-switch/recovery. Do not demand another
identical hidden-gizmo dump or treat healthy DOM/hits as pixel proof.

## .1001 — UV Editor plain composition; .1000 feature PASS — 27 October 2026

User explicitly PASSes .1000 features, but reports right-side loss after entering
UV Editor. Protect .1000 UV validation/Studio handoff/Facegroup unwrap behavior;
do not interpret feature PASS as native visibility acceptance.

IMG_8342.png shows editor chrome cut off near screen x1024 CSS (image x2048),
including partial Checker label, right editor surface and top-right toolbar.
Underlying 3D floor remains visible at right. Report 09:41:45Z: uv-tools session,
uvchecker/Object, workspace visible at8/68/1350/793 under app; toolbar bounds/hits
healthy, VIEW closed/hidden, atmosphere absent, gizmo intentionally hidden.
Canvas2732x1652/DPR2. No evidence of missing DOM, stale release or UV topology loss.
Hide3D button clicks in supplied log do not establish an observed diagnostic result.

Source audit found UV entry still reintroduced old .952 isolation on viewport and
workspace, plus isolation/paint containment on UV canvas wrapper. This survived .999's
plain startup baseline. Remove those CSS declarations and active :has viewport rule
ONLY in original uv-workspace. Retain sibling root, z9 under header10, fixed insets,
scrolling, overflow clipping, original controls/canvas identity, sizing and gestures.
Mesh Health changes child cache key only; shell parent/recovery keys1001 reviewed.
No renderer, model/history/UV/paint algorithms, main999/styles999, Multi1.0 or frozen
changes. This closes a verified baseline mismatch, NOT proven WebKit root cause or
permanent right-region repair. Native visibility gate stays OPEN until device feedback.

Existing .952 CSS contract now protects plain UV composition, retaining all original
header/exit/geometry/scroll bounds and lifecycle/navigation/history assertions.
Validation/publication results: docs/publication-1001.md. Standing push/publish
approval applies. Next prioritize native UV-entry result before further rendering
changes; do not repeat blur/vignette/closed-menu hypotheses already disproved.

DEVICE1001: fresh load -> UV Editor, inspect full right border/Checker/Image/top
buttons; Back to3D and reopen several times without app-switch/recovery. Pan/pinch,
select/Pencil-move an island, UndoRedo. Back to3D -> VIEW Studio/Facegroups -> UV
Editor; inspect right side again. .1000 accepted workflow stays protected.

## .1000 — UV Paint handoff and Facegroups → UV Seams — 27 October 2026

User says “PASS 999 so far”. Record PROVISIONAL .999 PASS and protect the exact
main/styles/retired-atmosphere startup baseline. This is not an unlimited native
visibility acceptance. User explicitly requests the next UV/Facegroups workflow.

UV PAINT now uses the existing paintTargetKey validator before entering Paint.
Missing/stale/incompatible UVs open the ORIGINAL UV session through __boxlabUVTools,
with “Valid UVs required for UV Paint” at the TOP. No UV/paint/history is authored
by the redirect. Valid targets in Facegroups view switch through the existing Studio
button, stopping the original Facegroup stroke/dock owners, before Paint opens.
Finished UV-tools sessions hand off directly to bottom UV PAINT; busy unwraps require
Finish/Cancel first. Existing other-tool protections remain intact.

UV menu adds “Facegroups → UV Seams”, orbitable orange boundary preview, explicit
“Confirm UV Unwrap”, elapsed timer and Cancel. Preview has no history or UV edits,
no raw pointer consumer and no control disabling. Connected equal-name regions form
charts, including an unassigned region; disconnected regions form separate islands.
Native mesh boundary and differing-group edges delimit patches. Original geometry,
groups, names, palette and selection are retained. Planar patches keep exact shapes;
curved disk patches use bounded positive-weight harmonic flattening with periodic
frame yields. Original UV preview triangulation validates every flattened face;
original density, packing, native UV commit, project transport and ONE history
checkpoint remain authoritative. Completion selects existing UV Checker and keeps
orange patch boundaries visible in 3D while the UV session stays open. Closing,
changing target, entering UV Editor or cancelling releases the owned seam overlay.

Honest limits: 4096 faces / 20,000 corners; plain independent unlocked Base mesh,
SubD/Mirror off, no stored paint. Closed groups, holes/handles, pinches, inconsistent
winding, non-manifold edges, solver failure/work overflow refuse without mutation
and ask for additional Facegroup boundaries. Never silently insert cuts within a
group. Curved patches can stretch; existing flat atlas remains available.

Testing: new UV projection/packing/curved chart/resource/SaveOpen checks; real Paint
entry and UV session handoff; timed confirm/cancel/target-change and overlay cleanup.
Repaired old test harnesses for original Sweep UV-release hook and dynamically loaded
Facegroup dock cache owner; no Sweep or dock runtime edits. Final full-suite and live
publication results: docs/publication-1000.md. No native iPad feature PASS inferred.
Standing push/publish authorization continues. .996 File and .994 palette protected.

DEVICE1000: (1) no-UV object → UV PAINT → original UV menu + top reminder;
(2) valid UV object in Facegroups → UV PAINT → Studio + paint;
(3) UV → Facegroups → UV Seams → orbit/check → Confirm UV Unwrap → timer → checker
and orange boundaries; (4) Undo/Redo and Save/Open retain UVs/groups; Cancel creates
no UV/history edits. Also check .999 initial/right viewport remains healthy.
Current build .1000; feature acceptance pending device test.

## .999 — rebuild initial viewport baseline; .998 FAIL — 27 October 2026

User explicitly FAILs .998: right-side viewport patch exists immediately after
refresh, VIEW initially works, then selecting Facegroups leaves it blank. Screenshot
715C468D-4F44-4AF8-8E86-5F1B083F9DFC.png shows the bottom/right tonal boundary before
VIEW opens. Do not repeat menu-only frame/scroller changes or infer success from
healthy DOM bounds. .997/.998 are not complete visibility repairs.

Rebuild the existing initial presentation path: remove .967 CSS paint containment,
canvas/wrapper/header isolation and opacity-layer requests; retain original z-order.
Retire the full-viewport HTML multiply vignette and its mode opacity animation;
existing Studio WebGL lights, ground and shadows remain authoritative. The original
main renderer now uses one atomic setDrawingBufferSize for actual dimensions/DPR
changes, without initial setPixelRatio followed by size reset, and does not rewrite
canvas backing dimensions on same-size startup/visibility/session callbacks.
No second renderer, canvas recreation, forced hide/show or refresh loop. No menu,
Facegroups modelling/colour, geometry, history, gesture or frozen Multi changes.
The vignette is intentionally removed: a slightly less dark edge is expected.

Validation: 20 focused startup/sizing/composition/VIEW/release checks PASS; syntax
and whitespace clean. Broader and publication results: docs/publication-999.md.
No native pixel proof is claimed. .999 is a baseline retest, not an accepted fix.
Keep feature work paused until initial refresh and Facegroups visibility are stable.
Standing user authorization to commit/push/publish remains in force.

DEVICE999, in order: refresh and inspect bottom/right BEFORE opening VIEW; open
Studio VIEW; select Facegroups, scroll and reopen VIEW; return Studio; select/move
near the right edge and inspect gizmo; verify orbit/pan/pinch and Undo/Redo. Report
which earliest stage fails. Current build .999; readiness = device retest pending.

## .998 — Facegroups transition repair, native acceptance pending — 27 October 2026

User clarified: VIEW works in Studio, then becomes empty when Facegroups is selected.
.997 is partial Studio success, not overall VIEW acceptance. Facegroups adds enough
content to overflow the menu (reported scrollHeight 980 versus clientHeight 810).
.998 separates the fixed external frame from a bounded normal-flow inner scroller,
retaining original controls, IDs, delegation, native open owner and Clean View section.
The fixed frame no longer owns touch overflow. Inner scroll position survives closing.
The right-side gizmo patch remains OPEN; no visible-gizmo capture proves its cause.
Protected: accepted .996 File menu and .994 palette, original Multi and gestures.
Validation: focused VIEW/layout/release/facegroup/File tests; native device test still
required: open Studio VIEW, switch Facegroups, scroll to bottom, close/reopen, return
Studio, and inspect right-side gizmo. Standing commit/push/publication authorization
continues; no repeat approval needed. Current build .998, ready for device retest only.

# BoxLab AI Handoff — .997 Studio VIEW partial success; Facegroups transition fails

## .997 initial Studio success; Facegroups transition remains OPEN — 27 October 2026

User: “View works great - there is still a patch on the right that's hiding the
gizmo contents.” This initial Studio success was subsequently superseded by the
Facegroups failure and explicit .998 FAIL. Do not infer
broad right-region/gizmo acceptance. Keep996 File menu PASS and994 acceptance.

New997 report08:04:53.110Z: Studio/Face, viewport1366x886,DPR2,canvas2732x1652,
controls enabled, no tool session/texture Paint, canvasProbehiddenfalse. Final VIEW
closed, external #viewModesPanel parentapp/hidden/displaynone/zero bounds, so no
retained closed VIEW rectangle is established at capture. totalGizmo explicitly
hidden/displaynone/zero bounds too: this report does NOT capture a visible partly
clipped gizmo. Do not treat that intentional hidden state as spatial clipping proof.
Studio atmosphere is active, opacity1/multiply, but this alone does not prove it
causes the patch (older reports included non-Studio/opacity0 failures). Healthy
right-toolbar layout/hits remain non-pixel evidence.

Toggle-time records at29629/43262/44313 show openTRUE with panelhiddenTRUE; closes
42140/43804/44827 show previous visible panel bounds. Debug observes toggle at window
capture, while surface visibility is mirrored by MutationObserver. These transition
samples can precede the visibility update; they are not by themselves persistent
VIEW failure evidence. User initially confirmed Studio VIEW; Facegroups still failed.
Retain existing control identity; if future reporting work is needed, sample settled state rather
than claiming these transition records show a remaining visible closed panel.

Source audit: Total Gizmo root remains original196px viewport child, translated to
selection; its primary SVG intentionally clips to its own bounds while shortcut SVGs
remain overflowvisible. No specific wrong screen-fixed clip rect or covering DOM node
was established. Do not remove protected SVG clipping or move gizmo parent/coordinates
speculatively. No code/build change from this update. Runtime remains997.

Next useful native evidence: screenshot while gizmo is VISIBLE and crossing patch,
so arrows/rings versus radial labels/buttons and fixed patch boundary can be compared.
Quick Studio→Solid→Studio comparison may separate Studio presentation dependence;
it is a diagnostic comparison, not a guaranteed recovery or engine diagnosis.
No need for another identical dump with gizmo hidden. Preserve original navigation,
selection/history and accepted VIEW owner until evidence supports a narrow repair.

## .997 — external original VIEW surface; .996 user PASS — 27 October 2026

User996 PASS protects arranged File menu, original actions and spacing. User now
identifies affected surface precisely: VIEW outer frame toggles but its contents
never draw. Report996 at07:41:06Z shows open43289/47255, closed45303/54977. Open
panel998/66/360/811.984,scrollHeight980/clientHeight810; actual saturation/lightness/
reset controls have normal layout bounds. Closed displaynone/zero bounds works.
This is drawn-content failure, not proof of missing nodes or a failed native toggle.
Group-list null optionCount/index is expected DIV list; hidden gizmo in this capture
is not evidence of gizmo painting failure. Do not request another identical report.

User adds a useful chronology clue: current right VIEW trouble seemed to start when
Facegroup items were added. Facegroup controls grow VIEW from earlier Studio754px
content to980px and activate overflow at810px. That points to the fixed scrolling
surface inside native details as a plausible trigger; it is NOT engine/root-cause
proof and does not rewrite older966+ right-region reports as all starting at984.

Existing VIEW panel is a fixed overflowing direct child of native <details>, whose
browser-disclosed contents have a separate visibility/painting lifecycle. New small
view-menu-surface moves that SAME panel ONCE under #app, outside native disclosure
and header clipping/stacking ancestry. Original native #viewModes details.open is
STILL sole open state. One attribute-filtered MutationObserver mirrors current open
into explicit panel.hidden and summary aria-expanded/controls. No duplicate toggle,
open boolean, new raw-pointer owner, second popup/content copy or automatic repaint.
Closed external panel is displaynone/zero-layout from early shell stylesheet onward.
Existing fixed position/width/max-height/scroll/touch styles remain; scroll offset
restores on reopening. Same DOM IDs/values/listeners remain. Rehydration detects
external panel rather than recreating contents. Keyboard Tab/ArrowDown from open
summary enters panel; ShiftTab returns, Escape closes native owner/returns focus.

Original view-modes click/pointerup delegation now binds original external panel;
existing synthesized-click suppression retained. Outside-close accepts BOTH trigger
and panel; active-view highlighting searches stable panel ID. Clean View uses new
ID with legacy fallback, preserving original overlay owner. UI Debug samples new
#viewModesPanel and parentId, retaining existing controls/mode/scroll/toggle evidence.
No canvas/renderer/atmosphere/Paint/UV/facegroup/geometry/history/Multi1.0 changes.
File996 stylesheet and functional owners unchanged. This is a targeted structural
repair requiring native feedback, NOT a proven permanent WebKit/root-cause repair.

Reviewed cache closure: view-modes→new surface997; Clean View→Face workflow→drawer
997; debug/early toolbar/shell/recovery997. Drawer also aligns its stale project-
installer child key938 to accepted shell996, avoiding competing cached installer
versions; no new project installer code. Existing old internal stamps retained.

Final93 focused PASS/0FAIL/0skip (~0.75s):7 new surface identity/observer/idempotence/
coalesced state/scroll/inside-outside activation/Pencil suppression/keyboard tests,
original startup toolbar/FrameAll/menu/Clean View/Facegroup/brush/dock/File/debug/
display/release contracts. JS syntax and diff clean. View scroll test parser now
selects its two max-height-bearing base/media rules instead of also counting990's
closed descendant-display selector; all height/overflow assertions retained, and
997 has explicit closed-surface coverage. No CSS/rendered/native/full-suite proof
claimed from controlled DOM tests. Later hosted status and exact publication/live
proof recorded in docs/publication-997.md; consult before describing delivery.

DEVICE997: fresh997 open VIEW: directions/looks/controls must visibly draw, not only
frame. Compare Studio and Facegroups (overflow case); scroll to bottom, toggle looks
and reopen with finger/Pencil. Close VIEW via trigger/outside tap; open File and
return. Face radial FACEGROUP still opens original left dock. Confirm without app-
switch/Refresh display workaround. .996 PASS is protected;995 acceptance not inferred.
Current VIEW pixel acceptance remains pending; broader historical right-region issue
stays OPEN until native feedback. Next assess997 iPad result before more rendering
changes or facegroup-seam UV/material work. Standing push/publish approval applies.

## .996 — File menu arrangement from user image — 27 October 2026

User requests File menu order/format from attached IMG_8339.png. Audited current
main44db0b9f/runtime995, existing shell/File/export/project/debug installers and
viewport-contained menu styles. No995 PASS inferred;994 PASS remains protected.

File menu now has four semantic sections in requested order: original Open .boxlab
from Files and Save .boxlab; Import (Editable/Reference, split groups, import);
Export (filename, Format OBJ/GLB, Geometry Base/SubD, Export/Save, NOMAD); utilities
(Home Screen, Reset, UI Debug, Refresh display, Check project snapshot). Shell
supplies named slots; original project/debug installers append SAME original buttons,
inputs/status nodes/listeners there with existing-host fallbacks. No cloning, second
menu/handler, observers, keyboard/tab-order CSS tricks or new save/export owners.
Original Quick OBJ and Lab link nodes remain hidden for legacy owners; duplicate
Quick OBJ/Lab entry is omitted from visible requested menu.

Scoped file-menu.css gives consistent section rules/gaps/uppercase headings,320px
viewport-bounded width,36px action targets,32px segmented controls, aligned filename
field and readable12px text. Max-height tracks original topbar/safe area; vertical
scroll/touch-pan/overscroll containment remain. Hidden attributes honored; empty
slots/status do not leave gaps. No new blur/filter/transform/contain/compositor hint.
Other UI styles unchanged. This does not repair recurring right-region rendering.

Runtime changes only shell/layout stylesheet and original object-management/debug
installer destinations. Project codec/history/save/open/geometry/selection, export/
NOM/paint/UV/995 Facegroup/993 Exact/Multi1.0/frozen unchanged. Reviewed996 shell/new
CSS/project-installer/debug/recovery pins and asset hashes; internal stamps retained.
All original File action/input IDs retained once. HTML sections/order/unique IDs
checked. Existing50 menu input/config/name/layout/toolbar/project Open/GLB/paint/
display-refresh/release checks PASS/0FAIL/0skip (~1.12s); JS syntax/diff clean. No
new cosmetic tests or full-suite/native rendered proof claimed. Publication commit/
tree/live evidence is recorded in docs/publication-996.md before completion.

DEVICE996: File shows Open/Save first, then Import/Export/utilities as image; spacing,
filename/segmented controls readable. Scroll to bottom in landscape and portrait.
Save/Open a test .boxlab; import/export and NOMAD original actions; Refresh display
still available. Do not reset a working model to test styling. Right-menu rendering
remains OPEN;995 Facegroup device acceptance still pending. Standing publication
approval retained. Next follow996 menu/iPad spacing and995 tool feedback.

## .995 — FACEGROUP Face radial and ADD+; .994 user PASS — 27 October 2026

User explicitly PASSes994; protect native NOM distinct group colours and993 Exact
Extrude/Inset capture/Done/UndoRedo repair. User asks Face radial FACEGROUP with
linework cube/red-green-yellow faces, automatic Facegroups look, original left list,
and ADD+ numbered new groups. Existing dock/stroke/authoring/palette remain owners.

Face radial now has24 tools. FACEGROUP reuses original #facegroupOpenPaint target
for inventory but launches original dock SEMANTICALLY (no hidden VIEW button click).
It selects original Facegroups look, closes VIEW and opens same left dock/name/list/
Paint/Erase/selected-face nodes. Original authoring editable-target gate is shared
with Assign, not copied; locked/reference/linked/live-modifier/tool-session/active-
drag targets refuse. Done stops brush, parks controls and emits original Face hub
completion once; another radial tool or mode/session change closes the dock.

All23 pre-existing Face targets, labels, icons, angles/radii and cross-mode shared
placements remain EXACTLY unchanged. FACEGROUP fits between original rings at330°/
r168 with74x60 target and original32px icon/small title format. Three SVG cube faces
red/green/yellow with light linework. New button has no bounds overlap with any old
button. A16-sector outer reflow was considered but rejected because it displaced
shared cross-mode slots; not shipped. No unrelated icon reskin or pointer owner.

ADD+ picks unique Group N, incrementing past current/existing/draft numbers; adds
safe colour/name row and arms original Paint. Does NOT immediately reassign current
selection or create history. Empty groups are UI drafts scoped by actual object
identity in WeakMap, surviving dock close/reopen/object switches in this session.
They are saved/exported ONLY after painting or Assign selected through existing
faceGroups metadata. UI explicitly says paint/assign to save; no new project schema.
Reload/project replacement drops unused drafts. Assigned groups retain original
palette; drafts preview subsequent spaced colours via SAME palette helper. Painting
out of draft order refreshes swatches to actual mesh-order colours (not fixed
user-chosen group colours). Palette/reseed controls remain in VIEW. Safe names and
integer-limit numbering tested; no HTML insertion/model/UV/material/paint changes.

Validation165 targeted PASS/0FAIL/0skip (~1.7s), including8 new draft/real-control/
semantic radial/real dock Done tests, all existing Facegroup data/palette/brush/
eraser/authoring/selector/dock, radial modes/shared positions, accepted994 Exact/
NOM, and reviewed release contracts. All24 embedded Face SVGs parse; syntax and
diff clean. Existing709 Face count23→24 is sole radial contract expansion; original
outer15×24° and shared Edge/Vertex slots stay protected. Picker/dock fixtures adapted
to the original shared open owner and draft adapter without dropping source/selection/
refusal checks. No full-suite/rendered-browser/native iPad proof claimed.

Changed runtime: original render-modes, small drafts helper, original list and shared
editable-authoring gate; stroke changes import pin ONLY. Total Gizmo changes one
button/availability/semantic launch/completion. Reviewed shell/render/stroke/author/
list/drafts/gizmo/icon/recovery995 cache closure. Facegroup palette992 and native NOM994,
993 Exact, main/Multi1.0/UV/Paint/geometry/frozen bytes unchanged.

Right-hand rendering issue stays OPEN. Reviewed latest992 capture: VIEW native open/
close and explicit zero-sized closed panel work; canvas hide did not restore rightUI;
styles/hit stacks cannot establish visible pixels. This build adds direct LEFT dock
access but DOES NOT claim a compositor/right-menu repair. Retain existing diagnostics
and user File Refresh display; do not repeat proven-insufficient blur/closed-details/
canvas-only explanations or force another identical dump. Further rendering work
requires visible affected region/structural reproduction, not speculative CSS churn.

Current runtime/publication evidence lives in docs/publication-995.md (commit/tree,
Pages/live checks and hosted status); consult it before describing publication.
Standing user push/publish approval remains active; do not ask again.
DEVICE995: Face select→radial FACEGROUP cube; auto Facegroups look + original LEFT
list. ADD+ two new numbered rows/different swatches, paint each/erase; UndoRedo one
step per stroke. Done→radial again; ordinary Face Exact and finger navigation.
SaveOpen painted groups; unused drafts are intentionally not saved. Watch right VIEW
menu separately; if recurrence, screenshot/identify visible area, no forced recreation.
Next follow native995 feedback; facegroup-seam UV/material work remains deferred.

## .994 publication verified — 27 October 2026

Published runtime c5db2e56ad2a71d2590f4172b4efd1e76a9d1151, tree
ad464a29e6750afc119407302aa6ffa9f2a074b8, exactly matches tested/uploaded local
ca297398 tree. All17 changed blobs verified before atomic non-forced main update.
Fetched origin/main confirms runtime commit/tree. Pages40458723639 completed SUCCESS.
All10 fresh live checks byte-match: version.json,index.html,multi-face-direct,
nomad-export-core,nomad-packed-maps,export-as-panel,facegroup-colours-core,Lab loader,
AI_HANDOFF.md and AI_WORKFLOW.md. Seven final release checks pass. Hosted full
Topology40458725555 was in progress when checked; no hosted full-suite PASS claimed.
No runtime changes after focused validation. This publication proof is docs-only.
User standing approval is reaffirmed in THIS chat and AI_WORKFLOW/AI_HANDOFF; no
further publication permission question for BoxLab. Historical LOCAL ONLY/approval
block entries are superseded. Build994 is LIVE and READY FOR TESTING, includes993.
DEVICE994: native NOM six named groups have six distinct colours/correct regions;
textures unchanged. DEVICE993: Face Apply Exact twice, Done, UndoRedo; Inset Exact
and ordinary Pencil drag sanity.992 facegroup list acceptance still pending;991 PASS
protected. Recurring right-region rendering remains OPEN. Next act on device feedback.

## Standing publication approval — reaffirmed 27 October 2026

User explicitly states in this development chat: “Approval is ALWAYS given - write
that into the Handover notes.” This reaffirms standing authorization for BoxLab
commits, pushes directly to main, and GitHub Pages publication, including pending
build994 and its993 Exact repair. Complete validation, commit/push and verify release
markers/live assets without asking for publishing approval again. Authorization is
for BoxLab development; unrelated external actions are outside this scope.
The earlier993/994 approval-block notes below are historical and superseded by this
explicit user confirmation. They are not a continuing requirement to ask again.
If a future automatic review still blocks publication, report its actual reason;
do not misstate the user's standing authorization or bypass a rejection.

Current delivery:994 runtime8096a013 includes native NOM distinct group colours and
993 Face Exact capture repair.191 focused993 checks and139 focused994 checks passed;
these overlapping sets are not a combined distinct test count. Device acceptance is
pending. Intermittent right-region rendering remains OPEN. Publish pending commits,
verify current main and live version/index/direct/export/packed/core/palette assets,
then provide short DEVICE994 and DEVICE993 hands-on checks.

## .994 — distinct native NOM facegroup colours — 27 October 2026

User reports six exported groups arrive in Nomad as near-identical colour pairs.
Audit found native NOM meshPart cycles the donor template's THREE group colours;
six generated groups therefore contain only three unique RGB triples. New test
reproduces3-versus6 before repair. GLB already generates golden-ratio-spaced colours
for new groups and deliberately preserves imported Nomad group colours; unchanged.

Native NOM now reuses existing faceGroupPalette992 for all exported named groups,
using original exported face order/names, default spaced palette and linear RGB.
No new palette algorithm. This is facegroup display metadata, not paint, vertex
colour, material or texture assignment. Group IDs/names/boundaries, welded geometry,
UVs, PBR maps, donor template bytes, source mesh and history remain unchanged. Native
unnamed faces still map to original Main group. Does not promise VIEW custom palette/
reseed fidelity or change preserved GLB colours. Runtime change ONLY native exporter;
packed-map/panel/Lab files change loader pins only to refresh the original graph.
Reviewed994 shell/recovery/panel/packed/core/Lab keys and shared palette992 reference.
Multi1.0/main/accepted992 list/993 Exact/frozen bytes unchanged.

Validation139 focused PASS/0FAIL/0skip (~9.6s): native NOM/UV/colour/normal/emissive/
scalar/packed/displacement/export tests,992 swatch list,993 Exact and release contracts.
Six named cube groups now have six deterministic RGB triples with all pairwise RGB
distances>.2; all six face-to-group IDs and source mesh retained. Existing binary/
texture/group round-trip tests pass. Syntax/diff clean. No native Nomad or full-suite
proof claimed. Intermittent right-region rendering remains OPEN, unrelated to this fix.

Publication explicitly authorized by user27October2026 (standing approval above).
Includes993 Exact repair. Earlier approval block is superseded. Complete publication
and verify remote shell/pins/live bytes before claiming994 is shipped.
DEVICE994 AFTER PUBLICATION: native NOM export of six differently named facegroups;
open Nomad and enable Facegroup display, verify six distinct colours and six correct
regions/names; geometry/texture appearance intact. Retest993 Exact twice/Done/UndoRedo.
If user's actual export was GLB or OBJ, ask for format/file; native donor-cycle defect
is confirmed, but do not claim it diagnoses every format's similar-colour behavior.

## .993 — Face Apply Exact native-pointer capture repair — 27 October 2026

User reports Apply Extrude Exact does not work and traps the user in Extrude.
Audited current main5967db29/build992, original Face popup/precision/direct controller,
Pencil gate and Through fallback. No new geometry, history or gesture owner needed.
Confirmed regression: numeric Exact dispatches reserved synthetic pointer9876, but
original pointerdown AND beginDirectDrag call native setPointerCapture for it. Browsers
reject this nonexistent native pointer with NotFoundError. EventTarget reports handler
exceptions and continues dispatch; begin had already set drag, leaving pending press
alive too. Pointerup clears pending press first, leaving drag set; popup then disables
Exact/input/Done indefinitely. Earlier tests used a no-op capture stub and missed it.

Only runtime change: original multi-face-direct capture helper skips reserved numeric
pointer9876 at all three existing capture sites. Physical contacts retain native capture,
original window-capture completion, deliberate-drag threshold, selection, inference,
geometry/topology/refusal/Through safety and history. Exact still runs original
controller and semantic commit acknowledgement; no new numeric modelling kernel.
Popup and precision code unchanged. Shell/direct/recovery keys993 reviewed; no dynamic
child changes. Protected Multi1.0, main, accepted icons/Facegroup/Paint/UV/frozen unchanged.

Test helper now optionally models browser capture rejection and EventTarget exception
continuation; default fixtures still throw unexpected listener failures. Before runtime
repair, new tests reproduced false Exact success result and stranded dragging state.
After repair: repeated Extrude/Inset Exact, safe refusal then valid retry, no synthetic
capture/no listener errors/no pending drag, actual popup Apply/Done lifecycle, one history
step per success and UndoRedo pass. Physical capture/commit/cancel retained. Final191
focused PASS/0FAIL/0skip (~5.2s), including original Face/repeat/popup/camera/Through/
negative-extrude/release tests; syntax/diff checks pass. No full-suite or native proof claimed.

Separate992 rendering recurrence at05:39:15Z: user observed rightUI missing with canvas
hidden at47438, then restored canvas50523. Native VIEW open34532 had bounds998/66/360/
811.984 and980px scroll content; closed panel is displaynone/zero bounds. Toolbar layout/
hits healthy; gizmo present196x196 at752.75/443.234. Studio overlay opacity0. Group-list
optionCount/selectedIndex null is expected for992 DIV list, not a native-select failure.
No actual screenshot/affected region identified in this report; do not infer a new
rendering cause or guaranteed Hide3D recovery. Intermittent right-region visibility
remains OPEN; no rendering changes in993.992 list device acceptance still pending;
991 PASS retained. Facegroup-seam UV/material work remains future, not shipped.

DEVICE993: confirm993; select cube face, Extrude, enter0.2 (or convenient model units),
Apply Exact twice; both operations commit and Done exits. UndoRedo each step. Reopen
and try a valid negative recess; a refused value must still allow Done and later retry.
Ordinary Pencil drag then Done; Inset Exact sanity check. Watch existing right-region
fault separately. Next obtain device Exact/exit feedback before feature expansion.


### .993 publication status

Runtime/tested local commit b9fed522f95ae61fe82d58f912706acca194f8db, tree
bd178a99b8bac3b0a4947e070cde16edcf84aed8. All191 focused tests pass. Push was
blocked twice by automatic approval review. Live992/main5967db29 remains the last
verified publication; do not describe993 as shipped or ask for device993 tests yet.
Review rejected standing authorization in retrieved AI_WORKFLOW.md as insufficient
end-user authorization in this transcript. Await explicit user confirmation to push
and publish993 to main; do not bypass rejection with connector or alternate transport.
After approval push pending local commits, fetch main, verify release/pins and live
bytes, then give DEVICE993 checks. No runtime edits after validation.

## .992 — facegroup colour/name list; .991 user PASS — 27 October 2026

User confirms991 paint controls work great after refresh and explicitly PASS991.
Protect compact left dock, original controls, persistent Paint/Erase, Done and stroke
history/navigation. Screenshot D8EC492A shows right VIEW border/background with
blank interior before refresh; keep intermittent rendering gate OPEN independently.

992 replaces Existing group native dropdown with a bounded200px layer-style list:
one tap target per named group, colour swatch + safe text name, selected-row highlight.
Name field still creates new groups; choosing a row reuses original input and arms
original Paint mode. Rows are presentation only, no mesh/history/material mutation.
Shared faceGroupPalette exposes EXACT existing viewport mesh-order/golden-ratio
colour map; both renderer and list use it. Palette/reseed/lightness/saturation update
swatches, original rendering algorithm unchanged. Rows keep node/focus identity on
selection/colour refresh; group membership rebuilds layout only when changed.
Refresh current mesh on open, name/edit/selection, palette changes and queued original
body rebuilds (stroke commit, active object switch, UndoRedo); no polling/new pointer
owner. Names are textContent, never HTML. Empty list explains name + paint workflow.
Legacy988 picker tests migrate to new list adapter preserving current-mesh/name/no
mutation coverage; new renderer tests cover selection/identity/empty/text safety,
original brush callback and swatch-to-render-attribute parity across all4 palettes.
Stroke987/authoring985/dock991/UV/Paint/main/Multi1.0 and990 VIEW rule unchanged.
Validation:93 targeted PASS/0FAIL/0skip; syntax and diff checks pass. Reviewed
changed render/core/new-list and shell/recovery cache keys; no full-suite/native
rendering proof claimed. The prior985 safe-text assertion now targets list labels
instead of native option implementation.992 awaits iPad list acceptance.

Future user goal: Facegroup boundaries define UV island seams, then group-targeted
image/PBR assignment. Audit original UV atlas/seam/stitch and paint mask/material
owners first. First likely route shared atlas with per-group masks/baking; separate
material slots require renderer/save/OBJ/GLB/NOM audit. This build DOES NOT implement
unwrap-by-groups or per-group materials, and must not imply they exist. Same-name
disconnected face patches may yield multiple islands; geometry stays welded.

DEVICE992: open Facegroups paint dock; paint2+ group names, inspect swatch/name rows.
Tap rows and paint/erase; selected name/highlight and UndoRedo refresh list. Adjust
VIEW palette/reseed and reopen dock: swatches follow viewport base colours (lighting
can shade model). Long names/many groups stay compact; Done/finger navigation.


## .991 right-region recurrence — 27 October 2026, 04:01:19Z

User explicitly reports right-hand issue AGAIN on991. Do not treat990 functional
PASS as permanent rendering acceptance; retain closed-panel lifecycle protection
while reopening broad visibility gate.991 dock UX has NOT received user PASS.
Supplied report: Facegroups/Face, no active stroke/session/texture Paint; canvas
visible2732x1652, viewport1366x886/DPR2. Studio overlay opacity0. VIEW native
toggle evidence at28391/29205/30086/31107 shows open true/false/true/false. Open
panel rect998/66/360/811.984, scrollHeight980/clientHeight810; closed displaynone
and zero rect. Thus native input and990 closed-surface removal work, but do NOT
eliminate user's visual loss. Do not repeat native-toggle failure or retained closed
VIEW panel as explanation for this capture. Transparent Studio layer remains in
DOM; opacity0 weakens visible-vignette explanation without proving engine cause.
Controls/DOM/hits healthy is not pixel evidence. Gizmo explicitly hidden here.

In991 authoring nodes are parked in hidden home until Open facegroup paint controls.
Their zero bounds even while VIEW open are EXPECTED; palette appearance controls
remain in VIEW. Debug's groupPicker optionCount1 can simply mean empty named-group
list plus placeholder. Do not infer selector regression or missing authoring nodes.
Current debug does not sample new dock root. Source/UX991 remains pending device
acceptance. Runtime remains991; no speculative rendering changes in this update.
Live version/index/render-modes/dock byte-match verified;91 focused tests were
validated before publication. Next test new left dock and compare its visibility
with affected right region if recurrence persists; no repeated Hide3D/toggle dumps
needed. Root cause remains unconfirmed.

## .991 — compact left facegroup paint dock; .990 user PASS — 27 October 2026

User PASS990 protects explicit closed VIEW surface and original open/scroll/picker
behavior; continue watching intermittent rendering rather than claiming engine root
cause. User asks better facegroup painting UI/UX. Audit accepted authoring/stroke/
VIEW/session/position owners on baseline990. Existing controls lived inside VIEW
and stopped brush whenever revisited, requiring repeated menu cycling.

VIEW > Facegroups now offers Open facegroup paint controls. Opens compact290px
left dock8px from viewport top/left using ORIGINAL compact panel position helper;
paints default current group and invokes ORIGINAL Face mode button if needed.
Existing name input/native Existing group picker, Paint/Erase and selected-face
commands are SAME DOM nodes reparented from hidden home in VIEW, not cloned/proxied.
Palette/colour appearance stays in VIEW. Name and Existing group sit above two
clear pressed Paint/Erase mode buttons; advanced Assign/Clear/Use selected commands
collapse under Selected faces. Done is always at dock header; stops brush and parks
original controls back in hidden home, dock displaynone. Facegroups look remains
so user can inspect painted groups. No need to reopen VIEW between strokes/tools.

Paint/Erase now persistent radio-style choices; Done exits. Existing group choice
or completed name edit arms chosen named paint while dock open; typing pauses old
brush until change/commit. Use selected group name also rearms named Paint in dock.
Picker refreshes on focus and existing VIEW/assignment routes. Original stroke-on-
lift, unique-face staging, one-step history/cancel/resource owners unchanged. No
new raw-pointer/paint/history owner or UV requirement. Shared placement helper used
compact with explicit Paint-left exception; no new filter/contain/layer/repaint hint.
Dock closes on render-look change, non-Face mode click (read-only capture), or start
of another original tool session. Opening refuses a current session rather than
abandoning its preview. Scene/selection/history unaffected by dock close.

Runtime changes only original render UI and small reparenting dock helper; original
stroke/gate/geometry/UV/main/Multi/990 VIEW implementations byte-unchanged. Reviewed
render/new-child/recovery991 pins and hashes. Picker test now queries document IDs
for original controls after relocation, preserving its choice/input assertions.
91 targeted PASS/0FAIL/0skip: new actual dock lifecycle/value/listener identity over
12 reopen cycles, Done/unavailable parent, actual command routing/persistent modes/
active-tool refusal; retained picker/stroke/eraser/metadata, native selection/Pencil/
Lasso/picking,toolbar/project/UV/release. Syntax/diff checks pass. No native/rendered/
full-suite proof claimed. Native dock spacing and typing/dropdown usability pending.

DEVICE991: VIEW Facegroups > Open facegroup paint controls; verify left dock and
automatic Face mode, close VIEW. Select group or type a name, Pencil stroke/lift;
Paint/Erase without reopening VIEW. Selected faces advanced commands; UndoRedo.
Done hides dock/stops brush, fingers navigate; reopen retains name; Save/Open.
Next native UX feedback before extra cursor/radius/live colour feedback.

## .990 — explicit closed VIEW surface removal — 27 October 2026

User /nextbuild after two989 captures. At00:58:35Z canvasProbehiddenTRUE and two
subjective rightUI:missing observations; at00:58:50Z canvas restored/hiddenFALSE.
Both Studio/Face, no brush/session/UV workspace, native VIEW openFALSE, yet fixed
panel rect982/114.5/360/756, scrollHeight/clientHeight754. No VIEW down/toggle in
recorded interval: these do not diagnose an attempted open panel. Hiding3D no longer
restored UI in this recurrence; do not repeat old canvas-only recovery guarantee.
Computed layout/healthy hits are not proof of drawn pixels or engine root cause.

Audit original view-modes: fixed overflowing panel relies entirely on native
closed-details content suppression; no explicit closed display rule. Add scoped
#viewModes:not([open]) > .viewport-menu-panel {display:none!important} in original
early toolbar stylesheet AND original view-modes style fallback. Thus closed VIEW
has zero panel layout/scrolling surface before hydration and after all native or
programmatic closes. Opening removes ONLY this closed-state rule and uses original
fixed panel/scroll/settings. Native details.open remains sole state owner; original
nodes/listeners/control identity preserved. No JS toggle, reparent, extra menu, timer,
refresh/blink, renderer/CSS-blend change or raw-pointer owner.

This is a narrow closed-surface lifecycle hardening, NOT proof the nonzero closed
box caused every right-region fault, or a guaranteed permanent compositor repair.
Open-panel clipping/whole viewport rendering gate remains OPEN until native feedback.
989 diagnostics retained. Only early toolbar CSS and original VIEW style function
change; reviewed shell/VIEW/CSS/recovery990 pins/hashes. All geometry/brush/UV/Multi
implementations unchanged. No989 PASS inferred from debug reports.988 acceptance
retained.32 focused PASS/0FAIL/0skip: original startup toolbar/hydration/action
identity, release, report/probe/recovery and984–988 authorship/stroke/selector.
Syntax/diff pass; no native/rendered/full-suite proof claimed.
DEVICE990: fresh reload, VIEW open/close several times; scroll and group picker.
Closed VIEW debug panel rect should be zero/displaynone; open must show original
settings. Watch right toolbar/footer/gizmo if visible, without forced reproduction.
If recurrence, existing989 report plus visible symptom; no repeated hide/show needed.
Next actual990 native feedback before speculative layer changes.

## .989 — VIEW open/panel/scroll evidence; .988 user PASS — 27 October 2026

User PASS988 protects real Existing group dropdown, assignment reuse and existing
name/stroke/eraser workflows; functional acceptance does not close recurring VIEW
rendering issue. Latest988 dump00:41:42Z proves Pencil down/up/click reaches VIEW
summary without preventDefault, with same healthy1366x886/DPR2 layout and no UV
top layer. It omits native details.open, panel rect/scroll and mode, so cannot tell
closed menu from an open but unpainted panel. Do not request another identical dump
or claim engine cause; same existing opt-in debug owner gains missing evidence.

Snapshot now includes viewMenu: native open state (null if missing), actual active
render button, selection mode, facegroup stroke armed/contact/assign-or-erase,
group-picker option count/index/disabled (not group names), VIEW panel and selected
facegroup-control bounds/visibility/overflow/scrollTop/scrollHeight/clientHeight,
plus Studio overlay style including mixBlendMode. Existing control/DOM evidence
retained. Native toggle captures final open state; panel scroll captures its current
position. Both passive window-capture observers measure ONLY when debug enabled,
append to existing bounded100-event buffer, never consume input, focus/open/scroll
menus or invoke refresh. No polling, new popup or automatic repaint.

Changed runtime ONLY gesture-debug; original source debug/recovery989 keys and
release markers/reviewed hash. All rendering/CSS/VIEW/native selector/brush/history/
modelling/Multi implementations unchanged. This is DIAGNOSTIC, not a rendering fix.
29 focused checks PASS/0FAIL/0skip: new actual whole-debug report/observer tests
(open/closed/missing, geometry/scroll, modes/picker, read-only/debug-off refusal),
original probe/recovery/debug/release and984–988 authoring/stroke/selector tests.
Syntax/diff checks pass; no native/full-suite or permanent repair proof claimed.

DEVICE989: normal VIEW and Existing group remain accepted. If menu disappears or
blanks, File > UI Debug > try VIEW once > Capture/Copy before Refresh display or
app-switch. New viewMenu.open and panel nodes now separate native state from paint.
Try scroll inside panel if possible, capture again only if changed. If fault does
not recur, no forced reproduction required. Next native evidence; feature trajectory
can resume after feedback while retaining this open rendering gate.

## .988 — explicit existing-group selector; .987 rendering recurrence — 27 October 2026

User reports entire VIEW menu temporarily vanished (not reproducible now), following
987 lower-right blank area/report and screenshot. No987 PASS inferred. Protect986
strokes and985/984 accepted workflows; rendering issue OPEN. Evidence summarized
in docs/ui-right-region-987.md, including limits of healthy DOM/hits and hidden
gizmo in this specific capture. Do not claim Studio-only cause or UI repair.

Independent actionable user failure: group list DOES NOT OPEN. Audit original
985 name input+datalist: name suggestions are not an explicit dropdown. Replace
with separate native Existing group select (same names from authoritative live
mesh) and keep original editable Group input for new names. No custom popup or new
pointer owner. Native select options have safe value/textContent, unique sorted
names and empty-state prompt. Refresh on VIEW toggle, Facegroups UI sync and after
assignment/clear, retaining current name when it exists. Choice copies name into
original input and dispatches its accepted input event, stopping previous armed
strokes/eraser; no mesh/selection/history change until actual assignment/stroke.
This is a group-selector fix, not a viewport/compositor repair.

Changed functionality ONLY render-modes UI; reviewed render/recovery988 pins and
release markers/hashes. Gesture/gate/stroke/authoring/UV/geometry/Multi owners
unchanged.88 targeted checks PASS/0FAIL/0skip: new actual picker population/change
callbacks, fresh/empty/unsafe-text cases, plus retained metadata/stroke/eraser,
Pencil/Lasso/picking,toolbar,project,UV and release tests. Syntax/diff checks pass.
Native iPad select opening needs hands-on review; no full-suite/rendered proof claimed.
DEVICE988: Face mode > VIEW Facegroups > Existing group opens real native list;
choose group, select more faces and Assign selected. Type another name to create
group, reopen VIEW and confirm listed; UndoRedo changes assignments only. Retest
erase and Save/Open if convenient. If VIEW blanks again, note scroll behavior and
whether explicit File Refresh display restores; no repeated debug dump required.
Next native selector/eraser feedback; broader rendering diagnosis remains separate.

## .987 — Pencil facegroup eraser; .986 user PASS — 27 October 2026

User PASS986 protects Pencil assignment-on-lift, one-step history, cancellation,
Stop/navigation and group persistence. Add Erase group strokes beside the original
Pencil facegroup strokes button in VIEW > Facegroups. Same controller and SAME
existing gesture owner; explicit null group requests accepted Clear metadata path.
No second brush, pointer handler or history implementation. Eraser stages sampled
visible faces and clears on lift; untouched groups/geometry/UV/resources preserved.
Already-ungrouped strokes are no-ops without history. No typed name needed to erase.

Assign/Erase controls show independent pressed/Stop labels through one shared
sync function. Choosing the other mode cancels pending stroke and arms new mode;
clicking active mode stops. Name edits/pickup and switching render look stop both.
Controller reports clear/assign pending and completion distinctly; null group is
separate from armed state, so Stop cannot accidentally enable erasing. Existing
986 gesture/gate modules byte-unchanged; only stroke controller/render UI plus
reviewed child/render/recovery987 pins, shell markers/hashes change.

86 targeted checks PASS/0FAIL/0skip, including new eraser staging, untouched groups/
geometry, one checkpoint, no-op, cancel/switch/Stop tests; retained actual986
Pencil/selection owner integration, existing Lasso/Pencil/picking,984/985 metadata,
Facegroups/toolbar/project/UV/release tests. Syntax/diff checks pass. No native/full
suite proof claimed. Intermittent rendering/gizmo loss remains OPEN, not repaired.
DEVICE987: group faces, arm Erase group strokes, draw and lift; only sampled faces
become ungrouped. UndoRedo once per stroke; erase ungrouped face adds no Undo. Switch
back to named Pencil strokes; stop and navigate. Save/Open retains groups. Next
follow device eraser acceptance before live feedback/radius work.

## .986 — Pencil facegroup strokes; .985 user PASS — 27 October 2026

User PASS985 protects name reuse/suggestions and984 assignment/clear/UndoRedo/SaveOpen.
VIEW > Facegroups > choose name > Pencil facegroup strokes closes VIEW and arms
Pencil-only surface strokes in Face mode. Pending unique visible face hits are
collected privately and count shown in status; GROUP COLOURS UPDATE ON PENCIL LIFT,
not during contact. Lift commits through accepted assignSelectedFacegroup and
original manager/scene history once. No UVs required. Existing selection is untouched.
Reopen VIEW > Stop facegroup strokes; changing group name or picking another name
stops old named brush; rearm to paint new group. Switching render look also stops.

Original edge-paint-select owns down/move/end/cancel and visible first-hit raycast;
no parallel raw-pointer brush owner. Existing Pencil gate recognizes armed Face
brush as modelling intent on mesh; background Pencil navigation still forwards.
Finger navigation remains; a secondary canvas contact cancels pending stroke.
Capture loss, pointercancel, hidden/pagehide, orbit claim and Stop discard pending
faces and restore exact prior controls.enabled. Coalesced contact samples and lift
hit included; no interpolation/radius brush in this first build. Through selection
depth does NOT assign hidden/back faces: uses nearest face only. Existing Lasso,
FaceDirect/main direct tools and split/offset owners keep priority.

Controller refuses unsafe objects/tools/context; completion rechecks object, mesh
identity, geometry/groups signature, look/mode and original authoring gates. History
or geometry changes during contact discard stroke. No source preview mutation or
cancel rollback needed; duplicate/no-op faces do not create history. New pure stroke
controller imports original authoring helper; render owner supplies existing globals.
No geometry/UV/texture kernel or new history owner. Protected Multi untouched.

84 targeted checks PASS/0FAIL/0skip; expanded stroke test also passes actual original
selection-brush+Pencil gate with real Three face raycasts, lift, cancellation, secondary
touch, lost capture, pagehide, restored controls and background navigation. Controller
tests cover staging, unique faces, one checkpoint, refusal/stale context and no-op.
Existing selection/Lasso/Pencil,954 picking,984/985 authoring, toolbar, Facegroups,
project codec, UV and release contracts retained. Syntax/diff checks pass. No native
iPad/full-suite or rendered proof claimed. Existing runtime tests' visibility mock
lacks document events: visibility cleanup uses window capture, preserving fixture
and Lasso checks unchanged. Mesh clone lazily initializes loose-element bookkeeping;
source invariance test compares actual vertices/faces/groups, not auxiliary caches.

Changed owners: edge-paint-select, Pencil gate, render-modes and new stroke controller;
reviewed direct/child/recovery keys986 and hashes. Existing authoring helper stays985.
Intermittent right-region rendering/gizmo fault remains OPEN; no rendering fix claimed.
DEVICE986: Face mode > VIEW Facegroups > name > Pencil facegroup strokes; draw across
faces, lift to see group. Multiple strokes, one Undo per stroke/Redo. Finger orbit,
Stop, choose another name/rearm, SaveOpen. Clear selected remains984 behavior. Next
follow device stroke acceptance before adding live previews, brush radius or eraser.

## .985 — reuse existing facegroup names; .984 user PASS — 27 October 2026

User PASS984 protects selected-face assignment/clear, UndoRedo and Save/Open.
Next narrow authoring step reuses current names: VIEW > Facegroups has native name
suggestions refreshed from authoritative live mesh whenever name input gains focus,
and Use selected group name copies the uniform group of selected faces into input.
Mixed groups, ungrouped/no/invalid selection and non-Face mode give explicit reason
and keep current input. Names are inserted through option.value, never HTML. Reads
change neither selection, mesh, texture nor history; Assign selected remains sole
metadata transaction owner. Duplicate names deduplicated; no global remembered list.
Original name length/validation and editable-object refusal remain. No new pointer
listener, automatic assignment, new painter/history owner or rendering change.

Audit found Pencil selection ownership shared by edge-paint-select and pencil-orbit
gate/main. Continuous facegroup brush remains deferred until that existing ownership
can be extended coherently;985 is group-name reuse, NOT Pencil facegroup painting.
Runtime changes only facegroup-authoring/render-modes UI, their loader pins985 and
release/recovery markers; reviewed hashes updated. Protected Multi,984 assignment
transaction, gestures, UV/Paint/resources and rendering safeguards unchanged.
24 targeted tests PASS/0FAIL/0skip: group reuse/refusal/read-only/text safety plus
984 authoring, Facegroups owner, original toolbar, project codec, UV and release.
Syntax/diff checks pass; native iPad suggestion UI and group-name use need review.
No full-suite/native compositor proof claimed. Intermittent right-region fault OPEN.

DEVICE985: select grouped faces > VIEW > Facegroups > Use selected group name;
select different faces and Assign selected with retained name. Focus name field for
current suggestions. Mixed/ungrouped selection refuses pickup without changing name.
UndoRedo should affect assignment only, not name reads; Save/Open stays accepted.
Next device result, then continuous facegroup gesture-owner audit.

## .984 — selected-face group authoring — 27 October 2026

User cannot currently reproduce the right-region fault and authorizes resuming
development. Keep it OPEN: seam was screen-fixed, returned after view switching,
and user reports gizmo/UI disappears in that region while toolbar remains visible.
Do not claim a vignette-only cause or permanent repair. Rendering is unchanged.

First narrow step toward UV-free facegroup painting: VIEW > Facegroups now offers
a group name plus Assign selected / Clear selected. Select faces in Face mode
first. Existing selection/navigation owners remain; this is explicit selected-face
authoring, NOT a continuous Pencil facegroup brush. Same names join an existing
group; Clear restores ungrouped metadata. No UV requirement or texture modification.
Original manager replaceActiveMesh and scene capture/checkpointSnapshot own the
transaction. Refuse locked/reference/linked/recipe objects, active tools, invalid
selection/name or missing history before mutation; no-op creates no checkpoint.
Only faceGroups change on a clone; geometry/UV/resources retain original ownership.
Existing Facegroups render, save and export paths display/persist the metadata.
New module loaded by original render-modes; changed render/recovery pins984, shell
markers and reviewed asset hashes. Protected Multi and rendering safeguards untouched.
15 focused checks PASS including new metadata/no-op/refusal/checkpoint tests,
existing Facegroups owner, toolbar and release contracts. Additional codec/UV tests
reported separately. No native iPad or complete suite PASS claimed.

DEVICE984: select two faces, VIEW > Facegroups, name and Assign selected. Select
other faces and assign same/different name; Clear selected. UndoRedo and Save/Open
retain groups; UV Paint and navigation stay usable. Next: device acceptance, then
plan continuous group painting through existing selection/gesture ownership.

## .983 screenshot inspected — vertical shading seam — 27 October 2026

Inspected the user's 07:38 screenshot, 37C6C308-C62D-4039-846F-397257AA2C0C.png.
It shows .983, visible top-right controls, a cube with a leftward cast shadow,
and a straight vertical tonal discontinuity near the right quarter of the viewport.
The floor continues on BOTH sides of that discontinuity; its visible distant edge
is a separate sloping boundary. This is not evidence that the floor ends at the
vertical seam. Do not enlarge the floor or shadow camera as an assumed repair.
The image alone cannot distinguish WebGL shading from the CSS atmosphere layer or
native composition. Original studio-atmosphere owns a multiply-blended radial
vignette; render-modes/studio-scene-fix own floor/light; studio-polish owns contact.
Next device check: small orbit WITHOUT refresh/app-switch; does the vertical seam
remain at the same screen position, move with the ground, or disappear? Screenshot
evidence is now available: do not ask for the same initial image again. No new debug
dump needed for this comparison. Runtime remains .983; no new feature build/test.

## .983 evidence — UI visible, right ground shading missing — 27 October 2026

New user983 report at2026-10-26T21:36:08.875Z explicitly says UI IS VISIBLE but ground
plane shading is missing on the right. Treat this capture as a ground/render symptom,
not another visually absent toolbar. Earlier first-refresh UI failures remain separate
OPEN evidence; this capture alone neither retracts them nor proves permanent UI repair.

Toolbar width317.609375 at debug-startup1296ms and pageshow2814ms is stable. Canvas
CSS1366x826/backing2732x1652/DPR2, sessionnull/Paintfalse, UV workspace absent. Hidden
session host is unstyled/popovernull/topLayerfalse; no retained UV overlay in capture.
No reported error/context-loss event in supplied bounded log. DOM/hit probes cannot
show WebGL floor/shadow pixels or identify the browser compositor as root cause.

Read-only source audit: render-modes owns a finite Studio floor (minimum24 world units)
and finite directional shadow frustum; studio-scene-fix updates same floor/light;
studio-polish adds contact shadow, atmosphere adds CSS multiply vignette. Multiple
rendering contributors, no evidence yet which is missing. Do not enlarge floor,
shadow bounds or change CSS/blending from this report alone. Request screenshot of
actual missing region and whether its boundary stays at same SCREEN x during a small
orbit or moves with ground. This separates screen-region loss from world-space floor/
shadow extent; no further debug dump or recovery refresh required for this comparison.
No runtime/build changes;983 remains current. Paint982/functional983 PASS protected.

## .983 device feedback — first-refresh visibility FAIL — 26 October 2026

User: “PASS / First refresh still causes loss of right hand side”. Record functional
PASS separately; .983 startup rendering repair FAILED its native visual gate. Static
initial toolbar did not eliminate the first-refresh problem. Do not keep presenting
startup construction as the cause or .983 as a permanent fix. No new source/debug
report supplied yet. Preserve accepted982 Paint icons, original toolbar actions and
981 UV teardown; overall intermittent visual failure remains OPEN.

Next evidence: enable File -> UI Debug before reproducing a browser reload; on the
FIRST failed load, Capture report -> Copy report BEFORE another refresh, app-switch,
rotation or Hide3D/Refresh display. This captures983 startup width/DOM/top-layer state
for comparison with966/980. It cannot directly diagnose browser compositor pixels;
if DOM is again healthy, don't claim the report proves an engine cause or repeat
speculative CSS/layer tweaks. Need native rendering evidence for further source work.
No new runtime/build in this feedback-only update; no new hands-on feature test.

## .983 — stable startup toolbar; .982 Paint PASS, refresh visibility recurrence — 26 October 2026

User: “PASS - refresh made the right controls disappear BUT several refreshes fixed
the intermittent bug. /nextbuild”. Protect982 Paint icons/workflow. REOPEN right-side
visual gate after refresh;981 accepted UV lifecycle is not blanket rendering repair.
No new debug report/browser trace accompanies recurrence; exact engine cause remains
unproven. Do not ask repeated refreshes as a solution or resume facegroup feature work.

Audit current main940cc66a/runtime bc99a6f9, live982 markers, current script pins,
original toolbar, View/Frame owners and967 composition/981 lifecycle. Shell initially
has only Undo/Redo; direct-bevel later prepends Frame, view-modes appends Focus/Objects/
VIEW, toolbar observer replaces their artwork and reorders them. Prior966 debug records
right-toolbar width134.56px at459ms ->317.61px at649ms after canvas creation. This is
confirmed staged startup DOM/layout, NOT proof that it causes native pixel loss.

Seed final five original SVG buttons plus original VIEW markup in initial HTML,
already in final order. New viewport-toolbar-shell.css makes established header/icon/
VIEW-summary dimensions available before module/WebGL startup. Old selection modes
inside header stay out of initial header flow until same topbar owner moves them to
existing bottom dock. Existing main UndoRedo bindings retained. Original direct-bevel
Frame All reuses/binds shell button once (old presence early-return would disconnect
it); exact original camera fitting remains. Original view-modes adopts shell Focus/
Objects/VIEW nodes, installs same handlers/CSS, preserves SVG/panel identity and order;
creation fallback retained for embedded shells. Existing late toolbar observer sees
already decorated/ordered nodes, so no startup button replacement/reorder is needed.
No duplicate action, new pointer/history owner, WebGL delay/reset, canvas hide/refresh,
polling, filter/layer hint or new top-layer chrome. UV981 implementation untouched.

This removes a verified startup instability; native iPad visual gate stays OPEN.
Do not call983 a proven permanent compositor repair. Right status path unchanged.
Changed runtime functionality only two original action owners plus shell/early CSS;
view-modes/direct-bevel/recovery pins983 and reviewed hashes. Paint icons982,
Multi1.0/main/rendering/modelling/frozen implementations unchanged. Existing Focus
literal733 pin test follows reviewed contract, behavior assertions retained. Bevel
DOM fixture now supplies its ordinary real-shaped Frame button instead of bare{};
all existing geometry/history/context assertions retained. New tests execute actual
VIEW/Frame owners to prove original-node adoption, one click binding, fallback and
camera fit; shell has single ordered IDs/artwork before module execution.
Final319 focused PASS/0 FAIL/0 skipped (4.4s), including Bevel geometry/context/
history, View/Focus/browser/toolbar, menu bounds, UV981 and release contracts.
Syntax and diff checks pass. No hosted/full-suite/native visual result claimed.

DEVICE983: reload several times and inspect right toolbar/status IMMEDIATELY before
UV/app-switch/rotation; report any invisible controls. Frame All, UndoRedo, Focus,
Objects and VIEW each perform original action once. UV tools -> Close and Editor ->
Back keep981 behavior; Paint icons remain accepted. If visual loss recurs, copy fresh
UI Debug report before recovery and say whether it occurred immediately on reload.
Next actual startup feedback/evidence before further rendering changes or new features.

## .982 — approved Paint radial icons; .981 user PASS — 26 October 2026

User explicitly PASSes .981 and requests /nextbuild. Protect the accepted UV popup
native-top-layer lifecycle, complete Close teardown and Editor handoff; this supersedes
older pending DEVICE981 notes. No Refresh display is required for that accepted flow.
Earlier .967 acceptance subsequently regressed, so retain diagnostics and investigate
any recurrence from fresh evidence rather than declaring every rendering path proven.
Bridge978, Exact979, Array971 and accepted modelling icons remain protected.

Audit main24f53cc3/runtime dbe13368, matching live981 shell/manifest, recent commits,
radial wiring inventory and selected65-tool Proof03 artwork. All confirmed audit
repairs are accepted; physical Through refusal still lacks its affected source/gesture.
Resume queued final Paint icon stage, not a speculative further rendering change.
All10 existing Paint actions/pages already have original buttons, labels, placement,
state and dispatch in viewport-paint.js. New scoped paint-radial-icons.css supplies
EXACT approved Proof03 Brush/Fill/Eraser/Smudge/Blur/Layers/Mask/Image/AO/Map size SVGs
as noninteractive32px pseudo-elements above original small captions. Hide their old
22px inline artwork visually; original DOM/text/actions remain. Same76px button width,
132px radius/350px surface/angles, explicit60px height; centre Paint control untouched.
Ten valid SVGs byte-match selected artwork; all target boxes fit existing bounds with
ZERO pairwise overlaps. Existing active/disabled feedback retained.

Runtime JavaScript, Paint gestures/resource/history, left settings/Layers, all modelling
icons and981 surface repair are byte-unchanged. Only new stylesheet, shell/recovery
keys982, manifest and reviewed asset contract change. No automatic refresh, new popup,
input owner, brush/kernel or frozen/Multi1.0 change. Native readability is DEVICE982.
Validation:33 focused PASS/0 FAIL/0 skipped (4.9s), covering existing Paint tools/
workflow/continuing Smudge, UV981 lifecycle, Bridge/Exact and release contracts.
Ten SVG XML/exact-artwork and original radial bounds/overlap checks pass. No local
rendered browser/native iPad appearance result claimed. Publication proof follows.

DEVICE982: UV PAINT -> inspect10 icons/captions; choose Brush/Blur/Smudge and confirm
left settings. Browse Layers/Mask/Image/AO/Map size; radial stays until Pencil touches
mesh and background hold reopens it. Paint, UndoRedo, Done; UV open/Close still leaves
right controls visible without refresh. Next await Paint icon acceptance, then audit
queued UV-free facegroup painting through existing faceGroups/selection/history owners;
do not invent a second painter or assume facegroups are absent.

## .981 — UV popup top layer and complete surface teardown; .980 recovery PASS only — 26 October 2026

User980 PASS accepts explicit recovery, but rejects needing manual Refresh as a
solution and supplies reproducible UV window report07:51:09Z. Keep right-side visual
failure OPEN; don't misrecord980 as UI repair PASS.979 Exact and978 Bridge protected.
Audit currentmaina00685a8: eventchain is Object UVtools88180→meshHealthClose92850→
finalsessionnull, no UV Editor/paint/displayrefresh needed. Controls/geometry/hits
healthy; hidden sharedhost remains viewport-contained with z134/overflowauto/
containlayoutpaint/isolationisolate. Source end lacked viewport-style/placement
cleanup. Exact evidence summary in docs/ui-uv-trigger-980.md; no proven engine cause.

Repair original tool-session-ui owner, NOT an automatic workaround. UV tools uses
manual native Popover top layer if supported; original host/control nodes remain in
DOM so existing scoped wide CSS/listeners/actions survive. Fixed positioning follows
viewport top+12px; dynamic viewport height bounds, window/visual resize listeners
active only while shown. Original .958 transformfree position retained, but failed
paint-containment layer removed. Transparent noninteractive backdrop, inherited text
colour; no modal/inert/focus-trap or new raw-pointer owner. Other tools unchanged.

On Close/context switch, hide/release native surface before returning original
controls; clear popover/dock/wide flags and ALL inline viewport styles; park empty
hidden host back in drawer. UV Editor handoff explicitly suspends source surface
before first workspace paint while preserving original logicalsession until Back/
Close. Thus no empty top-layer popup above2D editor. Existing workspace952 and all
UV/atlas/history/math owners untouched. Native unsupported/throwing API falls back
safely to original untransformed absolute panel, without containment; same cleanup.
No canvasvisibility/refresh/resize/renderer reset, timer, per-frame polling or mesh
change introduced. Existing manual recovery remains available but is not invoked.

Existing debug snapshot now includes source-parent/popover/topLayer state plus
meshHealthSession and boxlabUVWorkspace, so native rendering mode/clean close can be
verified if recurrence persists. This is evidence, not replacement controls.
364 targetedPASS/0FAIL/0skip (4.5s):5new controller/native-API-double tests cover15
open/close cycles, exact original nodes/context, top-layer release/styles/parking,
UV Editor handoff, resize/disposal, other-tool switch and unsupported/throw fallback.
OriginalUV/workspace/session/health/debug/Bridge/Exact/release checks retained.958
test now rejects old containment rather than preserving a mitigation that failed
ondevice. No local native WebKit visual reproduction/guaranteed permanent repair
claimed. Device must confirm this structural source fix prevents the trigger.

Changed runtime only original sharedsession/meshhealth handoff/debug evidence; direct
shell/recovery keys981 and reviewed hashes. Native API supported since Safari17;
primary sources in incidentdoc. No shared layout/positioner edits, duplicate popup,
UV kernel,main,980 recovery implementation,979Exact,978Bridge,Multi1.0 or frozen changes.

DEVICE981: without Refresh/app-switch/rotation, repeatedly Object→UV→Close, inspect
right toolbar/status each cycle; then Auto atlas/Open UV Editor/Back and orbit to
right edge. Controls must stay drawn and usable. UI Debug if recurrence: host parent
should be drawer afterclose, popovernull/topLayerfalse, containnone; send new report.
Do not close visual issue from automated PASS. Next actual981device result before
unrelatedfeature rollout or speculative further CSS/engine fixes.

## .980 — explicit File Refresh display recovery; .979 user PASS — 26 October 2026

User PASS979 protects Exact inference isolation, actual commit readback, refusal/
last-value/history and existing physical snapping. Bridge978 PASS remains protected.
Audit main2f2ee78a/release979. Next reliability focus is recurring right-side UI.
976 device probe proved Hide3D restored controls and Show3D left them visible; this
narrows canvas/UI painting interaction but does not establish root cause. No further
speculative CSS/layer/renderer change or permanent repair claim in980.

Add File → Refresh display, available WITHOUT enabling debug. It uses SAME existing
createCanvasVisibilityProbe inline visibility save/restore owner. Explicit user click
hides ONLY original canvas for one presented frame (two RAF callbacks), then restores
exact original visibility value/priority/absence.250ms timer fallback and pagehide/
hidden-document/debug-off cancellation ensure restoration if animation frames stall.
No reload, canvas re-creation/resize/DPR/model/history/selection mutation, new renderer,
automatic recurring blink, idle polling, navigation or pointer owner. Debug off stays
off; File closes after successful start, button resets after restore. Confirmation
says Display refreshed, not that the fault is permanently fixed.

Pending refresh rejects repeats and does not take over manually hidden debug probe.
Existing probe busy guard now also checks main/Face/Edge/Vertex/Bevel live drags;
Paint/tool session/gizmo guards retained. Refused entry leaves work untouched and
asks to finish active operation or Show3D. Debug probe/observation buttons disabled
briefly during recovery. Optional debug logs record start/end and invalidate stale
cached reports. Original two-step diagnostic and user-observation flow unchanged.

Final39 focusedPASS/0FAIL/0skip (0.28s): new4 recovery tests + existing debug/display/
canvas973/Bridge978/Exact979/release contracts. Exact inline restoration across6
initial states, hidden frame before restore, stalled-frame fallback, cancel/late-frame
cleanup, busy/manual-probe refusal, scheduler failure restoration, actual File entry
with debugOFF, pagehide/debug-off cleanup, unchanged backing dimensions and model/
history identity tested. Original973 tests retained. Shared test helper only gains
optional File host. No native iPad recovery-speed/visual acceptance inferred.
Runtime change ONLY gesture-debug; direct shell/recovery pins980 and reviewed hashes.
979 modelling/Exact,978 Bridge/shared renderer, main/Multi1.0/icons/frozen unchanged.

DEVICE980: File→Refresh display: canvas returns automatically, model/selection stay;
UndoRedo still acts on actual prior modelling changes. No debug enable required.
When right controls next disappear, use this one action; report if they return and
stay visible. Existing manual Hide3D→Show3D remains available if brief refresh does
not reproduce its recovery. This is convenient evidence-based RECOVERY, not a claim
that intermittent painting fault is fixed. Next follow native feedback and investigate
canvas/UI boundary from evidence; retain all protected979/978 interactions.

## .979 — Exact inference isolation and truthful commit readback; Bridge978 PASS — 26 October 2026

User explicitly PASSes978 Bridge preview before Apply/Cancel; protect its private
clone/blue ghost/source-neutral preview/one-step original commit and lifecycle.
User /nextbuild authorizes the two remaining Exact audit fixes. Audit remote/current
main028718a9, release978. Existing numeric gestures already use reserved pointer9876;
existing direct committed event owns successful geometry values. No new kernel needed.

Original Face referenceUnderPointer now ignores ONLY numeric pointer9876. Physical
Pencil/mouse inference and toggle state stay unchanged. Covers Extrude and Inset;
original model-unit/direction mapping,977 aligned near-front projection, Through
shell-exit snapping and inset safety clamp remain. Exact still enters original
controller and guarded geometry/history owners; no separate modelling algorithm.

Precision tracks one synchronous numeric request and listens to ORIGINAL
boxlab-face-direct-committed. It records success/Repeat/readback only after that
semantic acknowledgement, using ACTUAL committed value rather than requested input.
Existing positive/recess/closed-negative/Inset events retained; old open-sheet
Through success branch now emits same semantic event after original guarded commit.
Example: requested-2.2 stopping at shell exit-2.0 records/displays-2.0. Inset request
above safe range displays original clamped distance, never an unperformed100.

No acknowledgement means false/refused status, no fake value-committed event, prior
successful per-tool Repeat/value retained. Refusal readout survives subsequent status
observer callbacks, even with no prior success; next physical press/Exact attempt/
success clears it. Blank/zero/nonfinite input and absent history refuse before
synthetic geometry dispatch. Original refusal/rollback/selection/history remain.
Physical drag callbacks still record geometry normally. This is transaction reporting,
not relaxation of topology refusal or proof of user's physical Through failure repair.

Final517 focusedPASS/0FAIL/0skip (8.7s): new7 actual precision+direct-controller tests
plus Face/Through/negative/repeat/radial/Bridge/release regression. New fixtures run
original uniform-inset owner rather than centre-lerp fallback. Test exact.37 at3
cameras, Through at4near/oblique views, actual exit depth, UndoRedo/one checkpoint,
refused entire-solid cut with unchanged source/history/last value, actual clamped
Inset, numeric invalid/no-history refusal, real physical vertex inference vs same
numeric contact, persistent failure readout. No native iPad acceptance inferred.
Changed functionality ONLY precision-face and3lines in original multi-face-direct;
drawer-ui changes child pin only. Reviewed parent/child/direct/recovery pins979 and
shell markers/asset hashes. Main/geometry/Through kernels/Bridge978/Multi1.0/frozen/
icons/972plain/973probe remain unchanged. No duplicate history or input owner.

DEVICE979: with inference ON, Face Exact.37 (or convenient value), orbit/Undo/retry;
result should retain entered distance. Valid Through overshoot displays actual exit.
Try a refused cut: explicit refusal, previous successful value retained; Undo must
undo the last successful operation, not an invented failed action. Physical snap
still works. Bridge preview978 remains accepted. Right-side fault still OPEN; manual
Hide3D→Show3D recovery confirmed. Next evidence-led canvas/UI work or actual979
feedback; no new feature/icon expansion before outstanding reliability direction.

## .978 — Edge Bridge preview before Apply — 26 October 2026

User clarifies976 commits after Apply but does not PREVIEW, unlike accepted Face
Bridge. This is a missing interaction stage, not failed bridge topology. Prior976
ready-pair launcher repair retained; no broad976/977 PASS inferred. Audit mainf6a3ff30,
same guided Edge session had no preview owner; Face Bridge mutates preview mesh,
while accepted Face/Vertex Bevel already shares a rendering-only blue ghost helper.
Reuse existing createFaceBevelPreview/disposeFaceBevelPreview unchanged for Edge.

SAME selection-hub-bridge-session builds original bridgeSelectedEdges on private
clone and renders changed polygons with original blue translucent fill/wire helper.
Original source/selection/metadata/history/project remain untouched until Apply;
no new modelling/triangulation/history kernel, manager mesh replacement or renderer.
Candidate clone calls preserve active state.mesh despite historical edges observers.
Selection-key cache reuses preview during orbit; selected-boundary change rebuilds it,
incompatible/quality-refused candidates clear it. Guided first loop shows no ghost
until compatible second boundary selected. Apply disabled without actual preview.
Apply runs original bridge-ui commit once; Cancel removes ghost and retains initial
selection. Existing UndoRedo works. Preview renderer/helpers and Face Bridge unchanged.

Session owns source snapshot key, object/mode/lock/scene context. External geometry/
metadata changes, object/mode/tool change, pagehide dispose ghost WITHOUT restoring
stale mesh/selection or closing newer tool UI. Original background-exit route still
calls close; no new raw-pointer owner, per-frame polling or source rollback. Shared
geometry/material disposal occurs once. Overlay is transient outside scene object
manager and uses established Bevel blue style, not saved geometry or a second body.

Focused232PASS/0FAIL/0skip (~0.67s): original Bridge/radial/selection contracts and977
camera regressions; four added real-controller/Three scene tests prove visible ghost
BEFORE Apply with no source/history changes, one-step commit+UndoRedo, selection
update/removal/Cancel, source/object/mode/tool/pagehide cleanup, no-scene refusal and
single geometry/two material disposal. Existing976 harness supplies real scene/shared
preview functions; no old geometry/history assertion removed. No native iPad visual
acceptance inferred. Runtime change ONLY original Edge Bridge session; session/recovery
pins978, unchanged716 renderer import explicitly reviewed in asset contract.

DEVICE978: select same two boundary edges → Edge radial Bridge: BLUE span visible
BEFORE Apply. Orbit to inspect; Apply keeps bridge and removes blue, UndoRedo.
Cancel removes blue, preserves original mesh/selection. Guided two-loop selection
updates preview as second boundary is selected. Face Bridge remains unchanged.
Right-side fault stays OPEN with confirmed manual Hide3D→Show3D recovery; no rendering
repair or other .977 exact/inference/readback follow-up included. Next native preview
feedback, then evidence-led canvas/UI work and remaining audit follow-ups.

## .977 — radial wiring audit and near-front Exact Extrude — 26 October 2026

User requests audit of all radial tools; orbit sometimes changes Through refusal.
Audit current main563fede9/build976. Full route inventory81 entries (Face23/Edge21/
Vertex14/Object13/Paint10), original targets/availability/context adapters/action owners:
 docs/radial-wiring-audit-2026-10-26.md. No missing action owner or wrong-mode target
found in source review; this is not exhaustive native-gesture/mesh certification.
976 Bridge launcher defect repaired/published; all3 changed live files byte-match.
Baseline976 FULL2833PASS/0FAIL/0skip (100.7s), focused225PASS.

Confirmed separate Exact bug: precision-face projected-normal fallback threshold1e-5px
versus actual multi-face-direct gesture1e-4px can invert sign in narrow near-front
camera band. Existing bevel-inset750 face7, camera centre+normal*5+(0,1e-6,0): Exact
-2.2 incorrectly extrudes+2.2; orbit.01 cuts inward. Align ORIGINAL precision cutoff
to gesture1e-4 ONLY. No main/drag/kernel/geometry/history/inference/physical input change.
Dynamic precision-face child and drawer-ui parent/shell keys977 refreshed; original
internal stamps retained. Reviewed hashes and release recovery/shell markers977.
Three new tests use actual precision projection + native controller/fallback:10 angles,
exact closed output/UndoRedo, old-code mutation sensitivity, five physical drags and
pure-plan invariance. Focused final128PASS/0FAIL/0skip, not full977 rerun.

User's physical Through refusal remains unproven on affected model. Camera changes
projected dragging and reference inference; no blanket refusal fix claimed. Audit
also records two follow-ups: numeric synthetic input still traverses inference, and
precision success/readback lacks downstream commit acknowledgement. Keep these OPEN
for narrow result/constraint work; don't relax topology guards or replace kernel.

New visibility evidence while977 prepared: exact976 report04:53:18Z shows hide canvas
at24626, rightUI visible observation35014, restore37246. User confirms controls STAY
visible after Show3D. Top-level hidden:false is restored state. Layout/styles/hits
healthy throughout; noPaint/session, plain972 active. This implicates a canvas/UI
painting interaction but no engine root cause or permanent fix is proven. Retain
OPEN recurrence and device-proven manual Hide3D→Show3D recovery; no automatic blink,
poll/reload/renderer change. See docs/ui-canvas-probe-976.md for precise evidence.

DEVICE977: confirm977, same negative Exact on near-front then slightly orbited view;
UndoRedo; retry original physical Through with inference off/on, send exact refusal
and pre-attempt.boxlab if recurring. Bridge pair Apply/Cancel retained. If right UI
fails use existing Hide3D→Show3D;977 does NOT claim to repair visibility. Next prioritize
evidence-led canvas/UI diagnosis, then exact-result/inference follow-ups before more
feature rollout.974 icon/971 Array acceptance and protectedMulti1.0/frozen unchanged.

## .976 — reconnect ready Edge Bridge selections — 26 October 2026

Audit main81ba4afd/build975. User supplies screenshot975 and exact Edge Fail(1).obj
(24 vertices/14 quads); retain unchanged fixture tests/fixtures/edge-bridge-976.obj.
The highlighted boundary pair is OBJ vertices3–10 and23–24 (runtime edges12/35).
Both have one face owner. Existing fully installed Open Chain Bridge accepts the pair,
creates quad[3,23,24,10] (OBJ one-based) and passes original topology validation.
Radial guided session676 incorrectly accepted ONLY one complete boundary loop in
canStart/openFromHub, disconnecting already-supported ready pairs. Repair SAME
session: delegate ready-pair eligibility to existing bridgeEdgeSelectionInfo, retain
single-loop guided entry, sync Apply immediately, show ready status. Original UI,
topology, winding/quality/transaction guards and history own Apply unchanged.
Cancel retains initial pair; invalid/interior/missing/single-open-edge inputs refuse.
No new kernel/gesture, gizmo changes, renderer fixes or icon work.975 pad acceptance
not inferred from uploaded screenshot.974 icon/971 Array PASS and972/973 visual
safeguards remain; intermittent right-side fault is still OPEN.

Validation:225 focused Bridge/selection-hub/radial/release tests PASS,0FAIL/0skip.
Four new real-owner integrations cover supplied pair→actual radial availability→
original UI Apply→one history step/UndoRedo, Cancel, guided single-loop→second-loop,
and invalid input atomic refusal. Node DOM adapters are not native iPad proof.
Changed runtime ONLY selection-hub-bridge-session; reviewed session/recovery pins976,
release markers976 and asset hashes updated; Multi1.0/frozen/icon/geometry unchanged.
Publication verification follows separately. DEVICE976: same model/two red edges →
Edge radial Bridge → Apply Bridge: one closing quad. UndoRedo; reopen then Cancel
retains pair/geometry. Also sanity-check existing two-loop Bridge. Next actual device
feedback, then Paint icon rollout; preserve independent975 Extrude pad device gate.

## .975 — XY/XZ/YZ pads for Edge and Vertex Extrude; .974 icon PASS — 26 October 2026

User .974 icons PASS protected; asks fixed world-plane choices via small square pads
like main Move gizmo, in BOTH Edge and Vertex Extrude. Audit main2af7fe53/runtime
17c1d910. Original gizmo already has XY/XZ/YZ polygons but Extrude hid their group;
Vertex owner accepts only Free/XYZ and Edge accepts original edge-perpendicular
Plane/XYZ. Extend these SAME owners, no new gesture/topology/history implementation.

Expose existing three plane polygons during Extrude, original main plane colours,
aria XY/XZ/YZ labels, selected-pad stroke/fill/opacity and “XY plane” badge. Pad tap
selects constraint only; drag original edge/vertex to extrude. Centre Free and XYZ
arrows retain previous meanings and controls. Rotation/Scale remain hidden during
Extrude; Done restores normal gizmo. Old direction row remains hidden (no duplicate).

Shared extrude-plane-constraints helper supplies world normals, omitted-coordinate
projection and Exact direction. XY→Z fixed, XZ→Y fixed, YZ→X fixed at ORIGINAL
component coordinates (not global zero). Original gesture owners raycast a plane
through selected component centre; free-view and edge-perpendicular paths preserved.
World-plane Edge drag uses named plane directly, not edge-perpendicular projection.
Exact follows last pull projected into selected plane, or projected view-up/fallback;
Edge skips collinear directions to avoid zero-area ribbons. Repeat also projects
last vector after a plane change. Near-parallel ray refuses safely with orbit hint;
no giant coordinates, extra history or lost navigation. Existing validation/metadata/
selection/history commit and cancellation owners retained. Internal old version
stamps retained intentionally; changed loader pins and reviewed hashes975 updated.

Tests execute BOTH actual gesture owners with oblique cameras for all3 planes:
multi-tip/edge ribbons, signedExact, Repeat, UndoRedo, cancel and constant omitted
coordinate; true edge-on refusal/firstExact fallback; actual chooser callbacks and
visible/highlighted pads. Existing757 show-selector assertion expanded to include
newly exposed plane group; no behavioral protection dropped. Accepted icon CSS,
Array971 and visibility972/973 safeguards untouched. Intermittent right fault remains
unproven; user recently unable to reproduce. Next device plane-pad acceptance,
then Paint icon rollout unless user reprioritizes.

DEVICE975: Edge boundary/loose edge→Extrude→XY/XZ/YZ small squares, drag each; orbit
obliquely if plane edge-on. Repeat in Vertex mode. Check XY holdsZ/XZ holdsY/YZ holdsX,
Exact/Repeat/UndoRedo/Cancel and centreFree/XYZ still work. .974 icon PASS retained.


## .974 — approved Edge icons; user resumes icon rollout — 26 October 2026

User cannot currently reproduce right-side fault on973 and explicitly requests
“Move onto updating icons as before /nextbuild”. This authorizes resuming icons;
NOT a proven compositor repair or broad973 PASS. Keep intermittent visibility OPEN,
retain opt-in973 canvas probe and972 plain UI. Array971 PASS protected.
Audit current main46dcc231/runtimecbc30cf5, shell973 and all21 existing Edge tools.
Add only edge-radial-icons.css: approved Proof03 artwork,32px icons and original
small captions. Includes revised Offset/MergeDist/FillFace/Dissolve and restored
Bridge. Extrude12/Bevel3 and ALL source target IDs/labels/angular slots retained.
Inner same76×60/r112 as Face/Vertex; outer68×58/r230 fits dense original spacing,
9px titles/line-height1/padding2px allow two-line captions without enlarging ring.
One-off rectangle check confirms0 pairwise button overlaps across21 targets.
Exact original tool event/availability/UV/history owners and all runtimeJS retained.
Face/Vertex/Object sheets, Array,973 debug and972 stability CSS/pins unchanged.

DEVICE974: Edge selection→radial inspect icons/titles/dense outer spacing; try Slide,
Bevel and Loop; Cut/Stitch UV access and UndoRedo on suitable mesh. Switch other
modes to confirm accepted icons, navigation and right controls remain usable.
Next Paint icons after Edge feedback. Keep canvas diagnostic if visibility recurs.


## .973 — opt-in canvas visibility probe; .972 visual FAIL — 26 October 2026

User supplies .972 report01:18:45Z after recurring right-side fault. .972 plain
profile is confirmed active: header/status willChange auto; all sampled filters and
backdrop filters none. Layout/hits are still healthy, so blur/layer-hint removal did
not repair visual loss. No stale-shell explanation or .972 visual PASS. Array971
user PASS retained. Do not continue speculative cosmetic fixes or icon rollout.

Audit main2646e5cb/runtimea799ee6a. Extend ONLY existing File→UI Debug owner with
“Hide 3D only” / “Show 3D again”. This explicit diagnostic temporarily sets original
canvas inline visibility hidden!important, retaining layout/backing dimensions,
renderer/model/history. Restore exact prior inline value/priority (or absence),
on Show, Debug off and pagehide. Refuse entry during Paint, active tool or gizmo drag;
restoration always works. No reload, second renderer, resize, polling or new raw
pointer consumer. Disabled debug/default app unchanged. Existing CSS972 retained.

While hidden, user chooses “Right UI visible” or “Still missing”; bounded evidence
records subjective outcome plus canvas hidden flag and current toolbar probes.
Capture/Copy includes canvasProbe state. Show clears cached report so next Copy
includes both observation and restoration events. UI log controls remain on left.
This is a diagnostic build, not a claim that controls are fixed. The outcome will
separate canvas participation from UI-only painting; neither outcome alone proves
an engine root cause. Tests cover exact restoration, busy refusal, actual buttons,
observation, off/pagehide cleanup, and unchanged canvas dimensions/model/history.

DEVICE973: while right controls visually missing, BEFORE app switching, use File→
UI Debug→Hide 3D only. Inspect top-right toolbar; choose visible/missing result.
Show3D again→Copy report and send. Also say if restored3D makes rightUI disappear
again. This is the next decision gate; Array remains accepted; no modelling changes.


## .972 — plain UI rendering; Array PASS, visual fault still open — 26 October 2026

User says “Array now works but right hand side of screen is still failing”. Record
Array971 acceptance only; do not infer971 visual PASS or close recurring visibility.
Audit main c311992b/runtime13ad9e62. Array nativeUV helper and both paths untouched.
.967 layer hints and971 SVG glow removal proved insufficient on real iPad.
Current screenshot/report indicates visually absent but DOM-healthy controls;
not locally reproduced, no confirmed browser-engine diagnosis.

Audit found backdrop blur still active in floating panels/File/VIEW/bottom modes,
legacy tool popups and rename dialog. Header/status/ObjectBrowser retain .967
will-change:opacity hints. New single ui-stability.css default disables both
prefixed/unprefixed backdrop filters under #app, decorative filters on buttons and
gizmo SVGs, and extra opacity-layer hints on those three UI roots. Existing opacity,
borders/fills/strokes still show disabled/active state. Opaque dark surfaces replace
frosted panel backgrounds. Dynamic later tool styles are overridden via!important.
No transforms, reparenting, polling, hidden→shown tricks, renderer/history/input
changes, layout offsets, display/visibility, geometry or accepted icons changed.
.967 canvas isolation/contain, header z10 and fixed VIEW popup placement retained.
The plain profile is a controlled rendering reduction, not a proven engine fix.
WebKit primary source explains backdrop filters composite background content and
need extra rendering passes: https://webkit.org/blog/3632/introducing-backdrop-filters/ .
This supports removing that rendering path; it does not identify this exact bug.

DEVICE972: refresh landscape multiple times BEFORE switching apps; inspect right
FrameAll/Undo/Redo/Focus/Objects/VIEW and right status. Open Objects and VIEW menus;
Array preview/Apply/Undo, UV Editor enter/exit and orbit to right edge. If visual
loss recurs, exact972 UI Debug report plus screenshot still needed; gate OPEN.
Array971 PASS protected; Edge/Paint icon rollout remains paused for visibility.


## .971 — native-UV Array compatibility; right UI recurrence — 26 October 2026

User .970 reports ordinary Array “linked duplicate could not be created” and Live
Array “requires an independent geometry object” on default UV cube. Audit main
 aa37c161/runtime cd3e6b5f: linkedDuplicateObject intentionally refuses native UV
resources, Live Array blanket-rejects any glbPassthrough; default UVs introduced
later now make both old Array paths refuse. No .970 PASS inferred; .968/.969 icon
PASS retained. Pause Edge/Paint icon rollout for these fixes.

Original Array owner now uses ordinary manager.addMesh for independent native-UV
copies, keeping exact face-corner UVs/settings, original placements and ONE history
checkpoint. Geometry-only Array retains linked path. New small array-native-uv helper
reuses original UV inspector/topology signature, validates complete current native
payloads, refuses paint/imported resources/stale UVs before mutation. Independent
copy failure restores captured scene. No global linked/UV/mesh engine changes.
Live Array repeats exact original source UVs per copy (deliberate UV overlap), stores
nativeUV source payload in existing JSON recipe and updates native result payload.
Count/END reopen/Convert/UndoRedo/project codec retain it; no schema bump, reprojection
or texture loss. Paint remains refused; source editing for native-UV Live Arrays
remains refused by original source editor—Convert to Mesh before component changes.

User .970 report00:27:56Z reopens right-side visual fault despite .967 safeguards:
1366×886,DPR2,canvas2732×1652; no session/Paint, hidden gizmo; toolbar enabled/visible,
in bounds and exact hit stacks. Canvas isolation/contain and header isolation active.
Not disabled controls, missing DOM or stale967 pins. Two remaining per-SVG handle
hover/active drop-shadow filters in original gizmo removed; stroke/opacity feedback,
hit proxies, bounds, input and composition967 remain. This is a targeted reduction
of filtered SVG surfaces, NOT proof of WebKit root cause or a guaranteed UI repair.
Native .971 visibility retest required. See docs/ui-recurrence-970.md.

DEVICE971: default cube ordinary Array6 copies; UndoRedo. New cube Live Array6,
reopen/count edit/Convert, SaveOpen/UV preview. Repeat refresh/Array/Done/navigation,
watch right toolbar and send UI Debug report if fault returns. Existing Face/Vertex/
Object artwork unchanged. Next device feedback before Edge/Paint icons.


## .970 — Object radial approved icons; .969 user PASS — 26 October 2026

User “Great PASS /nextbuild” accepts .969 Vertex icons. Protect .968 Face and .969
Vertex artwork, label format,32px icon size and original actions. Audit current main
e1047fbf/runtime a88c5e14, shell969 and13 existing Object sectors; no parallel icon
owner found. Add scoped object-radial-icons.css with approved Proof03 SVGs for all13
original buttons. Join explicitly uses Object artwork, distinct from Vertex Join.
Same60px height/112px inner radius/230px outer radius and small captions; Object
padding3px/gap2px fits two-line Symmetry / Bisect title. Existing angular slots,
labels/textContent, target IDs, tool availability/actions/history and Multi remain.
Accepted Face/Vertex CSS bytes and pins retained; gizmo JS, composition stylesheet,
Paint, geometry and frozen betas unchanged. Object Multi and gizmo shortcuts remain
original owners. No whole-app reskin or new modelling functionality.
DEVICE970: Object radial inspect inner/outer icons and longer labels; Duplicate
and UndoRedo; Array or Solidify opens original settings; UV/Mesh Health panels;
return to Face/Vertex and verify accepted appearance/navigation/right toolbar.
Next Edge icons, then Paint, after device feedback; .970 not yet device accepted.


## .969 — Vertex radial approved icons; .968 user PASS — 26 October 2026

User says “Great result! PASS /nextbuild” for .968. Protect accepted Face icon
artwork,32px size, small captions,60px target height and112px inner radius; retained
Face CSS bytes/cache968. Next agreed mode is Vertex, followed by Object then Edge
and Paint. All14 existing Vertex tools now use selected/refined Proof03 SVGs via
scoped vertex-radial-icons.css, same accepted layout. Join uses Join (Vertex) art,
not Object Join. Original labels/textContent, angular slots, targets, event/history/
geometry owners and disabled-state styles remain untouched. Extrude12/Bevel3 retained.
No runtime JavaScript or Multi1.0, .967 composition, Paint, Face/Edge/Object changes.
.968 runtime17b3d57d; publication docs524ff168 were audited as current main.
DEVICE969: Vertex selection → radial; inspect14 icons/title size; tap Build Edge,
Slide and Bevel and finish their original sessions; Join/Merge Center on suitable
selections; UndoRedo/navigation; switch to Face to confirm accepted icons unchanged.
Native .969 visual acceptance pending. Next Object icons after device feedback.


## .968 — selected Proof 03 icons in Face radial — 26 October 2026

User approved in-app review after choosing all65 icons and refining Proofs02/03.
Install first Face radial only per staged audit: all23 original buttons retain exact
textContent, target selectors, event owners and angular slots (Extrude12/Bevel3).
Scoped face-radial-icons.css supplies original SVG artwork as non-interactive CSS
pseudo-elements above existing small labels; no SVG title/text contaminates routing.
Inner radius112px/76×60 targets accommodate32px icons; outer230px/86×60 retained.
No changes to geometry, gestures, history, Paint, Multi1.0, other radial modes or
.967 accepted composition rules. Complete65-icon Proof03 artwork archived in
 docs/radial-icons-proof-03.json for staged continuation. Bevel stray line removed;
Bridge restored to Proof01, Map size C. No native iPad visual acceptance inferred.
DEVICE968: Face selection → tools; inspect all inner/outer labels and artwork,
Extrude/Inset/Bevel actions and their popups; UndoRedo; finger orbit/pan/pinch;
right toolbar remains visible. Next refine iPad size/contrast then remaining modes.


## Radial visual selection sheets v1 complete — 25 October 2026

Design review only; runtime remains .967 with protected user PERFECT/PASS. All65
semantic tools now have THREE original vector candidates:195 SVGs on10 sheets.
Delivered BoxLab-Icon-Selection.pdf, BoxLab-Icon-Review.html and
BoxLab-Icon-Review-Pack.zip (PDF/HTML/PNG sheets/SVGs/manifest/rebuild source).
No default/user icon selections; await tool-name + A/B/C choices, then refine before
installation. Shared symbols retained in one review row; Vertex/Object Join separate.
See docs/radial-icon-review-v1.md. No new app test or runtime release needed.


## .967 user PERFECT / PASS; radial icon review direction — 25 October 2026

User explicitly accepts .967. Protect the canvas/UI composition boundary, right controls
visible on landscape refresh and normal UI transitions, and visible-page repaint recovery.
This closes the .967 invisible-but-clickable right-control device gate; older OPEN notes
below are historical. Do not infer separate unresolved AO/alpha/reflection acceptance.
User wants original Nomad-inspired icons with small visible titles below. Audit all radial
tool names and offer THREE candidates per tool; user selects, then refine before installing.
See docs/radial-icon-audit-2026-10-25.md for actual inventory, 3 concept directions per
semantic tool, naming cautions and staged visual review plan. No runtime change/build bump.
Prior next functional work: UV-free facegroup painting through existing faceGroups owners.
Bring icon review forward per user direction; no wholesale UI reskin or automatic icon choice.


## .967 publication verified — 25 October 2026

Runtime commit db6c236aaeb1c97e09d1c459c57193a16d94f71c; exact local/uploaded tree c6a8482d6c1bcf675fec34fa11e779d84a0eb706. Full local2815 PASS/0 FAIL/0 skipped (93.9s); focused40 PASS. Pages40185143036 build/deploy SUCCESS. After deployment all6 cache-busted public files matched local bytes: version/index/styles/main/viewport-sizing/gesture-debug. Current main title/data/visible release markers and changed source/stylesheet pins967 verified; protected Multi1.0 unchanged. Hosted regression40185143409 was running at proof time; check actual conclusion before claiming hosted PASS. Prior .966 hosted40183471903 completed SUCCESS. No local rendered-browser execution (browser executable absent) or iPad compositor reproduction claimed. Invisible-but-clickable controls remain OPEN pending DEVICE967 refresh/UI-transition test. User-supplied report evidence is archived; this is a targeted composition repair, not an engine-level root-cause claim.


## .966 publication verified — 25 October 2026

Runtime commit 6dd88794448ffc95293244639ac6509b2253a20b; exact tested/uploaded tree 47553168be0c1612a8cb58ae4abc65400b04213a. Full local2813 PASS/0 FAIL/0 skipped (95.0s); focused41 PASS. Pages run40183471563 SUCCESS. All8 cache-busted public files byte-match local: version/index, painter/core/debug, shared raster, Lab loader/shell. Current main title/data/visible markers and changed pins966 verified; unchanged main965 and protected Multi1.0 retained. Hosted regression40183471903 was running at proof time; check its actual conclusion before claiming hosted PASS. User .965 PASS protects current Paint UI; continuing Smudge .966 and exact toolbar/startup diagnostic reports still require device feedback. Right-side failure is OPEN. This docs-only proof preserves the tested runtime.


## .965 publication verified — 25 October 2026

Runtime main commit 7d21310a020905f197c8b479ecfc40600c255fe2; exact local/uploaded tree 11869b2fc88aa0a924892c970ffe58133566e14b. Full local suite 2810 PASS, 0 FAIL/0 skipped (90.1s). GitHub Pages build/deploy run40181205440 SUCCESS. Current main version/title/data stamp and changed main/Paint/debug cache pins verified; protected Multi1.0 retained. Hosted full regression run40181206048 was still running when this proof was written; do not infer hosted PASS until checking it. User .964 left placement PASS protected; .965 device UI acceptance and recurring right-side inactive fault remain pending. File → UI Debug → reproduce → Capture report → Copy report is the next diagnostic gate. This is a docs-only proof update; runtime tree above remains the tested publication.



## .965 — Paint workflow and UI evidence — 25 October 2026

User .964 PASS accepts LEFT compact Paint popup, but recurring inactive right-side UI
remains OPEN. Do not infer rendering repaired. Current requested UI: bottom UV PAINT
beside SELECT; native UV validation before entry; original Object radial Paint sector
removed. File keeps no duplicate button once bottom bar is ready. Layers now always
visible at top, selected contextual settings below. Radial choices stay visible until
Pencil begins a valid surface stroke/image gesture; browsing choices adds no history.
Repeated Paint entry reopens tools; empty background hold reuses main's single timer
with explicit Paint background policy, bypassing modelling hit proxies. Done exits;
Escape cancels live contact without leaving Paint; competing tool launch is refused.
Invalid/deleted geometry may still close for resource safety.

Smudge audit found bounded 8M-work guard threw and cancelled valid stroke pixels.
Guard now pauses additional dabs at cap and exposes a lift-to-keep status; lifting
commits the valid prefix normally. Cancellation/checkpoint refusal still restore.
No unbounded raster work or changed cap. Map size replaces ambiguous Texture caption:
colour resolution/legacy512-to1024 enlargement, not a brush.

File → UI Debug extends original opt-in gesture debug: bounded100 events, right-side
hit-test stacks, bounds/styles/visibility, canvas/visualViewport, session, errors and
context loss. Capture report then Copy report after inactive UI occurs; flag persists
through refresh. Diagnostic reads and listeners never consume input. Exact iPad failure
not reproduced; debug mode gathers evidence, does not claim a compositor repair.

DEVICE965: no-UV object refuses Paint; UV object opens from bottom. Inspect top Layers
and settings below, browse radial choices then Pencil paint hides it; background hold
reopens. Long Smudge/lift keeps pixels. Fingers/UndoRedo and Done. Enable UI Debug,
reproduce right-side failure, Capture report → Copy report and send report.


## .966 — continuing Smudge input windows; startup toolbar evidence — 25 October 2026

User .965 PASS protects bottom Paint entry, persistent radial, Layers-first LEFT
settings and kept Smudge pixels. User reports Smudge still stops after5–6 passes.
Original8M raster work cap was contact-wide; renew ONLY its work counters per native
Smudge input sample, retaining before snapshot/coverage/pickup/dirty pixels. A bounded
sample may pause dabs, next input resumes. At original12000 path-dab cap, reseed same
original path owner from last screen input while retaining the raster contact. No
extra checkpoints or layer finish until physical lift: Undo remains one stroke.
Cancel/checkpoint refusals retain atomic rollback. Brush/Fill/Eraser/Blur unchanged.

User supplied .965 debug report from refresh failure:1366×886, canvas1366×826CSS /
2732×1652pixels atDPR2, paintfalse/sessionnull/controlsenabled; sampled right CANVAS
contacts reach window bubble. No broad overlay in those canvas samples. This does NOT
prove toolbar hit testing or compositor painting healthy: original grid startsY71
below60px header and omitted .top-actions/right button rects. User confirms refresh
can enter failed state directly. Extend existing debug report with exact right-button
rect/styles/disabled/expanded/centre hit stacks; capture these on persisted-debug
startup/pageshow/lifecycle and toolbar click. No root cause or rendering fix claimed.

DEVICE966: long repeated Smudge passes under one Pencil contact continue; lift keeps
result, ONE Undo/Redo restores whole contact, cancel restores pre-contact. All .965
UI flow remains. Enable UI Debug, refresh directly into right failure, Capture/Copy
new report containing controls and startup evidence; tap affected right button first
if practical. Exact toolbar probe distinguishes offscreen/disabled/occlusion from
DOM-healthy but visually broken UI; native iPad rendering gate remains OPEN.


## .967 — canvas/UI composition boundary; .966 invisible clickable controls — 25 October 2026

User reports right controls remain clickable while visually absent; switching away
to ChatGPT and back restores appearance. Exact .966 report10:22:08Z shows right
buttons on-screen/enabled/visible/opacity1, no transforms/filters/clip paths, exact
button/SVG hit stacks; Undo click reaches window bubble. Paintfalse/sessionnull.
Startup toolbar grows from134.56px wide at459ms to317.61px at649ms, with correct
layout but reported invisible pixels. Evidence points to painting/compositing, not
removed UI, offscreen layout, disabled controls or broad input interception. This
is an inference, NOT a locally reproduced WebKit-engine diagnosis.

Targeted repair in original stylesheet: viewportWrap isolated stack atz0, original
canvas bounded by contain:paint with its ownz0; header remainsz10 above viewport.
Header/status/Object Browser get isolated compositing hints via will-change:opacity,
without transforms, opacity changes, clipping UI menus or reparenting any control.
VIEW fixed popup remains viewport-relative; floating tools retain their own owners.
Original viewport-sizing scheduler now coalesces focus and visible-document events
through SAME resize/repaint owner; hidden-document events do not redraw. Teardown
removes both listeners. No synthetic resize, per-frame polling, DOM hiding, reload,
new renderer/history/input owner or modelling/paint changes. Debug snapshot records
contain/isolation/will-change so .967 layer rules can be verified on device.

.965 Paint UI PASS protected; .966 continuing-Smudge acceptance remains separate.
DEVICE967: refresh in landscape repeatedly, verify all right buttons/status and
Object Browser; interact before changing apps, enter/exit UV Editor and Paint,
rotate/orbit. Switch away/back verifies recovery does not lose UI/work. If invisible
controls recur, enable UI Debug before refresh and send Capture/Copy report plus
screenshot if practical. Repair remains an iPad gate until explicit feedback.

## Permanent rule — every build completion

The final user-facing reply MUST explicitly say **“The app is ready for testing —
build .XXX”** once the build is published and verified, then give a short hands-on
test list (normally 3–6 quick checks). State what changed and distinguish automated
checks from device testing. If there is nothing new to test, explicitly say so with
the build number and readiness status. Never finish with only a progress update or
leave the user to infer completion. This applies to EVERY build without a reminder.
User reaffirmed this permanent instruction on 21 October 2026.



Historical publication notes (superseded above): Build .962 published/verified: runtime9c3d2275;30 relevant checks PASS;4/4 changed live files match. .961 user FAIL for right-side UI; rotation workaround. Previous .961 published/verified: runtime5fb4a4fa; local2804PASS; hosted SUCCESS;16/16 live matches. .960 brush radial PASS; recurring UI clipping OPEN. Previous .960 published/verified: runtime61f9d1b7; local/hosted2802PASS;16/16 live matches. .959 user PASS protected. Previous .959 published/verified: runtime57cb1ca5; local/hosted2800PASS;16/16 live matches. .958 user PASS protected. Previous .958 published/verified: runtime8deba41d; local2800PASS;13/13 live files match. See final958 entry. Previous .957 published/verified: runtime cac6a27c;2799 distinct local checks PASS.
Pages success;12/12 live files match; hosted regression SUCCESS. .956 PASS protected.
Audit baseline main82ddf0de; published runtime cac6a27c. See .957 entry.
User953 Cut UVs/954 picking/952 editor PASS protected;955 device gate still pending.
Current focus: .967 iPad composition retest; invisible/clickable right controls remain OPEN until device feedback. .965 UI PASS protected; .966 Smudge gate separate.

## .956 — bounded angle-based Auto atlas; 4096-face limit — 24 October 2026 (Brisbane)

User requests automatic connected-face stitching during atlas generation, a practical
face limit, bounded runtime, then suggests edge angle. Also asks whether named
.boxlab saves can overwrite existing Downloads files. No955 device PASS inferred;
953 Cut UVs/954 picking/952 editor acceptance remain protected.

Audit main393978b3: Coplanar atlas already joins flat charts through original
inspector adjacency + Box projection, but was labelled secondary and capped128faces;
Pack/density also128 with fixed2% gaps, and global plane seed search was quadratic.
Reuse SAME existing button/owner as primary Auto atlas (before explicit Face atlas),
add join angle0–30°/default15. API createCoplanarAtlasUV sixth optional angle defaults0,
preserving accepted flat outputs and manual955 plane grouping.0° = exact prior
coplanar policy. Positive angle requires BOTH adjacent average face-normal angle
and a fixed seed-normal cone within cutoff, opposite manifold edge directions and
EXACT original Box UV endpoints. No drift along curved chains, coordinate welding,
second triangulator/adjacency/history owner or calls to manual Stitch in a loop.

This is bounded projected-chart grouping, not conformal unwrap/relaxation or arbitrary
cube-net unfolding. Different Box directions remain seams; higher angle may stretch.
Warped faces stay separate at0°, may join in angle mode if original950 triangle/area
validation succeeds. No source polygons/positions/groups or persistent schema changes.
Original private Box → grouped density → Pack → ONE native commit retained. All paint
channels still require explicit Clear paint; unsupported/stale/history/work refusal
atomic. Explicit Face atlas retains one island per face and exact small outputs.

Atlas face cap4096 (32×128), original20K face-corner budget retained. Shared Pack all
and Equalize density support4096 islands so large atlas remains editable. Manual955
Stitch still has its independent conservative128-face scope. Original <=128-island
packing gap2% and exact output retained; larger layouts use gap .2/ceil(sqrt(count)),
outer margin2%, SAME deterministic common-scale grid search (at most4096 columns).
At4096 charts this is~3.2px gap on1024 maps; no larger texture resolution claimed.

Same plane/cone grouping owner now indexes seed buckets for >128faces: max81 bucket
lookups/64 seed candidates per face (27 lookups for positive angle), then ORIGINAL
strict seed tests. Overloaded buckets conservatively leave extra charts separate.
Small fixed-plane output path unchanged; no iterative stitching/relaxation/optimal
packer. Host smoke4096-face original Add Plane:15° Auto34.6ms,0°44.4ms,Face16.7ms;
these are single local CPU observations, NOT iPad latency or a timing promise.

Seven new integrations cover4096-face Auto/Face, exact joins/geometry/peer ownership/
repeat/one checkpoint; large Pack/density and reduced wasted UV area; warped fallback/
disconnected planes; limits/refusals; actual1024-face history/paint/SaveOpen/GLB;
primary existing UI/angle forwarding; exact same requested download filename twice;
and shallow/sharp angle thresholds, fixed-cone drift and256-face fast path. Existing
128-boundary refusal fixtures893/895/949/951/953 moved to4097 without dropping any
atomicity assertion; prior128 success tests retained.951 panel fixture explicitly0°.
Original other runtime algorithms retained; full and publication proof follows.

Save audit: projectFileName/exportBasicProject already request EXACT chosen name,
no appended counter. Safari/iOS Downloads collision naming is outside this download
API. Current MDN primary compatibility data records showSaveFilePicker unsupported
in Safari/iOS; Chrome's API documentation explicitly says anchor-download fallback
cannot overwrite. No risky replacement/hidden internal save/new filesystem feature
added. Existing Save/Open/codec unchanged; regression proves two identical requested
names. Sources checked24Oct2026:
https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Window.json
https://developer.chrome.com/docs/capabilities/web-apis/file-system-access#polyfilling

DEVICE956: previously over128-face unpainted mesh → Object UV → Auto atlas15°;
check time and chart count. Compare0°/15° on shallow bends, sharper corners retain
seams; greater angles may stretch. UV Editor/Pack/UndoRedo; Paint and SaveOpen result.
New limits4096faces/20Kcorners, not unlimited. Next follow real iPad quality/latency
feedback before broadening unwrap;955 manual Stitch device gate remains separate.

## .955 — coplanar Stitch UVs; .953 and .954 user PASS — 24 October 2026 (Brisbane)

User explicitly953PASS and954PASS /nextbuild. Protect complete Edge Cut UVs,
UndoRedo/Paint/SaveOpen and screen-proximity Edge targeting, Flip/reselect, selected
neighbour toggle/Pencil paint selection and finger navigation.952 editor UI acceptance
also retained. Prior pending953/954 notes below are historical, superseded here.
Independent alpha929/smooth-metal reflection gates are not implied accepted.

Audit main488e34ee: no stitch exists. Original inspector owns manifold adjacency and
island membership; original Box projection supplies a canonical plane mapping;
original coplanar seed grouping951, grid Pack and native commit already exist.
Add Edge radial outer112.5° Stitch UVs, with all prior positions unchanged. Single
current selected shared edge; original button/action host in MeshHealth and original
radial one-shot completion. No new popup/raw input/history/mesh/triangulation owner.

First stitch supports TWO islands on SAME oriented flat source plane, native/plain/
independent unpainted Base meshes only;128faces/20Kcorners. Existing current charts
must each match canonical plane coordinates under uniform similarity/reflection.
Moved/rotated/scaled/flipped charts supported; internally distorted/warped/bent/
non-coplanar charts refuse. Original lower-face chart supplies the fit; move the other
into its plane frame, snap common vertex-ID corners to ORIGINAL exact anchor values.
All shared boundaries between that pair join; no spatial welding, per-face topology
changes or saved seam flags. Original grid Pack then repacks ALL islands with common
scale and commits ONCE. Moving chart density/orientation matches retained chart before
Pack; untouched chart shapes/relative density retained. Final inspector must report
EXACT intended two-to-one membership, no unrelated merges/splits. Same-island joined
edge no-ops; an internal slit refuses, as no whole-chart join can repair it.

All colour/roughness/metalness paint refuses before staging/history, with explicit
Object UV Clear paint guidance. Original unsupported target/history/finite/collapse/
Pack guards retained. No general curved unwrap, cube-net unfolding, optimal packing,
arbitrary overlap repair or paint resampling. Native source:boxlab corner schema,
geometry, project/history/export owners remain unchanged. Canonical Box is transient
validation/alignment only, not a replacement live UV mapping or parallel kernel.

Six new integrations: Cut→Stitch exact endpoints/geometry/peer isolation/repeat no-op;
rotated/scaled/mirrored either chart and source scale/translation; unrelated island
membership; non-planar/distorted/boundary/ambiguous/refused targets and history/work
atomicity; actual UndoRedo/Paint/SaveOpen/GLB; actual Edge callback and radial launch/
puck restoration. Original953/954 semantic checks retained. Old713/709 Edge inventory
now21, retaining all previous IDs and shared cross-mode positions. Focused new/Cut/
picking/radial/release35PASS. Full and publication proof follows. ONLY UV edit,
MeshHealth callback and gizmo functionality change; other runtime changes are reviewed
UV/Add/Multi/Lab reverse loader pins955 and shell/recovery. Main954/picker954/cage930/
Multi1.0/frozen bytes unchanged. No953/954 acceptance lost during seam work.

DEVICE955: UV Plane X2/Y1 → shared Edge Cut UVs → select SAME edge → Stitch UVs.
UV Editor shows one joined island; Pencil move moves both faces. UndoRedo steps through
stitch/cut separately. Move/rotate/scale an island before stitching; same flat patch
joins/re-packs. Paint after stitch, SaveOpen retains result. Already-joined repeat
no-ops; curved/same-cube-corner faces or painted targets refuse without changing work.
Next actual955 device feedback before expanding stitch/general unwrap; preserve
accepted953 cuts/954 picking/952 UI and all protected navigation/modelling behavior.

## .954 — screen-proximity Edge picking; supplied convex-edge report — 24 October 2026 (Brisbane)

User reports convex-position edges almost impossible to tap and newly flipped
edges becoming unselectable. Screenshot clearly952; current953 retains SAME main930
picker, so reproduced on current source, not dismissed as stale-shell behavior.
No953 Cut UVs PASS inferred. User952 UV-editor acceptance remains protected.
Exact uploaded Convex Edge.obj retained byte-for-byte at
 tests/fixtures/convex-edge-954.obj; SHA256
7822b8d3536771c3b5f80d73f3fac42110c385dd7a1723200d9e7a40c18778d4.
60vertices/84faces matches screenshot. Camera pose is not in OBJ; test cameras are
controlled reproductions, not a claim to recover exact screenshot view.

Audit: original main pickKindHits uses Three Line threshold .09 world units then
camera-distance order. On exact supplied geometry,12 chosen line midpoints ALL
select another camera-nearer neighbouring edge. Original proxy/display batching
and IDs are correct; no source topology/Flip kernel repair required. Selected-only
component-tap helper also greedily chose any selected edge within20px, even when
a different edge lay under the pointer. Pencil gate already delegates native pick.
Edge-paint owner independently used the old world-radius ordering.

Main's Edge-only branch now calls small read-only edge-screen-picking helper over
SAME rendered indexed line proxies,12 CSS pixels, screen proximity first, camera
depth for quantized quarter-pixel ties. Homogeneous frustum clipping before divide
and perspective-correct world interpolation; parent transforms and orthographic
cameras supported. No mesh.edges(), topology or source writes, cache/history/input
owner. Material.visible=false proxy convention retained; object/ancestor visibility
respected. Face/Vertex/Object ray paths unchanged. This is targeting, not a new
surface occlusion/back-face/Through-selection policy; no new hidden-surface guarantee.

Original selected-component Edge toggle now checks SAME native hit before removal;
unselected neighbours pass to main. Original Edge paint visible/through uses native
pickHits order and original dedup/first/all policy, retaining fallback for startup/
non-Edge fixtures. Same original listeners, propagation and gesture owners; no new
raw-pointer handler. Flip Edge geometry/history/radial/workspace/UV/paint/material
algorithms unchanged. New MAIN cache pin954 is intentional actual picker repair;
original main internal stamp and cage930/Multi1.0/frozen bytes remain unchanged.
Direct-bevel changes ONLY component-tap child cache key; shell/recovery/manifest
and reviewed main/child loader graph954. No blanket repinning.

Seven new integrations: exact supplied12 pre-repair failures→correct native pick;
ACTUAL original Flip Edge apply/rebuild/UndoRedo plus reselect new diagonal; scale/
projection/parent/DPR/12px bounds; clip/hidden ancestor/subpixel-depth behavior;
actual selected-toggle refusal/removal with no history; original Edge-paint native
event/visible/through delegation; real Pencil gate/paint owner release/cancel/finger
Orbit retention. Focused new+native Face/Vertex/floating-navigation/release38PASS.
Original assertions retained; full and publication evidence follow. Node Three/input
fixtures are not native iPad/WebGL rendered acceptance.

DEVICE954: SAME supplied mesh, deselect and tap circled edge and neighbouring white
edge; orbit/zoom and repeat. Flip eligible edge, deselect then reselect new diagonal;
UndoRedo keeps both geometry and picking usable. Try nearby multi-edge selection,
Pencil drag selection and finger orbit/pan/pinch without selection loss. Check953
Cut UVs separately when practical; no953 acceptance inferred from this bug report.
Next respond to954 device results before new seam/unwrap features. No topology
repair/triangulation workaround or forced cache-clearing needed for reproduced bug.

## .953 — selected Edge Cut UVs; .952 user PASS — 24 October 2026 (Brisbane)

User952 PASS protects repeated UV Editor entry/exit, main toolbar/VIEW and island
Pencil/history workflow after sibling-layer hardening. Prior951 atlas PASS retained.
No new acceptance of independent alpha929 or smooth-metal reflection gates inferred.

Audit main6cb66f1c: original inspector already owns manifold adjacency/union and has
canJoinFaces; original UV editor owns Pack and native commit/history. No authored
Edge-cut command exists. Add Edge radial outer67.5° Cut UVs using current original
SelectionBridge edge indices, with all previous tool positions preserved. Same
MeshHealth module hosts the one-shot button; no new popup/input/history/kernel.

Native unpainted independent Base meshes with complete matching UVs only. Exclude
selected actual edges from ORIGINAL inspector connectivity, require each selected
continuous UV edge's owners to end in different components, then original grid Pack
and ONE native UV commit. Complete boundary-to-boundary cuts or closed loops split
charts; incomplete slits refuse the whole action. Existing seams/boundaries no-op.
Every unselected connection is verified unchanged before checkpoint. Coordinates
persist as ordinary native UVs, not seam flags or a new schema. Repack affects ALL
islands with one common scale; source polygons/positions/relative density untouched.
No conformal unwrap, new flattening, persistent seam marking or stitch command.
20K corners / original128 packed-island limits; ambiguous/nonmanifold/same-winding
selected edges, stale target/history failure refuse before publication. Any colour/
roughness/metalness paint refuses and points to explicit Object UV Clear paint.
No silent pixel discard/rebind or imported material remapping.

Six new integration checks cover complete cuts/closed loops, mixed partial refusal,
existing seams/boundaries, original pack/work/target/history guards, read-only peers,
unchanged geometry and unselected joins, actual scene UndoRedo/Paint/SaveOpen/GLB
roundtrip, actual Edge callback/current selection/render and radial one-shot wiring.
Old713/709 radial inventory now includes the new20th Edge action, retaining ALL old
IDs and cross-mode placements. Other runtime source changes are reviewed reverse
UV/Add/Multi/Lab cache pins and shell/recovery keys953 only. Workspace952/main930/
cage/Multi-transform1.0/frozen bytes unchanged. Full/publication proof follows.

DEVICE953: Add unpainted UV Plane with X density2, Y1. Edge mode select its centre
shared edge → radial Cut UVs. Object → UV → Open UV Editor shows2 separated islands;
UndoRedo restores/reapplies cut; Pencil island move affects one side. Paint after cut,
SaveOpen retains result. Repeat cut on same edge adds no history; painted targets
refuse until explicit Clear paint. Existing cube face boundaries may already be seams
and correctly no-op. For multi-edge paths select the whole cut, not an interior slit.
Next follow953 tactile feedback; arbitrary seam marks/stitch/general curved unwrap
remain queued through original owners. Keep952 UI-loss acceptance protected.

## .952 — UV Editor layer/entry hardening; .951 atlas PASS protected — 23 October 2026

User951 PASS /nextbuild, with separate intermittent iPad Pro UI-loss report. Supplied
screenshot confirms951: workspace right section including Back to3D and main toolbar
buttons missing, while UV tile remains drawn. Do NOT treat atlas acceptance as UI-loss
acceptance or dismiss it because node tests pass. Original924 toolbar fix was accepted
but this is a recurrence with screenshot evidence; protect its header-above-viewport
intent. Exact intermittent iPad/WebKit compositor failure is NOT reproduced here.

Audit: no action intentionally hides main toolbar; workspace was a large absolute
canvas overlay inside WebGL viewport alongside backdrop/filter floating panels.
Only ORIGINAL uv-workspace changes: mount its one existing section beside viewport
under #app, use fixed viewport insets and header height variable with z9 below header10;
active-only viewport isolation retained via updated sibling-host selector (old nested
fallback retained for embedded/test host). Isolate/paint-contain canvas area; keep its
original canvas, controls, listeners and MeshHealth context/session/history callbacks.
Back to3D moves beside title; wrapping controls do not shrink out of short viewport,
workspace scrolls when needed. No force-GPU transforms, z-index escalation, duplicate
UI, modelling/UV/paint/history/navigation kernels or changes to original header owner.

Open measures immediately and again once on next animation frame after launch hides
source panel. Listen to visualViewport resize as well as window/ResizeObserver.
Close cancels queued frame and removes both resize listeners; existing capture/gesture/
image cancellation unchanged. Three new production-owner tests: real app/header/
viewport siblings and twelve open/close cycles using same nodes/actions; deferred and
visual resize pixel sizing/history neutrality/late frame/cleanup; CSS header ordering,
canvas containment, bounded overflow and single left-side exit. Original tests retained.
Cloud browser951 main fails WebGL context creation, so no full rendered or Safari/iPad
reproduction claimed. Repair addresses layer topology and entry sizing; iPad retest is
required before accepting intermittent disappearance as fixed.

Reviewed cache closure ONLY workspace → MeshHealth → shell plus recovery loader keys;
internal version stamps and unrelated951 UV/paint loader pins remain. Atlas950/951,
paint948, main930, cage930, Multi-transform1.0 and frozen snapshots unchanged.
DEVICE952: repeatedly open/Back to3D on iPadPro, verify full editor and main top-right
buttons/VIEW; pan/pinch/Pencil island edit and UndoRedo; return to3D then reopen.
Next follow952 UI feedback before further unwrap work; record exact repeat trigger if
loss persists. Other alpha929/metal reflection gates remain independent.


## .951 — Optional Coplanar atlas; .950 user PASS protected — 23 October 2026

User replies PASS /nextbuild after950: protect the supplied extrusion/scale Face atlas
repair and existing948 lit-paint acceptance.949 original warped failure stays recorded.
Audit: existing Box projection already gives matching UVs on adjacent same-direction
faces; original imported-uv-inspection owns manifold adjacency/union; density/Pack and
native UV commit/history already exist. No other live chart-joining atlas found; the
pathtracer xatlas dependency is unrelated. Add optional Object → UV → Coplanar atlas.

Both modes share original private Box → density → grid Pack → ONE commit pipeline.
Face atlas retains one island per face and exact950 outputs. Coplanar mode uses fixed
seed planes (normalized finite coordinates, oriented normal/planarity tolerance1e-10,
no accumulated neighbour drift), leaving warped faces isolated. Original inspector
gets opt-in canJoinFaces predicate; default behavior unchanged. Join only opposite
shared edge directions, matching Box UV endpoints, same seed plane and exactly two
manifold owners. Disconnected/coincident vertex positions and ambiguous edges never
join. No mesh edits, new triangulator/adjacency kernel, persistent chart metadata or
UV schema. Original950 preview fallback handles warped area; standalone density895
still planar.128-face/20K-corner limit and explicit clear-all-paint prerequisite stay.
This is conservative coplanar grouping, not arbitrary unwrap or optimal packing;
invalid self-overlapping geometry and general curved stretch are not solved.

Six new tests951 cover connected patch/seam endpoints/island editing; bends/warps/
same-winding duplicates/opposite faces/disconnected positions/nonmanifold boundaries;
exact supplied20-face OBJ (14 islands versus Face atlas20), scale/translation and equal average island density/separate
packed bounds; guards/refused history; actual UndoRedo/paint/project/GLB owner path;
actual panel forwarding/current-target/history guards. Focused new/949/950/density/
Pack/release32PASS. Full local/hosted and publication evidence follows below.

Reviewed cache closure refreshes UV inspector/edit/panel, UV workspace, paint import
ancestors and UV/Add/Multi/Lab loaders; functional changes ONLY inspector opt-in,
atlas owner and existing panel. Main/cage/Multi-transform1.0/frozen bytes unchanged.
Device951 remains pending: same unpainted supplied mesh → Coplanar atlas → UV Editor;
compare Face atlas's20 islands; UndoRedo, paint across a flat patch and SaveOpen.
Next act on951 feedback; alpha929/metal-reflection gates remain independent. Do not
infer general curved unwrap, arbitrary overlap repair or optional NOMAD device PASS.


## .950 — Face atlas warped-face repair; .949 device FAIL — 23 October 2026 (Brisbane)

User949 reports the Equalize-density planar/non-degenerate error after ordinary
extrusions/scales. Screenshot confirms949 and24verts/20faces, far below128-face cap.
Exact supplied Extrude and scale.obj reproduces rejection: first four polygons are
mildly warped (point-to-plane deviations≈.010–.013 local units). This is949's atlas
planarity restriction, not evidence of damaged modelling topology or a stale build.
OBJ exporter header892 is the retained internal writer stamp, not shell release.
Exact input retained as tests/fixtures/extrude-and-scale-950.obj; SHA256
07178d51ab561392fa508624d088460f33b1da57ed87617ede4138c09272b46d, identical to upload.

Original Face atlas first tries EXACT949 planar path. Only its planar/area refusal
requests the ORIGINAL buildUVPreviewGeometry({faceIndices:true}) owner, forwarded
explicitly by MeshHealth UV callback. Original triangle→face/vertex metadata becomes
transient local-corner lists; no triangulator, new adjacency or mesh mutation. Require
complete n−2 triangles per polygon, valid unique corner ownership, finite nonzero UV
triangle areas and consistent per-face UV orientation. Folded/collapsed candidates
refuse with face number; absent/failed preview refuses. Temporary geometry disposes
in finally on success/error. Same original density math optionally sums measured
normalized 3D triangle areas; standalone Equalize density RETAINS strict planar rule.
Original planar outputs/extreme scales remain exact; no blanket tolerance relaxation.

Final atlas still uses original Pack/commit, one island per source face and one scene
checkpoint; source quads/ngons/positions/groups and old/peer resources remain intact.
No permanent triangulation or schema/export/history/brush/lighting changes. Original
128faces/20Kcorner/pool/history/clear-paint guards retained. UI no longer calls atlas
planar-only; says curved faces may stretch. This is still projected per-face atlas,
not joined-chart/general UV optimization or a guarantee every folded face maps.

Five new integrations exercise exact user file with20 separated equal-density islands,
unchanged24 vertices/14quads/6ngons, temporary disposal and exact repeat; ordinary
extrusion+axis-scale reproducer at .01/1/10000; original UndoRedo/Paint/exact SaveOpen/
actual NOM and GLB UV+paint slots; unavailable/malformed/folded preview/refused history/
paint atomicity; actual panel forwarding/target guards. Original949 negative unavailable
warped-preview test retained; its UI wording expectation follows intended scope change.
Original895 standalone nonplanar refusal stays active. Focused new/949/density/Pack/
release26PASS; runtime dac0fc6 published with local+hosted2761PASS, Pages and20 live
byte matches verified below. Native test prepares through ACTUAL
writer's versioned paint-export owner (module-local WeakMaps); canonical JSON handles
cross-realm UV prototypes without weakening exact values. Bitmap shim is transport
only, not GPU/Nomad visual proof. Main/cage/Multi-transform/frozen bytes unchanged.

DEVICE950: SAME supplied model → Object → UV → Face atlas → Open UV Editor should
map all20 faces. UndoRedo restores/reapplies original quads/UVs; Paint/Done remains
scene-lit; SaveOpen and optional NOMAD sanity. Clear existing paint explicitly first.
Exact uploaded mesh now maps in automated real-owner path; actual iPad950 gate pending,
not inferred PASS.948 scene-lighting acceptance remains protected;949 warped failure
recorded. Next actual950 retest; don't ask user to permanently triangulate a valid box
model as a workaround or add a second modelling/UV kernel. Other chart/seam work queued.

## .949 — bounded Face atlas UVs; .948 user PASS — 23 October 2026 (Brisbane)

User PERFECT PASS948 protects committed colour-only scene lighting/Studio shadows,
active/inactive appearance, existing paint/layers/history/persistence and Channel/Lit.
Next audited deferred atlas request. Main e5bf44b3 has Box/Planar/Cylinder/Sphere/Torus,
density equalization and Pack all, but no joined-chart/general atlas solver. xatlas
is only an unused pathtrace dependency URL. No new external library/kernel imported.

Object → UV → Face atlas now stages ORIGINAL Box directional per-face projection,
ORIGINAL densityLayout with explicit one-island-per-polygon membership, then ORIGINAL
packedLayout. Only final corners commit through commitNativeUV: one native checkpoint,
read-only old/peer payloads, no source geometry/face-group changes. Repeat is an exact
no-op. Original projections/Pack/density math and Add automatic choices unchanged.

This is a FIRST bounded face atlas:1–128 planar polygons,≤20K corners, one island per
face, common average world-area density, existing .02 tile margins/gaps/grid packing.
It cuts every face boundary; it does NOT join charts, optimize packing, author seams,
or implement xatlas/general curved unwrap. Dominant-plane projection retains its
existing angular distortion; equal density fixes average area, not angle distortion.
Invalid/nonplanar/degenerate/over-limit and imported/procedural/modifier targets refuse.
This scope is visible beside the button, not hidden behind a generic Unwrap claim.

Any colour/roughness/metalness paint refuses BEFORE staging/history; UI disables Face
atlas with paint present and points to explicit existing Clear paint / Clear paint +
UVs. No silent paint discard, resampling or stale-resource rebind. Existing stale native
UVs can be replaced after clearing paint. Undo restores old UVs; paint reset remains a
separate undoable user action. Native codec, original Paint/Lit/SaveOpen/NOM/GLB owners
handle unchanged version1 source:boxlab face-corner payload. No schema/writer/history
or modelling kernel added; no automatic atlas on Add, no new UV pointer/UI owner.

Six new integrations cover concave/tilted/disconnected/subdivided planar faces,
non-overlapping separate bounds/equal average density/exact geometry,128-face limit/
scale/refusals, real original UndoRedo/idempotence/peer COW, explicit paint refusal/
clear/repaint, owner/history atomic refusal, exact native project/NOM/GLB UVs and
actual UV panel target/context callback. New+Box/Pack/density/reset/release30PASS;
no existing assertion changed. Published342f05b; local+hosted2756PASS, Pages and20
live byte matches verified below. DEVICE949 remains pending.

Surface audit found Lab samples' old914 UV import absent from the reviewed cache
manifest. Added that REAL dependency and refreshed its samples→Lab→index ancestors,
alongside original MeshHealth/Add/Multi UV import graph949 and shell/recovery keys.
Only UV mapper + MeshHealth functionality changes; other source changes are pins.
Main930/cage/Multi-transform1.0/frozen/948lighting/paint/export algorithms unchanged.

DEVICE949: plain cube or small planar-faced extruded mesh → Object → UV → Face atlas
→ Open UV Editor: separate face islands inside tile. UndoRedo restores/reapplies UVs;
Paint/Done retains accepted948 lit scene. Existing paint: explicitly Clear paint first,
then Face atlas/repaint. SaveOpen and optional NOMAD retain new UVs/paint.128 planar
faces maximum; nonplanar faces require other projection or future chart unwrap.
Next:949 device feedback, then scoped atlas/chart improvements or Edge seam authoring
audit. General joined-chart unwrap remains queued; no automatic kernel replacement.

## .948 — committed colour lighting; .947 user PASS — 23 October 2026 (Brisbane)

User reports .947 PASS: protect visual layer selection/thumbnails, blend/opacity/
visibility, history/persistence and bounded LEFT dock. Continue requested repair:
colour-only UV paint/image/AO composites must rejoin scene lighting after Paint Done.
Audit main d17be438: original createCommittedPaintSurface only selected Standard for
valid roughness/metalness; colour-only intentionally stayed Basic. Studio shadow flags
were queued after material creation and could be copied too early. No missing light,
new rendering engine or second material owner is required for this specific defect.

Original committed surface now always calls its existing Standard material path for
valid channels. Colour remains exact sRGB albedo, white factor, default roughness1 /
metalness0; no scalar maps/resources invented. Stale scalar is omitted; stale colour
still refuses. Same original geometry/UV/lifetime and async identity guards. Studio
sets original body cast/receive flags synchronously before async surface creation,
so both active and inactive/locked paint replacements inherit shadows regardless of
digest/frame order. Existing Studio lights/rig/floor and reflection pool unchanged.
Paint Channel remains intentionally unlit while editing; Paint Lit preview unchanged.
Existing saved colour projects gain lit display on reopen/rebuild without migration,
resource/history/pixel/export changes. No new AO bake, general atlas unwrap or claim
that the older smooth-metal reflection report is resolved by this colour-only fix.

Four new integrations cover512/1024 exact owned sRGB pixels/UVs/shadow flags/disposal,
original Studio active+inactive/locked path BEFORE queued refresh, rebuild/diagnostic
cleanup, actual Paint Channel→Done→lit and exact Save/Open without extra history,
stale/replaced/body-loss suppression. Original920/923 colour-only Basic assertions now
require requested Standard fallback while retaining exact pixels and absent stale
scalar map; live Channel expectations remain Basic. Original904/909 committed display
checks retain exact pixel equality and now require private lit texture ownership, as
already used for scalar-lit surfaces. New+nearby paint/layers/scalar/
reflection/release30PASS. Published runtimea2453a6; local+hosted2750PASS, Pages and19
live byte matches verified below. DEVICE948 appearance/shadows remain pending.

Reviewed entire surface→painter/render/export→Lab reverse loader graph948 and shell/
recovery keys; parent/export edits are cache pins only. Main930/cage/Multi1.0/frozen,
brushes/history/project/export algorithms unchanged. Actual GPU/iPad shadows and
appearance remain DEVICE948 gate, not established by Node material/texture tests.

DEVICE948: paint a UV cube in Colour only, Done→Studio, orbit for shaded faces; add
another mesh and switch selection, shadows/lighting remain on both. Reopen existing
painted .boxlab; compare lit display and paint unchanged. Paint Channel remains flat;
Lit preview/Done restore scene shading. UndoRedo remains in Paint; .947 layer list
remains accepted. Next narrow work follows948 device feedback; keep independent
alpha929/reflection gates and general atlas unwrap request visible.

## .947 — visual Paint layer stack; user946PASS — 23 October 2026

User reports946PASS: protect explicit undoable Clear paint / Clear paint + UVs,
stale-binding recovery/reproject and original resources/history. User now prioritizes
a Procreate-style layer list; atlas unwrap remains deferred, not implemented by Pack.
Audit current8c98072: all layer operations already belong to original Paint core and
UI controls; only dropdown presentation existed, no thumbnail/list owner.

Replace visible layer dropdown with compact top-first list in existing272px LEFT
dock:64px content thumbnails displayed40px over checkerboard, name, unique1–2-letter
blend code, opacity%, visibility toggle, selected blue row and image/mask labels.
Tap row to select; blend/opacity opens original Selected layer settings below list.
Original hidden select/visibility nodes remain event transport for original owners
and regression contracts, not duplicate visible controls. + Layer/+ Image remain
beside heading; image edit/conversion moves into selected settings. Original rename,
opacity, blend, order, delete, merge, flatten, masks and image actions retained.
Base visibility/blend/opacity stay immutable; scalar channels hide colour stack;
AO staging disables row edits. No new paint schema, budgets, history, compositor or
modelling owner. All original protected gestures/Multi1.0/frozen files retained.

src/paint-layer-list.js is presentation only; viewport painter exposes owned tiny
layerThumbnail snapshots of committed raw colour/alpha, before layer opacity/blend/
mask. Area reduction includes thin marks and alpha-weighted RGB, flips UVv0-first
rows for top-up previews, caches by immutable pixel identity using session WeakMap.
No full texture bytes exposed to DOM; no thumbnails serialized or history entries
for browsing. Updates after original Pencil release/actions/history reopen, clears
on close. Canvas thumbnails are content previews, not final composites or mask maps.

Five new tests cover all26 unique blend codes, alpha/thin/orientation/ownership,
actual UI row order/content/mask/rename/blend/opacity, visibility one checkpoint,
UndoRedo/reopen/SaveOpen, stroke Cancel and scalar/AO/close guards. Original905/906/
928 targeted19PASS. Headless Chromium rendering of actual markup/styles/list module
with fixture metadata verified no overflow at272px dock /1024 and390 viewport widths,
selection settings/visibility and screenshot inspection; real painter/history tested
through original integration harness, no iPad acceptance inferred. Screenshot is QA
fixture only; original app/session layout owners unchanged. Runtime789924e is
published; local+hosted2746PASS, Pages and20 live byte matches verified. DEVICE947: layer taps/strokes/previews; blend/opacity/visibility; ordering/
image+mask selection; UndoRedo/SaveOpen and left dock scrolling/Done on iPad.

## .946 — paint / UV restart; .945 user PASS — 23 October 2026

User explicitly reports **945 = PASS**: protect higher-resolution AO and its existing
preview/cancel/apply/history workflow. This supersedes earlier pending945 notes;
no implication of perfect AO on all meshes or acceptance of unrelated open gates.

Audit main d0c1400: original UV projections and Pack all exist, no paint reset and
no general atlas unwrap. xatlas appears only in pathtrace dependency URL; Pack all
arranges existing islands and does not generate an atlas. Keep atlas unwrap as a
separate future narrow task through original UV/history owners.

Object → UV now exposes Clear paint (keeps UVs) and Clear paint + UVs (choose a
projection again). Both work with stale geometry/UV bindings without opening Paint.
All colour layers/masks/images/AO plus roughness and metalness resources detach in
one original scene checkpoint; shared resources/copies remain intact. No rebind of
old pixels, no geometry edits, no automatic discard on UV edits. Undo/Redo restores
exact resources/UVs. Reset is for independent BoxLab meshes; imported GLB materials,
linked/procedural/locked/reference objects are refused. Existing projection Base
restrictions remain. Viewport refresh uses original render-mode owner. Stale paint
errors now direct to Object → UV → Clear paint.

Four new946 tests cover all-channel stale recovery and reopen, actual UndoRedo/COW,
stale UV removal/reproject/repaint, blank native SaveOpen, no-op/refusal atomicity,
and original panel callback/render delegation. New manual gate: reproduce stale
paint → Clear paint → Paint; clear both → Box/appropriate projection → Paint;
UndoRedo reset and SaveOpen blank/repainted result. Atlas generation not shipped.
Release graph946 reviewed; Multi1.0/frozen files unchanged. Runtime9af9a37 published;
local and hosted2741PASS, Pages and20 live byte matches verified. Device946 pending.

## .945 — higher-resolution AO and cancellable quality jobs — 23 October 2026 (Brisbane)

User944PASS with explicit poor/patchy AO quality exception. Protect the existing
preview/Apply/Cancel/layer/history/persistence workflow; AO appearance is NOT accepted.
User authorizes higher resolution /nextbuild. Audit main6ddd9d2: actual bake64²/16
rays only;1024 colour texture was just interpolated shade. Existing pathtrace-only
remote BVH is unrelated to this CPU baker; no additional kernel/library imported.

Original baker now has ONE generator tracing kernel. Legacy bakePaintAO remains
synchronous, exact64/16 outputs and8M work cap/128 maximum retained. Async high path
permits≤256²/64 rays with a separate FIXED128M conservative ray/triangle-work cap;
original2M UV scan cap/20K triangle bound retained. No unbounded caller work limit.
Chunk events every65,536 visited triangle candidates; runner checks AbortSignal and
yields to browser timers after approximately8ms accumulated work between events.
Ray preparation/UV raster remain bounded synchronous setup; no hard frame-time or
M2 latency guarantee. Trace and final face-safe transfer share same scheduler.
Cancellation drops staged data; source geometry untouched. Owned domain labels reused
for transfer instead of rasterizing low grid twice. No new triangulation/UV raster/
adjacency/ray kernel. Original hemisphere/radius/bias formulas and sampling pattern
unchanged, merely more positions/directions. No denoiser or all-patchiness-solved claim.

Paint AO Quality: High(default)256²/64 samples; Medium128²/64; Quick64²/16. High has
16× baked pixels and4× sampled directions versus944 (up to64× sampling work for the
same coverage/mesh). Geometry/occlusion can require fewer actual intersection visits;
cap refuses complicated layouts, suggest Medium/Quick or simpler mesh. Existing
colour512/1024 textures, source/tip/scalar resolutions, layer/resource/File/export
budgets and schemas unchanged. Old saved AO pixels stay as-is; hide/delete old AO
layer and rebake to compare rather than stacking two shadow layers.

Original Paint session stages async job with progress/Cancel; pending job blocks
paint/layer/channel/quality edits while fingers navigate. Cancel, Done/close/body
loss/history abort it; late results cannot publish into a new/stopped/replaced job.
Fresh mesh-position/UV/current-resource and original pool guards precede preview;
Apply remains ONE original checkpoint/COW commit to an editable Multiply layer.
State flags are transient only; no persistent AO recipe or new history owner.
Quality is session UI preference, not saved project metadata. Existing Quick remains
byte-identical. Same-face coverage transfer still excludes atlas neighbours; thinner
UV faces now get actual256-grid samples rather than borrowing another face's shade.

Six new tests cover genuine256/64 grid and finer shade levels, exact asyncQuick parity,
new thin-face coverage and isolation, progress/abort/pre-abort/invalid quality,
actual painter cancel/close/stale/retry/checkpoint/pool/work refusal, actual UI default/
Cancel while busy/Done late-result suppression/Quick comparison. Original943+944 eleven
and reviewed release five pass. No original assertion relaxed; old943 size129 and
8M refusal checks remain active. Read docs/paint-ao-quality-945.md. Published bc04adb6; local+hosted2737PASS,
Pages and20 live-file matches verified. All changed AO/painter/shell reverse loader pins945 reviewed; main/
cage/Multi1.0/frozen/modelling/UV/project/export algorithms unchanged.

DEVICE945: on SAME recessed model hide old AO, Quality Quick→Bake/inspect/Cancel;
High→Bake/inspect at same Reach/Strength, compare detail/banding and wait time. Cancel
DURING High and confirm no layer/history; rebake/Apply then Layer opacity/visibility,
Paint UndoRedo and SaveOpen/native shading. Use Medium if work guard refuses High.
Actual iPad smoother-result/latency acceptance pending; alpha929/reflection gates
independent. Next narrow improvement follows user comparison; do not guess a light
source or silently smooth unrelated UV islands to hide remaining defects.

## .944 — editable AO Multiply layer preview — 22 October 2026 (Brisbane)

Base main0a4e094 /943 audited. No existing AO UI/layer transaction found. New small
paint-ao-layer helper calls the original943 baker at64²/16 rays and original UV
filter-domain raster at64 and current512/1024. Same-face, coverage-aware bilinear
transfer renormalizes only matching source-face samples; atlas neighbours never
contribute. Uncovered/unsampled thin faces stay transparent. Radius remains a
fraction of LOCAL object diagonal; no world-transform/scene-neighbour/ground/SSAO.
Colour Multiply uses existing byte-space compositor, not a physically linear PBR AO
slot or high-resolution ray bake. Current colour/scalar/source/tip budgets unchanged.

Original painter owns transient AO preview, pool validation, one Apply checkpoint,
COW resource assignment and selection. New layer is ordinary editable raster named
AO n, Multiply, user Strength as Layer opacity; existing visibility/mask/eraser/paint/
Delete/Merge/Flatten/history/SaveOpen and flattened native/GLB writers remain owners.
No saved AO descriptor/recipe/schema or new writer/history/gesture/modelling kernel.
Preview never assigns object colourPaint or enters Save/history; Cancel/Done/history/
body loss discards it. Apply rechecks live positions/UV binding/current target and
pool before checkpoint; failures keep committed resources/history unchanged.

Compact LEFT Paint → collapsed Ambient occlusion: Reach5–100% (default25%),
Strength0–100% (default65%), Bake AO preview, Apply AO layer / Cancel AO. Preview
blocks paint and layer/channel edits; fingers still navigate. Apply selects AO layer;
existing layer opacity/visibility can change strength afterward. Existing Undo/Redo
retains Paint with ORIGINAL selection rules (Redo may keep Base selected; select AO).
Image placement must Apply/Cancel first; image sources/scalars stay independent.
Three-overlay cap remains; merge/delete to free a slot. Bake defaults64/16 fixed;
8M ray-work and2M UV-scan limits refuse complex/overlapping/out-of-tile layouts before
resource/history changes. Final transfer≤4 texel samples per512²/1024² destination.
No interactive cancellation during the bounded synchronous calculation or iPad
latency/RAM/appearance claim. Small low-poly UV meshes first; convex cube may show
little/no darkening. Concave/recessed geometry is the meaningful appearance test.

Important failed approach: manager.objects/target getters call saveActive and CLONE
the active mesh. Reference identity cannot establish unchanged AO source. Original
UV key plus exact serialized live vertex content guard the candidate; do not add an
identity-only check or mutate the manager to make such a check pass. Temporary debug
reason text removed. No accepted manager/mesh/export algorithm changed.

Six new integrations pass:512/1024 domain-safe output/source preservation; transient
preview/Cancel/Apply/opacity/visibility/scalar/peer isolation; actual1024 UI+original
Paint history+SaveOpen+exact NOM/GLB PNG; checkpoint/pool/deformed-source/close refusal;
scalar/mask/full stack/complexity guards; retained images/staged mutual exclusion and
Done discarding unapplied AO. Original nearby943/938/942 tests16PASS; release5PASS.
Read docs/paint-ao-layer-944.md. Published e43997b1; local+hosted2731PASS, Pages and20 live-file matches verified. User942PASS remains
protected; /nextbuild is not AO device acceptance. Alpha929/reflection gates separate.

DEVICE944: simple recessed UV mesh → Paint → Ambient occlusion → Bake; orbit,
Cancel retains previous paint. Bake→Apply creates AO layer, adjust Layer opacity/
Visible; UndoRedo keeps Paint, select AO if needed; SaveOpen/native export keeps shade.
Next: actual iPad quality/latency feedback, then narrowly refine AO quality/coverage/
work budget as evidence warrants. No automatic further AO feature before device gate.

## .943 — read-only object AO bake foundation — 22 October 2026 (Brisbane)

User .942 PASS remains protected. Audit found no existing AO baker. New
`src/paint-ao-bake.js` uses original preview triangle ownership/triangle graph,
original paint-filter-domain texel raster and Three Ray.intersectTriangle. The
filter domain optionally returns its existing transient triangle map; ordinary
brush callers retain exact return shape and allocations. No second triangulator,
UV rasterizer, adjacency, brush, history, scene resource or export owner.

Pure synchronous object-local bake returns owned linear R8 visibility and separate
coverage, UV-v0-first. White=unoccluded; uncovered texels white/coverage0. Deterministic
cosine-weighted hemisphere samples, double-sided same-object blockers, source winding
normal, normalized object-diagonal radius/bias. Size16–128/default64, samples4–64/
default16, radius .001–2/default.25 of diagonal. Conservative8M ray/triangle-test
preflight plus original2M UV scan cap; excess complexity refuses with no scene writes.
Normalized private graph points only; source mesh/UV/geometry remain unchanged.
No scene-neighbour, ground-plane, world-transform, rendered SSAO or albedo bake yet.
No main-app AO import/button/resource/persistence/export change or device-performance
claim. This intentionally low-resolution foundation is NOT a new paint resolution.

Five new regression tests cover opt-in exact ownership, white open plane/coverage/
determinism/copy isolation, facing blockers/radius/double-sided rays, supported scale/
translation/rotated UVs, stale/invalid/overlap/work refusals and source preservation.
Tiny1e-8 source fixture was rejected by the ORIGINAL preview builder before baking;
scale tests use accepted .01–1e8 geometry instead, no builder tolerance change.
Read `docs/paint-ao-foundation-943.md`. Main painter reverse loader chain + shell/
recovery pins943 reviewed; Lab/main/cage/Multi1.0/frozen algorithms unchanged.

Next: original Paint layer/history transaction for an explicit non-destructive AO
Multiply layer, with cancellation/stale/pool/checkpoint guards and visible controls,
then iPad appearance/latency testing. Do not imply AO UI acceptance from pure tests.
Alpha929/reflection-preview gates remain independently unresolved. No new AO hands-on
test exists in943; existing Smudge/Paint UndoRedo/SaveOpen remains the nearby baseline.
Published runtime3feb3609; local+hosted2725PASS/0FAIL/0skip, Pages and20 live-file matches verified. See publication proof below.

## .917 — roughness data / project foundation; .916 user PASS — 2026-10-19

User916PASS protects compact LEFT Paint/sections/Done, colour/image Pencil cycle,
Object radialUV projection/editor/exit and Mesh Health repair baseline. Audit current
ddf240f6: only sRGB colour resources exist; imported scalar writers already own map
export. Add separate R8roughness resource16–512 axes, linear data/UV-v0-first/binding,
owned capture/encode/decode, committed read-only sharing convention. Exact schema,
canonical original project bytes, dedup4MiB unique/8MiB expanded and predecode budget/
ref validation. Scenev6 ONLY with roughness; mandatorycolourPaintVersion delegates
original colourv1–5 envelope to unchanged owners. Without roughness exact legacyJSON/
version retained. UV envelope stays UV-only; original32MiB file + colour budgets stay.
Original scene snapshot/restore/addMesh/single+Multi Duplicate share resource, edits
replace; atomic Open corruption and render failure retain scene/resources/history.
Join refuses scalar-only paint; linked nativeUV guard retained. Shared export mesh
resolver refuses roughness-bearing OBJ/GLB/NOM (including alongside colour) instead
of silently dropping unsupported channel. No writer/provenance/geometry/brush/UI
kernel added. Six new integration tests cover data bytes, all legacy colour transports,
quotas/refs/predecode/ownership, actual history/Duplicate/File/Open/rollback and writer/
Join refusals. Full suite/publication follow. Docs: roughness-resource-917.md.
Actual resource/codec/metadata/guard + complete parent/Lab graph917; painter UI only
parent pin, retains accepted916 left dock/UV access. Multi1.0/frozen/UV914/colour915/
brush/projection/layout/modelling kernels unchanged. No roughness controls/render/
export/layers/displacement parity claim. No new device roughness test possible yet.
Next original scalarPNG + NOM/GLB material export adaptation with async capture/binding/
combined material identity tests, then visible channel/preview through original painter.
Manual nearby: existing colour paint SaveOpen/Duplicate; do not ask synthetic R8 fixtures.

## .916 — compact left Paint + Object radial UV; .915 PASS — 2026-10-19

User915PASS protects linkedRGB/HSB/hex and prior paint/UV. User explicitly requests
Paint left/tidy because bulky UI obstructs mesh, plus dedicatedUV in Object radial.
This user direction takes priority over roughness work; audit only, no roughness
resource/schema changes made. Same tool-session-ui owner special-casesuv-paint as
left8px/top12px/272px bounded scrolling dock, keeps original footer/buttons intact,
skips wide action reparenting; next tool clears width and original centred placement
returns. Shared positioner/wide-layout732 unchanged. Painter re-groups SAME controls:
colour/size/opacity/layer/Add exposed; brush/RGBHSB/layer settings/masks collapsed,
image controls staged only; sticky UndoRedoDone. No pointer/brush/resource changes.
UV outer90°/230px added preserving other Object sectors; newuvToolsBtn launches SAME
Mesh Health UV owner inuv-tools session, titleUV and diagnostic nodes hidden. Projection/
workspace/history/payload/Close owners unchanged; Refresh stays visible. Mesh Health
mode hides UVs and retains repairs. UV-only reports skip health analysis and refresh
on context/history changes. Close old mode before switching IDs; original radial/
background close adapters includeuv-tools. No second editor/kernel/history.
Two new integration checks + updated original radial/workspace harness retain semantic
checks; full suite/publication follow. All6 changed owners+shell/recovery916; unchanged
paint core/budgets913/colour915/UV mapper914/Multi/frozen/modelling/shared layouts retained.
Read docs/paint-uv-layout-916.md. Next DEVICE left dock footprint/sections, paint/mask/
image placement; ObjectUV project/editor/Back/Close and Mesh Health repair regression.
Then resume independent roughness data-resource/explicit transport foundation.

## .915 — precise paint RGB / HSB / hex; .914 user PASS — 2026-10-19

User914PASS accepts preceding Cylinder/Cone/upright Revolve UVs, UV Editor/history/
SaveOpen and repeated On surface images manual list. Protect914 UV +913 repeat-add
behaviour and earlier surface placement, masks/layers/paint/native exports. Audit
0a7ba302: production paint has only browser swatch, no numeric RGB/HSB editor.
New small paint-colour-controls binds ORIGINAL input, sRGB0–255 / HSV hue0–360,
saturation+brightness0–100%, hex optional#; shorthand only commits on change.
Hue survives grey, saturation survives black; invalid/partial/range entries never
publish and revert on commit. Same swatch input event owns stroke cancel/rollback;
no pointer/history/paint kernel or resource/codec/export change. Numeric controls
follow original mask/image disabled state. Collapsed foldout, original swatch retained.
Brush preferences are session UI only, not object/save metadata. Three focused actual
UI/pixel/history/project/native tests added; full suite/publication follows.
Only painter UI/new helper and shell/recovery keys915; core/budgets913/UV914/frozen/
Multi1.0 remain pinned. Read docs/paint-colour-controls-915.md for owner audit.
Next DEVICE setRGB/HSB/hex, paint, picker sync and grey→colour/black→colour; mask
colour controls disabled; history/image placement remains accepted. Then independent
roughness DATA-resource + explicit scene transport foundation through authoritative
owners, followed by visible controls/preview; no sRGB blends for data/normal maps,
no arbitrary native-UV material metadata or new writer. Other material slots queued.

## .914 — Cylinder UVs for cones and upright Revolves — 2026-10-18

User requested Cylinder UVs for Revolve/cylinders/cones and completion up to the
next manual gate before pausing overnight. Audit: applied Revolve has revolveProfile
(not curveProfile), already eligible in Mesh Health; constant-radius/axis-side
checks in the original Cylinder mapper were the refusal. Extend THAT mapper only:
ordinary cylinders retain exact measured-edge strip/two-cap layout; fallback recovers
regular concentric world-Y rings and their single profile chain from Base topology.
Angular seam plus measured radius/height profile distance supports taper, pointed
ends, shoulders and return walls. Pole U splits per face wedge; n-gon caps stay planar.
No geometry, recipe, modelling/gesture/history/export kernel changes. Same native
corner payload, commit, original UV edits, Save/Open and GLB/NOM writers. UI explains
upright cylinder/cone/Revolve scope. Tilted/elliptical/twisted/branching/malformed
and procedural/modifier/imported contexts still refuse atomically. Not arbitrary-axis
projection, remeshing, auto-bake, zero-distortion or automatic packing. Closed profile
loops are unsupported. Four new tests cover native cone3–64 sides/multiple bands,
huge/tiny scale, original Revolve owner output with poles/taper/shoulders/return walls,
no geometry/metadata mutation, one Undo/Redo/idempotence, UV edits/codec/actual native
and GLB values, atomic refusal and retained original cylinder layout. Entire changed
UV/parent/Lab graph and shell/recovery keys914; other module pins retained.

Next DEVICE: Add+ Cylinder and Cone → Mesh Health → UVs → Cylinder UVs (Y), inspect
UV Editor; apply upright Revolve and repeat; Undo/Redo and Save/Open, paint/export
as desired. Also retest913 two images in SAME On surface session, first preserved,
second independent. No new PASS inferred; first912 placement remains protected.
Material-channel work stays queued behind these manual gates. User pausing overnight;
continue from repository tomorrow, no further automatic build needed tonight.

## .913 — repeated surface image quota repair; .912 partial PASS — 2026-10-18

User912PASS first surface image; explicit second-add failure. Actual912 UI reproduced:
16px second image works; second1024² source fails8MiB preflight (decoded source4MiB
alone). No user's file supplied; quota explanation verified, device retest required.
Same stack/resource/pool owners select bounded image-capablev3 profile24MiB unique /
48MiB expanded; raster-only8/16 retained. Three1024² sources+encoded+cache+base/flat/
masks fit≤23.75MiB resource. Original source dimensions/bytes,512² maps,three-overlay
and32MiB file limits unchanged; no downsizing, new schema/history/kernel or performance
claim. Original8MiB transport threshold retained: larger images use EXISTING scenev5
shared-byte codec; strict per-resource/ref/canonical/predecode/atomic refusal retained.
Failed pool upgrades cannot publish buffers or raise allowance. Image errors now also
appear inside active panel. Read docs/paint-image-repeat-913.md. Four new focused real
UI/same+different1024²/File/codec/native/quota checks added.908/912 image budget fixtures
updated to genuine24MiB overflow; all raster-only8/16 assertions retained. Local
Node24.19.0 full **2574 PASS / 0 FAIL / 0 skipped**; publication verification follows. Resource/pool and parent/Lab graph913; surface912/projector911/
source907/Insert437/brush/protected modelling/Multi/frozen retained. Native writer only
parent paint-export pin changed. Next DEVICE two/three adds in same session, edit second,
UndoRedo/SaveOpen; material work follows acceptance, not an inferred blanket912PASS.

## .912 — surface-relative retained images; .911 user PASS — 2026-10-18

User911PASS protects Project from View/picker/Pencil/navigation/persistence/history.
Audit a647d08f: reuse911 projector and908/909 storage/pool; new surface frame uses actual
Insert437 alignment/cycle and907 orthographic camera capture, no new geometry kernel.
+ Image/Edit image → On surface → pick selected mesh. First tap places; then tap-cycle
Move/Rotate/Scale, Move follows original hit/triangle normal. Planar65% contact guide;
lift regenerates exact UV mesh preview, Apply commits ONE original scene checkpoint.
Preview never assigns object colourPaint or enters Save/history; original preflight,
commit/COW/export and .911 front/occlusion/UV/work limits retained. Cancel/close/layer/
body loss restores committed work and controls, guide disposed. Back to view preserves
accepted .911 path. Edit / On surface starts fresh anchor/default size; persisted source/
projection/frame/cache support re-placement, not automatic old anchor/spin/scale resume.
Same scene/project schema and flat native handoff. No continuous curved raster while
contact, seam-safe wrapping, larger budgets or iPad performance claim. Read
docs/paint-image-surface-912.md. Seven focused new checks cover actual frame/guide/
preview/UI/history/limits/curved Sphere UV+Save/native PNG. Node24.19.0 full
**2570 PASS / 0 FAIL / 0 skipped**; publication verification follows.
Changed painter/core/new helper graph912; projector911/source907/stack908/pool909/native
writer910/Insert437 and protected modelling/Multi/frozen retained. Device912 gate pending.
Next surface interaction feedback, then audit material-channel slots/placeholder plan.

## .911 — retained image Project from View; .910 user PASS — 2026-10-18

User910PASS protects independent duplicate paint in Nomad, clearing external gate.
Audit b0fd19a8: source/placement907 + retained image stack908/pool909 already present;
missing real picker/overlay/visible-front raster. Connect SAME painter/input/history.
+ Image PNG/JPEG ≤1024²/2MiB;65% screen guide, Pencil Move→Rotate→Scale tap cycle uses
original Insert437 function; fingers navigate behind image. Project captures current
camera/body frame; original UV triangles/Three rays enforce75° front and scene/self
occlusion BEFORE texels. Refuse sampled overlapping/cross-tile UVs and bounded work.
Paired908 image recipe+raster append/replace, original preflight/checkpoint/COW; Edit
image reprojects retained source FROM CURRENT VIEW, retains mask/blend/name/order.
Cancel/layer change/close/stale async preserves committed work, original Undo exits
Paint. Same .boxlab codec/source persistence/flat NOM+GLB; no new schema/history/kernel.
Screen-projector gestures are not tangent-following surface decals. Three overlays,
8MiB unique/16MiB expanded retained; complex scenes may refuse; no seam-safe/performance
claim. Read docs/paint-image-project-911.md. Seven focused actual raster/UI/persistence/
export tests PASS; Node24.19.0 full **2563 PASS / 0 FAIL / 0 skipped**. Publication
verification follows. Changed painter/core+new projector/
overlay graph911;907/908/909 storage,910 native exporter and protected modelling/Multi/
frozen retained. Device911 gate pending. Next hands-on Project feedback then surface-
relative placement; material slots/UI polish follow product direction.

## .910 — native paint texture-name collisions; .909 viewport PASS — 2026-10-18

User909PASS protects duplicate paint release/Done/SaveOpen/Undo; NOMAD exception:
copy adopts original paint. Screenshots show909/green copy strokes in BoxLab, absent
in Nomad. Auditc1b350e0: prepared PNGs/material+image indices already distinct, but all
paint textures namedBoxLab paint.png. Repair authoritative native writer name registry:
NFC/case-folded collision names get numeric suffix for DIFFERENT image indices; equal
images keep sharing, unique names and existing aliases retained. Export-local only;
source bytes/names,890 exact image dedup, factors/UV/offsets/24MiB budget unchanged.
Four actual NOM/File/SaveOpen/async/dedup/mixed-name regression tests PASS. Consumer
name caching is an inference; actual Nomad device retest remains required. Read
docs/paint-nomad-duplicate-910.md. Native/File/Lab loader graph910; viewport/resource/
history/pool909 and protected Multi/modelling/frozen unchanged.
Next DEVICE re-export original+green copy from910; confirm distinct paint in Nomad,
then second export after further copy painting. If persistent inspect actual NOM bytes;
no invented native fields. Then resume original image projection UI plan.

## .909 — duplicate paint release fix; .908 user FAIL — 2026-10-18

User: duplicate paint disappears on Pencil release. Reproduced original Duplicate +
actual UI,3layers: whole-resource quota double-charges unchanged base/layers/flat and
refuses8MiB commit. Existing direct-assignment Duplicate tests missed actual release.
Repair SAME paint pool: exact canonical buffer-content dedup,8MiB unique /16MiB
expanded resource cap. Explicit scenev5 shared-byte transport only when inline>8MiB;
old scenev1–4 encoding retained below limit, complete predecode/schema/ref guards.
Original history/Undo/Duplicate/atomic File Open and flat NOM/GLB unchanged. All paint
commits preflight same pool, including opaque; failed commit restores buffers and
keeps Paint panel open. Five new regressions cover real single+Multi copy paint/release,
committed display/history/actual SaveOpen/re-edit, corrupt pool+both budgets/atomic
rollback, genuine limits/staged add and recoverable UI refusal.906 budget fixture
now uses genuinely distinct data; quota/rollback assertions retained. See
docs/paint-duplicate-909.md. Changed owners/parent/Lab cache909; stack/image908,
source907/brush905/blend903/Insert437/protected Multi/frozen/modelling retained.
Latest devicePASS906;908 duplicateFAIL recorded;909 device retest pending.
Next device duplicate release/Done/SaveOpen/Undo, then resume Project from View UI.

## .908 — retained image layers in original resource/project owners — 2026-10-18

Auditfa81af3d:907 input/placement isolated;903/904 strict raster-only storage. Extend
SAME stack/resource/pool to explicitv3 and sceneprojectv4. Image recipe retains original
encoded+decoded source, placement and affine capture frame, separate surface raster.
Paired image+preview append/replace APIs; generic colour pixel edits refuse images.
All source/cache/mask/flat/base bytes charged to existing8MiB pool BEFORE decode;
legacy projects and nativeUVv3 unchanged. Original scene history/Undo/single+Multi
Duplicate/atomic File Open and flattened NOM/GLB retained. Existing painter supports
v3 controls/masks with image label and colour-stroke guard, no implicit bake.
Eight focused actual codec/history/File/painter/UI/export checks PASS. No new image
picker/Project UI, facing/occlusion rasterizer or rendered/device claim yet.
Source+placement907/brush905/blend903/Insert437/protected modelling/Multi/frozen retained;
changed owners and parent/Lab loader graph908. Read docs/paint-image-resources-908.md.
Next visible picker/overlay/Project via original UV geometry and current viewport input,
front/angle/scene/self-occlusion before texel acceptance, atomic recipe+raster commit.
Manual: existing paint/masks Save/Open/continue, UndoRedo, duplicate/export sanity.
Latest user906PASS protected; no907/908 devicePASS inferred.

## .907 — editable image source and placement foundation; .906 PASS — 2026-10-18

User906PASS protects mask/Pencil/navigation/history/project behaviour. Audit remote
4778567c and existing read-only UV image892/Insert437 owners. New isolated image
source importer retains original encoded PNG/JPEG + owned decoded RGBA, preflight
2MiB/1024² before bitmap decode, exact dimensions, async snapshot and cleanup.
Camera placement snapshots original Three matrices plus NDC centre/size/rotation;
projector clips camera/image bounds, returns top-first UVs. Original Insert cycle
re-exported verbatim; no new pointer/mesh/history owner. Six focused tests PASS.
Read docs/paint-image-source-907.md for browser colour/alpha/EXIF and memory limits.
NOT connected to painter, layer/project schema or UI yet. Coordinate projection
does NOT enforce facing/angle/scene occlusion; existing painter must do so before
rasterization. No Project from View/surface placement/manual device claim.
Main paint906/resource904/compositor903/protected Multi1.0/frozen unchanged.
Next explicit image source+placement resource/pool versioning and original history/
project/export integration, then picker/overlay/visible-front projection UI.
No new hands-on gate this foundation build; .906 PASS is protected, not907 image UI.

## .906 — main viewport layer mask painting; .905 PASS — 2026-10-18

User905PASS: layers work well; UI/UX polish after feature flows are present. Audit
mainf8455236/local verified905 treefb902274: reuse903 masks/compositor,904 resource/
project/history/export and905 raster/input. Add Mask selects Mask paint target; same
opaque raster edits raw grey coverage, R8 committed, source colour pixels unchanged.
Hide/Reveal/Grey brush presets account for inversion; raw value0–255 slider, size/
hardness/pressure/opacity and both samplers retained. Colour picker preserved/disabled
in Mask mode. Layer switch/reopen starts Colour; base has no mask. Enabled/invert/
remove use COW + original checkpoints; selection/preset/no-op do not create history.
Cancel/settings/target/layer/body-loss restore mask/preview/navigation. Parent layer
must show/nonzero opacity and mask enabled to paint. Original8MiB preflight/rollback
preserved. Same resourcev2/projectv3/flat NOM+GLB, no new schema/history/kernel.
Seven focused906 tests PASS incl actual UI/core/source preservation, flags/UndoRedo,
interruption/invalid/budget/checkpoint rollback, exact Save/Open/re-edit and native
export. Full suite/publication proof follows; no rendered/iPad acceptance inferred.
Read docs/paint-mask-ui-906.md. Only main painter + shell/recovery906; raster/Lab905,
compositor903/resource+project+export904 and protected modelling/Multi/frozen untouched.
Next DEVICE mask gate, then editable image sources/Project from View through original
UV/geometry and Insert cycle. No material opacity/displacement or broad UI redesign
claim. Product direction remains docs/paint-material-direction.md.

## .905 — visible main viewport colour layers; .904 PASS — 2026-10-18

User904PASS protects paint Save/Open/Undo/Duplicate/NOM/GLB regression. Audit1d246735:
connect existing900 painter/903 stack+26 blends/904 resource and original scene history.
Layers panel: select/top-first, + Layer (max3), rename/reorder/delete, visibility,
layer opacity and26 modes. Base paintable/opaque; existing v1 converts only on + Layer.
Same raster gains optional straight-alpha layer mode with preserved opaque default,
pressure/hardness/per-stroke cap/cancel; same stroke/input/raycast/navigation owners.
Separate mutable layer/composite preview; original one dirty upload/frame; no measured
M2 performance claim. Whole-stack copies/preflight remain, not sparse optimization.
Every changed stroke/metadata operation checkpoints original scene and COW replaces
resource; selection/no-op creates no history. Full-scene8MiB pool checked BEFORE
checkpoint; invalid/budget/checkpoint failure restores original resource/preview.
Stored masks persist; no mask/image/material UI claim. Save/Openv3 and flat NOM/GLB use
original904 owners. Hidden/zero opacity layer refuses strokes while panel stays open.
Seven focused905 checks PASS; all original900 assertions retained in extracted shared
runtime.904 refusal assertion superseded by real layered opening/editable-path tests.
Read docs/paint-layer-ui-905.md. Changed painter/shared raster and Lab loader graph905;
compositor903/resource+project+export904/stroke896/protected/frozen owners retained.
Next DEVICE layer/Pencil/navigation/persistence feedback, then mask paint/UI through
same owners, followed by image projection/Insert cycle/material plan. Full suite and
publication proof follow. No905 userPASS or rendered browser evidence inferred.

## .904 — editable layered project/history resources — 2026-10-18

Audit5efdc7d9: existing colourPaint history/ordinary Duplicate already share read-only
resources. New paint-layer-resource owner stores explicit layered resourcev2 in SAME
colourPaint field: validated opaque preview + owned903 stack with exact masks/modes.
Original colourPaintPool entryv2 and sceneprojectv3 transport all buffers through
original canonical bytes, whole-resource dedup;8MiB aggregate BEFORE decode includes
flat/base/overlays/masks. Plainv1/opaquev2 unchanged; strict field/version/ref/cache/
budget/unsupported owner guards. Original nativeUVv3 remains UV-only.
Same history/checkpoint/single+Multi Duplicate/atomic Open owners unchanged. Original
surface display reads validated flat colour; export adapter validates/captures owned
flatv1 BEFORE await and uses existing NOM/GLB writers. Editable layers persist only
in.boxlab. Existing opaque painter refuses layered resource until controls land,
preventing destructive flattening. No new layer UI/image sources/material authoring.
Seven focused904 checks PASS: exact resource/project/pool, real history/duplicates,
File Save/Open/corrupt input/render rollback, actual NOM/GLB+async snapshot and
committed display/painter guard. Node transport adapters are not rendered/iPad proof.
Read docs/paint-layer-resources-904.md. Changed codec/export/binding/paint/render+
parent loader graph904; main modelling/Multi1.0/frozen/brush algorithms unchanged.
No extra902/903/904 devicePASS inferred;901 userPASS remains protected.
Next REAL layer UI/transparent brush through original viewport/history and this
resource; do not add a parallel paintLayers property or history. Full suite and
publication proof follow. Manual904: existing paint/save/reopen/Undo/Duplicate/export
regression only; new layered fixtures automated, not user tasks.

## .903 — masks/blend foundation and material direction — 2026-10-18

User requests surface image placement/Project from View, Insert Move→Rotate→Scale tap
cycle, masks/blend modes and Nomad-style material slots with displacement placeholder.
Read docs/paint-material-direction.md for requirements, sequencing and limitations.
Audit787cfcb9:902 compositor Normal-only;900 paint/899 project/901 export opaque.
Extend SAME isolated stack owner to v2 with owned per-overlay8-bit coverage masks,
enable/invert and26 colour blend modes in paint-blend-modes903. v1 Normal upgrade
byte-identical; strict unknown fields/invalid modes/masks and sparse arrays refuse.
Alpha×opacity×mask gates blended RGB; Normal exact902; standard W3C colour formulas,
extra modes explicitly defined in docs/paint-layers-903.md. Not Nomad bit-parity or
normal-vector/scalar/PBR blending. Buffers read-only by convention; max4.75MiB stack
plus copies/flat outputs, no measured performance claim.
Seven focused903 checks PASS; existing902 semantic checks retained (unknown-mode
refusal supersedes its obsolete Multiply refusal). Actual opaque project/native PNG
handoff retained. No app/lab layer UI, mask drawing, image projection or editable
layer persistence yet. Main resource/project/export continue refusing editable stack.
Shell/recovery903, isolated child903; main900/export901/lab901/brush896/protected
Multi1.0/frozen/modelling owners unchanged. No new hands-on test or user903PASS.
Next explicit layered scene/project pool through original codec/history/duplicate
owners, then transparent brush+layer/mask UI; image projection/Insert-cycle follows.
Full suite/publication proof follows;901 userPASS remains latest accepted device gate.

## .902 — layer/compositor foundation; .901 user PASS — 2026-10-18

User901PASS protects painted NOMAD/GLB placement/orientation/colour, independent
painted duplicates and continued painting/Undo/.boxlab. Audit main0bfb6819: raster896
writes opaque bytes, resource898/project899/export901 have no editable layer stack.
New isolated paint-layer-stack API: existing opaque base + up to3 straight-alpha
512² overlays, bounded IDs/names, visible/opacity, owned capture/append/replace,
byte-space source-over and flattened resource via ORIGINAL captureColourResource.
No new history/input/kernel or app wiring. Strict schemas/budgets; typed buffers
read-only by convention. Current copy-all API has no sparse/COW/performance claim.
Five focused checks PASS: exact blending/order/visibility/opacity/rows, input/edit/
output isolation, refusal/budgets/max stack, actual original project + native PNG
flattened handoff; editable stack still refuses as project colourPaint.
Read docs/paint-layer-stack-902.md. No layer UI/transparent brush/editable layer save
claim. No new hands-on test; existing paint/export unchanged. Shell/recovery902;
main paint900/export901/resource898/project899/lab901/protected/frozen bytes retained.
Next separate layered scene resource/project codec + atomic Open/history/duplicate
integration, then transparent raster/UI through current viewport owner. Publication
and full-suite evidence follow; no902 device PASS inferred.

## .901 — flattened base-colour handoff

File NOMAD and GLB+Base now carry validated512² main paint through ORIGINAL image/
material/binary/UV owners. New paint-export.js captures geometry/settings/native UVs
and owned resource pixels before await; validates900 UV binding; registers export-local
prepared snapshots only. No scene/history mutations, fake imported GLB provenance or
stored material fields on native UVv3. Shared resource copies/PNG reused. Stale/unknown/
evaluated/linked/procedural paint refuses, raw sync resolver still guards unprepared paint.

Original PNG owner gets RGB8/sRGB colour alongside scalar encoder; common CRC/zlib/
packaging, scalar byte semantics unchanged. Exact UV-v0-first rows (no Lab PNG flip),
opaque alpha dropped only after validation, no canvas decode/resample/gamma-factor bake.
NOM original writer: white colour factor, roughness1/metalness0; original image/material
slots/donor/header/offsets/independent UV pool/polygons and24MiB image budget/dedup.
GLB original binary patch: embedded PNG + clamp/linear texture + neutral opaque material,
original groups/UV seams/loader self-check; painted triangles enable SAME authoritative
preserveFaceWinding option. Non-painted GLB path/winding retains baseline, not general
normals repair. GLB status reports painted count; NOM colour-image count already exists.

Painted OBJ/Join still refuse. .boxlab v2 remains editable paint project (8MiB current
raw paint pool/32MiB file), GLB/NOM flattened colour only, no brush/Undo/layer persistence
or editable paint re-import/NOM import claim. Main unlit preview vs external lighting
may differ; verify placement/orientation/colour on device. Native repeat sampling remains
accepted convention, seams may bleed. No layers/imported paint base/PBR expansion.

900 input/raster/stroke/render/binding/project/history owners and protected modelling/
Multi1.0/frozen betas unchanged. Export/PNG/new adapter and parent graph901; main paint/
render900, resource898/codec899/brush896 intentionally retained. Six tests cover actual
native/GLB formats and both File download actions, exact PNG pixels/CRC/rows/UV/materials,
painted winding, shared images, async capture and refusals. Independent PNG reader RGB;
ImageBitmap transport adapter is NOT rendered/browser/Nomad proof.900 high-level GLB
refusal assertion superseded by901 exact-export tests; raw resolver/OBJ still refuse.

User901PASS now protects the export device checks. Continue layered resource/codec
integration after the902 isolated compositor; keep existing flattened export compatible.

Read AI_WORKFLOW.md and this handoff completely; checklist/history/roadmap and current
repo authoritative. Historical pending-pass proof entries below reflect their time,
not current900 acceptance. Prior full old handoff at main569d4e7e:
https://github.com/CrisBezz/BoxLab/blob/569d4e7e09d34e043bae7cd1038b9034c31823a7/AI_HANDOFF.md .

## .898 — paint resource v1 and lab Save/Open; .897 PASS, 2026-10-17

User897PASS protects corrected outward preview, paint/navigation/history/plane baseline.
Audit current6677ce85: no editable paint-resource codec exists; native projectv3 UV-only.
Add src/paint-resource.js: version1 opaque baseColor/sRGB/RGBA8/UV-v0-first, explicit size/
binding, owned pixel capture/async encode/decode copies, exact SHA256 integrity. Metadata
frozen; typed pixels are read-only by caller contract, not magically immutable. No global
history owner or changes to native .boxlab resource envelopes.
Lab Save/Open .boxpaint v1 embeds scene through ORIGINAL BoxLab scene/nativeUV codec,
actual sample geometry/UVs, both512² results, settings/selected brush/camera. Binary header
≤1MiB/file≤4MiB, two exact raw RGBA buffers with descriptors/hash, bounded plain native
sample only. No fake GLB metadata, new mesh kernel, PNG reencoding or main paint save claim.
Save snapshots before await; Open stages/validates before replacement, clears lab history
on success, disposes old resources once. Invalid/corrupt/stale files keep committed work;
revision/generation checks block late Open after a new Pencil contact/settings/history/
reset/candidate/navigation or another Open. Unfiltered iPad picker follows existing
.boxlab Open to avoid unknown-extension filtering. PNG and accepted brush semantics intact.
Six new tests cover owned resource/integrity, exact three-sample pixel/UV/geometry/settings/
view restoration, async capture and load guards, budgets/corruption, real controller Save/
Open/continued Undo/stale-stage rollback/new contact. Extracted original lab test harness;
all original assertions retained. Full Node24 **2483PASS/0FAIL/0skip**. Browser/iPad gate
separate; no rendered/filepicker proof inferred from Node.
Shell/recovery898; lab loader/sample/session/resource898. Export897/codec887/core+stroke896
and all production UV/project/history/import/export/modelling/frozen owners unchanged.
No layers/autosave/main .boxlab paint/global scene history/Nomad paint export claim.
Manual: paint→Save Paint; Reset/reload→Open Paint from Downloads; compare both brushes,
settings/view, then draw/Undo/Redo and PNG. Next original scene-resource/codec/COW/history
integration after feedback. Publication verification follows; no898 device PASS inferred.

## .897 — UV preview winding repair; .896 brush PASS, 2026-10-17

User .896 PASS; only reported issue paint mesh normals not consistently outward.
Protect accepted brush comparison/Pencil/settings/navigation/paired history/PNG workflow;
normal orientation is the explicit exception, not a blanket896 failure or895 PASS.
Audit main53abe68b and original primitive/projection/export preview owners. Source sphere
and cube faces are outward, but projected Earcut triangles lose polygon winding:
original sample sphere240/528 triangles inward; cube6/12 inward. Recomputed normals or
DoubleSide cannot repair picking/culling orientation. Root is existing triangulateFace.
Add preserveFaceWinding option in SAME triangulation owner, enabled ONLY by
buildUVPreviewGeometry. Compare signed projected polygon area with each triangle and
swap two local triangle indices when opposite. Original face winding, including deliberate
reversed/imported surfaces, is preserved; no convex-centre heuristic/new triangulator,
source mesh/UV mutation or general normals repair command. Normals recomputed by original
geometry builder. Preview checker/image consumers also gain correct source winding.
Ordinary editableToGeometry/GLB file export keeps original default false; native NOM,
UV storage, brush raster/strokes/history/input and frozen/protected modelling unchanged.
Known ordinary export winding behavior is NOT repaired or claimed fixed in this scope.
After proper source winding, plane temporary display uses +X90 instead of896 -X90.
Three regressions cover EVERY sphere/cube triangle+normal, real front-sided raycasts from
six external directions/near hit, plane front, concave tilted/reversed polygon winding,
exact position/UV corner correspondence/read-only source and unchanged ordinary export
path plus triangle-corner sets. Full Node24 **2477PASS/0FAIL/0skip**.
Reviewed shell/recovery/export-parent897 and lab index/lab-loader/sample897; shared brush/
curve/core896 and native/export children892 retained. Main exporter internal stamp892
intentionally distinct from loader897. No blind all-module repin. Previous browser WebGL
limitation unchanged; device897 winding confirmation pending, no897 PASS inferred.
Next: orbit sphere/cube, paint around all sides; plane visible; switch brushes/UndoRedo.
Then resume paint resource/codec/COW/global-history design after chosen-brush feedback.
Publication verification follows; no layered or persistent painting claim.

## .896 scope / owners

Read docs/uv-paint-lab-896.md for implementation, limits, budgets and manual gate.
Two candidates get identical screen-space inputs: BoxLab linear distance carry and
Klecks-derived Bézier curve. Both use SAME new BoxLab colour raster and settings,
separate512² maps, ONE paired6-step lab Undo/Redo. This is a curve comparison, NOT
full Klecks PenBrush integration. Upstream pinned cc24e97712c199929760250881ffe2e25233ce6d;
exact line.ts/vec2.ts and MIT notice retained, unrelated Paint.NET spline not in runtime.
No Klecks history/selection/editor/gesture/Parcel owner imported. TexturePaint original
trial at evaluations/texturepaint remains unchanged; not a production dependency.

Lab sample Sphere/Cube/Plane come from original primitive-factory and native UV projection
owners. It loads original export-as-panel897 (internal stamp892) ONLY in the separate document to call
buildUVPreviewGeometry (same authoritative triangulation/corner mapping). No main.js,
manager, scene history or modelling input loaded there. Main HTML loads no paint modules;
new File link only. Preserve existing module pins, not blanket shell-version repinning.

New raster: opaque sRGB bytes, texel-radius circle, hardness, maximum per-stroke opacity,
pressure→size, subpixel position, immediate CPU edits, at most one dirty texture mark per
frame. CPU readout is stroke/raycast/raster time, NOT GPU upload/render/FPS. Curve can
show look-ahead lag. Both output sample positions are raycast on surface; no UV spline.

Cancellation/lost capture/blur/visibility/resize/settings/candidate changes roll back both.
Palm/finger ownership is isolated to lab OrbitControls. Reset/model replacement/page exit
release resources; BFCache cancel without disposal. PNG exports selected flattened pixels
with top-down row conversion. Six paired history entries and12,000-dab/candidate cap;
raw active CPU paint-buffer peak~20MiB excluding PNG/browser/GPU/geometry allocations.

Scope is sample-mesh painting, with .boxpaint Save/Open from898. No layers or MAIN
.boxlab/native paint export persistence, real user-object editing, imported texture base, seam stitching/island masks,
world-radius projection, smudge or PBR. Adjacent islands can bleed. Do not promise that
splitting paths alone makes painting seamless or that CPU timings establish M2 performance.

## Next narrow step

User1010 PASS is protected,inertia explicitly superseded by1011 no-tail request.
1011 adds anchored two-finger screen-plane twist using existing controller;one-finger
3D orbit and1010 lighting/Paint/history remain. Publication verified;next native1011
pan/pinch/twist,release-stop and contact transition feel.1009 A/B complete;keep A.

## Protected interaction and modelling baseline

- One-finger orbit; two-finger pan; pinch; two-finger tap Undo; three-finger tap Redo;
  no-jump orbit pivot and persistent selections through navigation.
- Studio default and Focus default on launch. Original Object Browser right-side placement,
  Multi/group/object management, snapping, modeless radial/gizmo interaction.
- src/multi-object-transform.js?v=0.36.1.0 explicitly protected, byte-identical Beta6.
  Frozen Beta2–7 immutable (Beta7 runtime .807). No service worker.
- Existing Loop topology715, Extrude802, Boolean806 kernels and accepted modelling tools.
  Actual Loop completion/main owner854 repairs supersede older “never touch715” wording;
  do not undo their accepted EXACT/repeat/exit behavior.
- Face/Edge/Vertex Extrude inner12-o’clock; Bevel inner3-o’clock across component modes;
  Circle outer12-o’clock. Selection helpers stay with gestures, not modelling radial slots.
- Tool popups top-centre via original shared placement, compact/wide terminal layout;
  Object Browser remains the intentional right-side exception. Gizmo centre free transform;
  corner shortcuts retain actual Focus/history/Multi/radial owners.
- Main core-mesh publication840 fixes linked-instance drift; generic bridge edges() assignments
  must never replace core. Linked source editing, no idle source-write loop and per-instance
  placements remain protected. No duplicate modelling/triangulation/history kernels.
- Live Array source/count/END rotation+scale, single object, conversion and source edit,
  SubD re-edit857, deep independent duplicate860, internal affine-tail canonicalization861.
  External matrix/recipe validation stays exact; arbitrary non-affine result editing refuses.
- Active/inactive SubD reuse847–852, Vertex-only visual dots851, Clean845 and Soft846
  batches, original invisible picking proxies. No unmeasured generic performance claim.

## Protected UV/resource/export baseline

- Imported resources are shared READ-ONLY through history855 and ordinary Duplicate859.
  Future edits replace payload and copy only touched data/buffers. Never mutate shared images.
- .boxlab native mesh/group/settings/linked placement/Array/curve recipes; imported GLB
  resources856 and pooled v2 images858; canonical bytes/bounds/atomic Open rollback.
  Linked-rich resources and unrelated resource owners still refuse. Save/Open32MB limit;
  shared encoded GLB image pool24MiB. Scene Undo history is not persisted across sessions.
- Native UV payload uses source:'boxlab', version1, only topology signature/corner UVs;
  project resource envelopev3 is STRICTLY UV-ONLY. Adding arbitrary paint fields must fail.
  Shared mesh-topology-signature.js now owns original import/export identity; wrappers retain exact semantics. No duplicate signature algorithm.
- UV inspector862/863; native file UV pool865; Flip866; large workspace867; selection868;
  island scoped edits869/870; Pencil Move871/Scale872/Rotate873; fit874; native Planar875,
  Box876, Cylinder877;2D checker878; temporary surface checker879; image chooser880;
  active surface image881/multiple exact face materials882; material GLB handoff883;
  native colour884/normal+emissive885/packed maps886/large resource887/displacement888;
  lossless scalar PNG889/content image dedup890; image references891/892; Pack893;
  Sphere894; density895. Accepted gates through .894 protected; .895 gate not inferred.
- Original native scene history/copy-on-write/selected island membership and payload guards;
  no second pointer owner. UV topology changes hide stale channel; Undo restores it.
  Pack grid1–128islands2% margin/gaps preserves relative density; Equalize density preserves
  total area but centres fixed, so Pack afterwards. Images fixed: UV edits change sampling.
- UV surface previews use original buildUVPreviewGeometry, max20,000face corners, Base only,
  independent plain targets; overlays intentionally non-raycastable. Production painting
  needs explicit hit proxy, transform/occlusion/sidedness and lifetime, not overlay mutation.
- Read-only image previews≤8MiB encoded/1024²; active≤4materials with exact IDs/assignments.
  Whole Solid fallback for unsupported/stale/missing resources; original bitmap/disposal races.
  Preview decoding is NOT an editable full-resolution texture decoder.
- Native File NOMAD retains real NOM container/donor/material/UV offsets/independent UV pool;
  ordinary GLB/OBJ remain. Native known-stale/evaluated UVs refuse; no invented fields.
  Colour/normal/emissive raw byte copies≤24MiB aggregate; roughness=G/metalness=B bounded
  conversion≤2048² using production scalar PNG889, no factor baking/resampling. Content
  dedup890 requires exact bytes after hash bucket. Displacement only explicit supported
  Nomad binding;16-bit source/settings copied, no physical amplitude compensation promised.
- Supplied FULL MATERIAL opacity separate image is ABSENT from GLB despite extras names.
  Do not invent recovery, use filenames to guess assignments, or claim NOM import, arbitrary
  native per-face materials, general unwrap, painting persistence or evaluated UV propagation.

## Testing, cache and publication

Use reviewed tests/helpers/release-contract.mjs and runtime-asset-contract.json.
Module internal version, asset pin and shell release are distinct. Only refresh changed
owners/parent loader graph after review. .896 changes shell title/data/visible label/
version.json plus release-bootstrap/release-version loader keys896 (source unchanged),
and new lab graph896. Original exporter892/MeshHealth895 and other accepted pins retained.

Seven new lab checks and full2474PASS/0FAIL/0skip locally. Controller Canvas/WebGL/OrbitControls
adapted in Node; actual Three geometry/raycast and paint code execute. Browser render and
iPad gates remain separate. Do not claim historical2467 suite is a new result.

Before completion: update this handoff/DEV_HISTORY/TEST_CHECKLIST/ROADMAP, commit/push main,
verify remote tree against tested local tree, CI/Pages and live graph. Standing publishing
authorization applies; no repeat permission. If shell git has no credentials, connected
Git Data tools create exact blobs/tree/commit with old main parent, non-forced expected-SHA
ref update. Check every blob matches local hash (large base64 tool stdout can truncate).
Never publish a mismatched tree. The main navigation link loads no painting modules into the modelling app.

## Publication evidence

## .896 publication verified — 2026-10-17

Runtime81871e11aa9890747bea1ef337694a8666ce0eac; tested tree
011024983673d1d5d40a1cfc448f4031491ddfdb matches fetched main/local exactly.
Node22 topology CI39017673843/job117353013439 SUCCESS2474PASS/0FAIL/0skip;
Pages39017673462 build117353014782/deploy117353094301 SUCCESS.
Fresh live shell/version and all9 lab source/vendor assets byte-match repository.
Main protected modelling/Multi/frozen beta bytes and original TexturePaint trial unchanged.
Cloud Chrome loads lab modules/UI but WebGL context creation fails; unchanged original
TexturePaint page fails identically. Thus rendered surface/Pencil/navigation/PNG device
acceptance remains pending, not passed by browser inspection or Node adapters. No claim
of an iPad WebGL failure; this is the observed cloud-browser limitation. No896 user PASS.
Documentation proof changes no tested runtime bytes. Next: user paired-brush comparison,
then selected refinement/resource/codec/global-history work per docs/uv-paint-lab-896.md.

## .897 publication verified — 2026-10-17

Runtime1db5769b9888e6f6d1c5cbda4e968ffd27afab1d; tested tree
49fc268524ca308bb6dffcf0ca459346b87247fc matches fetched main/local exactly.
Node22.23.3 topology CI39018873809/job117356495970 SUCCESS2477PASS/0FAIL/0skip;
Pages39018873340 build117356496893/deploy117356596313 SUCCESS.
Postdeployment live shell/version/export-parent897 and lab index/controller/sample897
byte-match repository; protected Multi1.0/frozenBeta7 marker unchanged. Initial live
reads preceded completed deployment and served896; final postdeployment graph matches897.
User896PASS protects brush workflow with reported winding exception;897 fixes preview
orientation only, device retest pending. No897PASS inferred. Prior cloud WebGL limitation
remains separate from this actual Three geometry/raycast/source-winding test evidence.
This verification updates documentation only; tested runtime bytes retained. Next:
user orbit/paint sphere and cube all sides, plane/paired history sanity; then paint
resource/codec/COW/global-history design per current roadmap. Ordinary file-export
winding remains a separate audit item; no automatic general outward-repair promise.

## .898 publication verified — 2026-10-17

Runtime62849d782d40767f330adf79344c17b843bf8a34; tested tree
4047f6d1c5ca540e14e605ca5897f6ddabb1821d matches fetched main/local exactly.
Node22.23.3 topology CI39025253753/job117374865418 SUCCESS2483PASS/0FAIL/0skip;
Pages39025253372 build117374867123/deploy117374959488 SUCCESS.
Postdeployment shell/version and exact lab898 index/controller/sample/session plus
paint-resource898 byte-match repository. Initial predeployment reads served897/404;
final complete changed graph matches898. Main codec/native resources/export/brush core/
winding/protected modelling and frozen beta bytes retained. User897PASS protected.
Documentation proof changes no tested runtime bytes;898 filepicker/download/reload/
Open/Pencil continuation gate pending, no898 device PASS inferred. No new cloud WebGL
or Safari rendering proof. .boxpaint is a lab session, not main .boxlab/Nomad paint.
Next: Save Paint→Reset/reload→Open Paint from Downloads, compare both results/settings/
view and continued UndoRedo; then original scene-resource/codec/COW/history integration.

## .899 publication verified — 2026-10-17

Runtime47136701c9c667ecdb410d89ca6e8b751c773680; tested tree
da7f9e98766dff998f71e60d6deb20947dc692e1 matches fetched main/local exactly.
Node22.23.3 topology CI39028416328/job117383876628 SUCCESS2487PASS/0FAIL/0skip;
Pages39028415912 build117383877465/deploy117383953976 SUCCESS.
Postdeployment exact live shell/version, lab899 index/controller/session and changed
manager/management/drawer/codec/project-GLB/new paint-codec graph899 byte-match repository;
unchanged resource898 and recovery loader899 graph also match. Protected Multi-transform/
frozen/modelling/brush/preview bytes retained. User898PASS protected;899 nearby lab/main
project device sanity pending. No new rendered/Pencil proof or main paint authoring claim.
Documentation proof changes no tested runtime bytes. Next bounded original-owner
selected-object paint bridge requires validity/rebinding/lifetime/refusal rules before UI.

## .900 publication verified — 2026-10-17

Runtimeeb26b99141af4a1e3a77d1f09fe559887880dd7e; tested tree
b687f2b2f3665f389f67e02db1e67bf991b487bf matches fetched main/local exactly.
Node22.23.3 topology CI39030804811/job117390693515 SUCCESS2494PASS/0FAIL/0skip;
Pages39030803672 build117390693845/deploy117390798136 SUCCESS.
Postdeployment exact shell/version, main viewport paint/target/core/render/radial/
manager/management/drawer/export/refusal parent graph900 plus Lab900 index/controller
and unchanged accepted raster/stroke896 byte-match repository. Recovery900 matches.
Protected Multi-transform1.0/frozen/modelling algorithms/brush bytes retained. User899
PASS protected;900 actual viewport/Pencil/navigation/project device gate pending.
No rendered/iPad proof inferred from Node adapters or previous cloud WebGL limitation.
Documentation proof changes no tested runtime. Next: device feedback, then flattened
paint export through original GLB/NOM owners; painted export refusal remains meanwhile.

## .901 publication verified — 2026-10-17

Runtime32cca00338fc3bcd8894fb9f0c7ed9a14171c223; tested tree
5780a931a693f41bf4d72128d48289f014cad204 matches fetched main/local exactly.
Node22.23.3 topology CI39036938146/job117408573676 SUCCESS2500PASS/0FAIL/0skip;
Pages39036937708 build117408575029/deploy117408682503 SUCCESS.
Postdeployment exact live shell/version and export-panel/native-core/packed-parent/
PNG/new paint-export graph901 plus Lab901 index/controller byte-match repository.
Unchanged main paint/binding900 and recovery901 match. Protected Multi1.0/frozen/
modelling/raster/input bytes retained. User900PASS protected;901 external Nomad and
GLB colour/orientation/placement device gate pending, no rendered proof inferred.
Documentation proof changes no tested runtime. Next device export feedback, then layer/
compositor design through original owners; .boxlab remains editable paint project.

.902 local validation: Node24.19.0 full suite **2505 PASS / 0 FAIL / 0 skipped**;
five new focused compositor checks PASS. No new device/rendered layer proof.

## .902 publication verified — 2026-10-18

Runtime0d37f014a47e7b473aa12710a467da736047e22a; tested tree
3961609068a980cb26982be472f4a6dd0199626c matches fetched main/local exactly.
Node22.23.3 CI39081195618/job117538289593 SUCCESS2505PASS/0FAIL/0skip;
Pages39081195076 build117538290786/deploy117538384344 SUCCESS.
Postdeployment live shell/version/new isolated compositor/recovery902 and unchanged
viewport900/export901 byte-match repository. Initial live version still901 before
completed deployment; final complete checked graph902 matches. Main app does not
import compositor yet; layer UI/storage/transparent raster remain future work.
Protected Multi/frozen/modelling/brush/resource/project/export owners unchanged.
User901PASS recorded; no new902 manual gate or rendered layer acceptance claimed.
All four continuity files updated; this proof is documentation-only and changes
no tested runtime bytes. Next separate layer scene-resource/project integration.

.903 local validation: Node24.19.0 full **2512 PASS / 0 FAIL / 0 skipped**;
seven new focused checks + existing902 tests PASS. No rendered/device gate inferred.

## .903 publication verified — 2026-10-18

Runtimea0a910de17eecbb3732122f5df7ac515be316454; tested tree
cb166e9709360ccb936056f43acf6e42f3b09716 matches fetched main/local exactly.
Node22.23.3 CI39082365708/job117541786361 SUCCESS2512PASS/0FAIL/0skip;
Pages39082365678 build117541788777/deploy117541886468 SUCCESS.
Postdeployment live shell/version/stack/blend903/recovery903 and unchanged viewport900/
export901 byte-match repository. Initial predeployment reads served902/new child404;
final full checked graph903 matches. All four continuity documents updated; full
material/image direction is in docs/paint-material-direction.md. This verification is
documentation-only, no tested runtime byte changes and no new rendered/iPad layer
acceptance inferred. Next explicit layered project/scene resource/history integration.

.904 local validation: Node24.19.0 full **2519 PASS / 0 FAIL / 0 skipped**;
seven new resource/history/codec/export checks PASS. No device acceptance inferred.

## .904 publication verified — 2026-10-18

Runtime598675a2088b03ad76f5acc9f577a036a57bc0c0; tested tree
5af1d449285527e5c99b1f2a18f24d1edbea5364 matches fetched main/local exactly.
Node22.23.3 CI39083654261/job117545612952 SUCCESS2519PASS/0FAIL/0skip;
Pages39083653898 build117545614117/deploy117545686267 SUCCESS.
All20 postdeployment live shell/version/new resource/project codec/pool/paint export/
NOM/GLB parent/binding/painter/render/management/drawer/recovery and Lab index/loader/
session files byte-match repository. Initial predeployment graph served903/new child404;
final complete checked graph904 matches. Protected modelling/Multi1.0/frozen/brush
algorithms retained; parent cache graph reviewed. All four continuity files updated.
This proof changes documentation only; no tested runtime bytes. User901PASS retained;
904 nearby device regressions remain pending, no rendered/layer UI acceptance inferred.
Next REAL layer controls/transparent brush through same resource/history, not more
parallel storage. Manual existing paint Save/Open/new-stroke UndoRedo, duplicate
isolation and NOM/GLB colour sanity. New layered fixtures are automated checks.

.905 local validation: Node24.19.0 full **2526 PASS / 0 FAIL / 0 skipped**;
seven new layer/raster/UI checks PASS, original semantic checks retained. iPad gate pending.

## .905 publication verified — 2026-10-18

Runtime30472e8d34ffe3804a5965c266de55a695a7cd8e; tested tree
7a0d19b675c99f030c32fb76361fcad0cb9edca3. Every remote blob and created tree SHA
matches tested local source; connected GitHub current main head verified30472e8d.
Node22.23.3 CI39084660612/job117548601242 SUCCESS2526PASS/0FAIL/0skip;
Pages39084660257 build117548602647/deploy117548680244 SUCCESS.
All14 checked live shell/version/painter/core/shared raster/Lab index+loader+session/
recovery905 and unchanged compositor903/resource+pool+paint export904 byte-match
repository. Source topology/Multi1.0/frozen/history/project/export owners retained.
Shell read-only git fetch stalled; publication used verified connected Git Data
blobs/tree/commit/non-forced expected-parent ref, not an unverified shell push.
All four continuity documents updated. This proof changes docs only, tested runtime
bytes retained. User904PASS recorded;905 actual layer/Pencil/navigation/latency and
project device gate pending. No cloud rendered or iPad performance proof inferred.
Next hands-on layering, then mask painting/UI and product direction as above.

.906 local validation: Node24.19.0 full **2533 PASS / 0 FAIL / 0 skipped**;
seven new mask UI/core tests PASS. Device906 pending; no rendered proof inferred.

## .906 publication verified — 2026-10-18

Runtime6824f14667f3e743bc52bc0607de52660222212f; tested tree
a4d869947ec2e27fb5314f740b1dd18e7cd325c0. All remote blobs/created tree SHA match
local tested source, connected GitHub current main head verified6824f146.
Node22.23.3 CI39087874612/job117558144690 SUCCESS2533PASS/0FAIL/0skip;
Pages39087874513 build117558146759/deploy117558241062 SUCCESS.
All12 checked live shell/version/painter/core/recovery906 and unchanged raster/Lab905,
compositor903/resource+pool+paint export904 byte-match repository. Initial predeployment
shell/painter served905; final checked graph matches906. Only intended painter/loader
source changed; protected modelling/Multi1.0/frozen/resource/project/export retained.
All four continuity files current. This proof changes documentation only and retains
tested runtime bytes. User905PASS protected;906 mask device gate pending, no rendered
browser or iPad performance acceptance inferred. Next mask feedback then editable
image sources/Project from View/Insert-cycle plan, as current product direction.

.907 local validation: Node24.19.0 full **2539 PASS / 0 FAIL / 0 skipped**; six new
focused image source/placement checks PASS. No new image UI or device gate.

## .907 publication verified — 2026-10-18

Runtime3e659dd1d09a42df0b9feabeb56ee22c6aa809cb; tested tree
028e6e81ccd7f6d8e056509b2efcf2bf53c5760d matches all uploaded blobs/created tree.
Remote main manifest/shell blob SHAs verified. Local2539PASS/0FAIL/0skip;
GitHub regression39094898396/job117579191429 SUCCESS;
Pages39094898116 build117579192795/deploy117579269550 SUCCESS.
All11 postdeployment live shell/version/source/placement/shared Insert cycle/main
painter/core/layer-resource/stack/recovery files byte-match tested repository.
All four continuity files updated. This proof is documentation-only; runtime bytes
retained. User906PASS protected. No image button or new device test in this isolated
foundation release. Next explicit image resource/project-pool integration, then
visible-front Project from View; never use coordinate projection alone for visibility.

.908 local validation: Node24.19.0 full **2547 PASS / 0 FAIL / 0 skipped**; eight new
image resource/history/project/UI/export checks PASS. Device gate remains separate.

## .908 publication verified — 2026-10-18

Runtime24e47147543e6010a99b58b0cbaf7b006d0c5310; tested tree
569840ed3dfeee9239c17984186d973200e1f0cf. All28 uploaded blob hashes and created tree
match tested local source; remote main shell/manifest blobs verified exactly.
Node22.23.3 CI39096320967/job117583416373 SUCCESS2547PASS/0FAIL/0skip;
Pages39096320411 build117583416785/deploy117583490568 SUCCESS.
All25 checked postdeployment live shell/version, changed resource/project/painter/
export/management/render/Lab loader graph, recovery and unchanged907 source/placement/
437 shared cycle byte-match repository. Protected Multi1.0/frozen/modelling/brush
bytes retained. All four continuity files updated; proof is documentation-only and
changes no tested runtime bytes. Latest user906PASS protected; no907/908 devicePASS.
Next REAL picker/overlay/visible-front Project UI per docs/paint-image-resources-908.md.
Manual908: existing paint/masks Save/Open/continue, UndoRedo/Duplicate/export sanity;
new image authoring not exposed yet, fixture coverage is automated not an iPad gate.

.909 local validation: Node24.19.0 full **2552 PASS / 0 FAIL / 0 skipped**; five new
actual duplicate/pool/recovery regressions PASS. Device release retest pending.

## .909 publication verified — 2026-10-18

Runtimeca8352337f5bfd3bc82a9235454836827d47b427; tested tree
26a49083ed61c00dce1dab6183dad49d311ce73f. All27 uploaded blob hashes/created tree
match tested local source; fetched main shell/manifest blobs verified exactly.
Node22.23.3 CI39098952488/job117591081486 SUCCESS2552PASS/0FAIL/0skip;
Pages39098952422 build117591083237/deploy117591156486 SUCCESS.
All26 checked live shell/version, shared-byte/resource/project/painter/export/render/
management/Lab loader graph, recovery and unchanged stack/image/source/placement/
Insert-cycle files byte-match repository. Protected Multi1.0/frozen/modelling/brush
bytes retained. All four continuity documents updated; proof is documentation-only,
no tested runtime changes. .908 user duplicate FAIL reproduced and repaired in source;
.909 device retest pending, latest accepted device baseline906. Next duplicate stroke
release/Done/reselect/SaveOpen/Undo test, then resume image projection UI after pass.

.910 local validation: Node24.19.0 full **2556 PASS / 0 FAIL / 0 skipped**; four new
native paint/export/name regressions PASS. Actual Nomad retest remains pending.

## .910 publication verified — 2026-10-18

Runtime7acecdcb7d1cbecbb4cc9fae7e38d91a17306638; tested tree
bbd6d9ea7989e8638ac4dad632bcffeb1046a5ab. All14 uploaded blob hashes/created tree
match tested local source; fetched main shell/manifest blobs verified exactly.
Node22.23.3 CI39100189745/job117594706071 SUCCESS2556PASS/0FAIL/0skip;
Pages39100189368 build117594707602/deploy117594794621 SUCCESS.
All14 checked live shell/version/native writer/packed parent/File export/Lab loaders/
recovery plus unchanged909 paint-export/viewport/pool/codec files byte-match source.
Only native texture-name policy changed; accepted909 viewport/persistence, image byte
identity, modelling/Multi1.0/frozen owners retained. All four continuity files current.
Proof is documentation-only, no tested runtime changes.909 user viewport PASS protected;
Nomad duplicate exception remains device-pending for910. Name collision proven removed;
private consumer caching remains inference, not rendered/native acceptance. Next fresh
NOM export of original+green copy, then further copy paint/export check; if persistent
inspect actual user NOM before speculating on other native fields. Projection UI follows.


## .911 publication verified — 2026-10-18

Runtime cf86b14a0585d6242a13b3007a60c7a7a9e1ac67; tested tree
1f2b43401ec2245c392afa1d86d9067a39fad79d. All14 uploaded blob hashes and created
tree match tested local source. Fetched origin/main has exactly the same tree;
remote manifest/title/data/visible label and reviewed painter911 graph verified.
Local Node24.19.0 full2563PASS/0FAIL/0skip; Node22 topology CI39102076649 /
job117600224293 SUCCESS. Pages39102076118 build117600224532 /
deploy117600313566 SUCCESS. All14 checked postdeployment live shell/version/
painter/core/projector/overlay/source/placement/image/stack/pool/native writer/
recovery files byte-match repository. Initial live manifest served910 before deploy;
final complete checked graph matches911. Protected Multi1.0/modelling/frozen unchanged.
All four continuity documents updated. This proof is documentation-only; tested
runtime bytes retained. User910PASS recorded;911 actual Safari/Pencil/image picker/
latency/front-only appearance gate remains pending. No rendered acceptance inferred
from Node canvas adapters or byte verification. Next manual Project checklist in
paint-image-project-911.md, then surface-relative placement from original Insert.


## .912 publication verified — 2026-10-18

Runtime7c5002a42016621916fb7874df570a7425638421; tested tree
9264653aefcbbff915d09139391807bb393d5681. All13 uploaded blobs and created tree
match tested local source; fetched origin/main has identical tree. Main version/
shell/painter912 pin verified. Node24.19.0 local full2570PASS/0FAIL/0skip;
Node22 topology CI39103377854/job117604045125 SUCCESS. Pages39103377692 /
build117604047193/deploy117604136007 SUCCESS. All15 checked postdeployment live
shell/version/painter/core/surface/projector/overlay/source/placement/stack/pool/
native writer/Insert alignment/recovery files byte-match repository. Protected
Multi1.0/modelling/frozen unchanged. All four continuity files current; this proof
changes documentation only and retains tested runtime bytes. User911PASS protected;
912 Safari/Pencil/guide appearance/release-preview latency gate pending, no rendered
or M2 performance acceptance inferred. Next On surface manual gate, then material/
channel owner audit per product direction. Original screen Project remains available.


## .913 publication verified — 2026-10-18

Runtimeb4849c600938243311cdcbce7828b8a64869a072; tested tree
8a859acf4b1d30b97fa3348dd9aa0efcddaa9514. All30 uploaded blob hashes/created tree
match local tested source; fetched origin/main identical. Main913 shell/manifest/
painter pin verified. Local Node24.19.0 full2574PASS/0FAIL/0skip; Node22 topology
CI39105181178/job117609354728 SUCCESS. Pages39105180906 /
build117609356689/deploy117609442669 SUCCESS. All26 postdeployment live shell/
version/resource/pool/new budget/UI/parent/Lab/recovery plus unchanged surface/
projector/source files byte-match source. Initial reads during deployment mixed912
and new files/new budget404; final fresh complete graph26/26 matches913. Protected
Multi1.0/frozen/modelling/brush/Insert algorithms retained; native writer only loader
pin changes. All four continuity files current. This proof changes docs only; tested
runtime bytes retained. User912 first-placement PASS protected; repeated-image device
exception remains pending913 retest. No actual user source file, Safari latency or
M2 RAM acceptance inferred from Node/source-byte checks. Next repeat-add SAME session,
verify first preserved, edit second/UndoRedo/SaveOpen; material work stays queued.

Local Node24.19.0 complete regression: **2578 PASS / 0 FAIL / 0 skipped**.
Reviewed shell changes only Mesh Health and both recovery URLs; UV child and Lab
parent chain914. Original913 painter/resource budget retained. An initial local
cache-contract run caught an overbroad shell pin replacement during preparation;
restored unrelated913 pins before FINAL full2578PASS run. No published bad graph.
Publication evidence to follow; manual device gates remain pending.


## .914 publication verified — 2026-10-18

Runtime88315294db29a9046ace8cef4896c449a31166e9; tested tree
 d5dcff41107bed86a43b34f7bf95240122cfa22e. Uploaded13 exact source blobs/tree,
fetched main and aligned local equivalent tree. LocalNode24.19.0 and hostedNode22
full2578PASS/0FAIL/0skip. TopologyCI39123430499/job117663549250 SUCCESS;
Pages39123429994/build117663550431/deploy117663655310 SUCCESS. All12 checked
live shell/manifest/UV owner/Mesh Health/Lab parents/recovery/Multi/painter/budget
files byte-match source after deployment. Initial public proxy timeouts/old913
manifest resolved on retried versioned fetch; final12/12 match914. Extra unversioned
manifest request timed out at proxy; no evidence of app regression. Protected
Multi1.0/frozen/modelling/paint kernels and unrelated913 pins retained. All four
continuity files current; proof changes docs only. No device PASS inferred.
Stop at manual gate: tomorrow914 Cylinder/Cone/upright Revolve UVs +913 repeat-image
retake; first912 image placement PASS protected. Material-channel work stays queued.

Local Node24.19.0 full regression **2581 PASS / 0 FAIL / 0 skipped**; existing905/906
nearby14PASS and new915 focused3PASS. Original colour brush/resource/history/UV/
image/export/Multi/frozen owners unchanged. Publication verification follows.


## .915 publication verified — 19 October 2026 (Brisbane)

Runtime6c094e8448dbbc324146af621a709b5581160e06; tested tree
 e0d4f532e7c2a558d585d155ac1052769c797f95. Uploaded13 exact blobs and identical
tested tree; main fetched/local equivalent tree aligned. Node24 local + Node22
hosted full2581PASS/0FAIL/0skip. TopologyCI39167551114/job117793558051 SUCCESS;
Pages39167550557/build117793559585/deploy117793690409 SUCCESS. Final12/12 checked
live shell/manifest/painter/new colour helper/recovery/core/UV/Multi/budget/surface
files byte-match source. Initial in-flight reads served914 and helper404 with proxy
timeout; fresh postdeployment complete graph matches915. Only painter/new helper,
three shell cache keys and reviewed fixture changed; all other algorithm pins retained.
All four continuity files current, user914PASS protected. This proof is docs only;
915 device colour/picker/grey-black recovery/paint gate pending. Next independent
roughness data-resource/transport foundation per docs/paint-colour-controls-915.md;
no extra material-channel parity or iPad performance claim inferred.

Local Node24.19.0 final full **2583 PASS / 0 FAIL / 0 skipped**. Initial full run
caught two outdated test adapters:439 expected literal fixed Mesh Health ID,731
Sweep host omitted real DOM style property. Updated fixtures to dual ID and actual
host shape; kept all semantic/read-only/Sweep assertions. Focused9PASS, final full
2583PASS; no runtime Sweep or shared positioner changes. Publication/visual proof follows.


## .916 publication verified — 19 October 2026 (Brisbane)

Runtime3295032ca2bd89cf7c4a7de3b870656d765fcd2f; tested tree
5be85556700c13b08b8294e45082406f5e2b9759. All21 uploaded blobs/tree match tested
local source; fetched main/local equivalent tree aligned. LocalNode24 + hostedNode22
full2583PASS/0FAIL/0skip. TopologyCI39173064962/job117809986464 SUCCESS;
Pages39173064486/build117809988186/deploy117810083028 SUCCESS. Live13/15 checked
files byte-match, including shell/manifest and ALL6 changed runtime owners, recovery
version/wide layout/Multi/colour/UV mapper. Two UNCHANGED files (release-bootstrap,
shared positioner732) repeatedly proxy-timed-out on HTTP recheck; repository exact
bytes/pins retained and previously verified. No claim those two were fetched916.
Cloud browser loaded visible916 shell but WebGL context creation failed in unchanged
main854/Three renderer; therefore no mesh/radial/Paint rendered acceptance claimed.
Isolated test tab closed; no screenshot of a blank mesh returned as layout proof.
Actual session/UV owner semantics and native paint/image flows remain tested by Node;
iPad left-dock/section/scroll and UV navigation manual gate remains pending916.
All four continuity files + workflow user exception updated. User915PASS protected;
this proof changes docs only. Roughness audit read-only, implementation deferred.

Local Node24.19.0 full **2589 PASS / 0 FAIL / 0 skipped**; six new917 checks and
all existing colour/UV/left-dock/paint/image/native regressions pass. Reviewed complete
parent/Lab cache graph, source stamps retained, protected Multi/frozen unchanged.
Publication evidence follows; no new roughness device UI or render claim.


### Build .917 publication verification

Runtime commit `30f39970f808a022af054f0e4505d20eaef39772`, tested tree `0b4dc5441f3399232a36cdddfb1e458567eb641c`, is published. Hosted Node 22 regression run 39194785838 (job 117875081484) passed all 2,589 tests, with zero failures or skips. Pages run 39194785560 completed successfully (deploy job 117875216536). All 25 checked live runtime, Lab, release and protected Multi files matched repository bytes. Protected .916 user PASS remains in force; no rendered roughness UI acceptance is claimed.

Hands-on .917 checks: paint a distinctive mark, Save .boxlab and reopen; duplicate a painted object, paint the copy, and Undo/Redo while confirming the original remains unchanged. Roughness has no controls yet; its resource/project/history foundation is covered by automated tests. Next narrow work remains scalar PNG and existing export-owner adaptation before visible roughness painting.


## .918 — roughness export through existing writers; .917 user PASS — 19 October 2026

User917PASS protects existing colour Save/Open, painted Duplicate isolation and
Undo/Redo. Audit main0f040ed2/.917: scalarPNG/native material slots/GLB material patch
already exist. Extend original paint-export capture with strict owned R8 copies
before await, existing native Base UV key/digest for both channels, and scalarPNG G
encoding (no gamma/flip/resample/factor bake). Original NOM roughness slot/factor1,
UV/polygon/container/name/dedup/24MiB budget retained. GLB G roughnessFactor1 and
metallicFactor0; image identity separate from combined colour+roughness material
identity so shared colour cannot merge distinct roughness maps. Scalar-only and
colour+scalar supported; unprepared sync native/OBJ/Join still refuse. No project
schema/history/brush/UI/kernel/provenance changes. Five actual writer/File/PNG/async/
binding/refusal/source-immutability regressions added; old917 async refusal updated
to stale-binding validation, other guards retained. Changed owners and recursive
parent/Lab cache graph918; protected Multi1.0/frozen/modelling and accepted Paint UI
retained. Read docs/roughness-export-918.md. Full validation/publication follow.
No roughness controls/preview yet; next original painter scalar channel integration.
Manual nearby: export differently painted original/copy to NOMAD and GLB, confirm
independent colour/UV placement; paint Save/Open/history remains protected917PASS.


User reminder — 19 October 2026: every build completion must explicitly state
whether there is something to test, with build/readiness and quick hands-on checks,
or clearly state no new hands-on test is needed. Reaffirmed in AI_WORKFLOW.md.


.918 final local validation: Node24.19.0 full **2,594 PASS / 0 FAIL / 0 skipped**.
Five new export integrations and all existing paint/image/UV/modelling checks pass.
Initial cache preparation accidentally repinned unchanged917 shell owners; regression
checks caught this, unrelated pins were restored, reviewed contract passed, and the
final complete suite above ran against corrected source. No bad graph published.
Multi1.0 and frozen betas unchanged. Publication verification follows.


## .918 publication verified — 19 October 2026 (Brisbane)

Runtime commit `57a53f93ffb8c9a194bb1baaccbb738ab0d8b924`, tree
`c15f998e6ecaa416e159bca959312370e419b048`, is published. Hosted topology
regression run `39232675588`, job `117994153957`, completed successfully;
Pages run `39232675125` completed successfully. The build's recorded local full
suite is 2,594 PASS / 0 FAIL / 0 skipped; this continuation verified hosted success,
without rerunning the local suite. All 19 checked live files byte-match main:
shell/manifest, every changed runtime and Lab file, and protected Multi1.0.
No runtime changes in this continuation and no .918 device PASS inferred.

The app is ready for testing — build .918. Export differently colour-painted
original/copy to NOMAD and GLB; check independent colour and UV placement. Repaint
the copy and repeat NOMAD export to confirm the original remains unchanged.
Roughness fixtures are automated; there are no roughness controls to test yet.
Next narrow build: visible roughness channel/preview through existing compact Paint,
raster/input/history owners, preserving scalar data semantics and existing exports.


## .919 — Roughness Pencil painting and grayscale inspection — 19 October 2026

User .918 PASS protects independent original/copy colour and UV placement in NOMAD
and GLB, including repaint/re-export isolation. Audit c005f107: .917 resource/project/
history and .918 original writers exist; no scalar channel in the painter. Extend
original viewport-paint-core and compact left UI only. Channel Colour/Roughness,
0–255 value slider, same size/hardness/opacity/pressure and BoxLab/Klecks samplers.
Opaque raster's raw-byte interpolation carries equal RGB values; publish owned R8
through original roughness resource/pool and scene checkpoint. White default =255;
0 smooth /255 rough. No gamma conversion or colour blend modes in scalar math.
Grayscale inspection is temporary and labelled; Done returns existing colour/Studio
appearance. No lit material roughness preview yet. New maps512²; valid other sizes
remain savable/exportable but painting refuses without resampling. Roughness channel
has no layers/masks/image operations; original colour controls disabled, restored
on Colour. Channel change cancels live contact/placement, never adds history.

Scalar identity joins existing async/current-state guards. Invalid/stale binding,
quota/checkpoint failure rolls back preview and leaves scene/shared resources intact.
Original single/Multi Duplicate, history, scenev6 Save/Open and NOM/GLB writers remain
owners. Only two painter modules and their shell pins change; new child references
use existing918 resource/pool pins. Multi1.0/frozen/modelling/render/export kernels,
Lab and brush sources unchanged. Six focused integration checks cover actual UI,
bytes/cancel/coverage, history/project, actual single+Multi Duplicate and GLB/native
PNG, quotas/rollback and stale/non512 refusals. Full validation/publication below.

Next DEVICE: Paint → Channel Roughness, paint value0 then255 elsewhere; inspect gray
map. Colour returns original paint; reselect Roughness to inspect retained map.
Done/Undo/Redo, Save/Open then Roughness; duplicate/repaint and export NOMAD to check
smooth/rough regions under lighting. No rendered/iPad performance acceptance inferred
from Node adapters. Next build: lit roughness preview through existing material/
surface lifetime owner, retaining accepted colour appearance where no scalar exists.

.919 final local validation: Node24.19.0 full **2,600 PASS / 0 FAIL / 0 skipped**.
Six new scalar integration checks pass; reviewed release contract5PASS and original
colour/mask checks retained. No runtime tests skipped, no protected/frozen changes.
Publication verification follows; actual iPad/grayscale/native-lighting gate pending.


## .919 publication verified — 19 October 2026 (Brisbane)

Runtime `76e48e3b4ee5dc73018e566a5f8a4b323ca3bac9`, tested tree
`e58d35ee563881ae74fefbb03c3cfbfe62f567b2`, is published. Connected Git Data
created the identical local tested tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39242723896` / job `118027165309` both pass
2,600 tests, zero failures/skips; hosted complete logs verified counts. Pages
`39242722754`, deploy job `118027373427`, completed all deployment steps successfully.
Ten fresh live files byte-match tested source: shell/version, both changed painter
owners, both recovery scripts, paint target, roughness resource/pool and Multi1.0.
Initial predeployment requests served918; final complete graph matches919.
Shell push lacked credentials; connected Git Data publication used expected-parent,
non-forced ref update. No protected/frozen/modelling/export/render changes.

All four continuity files are current; this proof changes docs only. User918PASS
protected. .919 iPad Pencil/grayscale/navigation/native-lighting acceptance pending;
no actual rendered proof inferred from Node adapters. Ready for hands-on checks in
this build's entry. Next lit material preview through existing surface/lifetime owner.


## .920 — lit roughness material preview — 19 October 2026

User .919 PASS protects Roughness0/255 Pencil painting, Channel/grayscale retention,
Undo/Redo, Save/Open and native smooth/rough map handoff. Audit fb7f928a: original
paint-target surface is unlit Basic, render-modes owns existing Studio/base lighting.
Extend SAME paint surface/lifetime; no new mesh, raycast, shader, light or history owner.
Paint Preview select offers Channel(default, preserving919) / Lit material. Existing
UI/input owner cancels active contact/placement on toggle; no scene/history metadata.
Live Standard material receives current flattened colour(sRGB) and roughness(linear
NoColorSpace/G), factor1/metalness0/white colour. Working roughness reads raw equal-RGB
bytes from original opaque raster; no gamma/factor bake, resampling or source writes.
Dirty updates coalesce with original frame tick; textures/materials reused until dispose.

Committed valid roughness displays lit after Done/rebuild in original Studio/Solid/
UV Image modes, active and inactive/locked objects. Scalar-only uses neutral white;
colour-only remains original unlit appearance unless explicit Paint Lit preview.
Both channel identities/UV binding checked after await; stale scalar is not sampled,
valid colour can retain Basic fallback. Malformed scalar/unsupported owners safely
fall back to original body; stale colour or all invalid channels dispose preview.
Existing diagnostic modes clear through same lifetime owner. All surface textures
are privately owned; dispose once on body/mode/session loss; original body restored.
Non-square16–512 committed data maps display without resampling (editing512² rule
retained). Auxiliary lit textures up to two512²RGBA buffers per surface, plus existing
channel surface and GPU copies; not a measured device-performance/memory claim.

Six focused integration checks cover exact data/sRGB/UV/material settings and lifetime,
scalar-only/colour-only/stale fallback, actual UI toggle/cancel/dirty coalescing, live
colour+scalar isolation/checkpoint rollback/body disposal, async/project/history and
actual render owner active/inactive/mode behavior. Node uses real Three materials,
geometry and pixels; no WebGL render, highlights, iPad latency or Nomad parity proof.
Same source resources/projectv6/brushes/export algorithms retained. Four changed
runtime owners plus recursive export/Lab cache graph; Multi1.0/frozen unchanged.
Read docs/roughness-preview-920.md. Full regression/publication evidence below.

Next DEVICE: Roughness → Preview Lit material; paint0 then255, orbit in Studio to
compare highlights. Channel returns retained grayscale, Lit returns colour/material.
Done keeps lit roughness; Save/Open and select a different object retain appearance.
Undo/Redo and duplicate isolation remain protected. Existing no-roughness colour
objects retain original look. Then audit remaining material slots, starting Metalness
resource/export/preview owners; keep stages narrow and data-aware, no parity claims.

.920 FINAL local validation: Node24.19.0 full **2,606 PASS / 0 FAIL / 0 skipped**.
Six new focused checks and all legacy semantics pass. Reviewed shell/cache-contract
5PASS; other export/Lab parent edits verified pin-only; protected Multi1.0/frozen intact.
Initial preparation run caught an incorrect temporary write target that replaced the
local HTML shell with cache-fixture JSON. Restored shell from main, applied only reviewed
pins/markers, corrected fixture destination, then reran the entire final suite above.
No malformed shell published and no behavior checks relaxed. Publication proof follows.


## .920 publication verified — 19 October 2026 (Brisbane)

Runtime `b3aae5266bcff0f206500d2e5fea278825e5cd41`, tested tree
`22b91cd354bb03f4acd9540adf4952b04a69b546`, is published. Connected Git Data
created an identical local tested tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39245427937` / job `118036074696` both pass
2,606 tests, zero failures/skips (hosted complete logs verified). Pages run
`39245427818` deploy job `118036289017` completed all deployment steps successfully.
All18 fresh live shell/version, four runtime owners, complete changed export/Lab
parent graph, recovery, protected Multi1.0, retained roughness resource/pool and
project codec files byte-match tested source. Initial predeployment reads served919;
final complete checked graph matches920. No frozen/modelling/brush/project/export
algorithm changes. Source scalar bytes/data semantics retained; no custom lights.

All four continuity documents updated; this proof is docs-only. User919PASS protected;
920 actual iPad highlights/material appearance/latency acceptance remains pending,
not established by Node Three material/texture tests. Ready for hands-on Paint
Roughness → Preview Lit material0/255/orbit, Channel return, Done/SaveOpen/selection
and existing no-roughness colour appearance. Next remaining material-slot audit
(Metalness candidate) follows device feedback, through original owners.


## .921 — metalness data/project foundation via shared scalar owners — 19 October 2026

User920PASS protects Lit/Channel roughness preview, highlights, Done/SaveOpen/selection
appearance and original colour-only look. Audit main05ddf085: imported NOM/GLB metalness
slots exist; editable resource/scene transport do not. Extract the accepted917 R8
validation/canonical byte codec and dedup/quota/predecode pool into shared scalar
owners; existing roughness API/descriptor/byte serialization/errors and4MiB unique /
8MiB expanded budgets retained. Metalness uses separate strict linear R8 descriptor,
16–512 axes, UV-v0-first, owned captures, read-only committed sharing. No RGB blending,
new brush/kernel/history/writer or metalness UI/preview delivered.

Explicit scenev7 ONLY when metalness exists: mandatorypaintProjectVersion1–6 delegates
existing envelopes, roughnessv6 retainscolourPaintVersion1–5. Without metalness original
legacy JSON/version retained exactly. Independent metalness pool4MiB unique/8MiB
expanded, original32MiB file and colour/roughness budgets retained. Complete resource/
ref/schema/size preflight before mesh creation; corruption/quota/unsupported owners
refuse atomically. Native UV envelope remains UV-only. Original history snapshots/
restore/addMesh/single+Multi Duplicate carry metalness by read-only reference; edits
replace. Original File Save/Open and render-failure scene/history rollback retained.
Join/linked operations and raw/async OBJ/GLB/NOM exports refuse metalness-bearing
objects, even alongside accepted colour/roughness, so pending channels cannot vanish.
No imported metalness export behavior changed; native paint export adaptation next.

Six new integrations cover codec ownership/channel separation, all six legacy formats/
exact removal/dedup, schemas/refs/quotas/owner guards, actual history+single/Multi
Duplicate, actual File Save/Open/corrupt/render rollback, all writer/Join refusals.
Existing917–920 scalar/paint/preview nearby23PASS. Complete reviewed resource/codec/
metadata/export/parent/Lab graph921; UI/render/brush algorithms unchanged. Multi1.0,
frozen betas and modelling kernels untouched. Read docs/metalness-resource-921.md.
Full regression/publication evidence below. No new metalness device feature yet.

No new hands-on test needed for921; user920PASS is protected. New foundation fixtures
are automated, never a synthetic iPad task. Next narrow build: captured metalness
through existing scalar PNG/NOM/GLB material owners, including combined colour+
roughness+metalness identities/async capture and data semantics. Then visible Pencil
channel and lit preview through existing compact Paint/material owners.

.921 final local validation: Node24.19.0 full **2,612 PASS / 0 FAIL / 0 skipped**.
Six new integrations + existing917–920 nearby23PASS; release contract5PASS.
All other changed JS parents verified pin-only; protected Multi1.0/frozen/modelling
and existing paint/preview/export algorithms retained. No behavior checks relaxed.
No new hands-on gate; user920PASS protected. Publication verification follows.


## .921 publication verified — 19 October 2026 (Brisbane)

Runtime `21ea62ebddef2a404b14e029fdb0744a1bd0862f`, tested tree
`f0d7a3f92abab520806a4ed5874f99f3b7cb25f2`, is published. Connected Git Data
created an identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39248074915` / job `118044791985` both pass
2,612 tests with zero failures/skips; hosted full logs verified. Pages run
`39248074813`, deploy job `118045052264`, completed all steps successfully.
All30 checked live files byte-match tested source: shell/version, every changed
runtime/parent/Lab file, four new scalar modules, recovery, protected Multi1.0 and
retained colour pool. Initial in-flight reads served920/new modules404; final whole
checked graph matches921. No protected/frozen/modelling/brush/preview algorithm changes.

All four continuity files current; this proof changes docs only. User920PASS protects
existing lit roughness/Channel/Done/SaveOpen/selection/colour appearance. Build921 is
complete; no new hands-on test needed because metalness controls/preview/export are
not exposed yet. Fixture transport/history/atomic Open and refusal checks are automated.
Next narrow build: captured metalness through original scalar PNG/NOM/GLB writers,
then original Paint channel/material preview. No metalness visual acceptance claimed.


## .922 — metalness export through original NOM/GLB owners — 20 October 2026

Continue authorized921 foundation; no new device PASS inferred. User920PASS remains
protected for paint/lit roughness/Channel/history/SaveOpen/selection/colour-only look.
Audit main2c438348: existing native metalness slot, scalar PNG, paint capture and GLB
material patch own required transport. Extend these owners; no new writer, schema,
metadata provenance, history, modelling/paint kernel or UI controls.

Capture owned metalness alongside colour/roughness/geometry/native UVs BEFORE await;
original Base target digest validates all channels. Native metalness uses original
lossless grayscalePNG + metalness slot/factor1; roughness factor1/default1 retained.
Original names/content dedup/polygon UV pool/container/24MiB aggregate budget remain.
GLB uses packed RGB data PNG G=roughness(or255), B=metalness, R=255, factors1; only
roughness retains accepted grayscale PNG/metallicFactor0. Same PNG RGB/filter/CRC/zlib
packager gets explicit no-colour-metadata path, not a canvas/gamma/resample encoder.
Packed pair cache plus original colour image cache and full material key distinguish
all colour/roughness/metalness combinations; shared exact resource pairs reuse images.
Absent colour remains white. Independent non-square maps remain exact in NOM; GLB
requires matching roughness/metalness dimensions and refuses rather than resizing.
New data rows remain UV-v0-first, no factor baking or sRGB metadata on scalar data.

Original File actions report metalness counts. Raw OBJ/unprepared sync native/Join
still refuse metalness; invalid descriptor/stale binding/evaluated/imported/linked
owners refuse. Async download captures never assign maps to source scene or native
UV metadata. Resource/projectv7/history/brush/UI/lit preview algorithms unchanged.
Complete changed PNG/export/parent/Lab graph922 only; Multi1.0/frozen unchanged.
Old921 async blanket-refusal assertions now check stale binding; raw guards retained.

Eight new integration tests cover actual NOM/GLB export+loader and File actions,
independent PNG CRC/zlib/channel bytes, combinations/dedup, metal-only defaults,
unequal-size refusal/NOM retention, async snapshots, invalid owners, original native
24MiB preflight AND final writer cap, PNG data-vs-colour metadata/ownership.
Native writer budget test imports its ACTUAL versioned paint-export dependency:
prepared WeakMaps are module-local, so an unversioned Node helper cannot prepare
another versioned module's writer. First fixture attempt hit the intended raw guard;
corrected test wiring, not the runtime guard. Read docs/metalness-export-922.md.
Full regression/publication evidence below; no renderer/Nomad appearance acceptance
inferred from Node adapters. No new hands-on test needed: metalness has no controls
yet. Next original Pencil scalar channel + material preview integration in narrow
stages, preserving existing colour/roughness and independent resource semantics.

.922 final local validation: Node24.19.0 full **2,620 PASS / 0 FAIL / 0 skipped**.
Eight new integrations and all existing paint/preview/modelling/import/export checks
pass; reviewed release contract5PASS. PNG data metadata path preserves old colour/
scalar semantics; source resource/project/history/UI algorithms and Multi/frozen
unchanged. No assertions excluded; old async refusal upgraded to binding contract.
No new hands-on gate; publishing verification follows.


## .922 publication verified — 20 October 2026 (Brisbane)

Runtime `e550ae539d3a59789de95c6b9d18b800f4a7eb27`, tested tree
`28860d5de9252cf60d31a11636082113f678bc95`, is published. Connected Git Data
created an identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39335979744` / job `118345461602` both pass
2,620 tests, zero failures/skips; complete hosted logs verified counts. Pages
`39335978411`, deploy job `118345671446`, completed all steps successfully.
All18 checked fresh live files byte-match source: shell/version, all five changed
export/PNG runtime owners and Lab parents, recovery, protected Multi1.0 and retained
scalar resources/project codec/painter UI/core/paint target. Initial in-flight reads
served921; final complete checked graph matches922. No frozen/modelling/brush/
project/history/preview algorithms changed; same native image budget and raw guards.

All four continuity files current; this proof is docs-only. Build922 complete and
published. No new hands-on test needed: editable metalness controls/preview remain
next; export fixtures and actual File actions are automated, no rendered/native
appearance acceptance inferred. User920PASS remains protected; no921/922 devicePASS
invented. Next original scalar Pencil channel, then existing material preview owner.

## .923 — Metalness Pencil channel and existing lit material preview — 20 October 2026

Audit main f2cc8a38 / .922: scalar resources, codec/history/duplicate and native/GLB
writers already exist; expose them through original compact LEFT Paint and surface
owners. Shared scalar configuration reuses accepted raster, quota/checkpoint and
cancellation paths. Metalness starts black0, brush defaults255; opaque raw equal-RGB
working bytes publish independent linear R8 only. Colour/masks/images stay disabled
while editing either scalar; returning Colour restores existing controls/layers.
Non512 retained maps refuse painting rather than resampling. All identity/binding,
body lifetime, budget and checkpoint refusal rules retained.

Existing surface owns separate linear roughness G and metalness B textures; metal
factor1 with a map, default0 otherwise. Existing lighting/UVs/colour sRGB remain.
Live dirty uploads coalesce; switching Channel/Lit or scalars cancels contact without
history. Committed active/inactive/locked overlays use same owner; disposal frees maps.
No new brush/kernel/writer/history owner, lights, environment, or modelling changes.
Reverse loader/cache graph reviewed and pinned923; protected Multi1.0/frozen intact.
13 new integrations cover UI/raw0/255/opacity/no-op, cancellation, quota/checkpoint,
identity/stale/non512, history/SaveOpen/single+Multi Duplicate, actual NOM/GLB bytes,
linear B material, map independence/lifetime and active/inactive render ownership.
Existing roughness/mask nearby19PASS. Read docs/metalness-paint-923.md.

User920PASS remains protected; /nextbuild alone is not921/922/923 device acceptance.
DEVICE923: Metalness0/255 Channel/Lit, low Roughness highlights, independent channels,
Done/SaveOpen, UndoRedo and duplicate isolation; native Nomad material sanity check.
Next: respond narrowly to923 device feedback before adding more material channels.

.923 local validation: Node24.19.0 full **2,633 PASS / 0 FAIL / 0 skipped**;
13 new integrations, nearby roughness/mask19PASS and release contract5PASS.
No existing assertions relaxed; protected Multi1.0/frozen/modelling unchanged.
Publication/hosted regression/live-byte verification follows. Device923 pending.

## .923 publication verified — 20 October 2026 (Brisbane)

Runtime `e505f232856a7d6581368de7f7cf29e45cc514da`, tested tree
`342c4ca1282a98ab95abfe65a66bccdc311ac757`, is published. Connected Git Data
created the identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39337186659` / job `118349490286` both pass
2,633 tests, zero failures/skips; complete hosted logs verified. Pages run
`39337186074`, deploy job `118349698451`, completed all steps successfully.
All19 fresh live files byte-match source: shell/version, every changed runtime/
export/parent/Lab file, recovery, protected Multi1.0, retained scalar resources/
metalness pool and project codec. Initial in-flight reads served922; final complete
checked graph matches923. No frozen/modelling/lighting/UV or writer algorithm changes.

All four continuity files current; this proof is docs-only. Build923 complete and
ready for hands-on Metalness0/255 Channel/Lit, low Roughness highlights and independent
channels, Done/SaveOpen, UndoRedo and duplicate isolation. Optional native Nomad
appearance sanity check. Actual GPU highlights/Pencil latency and923 device acceptance
remain pending; user920PASS protected, no921/922/923 devicePASS inferred.
Next: respond narrowly to923 device feedback before another material channel.

## .924 — UV workspace layers contained beneath main toolbar — 20 October 2026

User reports intermittent missing TOP-RIGHT MAIN APP buttons during UV Editor;
clarified these are Frame/UndoRedo/Focus/Objects/VIEW, not UV-local controls.
Audit main553ba061: no UV action deliberately hides the toolbar. Header stacking
context is10; viewport had no stacking context, allowing workspace180 to overpaint
header descendants (including VIEW dropdown200 trapped inside header10).
Add one active-UV-only isolation rule in original uv-workspace stylesheet: viewport
contains its own layers while visible workspace exists. Original header remains
above it; closing/hiding UV automatically removes containment. No z-index arms race,
DOM replacement, event/pointer/history/model/UV/paint algorithm changes. Refresh
UV workspace + Mesh Health loader and shell/recovery924; unrelated pins retained.

Source layering defect identified; exact intermittent iPad button disappearance
not reproduced. Cloud main WebGL creation fails (same known environment limitation),
so no full-app rendered acceptance claimed. Synthetic data-URL layout experiment
blocked by browser URL policy; no workaround attempted. Nearby workspace navigation/
history/lifetime/background/Focus + release20PASS. Initial prep contract caught an
over-broad shell pin replacement; restored unrelated pins before final validation.
No tests weakened, no user923PASS inferred; user920PASS and protected Multi1.0/frozen
remain. DEVICE: repeatedly enter/exit UV, pan/pinch/edit/UndoRedo, check top-right
buttons and VIEW dropdown while inside UV and after Back to3D. If disappearance
persists, obtain screenshot and exact trigger before more presentation changes.
Metalness923 device gate still pending. Next:924 device feedback, narrow repair only.

.924 final local Node24.19.0 regression: **2,633 PASS / 0 FAIL / 0 skipped**;
nearby UV/workspace/history/Focus/background/release20PASS. Final source contains
only active-UV isolation + reviewed loader/release pins; no assertions relaxed.
No rendered/device disappearance acceptance inferred; publication proof follows.

## .924 publication verified — 20 October 2026 (Brisbane)

Runtime `97a4d9e118e8a2bc71b66b90e393eec3818dc264`, tested tree
`0413e5a8253f822d93154f1e4d145b69f0bb97f6`, is published. Connected Git Data
created the identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39338873374` / job `118355146518` both pass
2,633 tests, zero failures/skips; complete hosted logs verified. Pages
`39338872454`, deploy job `118355375163`, completed all steps successfully.
All16 fresh live files byte-match source: shell/version, UV workspace/Mesh Health
loader, recovery, protected Multi1.0, original header/toolbar/view CSS and owners,
painter, retained scalar resources/pool and project codec. Initial in-flight reads
served923; final checked graph matches924. No UV/model/paint/history/input algorithm
changes; only one active-UV CSS rule and reviewed release/cache references.

All four continuity files current; this proof is docs-only. Build924 complete and
ready for iPad retest: repeatedly enter UV Editor, pan/pinch/edit/history, use VIEW,
then Back to3D; confirm main top-right buttons remain visible and usable. Source
layering issue repaired; exact intermittent Safari disappearance still needs this
device confirmation. Cloud main WebGL unavailable, no full-app rendered proof.
If it persists obtain screenshot and exact trigger before further UI changes.
User920PASS protected;923 Metalness device gate still pending, no inferred PASS.

## Device feedback — .924 toolbar PASS; Metalness FAIL — 20 October 2026

User: “PASS for the fix.” Protect .924 main top-right toolbar visibility through UV
Editor; keep active-UV viewport isolation and original header/action owners intact.

Metalness is NOT accepted: user reports whole model black in Channel, white draws
black / black draws white, Lit paints black, and no metal channel in export.
Treat all reported symptoms as an open device failure; do not infer Metalness PASS
from the separate toolbar acceptance. No speculative inversion or resource migration.

Audit current009d45f3: slider forwards integer0–255 directly; scalar raster publishes
raw R8 independent of colour; Channel uses grayscale; Lit samples B with factor1;
existing native slot and GLB packed B receive captured metalness. Rerun actual UI/
painter/history/duplicate/preview/export suites:21PASS/0FAIL/0skip. Those fixtures
write255 white/0black and contain exact metalness in NOM/GLB, so they do NOT yet
reproduce user failure. Lit material/scene have no reflection environment; possible
dark-metal appearance contributor, NOT a confirmed diagnosis of all symptoms.
Cloud GPU limitation still prevents rendered-device reproduction.

Next required evidence: affected .boxlab project and its exported .nom, plus screenshot
with Channel/Preview selector and Value visible. Trace exact authored bytes/binding,
actual exported slot/factors and displayed preview before changing slider semantics.
Do not dismiss report because fixtures pass. Keep original owners; no parallel material
or brush implementation. Runtime remains924, no new build or new manual gate yet.

## .925 — painted metal Lit preview reflection input — 20 October 2026

User clarified with924 screenshots + METAL TEST.boxlab/.nom: Channel255 draws white
correctly; metal exports perfectly in Nomad. Smooth metallic patches turn black in
BoxLab Lit, including when Roughness0 is painted over metal. Prior suspected byte
inversion/export loss are superseded by concrete evidence. Decoded actual project
has independent512² colour and metalness; metal contains0–255. Actual native material
has color+metalness, metalness/factorMetalness1; exported grayscalePNG matches EVERY
project metalness byte exactly. Supplied project predates shown roughness edit; no
roughness map present in that snapshot, not proof of dropped roughness. Uploads remain
unmodified and are not copied into runtime/repository.

Root source omission: Standard painted metal had no scene/material reflection input.
Direct lights give narrow highlights; smooth metal can otherwise show black. Keep raw
0/nonmetal /255metal semantics and existing writers. Original surface/lifetime owner
now acquires a local room PMREM only for metallic Lit material with no existing scene
environment. Original Three179 RoomEnvironment + PMREMGenerator,128cube size, no HDR
network fetch, custom shader or added live-scene lights. Independent envMap per material
uses shared per-renderer/refcount pool; generator/room temporary assets disposed after
creation, render target freed exactly once after last surface. Channel holds accepted
unlit map, colour/roughness-only paths unchanged; explicit scene environment respected.
Source paint/UVs/history/projects and export factors/maps unchanged. No inverted-slider
workaround, source migration or scene-global lighting change.

3new regressions cover original surface binding of reflection+exact scalar channels,
Channel/Lit reuse/source preservation, colour-only/custom environment isolation,
multiple surfaces/reference lifetime, renderer separation and failed-generation retry.
Nearby new+roughness/metalness/export30PASS, release5PASS; full/publication below.
Cloud GPU cannot render actual main; fake target verifies ownership only, not GPU look.
Official API: threejs.org/docs/pages/RoomEnvironment.html and PMREMGenerator.html;
pinned installed Three179 source verified supports fromScene options.size.

User924 toolbar PASS protected; current runtime correction only painted material
reflection path and reviewed reverse loader graph925. Metalness authoring/exports
are confirmed by user clarification,925 visual acceptance pending. DEVICE: reopen
saved painted cube, Lit + Metalness255 and Roughness0, orbit; should reflect studio
panels rather than solid black. Compare Roughness255, Channel0/255, Done/reopen and
NOMAD export. Next respond narrowly to925 visual feedback before new channels.

.925 final local Node24.19.0: **2,636 PASS / 0 FAIL / 0 skipped**;
nearby30PASS and release5PASS. Actual supplied NOM/project metalness compared byte
for byte: identical. No test assertions relaxed; no source/user file modifications.
Protected924 toolbar and Multi1.0/frozen retained. Publication proof follows;
real GPU/925 iPad reflection appearance still pending.

## .925 publication verified — 20 October 2026 (Brisbane)

Runtime `597659e1889220b0a209c1028ec518cb526023c5`, tested tree
`760f3a6e749949ced660cf536d5ead98daff0829`, is published. Connected Git Data
created the identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39362761751` / job `118432489899` both pass
2,636 tests, zero failures/skips; complete hosted logs verified. Pages
`39362761578`, deploy job `118432624041`, completed all steps successfully.
All20 fresh live files byte-match source: shell/version, new reflection helper,
original paint surface and every changed runtime/export/parent/Lab file, recovery,
protected Multi1.0, retained scalar/project owners and accepted924 UV isolation.
Initial in-flight reads served924/new helper404; final checked graph matches925.
Only painted material reflection behavior changed; native/GLB algorithms and source
scalar values retain exact accepted bytes. Supplied project/native files unmodified.

All four continuity files current; this proof is docs-only. Build925 complete and
ready for iPad Lit material metal255/roughness0+orbit reflection check, rough255
blur comparison, Channel0/255 and Done/SaveOpen. Existing Channel and native export
confirmed correct by supplied files/user clarification, not reversed. Real GPU
reflection appearance and latency remain device-pending; Node PMREM target adapter
verifies binding/sharing/lifetime only. User924 toolbar PASS protected.
Next:925 visual feedback, narrow fixes before further material-channel work.

## .926 — whole-object Tap Fill; requested brush roadmap — 20 October 2026

User925 feedback: reflections still not visible in BoxLab preview; Nomad export
“great” and protected.925 visual fix is NOT accepted. No further speculative lighting
change in926; preserve raw maps and correct native handoff. Need actual925/926 preview
version/state or renderer diagnostics before claiming another reflection repair.
User requests Tap to Fill, alpha compatibility, delete-paint/eraser, blur and smudge.
Clarified Tap Fill default WHOLE OBJECT, selected layer/channel, not island/flood region.
Audit existing raster/input/stack/history and prior Klecks integration audit first.

Original raster now shares exactly the same coverage/opaque/straight-alpha texel
operation for brush and fill. New Tool selector Brush / Tap fill · whole object.
Pencil/mouse down must hit visible selected mesh; whole512² selected layer/channel
previews at current opacity/value, release commits once via original finish/preflight/
checkpoint/COW. Size/pressure do not limit fill. Drag>8px, pointercancel/tool/channel
switch/body loss cancel; fingers still navigate, background contacts never fill.
Colour/image/hidden-layer/scalar eligibility guards retained; image colour remains
read-only, editable masks fill normally. No-op adds no history; quota/checkpoint
failure restores original resource/preview/navigation. No schema/writer changes.

4new integrations: exact shared raster coverage/alpha/no-op/cancel; actual UI layer
fill and source preservation/UndoRedo/SaveOpen/native PNG; independent scalar+mask
fill; mesh miss/finger/drag/cancel/settings/body-loss/checkpoint rollback. Nearby19PASS;
full and publication below. Original brush expectations retained, no frozen/Multi/kernel
changes. Reviewed shared raster/main+Lab reverse cache graph926 only.

Remaining requested brushes are accepted roadmap, not delivered buttons: eraser
(transparent overlays/masks; explicit Base reset semantics), alpha tips (bounded PNG
coverage/rotation with original brush), blur and smudge with UV-island/seam-aware
sampling so neighbouring atlas islands cannot contaminate unrelated surfaces.
No ABR import or general Nomad brush-format compatibility promised. Prefer audited
Klecks algorithms in existing raster/input/history over another painting engine.
Next narrow build: reflection diagnostic evidence plus eraser/alpha implementation;
keep blur/smudge scope bounded and test before exposing. No new material channel work.
DEVICE926: choose Tool Tap Fill, tap mesh with chosen colour; UndoRedo. Fill an overlay
at50% opacity; confirm underlying paint retained. Fill Roughness/Metalness0/255 and
check Channel/export independence; switch Brush and confirm normal Pencil strokes.

.926 final local Node24.19.0 regression: **2,640 PASS / 0 FAIL / 0 skipped**;
new fill4PASS, nearby19PASS, release5PASS. Initial preparation contract caught shared
Lab raster omitted from loader closure; complete main/Lab graph reviewed and updated
before final run. No assertions relaxed; protected Multi1.0/frozen/export retained.
Reflection925 remains user-reported unresolved, no lighting fix claim in926.
Publication and hosted/live verification follow.

## .926 publication verified — 20 October 2026 (Brisbane)

Runtime `3b01bce1d66b7a06b2286565811f5e67962ab91f`, tested tree
`e606147e30b8f86de7b009b25c31af536963edec`, is published. Connected Git Data
created the identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39365018326` / job `118439759937` both pass
2,640 tests, zero failures/skips; complete hosted logs verified. Pages
`39365017500`, deploy job `118439889747`, completed all steps successfully.
All19 fresh live files byte-match source: shell/version, main painter/core, shared
raster and complete changed Lab session/loader graph, recovery, protected Multi1.0,
retained scalar/codec/native export/paint export/material/reflection/UV owners.
Initial in-flight reads served925; final checked graph matches926. No frozen,
modelling, project or export algorithm change; original brush semantics retained.

All four continuity files current; proof is docs-only. Build926 complete and ready
for Tool → Tap fill · whole object: tap colour fill/UndoRedo, overlay50% preservation,
scalar0/255 independence and return to Brush. Alpha tips, eraser, blur and smudge are
requested pending stages, not implemented. Reflection preview remains user-reported
unresolved despite925, no new lighting repair claimed. Nomad export confirmed great
and protected;924 toolbar PASS protected. Next:926 device feedback, narrow eraser/
alpha additions and evidence-led preview diagnosis through original owners.

## .927 — explicit scalar label rows and Eraser — 20 October 2026

User926PASS protects whole-object Tap Fill/opacity/history/channel workflow. Screenshot
identifies earlier metal white/black confusion as inline hint text joining readout:
“255Black…” / “0Black…”. No inverted bytes. Shared scalar controls now grid rows:
label + flexible slider + fixed3ch readout, then separate block hints. Explicit
0=non-metal(black)/255=metal(white); roughness0=smooth(black)/255=rough(white).
Help cannot sit beside numeric output. Compact LEFT dock/scroll/footer retained.
No scalar/data/export/light semantic change; reflection925 remains separate unresolved
report, not implied PASS from926 or this clarification. Native export protected.

Next requested narrow brush: original Tool selector gains Eraser. Same samplers,
pressure/size/hardness/maximum per-contact coverage and existing commit/checkpoint/
COW/pools. Transparent colour overlays reduce alpha only, retaining RGB/source/base;
Base resets white. Roughness resets255, Metalness0, masks reveal (raw0 if inverted,
255 otherwise). Original image colour stays retained/read-only; erase its mask.
No scene/material opacity, destructive image baking or deletion of layer/resource.
Colour controls disable for Eraser and restore on return; colour brush setting retained.
Cancellation/settings/body-loss/failed checkpoint retain original pixels/history.
Original Brush and accepted Tap Fill retain semantics; no new pointer/history owner.

3new integration tests cover alpha coverage/RGB/no-op/cancel; actual UI overlay/Base
isolation + UndoRedo/SaveOpen/exact composed native PNG; defaults/mask inversion/
scalar independence and refusal rollback. Existing fill/roughness/metalness/mask23PASS;
full/cache/publication below. Shared main/Lab raster reverse graph repinned927 only;
protected Multi1.0/frozen/modelling/UV/project/native writer unchanged.
DEVICE927: read Metalness0/255 hint below slider with no joined text; erase a painted
overlay to reveal lower paint, UndoRedo; erase Base/scalars, switch Brush/Fill back.
Alpha PNG tips next, UV-safe blur/smudge remain queued. Reflection diagnosis remains
open and should use device/version/renderer evidence, no further lighting guesses.

.927 final local Node24.19.0: **2,643 PASS / 0 FAIL / 0 skipped**;
3new eraser integrations, nearby23PASS and release5PASS. No tests relaxed.
Protected926 Fill/924 toolbar/native export/Multi1.0/frozen retained. Scalar mapping
unchanged; layout/device confirmation and Eraser hands-on gate pending.
Publication/hosted regression/live verification follows.

## .927 publication verified — 20 October 2026 (Brisbane)

Runtime `2fab3eb743d00acdfb93c053957ad1d9be8f6f68`, tested tree
`c97a8423f236aec542b314541b9a9529847b0413`, is published. Connected Git Data
created the identical tested local tree; fetched origin/main matched exactly.
Local Node24 and hosted regression `39369984553` / job `118455433985` both pass
2,643 tests, zero failures/skips; complete hosted logs verified. Pages
`39369984116`, deploy job `118455588608`, completed all steps successfully.
All19 fresh live files byte-match source: shell/version, painter/core/shared raster,
complete changed Lab graph, recovery, protected Multi1.0, retained scalar/codec/native
and paint export/material/reflection/UV owners. Initial in-flight reads served926;
final checked graph matches927. No frozen/modelling/UV/project/writer changes.

All four continuity files current; proof is docs-only. Build927 complete and ready
for label separation/explicit0-255 meaning and Tool Eraser overlay reveal/UndoRedo,
Base white/scalar defaults and return to Brush/accepted Tap Fill. Actual iPad text
layout and Eraser feel remain device-pending; automated tests are not visual proof.
User926 Fill and924 toolbar PASS protected; native export correct. Alpha PNG tips
next; UV-safe blur/smudge pending. Reflection925 remains independently unresolved,
not a slider inversion or an inferred PASS from the corrected help text.

## .928 — Paint stays open across Undo/Redo — 20 October 2026

User .927 PASS protected: scalar hint layout and Eraser, alongside .926 Fill and
.924 toolbar. Requested history gesture fix takes priority over PNG alpha tips.
Audit: original main doUndo/doRedo restores scene/body and painter closes on disposal;
Paint footer also explicitly closed. Original history owner now brackets restoration
with painter preparation/resume. Cancel transient stroke/image before capture, close
old display, reopen on rebuilt active body; retain layer if present, channel/mask if
valid, Lit/Channel preview and existing brush/action/slider controls. No duplicate
history or gesture owner/checkpoint. Empty history and rapid repeated history retain
Paint; Done/other session/object changes defeat stale reopen. Original two/three-finger
gestures, toolbar and footer share this path. Five regressions execute original main
Undo/Redo and touch-end functions with real scene snapshots, paint resources and UI.
Reflection preview remains unresolved; native Nomad export remains correct. Alpha
PNG tips next, UV-safe blur/smudge pending. Device .928 acceptance pending.

.928 local Node24 full regression: **2,648 PASS / 0 FAIL / 0 skipped**;
five new history regressions and reviewed release contract5PASS. Protected Multi1.0
and frozen builds unchanged. Publication/hosted/live-byte verification follows.

## .928 publication verified — 20 October 2026 (Brisbane)

Runtime `6584f8d060dbbe8a52f901d814d655cece4209ba`, tested tree
`e554ccf0c77018eb4b3fd4134ab80f50a8bddd90`, published through connected Git Data
with the exact locally tested tree; fetched origin/main matched and working tree clean.
Local Node24 and hosted Node22 regression run `39373206187`, job `118465435842`,
both **2,648 PASS / 0 FAIL / 0 skipped**; full hosted log totals verified. Pages run
`39373205537`, deploy `118465573202`, completed successfully. All17 checked fresh
live files byte-match: shell/version, changed main/painter, recovery, unchanged paint
core/raster/scalar/project/export/reflection/UV and protected Multi1.0. Frozen builds
unchanged. All four continuity files current; this proof is documentation-only.

Build928 complete and ready for two-finger Undo / three-finger Redo while Paint stays
open, continued Pencil strokes, retained channel/preview/brush controls and original
Paint footer history. Done still closes. User927 PASS protected; actual928 iPad
acceptance pending. Reflection preview remains independently unresolved; native export
correct. Next bounded PNG alpha tips; UV-safe blur/smudge pending.

## .929 — PNG alpha brush tips; .928 user PASS — 20 October 2026

User .928 PASS protects Paint staying open across two/three-finger and footer
Undo/Redo, retained controls and continued Pencil strokes. Audit main5ee8bb54:
original shared raster/input/history already own brush and Eraser; no custom tip
importer/sampler. Add bounded PNG coverage through those SAME owners, reusing907
image preflight/decode. Brush settings: Load alpha PNG / rotation / Round tip.
PNG≤256²/256KiB, luminance×alpha coverage; white paints, black/transparent skips.
Owned R8 tip≤64KiB, copied per contact; top-first/aspect-preserving rotated bilinear
sampling in UV texels. Alpha replaces round hardness, original pressure/opacity cap/
source-over/erase/cancel retained. Whole-object Fill ignores tip. No new pointer,
history, paint-resource/project/native writer or modelling kernel. Tips/rotation are
session preferences, retained through928 reopen but not saved in.boxlab. Marks persist.
Late/invalid imports retain previous tip and committed work; original decode cleanup.
Read docs/paint-alpha-929.md. Four focused tests cover limits/cleanup/coverage ownership,
rotation/aspect/cancel/erase, real UI/history/project/native PNG and async refusal.
Original shared raster reverse main/Lab cache graph929 reviewed; Multi1.0/frozen intact.
Reflection preview remains unresolved, native export correct. Alpha device gate pending.
Next device alpha feedback, then UV-safe blur/smudge; viewport/baked AO and Edge-based
seam-authoring remain queued for existing-owner audits, not delivered features.
Validation/publication evidence follows; no rendered or device performance claim.

.929 final local Node24.19.0: **2,652 PASS / 0 FAIL / 0 skipped**.
Four new alpha tests and original nearby18PASS; release/cache checks included.
No assertions relaxed. Shared raster main/Lab reverse graph929 reviewed; Multi1.0
and frozen builds unchanged. Publication/hosted/live verification follows.

## .929 publication verified — 20 October 2026 (Brisbane)

Runtime `c9f29fa240fa87a4a3310138058b1cc6f906e58a`, tested tree
`cafdf77c8cdcf612f411659ea1ff953b5ade692f`, published via connected Git Data.
All18 uploaded blobs and tree match locally tested source; fetched main identical.
Local Node24 and hosted Node22 regression39409570949/job118583708420 both
**2,652 PASS / 0 FAIL / 0 skipped**; full hosted logs verified. Pages39409570873,
deploy118583935503 completed successfully. All16 fresh checked live files byte-match:
shell/version, every changed runtime/Lab owner, recovery, protected Multi1.0,
retained image importer/export/paint surface. Frozen builds unchanged.

All four continuity files current; proof is documentation-only. Build929 complete
and ready for Brush settings → Load alpha PNG≤256²/256KiB, rotate/paint/overlay
Eraser, UndoRedo and continued painting, Round tip, SaveOpen/export retained marks.
User928PASS protected;929 visible/Pencil/picker/latency acceptance remains pending.
Reflection preview independently unresolved; native exports correct. Next alpha
feedback then UV-safe blur/smudge; AO and Edge seam audits queued, not implemented.

## .930 — solid Object-mode display, no modelling cage — 20 October 2026

User requests removing the distracting Object-mode X-ray, especially while painting.
Audit current6ce62fe3/.929: main addCage uses depthTest:false neutral axis-line material
for every selected Object edge, drawn over solid body/paint. Actual VIEW X-Ray is a
separate explicit diagnostic mode; do not confuse it with this automatic cage.
Original cage batch gets optional showEdges(defaulttrue); main passes false in Object,
showVertices remains Vertex-only. Surface cage geometry/batches are not allocated; isolated loose edges remain
visible with ordinary depth-tested edgeMaterial so wire-only objects do not vanish;
original invisible indexed edge/vertex picking proxies/bridge registry remain intact.
Mirror cage is also omitted in Object; active SubD no longer evaluates spare mirrored
base solely for that omitted wire. Original evaluated surface and its geometry cache
are unchanged. Vertex/Edge/Face restore their original cages and material/order/selection
semantics. Clean/Soft, Multi/group tints, gizmos, history, brush/paint/material/export
owners untouched. Explicit VIEW Wire/X-Ray modes retain deliberate user control.
No frame-rate or broad memory claim; removed visual cage draws/allocation only.

Two new native-owner tests cover Object↔component transitions, absent visual batches,
actual Three raycast proxy IDs/disposal, mirrored SubD base-call counts and exact solid
geometry. Existing810/851 Object visual-cage expectation replaced by new user request;
all component/proxy assertions retained. Existing850/809/812 render fixtures now supply their real selectionMode='face'
dependency;809 Object loose-wire material expectation follows the new depth-tested
policy, all component/geometry/metadata/enumeration assertions retained. No production
fallback or weakened cache/timing checks.
Focused cage/cache/timing/release29PASS and earlier paint-history/tint/cage24PASS.
Legacy809 loose-wire normalization inspects a CLONE: original loose edges() can add
its historical faces[-1] sentinel. Original source-preservation assertion retained.
Only main/cage batch and shell/recovery cache930; Multi1.0/frozen unchanged. Alpha929
manual gate not inferred PASS. Reflection preview independently unresolved; exports correct.
Next DEVICE Object orbit/paint no through-cage; component cages return; Multi/gizmo and
Paint UndoRedo stay intact. Then resume alpha feedback/UV-safe blur/smudge; AO/seams queued.
Full validation/publication follows; no rendered/iPad proof inferred from Node.

.930 final local Node24.19.0 regression: **2,654 PASS / 0 FAIL / 0 skipped**.
Focused native cage/cache/timing/release29PASS; original surface/proxy/metadata,
history/paint/alpha/image/native export assertions retained. Only superseded Object
visual cage and depth-tested loose-wire expectations changed. Multi1.0/frozen intact.
Publication/hosted/live verification follows; iPad display acceptance pending.

## .930 publication verified — 20 October 2026 (Brisbane)

Runtime `defbd5b79b89166aaef3a8e479ab09e6bce1df63`, tested tree
`d4234bfa273e1640ff515b9937f016f0849efb24`, is published. Connected Git Data
uploaded all13 exact local blobs/tree; fetched main has identical tested files.
Local Node24 and hosted Node22 regression39411220064/job118589175903 both pass
**2,654 tests / 0 failures / 0 skipped**; complete hosted logs verified. Pages
39411219467/deploy118589389324 completed successfully. All11 checked fresh live
files byte-match: shell/version, main/cage batch, recovery, protected Multi1.0 and
unchanged painter/raster/render/material surface. Frozen builds unchanged.

All four continuity files current; this proof changes documentation only. Build930
complete and ready for Object-mode solid orbit/paint without automatic through-cage,
Vertex/Edge/Face cage restoration, Object return and Paint UndoRedo/continued marks.
Loose wire geometry remains depth-tested; original picking/bridge/cache owners intact.
No measured FPS claim or rendered iPad acceptance inferred. User928PASS protected;
929 alpha gate remains pending. Reflection preview remains independently unresolved;
native exports correct. Resume alpha feedback then UV-safe blur/smudge; AO/seams queued.

## .931 — Blur within original polygon faces; .930 user PASS — 20 October 2026

User930PASS protects solid Object display/component cages and Paint/history. Audit
maina9f2a10d: original UV inspector owns islands, exporter owns triangle emission;
no neighbour brush exists. First Blur clips BOTH reads and writes to picked polygon
face; never samples adjacent atlas faces. Original preview builder gains opt-in frozen
triangle→source-face metadata from its existing emission loop (group order retained).
Default previews/export bytes unchanged. Painter requests map; new small filter-domain
raster labels original geometry,512²,2M scanned budget. Sampled interior overlaps,
out-of-tile/degenerate/unsupported UVs refuse atomically; ambiguous borders excluded.
No new triangulation/signature/UV editor/input/history/resource/writer owner.

Tool Blur · within face uses original raster, samplers, raycast and commit/rollback.
Fixed five-tap centre4/cardinal1 smoothing of stroke-start pixels; face-only reads and
writes, renormalized clipped weights. Maximum per-contact coverage/opacity retained;
lift/repeat for stronger smoothing. Same size/pressure/hardness/alpha tips. Transparent
layers use premultiplied RGBA filtering/interpolation to avoid hidden-colour halos;
scalar/mask raw values stay independent. Colour picker ignored/disabled. Base/layers/
masks/Roughness/Metalness work; retained image colour remains read-only. No across-face
or seamless/world-radius claim, no Smudge yet. Original scene checkpoint/COW/pools,
SaveOpen/NOM/GLB and Paint history928 remain; domain1MiB/session+1MiB/contact is transient.
Read docs/paint-blur-931.md. Five new regressions + nearby21=26PASS; release5PASS;
full/publication below. Complete changed main/export/Lab reverse loader graph931;
Multi1.0/frozen and accepted930 main/cage bytes unchanged. Alpha929 device gate not
inferred PASS. Reflection remains unresolved; native export protected. Next DEVICE
hard-edged mark→Blur brush/lift/repeat, overlay isolation, UndoRedo/continue, then
similarly bounded Smudge. AO and Edge-seam audits remain queued, not delivered.

.931 final local Node24.19.0 regression: **2,659 PASS / 0 FAIL / 0 skipped**.
New Blur5 + nearby21=26PASS, release5PASS; no existing assertions relaxed.
Default export/preview geometry and accepted930 main/cage/protected Multi/frozen bytes
unchanged. Publication/hosted/live verification follows; actual iPad Blur gate pending.

## .931 publication verified — 20 October 2026 (Brisbane)

Runtime `0226dc19bdb401b4851bb9d84ee95acb8785b957`, tested tree
`ed0b12770fc595035fbfebd435d398ac77d59e97`, is published. Connected Git Data
uploaded all17 exact local blobs/tree; fetched main matches tested source.
Local Node24 and hosted Node22 regression39416319307/job118606105355 both pass
**2,659 tests / 0 failures / 0 skipped**; complete hosted logs verified. Pages
39416319079/deploy118606303731 completed successfully. All18 fresh checked live
files byte-match: shell/version, every changed runtime/export/Lab owner, new filter
domain, recovery, accepted930 main/cage, protected Multi1.0 and retained paint surface/
export/image projector. Frozen builds unchanged. No assertions relaxed.

All four continuity files current; this proof changes documentation only. Build931
complete and ready for Tool Blur within face on a hard-edged painted mark, larger
Size, lift/repeat for stronger smoothing; overlay/channel isolation and UndoRedo stay
in Paint, return Brush and continue. SaveOpen/native export retains results. User930
PASS protected; actual931 appearance/Pencil feel/latency and929 alpha gate pending.
No rendered/iPad performance claim. Reflection preview independently unresolved;
native exports correct. Next Blur feedback then protected Smudge; AO/seams queued.

## .932 — Connected-face Blur sampling; .931 user PASS — 20 October 2026

User PASS protects .931 Blur and prior .930 solid Object display. Audit main05a790e8:
original UV inspector already owns polygon edges, exporter owns triangle emission;
reuse both via optional edgeOwners and original vertex IDs. Default reports/geometry/
exports unchanged. New small read-only seam plan unfolds original triangle neighbours
across real manifold edges, mapping into detached/rotated/mirrored UV islands. Atlas
proximity never connects faces. Internal diagonals use the same original emission.
Fixed centre4/cardinal1 stroke-start blur now reads mapped connected-face texels.
Writes remain clipped to picked face: stroke BOTH sides of edge; brush footprint does
not wrap automatically. No world-radius/full seamless-footprint claim, no Smudge.
Boundary/nonmanifold/ambiguous corner/long walks clip; invalid/stale ownership and
existing overlapping/degenerate/out-of-tile/complex UV refusals stay atomic. Max8
crossings/sample and2M walk steps; lazy session plan512² labels1MiB+links4MiB,
temporary triangle map1MiB; owned contact copies5MiB plus original stroke buffers.
Premultiplied colour alpha, raw masks/scalars, capped coverage, original alpha tips,
input/raycast/history/COW/SaveOpen/NOM/GLB owners retained. UI says connected faces
and explicitly asks strokes over both sides. No modelling/UV authoring kernel added.
Five new tests cover 12 fold/rotation/mirror layouts, disconnected atlas decoy,
nonmanifold/stale metadata, exact raster alpha/cancel and actual UI→history→SaveOpen→
exact native PNG. Focused20PASS incl release5; full/publication below. Complete changed
reverse loader graph repinned932; retained main/cage/Multi1.0/frozen bytes unchanged.
Read docs/paint-seams-932.md. Device932 seam appearance/latency pending; alpha929 gate
not inferred. Reflection preview independently unresolved; native exports protected.
Next device feedback then bounded Smudge through original paint owner; AO and UV seam
AUTHORING remain queued. Seam sampling is not seam authoring.

.932 final local Node24.19.0 regression: **2,664 PASS / 0 FAIL / 0 skipped**.
Focused20PASS; no existing assertions relaxed. Hosted/Pages/live verification follows.

## .932 publication verified — 20 October 2026

Runtime `5bac11821f49d7d47c6ed99cd90755c05fded102`, tested tree
`8a6f25d6e380442b8c2c7c89893d8f94d153404d`, is published on main.
Connected Git Data uploaded24 exact local blobs; fetched main matches tested tree.
Local Node24 and hosted Node22 regression39418615870/job118613691692 both pass
**2,664 tests / 0 failures / 0 skipped**; complete hosted logs verified.
Pages39418615854/deploy118613868578 succeeded. All22 fresh checked live files
byte-match: shell/version, complete changed runtime/export/UV/Lab loader graph,
new seam helper, recovery, accepted main, protected Multi1.0 and retained surface.
Frozen builds unchanged; no assertions relaxed. All four continuity files updated.

Build932 complete and ready for testing: paint different colours across a cube edge,
Blur strokes over BOTH sides, lift/repeat, UndoRedo stay in Paint, SaveOpen retains.
This connects sample reads across real face edges/UV seams; footprint does not wrap.
User931PASS protected; actual932 Pencil feel/appearance/first-use latency pending.
Alpha929 device gate remains independent. Reflection preview unresolved; native exports
correct. Next feedback then bounded Smudge through original owner; AO/seam authoring
remain queued. This proof changes documentation only, not the verified runtime.

## .933 — Surface image wrapping; user priority — 21 October 2026 (Brisbane)

User asks image placement to wrap connected surfaces rather than clip at one face.
Audit main36845450/live932: .912 On surface follows anchor/normal but feeds flat
orthographic .911 projector with75° facing/visibility cuts; no wrapping image owner.
Extend that original path; preserve separate Project from View. Extract existing932
read-only triangle graph into paint-triangle-graph.js; original UV inspector polygon
edges and exporter face/vertex metadata stay authoritative. Blur uses exact same graph,
existing sample walk unchanged. No duplicate adjacency/triangulation/modelling kernel.

On surface retains raycast triangle index with point/normal; Move updates all three.
Surface orientation still Insert's original helper. New paint-image-wrap.js carries a
local image chart over real manifold triangle neighbours, unfolding common edges with
world lengths and opposite-side third vertex; midpoint/centroid distance queue chooses
one route per triangle. Reconcile shared canonical vertex coordinates to avoid cracks
at local cycle closures; seed triangle pinned. Curved/closed patches necessarily stretch;
not a globally distortion-free spherical unwrap. Stops expanding outside image rectangle,
20K triangles/200K queue-pop cap. Boundaries/nonmanifold/disconnected components clip;
no coordinate welding or atlas adjacency. Original .911 UV raster/source alpha sampling,
overlap/tile/2M scan budgets and stack/pool/history/export owners remain. Wrapped samples
follow connected target surfaces round corners even when not front-facing/visible from
anchor projector; picked anchor still obeys original visible-target/occlusion hit guard.
Flat Project from View retains original75°/scene/self occlusion/30M ray-work rules.

Existing contact tangent guide remains planar; lift updates exact wrapped mesh preview.
Apply recomputes current candidate then commits ONE original checkpoint/COW. Cancel,
close, body loss, layer/target change and refusal preserve committed resource/history.
Source/raster retained together through original recipe/codec: no schema/budget increase.
Interactive wrap chart/anchor is transient, as912: Edit image→On surface repicks anchor;
old flat matrix alone cannot regenerate a wrapped chart. Saved pixels/native exports
retain exact wrapping; never auto-rasterize retained source from that matrix on Open.

Six new regressions: exact asymmetric pixels across flat/oblique/90° + mirrored UVs,
disconnected/nonmanifold exclusions, original view rules/stale anchor/UV refusal,
transformed frame/rotation/scale, actual UI drag onto another face/cancel/cycle→Apply→
history→SaveOpen→exact native PNG, sphere/denied checkpoint and shared-vertex continuity.
Focused image+seam25PASS and release5PASS; full/publication follows. Complete changed
reverse loader graph933, retained exporter/inspector/main/cage/Multi/frozen unchanged.
No932 device PASS inferred. Device933 wrap appearance/stretch/first-use latency pending.
Read docs/paint-image-wrap-933.md. Independent reflection preview unresolved.

Pending user requests explicitly retained: stronger Blur amount/radius separate from
opacity; image raster conversion/editable blur; Merge Down/Flatten with blend/mask
appearance preserved; staged texture/image/alpha resolution and layer-count choices
with memory budgets. Current512² painted maps,1024² sources,256² tips,base+3 overlays
unchanged. Smudge/AO/UV edge-seam authoring queued; this is image wrapping only.

.933 final local Node24.19.0 regression: **2,670 PASS / 0 FAIL / 0 skipped**.
Six new checks + nearby19 =25PASS; release5PASS. No existing assertions relaxed.
Publication/hosted/live verification follows; actual iPad933 gate pending.

## .933 publication verified — 21 October 2026 (Brisbane)

Runtime `284f292306c06a857ffc047bd5dd497370312337`, tested tree
`4209dda642676652b76feb89c3148ec55da2f9b2`, is published on main.
Connected Git Data uploaded19 exact local blobs; fetched main matches tested tree.
Local Node24 and hosted Node22 regression39510312183/job118929399272 both pass
**2,670 tests / 0 failures / 0 skipped**; complete hosted logs verified.
Pages39510311401/deploy118929589714 succeeded. All24 fresh checked live files
byte-match: shell/version, complete changed image/Blur reverse loader graph,
new shared graph/wrap chart, recovery, main/cage, protected Multi1.0 and retained
exporter/UV inspector/raster/image-source/recipe owners. Frozen builds untouched;
no assertions relaxed. All four continuity files updated.

Build933 complete and ready: +Image→On surface, place near cube edge, lift and orbit
to inspect continuation. Drag onto next face; rotate/scale, lift; try curved patch.
Apply→UndoRedo, SaveOpen retains exact result. Contact guide stays planar; wrapped
mesh preview updates on lift. Interactive chart remains transient; Edit image→
On surface repicks, as912. Curvature/large closed patches can stretch/reach boundary.
No device933 appearance/latency PASS inferred;932 Blur and929 alpha gates pending.
Next stronger Blur, image conversion/blur, Merge/Flatten, bounded resolution/layer
options; Smudge/AO/seam authoring remain queued. Reflection preview independent.
This proof changes documentation only; verified runtime remains byte-identical.

## .934 — Blur Amount; .933 user PASS — 21 October 2026 (Brisbane)

User933PASS protects image wrapping across cube edges/UV seams, Move/Rotate/Scale,
Apply/history/SaveOpen. Audit main6688de17/live933: original paint-core has fixed
centre4/cardinal1 one-pass blur, no stronger filter/slider owner. Extend original
raster only; no new brush, adjacency, input, history, resource or writer implementation.

Blur shows Amount1–32, default8. Amount repeats existing smoothing kernel over the
stroke-start snapshot; Opacity mixes filtered target with original; Size controls brush
footprint. Core filter.amount defaults1 (legacy calls/settings remain valid). Main
UI passes optional blurAmount; shared brush defaults/Lab saved settings/native schemas
unchanged. Existing original neighbour table handles connected faces/UV seams on every
pass; no atlas-neighbour reads or new topology plan. Writes still clip to picked face:
stroke both sides. One-pass exact accepted .931/.932 outputs retained; strong blur
uses premultiplied RGBA through all passes (raw masks/scalars remain independent).

Compute target once/contact, using two bounded Float64 RGBA buffers to avoid rounding
between passes; one target retained for contact. At512² each buffer8MiB,16MiB filtering
buffers total; target8MiB retained plus existing before/coverage/domain/pool resources.
Uniform sources shortcut; opacity0 skips filtering. Max32*512² texel visits, no
per-dab repeated filtering or unbounded feedback. Coverage remains max/contact;
lift/repeat for more. Finish/cancel/dispose drops target; validation precedes contact
state publication. Amount input cancels in-flight work and updates existing readout;
original Paint history reopen retains tool/amount. Current selected layer/channel only.
Image colour stays source-preserved/read-only pending explicit image conversion.

Five new regressions: analytical one/two/32-pass impulse and independent opacity;
alpha/raw scalar/domain/invalid/no-op/cancel; strong folded-seam sampling excludes
atlas decoy and far-face writes; actual UI low/high softness, amount-change rollback,
Paint UndoRedo and SaveOpen/exact native PNG; scalar/mask isolation/checkpoint refusal.
Focused26PASS incl .933 wrapping6 and Paint-history5; release5PASS; full below.
No old assertions relaxed. Complete changed raster/Lab/main reverse loader graph934;
accepted933 wrap/graph/export/UV inspector, main/cage/Multi/frozen bytes unchanged.
Device934 strength/first-contact latency pending; Node timings are not iPad evidence.
Read docs/paint-blur-amount-934.md. Reflection preview independently unresolved.
Next image-to-paint conversion/blur, then Merge Down/Flatten, staged resolutions/layer
budgets; Smudge/AO/edge-seam authoring queued. Current512²/1024²/256²/base+3 unchanged.

.934 final local Node24.19.0 regression: **2,675 PASS / 0 FAIL / 0 skipped**.
Focused26PASS + release5PASS; no existing assertions relaxed. Hosted/Pages/live
verification follows; actual iPad934 strength/latency gate pending.

## .934 publication closed; user PASS — 21 October 2026 (Brisbane)

Runtimebc84450ce760a54424938e0f2548d05eca0aaf1e, tested treee59b2bac3b9c531a815403f6bab1816d9e3a04ae,
published. Hosted Node22 regression39512294347/job118936016708 logs confirm2675PASS/
0FAIL/0skip, matching recorded local Node24 run. Pages39512293048/deploy118936225379
succeeded. Live934 manifest and all27 checked runtime/protected files byte-match the
published934 source (git-show snapshot used while935 working tree was dirty). User
PASS934 protects dedicated Blur Amount1–32/default8, independent Opacity/Size, retained
Paint history and earlier933 image wrapping. Prior interrupted publication proof is now
closed; no new934 runtime changes. Alpha929 acceptance remains independently pending.

## .935 — Image to paint conversion; .934 PASS — 21 October 2026 (Brisbane)

Audit mainbc84450c/live934: source-preserved image cache and explicit paired replacement
exist; no raster conversion. Extend original paint-layer-stack with explicit
rasterizeImagePaintLayer: validated owned snapshot, same stack/version/order/ID/name/
visibility/opacity/blend/mask/pixels; ONLY selected image recipe becomes null. Existing
compositor verifies identical appearance, including every supported blend and inverted
mask. No implicit compositing into base, extra layer, resampling, new writer/schema,
brush, history, modelling or UV owner. Existing three-overlay/512² limits unchanged.

Image-only Convert to paint button uses original layerAction/scene checkpoint/preflight/
COW owner. Conversion selects Colour even when image mask was selected; Brush, Eraser,
Fill and Blur then use original raster and accepted934 Amount. Other image layers keep
source editing. Same pixels include933 wrapped placement. Edit image button disappears
by original state when no recipe; name/slot retained. Undo restores retained source and
placement editing, Redo restores raster conversion. After Save/Open converted layer is
ordinary editable pixels; source recipe isn't serialized for that layer. Other objects
sharing old resource and original saved image sources remain unchanged. Source release
reduces committed resource bytes; Undo may still retain it in bounded scene history.

Block conversion while staged image placement exists, keeping candidate/committed work
intact; Apply/Cancel first. Missing/nonimage/scalar/stale target/checkpoint/pool errors
leave committed resources/history untouched. Read-only image message keeps accepted
'Image colour is retained' prefix and points to conversion. UI return/result reused for
accurate success status, no separate input/listener/history system. Current Paint stays.

Five new tests: all-blend/mask exact appearance and owned buffers/byte accounting;
actual wrapped image UI→convert→strong Blur→Paint UndoRedo→SaveOpen→exact native PNG;
mask→Colour and Brush/Eraser/full-stack/other-image/scalar behavior; staged/missing/stale/
checkpoint/pool refusal; staged UI edit/cancel guard. Nearby908/933/934 and release5
remain active; full/publication below. Complete changed stack/resource/project/export/
Lab/main reverse loader graph935; functional change confined to original3 owners.
Accepted raster934, wrap933/UV/mesh kernels/main/cage/Multi/frozen bytes unchanged.
Read docs/paint-image-rasterize-935.md. Device935 conversion/blur/Undo feel pending.
Next Merge Down/Flatten through existing compositor to free slots, then staged texture/
source/alpha resolution and layer budgets. Smudge/AO/UV edge-seam authoring queued;
reflection preview independently unresolved. Current512²/1024²/256²/base+3 retained.

.935 final local Node24.19.0 regression: **2,680 PASS / 0 FAIL / 0 skipped**.
Focused29PASS (new5, image908 eight, wrap933 six, Amount934 five, release5); no
existing assertions relaxed. Hosted/Pages/live publication verification follows.

## Permanent completion-instruction audit — 21 October 2026

User repeated PASS /nextbuild while935 publication was pending and asked to audit
manual-test instructions. AI_WORKFLOW already explicitly requires readiness/build
number and3–6 quick device checks; AI_HANDOFF also contained the19 October reminder
inside an older entry. Promoted the same rule to the TOP of AI_HANDOFF as a permanent
section. It applies every build, including an explicit no-new-test statement when
appropriate; never end with only progress. No runtime change in this audit. Current
next build remains935 (published main was934 when PASS arrived); finish935 and its
hands-on image conversion/Blur/Undo/SaveOpen list before declaring it ready.

## .935 publication verified — 21 October 2026 (Brisbane)

Runtime `44c4eccf036fd7fa1d61bbee4802a506166c49b3`, published tree
`f3749803243107a097ecb798c56edb0ec73a1903`, matches local main exactly.
Original local tested treeac566305 had identical runtime; only four continuity files
changed to promote the permanent completion rule before publication. Git Data tree
verified with all28 blobs. Local Node24 and hosted Node22 regression39586601556/
job119176937360 both pass **2,680 tests / 0 failures / 0 skipped**; full hosted logs
verified. Pages39586601079/deploy119177154130 succeeded. All37 fresh checked live
files byte-match: shell/version, complete changed resource/project/export/Lab/paint
loader graph and retained raster934, wrap933, UV inspector, main/cage/Multi1.0/recovery/
image-source owners. Frozen builds untouched; no assertions relaxed.

Handoff audit complete: permanent readiness/build/manual-test rule was already in
AI_WORKFLOW and an older AI_HANDOFF entry; now prominently at TOP of AI_HANDOFF.
Every finished build must give its readiness, build number and short device tests,
or explicitly say no new test is needed. Never end with progress alone.
All four continuity files current. This proof changes documentation only.

Build935 complete and ready: applied image layer→Convert to paint, appearance kept;
Blur Amount/Brush/Eraser edits pixels; Undo edits and conversion restores Edit image;
Redo then SaveOpen retains editable paint. Source recipe belongs to old Undo resource,
not the converted saved layer; masks/blends/other image layers remain independent.
User934PASS protected; actual935 appearance/feel gate pending. Next Merge Down/Flatten
to free slots, then staged resolution/layer budgets; Smudge/AO/seam authoring queued.
Reflection preview remains independent; alpha929 device gate not inferred.

.936 final local Node24.19.0 regression: **2,687 PASS / 0 FAIL / 0 skipped**.
Seven new resolution integrations plus every original test pass unchanged. Reviewed
release/cache contract5PASS, original902 size513 refusal retained. Initial exploratory
run admitted intermediate sizes; original guard now only adds exact1024² above512.
GLB fixture follows actual primitive material ID; no production writer workaround.
All four continuity files current. Publication/hosted/live verification follows;
actual .936 iPad sharpness, brush/Blur latency and memory acceptance remain pending.

## .936 publication verified — 21 October 2026 (Brisbane)

Runtime `dd313a08a0163ea16ca86034b607553bff06e635`, tested tree
`80165089f0ecde310eede444f7ebd972ffcf90d0`, is published on main. Connected Git
Data uploaded31 exact blobs and created the identical tested tree; fetched main
matched and local branch was aligned without file changes. Local Node24 and hosted
Node22 regression39593356534/job119199545040 both pass **2,687 tests / 0 failures /
0 skipped**; complete hosted logs verified. Pages39593355281/deploy119199756737
succeeded. All31 checked runtime/Lab/shell/recovery/protected files byte-match.
Initial fetch began during rollout and returned six .935 ancestors; fresh postdeploy
rechecks closed all six. No frozen/main/cage/Multi edits. Eleven functional owners;
eleven reverse-graph parent files contain cache-reference changes only.

All four continuity files current. Proof is documentation-only, same runtime bytes.
User .935 PASS protects conversion/Blur/edit/history/persistence; .936 device detail/
latency/memory gate remains pending. Ready: Paint → Texture resolution → Increase
to1024×1024; fresh strokes/new image placement, Undo512/Redo1024, SaveOpen and NOMAD.
Existing pixels enlarge exactly; re-place retained sources for fresh image detail.
Independent512 scalars/source1024/alpha256/base+three limits retained. Next resolution
feedback then Merge Down/Flatten; larger sources/maps/layers remain staged.

.937 File-size follow-through: actual fresh1024 three-layer duplicate exceeded the
old32MiB JSON file cap despite valid resource quotas. Original object-management
Save/Open now permits96MiB ONLY for validated layeredv2/v3 colour1024² projects;
legacy/ordinary projects retain32MiB. Open rejects>96MiB before reading; files32–96
are parsed/staged, decoded with original strict resource/geometry guards, then must
qualify BEFORE confirmation or scene/history replacement. Save qualifies only after
original exact roundtrip validation. Original quota/predecode/canonical/ref rules,
native24MiB cap, confirmation and failed-Open rollback remain. Raw JSON parsing is
now bounded96MiB (not a total browser-memory guarantee). Three-layer512 duplicate
regressions explicitly seed a legacy512 base to retain their8/16MiB assertions. A new
actual1024 three-layer duplicate test verifies real Save/Open>32MiB, exact pixels,
96MiB pre-read refusal, legacy32MiB rejection and unchanged scene/history on errors.
No blanket file-limit increase for ordinary projects or invented schema fields.

.937 final local validation: complete2,691-check run passed2,690; the new high-res
File test had already saved/reopened exact pixels, then a test-only cross-realm
empty-array comparator failed. Replaced that comparator with original history length/
identity checks, retaining every assertion. Corrected focused high-res test now1PASS
(69s), including actual>32MiB Save/Open,96MiB pre-read bound,32MiB legacy eligibility
and unchanged scene/history on failures. No runtime failure remains from that run.
New default+legacy resolution10PASS, nearby scalar/alpha16PASS; final release/cache
contract5PASS after completing drawer-ui parent pin. No protected/frozen changes.
Hosted full-suite rerun and publication/live evidence follow; device sharpness pending.

## .937 publication verified — 22 October 2026 (Brisbane)

Runtime `1bbb4d6d2620d6ff801259c02fe61c6df90fc9d5`, tree
`3bbfe418d10a633e66f4580091f5f4f94f958edd`, is published. Connected Git Data
uploaded18 exact local blobs/tree; fetched main matches local tested tree. Hosted
Node22 regression39694120390/job119547225819 passes **2,691 tests / 0 failures /
0 skipped**; complete job logs verify totals, including corrected high-res File test.
Local complete run covered2,690 passing checks; corrected File case separately passed,
and the hosted rerun closes the full final-tree proof. Pages39694119853 succeeded.
All19 checked live shell/runtime/parent/recovery and retained paint/source/project/
native-export/Multi files byte-match. Main/Multi/frozen bytes unchanged.

This proof changes documentation only. User .935 PASS protected; .936 pixelation
report remains a device issue awaiting .937 confirmation, not an inferred PASS.
Ready for new cube → Paint showing Colour texture1024×1024 BEFORE first mark/image;
compare fresh detail, then UndoRedo/SaveOpen. Existing512 saved textures stay512 until
visible Increase. Higher-res project Save/Open96MiB (ordinary32MiB), scalar512 and
source1024/tip256/base+three limits retained. No2K/4K or all-zoom pixel-free claim.
Next confirmed1024 device feedback; inspect source/UV density if still coarse, then
stage larger maps/sources/memory work. Merge/Flatten/Smudge/AO/seams remain queued.

## .938 publication verified — 22 October 2026

Runtime f441e92b0950f0e7b2ab1b46a8b67d9940a12396, tree
239a55d76de49ddf840fa19abcdbfbb351b262d8, matches tested local tree.
Hosted regression39699769504/job119565892975 succeeded; full job logs confirm
2697PASS/0FAIL/0skip, matching complete local run. Pages39699769015 build119565895457/
deploy119566078569 succeeded. All25 checked live shell/version, changed runtime/Lab,
recovery and retained core/main/Multi files byte-match tested source. Reviewed pins938;
protected main/cage/Multi/frozen unchanged. This proof updates documentation only.
User .937 PASS protected; .938 device merge/flatten/UndoRedo/SaveOpen gate pending.

.939 final local Node24 full regression: **2,703 PASS / 0 FAIL / 0 skipped**.
New creation6PASS, original nearby Add/Box/Sphere19PASS, reviewed release5PASS.
No assertions removed or relaxed. Complete reviewed main/Lab reverse loader graph939;
protected main930/cage/Multi1.0/frozen untouched. Hosted/Pages/live proof follows;
actual iPad UV-ready creation/paint/persistence acceptance remains pending.

## .939 publication verified — 22 October 2026 (Brisbane)

Runtime e076ba40c61f1c5ad202112b60e67fd75a6a7ccd, tree
52aaf4c3504f6c6e8ba2c44d98fdd8f6bf497bdc, is published on main.
Connected Git Data uploaded20 exact blobs and matched tested tree; fetched main
matched local source. Local Node24 and hosted Node22 regression39722181487/
job119637927281 both pass **2703 tests / 0 failures / 0 skipped**; complete job
logs verify totals. Pages39722181024 build119637930190/deploy119638067800 succeeded.
All20 postdeployment checked shell/version, every changed runtime/Lab owner, recovery,
retained main/cage/Multi1.0/primitive factory/paint owners and frozenBeta7 marker
byte-match tested source. Main/cage/Multi1.0/frozen beta bytes unchanged. No assertion
relaxed. This proof changes docs only; same runtime bytes. User .938 PASS protected;
.939 actual iPad startup/reset/Add/UV checkbox/paint/history/SaveOpen gate pending.

.940 final local Node24 full regression: **2,709 PASS / 0 FAIL / 0 skipped**.
New Torus6 and expanded939 creation6 =12 focusedPASS; reviewed release5PASS.
No original behaviour assertions relaxed; superseded Torus-unavailable checks now
require mapped/optional plain Torus and exact project/NOM/GLB output. Protected
main/cage/Multi1.0/frozen retained. Hosted/Pages/live proof follows; device940 pending.

## .940 publication verified — 22 October 2026 (Brisbane)

Runtime e3118c0fc6a27c61f4f199e35ce77eccd89c19c2, tree
dbd5f70836152bafdf7a8b32cfc8e1504db2bdb7, published on main. Connected Git Data
uploaded14 exact local blobs and matched tested tree; fetched main identical.
Local Node24 and hosted Node22 regression39725820759/job119649340149 both pass
**2709 tests / 0 failures / 0 skipped**; complete hosted logs verify totals.
Pages39725820263 build119649342511/deploy119649486563 succeeded. All20 checked
postdeployment shell/version, changed UV/Add/MeshHealth/Multi parent, recovery and
retained main/cage/Multi1.0/factory/signature/import/export/paint/raster/frozenBeta7
marker files byte-match tested source. Reviewed graph940; main/cage/Multi1.0/frozen
bytes unchanged. No old behaviour assertions relaxed. This proof changes docs only;
same runtime bytes. User .939 PASS protected; .940 Torus device gate pending.

## .940 user PASS — 22 October 2026 (Brisbane)

User PASS protects Torus automatic UVs/optional plain Add, Torus UVs (Y), Paint,
UV Editor, UndoRedo and SaveOpen. .940 runtime/CI/Pages/live proof above is closed.
Next authorized /nextbuild audits bounded Smudge through original paint owners.

.941 final local Node24.19.0 regression: **2,715 PASS / 0 FAIL / 0 skipped**.
All six new Smudge integrations pass on final source, plus every existing assertion.
Nearby Blur/seam15PASS and reviewed release5PASS also passed. No original assertions
relaxed. Complete main/Lab reverse-loader closure941; protected main/cage/Multi1.0/
frozen unchanged. Publication/hosted/live verification follows; device941 pending.

## .941 publication verified — 22 October 2026 (Brisbane)

Runtime a39c2db8a8aaa8e07fcd59025211b130a53e0e27, tested tree
72e49c4433676a761c2ac5df662df18a1a7da87f, is published on main. Connected Git
Data uploaded15 exact blobs; created tree and fetched main match local tested tree.
Local Node24 and hosted Node22 regression39756577806/job119749968964 both pass
**2715 tests / 0 failures / 0 skipped**; complete hosted log totals verified.
Pages39756577517 build119749975949/deploy119750207283 succeeded. All20 checked
postdeployment shell/version, every changed main/Lab runtime owner, recovery and
retained main/Multi1.0/UV/filter/seam/graph/project/export/primitive/frozenBeta7 marker
files byte-match tested source. No original assertions relaxed; protected/frozen
bytes unchanged. This proof changes four continuity files only, same runtime bytes.

Build941 is complete and ready for device testing: hard colour patch on cube →
Tool Smudge within face, drag outward, compare Opacity, tap makes no mark; try an
overlay, UndoRedo stays in Paint, SaveOpen retains result. Face edges/misses restart
pickup. Actual iPad feel/latency remains pending. User940PASS protected; independent
alpha929/reflection gates unchanged. Next device feedback before cross-face Smudge,
AO or Edge-seam authoring; no automatic next runtime build before that gate.

.942 final local Node24.19.0 full regression: **2,720 PASS / 0 FAIL / 0 skipped**.
Five new connected-Smudge checks, original941+seam11 and reviewed release5 pass.
No original assertions relaxed. Reviewed changed main/Lab reverse graph942; protected
main/cage/Multi1.0/triangle graph/frozen unchanged. Hosted/Pages/live proof follows.
User repeated PASS /nextbuild while942 was still local/in regression:941 acceptance
remains protected; no942 device PASS inferred before publication/manual test list.

## .942 publication verified — 22 October 2026 (Brisbane)

Runtime b49bb81d67836a1c2cc569d9755cdd54abb7b5f9, tested tree
5fbb934dae7594d22bc4a64438b0d5bc003097fd, is published on main. Connected Git
Data uploaded17 exact blobs; created tree and fetched main match locally tested tree.
Local Node24 and hosted Node22 regression39762188060/job119768813511 both pass
**2720 tests / 0 failures / 0 skipped**; complete hosted log totals verified.
Pages39762187055 build119768816536/deploy119769033835 succeeded. All20 checked
postdeployment shell/version, changed main/Lab/filter/seam runtime graph, recovery,
retained main/Multi1.0/triangle graph/UV/project/export/primitive and frozenBeta7
marker files byte-match tested source. Original assertions retained; protected/frozen
bytes unchanged. This publication proof changes four continuity files only.

Build942 complete and ready: cube two faces visible, paint patch up to shared edge,
Smudge across it, compare Opacity and painted overlay, UndoRedo retains Paint, SaveOpen
retains result. Seam transition carries averaged colour, not detailed patch orientation.
User941PASS protected. Repeated PASS/nextbuild arrived before942 publication: it is
not942 device acceptance. Actual942 iPad seam feel gate remains next. Then refine from
feedback before AO/Edge seam authoring; alpha929/reflection gates stay independent.

## .942 user PASS — 22 October 2026 (Brisbane)

A further PASS/nextbuild arrived AFTER942 deployment,20 live-file matches and hosted
2720PASS verification. Accept this latest PASS for LIVE942 connected-face mean carry,
Opacity/overlay/Paint UndoRedo/SaveOpen; earlier prepublication repetitions remain941.
Protect942 alongside941. Next authorized943 narrow build begins bounded object-only
AO bake foundation via original UV ownership/triangle geometry; visible controls follow
validated bake pixels/work guards. No AO UI or rendered AO acceptance is inferred.

.943 final local Node24.19.0 complete regression: **2,725 PASS / 0 FAIL / 0 skipped**.
Five new AO/ownership checks, original Smudge941/942 eleven and release/cache five
pass on final runtime. No original assertions relaxed; main/cage/Multi1.0/frozen
unchanged. Hosted regression/Pages/live proof follows. No new AO device controls.

## .943 publication verified — 22 October 2026 (Brisbane)

Runtime `3feb36097fb677165b3162ac852c58c1e452f735`, tested tree
`223e2d8e82855137f804faf9e95134614fcee51e`, is published on main. Connected Git
Data uploaded13 exact local blobs and created the identical locally tested tree;
fetched main matched, local branch aligned with no file changes. Local Node24 and
hosted Node22 regression39765950426/job119781312111 both pass **2725 tests / 0
failures / 0 skipped**; complete hosted log totals verified (hosted219.8s).
Pages39765949659 build119781316369/deploy119781518834 succeeded. All20 checked
postdeployment shell/version, every changed runtime owner, new AO module, recovery,
retained main/cage/Multi1.0/triangle graph/UV/paint/project/export and frozenBeta7 marker
files byte-match tested source. Reviewed pins943; protected/frozen bytes unchanged.
No original assertion relaxed. This publication proof changes four continuity files
only, with identical tested runtime bytes.

Build943 complete: no new hands-on AO test needed because no AO controls are exposed.
Pure bake/ownership/work/refusal coverage is automated. User942PASS remains protected;
next narrow build integrates explicit AO Multiply-layer creation through original Paint
history/pool/compositor with staged/cancel/stale/refusal guards and then visible controls.
AO foundation is local-object16–128 samples only, not rendered SSAO, neighbour-object
shadows, persistent AO resources or high-resolution albedo baking. Alpha929 and
reflection-preview gates remain independent. Existing Smudge/Paint history/SaveOpen
is optional nearby device sanity, not an invented AO acceptance gate.

.944 final local Node24.19.0 full regression: **2,731 PASS / 0 FAIL / 0 skipped**.
Six new AO integration checks + existing2725 pass on final source; original nearby
943/938/942 sixteen and reviewed release five also pass. No existing assertions
relaxed. Complete AO-helper/painter/shell reverse pins944 reviewed; main/cage/Multi1.0/
frozen unchanged. Hosted/Pages/live publication proof follows; device944 pending.

## .944 publication verified — 22 October 2026 (Brisbane)

Runtime `e43997b122f7e29cb8dff29db8c6752deccc2d86`, tested tree
`2331a0d86cd9e87771cf21f4ca9de67f581cfa04`, is published on main. Connected Git
Data uploaded12 exact blobs and created identical tested tree; fetched main matched,
local branch aligned cleanly. Local Node24 and hosted Node22 regression39772067820/
job119801794196 both pass **2731 tests / 0 failures / 0 skipped**; complete hosted
log totals verified (230.0s). Pages39772066609 build119801796950/deploy119801996752
succeeded. All20 postdeployment checked shell/version, changed painter UI/core/new
AO transfer helper, retained943 bake/domain, recovery/main/cage/Multi1.0/triangle
geometry/UV/paint/project/export and frozenBeta7 marker byte-match tested source.
Original assertions retained; protected/frozen algorithms unchanged. This proof
updates four continuity files only; tested/published runtime bytes unchanged.

Build944 is complete and ready for hands-on testing: simple recessed native UV mesh
→ Paint → Ambient occlusion → Bake AO preview; orbit, Cancel retains prior paint.
Bake→Apply creates selected editable AO Multiply layer; Layer opacity/visibility,
Paint UndoRedo, SaveOpen and native shaded export sanity. Redo follows original
selection rules and can keep Base selected; choose AO layer if needed. Convex cube
may show little/no shadow; same-object/local64²/16-ray bake, not screen-space or
neighbour-object AO. Work/refusal limits remain; small UV meshes first. Device944
appearance/latency/persistence acceptance remains pending, not inferred from Node.
User942 connected Smudge PASS protected; alpha929/reflection-preview independent.
Next narrow runtime work follows actual944 device feedback rather than automatic
AO quality/lighting changes. No new AO device PASS inferred from /nextbuild.

.945 final local Node24.19.0 full regression: **2,737 PASS / 0 FAIL / 0 skipped**.
All original2731 and six new quality/cancellation checks pass on final source;
original AO943/944 eleven and reviewed release five also pass. No assertions
relaxed. Reviewed AO/painter/shell reverse graph945; protected main/cage/Multi1.0/
frozen unchanged. Hosted/Pages/live publication proof follows; device quality pending.

## .945 publication verified — 23 October 2026 (Brisbane)

Runtime `bc04adb66457223c2a3654ecbd059ef41804a4bf`, tested tree
`8ab57dcdbcfe0303c80932cfd8d4e5f91e951c40`, is published on main. Connected Git
Data uploaded13 exact blobs and created identical tested tree; fetched main matched
and local branch aligned cleanly. Local Node24 and hosted Node22 regression39887637934/
job120199434595 both pass **2737 tests / 0 failures / 0 skipped**; complete hosted
log totals verified (233.1s). Pages39887637391 build120199437013/deploy120199572392
succeeded. All20 checked postdeployment shell/version, changed AO baker/transfer/
painter UI/core, retained domain/triangle graph, recovery/main/cage/Multi1.0/UV/paint/
project/export and frozenBeta7 marker byte-match tested source. Reviewed pins945;
original assertions retained, protected/frozen algorithms unchanged. This proof
changes four continuity files only; tested/published runtime bytes unchanged.

Build945 complete and ready for SAME-model comparison: hide/delete old AO, Quality
Quick64/16→Bake/inspect/Cancel; High256/64 at same Reach/Strength, compare finer shade
and wait time. Medium128/64 remains available if High work cap refuses. Cancel during
bake leaves no layer/history; retry/Apply, Layer opacity/visibility, Paint UndoRedo,
SaveOpen/native shading. Old saved AO pixels do not automatically improve; rebake.
User944PASS protects workflow with explicit poor/patchy appearance exception;945
actual iPad quality/latency acceptance remains PENDING, not inferred from Node.
Quality test proves actual higher grid/more levels/thin-face coverage, not perfect
smoothness on every model. Alpha929/reflection gates remain independent. Next
runtime refinement follows device comparison rather than unrelated lighting changes.

.946 runtime published: `9af9a37ebeb0913e3c50f76a0e5b198f89143fdf`, tested tree
`318f420120392e573f463f8834af05103563c6fc`. Local Node24 full regression:
**2,741 PASS / 0 FAIL / 0 skipped** (212.9s), including original2737 and four new
recovery tests; no original assertions relaxed. Release contract five pass. Remote
main fetched, exact tested tree matched and local branch aligned cleanly.
Hosted regression39900966420 and Pages39900966243 verified below.

.946 publication verified: hosted Node22 regression39900966420/job120242198371
passes **2741 tests / 0 failures / 0 skipped** (full log totals verified), matching
local Node24. Pages39900966243 build120242201383/deploy120242345149 SUCCESS.
All20 checked postdeployment shell/version, reset/UV/painter/creation loaders,
release-recovery/AO/main/Multi1.0/inspection/paint/project/export and frozenBeta7
marker byte-match tested source. No tested runtime changed after validation.

Build946 complete and ready for device testing: Object → UV → Clear paint keeps
UVs and starts a blank paint session, including the old binding-error case. Clear
paint + UVs permits fresh Box/appropriate projection and repaint. UndoRedo restores
resources/UVs; SaveOpen retains cleared/repainted result. Device946 PENDING. User945
PASS protected. General atlas unwrap remains a separate future build; Pack all only
arranges existing islands. This proof changes continuity docs only.

.947 final local Node24 regression: **2,746 PASS / 0 FAIL / 0 skipped** (180.9s);
original2741 and five new visual-list checks retained. Original905/906/928 targeted19
and reviewed release five pass. No original assertion relaxed. Runtime published
`789924e19b10cef2b81409d34290e3f5dccd82f0`, exact tested tree
`bb97d1e5facc367b0f52feb040f2906eb336556e`. Fetched main matched that tree and
local branch aligned cleanly. Hosted regression / Pages / live-file proof verified below.

## .947 publication verified — 23 October 2026

Runtime789924e19b10cef2b81409d34290e3f5dccd82f0 / tested tree
bb97d1e5facc367b0f52feb040f2906eb336556e published and fetched main matched exactly.
Local Node24 and hosted Node22 regression39903168453/job120249065878 both pass
**2746 tests / 0 failures / 0 skipped**; full hosted log totals verified. Original
checks retained. Pages39903167923 build120249067854/deploy120249209727 SUCCESS.
All20 checked live shell/version, layer-list/painter/recovery, retained layer/blend/
paint/project/export/AO/UV/reset/main/Multi1.0 and frozenBeta7 marker byte-match tested
source. Reverse loader keys947 reviewed; no tested runtime changes after validation.
This proof updates continuity documentation only.

Build947 ready for iPad testing: open Paint with two or more layers, tap rows and
paint distinct marks; previews update on Pencil lift. Blend code / opacity% opens
selected settings; edit them and check row/mesh. Visibility check toggles selected
row with one original Undo; Base immutable. Check image/mask rows, reorder Up/Down,
UndoRedo/SaveOpen and bounded left dock scrolling/Done. Device947 PENDING;946 user
PASS protected. General atlas unwrap remains deferred behind current UI request.


.948 final local Node24.19.0 full regression: **2,750 PASS / 0 FAIL / 0 skipped**
(97.7s). Four new checks plus original2746 retained; targeted paint/material/layer/
duplicate/project/release50PASS. Superseded unlit/sharing expectations in920/923 and
904/909 were updated to requested lit/private-texture behavior; exact pixel, stale
channel, duplicate isolation and persistence assertions retained. Initial exploratory
full run hit those old expectations; this FINAL complete run closes all regressions.
Reviewed loader closure948; main930/cage/Multi1.0/frozen unchanged. Hosted regression,
Pages and postdeployment live-file verification follow. Device948 lighting pending.


## .948 publication verified — 23 October 2026 (Brisbane)

Runtime `a2453a6b1b12d49a310f99d281209624f4e40a61`, exact tested tree
`6f937c9c3c25802fa57cc4a83b5bcf6f4290cb32`, is published on main. Connected
Git Data uploaded22 exact blobs and created the identical local tree. Fetched main
matched, local branch aligned cleanly. Local Node24 full regression and hosted
Node22 regression39934931497/job120352039428 both pass **2750 tests / 0 failures /
0 skipped**; complete hosted log totals verified (249.9s). Pages39934930737 build
120352042059/deploy120352235264 succeeded. All19 checked postdeployment files
(shell/version, complete changed runtime/Lab graph, recovery, retained947 layer list,
main930/cage/Multi1.0 and frozenBeta7 marker) byte-match tested source. Reviewed pins;
no protected/frozen changes. This proof updates four continuity files only and keeps
tested/published runtime bytes unchanged. User947PASS is protected, not inferred948.

Build948 complete and ready for device testing: Colour-only painted UV cube → Done →
VIEW Studio, orbit for shaded faces and scene shadows. Add another mesh/switch active
selection; painted inactive objects remain scene-lit. Reopen existing painted.boxlab,
confirm appearance and original colour; reopen Paint for Channel(unlit)/Lit and retained
947 layer list, UndoRedo/continue painting. Standard material/shadow inheritance and
exact bytes verified automatically; real GPU/iPad shadow/appearance acceptance pending.
Older smooth-metal reflection and alpha929 gates remain independent; general atlas
unwrap remains future work (Pack all arranges existing islands). No new light/brush/
history/project/export/modelling owner or source pixel/schema changes.


.949 final local Node24.19.0 full regression: **2,756 PASS / 0 FAIL / 0 skipped**
(101.7s), retaining every original2750 check plus six new Face atlas integrations.
New+nearby Box/Pack/density/reset/release30PASS. No existing behavior assertion changed
or removed. Reviewed UV/Add/Multi/Lab reverse pins949 including newly recorded Lab
sample import; main930/cage/Multi-transform1.0/frozen/948lighting unchanged. Hosted
regression/Pages/live publication proof follows. DEVICE949 remains pending.


## .949 publication verified — 23 October 2026 (Brisbane)

Runtime `342f05b4a3b2822467d025dc19000f3281434492`, exact tested tree
`57fd40f453c15363c607690fab4c6e26de538ab1`, is published on main. Connected
Git Data uploaded15 exact blobs/tree; fetched main matched, local branch aligned
cleanly. Local Node24 and hosted Node22 regression39937602575/job120360872192 both
pass **2756 tests / 0 failures / 0 skipped**; complete hosted log totals verified
(145.1s). Pages39937601356 build120360875053/deploy120361068122 succeeded. All20
checked postdeployment shell/version, complete UV/Add/Multi/Lab graph, recovery,
retained UV workspace/inspector/948 lit owners/main/cage/Multi-transform1.0/947 layer
list/frozenBeta7 marker byte-match tested source. No existing assertions removed or
changed. This proof updates four continuity files only, retaining tested runtime.

Build949 complete and ready for device testing: plain cube or small planar-faced
extruded mesh → Object → UV → Face atlas → Open UV Editor. Separate face islands,
UndoRedo, Paint/Done retains accepted948 lighting, SaveOpen and optional NOMAD.
Existing paint must be explicitly cleared first; action never discards it. Face atlas
is one island per planar face, up to128 faces/20K corners; it is not joined-chart or
general curved unwrap. Existing Box/Planar/Cylinder/Sphere/Torus/Pack/auto-Add retain
original algorithms. DEVICE949 pending; user948 PERFECT PASS protected. Next actual
949 feedback, then scoped atlas/chart/seam direction. Alpha929/reflection independent.


.950 final local Node24.19.0 full regression: **2,761 PASS / 0 FAIL / 0 skipped**
(101.9s), retaining original2756 plus five new exact-file/warped-face integrations.
Focused new/949/density/Pack/release26PASS. Old949 unavailable-preview/degeneracy
refusals remain; its UI text expectation reflects new scope. Standalone density895
planarity contract unchanged. Supplied OBJ fixture byte-identical; no source upload
modified. Reviewed full UV/Add/Multi/Lab/recovery950 graph, main/cage/Multi-transform/
frozen/accepted948lighting unchanged. Hosted/Pages/live proof follows; device950
SAME-model atlas/paint/UndoRedo/SaveOpen acceptance pending, no949 PASS inferred.


## .950 publication verified — 23 October 2026 (Brisbane)

Runtime `dac0fc655727a68693aa761d87ede425e12abd00`, exact tested tree
`4170c78794755c3f60417b4012d2f93d4ae65eda`, is published on main. Connected
Git Data uploaded17 exact blobs/tree; fetched main matched and local branch aligned
cleanly. Local Node24 and hosted Node22 regression39942759656/job120377956989 both
pass **2761 tests / 0 failures / 0 skipped**; complete hosted log totals verified
(247.2s). Pages39942759456 build120377961102/deploy120378158885 succeeded. All20
checked postdeployment shell/version, complete UV/Add/Multi/Lab graph, recovery,
retained UV workspace/inspector/948 lit owners/main/cage/Multi-transform1.0/947 layer
list/frozenBeta7 marker byte-match tested source. Original895 planar-density guard
retained;949 UI wording updated for intended warped-face support. This proof changes
four continuity files only, retaining tested runtime. Original supplied OBJ unchanged.

Build950 complete and ready: SAME extrusion/scale mesh → Object → UV → Face atlas →
Open UV Editor should map all20 faces. Original quads/ngons remain; UndoRedo restores
UVs, paint/Done retains948 lighting, SaveOpen and optional NOMAD sanity. Exact supplied
file now passes real-owner atlas/paint/history/transport integrations, but iPad950
appearance/performance acceptance remains pending. Clear existing paint explicitly
first. Source949 failure recorded, not accepted as PASS; user948 PERFECT PASS protected.
Next actual950 feedback before unrelated features; no permanent triangulation workaround.


.951 full local Node24 regression: **2767 PASS / 0 FAIL / 0 skipped** (99.0s),
retaining all2761 plus six coplanar integrations. Focused32PASS. Reviewed19-file
runtime loader closure, three functional owners only; retained main/cage/Multi1.0/
frozen bytes and recovery owners unchanged. Source949/950 Face atlas outputs and
standalone895 density guards stay protected. Hosted/Pages/live proof follows;
DEVICE951 comparison/paint/UndoRedo/SaveOpen remains pending.


## .951 publication verified — 23 October 2026

Runtime `63f4c6986756d65dc6682b8c76f31f834d035aea`, exact tested tree
`fc4050afa6437d9dca2127af0d0f2cdae9b310cd`, is published on main. All26 uploaded
blobs and Git Data tree matched local hashes; fetched main matched and checkout clean.
Local Node24 full regression2767PASS/0FAIL/0skipped (99.0s); hosted Node22 run
39952990826/job120411804887 complete log verifies same2767/0/0 (198.0s).
Pages39952990462 build120411810503/deploy120411996505 succeeded. All29 postdeployment
shell/version, complete reviewed UV/Add/Multi/Lab/paint loader graph, recovery,
retained948lit/main/cage/Multi-transform1.0/947layers/frozenBeta7 marker byte-match.
Proof commit updates four continuity files only; tested runtime retained.

User950 PASS is recorded/protected. Build951 complete/ready for device testing:
same unpainted extrusion/scale mesh → Object → UV → Coplanar atlas → Open UV Editor.
Exact fixture automatically gives14 islands versus Face atlas20, four warped faces
stay isolated and all original24 vertices/20 quads/ngons unchanged. Compare charts,
UndoRedo, paint across connected flat faces and SaveOpen. Clear existing paint
explicitly first. DEVICE951 appearance/performance remains pending. Next follow951
feedback before broader unwrap/seam tooling; keep original owners and protected
modelling/navigation/lighting/frozen behavior. No general curved unwrap claim.


.952 local Node24 full regression: **2770 PASS / 0 FAIL / 0 skipped** (97.5s),
all2767 retained plus three workspace layer/entry lifecycle tests. Focused UV/history/
Pencil/island/image-reference/Pack/density/release53PASS. No assertions relaxed or old
checks deleted. Functional changes only uv-workspace; MeshHealth import + reviewed
shell/recovery cache keys952. Main/cage/Multi-transform1.0 and frozen bytes unchanged.
Hosted/Pages/live publication evidence follows. DEVICE952 intermittent iPad UI-loss
retest remains pending; no exact browser/GPU reproduction or device fix PASS claimed.


## .952 publication verified — 24 October 2026 (Brisbane)

Runtime `105b95ca8b0cd2b8ffde8a57a15c38074923943d`, tested tree
`ea50e9e98994c4abcbc4f3829a0d1418938d0c35`, published on main. Ten uploaded
blobs/tree matched local hashes; fetched main matched and checkout clean. Local
Node24 regression2770PASS/0FAIL/0skipped (97.5s); hosted Node22 run39955713017 /
job120420921065 complete logs verify2770/0/0 (248.6s). Pages39955712534 build
120420925921/deploy120421167189 succeeded. All29 postdeployment checked shell/version,
workspace/MeshHealth/UV/Add/Multi/Lab/paint loaders, recovery, retained main/cage/
Multi-transform1.0/lit948/layers947/frozenBeta7 marker byte-match tested source.
This proof changes four continuity files only; tested runtime retained.

Build952 complete and ready for iPadPro retest. User951 atlas PASS protected; separate
intermittent UV/main-toolbar disappearance is still pending DEVICE952 confirmation.
Repeatedly open editor and Back to3D; check whole editor, exit beside title, main top-right
buttons/VIEW, pan/pinch/Pencil island editing/UndoRedo and return/reopen. Original924
header-above-viewport behavior preserved with sibling workspace layer. Cloud WebGL
unavailable, no exact intermittent Safari reproduction or full-app rendered acceptance
claimed. Next follow952 device feedback; don't infer that automated tests prove the
reported intermittent disappearance resolved. No modelling/atlas/paint algorithm changes.

.953 final local Node24.19.0 regression: **2776 PASS / 0 FAIL / 0 skipped**
(91.6s), retaining original2770 plus six Edge-cut integrations. Focused new/atlas/
workspace/release20PASS; radial709/713 retained all old IDs and now requires20 Edge
actions. First full run's only failure was old713 inventory19; updated to intended
20 and final COMPLETE rerun above passes. No behavior assertion dropped or skipped.
Reviewed9-file runtime/loader closure + recovery keys953; main930/cage/Multi1.0/
frozen unchanged. Actual953 iPad tactile acceptance pending. Hosted/Pages/live
publication proof follows. Reprojecting UVs replaces cuts; no persistent seam recipe.


## .953 publication verified — 24 October 2026 (Brisbane)

Runtime `1d3185fb08ec44bd61dc01b00aa36078eaddab47`, tested tree
`e31ab5696a9155691ae26b8b2a6313e74eebd8db`, published on main. All18 blobs
and created tree matched local hashes; fetched main matched exactly and checkout
aligned cleanly. Local Node24 full2776PASS/0FAIL/0skip (91.6s); hosted Node22 run
40039584933/job120707236946 complete logs verify2776/0/0 (214.7s). Pages40039584537
build120707240032/deploy120707397865 SUCCESS. All20 checked live files byte-match:
shell/version, COMPLETE changed UV/Add/Multi/Lab/gizmo graph, recovery, retained
workspace952/inspector951/main930/cage/Multi1.0/native writer/project/frozenBeta7.
This proof changes four continuity documents only; tested runtime retained.

Build953 ready for iPad testing: Add UV Plane X2/Y1 → select centre shared Edge →
radial Cut UVs → Object UV Editor shows two islands. UndoRedo restores/reapplies;
Pencil island move, Paint after cut and SaveOpen retain layout. Existing seam/boundary
repeat no-ops; paint requires explicit Clear paint before cutting. Complete paths or
closed loops only; partial slits refuse atomically. No general unwrap/stitch/persistent
seam recipe. User952 UI/history PASS protected; DEVICE953 feel/visibility pending.
Next actual953 feedback, then scoped seam/stitch/unwrap audit through original owners.

.954 final local Node24.19.0 regression: **2783 PASS / 0 FAIL / 0 skipped**
(95.1s), original2776 retained plus seven supplied-file/picker/input integrations.
Focused new/native Face/Vertex/floating-edge/gesture/release38PASS. No old assertions
relaxed or removed. Uploaded OBJ fixture byte-identical. Main source changes only
helper import and Edge picker branch; direct-bevel is pin-only. Component Edge toggle
and Edge-paint use existing native owner; no new pointer/geometry/history implementation.
Reviewed cache closure954; cage930/Multi1.0/frozen unchanged. Hosted/Pages/live-file
publication proof follows; actual954 iPad tap/Flip/reselect acceptance pending.


## .954 publication verified — 24 October 2026 (Brisbane)

Runtime `989a1c1a0ef919a106e239ab6c85fafad788ecc1`, tested tree
`07f00248ab50e88a0e50a82b712757da0e6339c6`, published on main. All15 blobs
and Git Data tree matched local hashes; fetched main matched exact tested tree and
checkout aligned cleanly. Local Node24 full2783PASS/0FAIL/0skip (95.1s); hosted
Node22 run40041192199/job120712416004 complete logs verify2783/0/0 (244.4s).
Pages40041191386 build120712417098/deploy120712558241 SUCCESS. All20 checked live
files byte-match: shell/version, new picker + changed main/toggle/Edge-paint/Bevel
loader graph, recovery, retained workspace952/UV953/gizmo953/Pencil gate/cage930/
Multi1.0/Flip337/native writer/project/frozenBeta7. Original upload fixture unchanged.
This proof changes four continuity files only; tested/published runtime retained.

Build954 complete/ready for SAME-file iPad retest: unselected circled edge and its
neighbours, orbit/zoom/reselect, original Flip Edge→deselect→reselect new diagonal,
UndoRedo, multi-edge selection and finger navigation. Automated exact-file/native
picker and real Flip/history/input fixtures pass; actual iPad feel/appearance remains
pending. Screenshot952 failure reproduced on same picker in953; no forced stale-cache
workaround. User952 UI/history PASS protected;953 Cut UVs device gate remains separate.
Next actual954 feedback before further unwrap/seam features; no new953/954 PASS inferred.

.955 final local Node24.19.0 full regression: **2789 PASS / 0 FAIL / 0 skipped**
(93.4s), original2783 retained plus six Stitch integrations. New/Cut/accepted954
picking/radial/release35PASS. Original953 source-test boundaries kept intact after
initial new-button placement exposed a fixture slice; button declarations precede
both callbacks, and original assertions remain.713/709 inventory now21 with every
old tool retained. No old behavior assertion removed or relaxed. Main/picker/toggle/
Edge-paint954, cage930/Multi1.0/frozen bytes unchanged. Reviewed9-file reverse UV/
Add/Multi/Lab/gizmo closure955 and recovery pins; full hosted/Pages/live proof follows.
Actual955 iPad feel/flat-stitch workflow acceptance pending;953/954 user PASS protected.


## .955 publication verified — 24 October 2026 (Brisbane)

Runtime `0b1062de451327f9d685243af31bcbc2e44ba791`, tested tree
`c82ffe358084236295770486d5a15f781f00e5c6`, published on main. All18 uploaded
blobs and Git Data tree matched local hashes; fetched main matched exactly and local
checkout aligned cleanly. Local Node24 full2789PASS/0FAIL/0skip (93.4s); hosted
Node22 run40045851250/job120727280088 complete logs verify2789/0/0 (244.9s).
Pages40045851225 build120727283788/deploy120727410695 SUCCESS. All20 checked live
files byte-match: shell/version, COMPLETE changed UV/Add/Multi/Lab/gizmo graph,
recovery, retained954 main/picker/component-toggle/Edge-paint, workspace952/cage930/
Multi1.0/frozenBeta7. Actual original makePlane(2,2,1)+automatic XZ native UV owner
also smoke-tested Cut→Stitch→one island. This proof changes four continuity files
only; tested/published runtime retained. User953 and954 PASS recorded/protected.

Build955 complete and ready: unpainted UV Plane X2/Y1 → shared Edge Cut UVs → SAME
selected seam Stitch UVs → Object UV Editor shows ONE joined island. Pencil island
move moves both faces; UndoRedo restores/reapplies stitch separately from cut. Paint
then SaveOpen retains layout/result. Whole two charts must share one flat source
plane; curved/cube-corner/bent charts refuse, no general unwrap or seam recipe.
Actual955 iPad appearance/feel remains pending. Next actual955 feedback before broader
stitch/unwrap work; retain accepted953 cuts/954 picking/952 UI and original owners.

## User product direction — Paint, facegroups and graphical UI — 24 October 2026

User explicitly says these are FUTURE GUIDELINES, not immediate requests to implement
all of them in956. Preserve current atlas build scope. Future direction:
- Paint facegroups directly on the mesh: assign existing mesh.faceGroups per polygon,
  not RGB texture pixels. Existing clone/history/project/OBJ/NOM group owners stay
  authoritative. Reuse surface face picking/Pencil/navigation; a UV-free group-target
  needs deliberate target validation rather than pretending current UV painter already
  supports it. One scene checkpoint per stroke; no parallel mesh/group/history kernel.
- Bring production Paint into mainstream app access; current viewport-paint.js launcher
  is in File. Reconnect original painter/session, not a second painting implementation.
- Contextual paint radial for brushes and layers/masks, retaining original controls/
  action owners and the accepted left dock until deliberately migrated and tested.
- More graphical UI: consistent function icons with SMALL VISIBLE text captions below,
  inspired by user's uploaded Nomad Sculpt screenshot0D6C6D33-1097-419E-AC66-52B94B18D841.
  Keep readable labels/accessibility/touch targets; coherent icon family and active state.
  Stage changes in small reviewed surfaces; retain accepted radial locations, gestures,
  Focus, history and modeller behavior. No wholesale reskin automatically authorized
  as the next untested change. These directions remain in roadmap after atlas feedback.

Audit: mesh.js stores string/null faceGroups and preserves them on clone; original
facegroup-colours-core displays them. Preview already has source-face triangle mapping.
956 does not ship facegroup brushes, new Paint entry, paint radial or icon redesign.

.956 final local Node24.19.0 full regression: **2796 PASS / 0 FAIL / 0 skipped**
(101.5s), original2789 plus seven new atlas/angle/save-name checks. Focused atlas949/
950/951, cut953/stitch955, Pack/density/release51PASS. Only original limit-boundary
fixtures moved to requested4097; atomic refusal and prior128 success retained.
Original951 panel fixture explicitly chooses0° under new UI angle forwarding. No
skipped behavior checks. Reviewed8-file UV/Add/Multi/Lab reverse cache closure956;
main/picking954/gizmo955/workspace952/Multi1.0/frozen unchanged. Save/Open owner also
unchanged; Safari external-download overwrite limitation verified from primary sources.
Hosted/Pages/live proof follows. No955 or956 device PASS inferred.


## .956 publication verified — 24 October 2026

Runtime commit `f0b790fed52ebfb191699d5b9a30ee18792b995b` on main; exact tested tree
`2702bb86c769e8ca854bf98ccf39d85ac4e482d8`. Local Node24.19.0:2796 PASS,
0 FAIL/0 skipped (101501.6ms); focused atlas/pack/density/release:51 PASS.
Hosted Node22 Topology regression run40047733605/job120733187764 SUCCESS:
2796 PASS,0 FAIL/0 cancelled/0 skipped (146421.2ms), completed2026-10-24T01:02:46Z.
https://github.com/CrisBezz/BoxLab/actions/runs/40047733605
Pages run40047733370 SUCCESS. Cache-busted public GETs:20/20 byte-identical to tested
checkout, including version/index, all8 reviewed UV/Add/Multi/Lab changed assets,
release loaders, protected954 main/picker/toggle/edge-paint,952 workspace,955 gizmo,
930 cage batching,Multi1.0 and frozen beta7 marker. First pre-deployment GET returned
old runtime; fresh requests after deployment matched every file. No mixed live build.
https://github.com/CrisBezz/BoxLab/actions/runs/40047733370

Ready for DEVICE956: previously over128-face unpainted model → Object UV → Auto atlas
15°; inspect islands/time. Compare0°/15° shallow bends and sharp seam retention.
Undo/Redo, paint a new map, then .boxlab Save/Open should preserve UVs and paint.
953/954/952 PASS protected. No955/956 device PASS inferred. Future facegroup brushes,
mainstream Paint access, paint/layer radial and captioned icon UI remain recorded
roadmap directions; none are part of956 runtime. Safari overwrite limitation remains
browser-owned; Save/Open filename owner unchanged. Docs-only proof commit follows.

## .957 — variable-size shelf packing; .956 PASS — 24 October 2026

User .956 PASS /nextbuild protects angle Auto atlas and larger limits. Audit main
82ddf0de: packedLayout allocates identical cells using largest chart bounds; original
UV workspace still disabled Pack/density above128 despite4096-capable owner.
Extend SAME packedLayout with height/width/ID sorted next-fit shelves and24 bounded
common-scale trials. Choose only if common scale strictly improves over original
grid; equal-sized charts retain original grid. No chart rotation, shape nesting,
relaxation, seam changes or optimal-packing claim. Source geometry and original
UV/history/paint refusal/numeric-collapse validation retained. All callers (Auto/
Face atlas, Pack, Cut/Stitch repack) reuse original owner. Workspace Pack/density
now enabled through4096 islands. Margin and count-dependent gaps unchanged.
New tests verify mixed-size coverage, common relative density, separation, bounds,
determinism, equal-size fallback and actual workspace129/4096/4097 control gating.
Validation: full suite2797PASS/0FAIL/0skip (98.8s), plus two new shelf tests
PASS separately (added after full run enumerated files);2799 distinct tests covered.
Release+new packing/workspace focused11PASS. No assertions removed/relaxed.
Published runtime cac6a27c2488700ae7c289c1d0fe3418ce41d370; exact tested tree
c0b12d1cb6abfe78cc6439aab2800fdd8bb265a0 verified before updating main.
Pages40067515702 SUCCESS;12/12 public files byte-match (all changed runtime/cache
loaders plus protected main954/Multi1.0). Hosted regression40067515962/job120793756375 SUCCESS; complete hosted logs
verify2799PASS/0FAIL/0skip. Local full and focused checks above passed.
No device957 PASS inferred. Docs-only proof commit follows; runtime unchanged.
Reviewed reverse cache graph957; main954/picker954/gizmo955/Multi1.0/frozen unchanged.
DEVICE957: unpainted varied-size mesh → Auto atlas → inspect packing; existing UV
layout → Pack all; UndoRedo; paint then SaveOpen. Painted targets require Clear paint
before UV repacking. Bigger chart bounding boxes do not guarantee tight concave nesting.
Next follow actual packing quality/device timing before broader unwrap or UI changes.

## .958 — UV popup clipping containment — 24 October 2026

User screenshot FA9BB69D on957 shows right toolbar and bottom status disappearing
at the SAME vertical boundary while UV TOOLS popup is open, before UV Workspace.
Not stale shell; not evidence against957 packing. No957 device PASS inferred.
Audit shared tool-session-ui begin: UV tools uses transformed scrolling shared dock.
Existing952 Workspace sibling fix does not apply to this preceding popup.
Narrow mitigation: original UV-tools host uses left/right8px + auto margins instead
of translateX centring, local isolation and layout/paint containment. Original nodes,
listeners, wide body/actions, history and all UV algorithms unchanged. Clear these
UV-only styles before the next dock (including left Paint); ordinary tools keep
shared placement. No new editor, pointer listener, resize polling or z-index escalation.
Exact iPad/WebKit compositor failure is NOT reproduced here; this is a targeted
containment repair requiring device acceptance, not a proven browser-engine diagnosis.
New test executes original begin for UV→Paint→ordinary tool and verifies scoped clip,
transform-free UV placement and style cleanup. Release contract/cache keys reviewed958;
main954/picker954/Multi1.0/frozen and957 packing/workspace unchanged.
DEVICE958: repeat Object→UV and Close, watch full top-right toolbar/status; Auto atlas,
Open UV Editor→Back to3D, then Paint and another tool to check popup positions.
Next actual958 iPad clipping retest before further unrelated development.
Initial full run found one old711 assertion requiring left50% for UV as well as
ordinary tools; updated only UV expectation to inset8px/right8px/no-transform,
retaining every other launch/close/history check. Focused20PASS. Final full-run2800PASS/0FAIL/0skip (94.95s). Publication evidence follows. No957 packing source changed.

.958 publication: runtime8deba41d15d06825d28e0195fe486e0d1499b9e5 on main.
Tested tree2a806a34735d045e057b2cb6f224e20a60cccbad matched uploaded Git tree exactly.
Local final2800PASS/0FAIL/0skip; focused20PASS. Pages40068587680 SUCCESS.
All13 checked public files byte-match tested checkout: shell/version/new session UI,
retained957 UV/packing/loaders and protected main954/Multi1.0. No packing algorithm
changes958. Hosted regression40068588195/job120796941024 SUCCESS:2800PASS/0FAIL/0skip.
Actual intermittent iPad failure not reproduced; DEVICE958 popup/header/status retest
required. No957/958 device PASS inferred. Docs-only publication proof follows.

## .959 — reconnect production Paint in Object radial; .958 PASS — 24 October 2026

User958 PASS /nextbuild protects UV-popup/header/status clipping repair and style
cleanup across UV→Paint→ordinary tools. Prior pending958 device notes superseded.
Audit main85544a7e: original object-radial-session already maps UV Paint to original
viewportPaintBtn/uv-paint/__boxlabViewportPaint, but total-gizmo ring omitted button.
Add UV Paint at outer45° radius230; every existing sector stays in place. Original
adapter launches SAME production painter, owns cancellation/completion/gizmo hide;
existing File launcher retained. Painter opens left dock and enforces original one
active independent UV object/paint target guards. No new brush/layer/history/input
owner, no painter changes or icon overhaul. Original left Paint exception retained.
Extend original711 inventory/launch/close/spacing fixture with UV Paint; left8px
expectation includes original Paint dock, all old assertions and positions retained.
Local full2800PASS/0FAIL/0skip (95.99s); focused19PASS, final radial14PASS.
No assertions removed. Publication evidence follows. Only runtime functionality: one radial
button; shell/recovery/gizmo cache pin959 and reviewed asset contract. Session958,
main954/picker954/Multi1.0/UV957/packing/frozen unchanged.
DEVICE959: select one UV object → Object radial → UV Paint (outer upper-right);
Pencil paint, fingers orbit/pan/pinch, UndoRedo stays in Paint; Done→radial→reopen
same layers. Try UV popup→close→Paint and Paint→Done→another tool. SaveOpen retains
paint. File Paint entry still works. Invalid/no-UV targets retain original refusal.
Next feedback on mainstream access before a separate paint-tool/layer radial build.

.959 runtime57cb1ca5e86addf0d875e39fadd94fce8ac38088 published on main; uploaded
tree0d80b7f3c25e805e9b422076e51921473cea5d66 exactly equals tested local tree.
Local2800PASS/0FAIL/0skip, focused19PASS, final inventory/lifecycle14PASS. Hosted
regression40069141161/job120798590171 SUCCESS:2800PASS/0FAIL/0skip;
Pages40069140924 SUCCESS.
All16 checked public files byte-match tested checkout (shell/version/new gizmo,
original painter/adapter/session958/UV957/packing/main954/Multi1.0 and loader graph).
User958 PASS explicitly protected;959 hands-on gate remains separate. No957 packing
PASS inferred and no packing/paint/UV/session algorithm changed in959.

## .960 — captioned brush-tool radial in Paint dock; .959 PASS — 24 October 2026

User959 PASS /nextbuild protects original Object radial UV Paint access and accepted
958 clipping fix. Audit current099f117d: painter's paint-action select owns tool
settings/change cancellation, Brush/Fill/Eraser/Smudge/Blur already implemented.
Replace visible select with native details Brush tools picker in SAME Paint dock;
original select remains hidden as settings/event owner. Five66×52px buttons on a
220px radial, SVG function icons and visible captions; selected aria-pressed highlight
and collapsed current-tool caption. Each click checks original active/disabled gate,
sets original select and dispatches SAME change event (clear staged image/cancel live
stroke/sync controls). Picker closes on choice and session end. AO disabled selection
is mirrored. No new viewport input, brush raster/history/paint resource or layer owner.
Accepted left dock/footer/layers/settings/gesture/tool positions retained. No layer
radial, facegroups or broad reskin in960; staged graphical UI only on these5 tools.
Two actual production UI integrations: all5 tools/caption/selection/blur controls/
no history and disabled refusal; live Pencil stroke→radial switch cancels original
contact while retaining committed paint/history and navigation. Initial new fixture
read aria-pressed from property instead of existing attributes map; corrected test
access, no production workaround or original assertion removed. New+release7PASS,
original900 UI/core+release12PASS. Full local2802PASS/0FAIL/0skip (97.20s); publication evidence follows.
DEVICE960: Object→UV Paint→Brush tools; inspect icons/captions, pick Brush/Eraser/
Fill/Blur/Smudge; picker collapses and current tool caption follows. Paint/UndoRedo,
finger navigation; Done→reopen and verify compact dock/layers. UV popup clipping
and959 Object radial entry remain protected. Next feedback before layer/mask radial.

.960 publication: runtime61f9d1b7944fa3417c8639e72ae3394b434e4b4b on main;
exact tested treeb2ad8cc85e787509d6e3b6c6fc3d845f1069580f matched Git upload.
Local2802PASS/0FAIL/0skip (97.20s); new/release7PASS and original900/release12PASS.
Pages40071442619 SUCCESS;16/16 checked public files byte-identical to tested checkout:
shell/version/new painter, retained959 gizmo/adapter,958 session host,957 UV/packing/
loaders, main954/Multi1.0 and lab graph. Hosted40071442658/job120805544281 SUCCESS:2802PASS/0FAIL/0skip.
User959PASS protected. DEVICE960 icon spacing/selection/paint/navigation/history
acceptance pending; no device PASS inferred. Original layer/mask controls remain.

## .961 — bound hidden gizmo projection and SVG compositor surface; .960 radial PASS

24 October2026. User960 PASS for brush radial; separately reports giant red/green
lines after Paint Done and recurring right-side UI disappearance following UV tools/
map views, changing as gizmo/object orbits across screen. Prior958 clipping PASS is
historical; recurrence is OPEN and not dismissed by prior PASS or Node results.
Reviewed uploaded1EC44980 screenshot and9.7s ScreenRecording17-11-35 frames1s/7s.
Video shows live model/gizmo while header/object UI disappears. Exact iPad compositor
fault remains unreproduced locally; do not claim a proven WebKit engine diagnosis.
Audit current13a0b4a9: total-gizmo sync sets root.hidden during Paint but still calls
syncAxisVisuals. projectedRingPath uses SIZE196/max(1,hiddenRect.width0): hidden
projection magnifies ring coordinates196×; root drop-shadow filter and overflowing
main SVG allow enormous paint/filter bounds. Both failures plausibly share this
unbounded presentation surface, unlike previous popup-only mitigation.
Repair SAME gizmo owner: no axis update while hidden; projectedRingPath returns empty
for hidden/zero/nonfinite dimensions or any nonfinite/out-of-local196×196 ring point.
Degenerate rings clear both visible and hit paths through existing sync owner;
hidden gizmos skip updates and recompute normally when shown.
Remove root drop-shadow filter; bound only direct main SVG overflow. External radial
sectors/corner shortcuts remain outside main SVG and keep original placement/input.
No transform geometry, gesture, UV/paint/history/render kernel or Multi1.0 changes.
959 radial/960 brush controls and958 popup containment unchanged. This targets the
actual hidden sizing defect and constrains rendering; iPad retest is still required.
Two tests execute original ring functions with realThree perspective camera: normal
XYZ paths, hidden→zero→restore exact recovery, finite local coordinates, invalid
projection refusal; hidden sync guard/main SVG/filter scope and retained external
Paint button/shortcut contracts. Focused7PASS; local full2804PASS/0FAIL/0skip (104.73s). Publication evidence follows.
DEVICE961: Paint→Done on same model; no giant coloured lines. Repeat UV tools→UV
Editor→Back/Close; orbit model/gizmo into right side and watch entire toolbar/Object
Browser/status remain visible. Move/Rotate/Scale and radial tools still usable;
Paint/UndoRedo and finger navigation preserved. Next actual961 rendering feedback
before unrelated features. If recurrence persists, keep independent clipping report
open and inspect other filtered/overflowing layers; do not infer acceptance.

## Paint UI direction clarified by user — 24 October2026

User says960 dock-contained radial misunderstood intent. Desired SAME floating
viewport radial theme as Vertex/Edge/Face/Object, with Paint context. Choose brush:
radial disappears; compact, correctly sized contextual settings at TOP CENTRE;
remaining viewport clear for painting. Hold EMPTY BACKGROUND to reopen Paint radial,
choose Blur/etc, then radial disappears and contextual top panel changes. Layers,
masks and image placement should open contextual panels only when requested.
Existing left all-controls dock is transitional, not desired final Paint interface.
User explicitly defers possible bottom-left Paint mode button alongside selection.
Do not silently replace this request with another radial embedded in a dock.
Stage migration using current painter/action/history/layer owners and shared panel
position/compact layout; no new brush engine. Paint-context background hold must
belong to single existing gesture owner and override modelling invert ONLY while
painting; fingers still orbit/pan/pinch, Pencil paints, UndoRedo stays in Paint.
Do not open a radial from a surface paint stroke or navigation; cancel pending hold
on movement/multitouch. Scope regular modelling radial/gesture owners unchanged.
This is documented direction;961 fixes rendering only and does not ship this UI.

.961 publication verified: runtime5fb4a4fabeee8c8155b9dfc3cba918536b5bed23,
exact tested tree00cbdf01bb0719b4dbcad13c4e180202937be354. Local2804PASS,
0FAIL/0skip; focused7PASS. Pages40073818786 SUCCESS; hosted regression40073818564
SUCCESS. All16 checked public runtime/loader/protected files byte-match tested tree.
Device961 red/green lines and orbit-dependent clipping acceptance remains pending;
no proof of iPad compositor root cause inferred from automated passes.

## .962 — startup/lifecycle viewport sizing; .961 rendering FAIL — 24 October2026

User961 FAIL: right-side UI broken immediately after refresh; portrait→landscape
restores it. Do NOT mark961 rendering fixed from2804 automated passes.960 brush
radial acceptance is separate; user's clarified floating viewport Paint radial with
compact TOP contextual settings remains recorded and is NOT implemented in962.
Audit main5fb4a4fa: renderer resize runs once at startup and on window.resize only,
DPR is set once. Later layout/container/visual viewport changes have no sizing owner.
Original main resize now accepts measured width/height/cappedDPR and updates SAME
renderer/camera/selection display. New small viewport-sizing scheduler coalesces
ResizeObserver, window resize/orientation/pageshow, visualViewport resize and semantic
tool-session transitions into one frame. Startup has an additional settling frame.
Unchanged observer dimensions no-op; lifecycle transitions request one same-size
canvas repaint. Zero sizes defer, DPR is capped2, no per-frame polling/synthetic
resize events/temporary1px jiggle/forcedorientation/second renderer or input owner.
This follows rotation's resize/repaint path but exact iPad compositor fault remains
unreproduced;962 is a targeted lifecycle repair requiring device feedback.
Main changes ONLY helper import, resize function and binding; internal main stamp
retained. Main loader962 intentional.961 gizmo bounds retained; UV/paint/geometry/
history, protectedMulti1.0 and frozen releases unchanged. Reviewed asset contract
adds exact main→viewport-sizing import; shell/recovery/main pins962.
Three integrations: original main resize callback preserves renderer/camera/position;
startup/settled layout/container-only resize/DPR/coalescing/no
polling; same-size pageshow/session/orientation repaint/zero-size/cleanup. Focused7PASS.
Full/publication evidence follows. Prior961 proof and clarified Paint direction are
included in this handoff, superseded by explicit961 FAIL above.
DEVICE962: refresh in LANDSCAPE without rotation; inspect whole right toolbar/Object
Browser/status. UV tools→Editor→Back/Close, orbit to both sides. Paint→Done checks
lines independently, then Move/Rotate/Scale and UndoRedo. Report if rotation is still
needed; do not infer device PASS from tests. Defer Paint layout migration until stable.

.962 targeted validation30PASS/0FAIL/0skip (~1.1s): production sizing scheduler+
main resize, release contract, original961 ring guards,954 picking,952 UV workspace,
900 actual Paint/core and960 brush radial. Syntax checks main/helper pass. Prior full
run was interrupted and temporary log unavailable; no full962 count claimed.
User asks why builds slow: avoid blocking handover on duplicate local+hosted full
suite for narrow changes; run relevant checks and verify deployment, report hosted
full-suite status accurately. GitHub still runs full regression automatically.

.962 published runtime9c3d22757255d582b9de06300b7467dd832972d4; exact uploaded
and local tested treef46fcbb7020270aecb67c13c0e58066b6e05393a. Pages40095700923
build/deploy SUCCESS; changed shell/version/main/sizing helper4/4 live byte-match.
Thirty relevant checks PASS; no full962 pass count claimed. Hosted full regression
40095701546 in progress at handover; not blocking device retest.961 user FAIL
recorded, portrait→landscape workaround is diagnostic only. DEVICE962 fresh-landscape
load/UV-entry/return/orbit/right toolbar+Objects+status retest required. Paint radial
redesign remains documented direction, not shipped. No device962 PASS inferred.


## .963 — floating Paint radial and contextual controls; .962 PASS — 24 October 2026

User confirms .962 PASS; protect fresh-landscape viewport sizing, UV workspace return,
orbit visibility and Paint Done rendering. Ship the clarified Paint interaction using
the existing viewport painter and original main background-hold owner. The floating
radial offers Brush/Fill/Eraser/Smudge/Blur plus Layers/Mask/Image/AO/Texture pages.
Choosing an item closes the radial; the original painter controls appear in a compact
top-centre contextual panel. Holding empty background reopens the Paint radial. Pencil
strokes, finger navigation, Undo/Redo, resource, AO and image placement continue through
original owners. Paint hold is allowed only while idle (no stroke/image/AO preview); the
original hold cancels on movement, multitouch, pointer cancel or session change.
Paint settings use the shared panel position owner with a compact option; other popup
layouts remain unchanged. iPad tactile acceptance remains pending.

DEVICE963: Enter UV Paint; use Brush then hold empty space to reopen the floating radial; choose Blur and confirm its top-centre settings; test Layers/Mask/Image/AO/Texture pages, Undo/Redo, Pencil, finger orbit and Done.


## .964 — left side compact Paint settings; user direction — 25 October 2026

User requests Paint contextual popups at LEFT because top-centre settings obstruct the viewport. Keep the floating radial and existing painter/control owners from .963. Reuse shared position owner with compact layout; set Paint host 8px from left/top, width capped at320px, viewport-height scroll. Reduce gaps modestly while preserving readable labels and minimum tap heights. Other tool popups retain top-centre placement. DEVICE964: Brush/Blur left placement, spacing, radial hold/reopen, Pencil, finger navigation, UndoRedo, contextual pages and Done. Next: obtain iPad acceptance of radial + left popup before more controls; then prioritize facegroup painting.


.965 validation: full local Node24 suite2810 PASS/0 FAIL/0 skipped (90.1s);
focused production/UI/hold/debug/Smudge and release checks passed. Revised old tests
only where user-directed UI changed (radial persistence, scalar-layer visibility,
removed Object Paint sector); retained raster cancel/refusal and protected gizmo
bounds/navigation assertions. Old fixed732 shared-dock pin assertion now uses reviewed
cache contract; negative background test mutates BOTH native hold branches; debug
fixture preserves multiple observers and existing runtime-error extraction boundary.
.964 rendering issue remains OPEN; debug report is diagnostic evidence, not a fix.
Runtime publication and hosted CI proof are verified separately after this commit.


.966 validation: full local Node24 suite2813 PASS/0 FAIL/0 skipped (95.0s);
focused Smudge/gesture/UI/debug/Lab/release41 PASS. New checks prove renewed work
windows retain pixels and cancellation baseline; long actual surface-picked Smudge
passes original12000 path budget, edits late pixels and commits ONE Undo/Redo entry;
right toolbar centre probes include headerY30 and persist in pageshow evidence.
Prior .965 hosted regression40181206048 has now completed SUCCESS. Exact supplied
refresh report observations are archived in docs/ui-debug-refresh-965-report.md.
Right-side native iPad failure remains OPEN; no rendering fix inferred.


.967 validation: full local Node24 suite2815 PASS/0 FAIL/0 skipped (93.9s);
focused release/sizing/UV/Paint/debug checks40 PASS. New coverage checks focus/visible
return coalescing, hidden-document refusal and disposal; canvas containment and
untransformed/unclipped VIEW popup contract retained. A local Chromium layout smoke
was attempted but the installed Playwright package has no browser executable here;
no rendered-browser or native WebKit proof claimed. User's .966 report is archived
in docs/ui-debug-invisible-controls-966.md. Device visual gate remains OPEN.

.968 pre-publication validation: 54 focused checks PASS/0 FAIL/0 skipped; all23 encoded SVGs parse as valid XML. Face markup, routing JavaScript, protected Multi1.0 and .967 composition stylesheet remain unchanged. Native iPad visual review pending.

## .968 publication verified — 26 October 2026

Runtime commit17b3d57d588afa2c1859180c2d3dff4b97c8da11; exact uploaded tree
bd31341293981379ed92b1df700f52087e5c8d42 matches tested local commit0992674d.
Main .968 manifest fetched and verified. Public cache-busted version.json, index.html
and face-radial-icons.css all byte-match tested checkout. Focused54 PASS/0 FAIL;
23 valid embedded SVGs. Hosted regression40244377464 status checked separately;
no hosted PASS or native iPad visual acceptance inferred. Face-only device tests
are now ready; remaining modes wait for size/readability feedback.

.968 Pages build/deploy40244377315 completed SUCCESS. Hosted full regression40244377464 was still in progress at publication proof.

.969 validation:59 focused checks PASS/0 FAIL/0 skipped. All14 encoded SVGs valid; original gizmo/action JavaScript, accepted Face CSS, protected Multi1.0 and composition stylesheet byte-identical to .968. Native iPad icon review pending.

## .969 publication verified — 26 October 2026

Runtime a88c5e146fd1e011b71af5db13fd90fd0cef2b4c; uploaded tree aaec5368d1e3421eb49e7e4fa348357c3f8a47e9 matches tested local defd0613. Current main manifest .969 verified; public cache-busted version.json, index.html, vertex-radial-icons.css and protected face-radial-icons.css all byte-match local.59 focused checks PASS/0 FAIL/0 skip,14 valid SVGs. Hosted Actions status could not be confirmed (public API403, combined statuses empty); do not claim hosted full-suite PASS. User .968 PASS protected; .969 ready for native Vertex icon review. Next Object then Edge/Paint after feedback.

.970 pre-publication validation:67 focused checks PASS/0 FAIL/0 skipped;13 encoded SVGs parse as valid XML. Face/Vertex CSS, gizmo routing JavaScript, protected Multi1.0 and composition stylesheet byte-identical to .969. Native Object icon review pending.

## .970 publication verified — 26 October 2026

Runtime cd3e6b5f6f00eb10960878d5987e51de4e6af462; uploaded tree35d255728a40c7327bbc5422c3f9c2184678fd1d matches local tested edc60c6b. Current main version/shell970 verified. Cache-busted public version.json,index.html,object-radial-icons.css,face-radial-icons.css,vertex-radial-icons.css all byte-match tested checkout.67 focused checks PASS/0 FAIL/0 skip;13 valid SVGs. Pages40246891322 and hosted topology40246891448 were in progress when queried, while live bytes already matched; do not infer hosted full-suite PASS. User .968/.969 PASS protected. Object .970 ready for iPad review; next Edge then Paint.

.971 validation:100 focused tests PASS/0 FAIL/0 skipped (~1.8s); syntax checks for Array/helper/gizmo pass. New actual-manager tests cover ordinary native-UV copies, exact authored UV preservation, Live count/reopen/Convert, UndoRedo, project codec, stale/paint refusal and copy-failure scene rollback. Existing literal Array861 pin checks (382/384/418) now use reviewed asset contract; semantic assertions retained. Two SVG glow-filter removals are not native visual proof.

## .971 publication verified — 26 October 2026

Runtime13ad9e6204ae75525d1dc2957554d3ae588e21e9; uploaded tree2eeaaad200b4d7cad6b321c3438ecdf9d2d6554d matches tested local3c1eea80. Main .971 manifest/pins verified. All5 cache-busted live files byte-match:version.json,index.html,linear-array,array-native-uv,total-gizmo. Pages40249928997 completed SUCCESS. Focused100 PASS/0 FAIL/0 skip; hosted full regression40249929436 was in progress at proof, not claimed PASS. Device gate remains for Array ordinary/Live and recurring right-side visuals. Source editing native-UV Live Array remains unsupported (Convert first). .968/.969 artwork PASS retained; .970 overall acceptance not inferred. Next respond to .971 device results before Edge/Paint icon work.

.972 pre-publication validation:39 focused tests PASS/0 FAIL/0 skipped. Reviewed release contract includes new UI-only stylesheet. Array/helper/gizmo/main composition stylesheet and accepted icon sheets are byte-unchanged. No local native iPad rendering reproduction or visual repair claimed.

## .972 publication verified — 26 October 2026

Runtime a799ee6af0f4dee09eee7b614dad3d3e991364cc; uploaded tree a363ffe4385ee26f1bab62c9c21cbffd2230025c matches tested local7556cec7. Main972 version and new stylesheet pin verified; all3 cache-busted public files version.json/index.html/ui-stability.css byte-match tested checkout.39 focused tests PASS/0 FAIL/0 skip. Pages40253411508 was queued and hosted topology40253412100 in progress at last query; live bytes subsequently matched, no hosted full-suite PASS claimed. User Array971 PASS protected. .972 opaque/plain UI device test ready, recurring right-side rendering remains OPEN until explicit feedback. No native compositor root cause claimed.

.973 validation:26 focused tests PASS/0 FAIL/0 skipped (~3.4s); original debug/paint/history/Array and release contracts retained. Two new tests exercise exact visibility/priority restoration, busy refusal and actual debug-button observation/off/pagehide flow; dimensions/model/history remain unchanged. Main renderer/sizing/Array/gizmo and all CSS byte-identical to972. No native UI repair claimed.

## .973 publication verified — 26 October 2026

Runtime cbc30cf5e822addb47e0aa3d3b44a3853598fd8f; uploaded tree e8bd5e0cf3d6d519b82d8d361dd46eabc4fc1bf4 matches tested local e5b23e9a. Main .973 version/debug pin verified; public cache-busted version.json,index.html,gesture-debug.js all byte-match tested files. Pages40254207091 completed SUCCESS. Focused26 PASS/0 FAIL/0 skip; hosted topology40254207098 in progress at proof, no hosted full-suite PASS claimed. DIAGNOSTIC READY: hide only 3D while failure present, record visible/missing, Show3D, Copy report. No visual repair claimed. Array971 PASS retained; .972 plain-profile FAIL recorded.

.974 validation:58 focused checks PASS/0 FAIL/0 skipped (~0.84s), final reviewed release checks5 PASS after outer height58px sizing adjustment.21 SVGs valid; zero pairwise button-box overlaps at retained angles/radii. Outer58px includes two9px text lines,32px icon,padding/gap/border. All runtimeJS, prior accepted CSS/972 stability and973 probe byte-unchanged. Native label readability pending.

## .974 publication verified — 26 October 2026

Runtime17c1d910f5771214cde3b2cbaf74c6a3c17dae0f; uploaded treebcda162b745e4459cd4494a7e80da8cce1a283ad matches tested localf628959a. Main974 version/shell/new Edge CSS pin verified. Public cache-busted version.json,index.html,edge-radial-icons.css all byte-match tested checkout.58 focused checks PASS/0 FAIL; final release checks5 PASS;21 valid SVGs/zero target overlaps. Pages40256386271 and hosted topology40256386756 were in progress at query; live files subsequently matched, no hosted full-suite PASS claimed. Edge974 ready for native readability/action review. User cannot currently reproduce right fault, not marked fixed;973 probe/972 plain CSS retained. Next Paint icons after feedback; Array971 PASS protected.

.975 validation:88 focused tests PASS/0 FAIL/0 skipped (~0.56s), including8 new real-owner plane integrations and original Edge/Vertex/Exact/Repeat/cancel/gizmo/release/Array/diagnostic contracts. Syntax checks pass. Original757 fixture now expects plane group alongside axes/centre. Renderer, Multi1.0, Array, diagnostics and all accepted icon/stability CSS byte-unchanged. Native iPad pad size/picking/readability remains device gate.

## .975 publication verified — 26 October 2026

Runtime a3a448bf64e71c1e07200f569375038895f0c441; uploaded tree74fe3638a43564928232eaf25ad5764609e504f5 matches tested localf9113adc. All7 cache-busted public files byte-match: version.json,index.html,edge-extrude,vertex-extrude,total-gizmo,vertex-tool-viewport-session,extrude-plane-constraints.88 focused tests PASS/0 FAIL/0 skip; final5 release checks PASS. Native plane pad acceptance pending. Hosted full-suite result not claimed. User supplied Edge Fail.obj (24 vertices/14 quads, open clean export from892); selected edge/attempt not recorded, no failure cause inferred. Array PASS and icon974 PASS protected; intermittent right-side fault remains watch.

## .977 publication verified — 26 October 2026

Runtime acb5e78c23f40c59218d9f805904f559290e7c36; tested/uploaded tree8351748b9a36658137189c1e51b1ecb247751f31, all12 blobs verified. Current main shell/manifest and dynamic drawer/precision pins977 match tested source. All4 cache-busted public files (version,index,drawer-ui,precision-face) byte-match after rollout. Focused final128PASS/0FAIL/0skip; full2833PASS belongs to976 baseline. Hosted workflow results unavailable (query returned no runs), no hosted full977 PASS claimed. Canvas Hide3D→Show3D recovery is user-confirmed; underlying visual fault remains OPEN. DEVICE977 negative Exact near-front/orbit/UndoRedo and Bridge pair; physical refusal and inference/readback remain audit follow-ups. This proof changes documentation only.

## .978 publication verified — 26 October 2026

Runtime2cce82749cf3e8818b6a2d86e62572c9f4c32695; exact tested/uploaded tree9bc49bc0186e798fa12942dfdc6aa346a90e3e21, all10 blob hashes verified. Current main release/shell/session978 pin and source match tested checkout. Cache-busted public version.json,index.html,selection-hub-bridge-session.js all byte-match after rollout. Focused232PASS/0FAIL/0skip; hosted query returned no runs, no hosted full-suite result claimed. Edge Bridge blue preview BEFORE Apply, Cancel/source isolation and context disposal are ready for DEVICE978; no native iPad preview acceptance inferred. Face Bridge, original Bridge kernels,977 Exact correction,972/973 rendering safeguards and protected Multi1.0 remain unchanged. Recurring right-side fault stays OPEN. This proof changes documentation only.

## .979 publication verified — 26 October 2026

Runtime6ed08001967ef5f558f84f44d52878603a93b7fa; exact tested/uploaded tree7d82c67d2646ba83c8989b8b8332a3433cd7d24a, all12 blob hashes verified. Current main release/shell and direct/drawer/precision loader keys979 match tested source. All5 cache-busted live files (version,index,drawer-ui,precision-face,multi-face-direct) byte-match after rollout. Final517 focusedPASS/0FAIL/0skip (8.7s); hosted query returned no runs, no hosted or local full979 suite claimed. DEVICE979 ready: inference ON Exact distance across views; refused cut keeps last successful value/history; Through readback reports actual exit. Bridge978 user PASS protected. Right-side recurring visibility remains OPEN with manual Hide3D→Show3D recovery. This proof changes documentation only.

## .980 publication verified — 26 October 2026

Runtime5d72ce2bfa18a8d92d512005caa3b8adb5dc8b92; exact tested/uploaded tree4c794620742ddcca5e1a48766c3abecb0cfa1790, all11 blob hashes verified. Current main release/shell/gesture-debug980 pin/source match tested files. All3 cache-busted live files version.json,index.html,gesture-debug.js byte-match. Final39 focusedPASS/0FAIL/0skip (0.28s); no full-suite/hosted result claimed. DEVICE980 ready: File Refresh display without Debug, canvas automatic return/work/UndoRedo retained, actual right-control recurrence recovery. Underlying intermittent fault remains OPEN; no permanent fix claim. Bridge978 and Exact979 user PASS protected. This proof changes documentation only.

## .981 publication verified — 26 October 2026

Runtimedbe1336800d86f4aa8265169711e4ad2b83e39b9; exact tested/uploaded treee45f640e3361de7b44b8eb2d42333de8db95d5f7, all13 blob hashes verified. Current main release/shell and session/health/debug981 keys/source match tested files. All5 cache-busted public files version,index,tool-session-ui,mesh-health,gesture-debug byte-match after rollout. Final364 focusedPASS/0FAIL/0skip (4.5s); no full/hosted/native WebKit result claimed. Structural UV popup repair is READY for DEVICE981 repeated UV open/Close and Editor/Back WITHOUT Refresh, app-switch or rotation. Hidden host now parks inside drawer-content (parentId can be null because that div has no ID); popup is released/unstyled. Underlying visibility gate stays OPEN until native confirmation, not closed by Node tests. No automatic recovery invoked. .980 PASS applies only to recovery feature;979Exact/978Bridge acceptance protected. This proof changes documentation only.

## .982 publication verified — 26 October 2026

Runtime bc99a6f9d8a28762daa3e379b33ec81fde1b9706; exact tested/uploaded tree 4b6b77520aee0844616585a46f65fa57d055a985, all8 blob hashes verified. Main release/shell/new Paint stylesheet match tested source. All3 fresh public files version.json,index.html,paint-radial-icons.css byte-match after rollout. Final33 focused PASS/0 FAIL/0 skipped (4.9s),10 exact valid approved SVGs and zero target-box overlaps; no hosted full-suite or rendered-browser result claimed (workflow query returned no runs). UV981 user PASS is protected, not pending; Paint982 icon readability remains DEVICE982. No runtime JS, accepted modelling icon, Multi1.0 or frozen changes. This publication proof changes documentation only.

## .983 publication verified — 26 October 2026

Runtime 155c5e61f3af3a1ab3cfda365d39d824a840f559; exact tested/uploaded tree b0e99ab4a076aef57b4efd027dec40ee85174324, all13 blob hashes verified. Main shell/release/new early toolbar CSS and two original action-owner pins/source match tested files. All5 fresh live files version.json,index.html,viewport-toolbar-shell.css,src/direct-bevel.js,src/view-modes.js byte-match after rollout. Final319 focused PASS/0 FAIL/0 skipped (4.4s); no hosted full-suite/rendered/native result claimed (workflow query returned no runs). Paint982 user PASS protected. Refresh-triggered invisible right controls remain OPEN despite earlier981 acceptance;983 removes verified late startup toolbar construction but is not a proven permanent native rendering repair. DEVICE983 browser reload before UV/app-switch/rotation, original toolbar actions once, then accepted UV/Paint smoke. This proof changes documentation only.

## Permanent completion format — 27 October 2026

User instruction: ALWAYS end every reply with the current status and a short list
of possible things to test. Include current build, whether work is complete or
ongoing, and whether a new build has shipped. Keep hands-on checks short and
realistic; distinguish pending diagnostics from tests of newly shipped behavior.
Apply this to progress handovers and blocked/no-code replies as well as releases.

### `.1056` hosted correction update

Topology run `41303647185` reported 3,093 PASS / 3 FAIL. Failures were a stale reviewed gizmo hash and the nested `face-workflow-layout.js` release-version import still at `.1055` (also caught by the canonical loader check). Updated that nested pin to `.1056` and refreshed the reviewed hashes. Camera sync remains guarded with optional `camera.updateMatrixWorld?.(true)` for real Three cameras and minimal harnesses. Rerun Topology, verify Pages/live bytes, then device-check brush switching and Pencil orbit in Paint. No local tests were run.


### `.1056` second hosted correction

Topology `41304456910` reported 3,093 PASS / 3 FAIL: `drawer-ui.js` retained a `.1055` import of the face workflow layout, and its index cache pin was also stale. Both now use `.1056`; the release-version import in the layout and reviewed hashes remain aligned. Re-run hosted checks and verify live Pages bytes before device acceptance. No local tests were run.


### Recording evidence and final `.1056` contract update

The new recording confirms a narrower trigger: Colour-only Done→UV Paint re-entry works; with Colour/Roughness/Metalness active, painting works until Done, then the gizmo is already displaced from the cube. Update the reviewed nested `release-version.js` URL in the face-layout contract to `.1056`; hosted Topology `41304988636` had 3,095 PASS / 1 FAIL from that stale fixture URL. Do not mark the camera sync change as fully accepted; investigate the Done/re-entry path and device-check that exact sequence after the next hosted run.


### `.1056` hosted status and device evidence

Final Topology run `41305462939` passed 3,096 / 3,096. Pages run `41305462046` succeeded. Live release marker is `0.36.18.1056`; deployed `index.html` (SHA-256 `f45871ecb151bef7d56602e5bcbb471a12911cc10ebbec29b7223e40a52728d3`), Total Gizmo (`cddf1a3d97a0532fd3faa44b8b1956e532de1f61d8d63e257bf029e6b80f5900`), drawer UI (`51ff1069a2b8349d34373d3cd5c4adcd51365f7159822a637bc9b497477ee2fe`) and face layout (`57c5806d228bba994a8d5c43b26492965bc713ac1525923c9a5f85fac39479d8`) match the release tree. The supplied recording shows the gizmo offset immediately after Done for multi-channel paint, before another orbit; the camera matrix refresh is therefore not device-accepted as a full repair. The exact Colour/Roughness/Metalness Done→re-enter→paint flow remains open for the next narrow build. Colour-only Done/re-entry and Paint maps/tools PASSes remain protected. No local tests were run.


`.1057` publication: runtime commit `0694a15427d369ced3021d3d5342fb91bdc74413`; Pages `41380409300` succeeded. Cache-busted live version.json reports `.1057`; index and bridge-topology.js match local SHA-256 (bridge `5a9c0052639eb62abd7c3620c52ea42891f27901aa0e7c669d7ce645570c17f3`). Original observer was executed separately and reproduced replacement by the reflection camera; repaired regression retains editor camera. Hosted Topology `41380410101` is pending. Device acceptance remains pending for repeated multi-channel Paint → Done → reopen → paint and Pencil orbit. Colour-only re-entry PASS protected.


`.1058` publication verified: runtime commit `0c48392d9575de3d65a45b589cbc38ca434a3d09`. Hosted Topology `41381820929` passed 3,098 / 3,098. Pages `41381821044` succeeded; live `.1058` marker, index and viewport-paint.js match the release source. Device acceptance pending for radial Material colour changes and repeated Metalness strokes. Paint UI SHA-256 `507ccd1e34b2d4d6ce0c20ec13c6e34eabb5196b45fb98d757a8f7749db97696`; shell SHA-256 `8bdbb342678f7169ac9cc62cb75f94179e99a1c648bff14b7984dc450c37a1ff`. User .1057 PASS remains protected.


`.1059` publication verified: runtime commit `cc84d1ed2d41a9d54c5aab0dd0af52de1d7d1c98`. Hosted Topology `41384738678` passed 3,100 / 3,100. Pages `41384738314` succeeded; live `.1059` marker, index and viewport-paint.js match the release source. Native iPad Material/colour-picker lock-up acceptance remains pending; .1058 was FAIL and .1057 camera/Done-re-entry PASS stays protected. Paint UI SHA-256 `035c875a70252824de879d997cd0f8d55bd23e1d2389f08d858e14017e3c7bc2`; index SHA-256 `ae89054a73de08e924a624fc202d09c5587f6fc0a31d72288ed8004073447070`.

.1060 hosted correction: Topology 41386888486 reported 3,100 PASS / 1 FAIL. Existing Face atlas test requires its original explanation “one island per face, up to 4096 faces”. Restored that wording inside Projection help while keeping atlas caps and clear-paint warning visible outside it; no test expectation was weakened. Bumped the corrected Mesh Health asset key to .1060.1 so the previously deployed .1060 asset cannot stay cached. Application release remains .1060. All 27 focused correction checks PASS; corrected hosted regression and deployment are verified below.


`.1060` publication verified: corrected runtime commit `c59dff749b568fcc2a4f9dbbe08530e2df17b323`. Hosted Topology `41387557443` passed 3,101 / 3,101. Corrected Pages `41387557387` succeeded; live `.1060` marker, index, UV workspace and Mesh Health match the release sources. Device acceptance pending for UV help, Projection help, return/reopen and accepted Paint smoke. Index SHA-256 `7b8627d7f22c4610e72ada105dbb9b22839317fd1048ee58286444018751b9a8`; UV workspace `85a9a75ebff6930c4460179fdf4572233f2e503222b4c908da9b474a479a7aea`; Mesh Health (`.1060.1` cache key) `4d9a434a43737551e1b2f57aa3bfcf8976268ef0ba3e67978a38e4fcb5a9a429`. Paint `.1059` source/pin and user PASS remain protected. Next device list: toggle UV help and switch Move/Scale/Rotate; toggle Projection help and check visible warnings; Back to 3D/reopen and quick Material/Metalness paint.


`.1061` publication verified: runtime commit `75b6c4dae4ba158414c3ccfc2abe472addd3c9cb`. Hosted Topology `41419359928` passed 3,103 / 3,103. Pages `41419359664` succeeded; live `.1061` marker, shell, viewport-paint.js, tool-session-ui.js and paint-palette-layout.js match the release tree. Device acceptance pending for right Layers dock, palette clearance/following, manual drag and accepted Paint workflow. SHA-256: shell `2c4cdb42ed8ff8ed99ea507c4a6bebc9bab3cb42153311897e8835c82714c5ef`; Paint UI `b94c721c229fa3ac46b9cc7cfb5ea165a9831b6d0e52498b8272d6358530cc71`; dock owner `1718ff6c3bc185010bafdbd7f37a85d5012f401fa6cd473843bdf75b75f027d1`; palette helper `e94fa66150f489701e5187e609daf095805242ff6505de385d7e89cf0811d59f`. .1060 help and .1059 Paint user PASSes are protected. Short device checks: open UV Paint and verify right Layers + clear palette; pan/orbit/zoom while menu visible, drag it then navigate; change Material colour and Metalness paint, Done/reopen and UV help smoke.


`.1062` publication verified: runtime commit `421d6cca3f0326b2918bfdb23eaef4f062db8ac4`. Hosted Topology `41422973800` passed 3,106 / 3,106. Pages `41422972772` succeeded; live `.1062` marker, shell and all five repaired tool modules match the release commit. Device acceptance pending for convex Split taps, other edge-tool targeting, Undo/Redo/exit/navigation and accepted Paint layout. SHA-256: shell `7493f33e7f87a0abfc880e551704b2b84b1d1630eb1ccf1f3251a8712e26f597`; Split `ef7f92ead98ca96e1802f230c7b850e3955027d68c5d9ab524ec33effee56937`; Bevel `d25e7e87011a575987cf96f33f7cf4c3ea78bc05258f683376a21ec3a1ad69e0`; Extrude `1668e68282d8ad59dc6cfa871a88776841805b658754c36a7da30edd31b0ede7`; Slide `9ef0ddec79101115bc8cd252b6cb270683b40ffec6fbf7d260385ac925f39864`; Offset `e2110de1cf17b03c9dc3f94fe40e941f2150e35918d342a4c2eb7ff60e448280`. User .1061 Paint layout PASS and earlier Paint/help PASSes remain protected. Short device list: Split opposite convex-face edges after orbit/zoom; Bevel/Slide/Offset and boundary Extrude target the intended edge; Undo/Redo and Done/background exit, then navigation.

## Current release status — 7 November 2026

Current main and Pages deployment: `0.36.18.1088`, runtime commit `8d79267b3ec82cc3e4ed7421b8fc20da6081d88e`. User PASS `.1087` and `.1088` are protected. `.1088` fixes repeated Nomad facegroup names using the uploaded reproduction; unique names remain unchanged. The attached model is not committed. Local suite passes 3,172 / 3,172; hosted Topology run `42316549702` and Pages run `42316547293` succeeded. Latest request: diagnose UV paint artifacts at island joins and evaluate resolution. Existing colour maps support 512 or 1024 square; do not raise limits until seam padding/sampling and expanded memory/export/project boundaries are audited. Preserve prior `.1087` imported Paint, `.1086` opacity export and `.1085` Pencil Paint PASSes. Keep `src/multi-object-transform.js?v=0.36.1.0` unchanged.
