import {createRefinementCache,hasMeshRefinement,meshRefinementBlock,nativeRefinementStackBlock} from './whole-mesh-refine.js?v=0.36.18.1494';
import {addKeepShapeEdges,removeKeepShapeEdges} from './subd-keep-shape-edges.js?v=0.36.18.1340';
import {bindViewportSizing} from './viewport-sizing.js?v=0.36.18.1005';
import * as THREE from 'three';
import {createViewportGrid} from './viewport-grid.js?v=0.36.18.1478';
import {pickScreenEdges} from './edge-screen-picking.js?v=0.36.18.1144';
import {createCageBatch,updateCageBatches,addMirrorCageBatch} from './cage-render-batches.js?v=0.36.18.930';
import { scaffoldLoopCandidates } from './scaffold-loop-candidates.js?v=0.36.18.761';
import { FreeOrbitControls as OrbitControls } from './free-orbit-controls.js?v=0.36.18.1178';
import {createThreeFingerCommands} from './three-finger-commands.js?v=0.36.18.1010';
import { EditableMesh } from './mesh.js?v=0.12';
import { subdivide, subdivideWithCornerUVs, directionalSubdCheck } from './subdivision.js?v=0.36.18.1340';
import { createSubdDisplayCache, subdCornerUVPreviewSource } from './subd-display-cache.js?v=0.36.18.1486';
const subdDisplayCache=createSubdDisplayCache(subdivide,applyMirror,subdivideWithCornerUVs);
import { applyMirror,mirrorOffset,mirrorInputValue } from './mirror.js?v=0.36.18.1486';
import { downloadOBJ } from './export.js?v=0.12';
import { History } from './history.js?v=0.12';
import { nearestCrossObjectSnap, componentSnapDelta } from './cross-object-snap-core.js?v=0.36.18.325';

const VERSION='0.35.1';
const canvas=document.querySelector('#viewport'),wrap=document.querySelector('#viewportWrap');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x111318);
const camera=new THREE.PerspectiveCamera(42,1,.01,100);camera.position.set(4.2,3.1,4.6);
globalThis.__boxlabPencilOrbitGate?.beginOrbitRegistration?.();
let controls;
try{
  controls=new OrbitControls(camera,canvas);
}finally{
  globalThis.__boxlabPencilOrbitGate?.endOrbitRegistration?.();
}
controls.enableDamping=false;controls.target.set(0,0,0);controls.touches.ONE=THREE.TOUCH.ROTATE;controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;controls.screenSpacePanning=true;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.minPolarAngle=.001;controls.maxPolarAngle=Math.PI-.001;
globalThis.__boxlabPerformance?.observeNavigation?.(controls,canvas);
const baseHemisphere=new THREE.HemisphereLight(0xeaf2ff,0x1d2430,1.2),key=new THREE.DirectionalLight(0xffffff,3.2);key.position.set(4,7,5);scene.add(baseHemisphere,key);Object.assign(globalThis.__boxlabBridgeState ||= {},{camera,controls,scene,renderer,baseHemisphere,key});const grid=createViewportGrid();scene.add(grid);const originAxes=new THREE.AxesHelper(.9);originAxes.material.depthTest=false;originAxes.renderOrder=20;scene.add(originAxes);

