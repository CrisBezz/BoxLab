import {installUVVisualReview} from './uv-visual-review.js?v=0.36.18.1516';
import {installUVMaterialSlots} from './uv-material-slots.js?v=0.36.18.1516';
import {installUVSurfaceIslands,surfaceIslandEditBlock} from './uv-surface-islands.js?v=0.36.18.1516';
import {installSurfaceSeamWorkflow} from './uv-surface-seams.js?v=0.36.18.1502';
import {prepareIslandRefinement,prepareIslandsRefinement,prepareFacegroupRefinement,fitRefinedIsland,refinementSource,prepareCurvedStitch,fitCurvedStitch} from './uv-island-refine.js?v=0.36.18.1502';
import {startAutoUnwrapJob} from './auto-unwrap-job.js?v=0.36.18.1491';
import {autoUVFingerprint} from './auto-unwrap-core.js?v=0.36.18.1200';
import {installAutoUnwrapWorkflow} from './auto-unwrap-workflow.js?v=0.36.18.1516';
import {paintMigrationError} from './uv-paint-migration.js?v=0.36.18.1516';
import {embeddedMigrationError} from './uv-embedded-migration.js?v=0.36.18.1516';
import {installFacegroupUVWorkflow} from './facegroup-uv-workflow.js?v=0.36.18.1502';
import {analyzeMeshHealth} from './mesh-health-core.js?v=0.36.18.443';
import {safeRepairMesh} from './mesh-health-repair-core.js?v=0.36.18.443';
import {autoCloseSimpleHoles,simpleBoundaryLoops} from './mesh-auto-close-core.js?v=0.36.18.443';
import {boundaryDiagnostics} from './mesh-boundary-diagnostics-core.js?v=0.36.18.443';
import {unifyFaceWinding,flipAllFaces,triangulateMesh} from './mesh-normals-triangulate-core.js?v=0.36.18.443';
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {cloneNativeUVIsland,relaxNativeUVIsland,autoUnwrapTargetError,commitAutoUnwrapUV,stitchNativeUVEdge,cutNativeUVEdges,clearNativePaint,rotateImportedUV,flipImportedUV,moveImportedUV,scaleImportedUV,rotateImportedUVByAngle,fitImportedUVToTile,packImportedUVIslands,equalizeImportedUVDensity,createPlanarUV,createFaceAtlasUV,createCoplanarAtlasUV,createBoxUV,createCylinderUV,createSphereUV,createTorusUV} from './imported-uv-edit.js?v=0.36.18.1502';
import {createUVWorkspace} from './uv-workspace.js?v=0.36.18.1502';
import {uvIslandAvailability} from './uv-menu-availability.js?v=0.36.18.1339';
import {mirrorBaseUVError} from './uv-mirror-preparation.js?v=0.36.18.1502';
import {subdBaseUVError} from './uv-subd-preparation.js?v=0.36.18.1502';

// One-shot Edge action uses the original selected edge indices and native history.
const cutUVButton=document.createElement('button');
cutUVButton.id='cutUVEdgesBtn';cutUVButton.type='button';cutUVButton.textContent='Cut UVs';
cutUVButton.title='Split and repack existing UV islands along selected complete cuts; clear paint first';
document.querySelector('.mode-tools[data-mode-tools="edge"]')?.appendChild(cutUVButton);
cutUVButton.addEventListener('click',cutSelectedUVEdges);
const stitchUVButton=document.createElement('button');
stitchUVButton.id='stitchUVEdgeBtn';stitchUVButton.type='button';stitchUVButton.textContent='Stitch UVs';
stitchUVButton.title='Join two flat UV islands across one selected seam and repack; clear paint first';
document.querySelector('.mode-tools[data-mode-tools="edge"]')?.appendChild(stitchUVButton);
stitchUVButton.addEventListener('click',stitchSelectedUVEdge);
// Unwrap guides are keyed to the active object and exact indexed topology.
const markedUVSeams=new WeakMap();
function seamMarks(object,mesh){
 const key=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`,saved=markedUVSeams.get(object);
 if(saved?.key===key)return saved.edges;
 const edges=new Map();markedUVSeams.set(object,{key,edges});return edges;
}
function editSeamMarks(mark){
 const object=activeObject(),mesh=liveMesh(),selection=globalThis.__boxlabSelectionBridge;
 if(!object||!mesh||currentMode()!=='edge'||selection?.mode?.()!=='edge')return false;
 const picked=mesh.edges();
 const selected=(selection.indices?.()||[]).map(i=>picked[i]).filter(edge=>edge?.faces?.length===2);
 if(!selected.length){setStatus('UV seams · select shared mesh edges first');return false;}
 const marks=seamMarks(object,mesh);
 for(const {a,b} of selected){
  const key=a<b?`${a}:${b}`:`${b}:${a}`;
  if(mark)marks.set(key,[a,b]);
  else marks.delete(key);
 }
 setStatus(`UV seams · ${marks.size} marked · Paint → UV to preview`);
 return true;
}
const seamActions=document.createElement('div');
seamActions.className='outliner-actions';
seamActions.innerHTML='<button id="markUVSeamsBtn" type="button" title="Use selected shared edges when unwrapping">Mark UV Seams</button><button id="clearUVSeamsBtn" type="button" title="Remove guides from selected shared edges">Clear UV Seams</button>';
document.querySelector('.mode-tools[data-mode-tools="edge"]')?.appendChild(seamActions);
seamActions.querySelector('#markUVSeamsBtn')?.addEventListener('click',()=>editSeamMarks(true));
seamActions.querySelector('#clearUVSeamsBtn')?.addEventListener('click',()=>editSeamMarks(false));
function cutSelectedUVEdges(){
 const selection=globalThis.__boxlabSelectionBridge;
 if(currentMode()!=='edge'||selection?.mode?.()!=='edge')return false;
 const object=activeObject(),mesh=liveMesh(),ids=selection.indices?.()||[];
 if(!object||!mesh||!ids.length){setStatus('Cut UVs • select mesh edges first');return false;}
 const edges=mesh.edges(),pairs=ids.map(id=>Number.isInteger(id)&&edges[id]?[edges[id].a,edges[id].b]:null);
 const result=cutNativeUVEdges(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,pairs);
 if(result.ok&&result.changed){
  manager()?.saveActive?.();
  globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});
 }
 setStatus(result.ok?result.changed?`UVs cut + repacked • ${result.islandCount} islands • Undo to restore`:'Cut UVs • selected edges are already UV seams or mesh boundaries':`Cut UVs • ${result.reason}`);
 return result.ok;
}

function stitchSelectedUVEdge(){
 const selection=globalThis.__boxlabSelectionBridge;
 if(currentMode()!=='edge'||selection?.mode?.()!=='edge')return false;
 const object=activeObject(),mesh=liveMesh(),ids=selection.indices?.()||[];
 if(!object||!mesh||ids.length!==1){setStatus('Stitch UVs • select one shared edge between flat UV islands');return false;}
 const edges=mesh.edges(),edge=Number.isInteger(ids[0])?edges[ids[0]]:null;
 const result=stitchNativeUVEdge(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,edge?[edge.a,edge.b]:null);
 if(result.ok&&result.changed){
  manager()?.saveActive?.();
  globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});
 }
 setStatus(result.ok?result.changed?`UVs stitched + repacked • ${result.islandCount} islands • Undo to restore`:'Stitch UVs • selected edge is already joined':`Stitch UVs • ${result.reason}`);
 return result.ok;
}

const VERSION='0.36.18.880';
const objectTools=document.querySelector('.mode-tools[data-mode-tools="object"]');
const status=document.querySelector('#selectionStatus');

const launchRow=document.createElement('div');
launchRow.className='outliner-actions mesh-health-launch-row';
launchRow.style.gridTemplateColumns='1fr';
launchRow.innerHTML='<button id="meshHealthBtn" type="button">Mesh Health</button><button id="uvToolsBtn" type="button" hidden>UV</button>';
objectTools?.appendChild(launchRow);
const launchButton=launchRow.querySelector('#meshHealthBtn');
const uvLaunchButton=launchRow.querySelector('#uvToolsBtn');
let uvOnly=false;
const sessionId=()=>uvOnly?'uv-tools':'mesh-health';

const panel=document.createElement('div');
panel.id='meshHealthSession';
panel.className='boxlab-tool-session-shell mesh-health-session';
panel.hidden=true;
panel.innerHTML=`
  <div id="uvToolsNotice" role="status" aria-live="polite" class="boxlab-tool-session-subtitle" style="grid-column:1/-1;color:#ffd38a;white-space:normal;overflow-wrap:anywhere;line-height:1.35" hidden></div>
  <div class="boxlab-tool-session-title"><span id="meshHealthTitle">Mesh Health</span><span id="meshHealthSubtitle" class="boxlab-tool-session-subtitle">Inspect · safe repair</span></div>
  <div id="meshHealthDiagnosticsSummary">
  <div id="meshHealthVerdict" style="font-size:16px;font-weight:750;padding:4px 0"></div>
  <div id="meshHealthSummary" class="boxlab-tool-session-subtitle"></div>
  </div>
  <details id="meshHealthUVDetails">
    <summary class="boxlab-tool-session-section">UV tools</summary>
    <div id="meshHealthUVSummary" class="boxlab-tool-session-subtitle" aria-live="polite"></div>
    <section class="uv-menu-group" aria-label="Inspect and edit UVs">
      <strong>Island editing</strong>
      <div class="outliner-actions" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button id="meshHealthUVSurfaceIslands" type="button" disabled aria-pressed="false">Edit islands on model</button><button id="meshHealthUVOpen" type="button" disabled>2D UV Editor</button></div>
      <div id="meshHealthUVStorage" hidden>
        <canvas id="meshHealthUVPreview" width="256" height="200" role="img" aria-label="UV islands in different colours, orange seams, grey square marks UV tile zero to one" style="width:256px;max-width:100%;height:auto;margin:6px 0" hidden></canvas>
        <div id="meshHealthUVNote" class="boxlab-tool-session-subtitle"></div>
        <div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)">
          <button id="meshHealthUVRotate" type="button" title="Rotate the complete imported UV layout around the tile centre; one Undo step" disabled>Rotate 90°</button>
          <button id="meshHealthUVFlipU" type="button" title="Mirror the complete UV layout horizontally around the tile centre; one Undo step" disabled>Flip U</button>
          <button id="meshHealthUVFlipV" type="button" title="Mirror the complete UV layout vertically around the tile centre; one Undo step" disabled>Flip V</button>
        </div>
      </div>
    </section>
    <section class="uv-menu-group" aria-label="Automatic UV islands">
      <strong>2 · Make islands</strong>
      <button id="meshHealthUVMakeUnique" type="button" title="Detach this linked object using Object Make Unique before unwrapping; one Undo step" hidden>Make Unique for UV</button>
      <button id="meshHealthUVApplyMirror" type="button" title="Apply active Mirror axes to this plain Base mesh before Auto Unwrap; one Undo step" hidden>Apply Mirror for UV</button>
      <button id="meshHealthUVApplySubd" type="button" title="Apply bounded SubD to this Base mesh before Auto Unwrap; one Undo step" hidden>Apply SubD for UV</button>
      <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
        <button id="meshHealthUVCoplanarAtlas" type="button" title="Group connected faces within the join angle; up to 4096 faces. Clear paint first.">Auto atlas</button>
        <button id="meshHealthUVFaceAtlas" type="button" title="One packed island per face; up to 4096 faces. Clear paint first.">Face atlas</button>
      </div>
      <label class="boxlab-tool-session-subtitle">Auto atlas join angle <input id="meshHealthUVAtlasAngle" type="number" min="0" max="30" step="1" value="15" style="width:54px" aria-label="Auto atlas maximum edge angle in degrees">° · 0 = flat; higher angles may stretch</label>
      <div class="boxlab-tool-session-subtitle">Creates a new layout. Up to 4096 faces and 20,000 corners maximum.</div>
      <div id="meshHealthUVAvailability" class="boxlab-tool-session-subtitle" role="status" aria-live="polite" hidden></div>
    </section>
    <details class="uv-menu-group uv-menu-fold">
      <summary>Project by shape or plane</summary>
      <div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)"><button id="meshHealthUVBox" type="button">Box UVs</button><button id="meshHealthUVCylinder" type="button">Cylinder (Y)</button><button id="meshHealthUVSphere" type="button" title="Round spheres with Y-axis vertex poles; replaces native UVs">Sphere (Y)</button><button id="meshHealthUVTorus" type="button" title="Round upright Y-axis torus with regular quads; replaces native UVs">Torus (Y)</button><button id="meshHealthUVPlanarXY" type="button">Planar XY</button><button id="meshHealthUVPlanarXZ" type="button">Planar XZ</button><button id="meshHealthUVPlanarYZ" type="button">Planar YZ</button></div>
      <div class="boxlab-tool-session-subtitle">Replaces native UVs on Base meshes. Clear paint first.</div>
    </details>
    <details class="uv-menu-group uv-menu-fold">
      <summary>Refine a Facegroup</summary>
      <div class="outliner-actions"><select id="uvRefineFacegroup" aria-label="Facegroup to re-unwrap"></select><button id="uvRefineFacegroupBtn" type="button" title="Re-unwrap this group within its current UV bounds; other groups stay fixed">Re-unwrap Facegroup</button></div>
    </details>
    <details id="meshHealthUVHelp" class="uv-menu-group uv-menu-fold"><summary>Projection help</summary><div class="boxlab-tool-session-subtitle" style="line-height:1.5"><p>Auto atlas groups connected faces within the join angle. Face atlas makes one island per face, up to 4096 faces. Curved areas can stretch.</p><p>Box projects each face by its main direction. Cylinder, Sphere and Torus use a Y-axis orientation. Planar projects along its chosen plane.</p><p>UV Editor shows islands and seams and lets you edit the layout. Projection moves UV coordinates; texture images stay fixed.</p></div></details>
    <details class="uv-menu-group uv-menu-fold">
      <summary>Reset paint or UVs</summary>
      <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button id="meshHealthClearPaint" type="button">Clear paint</button><button id="meshHealthClearPaintUV" type="button">Clear paint + UVs</button></div>
      <div class="boxlab-tool-session-subtitle">Removes colour layers, images, AO, roughness and metalness paint. Undo restores.</div>
    </details>
  </details>
  <div id="meshHealthDiagnosticsTools">
  <div class="boxlab-tool-session-section">Topology</div>
  <div id="meshHealthTopology" style="display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:11px"></div>
  <div class="boxlab-tool-session-section">Findings</div>
  <div id="meshHealthFindings" style="display:flex;flex-direction:column;gap:4px;font-size:11px"></div>
  <div class="boxlab-tool-session-section">Boundary diagnostics</div>
  <div id="meshHealthBoundarySummary" class="boxlab-tool-session-subtitle"></div>
  <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
    <button id="meshHealthSelectBoundary" type="button">Select Boundary</button>
    <button id="meshHealthSelectNonManifold" type="button">Select Non-Manifold</button>
  </div>
  <div class="boxlab-tool-session-section">Normals / triangulation</div>
  <div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)">
    <button id="meshHealthUnifyWinding" type="button">Unify Winding</button>
    <button id="meshHealthFlipNormals" type="button">Flip Normals</button>
    <button id="meshHealthTriangulate" type="button">Triangulate</button>
  </div>
  <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
    <button id="meshHealthRepair" type="button">Safe Repair</button>
    <button id="meshHealthAutoClose" type="button">Auto Close</button>
  </div>
  </div>
  <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button id="meshHealthRefresh" type="button">Refresh</button><button id="meshHealthClose" class="boxlab-tool-session-primary" type="button">Close</button></div>
