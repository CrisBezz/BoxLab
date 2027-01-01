// Direct 3D island inspection and UV-only Pencil gestures. The existing
// face-corner inspector, preview geometry and transaction owner remain canonical.
import * as THREE from 'three';
import {createSurfaceSeamPicker,surfaceSeamKey} from './uv-surface-seams.js?v=0.36.18.1502';
import {describeUVRelaxStretch,measureUVStretch} from './uv-stretch-metric.js?v=0.36.18.1502';
import {inspectImportedUV,importedUVIslandCentre,rotateImportedUVPoint} from './imported-uv-inspection.js?v=0.36.18.1502';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
const COLORS=['#65d5f5','#b69aff','#8fe3a5','#f7cf72','#f39ac5','#82b3ff','#8de3d7','#d19bec'];
export function surfaceIslandEditBlock(object,mesh,report){
 if(!object||!mesh||report?.state!=='ready'||report.mappedFaces!==report.faces||report.missingFaces)return 'Complete matching UVs required.';
 if(object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)return 'Select an independent Base object.';
 const s=object.settings||{};
 if(s.subd||Object.values(s.mirror||{}).some(Boolean)||s.meshRelax>0||s.meshSmooth>0)return 'Bake or disable live modifiers before surface UV work.';
 if(object.glbPassthrough?.source!=='boxlab'||object.glbPassthrough?.version!==1||Object.keys(object.glbPassthrough||{}).some(k=>!['version','source','uvCorners','uvTopologySignature'].includes(k))||object.materials||object.textures)return 'Imported materials are view-only here.';
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint)return 'Painted UVs are view-only here; use the protected paint migration workflow.';
 return '';
}
export function surfaceUVDelta(kind,dx,dy,size,snap=false){
 const span=Math.max(1,size),quantize=(v,step)=>snap?Math.round(v/step)*step:v;
 if(kind==='move')return {kind,u:quantize(dx/span,1/32),v:quantize(-dy/span,1/32)};
 if(kind==='scale')return {kind,factor:Math.max(snap?1/8:0,quantize(Math.exp(Math.max(-3,Math.min(3,-dy/span*3))),1/8))};
 if(kind==='rotate')return {kind,degrees:quantize(dx/span*360,15)};
 return null;
}
export function surfaceUVPoint(p,centre,operation){
 if(!operation)return p;
 if(operation.kind==='move')return [p[0]+operation.u,p[1]+operation.v];
 if(operation.kind==='scale')return [centre[0]+(p[0]-centre[0])*operation.factor,centre[1]+(p[1]-centre[1])*operation.factor];
 return rotateImportedUVPoint(p,centre,operation.degrees);
}
// Keep the exporter's polygon provenance: grouped triangles may be reordered.
export function makeSurfaceIslandGeometry(mesh,payload,report,buildGeometry){
 const indexed=buildGeometry(mesh,payload,{faceIndices:true});if(!indexed)return null;
 try{
  const faceIds=indexed.userData.boxlabTriangleFaces;
  if(!Array.isArray(faceIds)||faceIds.length!==indexed.index.count/3||faceIds.some(fi=>!Number.isInteger(report.faceIslands[fi])))return null;
  const g=indexed.toNonIndexed();g.clearGroups();
  if(g.getAttribute('position').count!==faceIds.length*3||!g.getAttribute('uv')){g.dispose();return null;}
  g.userData.boxlabTriangleFaces=[...faceIds];g.userData.boxlabTriangleVertices=[...(indexed.userData.boxlabTriangleVertices||[])];g.setAttribute('chartColor',new THREE.Float32BufferAttribute(new Float32Array(faceIds.length*9),3));
  return g;
 }finally{indexed.dispose();}
}
export function colourSurfaceIslands(geometry,report,selected=null,overlapping=null,locked=null){
 const a=geometry.getAttribute('chartColor'),ids=geometry.userData.boxlabTriangleFaces,colors=COLORS.map(v=>new THREE.Color(v)),selectedColor=new THREE.Color('#ffd478'),overlapColor=new THREE.Color('#ff3448'),lockedColor=new THREE.Color('#328278');
 for(let t=0;t<ids.length;t++){const id=report.faceIslands[ids[t]],c=overlapping?.has(ids[t])?overlapColor:locked?.has(ids[t])?lockedColor:id===selected?selectedColor:colors[id%colors.length];for(let i=0;i<3;i++)a.setXYZ(t*3+i,c.r,c.g,c.b);}
 a.needsUpdate=true;
}
// Session locks are face-based because chart IDs can be renumbered by an
// unrelated cut or stitch. A candidate must preserve both corners and chart
// membership of every locked face, never merely its numeric island ID.
export function surfaceUVLocksPreserved(before,after,beforeReport,afterReport,locked){
 if(!locked?.size)return true;
 if(afterReport?.state!=='ready'||beforeReport?.faces!==afterReport.faces||before?.uvCorners?.length!==after?.uvCorners?.length)return false;
 const groups=new Map();
 for(const face of locked){
  if(!before.uvCorners[face]||JSON.stringify(before.uvCorners[face])!==JSON.stringify(after.uvCorners[face]))return false;
  const oldId=beforeReport.faceIslands[face],newId=afterReport.faceIslands[face];
  if(!Number.isInteger(oldId)||!Number.isInteger(newId)||groups.has(oldId)&&groups.get(oldId)!==newId)return false;
  groups.set(oldId,newId);
 }
 for(const [oldId,newId] of groups)for(let i=0;i<beforeReport.faces;i++)if((beforeReport.faceIslands[i]===oldId)!==(afterReport.faceIslands[i]===newId))return false;
 return true;
}
// Match each rendered triangle corner to its original polygon corner, not
// by position (overlapping UVs or coincident geometry can be ambiguous).
export function surfaceRelaxGrid(geometry,mesh,corners){
 const ids=geometry.userData.boxlabTriangleFaces,verts=geometry.userData.boxlabTriangleVertices,uv=geometry.getAttribute('uv');
 if(!ids||verts?.length!==uv.count||ids.length*3!==uv.count)return null;
 const out=new Float32Array(uv.array.length);
 for(let k=0;k<verts.length;k++){
  const fi=ids[Math.floor(k/3)],face=mesh.faces[fi],j=face?.indexOf(verts[k]),p=corners[fi]?.[j];
  if(!p||face.lastIndexOf(verts[k])!==j||p.length!==2||!p.every(Number.isFinite)||!p.every(v=>Number.isFinite(Math.fround(v))))return null;
  out[k*2]=p[0];out[k*2+1]=p[1];
 }
 return out;
}
 // Only the one exact UV node at an unambiguous mesh vertex may be pinned
 // from the model; seam copies remain distinct in the 2D Relax editor.
export function surfaceRelaxPinCandidates(plan,mesh){
  const counts=new Map();for(const p of plan.points)counts.set(p.vertex,(counts.get(p.vertex)||0)+1);
  const positions=new Map(),outside=new Set(),inside=new Set(plan.faces);
  for(const v of mesh.vertices){const key=[v.x,v.y,v.z].join(':');positions.set(key,(positions.get(key)||0)+1);}
  mesh.faces.forEach((f,fi)=>{if(!inside.has(fi))f.forEach(v=>outside.add(v));});
  return new Map(plan.points.flatMap((p,i)=>!p.rim&&counts.get(p.vertex)===1&&!outside.has(p.vertex)&&positions.get([mesh.vertices[p.vertex].x,mesh.vertices[p.vertex].y,mesh.vertices[p.vertex].z].join(':'))===1?[[p.vertex,i]]:[]));
 }