let mesh=EditableMesh.cube(1),selectionMode='face',toolMode='move',selection=null,multiSelectEnabled=false;
let subdAxes=null,subdEnabled=false,subdFlat=false,subdLevel=1,showCage=true,activeLoopSlides=[],activeLoopSlide=null,selectedEdgeCutT=.5,directTool=null,axisSnapEnabled=false,inferenceSnapEnabled=false;
const mirrorAxes={x:false,y:false,z:false},history=new History(60),root=new THREE.Group();scene.add(root);globalThis.__boxlabBridgeState.root=root;
const baseMaterial=new THREE.MeshStandardMaterial({color:0x9daabd,roughness:.78,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
const subdMaterial=new THREE.MeshStandardMaterial({color:0xbac5d4,roughness:.72,metalness:0,side:THREE.DoubleSide});
const selectedMaterial=new THREE.MeshBasicMaterial({color:0xff615f,transparent:true,opacity:.78,side:THREE.DoubleSide,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const vertexMaterial=new THREE.MeshBasicMaterial({color:0xf2f5fa}),selectedVertexMaterial=new THREE.MeshBasicMaterial({color:0xff615f}),edgeMaterial=new THREE.LineBasicMaterial({color:0xd5deeb,transparent:true,opacity:.9});
const axisLineMaterials={x:new THREE.LineBasicMaterial({color:0xff4a45,depthTest:false}),y:new THREE.LineBasicMaterial({color:0x55d66b,depthTest:false}),z:new THREE.LineBasicMaterial({color:0x4f86ff,depthTest:false}),neutral:new THREE.LineBasicMaterial({color:0xffffff,depthTest:false})};
const axisOverlayMaterials={x:new THREE.MeshBasicMaterial({color:0xff4a45,depthTest:false}),y:new THREE.MeshBasicMaterial({color:0x55d66b,depthTest:false}),z:new THREE.MeshBasicMaterial({color:0x4f86ff,depthTest:false}),neutral:new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false})};
const selectedEdgeLineMaterial=new THREE.LineBasicMaterial({color:0xff615f,depthTest:false}),selectedEdgeOverlayMaterial=new THREE.MeshBasicMaterial({color:0xff615f,depthTest:false});
function selectionAppearance(){return globalThis.__boxlabGeneralSettings?.get?.()||{hoverSelection:true,hoverColor:'#50efc6',edgeAxisColors:true,selectionColor:'#ff615f'};}
function applySelectionAppearance(){const settings=selectionAppearance(),color=settings.selectionColor;selectedMaterial.color.set(color);selectedVertexMaterial.color.set(color);selectedEdgeLineMaterial.color.set(color);selectedEdgeOverlayMaterial.color.set(color);renderMesh();}
window.addEventListener('boxlab-general-settings-change',applySelectionAppearance);
const activeLoopMaterial=new THREE.LineBasicMaterial({color:0x62d8ff,transparent:true,opacity:1,depthTest:false}),currentLoopMaterial=new THREE.LineBasicMaterial({color:0xffe14a,transparent:true,opacity:1,depthTest:false}),creaseEdgeMaterial=new THREE.LineBasicMaterial({color:0xffb65c,transparent:true,opacity:1}),mirrorEdgeMaterial=new THREE.LineBasicMaterial({color:0x8791a2,transparent:true,opacity:.32});
const raycaster=new THREE.Raycaster();raycaster.params.Line.threshold=.09;const pointer=new THREE.Vector2();let drag=null,backgroundTap=null,vertexHold=null,edgeHold=null,edgeHoldCycle=null,faceHold=null,componentTapIntent=null;
const EDIT_DRAG_THRESHOLD=8,INFERENCE_SNAP_PX=10,PLANE_EPSILON=1e-5,TAP_MAX_MS=320,TAP_MAX_MOVE=12,EDGE_HOLD_MS=420,EDGE_HOLD_MOVE=7,EDGE_SCRUB_STEP=32,SELECTION_SCRUB_LOCK=18,SELECTION_VERTICAL_STEP=30,WORLD_AXES={x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)};
const gesture={active:false,maxTouches:0,startedAt:0,starts:new Map(),moved:false};

const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function gestureDebug(stage,detail=null){globalThis.__boxlabGestureDebug?.log?.(stage,detail);}
function selectionIndices(sel=selection){if(!sel||sel.type==='object')return[];return sel.indices?.length?[...sel.indices]:Number.isInteger(sel.index)?[sel.index]:[];}
function selectionHas(type,index){return selection?.type===type&&selectionIndices().includes(index);}
function makeSelection(type,indices,primary=null){const clean=[...new Set(indices)].sort((a,b)=>a-b);if(!clean.length)return null;const p=primary!==null&&clean.includes(primary)?primary:clean[clean.length-1];return{type,index:p,indices:clean};}
function cancelEdgeHold(pointerId=null){
  if(!edgeHold)return;
  if(pointerId!==null&&edgeHold.pointerId!==pointerId)return;
  clearTimeout(edgeHold.timer);
  edgeHold=null;
}
function resetEdgeHoldCycle(){edgeHoldCycle=null;}
function sameEdgeSelectionSignature(indices){
  return [...new Set(indices||[])].sort((a,b)=>a-b).join(',');
}
function edgeEndpointHints(seedIndex,vertex){
  const edges=mesh.edges(),out=[];
  edges.forEach((edge,index)=>{
    if(index===seedIndex||!edge)return;
    if(edge.a===vertex||edge.b===vertex)out.push(index);
  });
  return out;
}
function invokeEdgeSelector(buttonId,seedIndices){
  const original=selection?.type==='edge'?[...selectionIndices()]:[];
  selection=makeSelection('edge',seedIndices,seedIndices.at(-1)??null);
  renderMesh();
  const button=document.querySelector(buttonId);
  if(button)button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  const result=selection?.type==='edge'?[...selectionIndices()]:[];
  selection=makeSelection('edge',original,original.at(-1)??null);
  renderMesh();
  return result;
}
function edgeIndexByVertices(a,b){
  const edges=mesh.edges(),key=mesh.edgeKey(a,b);
  for(let i=0;i<edges.length;i++){
    const edge=edges[i];
    if(edge&&mesh.edgeKey(edge.a,edge.b)===key)return i;
  }
  return null;
}
function faceBoundaryCandidatesForEdge(seedIndex){
  const edges=mesh.edges(),seed=edges[seedIndex];
  if(!seed)return[];
  const out=[];
  for(const faceIndex of seed.faces||[]){
    const face=mesh.faces[faceIndex];
    if(!Array.isArray(face)||face.length<3)continue;
    const indices=[];
    let valid=true;
    for(let i=0;i<face.length;i++){
      const edgeIndex=edgeIndexByVertices(face[i],face[(i+1)%face.length]);
      if(!Number.isInteger(edgeIndex)){valid=false;break;}
      indices.push(edgeIndex);
    }
    if(valid&&indices.includes(seedIndex)&&indices.length>=3)out.push(indices);
  }
  return out;
}
function collectEdgeHoldCandidates(seedIndex){
  const candidates=[],seen=new Set(),edges=mesh.edges(),seed=edges[seedIndex];
  if(!seed)return candidates;
  const add=(kind,indices)=>{
    const clean=[...new Set(indices||[])].filter(Number.isInteger).sort((a,b)=>a-b);
    if(clean.length<=1||!clean.includes(seedIndex))return;
    const signature=sameEdgeSelectionSignature(clean);
    if(seen.has(signature))return;
    seen.add(signature);candidates.push({kind,indices:clean});
  };

  for(const perimeter of scaffoldLoopCandidates(mesh,seedIndex))add('Scaffold Boundary',perimeter);

  add('Loop',invokeEdgeSelector('#selectLoopBtn',[seedIndex]));

  const hintsA=edgeEndpointHints(seedIndex,seed.a);
  const hintsB=edgeEndpointHints(seedIndex,seed.b);
  for(const hint of hintsA)add('Loop',invokeEdgeSelector('#selectLoopBtn',[hint,seedIndex]));
  for(const hint of hintsB)add('Loop',invokeEdgeSelector('#selectLoopBtn',[seedIndex,hint]));
  for(const a of hintsA)for(const b of hintsB){
    add('Loop',invokeEdgeSelector('#selectLoopBtn',[a,seedIndex,b]));
  }

  for(const perimeter of faceBoundaryCandidatesForEdge(seedIndex)){
    add('Face Boundary',perimeter);
  }

  add('Boundary',invokeEdgeSelector('#selectBoundaryBtn',[seedIndex]));
  add('Ring',invokeEdgeSelector('#selectRingBtn',[seedIndex]));
  return candidates;
}
function applyEdgeHoldCandidate(hold,index){
  if(!hold?.candidates?.length)return false;
  const next=THREE.MathUtils.clamp(index,0,hold.candidates.length-1);
  hold.candidateIndex=next;
  const candidate=hold.candidates[next];
  const merged=[...new Set([...(hold.baseIndices||[]),...candidate.indices])];
  selection=makeSelection('edge',merged,hold.edgeIndex);
  renderMesh();
  const sameKind=hold.candidates.filter(item=>item.kind===candidate.kind);
  const number=hold.candidates.slice(0,next+1).filter(item=>item.kind===candidate.kind).length;
  const status=document.querySelector('#selectionStatus');
  if(status)status.textContent=`${candidate.kind} ${number}/${sameKind.length} • ${next+1}/${hold.candidates.length} candidates • + ${hold.baseIndices?.length||0} kept • release to keep`;
  gestureDebug('EDGE PREVIEW',{kind:candidate.kind,index:next+1,total:hold.candidates.length,candidateCount:candidate.indices.length,baseCount:hold.baseIndices?.length||0,resultCount:merged.length});
  return true;
}
function cancelFaceHold(pointerId=null){
  if(!faceHold)return;
  if(pointerId!==null&&faceHold.pointerId!==pointerId)return;
  clearTimeout(faceHold.timer);
  faceHold=null;
}
function invokeFaceSelector(buttonId,seedIndex){
  const original=selection?.type==='face'?[...selectionIndices()]:[];
  selection=makeSelection('face',[seedIndex],seedIndex);
  renderMesh();
  const button=document.querySelector(buttonId);
  if(button)button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  const result=selection?.type==='face'?[...selectionIndices()]:[];
  selection=makeSelection('face',original,original.at(-1)??null);
  renderMesh();
  return result;
}
function collectFaceHoldCandidates(seedIndex){
  const defs=[
    {kind:'Face Loop',button:'#selectLoopBtn'},
    {kind:'Face Ring',button:'#selectRingBtn'},
    {kind:'Coplanar',button:'#selectCoplanarRegionBtn'},
    {kind:'Connected',button:'#selectConnectedShellBtn'}
  ],candidates=[],seen=new Set();
  for(const def of defs){
    const indices=[...new Set(invokeFaceSelector(def.button,seedIndex))].filter(Number.isInteger).sort((a,b)=>a-b);
    if(indices.length<=1||!indices.includes(seedIndex))continue;
    const signature=indices.join(',');
    if(seen.has(signature))continue;
    seen.add(signature);
    candidates.push({kind:def.kind,indices});
  }
  return candidates;
}
function applyFaceHoldCandidate(hold,index){
  if(!hold?.candidates?.length)return false;
  const next=THREE.MathUtils.clamp(index,0,hold.candidates.length-1);
  hold.candidateIndex=next;
  const candidate=hold.candidates[next],merged=[...new Set([...hold.baseIndices,...candidate.indices])];
  selection=makeSelection('face',merged,hold.faceIndex);
  renderMesh();
  const status=document.querySelector('#selectionStatus');
  if(status)status.textContent=`${candidate.kind} • ${next+1}/${hold.candidates.length} • hold + drag sideways to browse • release to keep`;
  gestureDebug('FACE PREVIEW',{kind:candidate.kind,index:next+1,total:hold.candidates.length});
  return true;
}

function applyVerticalSelectionScrub(hold,dy){
  const type=hold?.type||selectionMode;
  const base=[...new Set(hold?.gestureBaseIndices||[])].filter(Number.isInteger);
  if(!['vertex','edge','face'].includes(type)||!base.length)return false;
  // Face/Edge vertical browsing has a neutral band so reversing to the hold
  // point restores its fixed base; Vertex retains its existing feel.
  const neutral=(type==='face'||type==='edge')&&Math.abs(dy)<SELECTION_SCRUB_LOCK;
  const direction=neutral?'base':dy<0?'grow':'shrink';
  const steps=neutral?0:Math.max(1,Math.round(Math.abs(dy)/SELECTION_VERTICAL_STEP));
  if(hold.verticalDirection===direction&&hold.verticalSteps===steps)return true;
  selection=makeSelection(type,base,base.at(-1)??null);
  renderMesh();
  const button=steps?document.querySelector(direction==='grow'?'#growSelectionBtn':'#shrinkSelectionBtn'):null;
  if(steps&&!button)return false;
  for(let i=0;i<steps;i++)button.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  hold.verticalDirection=direction;
  hold.verticalSteps=steps;
  const status=document.querySelector('#selectionStatus');
  if(status)status.textContent=neutral?'Starting selection • drag UP / DOWN • release to keep':`${direction==='grow'?'Grow':'Shrink'} ×${steps} • drag vertically • release to keep`;
  gestureDebug('SELECTION VERTICAL SCRUB',{type,direction,steps,pid:hold.pointerId});
  return true;
}
function cancelVertexHold(pointerId=null){
  if(!vertexHold)return;
  if(pointerId!==null&&vertexHold.pointerId!==pointerId)return;
  clearTimeout(vertexHold.timer);
  vertexHold=null;
}
function armVertexHold(event,vertexIndex){
  if(selectionMode!=='vertex'||directTool||event.pointerType==='touch'||!event.isPrimary||!Number.isInteger(vertexIndex))return;
  cancelVertexHold();
  const hold={
    type:'vertex',pointerId:event.pointerId,vertexIndex,startX:event.clientX,startY:event.clientY,
    fired:false,timer:null,gestureBaseIndices:[],verticalDirection:null,verticalSteps:0
  };
  hold.timer=setTimeout(()=>{
    if(vertexHold!==hold)return;
    if(drag?.pointerId===hold.pointerId){
      if(drag.armed){cancelVertexHold(hold.pointerId);return;}
      drag=null;controls.enabled=true;
      try{canvas.releasePointerCapture?.(hold.pointerId);}catch{}
    }
    if(componentTapIntent?.pointerId===hold.pointerId)componentTapIntent=null;
    hold.gestureBaseIndices=selection?.type==='vertex'?[...selectionIndices()]:[hold.vertexIndex];
    if(!hold.gestureBaseIndices.length)hold.gestureBaseIndices=[hold.vertexIndex];
    hold.fired=true;
    const status=document.querySelector('#selectionStatus');
    if(status)status.textContent='Vertex Grow / Shrink • drag UP / DOWN • release to keep';
    gestureDebug('VERTEX HOLD FIRED',{vertex:hold.vertexIndex,pid:hold.pointerId,count:hold.gestureBaseIndices.length});
  },EDGE_HOLD_MS);
  vertexHold=hold;
  gestureDebug('VERTEX HOLD ARMED',{vertex:vertexIndex,pid:event.pointerId});
}

function armFaceHold(event,faceIndex){
  gestureDebug('FACE HOLD REQUEST',{mode:selectionMode,direct:directTool||'none',pointer:event.pointerType,primary:event.isPrimary,face:faceIndex,pid:event.pointerId});
  if(selectionMode!=='face'||directTool||event.pointerType==='touch'||!event.isPrimary||!Number.isInteger(faceIndex)){gestureDebug('FACE HOLD REJECT');return;}
  cancelFaceHold();
  const base=selection?.type==='face'?[...selectionIndices()]:[];
  const hold={type:'face',pointerId:event.pointerId,faceIndex,startX:event.clientX,startY:event.clientY,fired:false,timer:null,baseIndices:base,candidates:[],candidateIndex:0,gestureBaseIndices:[],scrubAxis:null,verticalDirection:null,verticalSteps:0};
  hold.timer=setTimeout(()=>{
    if(faceHold!==hold)return;
    gestureDebug('FACE HOLD TIMER',{face:hold.faceIndex,pid:hold.pointerId,drag:drag?.kind||'none',armed:!!drag?.armed});
    if(drag?.pointerId===hold.pointerId){
      if(drag.armed){gestureDebug('FACE HOLD LOST TO DRAG',{pid:hold.pointerId});cancelFaceHold(hold.pointerId);return;}
      drag=null;controls.enabled=true;
      try{canvas.releasePointerCapture?.(hold.pointerId);}catch{}
    }
    if(componentTapIntent?.pointerId===hold.pointerId)componentTapIntent=null;
    const original=selection?.type==='face'?[...selectionIndices()]:[];
    gestureDebug('FACE CANDIDATES START',{face:hold.faceIndex});
    hold.candidates=collectFaceHoldCandidates(hold.faceIndex);
    gestureDebug('FACE CANDIDATES',{count:hold.candidates.length,kinds:hold.candidates.map(x=>x.kind)});
    hold.gestureBaseIndices=[...original];
    hold.fired=true;
    gestureDebug('FACE HOLD FIRED',{face:hold.faceIndex,candidates:hold.candidates.length});
    if(hold.candidates.length){
      applyFaceHoldCandidate(hold,0);
    }else{
      selection=makeSelection('face',original,original.at(-1)??null);
      renderMesh();
      const status=document.querySelector('#selectionStatus');
      if(status)status.textContent='Face Grow / Shrink • drag UP / DOWN • release to keep';
    }
  },EDGE_HOLD_MS);
  faceHold=hold;
  gestureDebug('FACE HOLD ARMED',{face:faceIndex,pid:event.pointerId});
}
function armEdgeHold(event,edgeIndex){
  if(selectionMode!=='edge'||directTool||event.pointerType==='touch'||!event.isPrimary||!Number.isInteger(edgeIndex))return;
  cancelEdgeHold();
  const baseAtPointerDown=selection?.type==='edge'?[...selectionIndices()]:[];
  const hold={type:'edge',pointerId:event.pointerId,edgeIndex,startX:event.clientX,startY:event.clientY,fired:false,timer:null,baseIndices:baseAtPointerDown,restoreIndices:[...baseAtPointerDown],candidates:[],candidateIndex:0,gestureBaseIndices:[],scrubAxis:null,verticalDirection:null,verticalSteps:0};
  hold.timer=setTimeout(()=>{
    if(edgeHold!==hold)return;
    if(drag?.pointerId===hold.pointerId){
      if(drag.armed){cancelEdgeHold(hold.pointerId);return;}
      drag=null;controls.enabled=true;
      try{canvas.releasePointerCapture?.(hold.pointerId);}catch{}
    }
    const original=selection?.type==='edge'?[...selectionIndices()]:[];
    gestureDebug('EDGE CANDIDATES START',{edge:hold.edgeIndex,pid:hold.pointerId,original:[...original]});
    hold.candidates=collectEdgeHoldCandidates(hold.edgeIndex);
    selection=makeSelection('edge',original,original.at(-1)??null);
    renderMesh();
    gestureDebug('EDGE CANDIDATES',{count:hold.candidates.length,kinds:hold.candidates.map(x=>x.kind),sizes:hold.candidates.map(x=>x.indices.length)});
    hold.gestureBaseIndices=[...original];
    hold.fired=true;
    if(hold.candidates.length){
      applyEdgeHoldCandidate(hold,0);
    }else{
      selection=makeSelection('edge',original,original.at(-1)??null);
      renderMesh();
      const status=document.querySelector('#selectionStatus');
      if(status)status.textContent='Edge Grow / Shrink • drag UP / DOWN • release to keep';
    }
  },EDGE_HOLD_MS);
  edgeHold=hold;
}
function selectionCount(){return selection?.type==='object'?1:selectionIndices().length;}
globalThis.__boxlabModelessSelection={
  yieldToPaint:(pointerId)=>{
    if(drag?.pointerId===pointerId||globalThis.__boxlabModelessSelection.browsing(pointerId))return false;
    cancelVertexHold(pointerId);cancelFaceHold(pointerId);cancelEdgeHold(pointerId);
    return true;
  },
  ownsPointer:(pointerId)=>vertexHold?.pointerId===pointerId||faceHold?.pointerId===pointerId||edgeHold?.pointerId===pointerId,
  browsing:(pointerId)=>(vertexHold?.pointerId===pointerId&&!!vertexHold.fired)||(faceHold?.pointerId===pointerId&&!!faceHold.fired)||(edgeHold?.pointerId===pointerId&&!!edgeHold.fired)
};
let manuallyLockedMode=null,manualLockSawSelection=false,inferredModeClick=false;
function releaseManualModeLock(){manuallyLockedMode=null;manualLockSawSelection=false;syncSelectionModeButtons();}
function clearSelection(){selection=null;selectedEdgeCutT=.5;releaseManualModeLock();}
function toggleSelection(hit){if(!hit||hit.type==='object'){selection=hit;return;}const current=selection?.type===hit.type?selectionIndices():[],set=new Set(current);if(set.has(hit.index))set.delete(hit.index);else set.add(hit.index);selection=makeSelection(hit.type,[...set],hit.index);}
function selectAllCurrent(){setDirectTool(null);if(selectionMode==='object')selection={type:'object',index:0};else{const n=selectionMode==='vertex'?mesh.vertices.length:selectionMode==='edge'?mesh.edges().length:mesh.faces.length;selection=makeSelection(selectionMode,Array.from({length:n},(_,i)=>i),n?0:null);}renderMesh();}
function clearGroup(group){const disposed=new Set();while(group.children.length){const child=group.children.pop();if(child.children?.some(c=>['boxlab-keep-shape-edges','boxlab-refinement-preview-edges'].includes(c.userData?.kind)))removeKeepShapeEdges(child);globalThis.__boxlabRenderModes?.clear?.(child);if(child.isInstancedMesh)child.dispose();if(child.geometry&&child.geometry!==group.userData?.activeSubdGeometry?.geometry&&!disposed.has(child.geometry)){disposed.add(child.geometry);child.geometry.dispose();}if(child.material?.userData?.disposable)child.material.dispose();}}
const refineBaseDisplay=createRefinementCache();
function refinementInputs(){
 return {meshRelax:document.querySelector('#wholeMeshRelax')?.value,meshSmooth:document.querySelector('#wholeMeshSmooth')?.value,subd:subdEnabled,mirror:mirrorAxes};
}
function refinementBase(){
 return refineBaseDisplay(mesh,globalThis.__boxlabObjectManager?.activeObject?.(),refinementInputs());
}
function refinementPreviewActive(){
 return hasMeshRefinement(refinementInputs())&&!meshRefinementBlock(globalThis.__boxlabObjectManager?.activeObject?.(),mesh,{settings:refinementInputs()});
}
function modifiedBaseMesh(evaluated=mesh){return applyMirror(evaluated,mirrorAxes);}
function activeMirrorAxes(){return Object.keys(mirrorAxes).filter(a=>mirrorAxes[a]);}
function activeSubdUVSource(){
 if(!subdEnabled)return null;
 const manager=globalThis.__boxlabObjectManager,object=manager?.objects?.find(item=>item.id===manager.activeId),signature=globalThis.__boxlabExportAs?.topologySignature;
 return subdCornerUVPreviewSource(mesh,object,subdLevel,mirrorAxes,signature,globalThis.__boxlabExportAs?.maxUVPreviewCorners??20000,subdFlat?subdAxes:null);
}
function modifiedSubdDisplayResult(readOnly=false){
 const base=refinementBase(),source=activeSubdUVSource();let result=null;
 if(source){try{result=subdDisplayCache.getWithCornerUVs(mesh,subdLevel,mirrorAxes,source.payload.uvCorners,subdFlat,subdAxes);}catch{result=null;}}
 const axisHint=subdAxes&&subdFlat&&typeof document!=='undefined'?document.getElementById('subdAxisHint'):null;
 const display=result?.display||subdDisplayCache.get(base,subdLevel,mirrorAxes,subdFlat,subdAxes);
 if(axisHint){
  const {error,corners}=directionalSubdCheck(base,subdAxes);
  const hint=error?error+' No cuts applied.':
   !subdAxes.some(Boolean)?'No cuts: all axis levels are 0.':
   corners===base.faces.length*4?'No cuts in these directions on this mesh.':
   display.faces.length+' preview quads · 0 leaves a direction unchanged.';
  if(axisHint.textContent!==hint)axisHint.textContent=hint;
 }
 if(readOnly)globalThis.__boxlabPerformance?.cache?.(subdDisplayCache.hit);
 const uvPayload=result?{...source.payload,uvTopologySignature:source.topologySignature(display),uvCorners:result.cornerUVs}:null;
 return{display,uvPayload,keepShape:subdFlat};
}
function modifiedSubdMesh(readOnly=false){const display=modifiedSubdDisplayResult(readOnly).display;return readOnly?display:display.clone();}
function clearLoopSlide(){activeLoopSlides=[];activeLoopSlide=null;const input=document.querySelector('#loopSlide');if(input)input.disabled=true;}
function setActiveLoopGroup(group){activeLoopSlide=group||null;const input=document.querySelector('#loopSlide');if(!input)return;if(!activeLoopSlide?.length){input.disabled=true;return;}const pct=Math.round((activeLoopSlide[0].position??.5)*100);input.value=String(pct);input.disabled=false;document.querySelector('#loopSlideOut').textContent=`${pct}%`;}
function syncSelectionModeButtons(){if(manuallyLockedMode){if(selectionIndices().length)manualLockSawSelection=true;else if(manualLockSawSelection){manuallyLockedMode=null;manualLockSawSelection=false;}}document.querySelectorAll('#selectionModes button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===selectionMode);b.classList.toggle('mode-locked',b.dataset.mode===manuallyLockedMode);});}
function syncTransformButtons(){document.querySelectorAll('#toolModes button').forEach(b=>b.classList.toggle('active',!directTool&&b.dataset.tool===toolMode));}
function setDirectTool(tool){if(globalThis.__boxlabObjectManager?.activeObject?.()?.vertexPaint)tool=null;const previous=directTool;directTool=tool||null;if(previous==='loopCut'&&directTool!=='loopCut')clearLoopSlide();if(directTool){multiSelectEnabled=false;const toggle=document.querySelector('#multiSelectToggle');if(toggle)toggle.checked=false;}if(directTool==='loopCut'||directTool==='crease'){selectionMode='edge';clearSelection();}else if(directTool==='extrude'||directTool==='inset'){const keepFaces=selectionMode==='face'&&selection?.type==='face';selectionMode='face';if(!keepFaces)clearSelection();}else if(directTool==='addVertex'||directTool==='vertexBevel'){selectionMode='vertex';clearSelection();}syncSelectionModeButtons();syncTransformButtons();syncDirectToolControls();updateStatus();}
globalThis.__boxlabMainDirectTool={
  active:()=>directTool,
  busy:()=>!!drag,
  disarmForSelection:()=>{if(drag)return false;setDirectTool(null);renderMesh();return true;},
  commitLoopCut:()=>{if(drag||!activeLoopSlides.length)return false;clearLoopSlide();renderMesh();return true;},
  finishLoopCut:()=>{if(drag||directTool!=='loopCut')return false;setDirectTool(null);renderMesh();return true;},
  ownsModellingGesture:()=>!!directTool,
  applyCreaseSelection:(ids,value,{pushHistory=true}={})=>{
    const edgeIds=[...new Set(ids||[])].filter(i=>Number.isInteger(i)&&mesh.edges()[i]);
    const amount=Math.max(0,Math.min(1,Number(value)||0));
    if(selectionMode!=='edge'||!edgeIds.length)return false;
    if(pushHistory)history.push(mesh);
    edgeIds.forEach(i=>mesh.setEdgeCrease(i,amount));
    selection=makeSelection('edge',edgeIds,edgeIds[0]??null);
    renderMesh();
    return true;
  }
};
function edgeAxis(a,b){const start=mesh.vertices[a],end=mesh.vertices[b];if(!start||!end)return'neutral';const d=new THREE.Vector3().subVectors(end,start);if(d.lengthSq()<1e-10)return'neutral';d.normalize();const ax=Math.abs(d.x),ay=Math.abs(d.y),az=Math.abs(d.z),m=Math.max(ax,ay,az);if(m<.995)return'neutral';return m===ax?'x':m===ay?'y':'z';}
function addSelectedEdgeOverlay(a,b,axis){const start=mesh.vertices[a],end=mesh.vertices[b];if(!start||!end)return;const delta=new THREE.Vector3().subVectors(end,start),length=delta.length();if(length<1e-6)return;const geometry=new THREE.CylinderGeometry(1,1,length,10,1,false),overlay=new THREE.Mesh(geometry,selectionAppearance().edgeAxisColors?axisOverlayMaterials[axis]||axisOverlayMaterials.neutral:selectedEdgeOverlayMaterial);overlay.position.copy(start).add(end).multiplyScalar(.5);overlay.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());overlay.renderOrder=30;overlay.userData={kind:'edge-selection-overlay',screenPixels:2.2,screenShape:'edge'};root.add(overlay);}
function addMoveAxisGuide(axis,center){const dir=WORLD_AXES[axis];if(!dir||!center)return;const extent=Math.max(4,camera.position.distanceTo(center)*.8),geometry=new THREE.BufferGeometry().setFromPoints([center.clone().addScaledVector(dir,-extent),center.clone().addScaledVector(dir,extent)]),line=new THREE.Line(geometry,axisLineMaterials[axis]);line.renderOrder=40;root.add(line);}
function addMirrorCage(mirrored){addMirrorCageBatch(root,mirrored,mirrorEdgeMaterial);}
function addCage(){const batch=createCageBatch({showVertices:selectionMode==='vertex',showEdges:selectionMode!=='object'});const loopGroupByVertex=new Map();activeLoopSlides.forEach((group,gi)=>group.forEach(item=>loopGroupByVertex.set(item.vertex,gi)));const objectSelected=selection?.type==='object';mesh.edges().forEach((e,index)=>{const g=new THREE.BufferGeometry().setFromPoints([mesh.vertices[e.a],mesh.vertices[e.b]]),ga=loopGroupByVertex.get(e.a),gb=loopGroupByVertex.get(e.b),activeGroup=ga!==undefined&&ga===gb?ga:null,isActiveLoop=activeGroup!==null,isCurrentLoop=isActiveLoop&&activeLoopSlides[activeGroup]===activeLoopSlide,isSelected=selectionHas('edge',index),axis=isSelected?edgeAxis(e.a,e.b):'neutral',mat=isCurrentLoop?currentLoopMaterial:isActiveLoop?activeLoopMaterial:isSelected?(selectionAppearance().edgeAxisColors?axisLineMaterials[axis]:selectedEdgeLineMaterial):objectSelected?(e.faces?.length?axisLineMaterials.neutral:edgeMaterial):(mesh.creases.get(mesh.edgeKey(e.a,e.b))||0)>0?creaseEdgeMaterial:edgeMaterial,line=new THREE.Line(g,mat);if(isActiveLoop)line.renderOrder=isCurrentLoop?27:25;if(isSelected&&!isActiveLoop)line.renderOrder=28;if(objectSelected&&!isActiveLoop)line.renderOrder=26;line.userData={kind:'edge',index,loopSlideGroup:activeGroup};batch.edge(line,mat,!e.faces?.length);root.add(line);if(isSelected&&!isActiveLoop)addSelectedEdgeOverlay(e.a,e.b,axis);});mesh.vertices.forEach((v,index)=>{const selected=selectionHas('vertex',index),geometry=batch.sphereGeometry,dot=new THREE.Mesh(geometry,selected?selectedVertexMaterial:vertexMaterial);dot.position.copy(v);dot.userData={kind:'vertex',index,selected,screenPixels:selected?4.4:3.1,screenShape:'vertex'};batch.vertex(dot,selected?selectedVertexMaterial:vertexMaterial);root.add(dot);});batch.finish(root);if(selectionMode==='face'||directTool==='extrude'||directTool==='inset')addFacePickers();}
function addFacePickers(){mesh.faces.forEach((face,index)=>{const positions=[];for(let i=1;i<face.length-1;i++)[face[0],face[i],face[i+1]].forEach(vi=>{const v=mesh.vertices[vi];positions.push(v.x,v.y,v.z);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const m=new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide});m.userData.disposable=true;const picker=new THREE.Mesh(g,m);picker.userData={kind:'face',index};root.add(picker);});}
function addFaceHighlight(index){const face=mesh.faces[index];if(!face)return;const positions=[];for(let i=1;i<face.length-1;i++)[face[0],face[i],face[i+1]].forEach(vi=>{const v=mesh.vertices[vi];positions.push(v.x,v.y,v.z);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const h=new THREE.Mesh(g,selectedMaterial);h.renderOrder=5;root.add(h);}
function addSelectionHighlight(){if(selection?.type!=='face')return;selectionIndices().forEach(addFaceHighlight);}
function selectedFillBoundary(){if(selection?.type!=='edge')return null;const ids=selectionIndices();if(ids.length<3||ids.length>4)return null;const allEdges=mesh.edges(),picked=ids.map(i=>allEdges[i]);if(picked.some(e=>!e||e.faces.length!==1))return null;const adjacency=new Map();for(const e of picked){if(!adjacency.has(e.a))adjacency.set(e.a,[]);if(!adjacency.has(e.b))adjacency.set(e.b,[]);adjacency.get(e.a).push(e.b);adjacency.get(e.b).push(e.a);}if(adjacency.size!==ids.length||[...adjacency.values()].some(n=>n.length!==2))return null;const start=adjacency.keys().next().value,cycle=[start];let prev=null,current=start;for(let step=0;step<ids.length;step++){const options=adjacency.get(current).filter(v=>v!==prev),next=options[0];if(next===undefined)return null;if(next===start){if(cycle.length!==ids.length)return null;break;}if(cycle.includes(next))return null;cycle.push(next);prev=current;current=next;}if(cycle.length!==ids.length)return null;const a=cycle[0],b=cycle[1],seed=picked.find(e=>(e.a===a&&e.b===b)||(e.a===b&&e.b===a)),neighbor=seed?mesh.faces[seed.faces[0]]:null;if(!neighbor)return null;let neighborForward=false;for(let i=0;i<neighbor.length;i++)if(neighbor[i]===a&&neighbor[(i+1)%neighbor.length]===b){neighborForward=true;break;}if(neighborForward)cycle.reverse();return cycle;}
function fillSelectedFace(){const boundary=selectedFillBoundary();if(!boundary)return;setDirectTool(null);clearLoopSlide();history.push(mesh);mesh.faces.push(boundary);const faceIndex=mesh.faces.length-1;selectionMode='face';selection=makeSelection('face',[faceIndex],faceIndex);multiSelectEnabled=false;document.querySelector('#multiSelectToggle').checked=false;renderMesh();}
function connectSelectedVertices(){if(selection?.type!=='vertex'||selectionCount()!==2)return;const [a,b]=selectionIndices(),before=mesh.clone();setDirectTool(null);clearLoopSlide();const result=mesh.connectVertices(a,b);if(!result?.ok){renderMesh();return;}const edgeIndex=mesh.edges().findIndex(e=>mesh.edgeKey(e.a,e.b)===result.edgeKey);if(edgeIndex<0){mesh=before;renderMesh();return;}history.push(before);selectionMode='edge';selection=makeSelection('edge',[edgeIndex],edgeIndex);multiSelectEnabled=false;document.querySelector('#multiSelectToggle').checked=false;renderMesh();}
function renderMesh(){const protectedTopology=globalThis.__boxlabObjectManager?.protectVertexPaintTopology?.(mesh,true);if(protectedTopology===false){setDirectTool(null);clearSelection();clearLoopSlide();}const perf=globalThis.__boxlabPerformance,perfStart=perf?.start();const renderResources=root.userData ||= {};globalThis.__boxlabLiveMeshBridge?.publishCoreMesh?.(mesh);if(globalThis.__boxlabBridgeState)globalThis.__boxlabBridgeState.mesh=mesh;clearGroup(root);let phaseStart=perf?.start();const mirroredBase=(!subdEnabled||(showCage&&selectionMode!=='object'&&activeMirrorAxes().length))?modifiedBaseMesh(typeof refinementBase==='function'?refinementBase():mesh):null,subdResult=subdEnabled?modifiedSubdDisplayResult(true):null,displayMesh=subdEnabled?subdResult.display:mirroredBase;perf?.stage?.('display',phaseStart);phaseStart=perf?.start();let geometry;const cached=renderResources.activeSubdGeometry;if(subdEnabled){if(cached?.display===displayMesh)geometry=cached.geometry;else{geometry=displayMesh.triangulatedGeometry();cached?.geometry.dispose();renderResources.activeSubdGeometry={display:displayMesh,geometry};}}else{cached?.geometry.dispose();delete renderResources.activeSubdGeometry;geometry=displayMesh.triangulatedGeometry();}const body=new THREE.Mesh(geometry,subdEnabled?subdMaterial:baseMaterial);body.userData.kind='body';if(typeof refinementBase==='function'&&refinementBase()!==mesh)body.userData.boxlabRefinedDisplay=displayMesh;if(subdResult?.uvPayload)body.userData.boxlabSubdUVPreview={mesh:displayMesh,payload:subdResult.uvPayload};perf?.stage?.('geometry',phaseStart);phaseStart=perf?.start();root.add(body);if(subdResult?.keepShape)addKeepShapeEdges(body,displayMesh);else if(typeof refinementPreviewActive==='function'&&refinementPreviewActive())addKeepShapeEdges(body,displayMesh,true);perf?.stage?.('scene',phaseStart);phaseStart=perf?.start();if(!subdEnabled||showCage){if(selectionMode!=='object'&&activeMirrorAxes().length)addMirrorCage(mirroredBase);addCage();}if(selection)addSelectionHighlight();perf?.stage?.('cage',phaseStart);if(drag?.kind==='component'&&drag.axisLock&&toolMode==='move')addMoveAxisGuide(drag.axisLock,drag.center);updateStatus(displayMesh);updateActionAvailability();syncDirectToolControls();syncTransformButtons();syncSelectionModeButtons();syncCreaseControl();syncMirrorAlignControl();globalThis.__boxlabFirstComponentSelection?.refresh?.();if(perfStart!=null)perf.rebuild(perfStart);}
function formatMoveDelta(delta){
  if(!delta?.isVector3)return'';
  const fmt=value=>(Math.abs(value)<.0005?0:value).toFixed(3);
  return` • ΔX ${fmt(delta.x)} • ΔY ${fmt(delta.y)} • ΔZ ${fmt(delta.z)}`;
}
function updateStatus(displayMesh=mesh){const mirrors=activeMirrorAxes().map(a=>a.toUpperCase()+(mirrorOffset(mirrorAxes[a])?'='+mirrorOffset(mirrorAxes[a]):'')),mirrorText=mirrors.length?` • Mirror ${mirrors.join('')}`:'',creaseText=mesh.creases.size?` • ${mesh.creases.size} crease${mesh.creases.size===1?'':'s'}`:'',slideText=activeLoopSlides.length?` • ${activeLoopSlides.length} active loop${activeLoopSlides.length===1?'':'s'}`:'',toolText=directTool?` • ${cap(directTool)}`:'',snapText=toolMode==='move'&&!directTool?(axisSnapEnabled&&inferenceSnapEnabled?' • Axis Snap + Inference':axisSnapEnabled?' • Axis Snap':inferenceSnapEnabled?' • Inference':''):'',axisText=drag?.axisLock?` • Move ${drag.axisLock.toUpperCase()}`:'',moveText=drag?.kind==='component'&&toolMode==='move'?formatMoveDelta(drag.liveDelta):'',inferenceText=drag?.inferenceSnap?` • Snap ${drag.inferenceSnap.type}`:'',softText=drag?.softSnap?.snapped?` • Increment ${drag.softSnap.step}`:'';document.querySelector('#meshStats').textContent=`${displayMesh.vertices.length} verts • ${displayMesh.faces.length} faces${mirrorText}${creaseText}${slideText}${toolText}${snapText}${axisText}${moveText}${inferenceText}${softText}`;let text;if(directTool)text=`${cap(selectionMode)} mode • ${cap(directTool)} selected`;else if(selection?.type==='object')text=`Object selected • ${cap(toolMode)}`;else if(selection)text=`${selectionCount()} ${selection.type}${selectionCount()===1?'':'s'} selected • ${cap(toolMode)}${multiSelectEnabled?' • Multi':''}`;else text=`${cap(selectionMode)} mode • nothing selected${multiSelectEnabled?' • Multi':''}`;document.querySelector('#selectionStatus').textContent=text;}
function updateActionAvailability(){const faceCount=selection?.type==='face'?selectionCount():0,edgeCount=selection?.type==='edge'?selectionCount():0,vertexCount=selection?.type==='vertex'?selectionCount():0;document.querySelector('#deleteFaceBtn').disabled=!faceCount;document.querySelector('#extractFacesBtn').disabled=!faceCount;document.querySelector('#deleteEdgeBtn').disabled=!edgeCount;document.querySelector('#deleteVertexBtn').disabled=!vertexCount;document.querySelector('#weldVertexBtn').disabled=vertexCount!==2;document.querySelector('#connectVertexBtn').disabled=vertexCount!==2;document.querySelector('#fillFaceBtn').disabled=!selectedFillBoundary();document.querySelector('#loopCutBtn').disabled=false;document.querySelector('#loopSlide').disabled=!activeLoopSlide;document.querySelector('#applyCreaseBtn').disabled=false;document.querySelector('#vertexBevelBtn').disabled=false;document.querySelector('#clearCreaseBtn').disabled=!edgeCount||!selectionIndices().some(i=>mesh.edgeCrease(i)>.001);document.querySelector('#alignMirrorBtn').disabled=!activeMirrorAxes().length;document.querySelector('#inferenceSnapToggle').disabled=false;document.querySelector('#selectAllBtn').disabled=selectionMode==='object';document.querySelector('#multiSelectToggle').disabled=selectionMode==='object';}
function syncDirectToolControls(){const loop=document.querySelector('#loopCutBtn'),extrude=document.querySelector('#extrudeBtn'),inset=document.querySelector('#insetBtn'),addVertex=document.querySelector('#addVertexBtn'),vertexBevel=document.querySelector('#vertexBevelBtn'),crease=document.querySelector('#applyCreaseBtn');loop.classList.toggle('active',directTool==='loopCut');extrude.classList.toggle('active',directTool==='extrude');inset.classList.toggle('active',directTool==='inset');crease?.classList.toggle('active',directTool==='crease');if(addVertex)addVertex.classList.toggle('active',directTool==='addVertex');vertexBevel?.classList.toggle('active',directTool==='vertexBevel');loop.textContent='Loop';extrude.textContent=directTool==='extrude'&&drag?.kind==='faceTool'&&drag.armed?`Extrude ${drag.liveValue>=0?'+':''}${drag.liveValue.toFixed(2)}`:'Extrude';inset.textContent=directTool==='inset'&&drag?.kind==='faceTool'&&drag.armed?`Inset ${Math.round(drag.liveValue*100)}%`:'Inset';}
function syncCreaseControl(){if(selection?.type!=='edge'||!selectionCount())return;const current=mesh.edgeCrease(selection.index),pct=current>0?Math.round(current*100):100;document.querySelector('#creaseStrength').value=String(pct);document.querySelector('#creaseStrengthOut').textContent=`${pct}%`;}
function syncMirrorAlignControl(){const b=document.querySelector('#alignMirrorBtn'),axes=activeMirrorAxes().map(a=>a.toUpperCase());b.textContent=axes.length?`Align Object to Mirror ${axes.join('')}`:'Align Object to Mirror';}
function updateScreenSpaceSelection(){const height=Math.max(1,renderer.domElement.clientHeight),fov=THREE.MathUtils.degToRad(camera.fov);root.children.forEach(object=>{const pixels=object.userData?.screenPixels;if(!pixels)return;const distance=Math.max(.001,camera.position.distanceTo(object.position)),size=(camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:2*Math.tan(fov*.5)*distance)/height*pixels;if(object.userData.screenShape==='edge')object.scale.set(size,1,size);else object.scale.setScalar(size);});updateCageBatches(root);}
function resize(w=wrap.clientWidth,h=wrap.clientHeight,dpr=Math.min(window.devicePixelRatio||1,window.__boxlabViewportRenderScale?.requested??2)){
 if(w<=0||h<=0||dpr<=0||![w,h,dpr].every(Number.isFinite))return;
 // Establish the final drawing buffer once. Lifecycle/settling callbacks with
 // unchanged bounds must not rewrite canvas.width/height and reset its surface.
 const size=renderer.getSize(new THREE.Vector2());
 if(size.x!==w||size.y!==h||renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(w,h,dpr);
 if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix();}
 updateScreenSpaceSelection();
}
function setPointer(event){const r=canvas.getBoundingClientRect();pointer.x=((event.clientX-r.left)/r.width)*2-1;pointer.y=-((event.clientY-r.top)/r.height)*2+1;}
function pickKindHits(event,kind,options){setPointer(event);if(kind==='edge'&&root.children.some(o=>o.userData.kind==='edge'&&o.isLine))return pickScreenEdges(event,camera,canvas,root.children,options);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children.filter(o=>o.userData.kind===kind),false),chosen=kind==='face'?(globalThis.__boxlabSelectionInput?.filterFaceHits?.(hits,raycaster.ray.direction)||hits):hits;return chosen.map(hit=>({type:kind,index:hit.object.userData.index,distance:hit.distance}));}
function pickKind(event,kind){const hits=pickKindHits(event,kind,{firstOnly:true});return hits.length?{type:kind,index:hits[0].index}:null;}
function pickObject(event){setPointer(event);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children.filter(o=>o.userData.kind==='body'),false);return hits.length?{type:'object',index:0,distance:hits[0].distance}:null;}
function pick(event){if(selectionMode==='object')return pickObject(event);return pickKind(event,selectionMode);}
function edgeTapFraction(edgeIndex,event){const e=mesh.edges()[edgeIndex];if(!e)return.5;const a=worldToScreen(mesh.vertices[e.a]),b=worldToScreen(mesh.vertices[e.b]),ab=b.clone().sub(a),lenSq=ab.lengthSq();if(lenSq<1)return.5;return THREE.MathUtils.clamp(new THREE.Vector2(event.clientX,event.clientY).sub(a).dot(ab)/lenSq,.05,.95);}
function pickLoopSlide(event){if(!activeLoopSlides.length)return null;setPointer(event);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children.filter(o=>Number.isInteger(o.userData.loopSlideGroup)),false);if(!hits.length)return null;const line=hits[0].object,gi=line.userData.loopSlideGroup,group=activeLoopSlides[gi],edge=mesh.edges()[line.userData.index];if(!group||!edge)return null;const candidates=group.filter(i=>i.vertex===edge.a||i.vertex===edge.b);if(!candidates.length)return null;const p=new THREE.Vector2(event.clientX,event.clientY),item=candidates.sort((u,v)=>worldToScreen(mesh.vertices[u.vertex]).distanceToSquared(p)-worldToScreen(mesh.vertices[v.vertex]).distanceToSquared(p))[0];return{item,group};}
function componentVertexIndicesOn(sourceMesh,sel){if(!sel)return[];if(sel.type==='object')return sourceMesh.vertices.map((_,i)=>i);const out=new Set(),indices=sel.type==='object'?[]:sel.indices?.length?sel.indices:[sel.index],edges=sel.type==='edge'?sourceMesh.edges():null;for(const idx of indices){if(sel.type==='vertex')out.add(idx);else if(sel.type==='edge'){const e=edges[idx];if(e){out.add(e.a);out.add(e.b);}}else if(sel.type==='face'){(sourceMesh.faces[idx]||[]).forEach(i=>out.add(i));}}return[...out];}
function componentCenterOn(sourceMesh,sel){const ids=componentVertexIndicesOn(sourceMesh,sel),c=new THREE.Vector3();ids.forEach(i=>c.add(sourceMesh.vertices[i]));if(ids.length)c.multiplyScalar(1/ids.length);return c;}function componentCenter(sel){return componentCenterOn(mesh,sel);}
function moveSelection(sel,delta){componentVertexIndicesOn(mesh,sel).forEach(i=>mesh.vertices[i].add(delta));}
function scaleSelection(sel,factor){const ids=componentVertexIndicesOn(mesh,sel),c=componentCenter(sel);ids.forEach(i=>mesh.vertices[i].sub(c).multiplyScalar(factor).add(c));}
function screenPlaneAt(point){const normal=new THREE.Vector3();camera.getWorldDirection(normal);return new THREE.Plane().setFromNormalAndCoplanarPoint(normal,point);}function rayPlanePoint(event,plane){setPointer(event);raycaster.setFromCamera(pointer,camera);const out=new THREE.Vector3();return raycaster.ray.intersectPlane(plane,out)?out:null;}
function worldToScreen(v){const p=v.clone().project(camera),r=canvas.getBoundingClientRect();return new THREE.Vector2(r.left+(p.x*.5+.5)*r.width,r.top+(-p.y*.5+.5)*r.height);}function projectedFaceNormal2D(sourceMesh,fi){const center=sourceMesh.faceCenter(fi),normal=sourceMesh.faceNormal(fi),scale=Math.max(.25,camera.position.distanceTo(center)*.08),dir=worldToScreen(center.clone().addScaledVector(normal,scale)).sub(worldToScreen(center));return dir.lengthSq()>1e-6?dir.normalize():new THREE.Vector2(0,-1);}function projectedWorldAxes(center){const c=worldToScreen(center),out={};for(const[a,d]of Object.entries(WORLD_AXES)){const s=worldToScreen(center.clone().add(d)).sub(c);if(s.lengthSq()>16)out[a]=s;}return out;}function chooseAxisLock(dragScreen,axes){if(dragScreen.lengthSq()<1)return null;const d=dragScreen.clone().normalize(),scores=Object.entries(axes).map(([axis,v])=>({axis,score:Math.abs(d.dot(v.clone().normalize()))})).sort((a,b)=>b.score-a.score);return scores[0]?.axis||null;}
function adaptiveMoveStep(pixelsPerUnit){
  const target=18/Math.max(1,pixelsPerUnit),candidates=[.001,.002,.005,.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100];
  return candidates.reduce((best,n)=>Math.abs(Math.log(n/target))<Math.abs(Math.log(best/target))?n:best,candidates[0]);
}
function softDetent(value,step,pixelsPerUnit){
  if(!Number.isFinite(value)||!Number.isFinite(step)||step<=0)return{value,snapped:false,step};
  const nearest=Math.round(value/step)*step,threshold=4/Math.max(1,pixelsPerUnit);
  return Math.abs(value-nearest)<=threshold?{value:nearest,snapped:true,step}:{value,snapped:false,step};
}
function softScaleDetent(factor){
  const targets=[.25,.5,.75,1,1.25,1.5,2,3,4];
  let best=targets[0];
  for(const target of targets)if(Math.abs(Math.log(target/factor))<Math.abs(Math.log(best/factor)))best=target;
  return Math.abs(Math.log(best/factor))<=.065?{value:best,snapped:true,target:best}:{value:factor,snapped:false,target:null};
}
function movingReferenceValue(sourceMesh,sel,axis){if(sel?.type==='vertex'&&selectionIndices(sel).length===1)return sourceMesh.vertices[sel.index]?.[axis]??0;return componentCenterOn(sourceMesh,sel)[axis];}
function inferenceTargets(sourceMesh,sel,axis){const selectedIds=new Set(componentVertexIndicesOn(sourceMesh,sel));if(sel?.type==='object')return[];const targets=[];sourceMesh.vertices.forEach((v,i)=>{if(!selectedIds.has(i))targets.push({value:v[axis],type:'vertex'});});sourceMesh.faces.forEach(face=>{if(face.some(i=>selectedIds.has(i)))return;const vals=face.map(i=>sourceMesh.vertices[i][axis]),min=Math.min(...vals),max=Math.max(...vals);if(max-min<=PLANE_EPSILON)targets.push({value:(min+max)*.5,type:'face'});});return targets;}
function inferAxisSnap(sourceMesh,sel,axis,raw,pixelsPerUnit){const start=movingReferenceValue(sourceMesh,sel,axis),candidate=start+raw,threshold=INFERENCE_SNAP_PX/Math.max(pixelsPerUnit,1);let best=null;for(const t of inferenceTargets(sourceMesh,sel,axis)){const distance=Math.abs(t.value-candidate);if(distance<=threshold&&(!best||distance<best.distance||(Math.abs(distance-best.distance)<1e-8&&t.type==='face')))best={...t,distance};}return best?{delta:best.value-start,type:best.type,value:best.value}:null;}
function crossObjectMoveSnap(event,startMesh,sel,axis=null){
  if(!inferenceSnapEnabled||sel?.type==='object')return null;
  const manager=globalThis.__boxlabObjectManager;
  if(!manager)return null;
  const objects=manager.objects||[];
  const target=nearestCrossObjectSnap({
    objects,
    activeId:manager.activeId??null,
    soloId:manager.soloId??null,
    project:worldToScreen,
    clientX:event.clientX,
    clientY:event.clientY,
    vertexPx:14,
    midpointPx:11,
    edgePx:24
  });
  if(!target)return null;
  const reference=sel?.type==='vertex'&&selectionIndices(sel).length===1
    ? startMesh.vertices[sel.index]?.clone()
    : componentCenterOn(startMesh,sel);
  if(!reference)return null;
  const delta=componentSnapDelta(reference,target.position,axis);
  if(!delta)return null;
  const object=objects.find(o=>o.id===target.objectId);
  return{delta,type:`${target.type} • ${object?.name||'Object'}`,target};
}
function beginDragChange(){if(!drag||drag.changed)return;clearLoopSlide();history.push(drag.startMesh);drag.changed=true;}
function compactOrphanVertices(){const used=new Set(mesh.faces.flat()),map=new Map(),vertices=[];mesh.vertices.forEach((v,i)=>{if(used.has(i)){map.set(i,vertices.length);vertices.push(v.clone());}});mesh.faces=mesh.faces.map(face=>face.map(i=>map.get(i)));const creases=new Map();for(const[key,value]of mesh.creases){const[a,b]=key.split(':').map(Number);if(map.has(a)&&map.has(b))creases.set(mesh.edgeKey(map.get(a),map.get(b)),value);}mesh.vertices=vertices;mesh.creases=creases;return map;}
function deleteSelectedVertices(){if(selection?.type!=='vertex'||!selectionCount())return;setDirectTool(null);clearLoopSlide();history.push(mesh);const ids=new Set(selectionIndices());mesh.faces=mesh.faces.filter(face=>!face.some(i=>ids.has(i)));compactOrphanVertices();clearSelection();renderMesh();}
function weldSelectedVertices(){if(selection?.type!=='vertex'||selectionCount()!==2)return;const ids=selectionIndices(),keep=Math.min(...ids),remove=Math.max(...ids);if(!mesh.vertices[keep]||!mesh.vertices[remove])return;setDirectTool(null);clearLoopSlide();const before=mesh.clone(),mid=mesh.vertices[keep].clone().add(mesh.vertices[remove]).multiplyScalar(.5);mesh.vertices[keep].copy(mid);const remappedFaces=[];for(const face of mesh.faces){const mapped=face.map(i=>i===remove?keep:i),clean=[];for(const i of mapped)if(!clean.length||clean[clean.length-1]!==i)clean.push(i);if(clean.length>1&&clean[0]===clean[clean.length-1])clean.pop();if(clean.length<3)continue;if(new Set(clean).size!==clean.length)continue;remappedFaces.push(clean);}mesh.faces=remappedFaces;const creaseMap=new Map();for(const[key,value]of mesh.creases){let[a,b]=key.split(':').map(Number);if(a===remove)a=keep;if(b===remove)b=keep;if(a===b)continue;const k=mesh.edgeKey(a,b),prev=creaseMap.get(k)||0;creaseMap.set(k,Math.max(prev,value));}mesh.creases=creaseMap;const map=compactOrphanVertices(),weldedIndex=map.get(keep);if(weldedIndex===undefined){mesh=before;return;}history.push(before);selectionMode='vertex';selection=makeSelection('vertex',[weldedIndex],weldedIndex);multiSelectEnabled=false;document.querySelector('#multiSelectToggle').checked=false;renderMesh();}
function deleteSelectedEdges(){if(selection?.type!=='edge'||!selectionCount())return;setDirectTool(null);clearLoopSlide();history.push(mesh);const edges=mesh.edges(),faces=new Set();selectionIndices().forEach(i=>(edges[i]?.faces||[]).forEach(fi=>faces.add(fi)));mesh.faces=mesh.faces.filter((_,fi)=>!faces.has(fi));compactOrphanVertices();clearSelection();renderMesh();}
function alignObjectToMirrorPlanes(){const axes=activeMirrorAxes();if(!axes.length||!mesh.vertices.length)return;setDirectTool(null);clearLoopSlide();history.push(mesh);const delta=new THREE.Vector3();axes.forEach(axis=>{const vals=mesh.vertices.map(v=>v[axis]),min=Math.min(...vals),max=Math.max(...vals),plane=mirrorOffset(mirrorAxes[axis]),bound=Math.abs(min-plane)<=Math.abs(max-plane)?min:max;delta[axis]=plane-bound;});mesh.vertices.forEach(v=>v.add(delta));selectionMode='object';toolMode='move';selection={type:'object',index:0};renderMesh();}
function doUndo(){globalThis.__boxlabRetopo?.beforeHistory?.();const resume=globalThis.__boxlabVertexPaint?.beforeHistory?.()||globalThis.__boxlabViewportPaint?.beforeHistory?.();try{const prev=history.undo(mesh);if(!prev)return false;mesh=prev;clearSelection();clearLoopSlide();renderMesh();return true;}finally{resume?.();}}function doRedo(){globalThis.__boxlabRetopo?.beforeHistory?.();const resume=globalThis.__boxlabVertexPaint?.beforeHistory?.()||globalThis.__boxlabViewportPaint?.beforeHistory?.();try{const next=history.redo(mesh);if(!next)return false;mesh=next;clearSelection();clearLoopSlide();renderMesh();return true;}finally{resume?.();}}
const threeFingerCommands=createThreeFingerCommands({controls,paint:()=>globalThis.__boxlabVertexTweak?.active?globalThis.__boxlabVertexTweak:globalThis.__boxlabViewportPaint,light:()=>globalThis.__boxlabStudioLightAngle,
 allowed:()=>!drag&&!directTool&&!globalThis.__boxlabActiveGizmoDrag&&(!globalThis.__boxlabToolSession?.isActive?.()||!!(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)||!!globalThis.__boxlabVertexTweak?.active)});
function beginGesture(event){if(event.touches.length>1)backgroundSelectionTap.reset('multi-touch');if(!gesture.active){gesture.active=true;gesture.maxTouches=event.touches.length;gesture.startedAt=performance.now();gesture.starts.clear();gesture.moved=false;}gesture.maxTouches=Math.max(gesture.maxTouches,event.touches.length);for(const t of event.touches)if(!gesture.starts.has(t.identifier))gesture.starts.set(t.identifier,{x:t.clientX,y:t.clientY});threeFingerCommands.start(event.touches);}
function trackGesture(event){if(!gesture.active)return;if(event.touches.length>1)backgroundSelectionTap.reset('multi-touch');gesture.maxTouches=Math.max(gesture.maxTouches,event.touches.length);for(const t of event.touches){const s=gesture.starts.get(t.identifier);if(s&&Math.hypot(t.clientX-s.x,t.clientY-s.y)>TAP_MAX_MOVE){gesture.moved=true;backgroundSelectionTap.reset('touch-navigation');break;}}if(threeFingerCommands.move(event.touches))gesture.moved=true;}
function endGesture(event){if(threeFingerCommands.release(event.touches))gesture.moved=true;if(!gesture.active||event.touches.length!==0)return;const tap=!gesture.moved&&performance.now()-gesture.startedAt<=TAP_MAX_MS,fingers=gesture.maxTouches;gesture.active=false;gesture.maxTouches=0;gesture.starts.clear();gesture.moved=false;if(tap){if(fingers===2)doUndo();else if(fingers===3)doRedo();}}
function cancelNavigationGesture(){threeFingerCommands.cancel();gesture.active=false;gesture.maxTouches=0;gesture.starts.clear();gesture.moved=false;}
canvas.addEventListener('touchstart',beginGesture,{passive:true});canvas.addEventListener('touchmove',trackGesture,{passive:true});canvas.addEventListener('touchend',endGesture,{passive:true});canvas.addEventListener('touchcancel',cancelNavigationGesture,{passive:true});
window.addEventListener('blur',cancelNavigationGesture);window.addEventListener('pagehide',cancelNavigationGesture);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelNavigationGesture();});