`;
objectTools?.appendChild(panel);
const uvMenuStyle=document.createElement('style');
uvMenuStyle.textContent=`#meshHealthUVDetails .uv-menu-group{display:grid;gap:7px;margin:7px 0;padding:9px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(255,255,255,.035)}#meshHealthUVDetails .uv-menu-group>strong{font-size:12px;letter-spacing:.03em}#meshHealthUVDetails .uv-menu-fold>summary{cursor:pointer;font-size:12px;font-weight:650;min-height:28px}#meshHealthUVDetails .uv-menu-fold:not([open]){display:block}#meshHealthUVDetails .uv-menu-group .outliner-actions{margin-top:0}#meshHealthUVDetails .uv-menu-group button{margin-top:0}`;
document.head?.append?.(uvMenuStyle);

const verdict=panel.querySelector('#meshHealthVerdict');
const summary=panel.querySelector('#meshHealthSummary');
const topology=panel.querySelector('#meshHealthTopology');
const findings=panel.querySelector('#meshHealthFindings');
const boundarySummary=panel.querySelector('#meshHealthBoundarySummary');
const refreshButton=panel.querySelector('#meshHealthRefresh');
const repairButton=panel.querySelector('#meshHealthRepair');
const autoCloseButton=panel.querySelector('#meshHealthAutoClose');
const selectBoundaryButton=panel.querySelector('#meshHealthSelectBoundary');
const selectNonManifoldButton=panel.querySelector('#meshHealthSelectNonManifold');
const unifyButton=panel.querySelector('#meshHealthUnifyWinding');
const flipNormalsButton=panel.querySelector('#meshHealthFlipNormals');
const triangulateButton=panel.querySelector('#meshHealthTriangulate');
const closeButton=panel.querySelector('#meshHealthClose');
const uvDetails=panel.querySelector('#meshHealthUVDetails');
const materialSlots=installUVMaterialSlots({
 details:uvDetails,
 blocked:()=>active&&uvOnly&&(autoUVFlow?.pending||autoUVFlow?.busy||facegroupUVFlow?.busy||panel.querySelector('[data-fguv="confirm"]')?.hidden===false)?'Apply or cancel the UV preview before editing materials.':null,
 context:()=>{const object=activeObject(),mesh=liveMesh(),signature=globalThis.__boxlabExportAs?.topologySignature;return active&&uvOnly&&currentMode()==='object'&&object?.id===objectId&&mesh&&signature&&!autoUVFlow?.pending&&!facegroupUVFlow?.busy&&panel.querySelector('[data-fguv="confirm"]')?.hidden!==false?{object,mesh,signature,selectedFaces:globalThis.__boxlabUVMode?.selectedFacesFor?.(object,mesh)||[],scene:globalThis.__boxlabBridgeState?.scene,body:globalThis.__boxlabBridgeState?.root?.children?.find(o=>o.userData?.kind==='body'),owner:globalThis.__boxlabExportAs}:null;},
 history:()=>globalThis.__boxlabObjectHistory,
 setModelReview:()=>{const previous=uvDetails.querySelector('[data-uv-review][aria-pressed="true"]')?.dataset.uvReview;visualUV?.setMode('material');return ()=>{if(previous)visualUV?.setMode(previous);};},
 pickOnModel:()=>globalThis.__boxlabUVSurfaceIslands?.open?.({materialPick:true}),
 onApplied:result=>{visualUV?.setMode('material');renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});setStatus(result.changed?'PBR material applied • Studio to inspect • Undo to restore':'Material unchanged');}
});
const uvMakeUnique=panel.querySelector('#meshHealthUVMakeUnique');
const uvApplyMirror=panel.querySelector('#meshHealthUVApplyMirror');
const uvApplySubd=panel.querySelector('#meshHealthUVApplySubd');
const uvSummary=panel.querySelector('#meshHealthUVSummary');
const uvAvailability=panel.querySelector('#meshHealthUVAvailability');
const uvPreview=panel.querySelector('#meshHealthUVPreview');
const uvNote=panel.querySelector('#meshHealthUVNote');
const uvRotate=panel.querySelector('#meshHealthUVRotate');
const uvFlipU=panel.querySelector('#meshHealthUVFlipU');
const uvFlipV=panel.querySelector('#meshHealthUVFlipV');
const uvOpen=panel.querySelector('#meshHealthUVOpen');
const uvPlanar=['XY','XZ','YZ'].map(axis=>panel.querySelector('#meshHealthUVPlanar'+axis));
const uvFaceAtlas=panel.querySelector('#meshHealthUVFaceAtlas');
const uvCoplanarAtlas=panel.querySelector('#meshHealthUVCoplanarAtlas');
const uvAtlasAngle=panel.querySelector('#meshHealthUVAtlasAngle');
const uvBox=panel.querySelector('#meshHealthUVBox');
const uvCylinder=panel.querySelector('#meshHealthUVCylinder');
const uvSphere=panel.querySelector('#meshHealthUVSphere');
const uvTorus=panel.querySelector('#meshHealthUVTorus');
const clearPaint=panel.querySelector('#meshHealthClearPaint'),clearPaintUV=panel.querySelector('#meshHealthClearPaintUV');
let active=false,last=null,lastBoundary=null,objectId=null,uvWorkspace=null,uvMesh=null,uvPayload=null,visualUV=null;