export function seamPositions(mesh,payload,report){
 const out=[],same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const uv=payload.uvCorners,points=e=>{const a=uv[e.fi][e.i],b=uv[e.fi][(e.i+1)%uv[e.fi].length];return e.a<e.b?[a,b]:[b,a];};
 for(const uses of report.edgeOwners.values()){
  const [a,b]=uses;if(!a||uses.length>2)continue;
  if(b){const p=points(a),q=points(b);if(same(p[0],q[0])&&same(p[1],q[1]))continue;}
  for(const i of [a.a,a.b]){const v=mesh.vertices[i];out.push(v.x,v.y,v.z);}
 }
 return out;
}
function formatOp(op){return op.kind==='move'?('Move '+op.u.toFixed(3)+', '+op.v.toFixed(3)):op.kind==='scale'?('Scale '+op.factor.toFixed(2)+'×'):('Rotate '+op.degrees.toFixed(1)+'°');}
export function installUVSurfaceIslands({details,launch,getContext,commit,beforeOpen=()=>null,edgeUV=()=>({reason:"Cut/Stitch unavailable."}),curvedStitch=()=>({reason:"Curved Stitch unavailable."}),cloneUV=()=>({reason:"Clone unavailable."}),previewRefinement=()=>({reason:"Re-unwrap unavailable."}),relaxUV=()=>({reason:"Relax not available."}),notice=()=>{},onActive=()=>{},materialZoneForFaces=()=>null,openMaterialZone=()=>{}}){
 const group=document.createElement('section');group.className='uv-menu-group';group.dataset.uvSurfaceIslands='true';group.hidden=true;
 group.innerHTML='<strong>Surface islands</strong><div class="outliner-actions" style="grid-template-columns:repeat(4,minmax(0,1fr))"><button type="button" data-island="select" aria-pressed="true">Pick</button><button type="button" data-island="move" aria-pressed="false">Move UV</button><button type="button" data-island="scale" aria-pressed="false">Scale UV</button><button type="button" data-island="rotate" aria-pressed="false">Rotate UV</button></div><button type="button" data-island="snap" aria-pressed="false" title="Snap move by 1/32 UV, rotation by 15 degrees and scale by 1/8">Snap UV · Off</button><button type="button" data-island="overlap" aria-pressed="false">Overlap check · Off</button><button type="button" data-island="lock" aria-pressed="false" title="Protect the selected chart while Surface islands is open">Lock selected chart</button><div class="boxlab-tool-session-subtitle" data-island="status" role="status">Tap a visible island with Pencil.</div><button type="button" data-island="material-zone" hidden disabled>Material for this island</button><div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button type="button" data-island="relax">Relax UV island</button><button type="button" data-island="tweak">Soft UV Tweak</button><button type="button" data-island="refine">Re-unwrap</button></div><button type="button" data-island="clone">Clone UVs</button><div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button type="button" data-island="cut">Cut UVs</button><button type="button" data-island="stitch">Stitch UVs</button></div><button type="button" data-island="curved-stitch">Curved Stitch / Re-unwrap</button><div data-island="edge-panel" hidden><div data-island="edge-status" role="status"></div><button type="button" data-island="edge-clear">Clear draft</button><div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)"><button type="button" data-island="edge-original" aria-pressed="false">Original</button><button type="button" data-island="edge-cancel">Cancel</button><button type="button" data-island="edge-apply">Apply</button></div></div><div data-island="clone-panel" hidden><div data-island="clone-status" role="status"></div><div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button type="button" data-island="clone-original" aria-pressed="false">Original</button><button type="button" data-island="clone-cancel">Cancel</button></div><button type="button" data-island="clone-apply">Apply shared / overlapping UVs</button></div><div data-island="refine-panel" hidden><div data-island="refine-status" role="status"></div><div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)"><button type="button" data-island="refine-original" aria-pressed="false">Original</button><button type="button" data-island="refine-cancel">Cancel</button><button type="button" data-island="refine-apply">Apply</button></div></div><div data-island="relax-panel" hidden><label data-island="relax-strength-row">Relax strength <input type="range" data-island="relax-strength" aria-label="Relax strength" min="0" max="100" value="50" style="width:100%;min-height:36px"></label><label data-island="tweak-radius-row" hidden>Soft reach <input type="range" data-island="tweak-radius" aria-label="Soft reach" min="1" max="6" value="3" style="width:100%;min-height:36px"></label><div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button type="button" data-island="relax-pin" aria-pressed="false">Pin points</button><button type="button" data-island="relax-pin-clear">Clear pins</button></div><div data-island="relax-feedback" role="status"></div><div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)"><button type="button" data-island="relax-original" aria-pressed="false">Original</button><button type="button" data-island="relax-cancel">Cancel</button><button type="button" data-island="relax-apply">Apply</button></div></div><div class="outliner-actions" data-island="finish-pick" style="grid-template-columns:repeat(2,1fr)"><button type="button" data-island="clear">Clear selection</button><button type="button" data-island="done">Done</button></div>';
 details.prepend(group);
 const style=document.createElement('style');style.textContent='#meshHealthUVDetails.uv-surface-islands-open > :not([data-uv-surface-islands]):not(summary){display:none!important} #meshHealthUVDetails [data-uv-surface-islands][hidden]{display:none!important} #meshHealthUVDetails [data-island="relax-panel"][hidden], #meshHealthUVDetails [data-island="refine-panel"][hidden], #meshHealthUVDetails [data-island="clone-panel"][hidden]{display:none!important} #meshHealthUVDetails [data-uv-surface-islands].uv-clone-open > :not(strong):not([data-island="clone-panel"]){display:none!important} #meshHealthUVDetails [data-uv-surface-islands] button[aria-pressed=true]{background:#335d80;border-color:#72bfff;color:white}';// The shared wide layout moves terminal actions to a separate rail. Unlike
 // the normal floating wide tools, the UV host is a fixed-width right dock:
 // reserve actual space for both tracks instead of letting a long Apply label
 // shrink the body track below its own intrinsic width and overlap Original.
 style.textContent+=`
#meshHealthUVDetails [data-uv-surface-islands].uv-material-pick > :not(strong):not([data-island="status"]):not([data-island="material-zone"]):not([data-island="finish-pick"]){display:none!important}
#meshHealthUVDetails [data-island="material-zone"]{font-weight:700;background:#245475;border-color:#679bc3;min-height:40px}
#viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has([data-uv-surface-islands].uv-clone-open){grid-template-columns:minmax(0,1fr) minmax(0,112px)!important}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-clone-open)>.ts-wide-body{min-width:0!important;max-width:100%}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-clone-open)>.ts-wide-actions{min-width:0!important;max-width:100%;align-self:start!important}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-clone-open) #meshHealthUVDetails,
#viewportWrap #meshHealthSession [data-island="clone-panel"]{min-width:0;max-width:100%;overflow-wrap:anywhere}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-clone-open) button{min-width:0;max-width:100%;white-space:normal!important;overflow-wrap:anywhere}
`;
 style.textContent+=`
#meshHealthUVDetails [data-island="edge-panel"][hidden]{display:none!important}
#meshHealthUVDetails [data-uv-surface-islands].uv-edge-open > :not(strong):not([data-island="edge-panel"]){display:none!important}
#viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has([data-uv-surface-islands].uv-edge-open){grid-template-columns:minmax(0,1fr) minmax(0,112px)!important}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-edge-open)>.ts-wide-body,
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-edge-open)>.ts-wide-actions,
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-edge-open) #meshHealthUVDetails{min-width:0!important;max-width:100%;overflow-wrap:anywhere}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-edge-open) button{min-width:0;max-width:100%;white-space:normal!important;overflow-wrap:anywhere}
`;
 style.textContent+=`
#meshHealthUVDetails [data-uv-surface-islands].uv-relax-open > :not(strong):not([data-island="relax-panel"]):not([data-island="status"]){display:none!important}
#viewportWrap #meshHealthSession[data-wide-tool-layout="true"]:has([data-uv-surface-islands].uv-relax-open){grid-template-columns:minmax(0,1fr) minmax(0,112px)!important}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-relax-open)>.ts-wide-body,
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-relax-open)>.ts-wide-actions,
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-relax-open) #meshHealthUVDetails{min-width:0!important;max-width:100%;overflow-wrap:anywhere}
#viewportWrap #meshHealthSession:has([data-uv-surface-islands].uv-relax-open) button{min-width:0;max-width:100%;white-space:normal!important;overflow-wrap:anywhere}
`;
 document.head.append(style);
 const status=group.querySelector('[data-island="status"]'),tools=[...group.querySelectorAll('[data-island="select"],[data-island="move"],[data-island="scale"],[data-island="rotate"]')],clear=group.querySelector('[data-island="clear"]');
 const control=id=>group.querySelector('[data-island="'+id+'"]'),snapButton=control('snap'),relaxButton=control('relax'),relaxPanel=control('relax-panel'),relaxStrength=control('relax-strength'),relaxFeedback=control('relax-feedback'),relaxOriginal=control('relax-original'),relaxApply=control('relax-apply'),relaxPin=control('relax-pin'),relaxPinClear=control('relax-pin-clear');
 const tweakButton=control('tweak'),tweakRadius=control('tweak-radius'),tweakRadiusRow=control('tweak-radius-row'),relaxStrengthRow=control('relax-strength-row');
 const refineButton=control('refine'),refinePanel=control('refine-panel'),refineStatus=control('refine-status'),refineOriginal=control('refine-original'),refineApply=control('refine-apply');
 const cloneButton=control('clone'),clonePanel=control('clone-panel'),cloneStatus=control('clone-status'),cloneOriginal=control('clone-original'),cloneApply=control('clone-apply');
 const cutButton=control('cut'),stitchButton=control('stitch'),curvedStitchButton=control('curved-stitch'),edgePanel=control('edge-panel'),edgeStatus=control('edge-status'),edgeOriginal=control('edge-original'),edgeApply=control('edge-apply');
 let edgeEdit=null,edgeStroke=null,edgeMarker=null;
 let relax=null,refinement=null,clone=null,anchorMarkers=[];

 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let ctx=null,report=null,overlay=null,lines=null,sourceBody=null,baseUV=null,selectedFace=null,mode='select',stroke=null,scheduled=false,snap=false;
 let overlapOn=false,overlapBase=null,overlapDraft=null;
 const lockedFaces=new Set(),lockButton=control('lock');
 const lockedIsland=id=>id!==null&&[...lockedFaces].some(fi=>report?.faceIslands[fi]===id);
 const locksPreserved=(payload,nextReport)=>surfaceUVLocksPreserved(ctx.payload,payload,report,nextReport,lockedFaces);
 const overlapButton=control('overlap');
 const overlapCheck=payload=>report.faces>1024?{state:'limit'}:measureUVOverlap(payload,report,{includeFaceIds:true,triangleLimit:1024,pairLimit:25000});
 function drawOverlap(){
  if(!overlay||!report||relax||clone||refinement||edgeEdit||(!overlapOn&&stroke))return '';
  const checked=overlapOn?(overlapDraft||overlapBase||(overlapBase=overlapCheck(ctx.payload))):null;
  colourSurfaceIslands(overlay.geometry,report,selected(),checked?.state==='ready'?new Set(checked.faceIds):null,lockedFaces);
  if(!overlapOn)return '';
  return ' '+(overlapDraft?'Draft · ':'')+(checked?.state==='ready'?(checked.faces?checked.faces+' overlapping faces (red).':'No positive-area overlap detected.'):'Overlap check unavailable / live check limit exceeded.');
 }
 const active=()=>!!ctx;
 const selected=()=>selectedFace===null?null:report?.faceIslands[selectedFace]??null;
 function selectedFaces(){const id=selected();return id===null?[]:report.faceIslands.flatMap((island,fi)=>island===id?[fi]:[]);}
 function message(extra=''){
  const id=selected(),blocked=ctx?surfaceIslandEditBlock(ctx.object,ctx.mesh,report):'',materialPick=group.classList.contains('uv-material-pick');
  status.textContent=(id===null?'Pencil: tap a visible UV island.':`Island ${id+1} of ${report.islandCount} · ${clone?'Clone matching charts.':refinement?'Review a local unwrap.':relax?(relax.kind==='tweak'?'Drag a white interior UV point; the rim stays fixed.':'Preview checker redistribution.'):mode==='select'?'Choose a UV edit or local refinement.':mode==='move'?'Drag on selected island to slide its checker grid.':mode==='scale'?'Drag up/down to change UV scale.':'Drag left/right to rotate UVs.'}`)+(blocked?' '+blocked:'')+(extra?' '+extra:'');
  if(materialPick)status.textContent=id===null?'Pencil: tap an island on the visible model. Fingers orbit and zoom.':`Island ${id+1} of ${report.islandCount} · amber = selected.`;
  const isLocked=lockedIsland(id);
  if(lockedFaces.size)status.textContent+=' '+new Set([...lockedFaces].map(fi=>report.faceIslands[fi])).size+' chart(s) locked (green) · this Surface islands session only. '+(isLocked?'Selected chart is locked. ':'')+'Cut and flat Stitch repack the atlas; unlock all first.';
  status.textContent+=drawOverlap();
  const materialButton=control('material-zone'),canChoose=ctx?.object?.glbPassthrough?.nomadMaterial?.name==='BoxLab PBR slots'&&report?.islandCount>1;
  materialButton.hidden=!canChoose;
  materialButton.disabled=!canChoose||id===null||!!relax||!!refinement||!!clone||!!edgeEdit||!!stroke;
  if(canChoose&&id!==null&&!materialButton.disabled)status.textContent+=' Material for this island opens the replacement preview.';
  lockButton.disabled=id===null||!!blocked||!!relax||!!refinement||!!clone||!!edgeEdit;
  lockButton.setAttribute('aria-pressed',String(isLocked));lockButton.textContent=isLocked?'Unlock selected chart':'Lock selected chart';
  overlapButton.disabled=!!relax||!!refinement||!!clone||!!edgeEdit;
  overlapButton.setAttribute('aria-pressed',String(overlapOn));overlapButton.textContent='Overlap check · '+(overlapOn?'On':'Off');
  snapButton.disabled=id===null||isLocked||!!blocked||!!relax||!!refinement||!!clone||!!edgeEdit;
  snapButton.setAttribute('aria-pressed',String(snap));snapButton.textContent='Snap UV · '+(snap?'On':'Off');
  for(const b of tools){b.disabled=b.dataset.island!=='select'&&(id===null||isLocked||!!blocked);b.setAttribute('aria-pressed',String(b.dataset.island===mode));}
  curvedStitchButton.disabled=!!blocked||!!edgeEdit||!!relax||!!refinement||!!clone;cutButton.disabled=stitchButton.disabled=curvedStitchButton.disabled||!!lockedFaces.size;clear.disabled=id===null||!!relax||!!refinement||!!clone||!!edgeEdit;cloneButton.disabled=id===null||!!blocked||!!relax||!!refinement||!!clone;relaxButton.disabled=tweakButton.disabled=refineButton.disabled=cloneButton.disabled||isLocked;for(const b of tools)if(relax||refinement||clone||edgeEdit)b.disabled=true;
 }
 function restoreGrid(){if(overlay&&baseUV){const uv=overlay.geometry.getAttribute('uv');uv.array.set(baseUV);uv.needsUpdate=true;}}
 function clearRelaxMarkers(){
  if(!relax)return;
  for(const marker of relax.markers){marker.removeFromParent();marker.geometry.dispose();marker.material.dispose();}
  relax.markers=[];
 }
 function drawRelaxMarkers(){
  if(!relax||!overlay)return;clearRelaxMarkers();
  for(const pinned of [false,true]){
   if(!pinned&&!relax.pinMode&&relax.kind!=='tweak')continue;
   const points=[...relax.editable].filter(([,i])=>relax.pins.has(i)===pinned).map(([v])=>ctx.mesh.vertices[v]);
   if(!points.length)continue;
   const material=new THREE.ShaderMaterial({depthTest:true,depthWrite:false,transparent:false,
    uniforms:{tint:{value:new THREE.Color(pinned?0xffad39:0xe8faff)},size:{value:pinned?12:6}},
    vertexShader:'uniform float size; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z-=0.00001*gl_Position.w;gl_PointSize=size;}',
    fragmentShader:'uniform vec3 tint; void main(){float r=length(gl_PointCoord-vec2(0.5));if(r>0.5)discard;gl_FragColor=vec4(r>0.4?vec3(0.1):tint,1.0);}'});
   const marker=new THREE.Points(new THREE.BufferGeometry().setFromPoints(points),material);
   marker.name=pinned?'BoxLab UV Relax pins':'BoxLab UV Relax pin candidates';marker.matrixAutoUpdate=false;marker.matrix.copy(overlay.matrixWorld);marker.renderOrder=31;marker.raycast=()=>{};ctx.scene.add(marker);relax.markers.push(marker);
  }
 }
 function pickRelaxPoint(face,e){
  if(report.faceIslands[face]!==relax.island){message('Tap an interior point of the selected island.');return;}
  const rect=ctx.canvas.getBoundingClientRect();let best=null,dist=24,second=Infinity;
  for(const v of new Set(ctx.mesh.faces[face])){
   const p=ctx.mesh.vertices[v].clone().applyMatrix4(overlay.matrixWorld).project(ctx.camera);
   const d=Math.hypot(e.clientX-(rect.left+(p.x+1)*rect.width/2),e.clientY-(rect.top+(1-p.y)*rect.height/2));
   if(d<dist){second=dist;dist=d;best=v;}else second=Math.min(second,d);
  }
  if(best===null||second-dist<3||!relax.editable.has(best)){message('Tap one clear interior point; the rim and ambiguous corners stay fixed.');return;}
  const world=ctx.mesh.vertices[best].clone().applyMatrix4(overlay.matrixWorld),pr=world.clone().project(ctx.camera),x=rect.left+(pr.x+1)*rect.width/2,y=rect.top+(1-pr.y)*rect.height/2;
  // Recheck at the projected vertex itself, rather than allowing an
  // adjacent visible face to pick a node hidden by another surface.
  if(pick({clientX:x,clientY:y})===null||ray.ray.distanceToPoint(world)>1e-5){message('This point is hidden; orbit to a clear view.');return;}
  const hit=ray.intersectObject(overlay,false)[0];
  if(!hit||hit.point.distanceTo(world)>Math.max(1e-6,world.length()*1e-6)){message('This point is hidden; orbit to a clear view.');return;}
  return relax.editable.get(best);
 }
 function relaxPick(face,e){
  if(!relax)return;
  if(!relax.pinMode&&relax.kind!=='tweak')return;
  const i=pickRelaxPoint(face,e);if(i===undefined)return;
  if(relax.kind==='tweak'&&!relax.pinMode){
   if(relax.pins.has(i)){message('This UV point is pinned; unpin it to drag.');return;}
   const rect=ctx.canvas.getBoundingClientRect();relax.tweakDraft=null;relax.original=false;relaxOriginal.setAttribute('aria-pressed','false');sampleRelax();
   stroke={id:e.pointerId,x:e.clientX,y:e.clientY,size:Math.min(rect.width,rect.height),kind:'tweak',seed:i,canvas:ctx.canvas,controls:ctx.controls,enabled:ctx.controls?.enabled,moved:false,payload:ctx.payload};
   if(stroke.controls)stroke.controls.enabled=false;try{ctx.canvas.setPointerCapture(e.pointerId);}catch{}return;
  }
  if(relax.pins.has(i))relax.pins.delete(i);
  else if(relax.pins.size<128)relax.pins.add(i);
  else{message('Up to 128 pins per preview.');return;}
  drawRelaxMarkers();sampleRelax();message();
 }
 function finishRelax(){if(stroke?.kind==='tweak')restoreStroke(false);clearRelaxMarkers();relax=null;relaxPanel.hidden=true;group.classList.remove("uv-relax-open");relaxPin.setAttribute('aria-pressed','false');relaxOriginal.setAttribute('aria-pressed','false');restoreGrid();}
 function drawRelax(){
  if(!relax||!overlay)return;
  const {sample,original}=relax,uv=overlay.geometry.getAttribute('uv');
  uv.array.set(original||!sample?.changed?baseUV:relax.grid);uv.needsUpdate=true;
 }
 function sampleRelax(){
  if(!relax)return;
  const pins=[...relax.pins].sort((a,b)=>a-b);
  const tweak=relax.kind==='tweak';
  const settings=tweak?{kind:'tweak',radius:Number(tweakRadius.value),pins,...relax.tweakDraft}:{amount:Number(relaxStrength.value)/100,pins};
  relaxPinClear.disabled=!settings.pins.length;
  const sample=tweak?(relax.tweakDraft?relax.plan.tweak(settings):{changed:false}):relax.plan.sample(settings.amount,settings.pins);
  relax.settings=settings;relax.sample=sample;relax.grid=sample.changed?surfaceRelaxGrid(overlay.geometry,ctx.mesh,sample.uvCorners):null;
  if(sample.changed&&!relax.grid)relax.sample={reason:'Preview corner mapping could not be verified.'};
  relaxApply.disabled=!relax.sample.changed;
  const after=relax.sample.reason?null:relax.sample.changed?measureUVStretch(ctx.mesh,{...ctx.payload,uvCorners:sample.uvCorners},report,{island:relax.island}):relax.before;
  relaxFeedback.textContent=(settings.pins.length+' pin(s) · ')+(tweak?'Reach '+settings.radius+' ring(s) · ':'')+(relax.sample.reason||('Outline fixed · '+describeUVRelaxStretch(relax.before,after)+(sample.changed?(tweak?' · '+sample.weights.filter(w=>w>0).length+' affected points':''):(tweak?' · Drag a movable point.':' · No change.'))));
  drawRelax();
 }
 function setSeams(payload,chartReport){
  if(!lines)return;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(seamPositions(ctx.mesh,payload,chartReport),3));lines.geometry.dispose();lines.geometry=g;
 }
 function drawRefine(){
  if(!refinement||!overlay||!refinement.result)return;
  const uv=overlay.geometry.getAttribute('uv'),r=refinement;
  uv.array.set(r.original?baseUV:r.grid);uv.needsUpdate=true;
  setSeams(r.original?ctx.payload:r.payload,r.original?report:r.report);
 }
 function finishRefine(){
  if(!refinement)return;
  refinement.job.cancel();refinement=null;refinePanel.hidden=true;refineOriginal.setAttribute('aria-pressed','false');
  restoreGrid();if(ctx&&report)setSeams(ctx.payload,report);
 }
 function clearAnchors(){
  for(const marker of anchorMarkers){marker.removeFromParent();marker.geometry.dispose();marker.material.dispose();}anchorMarkers=[];
 }
 function markAnchor(anchor,color){
  const f=ctx.mesh.faces[anchor.face],a=ctx.mesh.vertices[f[anchor.corner]],b=ctx.mesh.vertices[f[(anchor.corner+1)%f.length]],mid=a.clone().lerp(b,.55);
  const point=new THREE.BufferGeometry().setFromPoints([a]),edge=new THREE.BufferGeometry().setFromPoints([a,mid]);
  for(const marker of [new THREE.Points(point,new THREE.PointsMaterial({color,size:13,sizeAttenuation:false,depthWrite:false,depthTest:false})),new THREE.Line(edge,new THREE.LineBasicMaterial({color,depthWrite:false,depthTest:false}))]){
   marker.name='BoxLab UV clone anchor';marker.renderOrder=30;marker.matrixAutoUpdate=false;marker.matrix.copy(overlay.matrixWorld);marker.raycast=()=>{};ctx.scene.add(marker);anchorMarkers.push(marker);
  }
 }
 function finishClone(){
  if(!clone)return;
  clearAnchors();clone=null;clonePanel.hidden=true;group.classList.remove("uv-clone-open");cloneOriginal.setAttribute('aria-pressed','false');restoreGrid();
  if(overlay&&report)colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);
 }
 function drawClone(){
  if(!clone?.result||!overlay)return;
  const a=overlay.geometry.getAttribute('uv');a.array.set(clone.original?baseUV:clone.grid);a.needsUpdate=true;
 }
 function clonePick(face,e){
  const f=ctx.mesh.faces[face],rect=ctx.canvas.getBoundingClientRect();
  let best=null,dist=28,second=Infinity;
  f.forEach((vi,j)=>{
   const p=ctx.mesh.vertices[vi].clone().applyMatrix4(overlay.matrixWorld).project(ctx.camera);
   const d=Math.hypot(e.clientX-(rect.left+(p.x+1)*rect.width/2),e.clientY-(rect.top+(1-p.y)*rect.height/2));
   if(d<dist){second=dist;dist=d;best=j;}else second=Math.min(second,d);
  });
  if(best===null||second-dist<3){cloneStatus.textContent='Tap just inside one clear face corner (zoom for precision).';return;}
  const anchor={face,corner:best};
  if(!clone.source){
   if(report.faceIslands[face]!==selected()){cloneStatus.textContent='Tap a corner of the selected source island.';return;}
   clone.source=anchor;markAnchor(anchor,0x57deff);
   cloneStatus.textContent='Source cyan dot/line follows face winding. Tap the corresponding corner of a different target island.';return;
  }
  if(clone.result)return;
  if(report.faceIslands[face]===selected()){cloneStatus.textContent='Choose a different target island.';return;}
  if(lockedFaces.has(face)){cloneStatus.textContent='Target chart is locked. Choose an unlocked target.';return;}
  const anchors={source:clone.source,target:anchor},result=cloneUV(anchors,clone.context);
  if(!result.ok){cloneStatus.textContent=result.reason||'Charts do not match.';return;}
  const candidate={...ctx.payload,uvCorners:result.uvCorners};
  if(lockedFaces.size&&!locksPreserved(candidate,inspectImportedUV(ctx.mesh,candidate,ctx.owner.topologySignature))){cloneStatus.textContent='Clone would change a locked chart.';return;}
  const grid=surfaceRelaxGrid(overlay.geometry,ctx.mesh,result.uvCorners);
  if(!grid){cloneStatus.textContent='Could not verify preview corner mapping.';return;}
  Object.assign(clone,{anchors,result,grid,sourceState:JSON.stringify([ctx.mesh.vertices,ctx.mesh.faces,ctx.mesh.faceGroups,ctx.payload])});markAnchor(anchor,0xf7a348);
  cloneStatus.textContent=`Matched ${result.targetFaces.length} face(s). Target now previews the exact source UV region. Apply intentionally overlaps the two islands.`;
  cloneOriginal.disabled=cloneApply.disabled=false;drawClone();
 }
 // Cut collects complete shared-edge paths across one or more Pencil
 // strokes. Stitch picks a single seam. The original native kernel owns the
 // private candidate and repack; unfinished cuts never alter the UV store.
 function releaseEdgeStroke(){
  if(!edgeStroke)return null;const d=edgeStroke;edgeStroke=null;
  if(d.controls)d.controls.enabled=d.enabled;
  try{if(d.canvas.hasPointerCapture(d.id))d.canvas.releasePointerCapture(d.id);}catch{}
  return d;
 }
 function eraseEdgeMarker(){if(edgeMarker){edgeMarker.removeFromParent();edgeMarker.geometry.dispose();edgeMarker.material.dispose();edgeMarker=null;}}
 function markEdgeDraft(){
  eraseEdgeMarker();if(!edgeEdit||!overlay)return;
  const picked=new Map([...edgeEdit.pairs,...(edgeStroke?.pairs||[])]);
  if(!picked.size)return;
  const points=[...picked.values()].flatMap(pair=>pair.map(i=>ctx.mesh.vertices[i]));
  const geometry=new THREE.BufferGeometry().setFromPoints(points);
  edgeMarker=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0x50e2ff,depthTest:true,depthWrite:false}));
  edgeMarker.name='BoxLab UV cut stitch draft';edgeMarker.matrixAutoUpdate=false;edgeMarker.matrix.copy(overlay.matrixWorld);edgeMarker.renderOrder=30;edgeMarker.raycast=()=>{};ctx.scene.add(edgeMarker);
 }
 function edgeFingerprint(c){return JSON.stringify([c.mesh.vertices,c.mesh.faces,c.mesh.faceGroups,c.payload]);}
 function drawEdge(){
  if(!edgeEdit||!overlay)return;const r=edgeEdit,candidate=r.result&&!r.original;
  const uv=overlay.geometry.getAttribute('uv');uv.array.set(candidate?r.grid:baseUV);uv.needsUpdate=true;
  colourSurfaceIslands(overlay.geometry,candidate?r.report:report,candidate?null:selected(),null,lockedFaces);
  setSeams(candidate?r.result.payload:ctx.payload,candidate?r.report:report);
  markEdgeDraft();
 }
 function clearEdgeCandidate(){
  if(!edgeEdit)return;edgeEdit.job?.cancel();edgeEdit.job=null;edgeEdit.result=null;edgeEdit.original=false;edgeOriginal.disabled=edgeApply.disabled=true;edgeOriginal.setAttribute('aria-pressed','false');
 }
 function finishEdge(){
  releaseEdgeStroke();eraseEdgeMarker();if(!edgeEdit)return;edgeEdit.job?.cancel();edgeEdit.picker.dispose();edgeEdit=null;edgePanel.hidden=true;group.classList.remove('uv-edge-open');edgeOriginal.setAttribute('aria-pressed','false');
  restoreGrid();if(overlay&&report){setSeams(ctx.payload,report);colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);}
 }
 function startEdge(kind){
  if(!ctx||edgeEdit||kind!=='curved-stitch'&&lockedFaces.size||surfaceIslandEditBlock(ctx.object,ctx.mesh,report))return;restoreStroke();
  colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);
  edgeEdit={kind,context:ctx,pairs:new Map(),picker:createSurfaceSeamPicker(ctx.mesh,ctx.canvas),fingerprint:edgeFingerprint(ctx),original:false};
  group.classList.add('uv-edge-open');edgePanel.hidden=false;clearEdgeCandidate();edgeStatus.textContent=kind==='cut'?'Pencil along shared edges; complete a boundary-to-boundary cut or loop. Lift to preview.':kind==='curved-stitch'?'Pencil trace every edge of the shared seam between two islands. Lift to preview; add missing seam edges if needed. Review checker and stretch before Apply.':'Pencil tap one seam between two coplanar flat UV islands.';
 }
 function sampleEdge(e){
  if(!edgeEdit||!edgeStroke||pick(e)===null)return;
  const pair=edgeEdit.picker.pick(e,ctx.camera,sourceBody);if(!pair)return;
  if(edgeEdit.kind==='stitch'&&edgeStroke.pairs.size)return;
  if(edgeEdit.kind==='curved-stitch'){const uses=report.edgeOwners.get(surfaceSeamKey(pair));if(uses?.length!==2||uses[0].fi===uses[1].fi||report.faceIslands[uses[0].fi]===report.faceIslands[uses[1].fi])return;if(uses.some(o=>lockedFaces.has(o.fi))){edgeStatus.textContent='Cannot stitch a locked chart.';return;}}
  edgeStroke.pairs.set(surfaceSeamKey(pair),pair);
 }
 function previewEdge(){
  const r=edgeEdit,now=getContext();if(!r||!now||now.object!==r.context.object||now.mesh!==r.context.mesh||now.payload!==r.context.payload||edgeFingerprint(now)!==r.fingerprint){close();return;}
  clearEdgeCandidate();
  const candidate=edgeUV(r.kind,[...r.pairs.values()],r.context);
  if(candidate?.changed&&candidate.payload){
   const nextReport=inspectImportedUV(ctx.mesh,candidate.payload,ctx.owner.topologySignature,{includeEdgeOwners:true}),grid=surfaceRelaxGrid(overlay.geometry,ctx.mesh,candidate.payload.uvCorners);
   if(grid&&nextReport.state==='ready'&&!nextReport.missingFaces){
    Object.assign(r,{result:candidate,report:nextReport,grid});edgeOriginal.disabled=edgeApply.disabled=false;
    edgeStatus.textContent=`${r.kind==='cut'?'Cut':'Stitch'} preview · ${report.islandCount} → ${nextReport.islandCount} islands · atlas repacked. Apply when ready.`;drawEdge();return;
   }
  }
  edgeStatus.textContent=candidate?.reason||'No UV change. Choose a different shared edge.';drawEdge();
 }
 async function previewCurvedStitch(){
  const r=edgeEdit;if(!r)return;clearEdgeCandidate();const job=curvedStitch([...r.pairs.values()],r.context);
  if(!job?.promise){edgeStatus.textContent=job?.reason||'Curved Stitch unavailable.';drawEdge();return;}
  r.job=job;edgeStatus.textContent='Re-unwrapping two adjacent islands…';drawEdge();
  try{
   const result=await job.promise;if(edgeEdit!==r||r.job!==job)return;
   const nextReport=inspectImportedUV(ctx.mesh,result.payload,ctx.owner.topologySignature,{includeEdgeOwners:true}),grid=surfaceRelaxGrid(overlay.geometry,ctx.mesh,result.payload.uvCorners);
   if(!grid||nextReport.state!=='ready'||nextReport.missingFaces)throw Error('Could not verify curved-stitch preview.');
   if(!locksPreserved(result.payload,nextReport))throw Error('Curved Stitch would change a locked chart.');
   Object.assign(r,{result,report:nextReport,grid});edgeOriginal.disabled=edgeApply.disabled=false;
   edgeStatus.textContent=`Curved Stitch preview · ${r.pairs.size} seam edge(s) · ${report.islandCount} → ${nextReport.islandCount} islands · stretch ${result.stretchBefore.toFixed(2)}× → ${result.stretchAfter.toFixed(2)}× · other charts retained`;drawEdge();
  }catch(error){if(edgeEdit===r&&r.job===job){clearEdgeCandidate();edgeStatus.textContent=error.message;drawEdge();}}
 }
 function edgeDown(e){
  if(edgeEdit.result||edgeEdit.job){consume(e);return;}
  if(pick(e)===null)return;consume(e);
  edgeStroke={id:e.pointerId,canvas:ctx.canvas,controls:ctx.controls,enabled:ctx.controls?.enabled,pairs:new Map(),x:e.clientX,y:e.clientY};
  if(edgeStroke.controls)edgeStroke.controls.enabled=false;
  try{ctx.canvas.setPointerCapture(e.pointerId);}catch{}
  sampleEdge(e);markEdgeDraft();
 }
 function edgeMove(e){
  if(edgeStroke?.id!==e.pointerId)return;consume(e);const d=edgeStroke,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(edgeEdit.kind!=='stitch'){const n=Math.min(64,Math.max(1,Math.ceil(Math.hypot(dx,dy)/6)));for(let i=1;i<=n;i++)sampleEdge({clientX:d.x+dx*i/n,clientY:d.y+dy*i/n});}
  d.x=e.clientX;d.y=e.clientY;markEdgeDraft();
 }
 function edgeUp(e){
  if(edgeStroke?.id!==e.pointerId)return;consume(e);if(edgeEdit.kind!=='stitch')sampleEdge(e);
  const d=releaseEdgeStroke();if(!d.pairs.size){drawEdge();return;}
  if(edgeEdit.kind==='stitch')edgeEdit.pairs.clear();
  for(const [key,pair] of d.pairs)edgeEdit.pairs.set(key,pair);
  if(edgeEdit.kind==='curved-stitch')void previewCurvedStitch();else previewEdge();
 }
 cutButton.addEventListener('click',()=>startEdge('cut'));
 stitchButton.addEventListener('click',()=>startEdge('stitch'));curvedStitchButton.addEventListener('click',()=>startEdge('curved-stitch'));
 control('edge-clear').addEventListener('click',()=>{if(!edgeEdit)return;releaseEdgeStroke();edgeEdit.pairs.clear();clearEdgeCandidate();drawEdge();edgeStatus.textContent='Draft cleared · draw shared edges again.';});
 control('edge-cancel').addEventListener('click',()=>{finishEdge();message('Cut/Stitch cancelled.');});
 edgeOriginal.addEventListener('click',()=>{if(!edgeEdit?.result)return;edgeEdit.original=!edgeEdit.original;edgeOriginal.setAttribute('aria-pressed',String(edgeEdit.original));drawEdge();});
 edgeApply.addEventListener('click',()=>{
  const r=edgeEdit,now=getContext();if(!r?.result||edgeApply.disabled)return;
  if(!now||now.object!==r.context.object||now.mesh!==r.context.mesh||now.payload!==r.context.payload||edgeFingerprint(now)!==r.fingerprint){close();return;}
  const result=r.kind==='curved-stitch'?r.result.apply():edgeUV(r.kind,[...r.pairs.values()],r.context,r.result.payload);
  if(result?.ok&&result.changed){const next=getContext(),body=next&&visibleBody(next);if(!next||!body){close();return;}if(rebuild(next,body))message('UV cut/stitch applied · Undo to restore.');}
  else{finishEdge();message(result?.reason||'No UV change.');}
 });
 function detach(){
  finishEdge();finishClone();finishRefine();finishRelax();
  if(overlay){overlay.removeFromParent();overlay.geometry.dispose();overlay.material.dispose();overlay=null;}
  if(lines){lines.removeFromParent();lines.geometry.dispose();lines.material.dispose();lines=null;}
  sourceBody=null;baseUV=null;
 }
 function visibleBody(c){return c.root?.children?.find(o=>o.userData?.kind==='body'&&o.visible!==false);}
 function rebuild(next,body){
  detach();ctx=next;
  report=inspectImportedUV(ctx.mesh,ctx.object.glbPassthrough,ctx.owner?.topologySignature,{includeEdgeOwners:true});
  if(report.state!=='ready'||report.mappedFaces!==report.faces){close();notice('Surface islands · complete matching UVs required');return false;}
  const settings=ctx.object.settings||{};
  if(settings.subd||Object.values(settings.mirror||{}).some(Boolean)||settings.meshRelax>0||settings.meshSmooth>0){close();notice('Surface islands · bake or disable live modifiers first');return false;}
  const geometry=makeSurfaceIslandGeometry(ctx.mesh,ctx.object.glbPassthrough,report,ctx.owner.buildUVPreviewGeometry);if(!geometry){close();notice('Surface islands · preview exceeds the supported UV budget');return false;}
  sourceBody=body;sourceBody.updateWorldMatrix(true,false);
  const material=new THREE.ShaderMaterial({side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:'attribute vec3 chartColor; varying vec3 tint; varying vec2 gridUV; void main(){tint=chartColor;gridUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec3 tint; varying vec2 gridUV; void main(){vec2 q=gridUV*16.0;vec2 cell=floor(q);float parity=mod(cell.x+cell.y,2.0);vec2 edge=min(fract(q),1.0-fract(q));float grid=1.0-smoothstep(0.025,0.075,min(edge.x,edge.y));vec3 rgb=mix(tint*0.30,tint,parity);rgb=mix(rgb,vec3(0.11),grid*0.6);gl_FragColor=vec4(rgb,1.0);}'});
  overlay=new THREE.Mesh(geometry,material);overlay.name='BoxLab UV surface islands';overlay.userData.kind='boxlab-uv-surface-islands';overlay.matrixAutoUpdate=false;overlay.matrix.copy(body.matrixWorld);ctx.scene.add(overlay);overlay.updateMatrixWorld(true);
  const seamGeometry=new THREE.BufferGeometry();seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seamPositions(ctx.mesh,ctx.object.glbPassthrough,report),3));
  lines=new THREE.LineSegments(seamGeometry,new THREE.LineBasicMaterial({color:0xffa342,depthTest:true,depthWrite:false}));lines.name='BoxLab UV surface seams';lines.matrixAutoUpdate=false;lines.matrix.copy(body.matrixWorld);lines.renderOrder=19;lines.raycast=()=>{};ctx.scene.add(lines);
  overlapBase=overlapDraft=null;
  baseUV=geometry.getAttribute('uv').array.slice();if(selectedFace!==null&&selectedFace>=report.faces)selectedFace=null;
  if(surfaceIslandEditBlock(ctx.object,ctx.mesh,report))mode='select';colourSurfaceIslands(geometry,report,selected(),null,lockedFaces);message();return true;
 }
 function restoreStroke(cancel=true){
  if(!stroke)return null;const s=stroke;stroke=null;overlapDraft=null;
  try{if(s.canvas.hasPointerCapture(s.id))s.canvas.releasePointerCapture(s.id);}catch{}
  if(s.controls)s.controls.enabled=s.enabled;
  if(cancel&&s.kind==='tweak'&&relax){relax.tweakDraft=null;sampleRelax();}
  if(cancel&&overlay&&baseUV){overlay.geometry.getAttribute('uv').array.set(baseUV);overlay.geometry.getAttribute('uv').needsUpdate=true;}
  return s;
 }
 function refresh(){
  if(!ctx)return;const next=getContext(),body=next&&visibleBody(next);
  if(!next||!body||next.object!==ctx.object||next.mesh!==ctx.mesh){close();return;}
  if(next.object.glbPassthrough!==ctx.payload||body!==sourceBody){restoreStroke();lockedFaces.clear();rebuild(next,body);}
 }
 function queueRefresh(){if(scheduled||!active())return;scheduled=true;queueMicrotask(()=>{scheduled=false;refresh();});}
 function close(){
  if(!active())return;restoreStroke();detach();ctx=report=null;overlapBase=overlapDraft=null;overlapOn=false;lockedFaces.clear();selectedFace=null;mode='select';group.hidden=true;group.classList.remove('uv-material-pick');details.classList.remove('uv-surface-islands-open');launch.setAttribute('aria-pressed','false');onActive(false);
 }
 function open(options={}){
  if(active()){close();return;}
  globalThis.__boxlabUVSurfaceSeams?.close?.();
  // Explicit transition to editing the committed layout ends any private
  // whole-mesh unwrap. Closing the seam drawing tool alone does not.
  const transitionNotice=beforeOpen();
  const next=getContext(),body=next&&visibleBody(next);if(!next||!body){notice('Surface islands · select a Base mesh with UVs');return;}
  selectedFace=null;mode='select';group.classList.toggle('uv-material-pick',options.materialPick===true);if(!rebuild(next,body)){group.classList.remove('uv-material-pick');return;}
  group.hidden=false;details.classList.add('uv-surface-islands-open');launch.setAttribute('aria-pressed','true');onActive(true);if(transitionNotice)notice(transitionNotice);
 }
 function pick(e){
  if(!overlay||!ctx.canvas)return null;
  const rect=ctx.canvas.getBoundingClientRect();if(!(rect.width&&rect.height))return null;
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,ctx.camera);
  const hit=ray.intersectObject(overlay,false)[0];if(!hit||!Number.isInteger(hit.faceIndex))return null;
  // An opaque/other visible object in front should not select a hidden island.
  const bodies=[];ctx.scene.traverse(o=>{if(o.visible!==false&&o.userData?.kind==='boxlab-inactive-body')bodies.push(o);});
  const front=ray.intersectObjects(bodies,false)[0];if(front&&front.distance<hit.distance-1e-5)return null;
  return overlay.geometry.userData.boxlabTriangleFaces[hit.faceIndex]??null;
 }
 function consume(e){e.preventDefault();e.stopImmediatePropagation();}
 function down(e){
  if(!active()||e.target!==ctx.canvas)return;
  if(e.pointerType==='touch'){if(edgeStroke){releaseEdgeStroke();drawEdge();}restoreStroke();message();return;}if(!e.isPrimary||!['pen','mouse'].includes(e.pointerType)||e.button!==0)return;
  if(edgeEdit){edgeDown(e);return;}const face=pick(e);if(face===null)return;
  consume(e);if(clone){clonePick(face,e);return;}if(relax){relaxPick(face,e);return;}if(refinement)return;const prior=selected();selectedFace=face;colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);
  if(prior!==selected()||mode==='select'||lockedIsland(selected())||surfaceIslandEditBlock(ctx.object,ctx.mesh,report)){mode='select';message();return;}
  const ids=report.faceIslands.flatMap((id,fi)=>id===selected()?[fi]:[]),centre=importedUVIslandCentre(ctx.object.glbPassthrough.uvCorners,ids);if(!centre)return;
  const rect=ctx.canvas.getBoundingClientRect();stroke={id:e.pointerId,x:e.clientX,y:e.clientY,face,selection:selected(),centre,size:Math.min(rect.width,rect.height),kind:mode,snap,canvas:ctx.canvas,controls:ctx.controls,enabled:ctx.controls?.enabled,moved:false,payload:ctx.payload};
  if(stroke.controls)stroke.controls.enabled=false;try{ctx.canvas.setPointerCapture(e.pointerId);}catch{}
 }
 function move(e){
  if(edgeEdit){edgeMove(e);return;}if(!stroke||e.pointerId!==stroke.id)return;consume(e);
  const s=stroke,dx=e.clientX-s.x,dy=e.clientY-s.y;if(!s.moved&&Math.hypot(dx,dy)<4)return;s.moved=true;
  if(s.kind==='tweak'&&relax){const op=surfaceUVDelta('move',dx,dy,s.size,false);relax.tweakDraft={seed:s.seed,u:op.u,v:op.v};sampleRelax();return;}
  s.operation=surfaceUVDelta(s.kind,dx,dy,s.size,s.snap);
  const g=overlay.geometry,a=g.getAttribute('uv'),ids=g.userData.boxlabTriangleFaces;
  for(let t=0;t<ids.length;t++)if(report.faceIslands[ids[t]]===s.selection)for(let i=0;i<3;i++){const k=t*3+i,p=surfaceUVPoint([baseUV[k*2],baseUV[k*2+1]],s.centre,s.operation);a.setXY(k,p[0],p[1]);}
  if(overlapOn){
   const uvCorners=report.faces>1024?ctx.payload.uvCorners:ctx.payload.uvCorners.map((face,fi)=>report.faceIslands[fi]===s.selection?face.map(p=>surfaceUVPoint(p,s.centre,s.operation)):face);
   overlapDraft=overlapCheck({...ctx.payload,uvCorners})||{state:'unavailable'};
  }
  a.needsUpdate=true;message(formatOp(s.operation));
 }
 function up(e){
  if(edgeEdit){edgeUp(e);return;}if(!stroke||e.pointerId!==stroke.id)return;consume(e);if(stroke.kind==='tweak'){restoreStroke(false);message('Review the private checker adjustment; Apply or Cancel.');return;}const s=restoreStroke();
  if(!s.moved||!s.operation){message();return;}
  const now=getContext();if(!now||now.object!==ctx.object||now.mesh!==ctx.mesh||now.payload!==s.payload){close();return;}
  const result=commit(s.operation,s.selection,now);if(result?.ok){const next=getContext(),body=next&&visibleBody(next);if(!next||!body){close();return;}selectedFace=s.face;if(rebuild(next,body))message(result.changed?'UV edit applied · Undo to restore.':'No UV change.');}else message(result?.reason||'UV edit refused.');
 }
 function cancel(e){if(edgeStroke&&(!e||e.pointerId===edgeStroke.id)){releaseEdgeStroke();drawEdge();return;}if(!stroke||e&&e.pointerId!==undefined&&e.pointerId!==stroke.id)return;if(e&&e.pointerId!==undefined)consume(e);restoreStroke();message('Cancelled.');}
 function startRelax(kind){
  if(!active()||(kind==='tweak'?tweakButton:relaxButton).disabled)return;
  restoreStroke();
  const island=selected(),plan=relaxUV(undefined,island,ctx);
  if(!plan?.sample){message(plan?.reason||'Relax unavailable.');return;}
  colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);
  relax={kind,plan,island,context:ctx,before:measureUVStretch(ctx.mesh,ctx.payload,report,{island}),original:false,pins:new Set(),editable:surfaceRelaxPinCandidates(plan,ctx.mesh),pinMode:false,markers:[]};
  if(kind==='tweak'&&!relax.editable.size){finishRelax();message('This island has no unambiguous visible interior points.');return;}
  relaxPanel.hidden=false;group.classList.add('uv-relax-open');relaxStrength.value='50';tweakRadius.value='3';relaxStrengthRow.hidden=kind==='tweak';tweakRadiusRow.hidden=kind!=='tweak';relaxPin.disabled=!relax.editable.size;relaxPin.setAttribute('aria-pressed','false');message(kind==='tweak'?'Drag changes the checker from the original layout.':'Adjust strength; Apply only when ready.');sampleRelax();drawRelaxMarkers();
 }
 relaxButton.addEventListener('click',()=>startRelax('relax'));
 tweakButton.addEventListener('click',()=>startRelax('tweak'));
 relaxStrength.addEventListener('input',sampleRelax);
 tweakRadius.addEventListener('input',sampleRelax);
 relaxPin.addEventListener('click',()=>{if(!relax)return;relax.pinMode=!relax.pinMode;relaxPin.setAttribute('aria-pressed',String(relax.pinMode));drawRelaxMarkers();message(relax.pinMode?'Pencil tap a white interior point to pin or unpin.':'Adjust strength; Apply only when ready.');});
 relaxPinClear.addEventListener('click',()=>{if(!relax)return;relax.pins.clear();drawRelaxMarkers();sampleRelax();message();});
 relaxOriginal.addEventListener('click',()=>{if(!relax)return;relax.original=!relax.original;relaxOriginal.setAttribute('aria-pressed',String(relax.original));drawRelax();});
 control('relax-cancel').addEventListener('click',()=>{finishRelax();message('UV adjustment cancelled.');});
 relaxApply.addEventListener('click',()=>{
  if(!relax||relaxApply.disabled)return;
  const now=getContext(),r=relax;
  if(!now||now.object!==r.context.object||now.mesh!==r.context.mesh||now.payload!==r.context.payload){close();return;}
  const result=relaxUV(r.settings,r.island,r.context);
  if(result?.ok&&result.changed){const next=getContext(),body=next&&visibleBody(next);if(!next||!body){close();return;}if(rebuild(next,body))message(r.kind==='tweak'?'UV Tweak applied · Undo to restore.':'UV island relaxed · Undo to restore.');}
  else relaxFeedback.textContent=result?.reason||'No UV change.';
 });
 refineButton.addEventListener('click',async()=>{
  if(!active()||refineButton.disabled)return;
  restoreStroke();
  const island=selected(),job=previewRefinement(island,ctx);
  if(!job?.promise){message(job?.reason||'Re-unwrap unavailable.');return;}
  colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);
  const r=refinement={job,original:false,context:ctx};
  refinePanel.hidden=false;refineStatus.textContent='Calculating local unwrap…';refineOriginal.disabled=refineApply.disabled=true;message();
  try{
   const result=await job.promise;if(refinement!==r)return;
   const payload={...ctx.payload,uvCorners:result.layout.uvCorners},nextReport=inspectImportedUV(ctx.mesh,payload,ctx.owner.topologySignature,{includeEdgeOwners:true}),grid=surfaceRelaxGrid(overlay.geometry,ctx.mesh,payload.uvCorners);
   if(!grid||nextReport.state!=='ready'||nextReport.missingFaces)throw Error('Could not verify surface preview.');
   if(!locksPreserved(payload,nextReport))throw Error('Re-unwrap would change a locked chart.');
   Object.assign(r,{result,payload,report:nextReport,grid});
   refineStatus.textContent=`${result.chartCount} resulting patch(es) · ${result.markedCount} marked seam(s) · neighboring islands retained`;
   refineOriginal.disabled=refineApply.disabled=false;drawRefine();
  }catch(error){if(refinement===r){finishRefine();message(error.message);}}
 });
 refineOriginal.addEventListener('click',()=>{if(!refinement?.result)return;refinement.original=!refinement.original;refineOriginal.setAttribute('aria-pressed',String(refinement.original));drawRefine();});
 control('refine-cancel').addEventListener('click',()=>{finishRefine();message('Re-unwrap cancelled.');});
 refineApply.addEventListener('click',()=>{
  if(!refinement?.result||refineApply.disabled)return;
  const r=refinement,now=getContext();
  if(!now||now.object!==r.context.object||now.mesh!==r.context.mesh||now.payload!==r.context.payload){close();return;}
  const result=r.result.apply();
  if(result?.ok&&result.changed){const next=getContext(),body=next&&visibleBody(next);if(!next||!body){close();return;}if(rebuild(next,body))message('UV island re-unwrapped · Undo to restore.');}
  else{finishRefine();message(result?.reason||'No UV change.');}
 });
 cloneButton.addEventListener('click',()=>{
  if(!active()||cloneButton.disabled)return;
  restoreStroke();colourSurfaceIslands(overlay.geometry,report,selected(),null,lockedFaces);clone={context:ctx,source:null,original:false};clonePanel.hidden=false;group.classList.add("uv-clone-open");cloneOriginal.disabled=cloneApply.disabled=true;
  cloneStatus.textContent='Tap one corner of the selected source island. Choose a corresponding target corner next; the following edge fixes winding.';message();
 });
 cloneOriginal.addEventListener('click',()=>{if(!clone?.result)return;clone.original=!clone.original;cloneOriginal.setAttribute('aria-pressed',String(clone.original));drawClone();});
 control('clone-cancel').addEventListener('click',()=>{finishClone();message('Clone cancelled.');});
 cloneApply.addEventListener('click',()=>{
  if(!clone?.result||cloneApply.disabled)return;
  const now=getContext(),r=clone;
  if(!now||now.object!==r.context.object||now.mesh!==r.context.mesh||now.payload!==r.context.payload){close();return;}
  if(r.sourceState!==JSON.stringify([now.mesh.vertices,now.mesh.faces,now.mesh.faceGroups,now.payload])){finishClone();message('Chart changed; pick the anchors again.');return;}
  const result=cloneUV(r.anchors,r.context,true);
  if(result?.ok&&result.changed){const next=getContext(),body=next&&visibleBody(next);if(!next||!body){close();return;}selectedFace=r.anchors.target.face;if(rebuild(next,body))message('Shared UVs applied · Undo to restore.');}
  else{finishClone();message(result?.reason||'No UV change.');}
 });
 lockButton.addEventListener('click',()=>{
  if(!active()||lockButton.disabled)return;restoreStroke();const id=selected(),unlock=lockedIsland(id);
  report.faceIslands.forEach((chart,face)=>{if(chart===id){if(unlock)lockedFaces.delete(face);else lockedFaces.add(face);}});
  mode='select';message(unlock?'Chart unlocked.':'Chart locked for this session.');
 });
 overlapButton.addEventListener('click',()=>{if(!active()||overlapButton.disabled)return;restoreStroke();overlapOn=!overlapOn;message();});
 snapButton.addEventListener('click',()=>{if(!active()||snapButton.disabled)return;restoreStroke();snap=!snap;message(snap?'Snap: 1/32 UV, 15°, 1/8 scale.':'Free UV transforms.');});
 for(const b of tools)b.addEventListener('click',()=>{restoreStroke();mode=b.dataset.island;message();});
 clear.addEventListener('click',()=>{restoreStroke();selectedFace=null;mode='select';colourSurfaceIslands(overlay.geometry,report,null,null,lockedFaces);message();});
 control('material-zone').addEventListener('click',()=>{
  if(!active()||control('material-zone').disabled)return;
  const now=getContext();
  if(!now||now.object!==ctx.object||now.mesh!==ctx.mesh||now.payload!==ctx.payload){close();return;}
  const target=materialZoneForFaces(selectedFaces());
  if(!target){message('This island is not a valid material zone. Check the native UV layout.');return;}
  close();openMaterialZone(target);
 });
 group.querySelector('[data-island="done"]').addEventListener('click',close);launch.addEventListener('click',open);
 window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancel,true);window.addEventListener('lostpointercapture',cancel,true);window.addEventListener('blur',()=>cancel(),true);window.addEventListener('boxlab-bridge-state',queueRefresh);window.addEventListener('boxlab-tool-session-change',e=>{if(active()&&e.detail?.id==='uv-tools'&&!e.detail.active)close();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 return {open,close,refresh,get active(){return active();},get selectedIsland(){return selected();}};
}