// First component contact chooses the selection mode; later contacts remain
// with native picking/hold/puck owners until the component selection is empty.
function firstComponentHit(event){
  if(globalThis.__boxlabVertexTweak?.active||globalThis.__boxlabKnifeTool?.armed?.())return null;
  if(globalThis.__boxlabFacegroupStroke?.selecting)return null;
  if(!selectionAppearance().hoverSelection||event.target!==canvas||!['pen','mouse'].includes(event.pointerType))return null;
  if(!['vertex','edge','face'].includes(selectionMode)||selectionIndices().length||directTool||drag)return null;
  if(globalThis.__boxlabRetopo?.active||(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)||globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabToolSession?.isActive?.()||globalThis.__boxlabLasso?.isArmed?.()||globalThis.__boxlabSelectionInput?.dragFaces?.())return null;
  if(subdEnabled||activeMirrorAxes().length)return null;
  if(manuallyLockedMode===selectionMode)return pickKind(event,selectionMode);
  const vertex=globalThis.__boxlabVertexPickAssist?.nearestVertexAt?.(event.clientX,event.clientY);
  if(vertex)return {type:'vertex',index:vertex.i};
  const edge=pickScreenEdges(event,camera,canvas,root.children,{firstOnly:true})[0];
  if(edge)return edge;
  setPointer(event);raycaster.setFromCamera(pointer,camera);
  const surface=raycaster.intersectObjects(root.children.filter(o=>o.userData.kind==='body'),false)[0];
  if(!surface)return null;
  const normal=surface.face?.normal;
  if(globalThis.__boxlabSelectionInput?.frontOnly?.()!==false&&normal&&normal.dot(raycaster.ray.direction)>=0)return null;
  let triangle=surface.faceIndex;
  for(let index=0;index<mesh.faces.length;index++){
    const count=mesh.faces[index].length-2;
    if(triangle<count)return {type:'face',index};
    triangle-=count;
  }
  return null;
}
function chooseFirstComponentMode(event){
  if(!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0))return;
  const hit=firstComponentHit(event);
  if(!hit||hit.type===selectionMode)return;
  // Keep the mode button, native picking and hold cycle as the only selection owners.
  inferredModeClick=true;
  try{document.querySelector(`#selectionModes button[data-mode="${hit.type}"]`)?.click();}
  finally{inferredModeClick=false;}
}
var firstComponentHoverPoint=null;
var firstComponentHover=document.createElement('div');
firstComponentHover.id='firstComponentHover';
Object.assign(firstComponentHover.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'39'});
document.querySelector('#viewportWrap')?.appendChild(firstComponentHover);
function clearFirstComponentHover(){firstComponentHoverPoint=null;if(firstComponentHover)firstComponentHover.innerHTML='';}
function previewFirstComponent(event){
  clearFirstComponentHover();
  if(event.target!==canvas||event.buttons||event.pressure>0)return;
  firstComponentHoverPoint={target:canvas,pointerType:event.pointerType,clientX:event.clientX,clientY:event.clientY,buttons:0,pressure:0};
  const hit=firstComponentHit(event);if(!hit)return;
  const rect=canvas.getBoundingClientRect(),point=v=>{const p=worldToScreen(v);return `${p.x-rect.left},${p.y-rect.top}`;};
  const hoverColor=selectionAppearance().hoverColor;
  let shape='';
  if(hit.type==='vertex'){
    const p=worldToScreen(mesh.vertices[hit.index]);shape=`<circle cx="${p.x-rect.left}" cy="${p.y-rect.top}" r="7" fill="${hoverColor}" fill-opacity=".7"/>`;
  }else if(hit.type==='edge'){
    const edge=mesh.edges()[hit.index];shape=`<polyline points="${point(mesh.vertices[edge.a])} ${point(mesh.vertices[edge.b])}" fill="none" stroke-width="4"/>`;
  }else shape=`<polygon points="${mesh.faces[hit.index].map(i=>point(mesh.vertices[i])).join(' ')}" fill="${hoverColor}" fill-opacity=".25"/>`;
  firstComponentHover.innerHTML=`<svg width="100%" height="100%" stroke="${hoverColor}" stroke-width="2">${shape}</svg>`;
}
function refreshFirstComponentHover(){const point=firstComponentHoverPoint;if(point)previewFirstComponent(point);}
// Observe hover before canvas navigation gates swallow zero-pressure Pencil events.
window.addEventListener('pointermove',previewFirstComponent,{capture:true,passive:true});
canvas.addEventListener('pointerleave',clearFirstComponentHover);
window.addEventListener('pointerdown',clearFirstComponentHover,true);
controls.addEventListener('change',refreshFirstComponentHover);
window.addEventListener('boxlab-bridge-state',refreshFirstComponentHover);
window.addEventListener('blur',clearFirstComponentHover);
globalThis.__boxlabFirstComponentSelection={choose:chooseFirstComponentMode,preview:previewFirstComponent,clear:clearFirstComponentHover,refresh:refreshFirstComponentHover};