const refineGroupSelect=panel.querySelector('#uvRefineFacegroup');
const refineGroupButton=panel.querySelector('#uvRefineFacegroupBtn');
function syncRefinementGroups(mesh){
 const groups=[...new Set((mesh?.faceGroups||[]).filter(name=>typeof name==='string'&&name.trim()))];
 const previous=refineGroupSelect.value;
 refineGroupSelect.replaceChildren();
 for(const group of groups){
  const option=document.createElement('option');option.value=group;option.textContent=group;
  refineGroupSelect.appendChild(option);
 }
 if(groups.includes(previous))refineGroupSelect.value=previous;
 refineGroupSelect.disabled=!groups.length||!!islandRefinementJob;
 refineGroupButton.disabled=refineGroupSelect.disabled;
}
refineGroupButton.addEventListener('click',async()=>{
 const object=activeObject(),mesh=liveMesh();
 if(refineGroupButton.disabled||!object||!mesh)return;
 autoUVFlow?.cancel();facegroupUVFlow?.cancel();
 refineGroupButton.disabled=true;refineGroupSelect.disabled=true;
 const message=await refineUVRegion(null,{object,mesh,payload:object.glbPassthrough},refineGroupSelect.value);
 if(active&&activeObject()===object){renderReport();setStatus(message);const notice=panel.querySelector('#uvToolsNotice');notice.hidden=false;notice.textContent=message;}
});
function renderUVReport(object,mesh){
 syncRefinementGroups(mesh);
 uvMesh=mesh;uvPayload=object?.glbPassthrough;
 const linked=!!object?.sourceId;
 uvMakeUnique.hidden=!uvOnly||!linked;
 uvMakeUnique.disabled=!active||!uvOnly||!linked||!!(object?.locked||object?.kind==='reference'||autoUVFlow?.busy||facegroupUVFlow?.busy)||!manager()?.makeUnique;
 const mirrorReady=object&&Object.values(object.settings?.mirror||{}).some(Boolean)&&!mirrorBaseUVError(object,mesh,globalThis.__boxlabExportAs?.topologySignature);
 uvApplyMirror.hidden=!uvOnly||!mirrorReady;
 uvApplyMirror.disabled=!active||!uvOnly||!mirrorReady||!!(autoUVFlow?.busy||facegroupUVFlow?.busy)||!manager()?.applyMirrorForUV;
 const subdReady=object?.settings?.subd&&!subdBaseUVError(object,mesh,globalThis.__boxlabExportAs?.topologySignature);
 const combinedSubd=!!object?.settings?.subd&&Object.values(object.settings.mirror||{}).some(Boolean);
 uvApplySubd.textContent=combinedSubd?'Apply SubD + Mirror for UV':'Apply SubD for UV';
 uvApplySubd.title=combinedSubd?'Apply SubD then active Mirror axes to this Base mesh before Auto Unwrap; one Undo step':'Apply bounded SubD to this Base mesh before Auto Unwrap; one Undo step';
 uvApplySubd.hidden=!uvOnly||!subdReady;
 uvApplySubd.disabled=!active||!uvOnly||!subdReady||!!(autoUVFlow?.busy||facegroupUVFlow?.busy)||!manager()?.applySubdForUV;
 const resetReady=object&&!object.locked&&object.kind!=='reference'&&!object.sourceId&&!object.booleanRecipe&&!object.arrayRecipe&&!object.curveProfile&&!object.materials&&!object.textures&&(!object.glbPassthrough||object.glbPassthrough.source==='boxlab')&&!!globalThis.__boxlabObjectHistory?.capture&&!!globalThis.__boxlabObjectHistory?.checkpointSnapshot;
 const hasPaint=!!(object?.colourPaint||object?.roughnessPaint||object?.metalnessPaint||object?.opacityPaint);
 clearPaint.disabled=!resetReady||!hasPaint;clearPaintUV.disabled=!resetReady||!hasPaint&&!object?.glbPassthrough;
 const nativeReady=object&&!object.locked&&object.kind!=='reference'&&!object.sourceId&&!object.booleanRecipe&&!object.arrayRecipe&&!object.curveProfile&&!object.materials&&!object.textures&&!object.settings?.subd&&!Object.values(object.settings?.mirror||{}).some(Boolean)&&(!object.glbPassthrough||object.glbPassthrough.source==='boxlab')&&!!globalThis.__boxlabObjectHistory?.capture&&!!globalThis.__boxlabObjectHistory?.checkpointSnapshot;
 for(const button of uvPlanar)button.disabled=!nativeReady;uvBox.disabled=uvCylinder.disabled=uvSphere.disabled=!nativeReady;uvTorus.disabled=!nativeReady;uvFaceAtlas.disabled=!nativeReady||hasPaint;uvCoplanarAtlas.disabled=!nativeReady||hasPaint;uvAtlasAngle.disabled=!nativeReady||hasPaint;
 const autoError=hasPaint?paintMigrationError(object,mesh,globalThis.__boxlabExportAs?.topologySignature):['glb','nomad'].includes(object?.glbPassthrough?.source)&&object.glbPassthrough.images?.length?embeddedMigrationError(object,mesh,globalThis.__boxlabExportAs?.topologySignature):autoUnwrapTargetError(object,mesh,globalThis.__boxlabExportAs?.topologySignature);
 const availability=uvIslandAvailability(object,!!nativeReady,hasPaint,autoError);
 uvAvailability.hidden=!availability;uvAvailability.textContent=availability||'';
 const report=inspectImportedUV(mesh,object?.glbPassthrough,globalThis.__boxlabExportAs?.topologySignature);
 const messages={absent:autoError===null?'No UV channel on this mesh. Use Auto Unwrap below to create UV islands.':'No UV channel on this mesh. Plain Base meshes can create planar UVs.',stale:'Stored UVs no longer match the current topology.',invalid:'Stored UV channel is incomplete or invalid.',unavailable:'UV inspection is not ready. Try Refresh.'};
 uvSummary.textContent=report.state==='ready'?`${report.mappedFaces} / ${report.faces} faces have UVs · ${report.islandCount} island${report.islandCount===1?'':'s'} · ${report.seamEdges} seam edge${report.seamEdges===1?'':'s'}${report.nonManifoldEdges?` · ${report.nonManifoldEdges} ambiguous edge${report.nonManifoldEdges===1?'':'s'}`:''}${report.missingFaces?` · ${report.missingFaces} missing`:''}${report.outsideCorners?` · ${report.outsideCorners} corners outside tile 0–1`:''}`:messages[report.state];
 uvPreview.hidden=report.state!=='ready';
 uvOpen.disabled=report.state!=='ready';panel.querySelector('#meshHealthUVSurfaceIslands').disabled=!uvOnly||report.state!=='ready'||report.mappedFaces!==report.faces;
 uvRotate.disabled=report.state!=='ready'||report.missingFaces>0||report.mappedFaces!==report.faces||!object||object.locked||object.kind==='reference'||!!(object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)||object.glbPassthrough?.version!==1||!['glb','boxlab'].includes(object.glbPassthrough?.source)||!globalThis.__boxlabObjectHistory?.capture||!globalThis.__boxlabObjectHistory?.checkpointSnapshot;
 uvFlipU.disabled=uvFlipV.disabled=uvRotate.disabled;
 uvNote.textContent=report.state==='ready'?`${object?.glbPassthrough?.source==='boxlab'?'BoxLab native':'Imported base'} UVs · island colours · orange = seams · grey square = tile 0–1${report.nonManifoldEdges?' · ambiguous edges do not join islands':''}${report.previewFaces.length<report.mappedFaces?` · preview shows ${report.previewFaces.length} of ${report.mappedFaces} mapped faces`:''}`:report.state==='stale'?'Stored data is retained; this preview is hidden.':'Read-only inspection of imported UVs.';
 materialSlots.refresh();
 uvWorkspace?.setReport(report,`${object?.name||'UVs'} · ${uvSummary.textContent}`);
 visualUV?.refresh(true);
 return report;
}
let uvMenuEntryLook=null,islandRefinementJob=null;
const renderLook=()=>document.querySelector('#viewportRenderLooks button[data-render].active')?.dataset.render;
function showUVChecker(){
 if(visualUV&&uvOnly)return;
 document.querySelector('#viewportRenderLooks [data-render="uvchecker"]')?.click();
}
function returnFromUVEditor(){
 if(!uvOnly||!active||currentMode()!=='object'||activeObject()?.id!==objectId||!uvWorkspace?.active){close();return;}
 const session=toolSession();
 if(!session?.isActive?.(sessionId())){close();return;}
 uvWorkspace.close();panel.hidden=false;
 if(!session.resumeSurface?.(sessionId())){close();return;}
 renderReport();
}
function openUVEditor(){
 if(autoUVFlow?.pending)autoUVFlow.cancel();if(facegroupUVFlow?.busy)facegroupUVFlow.cancel();
 globalThis.__boxlabUVSurfaceIslands?.close?.();
 globalThis.__boxlabUVSurfaceSeams?.close?.();
 const object=activeObject();if(!active||currentMode()!=='object'||!object||object.id!==objectId||uvWorkspace?.active)return false;
 uvWorkspace??=createUVWorkspace({canvas:uvPreview,note:uvNote,controls:uvRotate.parentElement,onDone:returnFromUVEditor,onTransform:transformUVs,onRelax:(settings,expected)=>relaxUVs(settings,expected),getTransformContext:()=>({object:activeObject(),mesh:liveMesh(),payload:uvPayload}),canEdit:()=>!uvRotate.disabled,onHistory:action=>{
  document.querySelector(action==='redo'?'#redoBtn':'#undoBtn')?.click();
  queueMicrotask(()=>{if(active)renderReport();});
 }});
 if(!uvWorkspace)return false;
 renderReport();if(!uvWorkspace.open())return false;
 panel.hidden=true;toolSession()?.suspendSurface?.(sessionId());return true;
}
uvOpen.addEventListener('click',openUVEditor);
uvDetails.addEventListener('toggle',()=>{if(active&&uvDetails.open)renderUVReport(activeObject(),liveMesh());});
uvMakeUnique.addEventListener('click',()=>{
 const object=activeObject(),m=manager();
 if(uvMakeUnique.disabled||!active||!uvOnly||currentMode()!=='object'||object?.id!==objectId||!object.sourceId)return;
 autoUVFlow?.cancel();facegroupUVFlow?.cancel();
 if(!m.makeUnique()||activeObject()?.id!==objectId||activeObject()?.sourceId){setStatus('Make Unique for UV could not prepare this linked object');return;}
 renderReport();setStatus('Linked object made unique · preview Auto Unwrap next · Undo restores the link');
});
uvApplyMirror.addEventListener('click',()=>{
 const object=activeObject(),m=manager();
 if(uvApplyMirror.disabled||!active||!uvOnly||currentMode()!=='object'||object?.id!==objectId)return;
 autoUVFlow?.cancel();facegroupUVFlow?.cancel();
 const result=m.applyMirrorForUV();renderReport();
 setStatus(result?.ok?'Mirror applied to Base mesh · preview Auto Unwrap next · Undo restores Mirror':`Apply Mirror for UV • ${result?.reason||'could not prepare mesh'}`);
});
uvApplySubd.addEventListener('click',()=>{
 const object=activeObject(),m=manager();
 if(uvApplySubd.disabled||!active||!uvOnly||currentMode()!=='object'||object?.id!==objectId)return;
 const combined=Object.values(object.settings?.mirror||{}).some(Boolean);
 autoUVFlow?.cancel();facegroupUVFlow?.cancel();
 const result=m.applySubdForUV();renderReport();
 setStatus(result?.ok?`${combined?'SubD + Mirror':'SubD'} applied to Base mesh · preview Auto Unwrap next · Undo restores ${combined?'both modifiers':'SubD'}`:`Apply SubD for UV • ${result?.reason||'could not prepare mesh'}`);
});
function resetPaint(clearUVs=false){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=clearNativePaint(object,mesh,globalThis.__boxlabObjectHistory,clearUVs);
 if(result.ok&&result.changed){
  manager()?.saveActive?.();
  globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});
 }
 renderReport();setStatus(result.ok?result.changed?(clearUVs?'Paint + UVs cleared • choose a UV projection, then Paint • Undo to restore':'Paint cleared • UVs kept • open Paint to start again • Undo to restore'):'Nothing to clear':`Paint reset • ${result.reason}`);
 return result.ok;
}
clearPaint.addEventListener('click',()=>resetPaint());
clearPaintUV.addEventListener('click',()=>resetPaint(true));
function projectUVs(plane){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createPlanarUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,plane);
 renderReport();setStatus(result.ok?result.changed?'Planar UVs created • Undo to restore':'Planar UVs • no change needed':`Planar UVs • ${result.reason}`);
 return result.ok;
}
uvPlanar.forEach((button,i)=>button.addEventListener('click',()=>projectUVs(['xy','xz','yz'][i])));
function boxUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createBoxUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory);
 renderReport();setStatus(result.ok?result.changed?'Box UVs created • Undo to restore':'Box UVs • no change needed':`Box UVs • ${result.reason}`);
 return result.ok;
}
uvBox.addEventListener('click',boxUVs);
function faceAtlasUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createFaceAtlasUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,globalThis.__boxlabExportAs);
 renderReport();setStatus(result.ok?result.changed?'Face atlas created • one island per face • Undo to restore':'Face atlas • no change needed':`Face atlas • ${result.reason}`);
 return result.ok;
}
uvFaceAtlas.addEventListener('click',faceAtlasUVs);
function coplanarAtlasUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createCoplanarAtlasUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,globalThis.__boxlabExportAs,uvAtlasAngle.value.trim()===''?NaN:Number(uvAtlasAngle.value));
 renderReport();setStatus(result.ok?result.changed?'Auto atlas created • connected faces grouped by angle • Undo to restore':'Auto atlas • no change needed':`Auto atlas • ${result.reason}`);
 return result.ok;
}
uvCoplanarAtlas.addEventListener('click',coplanarAtlasUVs);

function cylinderUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createCylinderUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory);
 renderReport();setStatus(result.ok?result.changed?'Cylinder UVs created • Undo to restore':'Cylinder UVs • no change needed':`Cylinder UVs • ${result.reason}`);
 return result.ok;
}
uvCylinder.addEventListener('click',cylinderUVs);
function sphereUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createSphereUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory);
 renderReport();setStatus(result.ok?result.changed?'Sphere UVs created • Undo to restore':'Sphere UVs • no change needed':`Sphere UVs • ${result.reason}`);
 return result.ok;
}
uvSphere.addEventListener('click',sphereUVs);
function torusUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const result=createTorusUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory);
 renderReport();setStatus(result.ok?result.changed?'Torus UVs created • Undo to restore':'Torus UVs • no change needed':`Torus UVs • ${result.reason}`);
 return result.ok;
}
uvTorus.addEventListener('click',torusUVs);
function rotateUVs(){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const scope=typeof uvWorkspace!=='undefined'&&uvWorkspace?.active&&Number.isInteger(uvWorkspace.selectedIsland)?{island:uvWorkspace.selectedIsland,payload:uvPayload}:undefined;
 const result=rotateImportedUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,scope);
 renderReport();
 if(result.selectedFaces)uvWorkspace?.retainSelection(result.selectedFaces);
 setStatus(result.ok?result.changed?'UVs rotated 90° • Undo to restore':'UV rotation • no change needed':`UV rotation • ${result.reason}`);
 return result.ok;
}
uvRotate.addEventListener('click',rotateUVs);
function flipUVs(axis){
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh)return false;
 const scope=typeof uvWorkspace!=='undefined'&&uvWorkspace?.active&&Number.isInteger(uvWorkspace.selectedIsland)?{island:uvWorkspace.selectedIsland,payload:uvPayload}:undefined;
 const result=flipImportedUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,axis,scope);
 renderReport();
 if(result.selectedFaces)uvWorkspace?.retainSelection(result.selectedFaces);
 setStatus(result.ok?result.changed?`UVs flipped ${axis.toUpperCase()} • Undo to restore`:'UV flip • no change needed':`UV flip • ${result.reason}`);
 return result.ok;
}
uvFlipU.addEventListener('click',()=>flipUVs('u'));
uvFlipV.addEventListener('click',()=>flipUVs('v'));

async function refineUVRegion(island,expected,group=null){
 const object=activeObject(),mesh=liveMesh(),payload=object?.glbPassthrough,owner=globalThis.__boxlabExportAs;
 if(islandRefinementJob)return 'UV refinement is already running';
 const groupMode=group!==null,mergeMode=Array.isArray(island);
 const label=groupMode?'Facegroup':mergeMode?'Islands':'Island';
 const selectedKey=mergeMode?JSON.stringify(island):null;
 const current=()=>active&&currentMode()==='object'&&object?.id===objectId&&activeObject()===object&&liveMesh()===mesh&&object?.glbPassthrough===payload&&(groupMode?uvOnly&&!uvWorkspace?.active&&refineGroupSelect.value===group:uvWorkspace?.active&&(mergeMode?JSON.stringify(uvWorkspace.refinementIslands)===selectedKey:uvWorkspace.selectedIsland===island));
 if(!current()||expected?.object!==object||expected?.mesh!==mesh||expected?.payload!==payload)return `Select the ${label.toLowerCase()} again`;
 const reason=autoUnwrapTargetError(object,mesh,owner?.topologySignature);
 if(reason)return reason;
 if(groupMode&&!refinementSource(mesh,payload,owner)){
  const ready=await autoUVFlow.previewGuided();
  return ready?'Guided UV preview for all groups · Apply UVs to create the starting layout':'Review the Guided Unwrap message above';
 }
 const marks=[...seamMarks(object,mesh).values()],marksKey=JSON.stringify(marks);
 const fingerprint=autoUVFingerprint(mesh),original=JSON.stringify(payload);
 let job;
 try{
  const plan=groupMode?prepareFacegroupRefinement(mesh,payload,group,owner,marks):mergeMode?prepareIslandsRefinement(mesh,payload,island,owner,marks):prepareIslandRefinement(mesh,payload,island,owner,marks);
  const settings=uvDetails.querySelector('[data-autouv="rotate"]');
  plan.patch.packing={rotate:settings?.checked!==false};
  job=startAutoUnwrapJob(plan.patch);islandRefinementJob=job;
  const candidate=await job.promise;
  if(islandRefinementJob!==job||!current()||fingerprint!==autoUVFingerprint(mesh)||original!==JSON.stringify(payload)||marksKey!==JSON.stringify([...seamMarks(object,mesh).values()]))return `${label} changed; re-unwrap it again`;
  const layout=fitRefinedIsland(plan,payload.uvCorners,candidate);
  const result=commitAutoUnwrapUV(object,mesh,owner.topologySignature,globalThis.__boxlabObjectHistory,layout);
  if(!result.ok)return result.reason;
  manager()?.saveActive?.();
  if(groupMode&&result.changed)showUVChecker();
  renderReport();if(!groupMode)uvWorkspace.retainSelection(plan.faces);
  return result.changed?`${label} re-unwrapped${mergeMode?' · '+candidate.chartCount+' resulting patches':''}${plan.markedCount?' · '+plan.markedCount+' marked seams':''} · Undo to restore`:`${label} unchanged`;
 }catch(error){return error.message;}
 finally{if(islandRefinementJob===job)islandRefinementJob=null;}
}
function relaxUVs(settings,expected){
 const object=activeObject(),mesh=liveMesh(),island=uvWorkspace?.selectedIsland;
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh||!uvWorkspace?.active||!Number.isInteger(island)||!expected||expected.object!==object||expected.mesh!==mesh||expected.payload!==uvPayload||expected.payload!==object.glbPassthrough)return {reason:'Select the UV island again.'};
 const result=relaxNativeUVIsland(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,{island,payload:uvPayload},settings);
 if(result.ok&&result.changed){
  renderReport();uvWorkspace.retainSelection(result.selectedFaces);
  setStatus('UV island relaxed • Undo to restore');
 }
 return result;
}
function transformUVs(kind,a,b,expected){
 if(kind==='refine'||kind==='merge')return refineUVRegion(a,expected);
 const object=activeObject(),mesh=liveMesh();
 if(!active||currentMode()!=='object'||!object||object.id!==objectId||!mesh||!uvWorkspace?.active||(!['pack','density'].includes(kind)&&!Number.isInteger(uvWorkspace.selectedIsland)))return false;
 if(expected&&(expected.object!==object||expected.mesh!==mesh||expected.payload!==uvPayload||expected.payload!==object.glbPassthrough))return false;
 const scope={island:uvWorkspace.selectedIsland,payload:uvPayload};
 const result=kind==='density'?equalizeImportedUVDensity(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,scope):kind==='pack'?packImportedUVIslands(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,scope,typeof a==='object'&&a? a:{mapSize:a,gutter:b}):kind==='move'?moveImportedUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,a,b,scope):kind==='scale'?scaleImportedUV(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,a,scope):kind==='rotate'?rotateImportedUVByAngle(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,a,scope):kind==='fit'?fitImportedUVToTile(object,mesh,globalThis.__boxlabExportAs?.topologySignature,globalThis.__boxlabObjectHistory,scope):{ok:false,reason:'Choose Move, Scale, Rotate, Fit to tile, Pack all or Equalize density'};
 renderReport();if(result.selectedFaces)uvWorkspace.retainSelection(result.selectedFaces);
 setStatus(result.ok?result.changed?`${['pack','density'].includes(kind)?'UV islands':'UV island'} ${kind==='density'?'density equalized':kind==='pack'?'packed':kind==='move'?'moved':kind==='rotate'?'rotated':kind==='fit'?'fitted to tile':'scaled'} • Undo to restore`:'UV transform • no change needed':`UV transform • ${result.reason}`);
 return result.ok;
}