// Existing background tap owner runs before canvas consumers, without consuming events.
function beginBackgroundTap(event){
  if(globalThis.__boxlabVertexTweak?.active||globalThis.__boxlabKnifeTool?.armed?.())return;
  if(globalThis.__boxlabSurfaceTransform?.active||globalThis.__boxlabSurfaceDistribution?.active)return;
  if(globalThis.__boxlabUVSurfaceSeams?.active||globalThis.__boxlabUVSurfaceIslands?.active)return;
  if(globalThis.__boxlabFacegroupStroke?.selecting)return;
  globalThis.__boxlabFirstComponentSelection?.choose?.(event);
  if(backgroundHold&&backgroundHold.pointerId!==event.pointerId)cancelBackgroundHold('secondary-contact');
  if(event.target!==canvas||(event.pointerType==='mouse'&&event.button!==0))return;
  if(backgroundTap&&backgroundTap.pointerId!==event.pointerId){backgroundTap.cancelled=true;backgroundSelectionTap.reset('secondary-contact');return;}
  if(!event.isPrimary||(globalThis.__boxlabDirectBevel?.faceActive?.()&&!globalThis.__boxlabToolBackgroundExit?.active?.()))return;
  if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)){
    if(!globalThis.__boxlabViewportPaint.isBackgroundPoint?.(event)){backgroundTap=null;backgroundSelectionTap.reset('paint-surface');return;}
    cancelBackgroundHold('paint-tap');backgroundHold=null;
    backgroundTap={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,startedAt:event.timeStamp,moved:false,cancelled:false,paint:globalThis.__boxlabViewportPaint,paintSession:globalThis.__boxlabViewportPaint.sessionKey,context:backgroundSelectionContext(),mesh};return;
  }
  if(globalThis.__boxlabToolBackgroundExit?.ownsPoint?.(event)){backgroundTap=null;return;}
  if(selectionMode==='vertex'&&globalThis.__boxlabVertexPickAssist?.pick?.(event)){backgroundSelectionTap.reset('vertex-assist-hit');backgroundTap=null;return;}
  if(pick(event)){backgroundSelectionTap.reset('mesh-hit');backgroundTap=null;return;}
  if(typeof manuallyLockedMode!=='undefined'&&manuallyLockedMode&&!selectionIndices().length&&pickObject(event)){backgroundSelectionTap.reset('locked-mode-mesh-hit');backgroundTap=null;return;}
  backgroundTap={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,startedAt:event.timeStamp,moved:false,cancelled:false};
  beginBackgroundHold(event);
  gestureDebug('BACKGROUND TAP DOWN',{pid:event.pointerId,pointer:event.pointerType,mode:selectionMode,lasso:!!globalThis.__boxlabLasso?.isArmed?.(),direct:directTool});
}
window.addEventListener('pointerdown',beginBackgroundTap,true);
canvas.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;if(globalThis.__boxlabKnifeTool?.armed?.())return;if(globalThis.__boxlabUVSurfaceSeams?.active||globalThis.__boxlabUVSurfaceIslands?.active)return;if(globalThis.__boxlabFacegroupStroke?.selecting)return;if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active))return;if(backgroundTap&&backgroundTap.pointerId!==event.pointerId)backgroundTap.cancelled=true;if(document.querySelector('#extrudeBtn.boxlab-direct-stable,#insetBtn.boxlab-direct-stable')&&(!globalThis.__boxlabFaceValueViewportSession?.active?.()||pick(event)))return;
 if(globalThis.__boxlabDirectBevel?.faceActive?.())return;
 if(directTool==='addVertex'&&event.isPrimary){const center=new THREE.Vector3();mesh.vertices.forEach(v=>center.add(v));if(mesh.vertices.length)center.multiplyScalar(1/mesh.vertices.length);const point=rayPlanePoint(event,screenPlaneAt(center));if(!point)return;history.push(mesh);const vertex=mesh.addLooseVertex(point);if(vertex===null)return;selectionMode='vertex';selection=makeSelection('vertex',[vertex],vertex);multiSelectEnabled=false;document.querySelector('#multiSelectToggle').checked=false;renderMesh();return;}
 if(directTool==='vertexBevel'&&event.isPrimary){const hit=pickKind(event,'vertex');if(!hit)return;drag={kind:'vertexBevel',pointerId:event.pointerId,vertexIndex:hit.index,startX:event.clientX,width:Number(document.querySelector('#vertexBevelWidth').value||20),startMesh:mesh.clone(),preview:false,armed:false};controls.enabled=false;canvas.setPointerCapture(event.pointerId);return;}
 if(directTool==='crease'&&event.isPrimary){const hit=pickKind(event,'edge');if(!hit)return;history.push(mesh);selection=makeSelection('edge',[hit.index],hit.index);mesh.setEdgeCrease(hit.index,Number(document.querySelector('#creaseStrength').value)/100);renderMesh();return;}
 if(directTool==='loopCut'&&event.isPrimary){const hit=pickKind(event,'edge');if(!hit)return;backgroundTap=null;const before=mesh.clone(),seed=before.edges()[hit.index];if(!seed)return;const cutT=edgeTapFraction(hit.index,event),count=Number(document.querySelector('#loopCutCount').value||1),result=count===1?mesh.loopCut(hit.index,cutT):mesh.loopCuts(hit.index,count);if(!result)return;history.push(before);activeLoopSlides=result.slideGroups||[result.slideData];const target=activeLoopSlides.reduce((best,g)=>{if(!g?.length)return best;const d=Math.abs((g[0].position??.5)-cutT);return!best||d<best.distance?{group:g,distance:d}:best;},null)?.group||activeLoopSlides[0]||null;setActiveLoopGroup(target);clearSelection();const rail=worldToScreen(before.vertices[seed.b]).sub(worldToScreen(before.vertices[seed.a])),startPct=target?.[0]?.position??cutT;renderMesh();drag={kind:'loopSlide',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,startPct,rail,group:target,armed:false};controls.enabled=false;canvas.setPointerCapture(event.pointerId);return;}
 if((directTool==='extrude'||directTool==='inset')&&event.isPrimary){const hit=pickKind(event,'face');if(!hit)return;const before=mesh.clone(),center=before.faceCenter(hit.index),screenCenter=worldToScreen(center),startPointer=new THREE.Vector2(event.clientX,event.clientY);let insetRail=screenCenter.clone().sub(startPointer),insetScale=insetRail.length();if(insetScale<20){insetRail.set(0,-1);insetScale=120;}else insetRail.normalize();clearSelection();drag={kind:'faceTool',faceTool:directTool,pointerId:event.pointerId,faceIndex:hit.index,startMesh:before,startX:event.clientX,startY:event.clientY,normal2D:projectedFaceNormal2D(before,hit.index),insetRail,insetScale,armed:false,changed:false,liveValue:0};controls.enabled=false;canvas.setPointerCapture(event.pointerId);renderMesh();return;}
 const loopHit=pickLoopSlide(event);if(loopHit&&event.isPrimary){const{item,group}=loopHit;setActiveLoopGroup(group);renderMesh();const a=worldToScreen(new THREE.Vector3(...item.start)),b=worldToScreen(new THREE.Vector3(...item.end));let rail=b.clone().sub(a);if(rail.lengthSq()<25){let best=null,bestLen=0;for(const ci of group){const candidate=worldToScreen(new THREE.Vector3(...ci.end)).sub(worldToScreen(new THREE.Vector3(...ci.start))),len=candidate.lengthSq();if(len>bestLen){bestLen=len;best=candidate;}}if(best)rail=best;}drag={kind:'loopSlide',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,startPct:Number(document.querySelector('#loopSlide').value)/100,rail,group,armed:false};controls.enabled=false;canvas.setPointerCapture(event.pointerId);return;}
 const hit=pick(event);if(!hit)return;backgroundTap=null;if(hit.type==='vertex')armVertexHold(event,hit.index);if(hit.type==='edge')armEdgeHold(event,hit.index);if(hit.type==='face'){gestureDebug('FACE CANVAS DOWN',{face:hit.index,pid:event.pointerId,pointer:event.pointerType});armFaceHold(event,hit.index);}const alreadySelected=hit.type==='object'?selection?.type==='object':selectionHas(hit.type,hit.index);if(selectionMode!=='object'&&!alreadySelected){toggleSelection(hit);if(hit.type==='edge'&&selectionHas('edge',hit.index))selectedEdgeCutT=edgeTapFraction(hit.index,event);renderMesh();return;}
 if(!alreadySelected){selection=hit.type==='object'?hit:makeSelection(hit.type,[hit.index],hit.index);if(hit.type==='edge')selectedEdgeCutT=edgeTapFraction(hit.index,event);renderMesh();return;}if(hit.type==='edge')selectedEdgeCutT=edgeTapFraction(hit.index,event);if(!event.isPrimary)return;if(selectionMode!=='object')componentTapIntent={pointerId:event.pointerId,hit:{type:hit.type,index:hit.index},startX:event.clientX,startY:event.clientY,startTime:performance.now(),cancelled:false};const center=componentCenter(selection);{const gizmoConstraint=globalThis.__boxlabTotalGizmo?.activeConstraint?.(),uiAxis=document.querySelector('#transformPrecision [data-constraint].active')?.dataset?.constraint,explicitAxis=['x','y','z'].includes(gizmoConstraint)?gizmoConstraint:['x','y','z'].includes(uiAxis)?uiAxis:null,explicitPlane=['xy','xz','yz'].includes(gizmoConstraint)?gizmoConstraint:null,planeNormal=explicitPlane==='xy'?WORLD_AXES.z:explicitPlane==='xz'?WORLD_AXES.y:explicitPlane==='yz'?WORLD_AXES.x:null,plane=planeNormal?new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal,center):screenPlaneAt(center),start=rayPlanePoint(event,plane);drag={kind:'component',pointerId:event.pointerId,selection:selection?.type==='object'?{type:'object',index:0}:{type:selection.type,index:selection.index,indices:[...selectionIndices()]},tapHit:selectionMode==='object'?null:{type:hit.type,index:hit.index},start,last:start?.clone(),plane,startMesh:mesh.clone(),center:center.clone(),axisScreens:projectedWorldAxes(center),axisLock:explicitAxis,planeLock:explicitPlane,gizmoConstraint:gizmoConstraint||null,inferenceSnap:null,softSnap:null,liveDelta:new THREE.Vector3(),startX:event.clientX,startY:event.clientY,startTime:performance.now(),changed:false,armed:false};}controls.enabled=false;canvas.setPointerCapture(event.pointerId);
});
window.addEventListener('pointermove',event=>{if(!backgroundTap||backgroundTap.pointerId!==event.pointerId)return;if(Math.hypot(event.clientX-backgroundTap.startX,event.clientY-backgroundTap.startY)>=EDIT_DRAG_THRESHOLD){backgroundTap.moved=true;backgroundSelectionTap.reset('pointer-navigation');}},true);
canvas.addEventListener('pointermove',event=>{if(!componentTapIntent||componentTapIntent.pointerId!==event.pointerId||componentTapIntent.cancelled)return;if(Math.hypot(event.clientX-componentTapIntent.startX,event.clientY-componentTapIntent.startY)>TAP_MAX_MOVE)componentTapIntent.cancelled=true;});
canvas.addEventListener('pointermove',event=>{
  if(!vertexHold||vertexHold.pointerId!==event.pointerId)return;
  if(!vertexHold.fired){
    if(Math.hypot(event.clientX-vertexHold.startX,event.clientY-vertexHold.startY)>=EDGE_HOLD_MOVE)cancelVertexHold(event.pointerId);
    return;
  }
  const dy=event.clientY-vertexHold.startY;
  if(Math.abs(dy)>=SELECTION_SCRUB_LOCK)applyVerticalSelectionScrub(vertexHold,dy);
  event.preventDefault();
});
canvas.addEventListener('pointermove',event=>{
  if(!faceHold||faceHold.pointerId!==event.pointerId)return;
  if(!faceHold.fired){
    if(Math.hypot(event.clientX-faceHold.startX,event.clientY-faceHold.startY)>=EDGE_HOLD_MOVE){gestureDebug('FACE HOLD CANCEL MOVE',{pid:event.pointerId});cancelFaceHold(event.pointerId);}
    return;
  }
  const dx=event.clientX-faceHold.startX,dy=event.clientY-faceHold.startY;
  if(!faceHold.scrubAxis&&Math.max(Math.abs(dx),Math.abs(dy))>=SELECTION_SCRUB_LOCK){
    faceHold.scrubAxis=Math.abs(dy)>Math.abs(dx)*1.15?'vertical':'horizontal';
    gestureDebug('FACE SCRUB AXIS',{axis:faceHold.scrubAxis,dx:Math.round(dx),dy:Math.round(dy),pid:event.pointerId});
  }
  if(faceHold.scrubAxis==='vertical'){
    applyVerticalSelectionScrub(faceHold,dy);
  }else if(faceHold.candidates.length){
    const step=Math.max(0,Math.round(dx/EDGE_SCRUB_STEP));
    applyFaceHoldCandidate(faceHold,step);
  }
  event.preventDefault();
});
canvas.addEventListener('pointermove',event=>{
  if(!edgeHold||edgeHold.pointerId!==event.pointerId)return;
  if(!edgeHold.fired){
    if(Math.hypot(event.clientX-edgeHold.startX,event.clientY-edgeHold.startY)>=EDGE_HOLD_MOVE)cancelEdgeHold(event.pointerId);
    return;
  }
  const dx=event.clientX-edgeHold.startX,dy=event.clientY-edgeHold.startY;
  if(!edgeHold.scrubAxis&&Math.max(Math.abs(dx),Math.abs(dy))>=SELECTION_SCRUB_LOCK){
    edgeHold.scrubAxis=Math.abs(dy)>Math.abs(dx)*1.15?'vertical':'horizontal';
    gestureDebug('EDGE SCRUB AXIS',{axis:edgeHold.scrubAxis,dx:Math.round(dx),dy:Math.round(dy),pid:event.pointerId});
  }
  if(edgeHold.scrubAxis==='vertical'){
    applyVerticalSelectionScrub(edgeHold,dy);
  }else if(edgeHold.candidates.length){
    const step=Math.max(0,Math.round(dx/EDGE_SCRUB_STEP));
    applyEdgeHoldCandidate(edgeHold,step);
  }
  event.preventDefault();
});
function finishFaceHold(event){
  if(faceHold?.pointerId!==event.pointerId)return false;
  gestureDebug('FACE HOLD POINTERUP',{pid:event.pointerId,fired:!!faceHold.fired,target:event.target?.id||event.target?.tagName||'unknown'});
  cancelFaceHold(event.pointerId);
  return true;
}
function finishEdgeHold(event){
  if(edgeHold?.pointerId!==event.pointerId)return false;
  const hold=edgeHold;
  if(event.type==='pointercancel'){
    const restore=[...new Set(hold.restoreIndices||[])];
    selection=makeSelection('edge',restore,restore.at(-1)??null);
    renderMesh();
    resetEdgeHoldCycle();
    gestureDebug('EDGE HOLD CANCEL RESTORE',{pid:event.pointerId,count:restore.length});
  }else if(hold.fired&&hold.scrubAxis==='vertical'){
    // Grow/Shrink already owns the current selection; do not replay a sideways outline.
    resetEdgeHoldCycle();
    gestureDebug('EDGE HOLD VERTICAL COMMIT',{pid:event.pointerId,count:selectionIndices().length});
  }else if(hold.fired&&hold.candidates?.length){
    const candidate=hold.candidates[hold.candidateIndex];
    const result=[...new Set([...(hold.baseIndices||[]),...candidate.indices])];
    selection=makeSelection('edge',result,hold.edgeIndex);
    renderMesh();
    edgeHoldCycle={
      seedIndex:hold.edgeIndex,
      baseIndices:[...(hold.baseIndices||[])],
      contributionIndices:[...candidate.indices],
      resultSignature:sameEdgeSelectionSignature(result)
    };
    gestureDebug('EDGE HOLD COMMIT',{pid:event.pointerId,kind:candidate.kind,baseCount:hold.baseIndices?.length||0,candidateCount:candidate.indices.length,resultCount:result.length});
  }
  cancelEdgeHold(event.pointerId);
  return true;
}
// Component holds must finish above canvas/document owners because the Total Gizmo can
// appear after pointerdown and become the pointerup target. Window capture guarantees
// that a released tap cannot leave a latent Face/Edge hold timer behind.
function finishVertexHold(event){
  if(vertexHold?.pointerId!==event.pointerId)return false;
  cancelVertexHold(event.pointerId);
  return true;
}
window.addEventListener('pointerup',event=>{finishVertexHold(event);finishFaceHold(event);finishEdgeHold(event);},true);
window.addEventListener('pointercancel',event=>{finishVertexHold(event);finishFaceHold(event);finishEdgeHold(event);},true);
// Existing background owner manages tap-clear and hold-invert; no tap pairing.
const backgroundSelectionTap={reset:reason=>{if(backgroundTap?.paint)backgroundTap.cancelled=true;cancelBackgroundHold(reason||'cancel');}};
let backgroundHold=null;
function cancelBackgroundHold(reason){
  if(!backgroundHold)return;
  clearTimeout(backgroundHold.timer);backgroundHold.cancelled=true;
  gestureDebug('BACKGROUND HOLD CANCEL',{reason,pid:backgroundHold.pointerId});
}
function backgroundSelectionContext(){return selectionMode+':'+(globalThis.__boxlabObjectManager?.activeId||'active');}
function readBackgroundSelection(){return selectionMode==='object'?[...(globalThis.__boxlabObjectSelection?.ids||[])]:selectionIndices();}
function backgroundHoldBlocked(){if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active))return true;return !!directTool||(!!globalThis.__boxlabToolSession?.isActive?.()&&!globalThis.__boxlabViewportPaint?.backgroundHoldAllowed?.())||!!globalThis.__boxlabFaceValueViewportSession?.active?.()||!!globalThis.__boxlabEdgeViewportSession?.loopActive?.()||!!globalThis.__boxlabBevelViewportSession?.edgeActive?.()||!!globalThis.__boxlabSlideViewportSession?.active?.()||!!globalThis.__boxlabToolBackgroundExit?.active?.();}
function beginBackgroundHold(event){
  if(backgroundHold)clearTimeout(backgroundHold.timer);
  backgroundHold=null;
  if(event.pointerType==='pen'&&!(event.buttons&1)&&!(event.pressure>0))return;
  if(backgroundHoldBlocked()||!(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)&&(globalThis.__boxlabObjectManager?.pickObject?.(event)||globalThis.__boxlabSelectionBridge?.pickObject?.(event)))return;
  const hold={pointerId:event.pointerId,context:backgroundSelectionContext(),mesh,seed:[...readBackgroundSelection()],fired:false,cancelled:false,timer:null};
  backgroundHold=hold;
  hold.timer=setTimeout(()=>{
    if(backgroundHold!==hold||hold.cancelled||backgroundTap?.pointerId!==hold.pointerId||backgroundTap.moved||backgroundTap.cancelled)return;
    if(backgroundHoldBlocked()||hold.context!==backgroundSelectionContext()||hold.mesh!==mesh||JSON.stringify(hold.seed)!==JSON.stringify(readBackgroundSelection())){cancelBackgroundHold('context-selection-session');return;}
    hold.fired=true;
    resetEdgeHoldCycle();
    if(selectionMode==='object')globalThis.__boxlabObjectSelection?.invert?.(hold.seed);
    else globalThis.__boxlabSelectionSetPolish?.invert?.(hold.seed);
    gestureDebug('BACKGROUND HOLD INVERT',{pid:hold.pointerId,mode:selectionMode,seed:hold.seed.length,count:readBackgroundSelection().length});
  },500);
}
// Native release timestamp identifies duplicate delivery without Safari timers.
let completedBackgroundRelease=null;
window.addEventListener('boxlab-background-tap-cancelled',()=>backgroundSelectionTap.reset('object-activation-navigation'));
window.addEventListener('blur',()=>backgroundSelectionTap.reset('window-blur'));
function completeBackgroundSelectionTap(point){
  if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active))return;
  if(completedBackgroundRelease?.pointerId===point.pointerId&&completedBackgroundRelease.timeStamp===point.timeStamp)return;
  if(backgroundHold?.pointerId===point.pointerId){
    clearTimeout(backgroundHold.timer);
    if(backgroundHold.fired){completedBackgroundRelease={pointerId:point.pointerId,timeStamp:point.timeStamp};return;}
  }
  if(directTool||globalThis.__boxlabToolSession?.isActive?.()){gestureDebug('BACKGROUND TAP BLOCKED',{pid:point.pointerId,mode:selectionMode,direct:directTool,session:globalThis.__boxlabToolSession?.current?.()?.id||null});return;}
  const lasso=globalThis.__boxlabLasso;
  if(lasso?.isArmed?.()){
    if(lasso.isDrawing?.()||globalThis.__boxlabObjectManager?.pickObject?.(point)||globalThis.__boxlabSelectionBridge?.pickObject?.(point))return;
    lasso.setArmed(false);
  }
  if(Number.isInteger(point.pointerId)&&Number.isFinite(point.timeStamp)){
    if(completedBackgroundRelease?.pointerId===point.pointerId&&completedBackgroundRelease.timeStamp===point.timeStamp)return;
    completedBackgroundRelease={pointerId:point.pointerId,timeStamp:point.timeStamp};
  }
  const objectMode=selectionMode==='object',objectSelection=globalThis.__boxlabObjectSelection;
  if(objectMode&&globalThis.__boxlabObjectManager?.pickObject?.(point))return;
  const read=()=>objectMode?[...(objectSelection?.ids||[])]:selectionIndices();
  resetEdgeHoldCycle();clearSelection();renderMesh();
  const result='clear';
  gestureDebug('BACKGROUND TAP COMPLETE',{pid:point.pointerId,mode:selectionMode,result,count:read().length,stamp:point.timeStamp});
}
window.addEventListener('pointerup',event=>{
  if(backgroundHold?.pointerId===event.pointerId){
    clearTimeout(backgroundHold.timer);
    if(backgroundHold.fired)completedBackgroundRelease={pointerId:event.pointerId,timeStamp:event.timeStamp};
    backgroundHold=null;
  }
  if(!backgroundTap||backgroundTap.pointerId!==event.pointerId)return;
  const tap=backgroundTap;backgroundTap=null;
  const moved=tap.moved||Math.hypot(event.clientX-tap.startX,event.clientY-tap.startY)>=EDIT_DRAG_THRESHOLD;
  if(tap.paint){
    completedBackgroundRelease={pointerId:event.pointerId,timeStamp:event.timeStamp};
    const paint=globalThis.__boxlabViewportPaint;
    if(!tap.cancelled&&!moved&&paint===tap.paint&&paint.active&&paint.sessionKey===tap.paintSession&&tap.mesh===mesh&&tap.context===backgroundSelectionContext()&&paint.isBackgroundPoint?.(event))paint.showTools?.(event);
    return;
  }
  if(!tap.cancelled&&!moved&&(!Number.isFinite(tap.startedAt)||event.timeStamp-tap.startedAt<=TAP_MAX_MS)){
    if(globalThis.__boxlabFaceValueViewportSession?.active?.()||globalThis.__boxlabEdgeViewportSession?.loopActive?.()||globalThis.__boxlabBevelViewportSession?.edgeActive?.()||globalThis.__boxlabSlideViewportSession?.active?.()||globalThis.__boxlabToolBackgroundExit?.active?.()){
      completedBackgroundRelease={pointerId:event.pointerId,timeStamp:event.timeStamp};
      window.dispatchEvent(new CustomEvent('boxlab-viewport-background-tap',{detail:{pointerId:event.pointerId,timeStamp:event.timeStamp,clientX:event.clientX,clientY:event.clientY}}));
    }else{completeBackgroundSelectionTap(event);}
  }
},true);
window.addEventListener('pointercancel',event=>{if(backgroundHold?.pointerId===event.pointerId){clearTimeout(backgroundHold.timer);backgroundHold=null;}if(backgroundTap?.pointerId===event.pointerId)backgroundTap=null;backgroundSelectionTap.reset('pointer-cancel');},true);
// Pencil orbit owner already distinguishes taps from navigation drags.
window.addEventListener('boxlab-pencil-background-tap',event=>{
  if(globalThis.__boxlabUVSurfaceSeams?.active||globalThis.__boxlabUVSurfaceIslands?.active)return;
  if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active))return; // Paint uses the original window-capture tap completion above.
  if(globalThis.__boxlabFacegroupStroke?.selecting)return;
  if(globalThis.__boxlabToolBackgroundExit?.ownsPoint?.(event.detail))return;
  if(completedBackgroundRelease?.pointerId===event.detail?.pointerId&&completedBackgroundRelease.timeStamp===event.detail?.timeStamp)return;
  if(!globalThis.__boxlabFaceValueViewportSession?.active?.()&&!globalThis.__boxlabEdgeViewportSession?.loopActive?.()&&!globalThis.__boxlabBevelViewportSession?.edgeActive?.()&&!globalThis.__boxlabSlideViewportSession?.active?.()&&!globalThis.__boxlabToolBackgroundExit?.active?.()){backgroundTap=null;completeBackgroundSelectionTap(event.detail||{});return;}
  backgroundTap=null;completedBackgroundRelease={pointerId:event.detail?.pointerId,timeStamp:event.detail?.timeStamp};
  window.dispatchEvent(new CustomEvent('boxlab-viewport-background-tap',{detail:event.detail}));
});
canvas.addEventListener('pointermove',event=>{if(!drag||drag.pointerId!==event.pointerId)return;const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;if(!drag.armed){if(Math.hypot(dx,dy)<EDIT_DRAG_THRESHOLD)return;drag.armed=true;if(drag.kind==='faceTool'){clearLoopSlide();history.push(drag.startMesh);drag.changed=true;}else if(drag.kind==='component'&&toolMode==='move'&&axisSnapEnabled&&!drag.axisLock)drag.axisLock=chooseAxisLock(new THREE.Vector2(dx,dy),drag.axisScreens);}if(drag.kind==='vertexBevel'){const amount=Math.round(THREE.MathUtils.clamp(drag.width+dx*.25,2,49));document.querySelector('#vertexBevelWidth').value=String(amount);document.querySelector('#vertexBevelWidthOut').textContent=`${amount}%`;mesh=drag.startMesh.clone();drag.preview=!!mesh.bevelVertex?.(drag.vertexIndex,amount/100);if(!drag.preview)mesh=drag.startMesh.clone();renderMesh();return;}if(drag.kind==='loopSlide'){const lenSq=drag.rail.lengthSq();if(lenSq<1)return;const amount=THREE.MathUtils.clamp(drag.startPct+new THREE.Vector2(dx,dy).dot(drag.rail)/lenSq,.05,.95);if(mesh.loopSlide(drag.group,amount)){setActiveLoopGroup(drag.group);renderMesh();}return;}if(drag.kind==='faceTool'){mesh=drag.startMesh.clone();if(drag.faceTool==='extrude'){const fi=drag.faceIndex,normal=drag.startMesh.faceNormal(fi),center=drag.startMesh.faceCenter(fi),facing=Math.max(.2,Math.abs(normal.dot(new THREE.Vector3().subVectors(camera.position,center).normalize()))),amount=new THREE.Vector2(dx,dy).dot(drag.normal2D)*.006/facing;drag.liveValue=amount;const result=mesh.extrudeFace(fi,amount);selection=result?makeSelection('face',[result.index??result],result.index??result):null;}else{const amount=THREE.MathUtils.clamp(new THREE.Vector2(dx,dy).dot(drag.insetRail)/Math.max(30,drag.insetScale),.01,.95);drag.liveValue=amount;const result=mesh.insetFace(drag.faceIndex,amount);selection=result?makeSelection('face',[result.index??result],result.index??result):null;}renderMesh();return;}const now=rayPlanePoint(event,drag.plane);if(!now||!drag.last||!drag.start)return;beginDragChange();mesh=drag.startMesh.clone();drag.inferenceSnap=null;if(toolMode==='move'){let total;if(drag.axisLock&&drag.axisScreens[drag.axisLock]){const rail=drag.axisScreens[drag.axisLock];let amount=new THREE.Vector2(dx,dy).dot(rail)/rail.lengthSq();drag.softSnap=null;const gridAmount=['x','y','z'].includes(drag.gizmoConstraint)?globalThis.__boxlabProjectGrid?.snapAmount?.(amount):null;const gridSnapped=Number.isFinite(gridAmount);if(gridSnapped){amount=gridAmount;}else if(['x','y','z'].includes(drag.gizmoConstraint)){const snap=softDetent(amount,adaptiveMoveStep(rail.length()),rail.length());amount=snap.value;if(snap.snapped)drag.softSnap=snap;}if(!gridSnapped&&axisSnapEnabled&&inferenceSnapEnabled){const inferred=inferAxisSnap(drag.startMesh,drag.selection,drag.axisLock,amount,rail.length());if(inferred){amount=inferred.delta;drag.inferenceSnap=inferred;}else{const cross=crossObjectMoveSnap(event,drag.startMesh,drag.selection,drag.axisLock);if(cross){total=cross.delta;drag.inferenceSnap={type:cross.type};}}}if(!total)total=WORLD_AXES[drag.axisLock].clone().multiplyScalar(amount);}else{total=now.clone().sub(drag.start);const cross=crossObjectMoveSnap(event,drag.startMesh,drag.selection,null);if(cross){total=cross.delta;drag.inferenceSnap={type:cross.type};}}drag.liveDelta.copy(total);moveSelection(drag.selection,total);}else if(toolMode==='scale'){let factor=THREE.MathUtils.clamp(Math.exp((dx-dy)*.006),.1,5);const giz=globalThis.__boxlabActiveGizmoDrag;if(giz?.tool==='scale'){const snap=softScaleDetent(factor);factor=snap.value;drag.softScaleSnap=snap.snapped?snap:null;}scaleSelection(drag.selection,factor);if(status&&giz?.tool==='scale')status.textContent=`Scale • ${drag.axisLock?drag.axisLock.toUpperCase():'Uniform'} • ${factor.toFixed(2)}×${drag.softScaleSnap?' • detent':''}`;}drag.last=now;renderMesh();});
canvas.addEventListener('pointerup',event=>{
  if(!componentTapIntent||componentTapIntent.pointerId!==event.pointerId)return;
  const intent=componentTapIntent;componentTapIntent=null;
  const elapsed=performance.now()-intent.startTime;
  const moved=Math.hypot(event.clientX-intent.startX,event.clientY-intent.startY);
  if(intent.cancelled||elapsed>TAP_MAX_MS||moved>TAP_MAX_MOVE)return;
  if(drag?.pointerId===event.pointerId&&drag.kind==='component'){
    if(drag.armed)mesh=drag.startMesh;
    drag=null;controls.enabled=true;
    try{canvas.releasePointerCapture?.(event.pointerId);}catch{}
  }
  resetEdgeHoldCycle();
  toggleSelection(intent.hit);
  if(intent.hit.type==='edge')selectedEdgeCutT=.5;
  renderMesh();
});
canvas.addEventListener('pointercancel',event=>{if(componentTapIntent?.pointerId===event.pointerId)componentTapIntent=null;});

window.addEventListener('boxlab-pencil-orbit-claim',event=>{
  backgroundSelectionTap.reset('pencil-orbit');
  const pointerId=event.detail?.pointerId;
  if(!Number.isInteger(pointerId))return;
  const gizmoDrag=globalThis.__boxlabActiveGizmoDrag;
  if(gizmoDrag){
    // A Pencil orbit can take over after the browser retargets a contact. Use
    // the gizmo owner's active pointer, not the newly claimed orbit id, so the
    // original transform preview is rolled back and every handle is restored.
    globalThis.__boxlabTransformUpgrade?.cancelGizmoGesture?.(gizmoDrag.pointerId);
    globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});
  }
  cancelVertexHold(pointerId);
  cancelFaceHold(pointerId);
  cancelEdgeHold(pointerId);
  if(componentTapIntent?.pointerId===pointerId)componentTapIntent=null;
  if(backgroundTap?.pointerId===pointerId)backgroundTap=null;
  if(drag?.pointerId===pointerId){
    const current=drag;
    if(current.startMesh&&!current.changed)mesh=current.startMesh;
    drag=null;
    controls.enabled=true;
    try{canvas.releasePointerCapture?.(pointerId);}catch{}
    renderMesh();
  }else{
    controls.enabled=true;
    try{canvas.releasePointerCapture?.(pointerId);}catch{}
  }
  gestureDebug('PEN ORBIT MAIN YIELD',{pid:pointerId});
});