function manager(){return globalThis.__boxlabObjectManager;}
function toolSession(){return globalThis.__boxlabToolSession;}
function currentMode(){return document.querySelector('#selectionModes button.active')?.dataset?.mode||'face';}
function activeObject(){const m=manager();return m?.objects?.find(o=>o.id===m.activeId)||null;}
function liveMesh(){return globalThis.__boxlabBridgeState?.mesh||null;}
function setStatus(text){if(status)status.textContent=text;}
function addMetric(label,value){
  const a=document.createElement('span'),b=document.createElement('strong');
  a.textContent=label;b.textContent=String(value);
  topology.append(a,b);
}
function addFinding(kind,item){
  const row=document.createElement('div');
  row.dataset.healthKind=kind;
  row.textContent=`${kind==='issue'?'⚠':'•'} ${item.label}: ${item.count}`;
  findings.append(row);
}
function renderReport(){
  const object=activeObject(),mesh=liveMesh();
  if(!active||!object||object.id!==objectId||!mesh)return false;
  manager()?.saveActive?.();
  if(uvOnly){renderUVReport(object,mesh);setStatus(`Materials · ${object.name} · ${uvSummary.textContent}`);return true;}
  last=analyzeMeshHealth(mesh);
  verdict.textContent=last.label;
  verdict.dataset.healthState=last.state;
  summary.textContent=`${object.name} · ${last.vertices} verts · ${last.faces} faces · ${last.edges} edges`;
  renderUVReport(object,mesh);
  topology.replaceChildren();
  addMetric('Triangles',last.triangles);addMetric('Quads',last.quads);addMetric('Ngons',last.ngons);
  addMetric('Boundary edges',last.boundaryEdges);addMetric('Non-manifold edges',last.nonManifoldEdges);
  addMetric('Orphan vertices',last.orphanVertices);
  findings.replaceChildren();
  for(const item of last.issues)addFinding('issue',item);
  for(const item of last.warnings)addFinding('warning',item);
  const repairable=Number(last.duplicateFaces||0)+Number(last.zeroAreaFaces||0)+Number(last.orphanVertices||0);
  if(repairButton)repairButton.disabled=!repairable;
  const boundary=last.state==='open-clean'?simpleBoundaryLoops(mesh):null;
  if(autoCloseButton)autoCloseButton.disabled=!(last.state==='open-clean'&&boundary?.ok&&boundary.loops?.length);
  lastBoundary=boundaryDiagnostics(mesh);
  if(boundarySummary){
    const parts=[];
    if(lastBoundary.boundaryEdges)parts.push(`${lastBoundary.components.length} group${lastBoundary.components.length===1?'':'s'} · ${lastBoundary.loops} loop${lastBoundary.loops===1?'':'s'} · ${lastBoundary.chains} chain${lastBoundary.chains===1?'':'s'} · ${lastBoundary.branched} branched`);
    if(lastBoundary.nonManifoldEdges)parts.push(`${lastBoundary.nonManifoldEdges} non-manifold edge${lastBoundary.nonManifoldEdges===1?'':'s'}`);
    boundarySummary.textContent=parts.length?parts.join(' · '):'No boundary or non-manifold edge diagnostics';
  }
  if(selectBoundaryButton)selectBoundaryButton.disabled=!lastBoundary.boundaryEdgeIndices.length;
  if(selectNonManifoldButton)selectNonManifoldButton.disabled=!lastBoundary.nonManifoldEdgeIndices.length;
  if(unifyButton)unifyButton.disabled=!last.inconsistentWindingEdges;
  if(flipNormalsButton)flipNormalsButton.disabled=!last.faces;
  if(triangulateButton)triangulateButton.disabled=!(last.quads||last.ngons);
  if(!last.issues.length&&!last.warnings.length){
    const row=document.createElement('div');row.textContent='✓ No topology findings';findings.append(row);
  }
  setStatus(`Mesh Health • ${object.name} • ${last.label} • ${last.boundaryEdges} boundary • ${last.nonManifoldEdges} non-manifold`);
  return true;
}
function repair(){
  const object=activeObject(),mesh=liveMesh(),history=globalThis.__boxlabObjectHistory;
  if(!active||!object||object.id!==objectId||!mesh)return false;
  const beforeScene=history?.capture?.()||null;
  const result=safeRepairMesh(mesh);
  if(!result.ok){
    setStatus(result.reason==='safe-repair-validation-refused'?'Mesh Health • Safe Repair refused by topology guard':'Mesh Health • Safe Repair failed');
    return false;
  }
  if(!result.changed){
    setStatus('Mesh Health • no safe automatic repairs available');
    renderReport();
    return false;
  }
  manager()?.saveActive?.();
  if(beforeScene)history?.checkpointSnapshot?.(beforeScene);
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  window.dispatchEvent(new CustomEvent('boxlab-mesh-health-repair',{detail:result}));
  renderReport();
  const parts=[];
  if(result.duplicatesRemoved)parts.push(`${result.duplicatesRemoved} duplicate face${result.duplicatesRemoved===1?'':'s'} removed`);
  if(result.zeroAreaRemoved)parts.push(`${result.zeroAreaRemoved} zero-area face${result.zeroAreaRemoved===1?'':'s'} removed`);
  if(result.orphanVerticesRemoved)parts.push(`${result.orphanVerticesRemoved} orphan vert${result.orphanVerticesRemoved===1?'ex':'ices'} removed`);
  setStatus(`Mesh Health • Safe Repair • ${parts.join(' • ')}`);
  return true;
}
function autoClose(){
  const object=activeObject(),mesh=liveMesh(),history=globalThis.__boxlabObjectHistory;
  if(!active||!object||object.id!==objectId||!mesh)return false;
  const beforeScene=history?.capture?.()||null;
  const result=autoCloseSimpleHoles(mesh);
  if(!result.ok){
    setStatus(result.reason==='branched-boundary'?'Mesh Health • Auto Close refused • boundary branches':'Mesh Health • Auto Close refused • repair manually');
    renderReport();
    return false;
  }
  if(!result.changed){
    setStatus(result.reason==='already-closed'?'Mesh Health • already watertight':'Mesh Health • no closable boundary loops');
    renderReport();
    return false;
  }
  manager()?.saveActive?.();
  if(beforeScene)history?.checkpointSnapshot?.(beforeScene);
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  window.dispatchEvent(new CustomEvent('boxlab-mesh-auto-close',{detail:result}));
  renderReport();
  setStatus(`Mesh Health • Auto Close • ${result.holesClosed} hole${result.holesClosed===1?'':'s'} capped • WATERTIGHT`);
  return true;
}
function handoffEdges(indices,label){
  const bridge=globalThis.__boxlabSelectionBridge;
  const unique=[...new Set(indices||[])].filter(Number.isInteger);
  if(!unique.length)return false;
  active=false;objectId=null;panel.hidden=true;toolSession()?.end?.('mesh-health');
  const edgeMode=document.querySelector('#selectionModes button[data-mode="edge"]');
  edgeMode?.click();
  setTimeout(()=>{
    const ok=!!bridge?.set?.('edge',unique);
    document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
    setStatus(ok?`Mesh Health • ${label} selected • ${unique.length} edge${unique.length===1?'':'s'}`:'Mesh Health • diagnostic selection handoff failed');
  },0);
  return true;
}
function selectBoundary(){return handoffEdges(lastBoundary?.boundaryEdgeIndices,'boundary');}
function selectNonManifold(){return handoffEdges(lastBoundary?.nonManifoldEdgeIndices,'non-manifold');}
function commitTopologyAction(action,label){
  const object=activeObject(),mesh=liveMesh(),history=globalThis.__boxlabObjectHistory;
  if(!active||!object||object.id!==objectId||!mesh)return false;
  const beforeScene=history?.capture?.()||null;
  const result=action(mesh);
  if(!result?.ok){setStatus(`Mesh Health • ${label} refused • ${result?.reason||'validation'}`);renderReport();return false;}
  if(!result.changed){setStatus(`Mesh Health • ${label} • no change needed`);renderReport();return false;}
  manager()?.saveActive?.();
  if(beforeScene)history?.checkpointSnapshot?.(beforeScene);
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  renderReport();
  setStatus(`Mesh Health • ${label} applied`);
  return true;
}
function unifyWinding(){return commitTopologyAction(unifyFaceWinding,'Unify Winding');}
function flipNormals(){return commitTopologyAction(flipAllFaces,'Flip Normals');}
function triangulate(){return commitTopologyAction(triangulateMesh,'Triangulate');}
function close(){
  materialSlots.close();
  globalThis.__boxlabUVSurfaceIslands?.close?.();globalThis.__boxlabUVSurfaceSeams?.close?.();
  if(!active)return;
  const previous=uvMenuEntryLook;
  uvMenuEntryLook=null;
  islandRefinementJob?.cancel();islandRefinementJob=null;
  autoUVFlow?.cancel();active=false;visualUV?.close();objectId=null;uvWorkspace?.close();panel.hidden=true;toolSession()?.end?.(sessionId());
  if(previous&&previous!==renderLook())document.querySelector(`#viewportRenderLooks button[data-render="${previous}"]`)?.click();
  setStatus(uvOnly?'Materials closed':'Mesh Health closed • no geometry changed');
}
function launch({uvOnly:showUV=false}={}){
  const object=activeObject(),mesh=liveMesh();
  if(currentMode()!=='object'||!object||!mesh)return;
  if(active)close();
  const nextNotice=panel.querySelector('[data-uv-next-status]');if(nextNotice)nextNotice.textContent='';
  const reminder=panel.querySelector('#uvToolsNotice');if(reminder){reminder.hidden=true;reminder.textContent='';}
  uvOnly=showUV;
  uvMenuEntryLook=showUV?renderLook():null;
  panel.querySelector('#meshHealthTitle').textContent=uvOnly?'Materials':'Mesh Health';
  panel.querySelector('#meshHealthSubtitle').textContent=uvOnly?'UV · PBR · Paint':'Inspect · safe repair';
  panel.querySelector('#meshHealthDiagnosticsSummary').hidden=uvOnly;
  panel.querySelector('#meshHealthDiagnosticsTools').hidden=uvOnly;
  uvDetails.hidden=!uvOnly;uvDetails.open=uvOnly;
  uvWorkspace?.close();objectId=object.id;active=true;panel.hidden=false;
  toolSession()?.begin?.({id:sessionId(),title:uvOnly?'Materials':'Mesh Health',node:panel,subtitle:uvOnly?'UV · PBR · Paint':'Inspect · safe repair'});
  renderReport();if(uvOnly)visualUV?.start();
}
launchButton?.addEventListener('click',launch);
uvLaunchButton?.addEventListener('click',()=>launch({uvOnly:true}));
refreshButton?.addEventListener('click',renderReport);
repairButton?.addEventListener('click',repair);
autoCloseButton?.addEventListener('click',autoClose);
selectBoundaryButton?.addEventListener('click',selectBoundary);
selectNonManifoldButton?.addEventListener('click',selectNonManifold);
unifyButton?.addEventListener('click',unifyWinding);
flipNormalsButton?.addEventListener('click',flipNormals);
triangulateButton?.addEventListener('click',triangulate);
closeButton?.addEventListener('click',close);
window.addEventListener('boxlab-bridge-state',()=>{
  if(!active)return;
  const object=activeObject();
  if(currentMode()!=='object'||!object||object.id!==objectId)close();
  else if(uvOnly||uvWorkspace?.active)queueMicrotask(()=>{if(active&&(liveMesh()!==uvMesh||activeObject()?.glbPassthrough!==uvPayload))renderReport();});
});
document.querySelector('#resetBtn')?.addEventListener('click',()=>{if(active)close();});
document.querySelectorAll('#selectionModes button').forEach(button=>button.addEventListener('click',()=>{if(active&&currentMode()!=='object')close();}));