function endDrag(event){if(!drag||drag.pointerId!==event.pointerId)return;const current=drag;globalThis.__boxlabLastTransformFeedback=current?.kind==='component'?{tool:toolMode,axis:current.axisLock||null,plane:current.planeLock||null,delta:current.liveDelta?.clone?.()||null,softSnap:current.softSnap||null}:null;drag=null;controls.enabled=true;if(current.kind==='vertexBevel'){if(current.preview&&event.type==='pointerup'){history.push(current.startMesh);clearSelection();}else mesh=current.startMesh;}else if(current.kind==='component'&&current.armed){resetEdgeHoldCycle();}renderMesh();if(current.kind==='component'&&current.armed&&event.type==='pointerup'){window.dispatchEvent(new CustomEvent('boxlab-transform-end',{detail:{tool:toolMode,constraint:current.axisLock||current.planeLock||current.gizmoConstraint||'free',pointerId:event.pointerId,owner:'main'}}));}}canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);

// Main owns direct Object moves; retire its drag before changing edit context.
function finishPendingObjectMove(){
  if(drag?.kind==='component'&&drag.selection?.type==='object')endDrag({type:'pointerup',pointerId:drag.pointerId});
}
window.addEventListener('pointerup',event=>{
  if(drag?.kind==='component'&&drag.selection?.type==='object')endDrag(event);
},true);
window.addEventListener('pointercancel',event=>{
  if(drag?.kind==='component'&&drag.selection?.type==='object')endDrag(event);
},true);