globalThis.__boxlabMeshHealth={version:VERSION,analyze:analyzeMeshHealth,repair,autoClose,selectBoundary,selectNonManifold,unifyWinding,flipNormals,triangulate,get active(){return active;},get last(){return last;},get boundary(){return lastBoundary;},refresh:renderReport,close};

const uvNotice=panel.querySelector('#uvToolsNotice');
globalThis.__boxlabUVTools={
 getMarkedEdges:(object=activeObject(),mesh=liveMesh())=>object&&mesh?[...seamMarks(object,mesh).values()]:[],
 exportSeamGuides(objects){
  const out=[];
  for(const object of objects||[]){
   const mesh=object.mesh,saved=markedUVSeams.get(object);
   if(!mesh||!saved?.edges.size||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)continue;
   const topology=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`;
   if(saved.key!==topology)continue;
   const shared=new Set(mesh.edges().filter(e=>e.faces.length===2).map(e=>e.a<e.b?`${e.a}:${e.b}`:`${e.b}:${e.a}`));
   const edges=[...saved.edges].filter(([k])=>shared.has(k)).map(([,pair])=>[...pair]);
   if(edges.length)out.push({objectId:object.id,topology,edges});
  }
  return out;
 },
 importSeamGuides(entries,objects){
  // File codec validates all entries before a scene is replaced.
  for(const object of objects||[])markedUVSeams.delete(object);
  const byId=new Map((objects||[]).map(o=>[o.id,o]));
  for(const entry of entries||[]){
   const object=byId.get(entry.objectId);if(!object?.mesh)continue;
   const key=`${object.mesh.vertices.length}:${JSON.stringify(object.mesh.faces)}`;
   if(key!==entry.topology)continue;
   markedUVSeams.set(object,{key,edges:new Map(entry.edges.map(([a,b])=>[a<b?`${a}:${b}`:`${b}:${a}`,[a,b]]))});
  }
 },
 open({notice=''}={}){
  launch({uvOnly:true});if(!active||!uvOnly)return false;
  const count=seamMarks(activeObject(),liveMesh()).size;
  uvNotice.textContent=notice||(count?`${count} marked UV seams`:'');uvNotice.hidden=!uvNotice.textContent;if(notice)uvNotice.scrollIntoView?.({block:'nearest',inline:'nearest'});return true;
 },close,get busy(){return facegroupUVFlow.busy||autoUVFlow.busy;},get active(){return active&&uvOnly;}
};
const facegroupUVFlow=installFacegroupUVWorkflow({document,host:uvDetails,notice:uvNotice,say:text=>{setStatus(text);materialSlots.refresh();},beforePreview:()=>{globalThis.__boxlabUVSurfaceSeams?.close?.();globalThis.__boxlabUVSurfaceIslands?.close?.();islandRefinementJob?.cancel();islandRefinementJob=null;autoUVFlow?.cancel();},
 getContext:()=>{
  if(!active||!uvOnly||uvWorkspace?.active||currentMode()!=='object'||activeObject()?.id!==objectId)return null;
  let body;const scene=globalThis.__boxlabBridgeState?.scene;scene?.traverse(o=>{if(o.userData?.kind==='body')body=o;});
  return {object:activeObject(),mesh:liveMesh(),scene,body,owner:globalThis.__boxlabExportAs,history:globalThis.__boxlabObjectHistory};
 },onCommit:()=>{
  manager()?.saveActive?.();
  showUVChecker();
  renderReport();
 }
});

const autoUVFlow=installAutoUnwrapWorkflow({document,host:uvDetails,notice:uvNotice,say:text=>{setStatus(text);materialSlots.refresh();},compact:true,onPreview:candidate=>{const shown=visualUV?.setCandidate(candidate)||false;materialSlots.refresh();return shown;},beforeStart:({keepSeams=false}={})=>{globalThis.__boxlabUVSurfaceIslands?.close?.();if(!keepSeams)globalThis.__boxlabUVSurfaceSeams?.close?.();islandRefinementJob?.cancel();islandRefinementJob=null;facegroupUVFlow.cancel();},
 getMarkedEdges:(object,mesh)=>[...seamMarks(object,mesh).values()],
 getContext:()=>{
  if(!active||!uvOnly||uvWorkspace?.active||currentMode()!=='object'||activeObject()?.id!==objectId)return null;
  let body;const scene=globalThis.__boxlabBridgeState?.scene;scene?.traverse(o=>{if(o.userData?.kind==='body')body=o;});
  return {object:activeObject(),mesh:liveMesh(),scene,body,owner:globalThis.__boxlabExportAs,history:globalThis.__boxlabObjectHistory};
 },onCommit:result=>{manager()?.saveActive?.();if(result?.painted)globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});else showUVChecker();renderReport();}
});

// Optional direct-on-model view shares the native UV transform and history owner.
globalThis.__boxlabUVSurfaceIslands=installUVSurfaceIslands({
 details:uvDetails,launch:panel.querySelector('#meshHealthUVSurfaceIslands'),
 beforeOpen:()=>{
  // As with the 2D editor, the island editor uses committed UVs only.
  // Cancel before getContext's pending-work guard; keep marked seam guides.
  const pending=autoUVFlow.pending;
  if(pending)autoUVFlow.cancel();
  if(facegroupUVFlow.busy)facegroupUVFlow.cancel();
  return pending?'Unapplied whole-mesh preview discarded · editing current UVs; seam guides retained.':null;
 },
 getContext:()=>{
  const object=activeObject(),mesh=liveMesh(),b=globalThis.__boxlabBridgeState;
  if(!active||!uvOnly||uvWorkspace?.active||currentMode()!=='object'||object?.id!==objectId||facegroupUVFlow.busy||autoUVFlow.pending||!b?.scene||!b?.camera||!mesh)return null;
  return {object,mesh,payload:object.glbPassthrough,root:b.root,scene:b.scene,camera:b.camera,controls:b.controls,canvas:document.querySelector('#viewport'),owner:globalThis.__boxlabExportAs};
 },
 commit:(op,island,context)=>{
  const object=activeObject(),mesh=liveMesh(),signature=globalThis.__boxlabExportAs?.topologySignature;
  if(!active||!uvOnly||object!==context.object||mesh!==context.mesh||object.glbPassthrough!==context.payload)return {ok:false,reason:'Object changed; select the island again.'};
  const report=inspectImportedUV(mesh,context.payload,signature),blocked=surfaceIslandEditBlock(object,mesh,report);
  if(blocked)return {ok:false,reason:blocked};
  const history=globalThis.__boxlabObjectHistory,scope={island,payload:context.payload};
  const result=op.kind==='move'?moveImportedUV(object,mesh,signature,history,op.u,op.v,scope):op.kind==='scale'?scaleImportedUV(object,mesh,signature,history,op.factor,scope):rotateImportedUVByAngle(object,mesh,signature,history,op.degrees,scope);
  if(result.ok&&result.changed){renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
  return result;
 },
 edgeUV:(kind,pairs,context,expected=null)=>{
  const object=activeObject(),mesh=liveMesh(),signature=globalThis.__boxlabExportAs?.topologySignature;
  if(!active||!uvOnly||object!==context.object||mesh!==context.mesh||object.glbPassthrough!==context.payload)return {ok:false,reason:'Object changed; draw the edges again.'};
  const report=inspectImportedUV(mesh,context.payload,signature),blocked=surfaceIslandEditBlock(object,mesh,report);
  if(blocked)return {ok:false,reason:blocked};
  // Run the original operation on a private object first. No scene history,
  // mesh geometry or authored resource is changed by a candidate.
  const draft={...object},prepare={capture:()=>({}),checkpointSnapshot:()=>true};
  const run=(target,history)=>kind==='cut'?cutNativeUVEdges(target,mesh,signature,history,pairs):kind==='stitch'&&pairs.length===1?stitchNativeUVEdge(target,mesh,signature,history,pairs[0]):{ok:false,reason:'Select one shared seam to stitch.'};
  const candidate=run(draft,prepare);
  if(!candidate.ok||!candidate.changed)return candidate;
  if(!expected)return {...candidate,payload:draft.glbPassthrough};
  if(JSON.stringify(expected)!==JSON.stringify(draft.glbPassthrough))return {ok:false,reason:'UV candidate changed; draw the edges again.'};
  const result=run(object,globalThis.__boxlabObjectHistory);
  if(result.ok&&result.changed){manager()?.saveActive?.();renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
  return result;
 },
 curvedStitch:(pair,context)=>{
  const object=activeObject(),mesh=liveMesh(),payload=object?.glbPassthrough,owner=globalThis.__boxlabExportAs;
  const current=()=>active&&uvOnly&&currentMode()==='object'&&object?.id===objectId&&activeObject()===object&&liveMesh()===mesh&&object.glbPassthrough===payload&&globalThis.__boxlabUVSurfaceIslands?.active;
  const blocked=()=>surfaceIslandEditBlock(object,mesh,inspectImportedUV(mesh,payload,owner?.topologySignature))||autoUnwrapTargetError(object,mesh,owner?.topologySignature);
  if(islandRefinementJob||!current()||context.object!==object||context.mesh!==mesh||context.payload!==payload)return {reason:'Choose the seam again.'};
  const refusal=blocked();if(refusal)return {reason:refusal};
  let job,valid=true;
  try{
   const marks=[...seamMarks(object,mesh).values()],marksKey=JSON.stringify(marks),fingerprint=autoUVFingerprint(mesh),original=JSON.stringify(payload);
   const fresh=()=>valid&&current()&&!blocked()&&fingerprint===autoUVFingerprint(mesh)&&original===JSON.stringify(payload)&&marksKey===JSON.stringify([...seamMarks(object,mesh).values()]);
   const stitch=prepareCurvedStitch(mesh,payload,pair,owner,marks);
   stitch.plan.patch.packing={rotate:uvDetails.querySelector('[data-autouv="rotate"]')?.checked!==false};
   job=startAutoUnwrapJob(stitch.plan.patch);islandRefinementJob=job;
   const promise=job.promise.then(result=>{
    if(islandRefinementJob!==job||!fresh())throw Error('Seam changed; preview it again.');
    const fit=fitCurvedStitch(stitch,result);
    return {...fit,apply:()=>{
     if(!fresh())return {ok:false,reason:'Seam changed; preview it again.'};
     const result=commitAutoUnwrapUV(object,mesh,owner.topologySignature,globalThis.__boxlabObjectHistory,fit.layout);
     if(result.ok&&result.changed){valid=false;manager()?.saveActive?.();renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
     return result;
    }};
   }).finally(()=>{if(islandRefinementJob===job)islandRefinementJob=null;});
   return {promise,cancel(){valid=false;job.cancel();if(islandRefinementJob===job)islandRefinementJob=null;}};
  }catch(error){return {reason:error.message};}
 },
 cloneUV:(anchors,context,apply=false)=>{
  const object=activeObject(),mesh=liveMesh(),signature=globalThis.__boxlabExportAs?.topologySignature;
  if(!active||!uvOnly||object!==context.object||mesh!==context.mesh||object.glbPassthrough!==context.payload)return {ok:false,reason:'Object changed; select the islands again.'};
  const report=inspectImportedUV(mesh,context.payload,signature),blocked=surfaceIslandEditBlock(object,mesh,report);
  if(blocked)return {ok:false,reason:blocked};
  const result=cloneNativeUVIsland(object,mesh,signature,globalThis.__boxlabObjectHistory,{...anchors,payload:context.payload},{apply,share:apply});
  if(result.ok&&result.changed){renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
  return result;
 },
 previewRefinement:(island,context)=>{
  const object=activeObject(),mesh=liveMesh(),payload=object?.glbPassthrough,owner=globalThis.__boxlabExportAs;
  const current=()=>active&&uvOnly&&currentMode()==='object'&&object?.id===objectId&&activeObject()===object&&liveMesh()===mesh&&object?.glbPassthrough===payload&&globalThis.__boxlabUVSurfaceIslands?.active&&globalThis.__boxlabUVSurfaceIslands.selectedIsland===island;
  const blocked=()=>surfaceIslandEditBlock(object,mesh,inspectImportedUV(mesh,payload,owner?.topologySignature))||autoUnwrapTargetError(object,mesh,owner?.topologySignature);
  if(islandRefinementJob||!current()||context.object!==object||context.mesh!==mesh||context.payload!==payload)return {reason:'Select the UV island again.'};
  const refusal=blocked();if(refusal)return {reason:refusal};
  let job,valid=true;
  try{
   const marks=[...seamMarks(object,mesh).values()],marksKey=JSON.stringify(marks),fingerprint=autoUVFingerprint(mesh),original=JSON.stringify(payload);
   const fresh=()=>valid&&current()&&!blocked()&&fingerprint===autoUVFingerprint(mesh)&&original===JSON.stringify(payload)&&marksKey===JSON.stringify([...seamMarks(object,mesh).values()]);
   const plan=prepareIslandRefinement(mesh,payload,island,owner,marks);
   plan.patch.packing={rotate:uvDetails.querySelector('[data-autouv="rotate"]')?.checked!==false};
   job=startAutoUnwrapJob(plan.patch);islandRefinementJob=job;
   const promise=job.promise.then(candidate=>{
    if(islandRefinementJob!==job||!fresh())throw Error('Island changed; preview it again.');
    const layout=fitRefinedIsland(plan,payload.uvCorners,candidate);
    return {layout,chartCount:candidate.chartCount,markedCount:plan.markedCount,apply:()=>{
     if(!fresh())return {ok:false,reason:'Island changed; preview it again.'};
     const result=commitAutoUnwrapUV(object,mesh,owner.topologySignature,globalThis.__boxlabObjectHistory,layout);
     if(result.ok&&result.changed){valid=false;renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
     return result;
    }};
   }).finally(()=>{if(islandRefinementJob===job)islandRefinementJob=null;});
   return {promise,cancel(){valid=false;job.cancel();if(islandRefinementJob===job)islandRefinementJob=null;}};
  }catch(error){return {reason:error.message};}
 },
 relaxUV:(settings,island,context)=>{
  const object=activeObject(),mesh=liveMesh(),signature=globalThis.__boxlabExportAs?.topologySignature;
  if(!active||!uvOnly||object!==context.object||mesh!==context.mesh||object.glbPassthrough!==context.payload)return {reason:'Object changed; select the island again.'};
  const report=inspectImportedUV(mesh,context.payload,signature),blocked=surfaceIslandEditBlock(object,mesh,report);
  if(blocked)return {reason:blocked};
  const result=relaxNativeUVIsland(object,mesh,signature,globalThis.__boxlabObjectHistory,{island,payload:context.payload},settings);
  if(result.ok&&result.changed){renderReport();globalThis.__boxlabBridgeState?.scene?.traverse(body=>{if(body.userData?.kind==='body')globalThis.__boxlabRenderModes?.apply?.(body);});}
  return result;
 },notice:setStatus,onActive:()=>visualUV?.refresh(true),
 materialZoneForFaces:faces=>materialSlots.zoneForFaces(faces),openMaterialZone:zone=>materialSlots.openZone(zone)
});

// Surface seam drawing is another view/input route onto the existing marker
// owner; it never writes a second UV store or invokes a topology operation.
globalThis.__boxlabUVSurfaceSeams=installSurfaceSeamWorkflow({document,host:uvDetails,say:setStatus,
 beforeStart:()=>{globalThis.__boxlabUVSurfaceIslands?.close?.();islandRefinementJob?.cancel();islandRefinementJob=null;autoUVFlow.cancel();facegroupUVFlow.cancel();},
 getContext:()=>{
  if(!active||!uvOnly||uvWorkspace?.active||currentMode()!=='object'||activeObject()?.id!==objectId)return null;
  let body;const scene=globalThis.__boxlabBridgeState?.scene;scene?.traverse(o=>{if(o.userData?.kind==='body')body=o;});
  return {object:activeObject(),mesh:liveMesh(),scene,body,owner:globalThis.__boxlabExportAs};
 },
 getMarks:(object,mesh)=>[...seamMarks(object,mesh).values()],
 setMarks:(object,mesh,pairs)=>{
  const marks=seamMarks(object,mesh);marks.clear();
  for(const [a,b] of pairs)marks.set(a<b?`${a}:${b}`:`${b}:${a}`,[a,b]);
 },
 preview:()=>autoUVFlow.pending?true:autoUVFlow.primary({forceMarks:true}),
 livePreview:()=>autoUVFlow.primary({keepSeams:true,forceMarks:true}),
 cancelPreview:()=>{if(autoUVFlow.pending)autoUVFlow.cancel();}
});

// The simple workflow reorders the existing controls; no duplicate solver or
// alternate material/history owner. Advanced commands remain accessible.
if(typeof installUVVisualReview==='function'){
 visualUV=installUVVisualReview({document,host:uvDetails,getContext:()=>{
  if(!active||!uvOnly||uvWorkspace?.active||globalThis.__boxlabUVSurfaceIslands?.active||document.querySelector('#boxlabMaterialSlots')?.open)return null;
  const object=activeObject(),mesh=liveMesh(),b=globalThis.__boxlabBridgeState,owner=globalThis.__boxlabExportAs;
  const body=b?.root?.children?.find(o=>o.userData?.kind==='body'&&o.visible!==false);
  if(!object||object.id!==objectId||!mesh||!b?.scene||!body||!owner?.buildUVPreviewGeometry)return null;
  return {object,mesh,scene:b.scene,body,owner};
 }});
 const primary=uvDetails.querySelector('.uv-primary-unwrap'),review=visualUV.section,inspect=uvDetails.querySelector('[aria-label="Inspect and edit UVs"]'),seams=uvDetails.querySelector('[aria-label="Draw UV seams on model"]'),atlas=uvDetails.querySelector('[aria-label="Automatic UV islands"]'),facegroup=uvDetails.querySelector('[data-fguv="preview"]')?.parentElement;
 const advanced=document.createElement('details');advanced.className='uv-menu-group uv-menu-fold';advanced.dataset.uvAdvanced='true';advanced.innerHTML='<summary>More unwrap & projection tools</summary>';
 const preparation=document.createElement('div');preparation.className='outliner-actions';
 for(const control of [uvMakeUnique,uvApplyMirror,uvApplySubd])preparation.append(control);
 primary.prepend(preparation);
 const summaries=[...uvDetails.querySelectorAll(':scope > details')].filter(n=>n!==advanced);
 atlas.querySelector('strong').textContent='Planar atlas methods';
 advanced.append(atlas);if(facegroup)advanced.append(facegroup);
 for(const detail of summaries)advanced.append(detail);
 uvDetails.append(advanced);
 uvDetails.prepend(primary);primary.after(review);review.after(seams);seams.after(inspect);
 const pbr=uvDetails.querySelector('[data-material-slots]');if(pbr)primary.after(pbr);
 const next=document.createElement('section');next.className='uv-menu-group uv-finish-workflow';next.innerHTML='<div class="outliner-actions" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button type="button" data-uv-next="paint">Paint next</button><button type="button" data-uv-next="export">Export options</button></div><small data-uv-next-status role="status"></small>';
 const zones=uvDetails.querySelector('[data-material-zones]');
 if(zones){review.after(zones);zones.after(next);}else review.after(next);
 // A pending solver candidate, facegroup preview, active edit or material
 // transaction must never be discarded by a shortcut. The existing Paint
 // and File owners perform their normal validation; no second export path.
 const guardedNext=kind=>{
  if(!active||!uvOnly)return;
  const pending=autoUVFlow?.pending||autoUVFlow?.busy||facegroupUVFlow?.busy||panel.querySelector('[data-fguv="confirm"]')?.hidden===false||islandRefinementJob||uvWorkspace?.active||globalThis.__boxlabUVSurfaceIslands?.active||globalThis.__boxlabUVSurfaceSeams?.active||document.querySelector('#boxlabMaterialSlots')?.open;
  const message=next.querySelector('[data-uv-next-status]');
  if(pending){message.textContent='Finish or cancel the current UV/material preview first.';return;}
  message.textContent='';
  if(kind==='paint'){
   const mesh=liveMesh(),object=activeObject(),owner=globalThis.__boxlabExportAs;
   const report=inspectImportedUV(mesh,object?.glbPassthrough,owner?.topologySignature);
   if(report.state!=='ready'||report.mappedFaces!==report.faces||report.missingFaces){message.textContent='Apply a complete UV layout before Paint.';return;}
   const maps=object.glbPassthrough?.nomadMaterial?.textures;
   if(object.glbPassthrough?.nomadMaterial?.name==='BoxLab PBR slots'&&Object.values(maps||{}).some(t=>t.rotation!==0||t.scale?.some(v=>v!==1)||t.offset?.some(v=>v!==0))){message.textContent='Bake material placement in PBR slots before Paint.';return;}
   document.querySelector('#viewportPaintBtn')?.click();
  }else{
   close();globalThis.__boxlabExportAs?.openOptions?.();
  }
 };
 for(const b of next.querySelectorAll('[data-uv-next]'))b.addEventListener('click',()=>guardedNext(b.dataset.uvNext));

 uvDetails.classList.add('uv-simple-workflow');
 const css=document.createElement('style');css.textContent=`
 #meshHealthUVDetails.uv-simple-workflow>summary,#meshHealthUVDetails.uv-simple-workflow>#meshHealthUVSummary{display:none}
 #meshHealthUVDetails .uv-primary-unwrap{gap:5px;grid-template-columns:repeat(2,minmax(0,1fr))}
 #meshHealthUVDetails .uv-primary-unwrap>:not(label){grid-column:1/-1}
 #meshHealthUVDetails .uv-primary-unwrap>button[data-autouv="preview"]{min-height:38px;background:#245475;border-color:#679bc3;font-weight:700}
 #meshHealthUVDetails .uv-primary-unwrap>label{display:flex;align-items:center;gap:6px;font-size:12px;min-height:26px}
 #meshHealthUVDetails .uv-primary-unwrap>output:empty{display:none}
 #meshHealthUVDetails .uv-primary-unwrap>output{font-size:11px;line-height:1.35;overflow-wrap:anywhere}
 #meshHealthUVDetails .uv-primary-unwrap>div:not(:has(button:not([hidden]))){display:none}
 #meshHealthUVDetails [data-material-slots]{gap:6px;border-color:#4d7894;background:rgba(49,93,121,.15)}
 #meshHealthUVDetails [data-material-open]{min-height:42px!important;padding:8px 10px;font-weight:700;font-size:13px;background:#245475;border-color:#679bc3}
 #meshHealthUVDetails [data-material-open]:disabled{background:#263441;border-color:#41515e;opacity:.68}
 #meshHealthUVDetails .uv-finish-workflow{padding:5px 8px;gap:2px}
 #meshHealthUVDetails [data-uv-next-status]:empty{display:none}
 #meshHealthUVDetails [data-uv-next-status]{color:#ffd38a;line-height:1.35}
 #meshHealthUVDetails .uv-review-looks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 #meshHealthUVDetails .uv-review-looks button{padding:5px 2px;font-size:11px;min-height:30px}
 #meshHealthUVDetails .uv-review-looks button[aria-pressed=true]{background:#335d80;border-color:#72bfff;color:white}
 #meshHealthUVDetails [data-uv-review="atlas"]{width:100%;height:112px;object-fit:contain;background:#101722;border-radius:5px}
 #meshHealthUVDetails [data-uv-review="quality"]{font-size:12px;line-height:1.4}
 #meshHealthUVDetails [data-uv-review="phase"]{font-weight:600;color:#a9d9ff}
 #meshHealthUVDetails [data-uv-review="atlas"][hidden]{display:none}
 #viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has(#meshHealthUVDetails.uv-simple-workflow:not(.uv-surface-islands-open)){grid-template-columns:minmax(0,1fr)!important;gap:4px!important}
 #viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has(#meshHealthUVDetails.uv-simple-workflow:not(.uv-surface-islands-open))>.ts-wide-body{min-width:0!important}
 #viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has(#meshHealthUVDetails.uv-simple-workflow:not(.uv-surface-islands-open))>.ts-wide-actions{grid-row:1;position:sticky;top:0;z-index:2;background:#191d25;flex-direction:row!important;flex-wrap:wrap;align-self:start!important;border-left:0!important;padding:0!important;gap:5px!important}
 #viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has(#meshHealthUVDetails.uv-simple-workflow:not(.uv-surface-islands-open))>.ts-wide-actions>button{width:auto!important;min-height:32px!important;flex:1 1 auto!important;font-size:12px!important}
 #meshHealthSession .ts-wide-actions>[data-autouv="apply"]{order:-2;background:#285b76!important;border-color:#70add1!important;font-weight:650}
 #meshHealthSession .ts-wide-actions>[data-autouv="cancel"]{order:-1}
 #meshHealthUVDetails.uv-drawing-seams:not(.uv-surface-islands-open){display:flex;flex-direction:column}
 #meshHealthUVDetails.uv-drawing-seams>[aria-label="Draw UV seams on model"]{order:-2}
 #meshHealthUVDetails.uv-drawing-seams>.uv-primary-unwrap{order:-1}
 #meshHealthUVDetails.uv-drawing-seams>[data-uv-advanced],#meshHealthUVDetails.uv-drawing-seams>[aria-label="Inspect and edit UVs"],#meshHealthUVDetails.uv-drawing-seams>[data-material-slots],#meshHealthUVDetails.uv-drawing-seams>[data-material-zones],#meshHealthUVDetails.uv-drawing-seams>.uv-finish-workflow{display:none!important}
 #meshHealthUVDetails.uv-drawing-seams [data-autouv="advanced"]{display:none!important}
 `;document.head.append(css);
}