function transferSelection(nextMode){if(selection?.type==='face'&&nextMode==='edge'){const edgeByKey=new Map(mesh.edges().map((edge,index)=>[mesh.edgeKey(edge.a,edge.b),index])),ids=new Set();selectionIndices().forEach(faceIndex=>{const face=mesh.faces[faceIndex]||[];for(let i=0;i<face.length;i++){const edgeIndex=edgeByKey.get(mesh.edgeKey(face[i],face[(i+1)%face.length]));if(Number.isInteger(edgeIndex))ids.add(edgeIndex);}});return makeSelection('edge',[...ids]);}if(selection?.type==='edge'&&nextMode==='vertex'){const ids=new Set(),edges=mesh.edges();selectionIndices().forEach(edgeIndex=>{const edge=edges[edgeIndex];if(edge){ids.add(edge.a);ids.add(edge.b);}});return makeSelection('vertex',[...ids]);}return null;}
document.querySelectorAll('#selectionModes button').forEach(btn=>btn.addEventListener('click',event=>{finishPendingObjectMove();resetEdgeHoldCycle();cancelFaceHold();const nextMode=btn.dataset.mode,transferred=transferSelection(nextMode);setDirectTool(null);selectionMode=nextMode;selection=selectionMode==='object'?{type:'object',index:0}:transferred;manuallyLockedMode=!inferredModeClick&&event.isTrusted&&['vertex','edge','face'].includes(nextMode)?nextMode:null;manualLockSawSelection=!!manuallyLockedMode&&selectionIndices().length>0;if(selectionMode==='object'){multiSelectEnabled=false;document.querySelector('#multiSelectToggle').checked=false;}selectedEdgeCutT=.5;renderMesh();}));
document.querySelectorAll('#toolModes button').forEach(btn=>btn.addEventListener('click',()=>{setDirectTool(null);toolMode=btn.dataset.tool;renderMesh();}));
document.querySelector('#multiSelectToggle').addEventListener('change',e=>{multiSelectEnabled=e.target.checked&&selectionMode!=='object';renderMesh();});document.querySelector('#selectAllBtn').addEventListener('click',selectAllCurrent);document.querySelector('#deselectAllBtn').addEventListener('click',()=>{clearSelection();renderMesh();});
function withFaceEdit(action){if(selection?.type!=='face'||!selectionCount())return;setDirectTool(null);clearLoopSlide();history.push(mesh);action();renderMesh();}
document.querySelector('#addVertexBtn').addEventListener('click',()=>{setDirectTool(directTool==='addVertex'?null:'addVertex');renderMesh();});document.querySelector('#vertexBevelBtn').addEventListener('click',()=>{setDirectTool(directTool==='vertexBevel'?null:'vertexBevel');renderMesh();});document.querySelector('#connectVertexBtn').addEventListener('click',connectSelectedVertices);document.querySelector('#weldVertexBtn').addEventListener('click',weldSelectedVertices);document.querySelector('#deleteVertexBtn').addEventListener('click',deleteSelectedVertices);document.querySelector('#deleteEdgeBtn').addEventListener('click',deleteSelectedEdges);document.querySelector('#fillFaceBtn').addEventListener('click',fillSelectedFace);
document.querySelector('#extrudeBtn').addEventListener('click',()=>{setDirectTool(directTool==='extrude'?null:'extrude');renderMesh();});document.querySelector('#insetBtn').addEventListener('click',()=>{setDirectTool(directTool==='inset'?null:'inset');renderMesh();});document.querySelector('#deleteFaceBtn').addEventListener('click',()=>withFaceEdit(()=>{selectionIndices().sort((a,b)=>b-a).forEach(i=>mesh.deleteFace(i));mesh.compactUnusedVertices?.({preserveLoose:true});clearSelection();}));
document.querySelector('#loopCutCount').addEventListener('input',e=>{document.querySelector('#loopCutCountOut').textContent=String(e.target.value);syncDirectToolControls();});document.querySelector('#loopCutBtn').addEventListener('click',()=>{setDirectTool(directTool==='loopCut'?null:'loopCut');renderMesh();});
document.querySelector('#inferenceSnapToggle').addEventListener('change',e=>{inferenceSnapEnabled=e.target.checked;renderMesh();});
document.querySelector('#loopSlide').addEventListener('input',e=>{const pct=Number(e.target.value);document.querySelector('#loopSlideOut').textContent=`${pct}%`;if(activeLoopSlide&&mesh.loopSlide(activeLoopSlide,pct/100))renderMesh();});document.querySelector('#creaseStrength').addEventListener('input',e=>{document.querySelector('#creaseStrengthOut').textContent=`${e.target.value}%`;});document.querySelector('#vertexBevelWidth').addEventListener('input',e=>{document.querySelector('#vertexBevelWidthOut').textContent=`${e.target.value}%`;});
document.querySelector('#applyCreaseBtn').addEventListener('click',()=>{setDirectTool(directTool==='crease'?null:'crease');renderMesh();});document.querySelector('#clearCreaseBtn').addEventListener('click',()=>{if(selection?.type!=='edge'||!selectionCount())return;history.push(mesh);selectionIndices().forEach(i=>mesh.setEdgeCrease(i,0));renderMesh();});
function syncDirectionalSubd(){
 const section=document.getElementById('directionalSubd'),enabled=document.getElementById('subdSeparateAxes').checked;
 section.querySelector('#subdAxisLevels').hidden=!enabled;
 const hint=section.querySelector('#subdAxisHint');
 if(enabled&&(!subdEnabled||!subdFlat))hint.textContent=!subdEnabled?
   'Subdivision preview is off. Turn it on to see the cuts.':'Keep Shape is off. Turn it on to use these axes.';
 const uniform=document.querySelector('#subdLevel')?.closest('.range-row');
 if(uniform)uniform.style.display=subdEnabled&&subdFlat&&enabled?'none':'';
 const sliders=[...section.querySelectorAll('[data-subd-axis]')];
 for(const input of sliders)input.nextElementSibling.value=input.value;
 subdAxes=enabled?sliders.map(input=>Number(input.value)):null;
}
const directionalSubd=document.getElementById('directionalSubd');
const refreshDirectionalSubd=()=>{syncDirectionalSubd();if(subdEnabled&&subdFlat)renderMesh();};
function readDirectionalSlider(event){
 if(!event.target.matches('[data-subd-axis]'))return;
 const index='xyz'.indexOf(event.target.dataset.subdAxis);
 if(subdAxes?.[index]!==Number(event.target.value))refreshDirectionalSubd();
}
directionalSubd.addEventListener('change',event=>{
 // Only the explicit checkbox invokes preview; restoring an object's saved
 // values dispatches from the section and must not turn on either modifier.
 if(event.target.id==='subdSeparateAxes'&&event.target.checked){
  if(refuseNativeRefinementStack(event))return;
  subdEnabled=document.getElementById('subdToggle').checked=true;
  subdFlat=document.getElementById('subdFlatToggle').checked=true;
 }
 if(event.target.id==='subdSeparateAxes'||event.target===directionalSubd)refreshDirectionalSubd();
 else readDirectionalSlider(event);
});
directionalSubd.addEventListener('input',readDirectionalSlider);
syncDirectionalSubd();
function refuseNativeRefinementStack(event){
 // Project activation restores complete settings through synthetic changes;
 // the evaluator protects those independently instead of rewriting saved state.
 if(!event.isTrusted||!event.target.checked)return false;
 const reason=nativeRefinementStackBlock(globalThis.__boxlabObjectManager?.activeObject?.(),refinementInputs());
 if(!reason)return false;
 event.target.checked=false;
 document.querySelector('#selectionStatus').textContent=reason;
 return true;
}
document.querySelectorAll('[data-mirror-axis]').forEach(input=>input.addEventListener('change',event=>{if(refuseNativeRefinementStack(event))return;mirrorAxes[input.dataset.mirrorAxis]=mirrorInputValue(input);if(!input.checked)delete input.dataset.mirrorOffset;renderMesh();}));document.querySelector('#alignMirrorBtn').addEventListener('click',alignObjectToMirrorPlanes);document.querySelector('#subdToggle').addEventListener('change',e=>{if(refuseNativeRefinementStack(e))return;subdEnabled=e.target.checked;syncDirectionalSubd();renderMesh();});document.querySelector('#subdFlatToggle').addEventListener('change',e=>{subdFlat=e.target.checked;syncDirectionalSubd();renderMesh();});document.querySelector('#cageToggle').addEventListener('change',e=>{showCage=e.target.checked;renderMesh();});document.querySelector('#subdLevel').addEventListener('input',e=>{subdLevel=Number(e.target.value);document.querySelector('#subdLevelOut').textContent=String(subdLevel);renderMesh();});
// Checkbox pre-activation temporarily changes checked *before* click and
// fires input before change. Cancel the trusted click at capture, before any
// observer can persist that temporary modifier value. Keep the change guard
// for other activation paths and synthetic project restoration unchanged.
window.addEventListener('click',event=>{
 const input=event.target;
 if(!event.isTrusted||!input.matches?.('#subdToggle,#subdSeparateAxes,[data-mirror-axis]')||!input.checked)return;
 const reason=nativeRefinementStackBlock(globalThis.__boxlabObjectManager?.activeObject?.(),refinementInputs());
 if(!reason)return;
 event.preventDefault();
 event.stopImmediatePropagation();
 document.querySelector('#selectionStatus').textContent=reason;
},true);
globalThis.__boxlabSelectionBridge={mode:()=>selectionMode,has:(type,index)=>selectionHas(type,index),indices:()=>selectionIndices(),pick:(type,event)=>type==='object'?pickObject(event):pickKind(event,type),pickObject:(event)=>pickObject(event),pickHits:(type,event,options)=>pickKindHits(event,type,options),toggle:(type,index)=>{if(selectionMode!==type||!Number.isInteger(index))return false;toggleSelection({type,index});renderMesh();return true;},set:(type,indices,primary=null)=>{if(selectionMode!==type)return false;selection=makeSelection(type,indices,primary);renderMesh();return true;},add:(type,index)=>{if(selectionMode!==type||selectionHas(type,index))return false;const current=selection?.type===type?selectionIndices():[];selection=makeSelection(type,[...current,index],index);renderMesh();return true;}};
document.querySelector('#undoBtn').addEventListener('click',doUndo);document.querySelector('#redoBtn').addEventListener('click',doRedo);document.querySelector('#resetBtn').addEventListener('click',()=>{setDirectTool(null);clearLoopSlide();clearSelection();const resetAll=globalThis.__boxlabObjectManager?.resetAll;if(!resetAll?.()){history.clear();mesh=EditableMesh.cube(1);}renderMesh();});document.querySelector('#exportBaseBtn').addEventListener('click',()=>downloadOBJ(modifiedBaseMesh(refinementBase()),`BoxLab-v${VERSION}-base.obj`));document.querySelector('#exportSubdBtn').addEventListener('click',()=>downloadOBJ(modifiedSubdMesh(),`BoxLab-v${VERSION}-subd${subdLevel}.obj`));
bindViewportSizing({element:wrap,resize});function animate(){requestAnimationFrame(animate);const perf=globalThis.__boxlabPerformance,frameStart=perf?.start();const controlsStart=perf?.start();controls.update();perf?.callback?.('main-controls',controlsStart);
 if(perf?.enabled){const start=performance.now();updateScreenSpaceSelection();const markersEnd=performance.now();renderer.render(scene,camera);const end=performance.now();perf.navigationRendered(end);perf.frame(start,markersEnd-start,end-markersEnd,renderer.info,mesh,history);}
 else{updateScreenSpaceSelection();renderer.render(scene,camera);}perf?.callback?.('main-frame',frameStart);}resize();renderMesh();animate();
