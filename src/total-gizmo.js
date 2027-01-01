import {projectUnit,setProjectUnit,sceneLength,displayLength,lengthUnitLabel} from './project-units.js?v=0.36.18.1478';
import {measureBaseSelection,factorForAxisSize} from './gizmo-dimensions.js?v=0.36.18.1344';
import {parseTransformExpression} from './transform-expression.js?v=0.36.18.1343';
import {bindRadialMove} from './radial-move.js?v=0.36.18.1134';
import {bindDragSelectionPuck} from './drag-selection-puck.js?v=0.36.18.1130';
import {compactRadialLabels} from './radial-compact-labels.js?v=0.36.18.1135';
import { installLocalPivot } from './gizmo-local-pivot.js?v=0.36.18.1511';
import { mountGizmoCornerControls } from './gizmo-corner-controls.js?v=0.36.18.1344';
import { placeToolSessionPanel } from './tool-session-panel-position.js?v=0.36.18.732';
import * as THREE from 'three';

// BoxLab v0.36.18.595 — Total Gizmo v1.
// BoxLab v0.36.18.597 — Total Gizmo transient-state reset on transform-menu interaction.
// Object-mode-only combined Move / Rotate / Scale overlay.
// Uses the established transform engine by arming its existing controls and
// forwarding the initial pointerdown to the viewport canvas. Protected
// multi-object-transform.js remains untouched.

const canvas=document.querySelector('#viewport');
const viewportWrap=document.querySelector('#viewportWrap');
const status=document.querySelector('#selectionStatus');
const modeButtons=[...document.querySelectorAll('#selectionModes button[data-mode]')];
const toolButtons=[...document.querySelectorAll('#toolModes button[data-tool]')];
const precision=()=>document.querySelector('#transformPrecision');
const SIZE=196;
const HALF=SIZE/2;
let activeHandle=null;
let pointerId=null;
let raf=0;
let explicitGizmoConstraint=null;
let awaitingTransformEnd=false;
let expanded=false;
let hubState='closed';
let hubSuppressedKey='';
let lastSelectionKey='';
let suspendedFaceTool=false;
let edgeExtrudeConstraintSession=false;
let objectTransformDismissed=false;
let objectBackgroundTap=null;


function state(){return globalThis.__boxlabBridgeState||null;}
function currentMode(){return globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset?.mode||'face';}
function multiObjectTransformActive(){const s=globalThis.__boxlabObjectSelection;return currentMode()==='object'&&(s?.ids?.size||0)>1;}
function objectSelected(){
  const selected=globalThis.__boxlabObjectSelection;
  if(selected?.multi)return selected.ids.size>0;
  const mgr=globalThis.__boxlabObjectManager;
  if(mgr?.selectedObjects){
    try{return (mgr.selectedObjects()||[]).length>0;}catch{}
  }
  return !!state()?.mesh;
}
// One presentation-only record. Never memoize loose/virtual topology: the
// authoritative edges() owner reconciles it. Exact ordered face comparisons
// detect even in-place edits and same-size face replacement; positions are
// deliberately not cached. Never share this record with modelling/pick owners.
const GIZMO_TOPOLOGY_WORDS=524288,GIZMO_EDGE_IDS=16384;
let gizmoEdgeSelectionMemo=null;
function gizmoPlainTopology(mesh,ids){
  return Array.isArray(mesh.faces)&&mesh.faces.length<=GIZMO_TOPOLOGY_WORDS&&
    ids.length<=GIZMO_EDGE_IDS&&
    (mesh.looseEdges==null||mesh.looseEdges.size===0)&&
    (mesh.looseVertices==null||mesh.looseVertices.size===0)&&
    !(mesh.__looseVirtualFaceKeys?.length);
}
function gizmoTopologyMatches(mesh,record){
  if(mesh!==record.mesh||mesh.edges!==record.edgeOwner||mesh.edgeKey!==record.keyOwner||
      mesh.faces.length!==record.faces||mesh.vertices.length!==record.vertices)return false;
  const words=record.words;
  let cursor=0;
  for(const face of mesh.faces){
    if(!Array.isArray(face)||cursor>=words.length||face.length!==words[cursor++])return false;
    for(let j=0;j<face.length;j++)if(cursor>=words.length||face[j]!==words[cursor++])return false;
  }
  return cursor===words.length;
}
function gizmoTopologyWords(mesh){
  let count=mesh.faces.length;
  for(const face of mesh.faces){
    if(!Array.isArray(face))return null;
    count+=face.length;
    if(count>GIZMO_TOPOLOGY_WORDS)return null;
  }
  const words=new Uint32Array(count);
  let cursor=0;
  for(const face of mesh.faces){
    words[cursor++]=face.length;
    for(const index of face){
      if(!Number.isInteger(index)||index<0||index>=mesh.vertices.length||index>0xffffffff)return null;
      words[cursor++]=index;
    }
  }
  return words;
}
function gizmoEdgeVertexIndices(mesh,ids){
  if(!ids.length){gizmoEdgeSelectionMemo=null;if(!gizmoPlainTopology(mesh,ids))mesh.edges();return[];}
  const eligible=gizmoPlainTopology(mesh,ids);
  const memo=gizmoEdgeSelectionMemo;
  if(eligible&&memo&&ids.length===memo.ids.length&&ids.every((id,i)=>id===memo.ids[i])&&
      gizmoTopologyMatches(mesh,memo))return memo.indices.slice();
  gizmoEdgeSelectionMemo=null;
  const edges=mesh.edges(),out=new Set();
  ids.forEach(i=>{const e=edges[i];if(e){out.add(e.a);out.add(e.b);}});
  const indices=[...out];
  // edges() can reconcile loose topology; only consider the final real faces
  // after an eligible canonical call. Invalid geometry retains the old path.
  if(eligible&&gizmoPlainTopology(mesh,ids)){
    const words=gizmoTopologyWords(mesh);
    if(words)gizmoEdgeSelectionMemo={mesh,edgeOwner:mesh.edges,keyOwner:mesh.edgeKey,faces:mesh.faces.length,
      vertices:mesh.vertices.length,words,ids:ids.slice(),indices:indices.slice()};
  }
  return indices;
}
function componentVertexIndices(mesh,mode=currentMode()){
  if(!mesh||mode!=='edge')gizmoEdgeSelectionMemo=null;
  if(!mesh)return[];
  if(mode==='object')return mesh.vertices.map((_,i)=>i);
  const ids=[...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])],out=new Set();
  if(mode==='vertex')ids.forEach(i=>{if(mesh.vertices[i])out.add(i);});
  else if(mode==='edge')return gizmoEdgeVertexIndices(mesh,ids);
  else if(mode==='face'){
    ids.forEach(i=>(mesh.faces[i]||[]).forEach(v=>out.add(v)));
  }
  return [...out];
}
function selectionAvailable(mesh,mode=currentMode(),indices=null){
  return mode==='object'?objectSelected():(indices??componentVertexIndices(mesh,mode)).length>0;
}
function selectionKey(mesh,mode=currentMode()){
  if(mode==='object'){
    const mgr=globalThis.__boxlabObjectManager;
    let ids=[];
    try{ids=[...(globalThis.__boxlabObjectSelection?.ids||[])];}catch{}
    const active=mgr?.activeId||ids[0]||'active';
    return `object:${active}:${ids.join(',')}`;
  }
  return `${mode}:${[...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])].sort((a,b)=>a-b).join(',')}`;
}
function vertexExtrudeConstraintSession(){
  return currentMode()==='vertex'&&!!globalThis.__boxlabVertexExtrude?.isArmed?.();
}
function setHubState(next,{reason='',resumeSuspended=true}={}){
  const mode=currentMode();
  let requested=mode==='object'&&!objectTransformDismissed&&next==='closed'?'transform':next;
  if(!['closed','transform','tools'].includes(requested))requested='closed';
  if(requested==='tools'&&!['face','edge','vertex','object'].includes(mode))requested='closed';

  if(edgeExtrudeConstraintSession&&mode==='edge'&&requested!=='transform'){
    const preservedEdges=[...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])];
    edgeExtrudeConstraintSession=false;
    syncEdgeExtrudeConstraintVisuals?.();
    resetTransientState?.({hideFloat:true});
    hubSuppressedKey='';
    requested='closed';
    queueMicrotask(()=>{
      globalThis.__boxlabEdgeExtrude?.setArmed?.(false);
      globalThis.__boxlabTransformArming?.disarm?.();
      if(currentMode()==='edge'&&preservedEdges.length){
        globalThis.__boxlabSelectionBridge?.set?.('edge',preservedEdges);
        hubSuppressedKey='';
        lastSelectionKey=selectionKey(state()?.mesh,'edge');
        hubState='closed';
        expanded=false;
        root.dataset.hubState='closed';
        root.dataset.expanded='false';
        root.hidden=false;
        requestAnimationFrame(()=>globalThis.__boxlabTransformArming?.disarm?.());
      }
    });
    gestureDebug('EDGE EXTRUDE SESSION CLOSE',{reason:reason||'return-to-puck',selectionPreserved:true,edges:preservedEdges.length});
  }

  if(vertexExtrudeConstraintSession()&&requested!=='transform'){
    globalThis.__boxlabVertexViewportSession?.close?.({cancelDrag:true,complete:false});
    requested='closed';
  }

  const wasTransform=hubState==='transform';
  const willTransform=requested==='transform';

  if(willTransform&&!wasTransform&&mode==='face'&&!suspendedFaceTool){
    suspendedFaceTool=!!globalThis.__boxlabFaceDirect?.suspendForTransform?.();
    if(suspendedFaceTool)gestureDebug('GIZMO SUSPEND FACE TOOL',{reason});
  }

  hubState=requested;
  expanded=hubState==='transform';
  root.dataset.hubState=hubState;
  root.dataset.expanded=expanded?'true':'false';

  if(hubState==='closed'&&suspendedFaceTool&&resumeSuspended){
    const resumed=!!globalThis.__boxlabFaceDirect?.resumeAfterTransform?.();
    gestureDebug('GIZMO RESUME FACE TOOL',{resumed,reason});
    suspendedFaceTool=false;
  }

  if(reason)gestureDebug('SELECTION HUB STATE',{mode,state:hubState,reason});
  return hubState;
}
function setExpanded(next,options={}){
  setHubState(next?'transform':'closed',options);
  return expanded;
}
function centerOf(mesh,mode=currentMode(),resolvedIndices=null){
  const local=globalThis.__boxlabLocalPivot?.frame?.();if(local)return local.center.clone();
  // Presentation anchor only: Multi's protected transform/pivot owner is unchanged.
  const selected=globalThis.__boxlabObjectSelection,mgr=globalThis.__boxlabObjectManager;
  if(mode==='object'&&selected?.multi){
    const objects=mgr?.objects||[];
    for(const id of selected.ids){
      const object=objects.find(o=>o.id===id&&o.visible!==false);
      const anchorMesh=id===mgr?.activeId?mesh:object?.mesh;
      if(object&&anchorMesh?.vertices?.length){mesh=anchorMesh;break;}
    }
  }
  const indices=resolvedIndices??componentVertexIndices(mesh,mode),c=new THREE.Vector3();
  if(!indices.length)return c;
  indices.forEach(i=>c.add(mesh.vertices[i]));
  return c.multiplyScalar(1/indices.length);
}
function screenPoint(v,camera){
  const p=v.clone().project(camera),r=canvas.getBoundingClientRect();
  return new THREE.Vector2((p.x*.5+.5)*r.width,(-p.y*.5+.5)*r.height);
}
function axisScreen(center,camera,axis){
  const o=screenPoint(center,camera);
  const d=screenPoint(center.clone().add(axis),camera).sub(o);
  if(d.lengthSq()<4)return new THREE.Vector2(1,0);
  return d.normalize();
}
function arm(tool,constraint='free'){
  const b=toolButtons.find(x=>x.dataset.tool===tool);
  if(!b||b.disabled)return false;
  const upgrade=globalThis.__boxlabTransformUpgrade;
  if(upgrade?.setContext){
    upgrade.setContext(tool,['x','y','z','free','auto'].includes(constraint)?constraint:'free');
    return true;
  }
  const arming=globalThis.__boxlabTransformArming;
  if(arming?.setTool){
    arming.setTool(tool);
    arming.setConstraint?.(constraint);
  }else{
    if(!b.classList.contains('active'))b.click();
    arming?.setConstraint?.(constraint);
  }
  return true;
}
function syntheticDown(event){
  const ev=new PointerEvent('pointerdown',{
    bubbles:true,cancelable:true,pointerId:event.pointerId,pointerType:'pen',
    isPrimary:event.isPrimary!==false,clientX:event.clientX,clientY:event.clientY,
    buttons:1,button:0,pressure:event.pressure||.5
  });
  canvas.dispatchEvent(ev);
}
function gestureDebug(stage,detail=null){globalThis.__boxlabGestureDebug?.log?.(stage,detail);}
function handleSpec(el){
  return {tool:el.dataset.tool,constraint:el.dataset.constraint||'free',kind:el.dataset.kind||''};
}
function onHandleDown(event){
  // A second handle must not overwrite an in-flight surface projection.
  if(globalThis.__boxlabTransformUpgrade?.surfaceMoveActive?.()){
    event.preventDefault();event.stopPropagation();return;
  }
  const mode=currentMode(),mesh=state()?.mesh;
  if(mode!=='object'&&!expanded){
    gestureDebug('GIZMO HANDLE REJECT COLLAPSED',{mode,pid:event.pointerId});
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if(!selectionAvailable(mesh,mode))return;
  hideFloatInput();
  const el=event.currentTarget,spec=handleSpec(el);
  if(globalThis.__boxlabLocalPivot?.handle?.(spec,event))return;
  if(vertexExtrudeConstraintSession()){
    event.preventDefault();event.stopImmediatePropagation();
    const owner=globalThis.__boxlabVertexExtrude;
    if(spec.tool!=='move'||owner.busy())return;
    owner.setDirection(['x','y','z','xy','xz','yz'].includes(spec.constraint)?spec.constraint:'free');
    syncEdgeExtrudeConstraintVisuals();
    return;
  }
  if(edgeExtrudeConstraintSession&&mode==='edge'){
    event.preventDefault();
    event.stopImmediatePropagation();
    if(spec.tool!=='move'||globalThis.__boxlabEdgeExtrude?.busy?.())return;
    const constraint=['x','y','z','xy','xz','yz'].includes(spec.constraint)?spec.constraint:'plane';
    const arming=globalThis.__boxlabTransformArming;
    if(!arming?.active?.())arming?.activateRealMove?.();
    arming?.setConstraint?.(constraint);
    globalThis.__boxlabEdgeExtrude?.setDirection?.(constraint);
    syncEdgeExtrudeConstraintVisuals();
    gestureDebug('EDGE EXTRUDE GIZMO CONSTRAINT',{constraint,kind:spec.kind||'',pid:event.pointerId});
    window.dispatchEvent(new CustomEvent('boxlab-edge-extrude-gizmo-constraint',{detail:{constraint,kind:spec.kind||''}}));
    if(status)status.textContent=`Edge Extrude • ${constraint==='plane'?'Plane ⟂ edge':constraint.toUpperCase()+(['xy','xz','yz'].includes(constraint)?' plane':' axis')} • drag selected boundary edge(s)`;
    return;
  }
  gestureDebug('GIZMO DOWN',{mode,tool:spec.tool,constraint:spec.constraint,pid:event.pointerId,pointer:event.pointerType});
  if(!arm(spec.tool,spec.constraint))return;
  const visual=el.__visual||el;
  activeHandle=visual;pointerId=event.pointerId;
  explicitGizmoConstraint=spec.constraint;
  globalThis.__boxlabActiveGizmoDrag={tool:spec.tool,constraint:spec.constraint,kind:spec.kind||'',pointerId:event.pointerId};
  awaitingTransformEnd=true;
  root.dataset.dragging='true';
  visual.classList.add('active');
  if(hud){clearTimeout(hudHideTimer);hud.hidden=false;hudText.hidden=false;hudText.textContent=`${spec.tool[0].toUpperCase()+spec.tool.slice(1)} • ${spec.constraint==='free'?(spec.kind==='screen'?'Screen':'Free'):spec.constraint.toUpperCase()}`;lastSpec=spec;}
  root.querySelectorAll('.tg-handle').forEach(h=>{if(h!==visual)h.classList.add('muted');});
  if(status)status.textContent=`Total Gizmo • ${spec.tool[0].toUpperCase()+spec.tool.slice(1)} • ${spec.constraint==='free'?(spec.kind==='screen'?'Screen':'Free'):spec.constraint.toUpperCase()}`;
  let directSemanticHandoff=false;
  if(mode!=='object'||!multiObjectTransformActive()){
    try{
      directSemanticHandoff=!!globalThis.__boxlabTransformUpgrade?.beginGizmoGesture?.(spec,event);
    }catch(error){
      directSemanticHandoff=false;
    }
    if(directSemanticHandoff){
      try{event.currentTarget?.setPointerCapture?.(event.pointerId);}catch{}
    }
  }
  // Component gizmos are semantic-only. Never replay a component handle press
  // onto the canvas: that can leak through into selection or an armed topology tool.
  if(!directSemanticHandoff&&mode!=='object'){
    gestureDebug('GIZMO HANDOFF BLOCKED',{mode,tool:spec.tool,constraint:spec.constraint,pid:event.pointerId});
    awaitingTransformEnd=false;
    clearTransientHandleState();
    root.dataset.dragging='false';
    activeHandle=null;pointerId=null;explicitGizmoConstraint=null;
    globalThis.__boxlabActiveGizmoDrag=null;
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  // True Object/Multi fallback remains on the protected object transform route.
  gestureDebug(directSemanticHandoff?'GIZMO HANDOFF OK':'GIZMO HANDOFF FALLBACK',{mode,tool:spec.tool,constraint:spec.constraint,pid:event.pointerId});
  if(!directSemanticHandoff)syntheticDown(event);
  event.preventDefault();
  event.stopPropagation();
}
function clearTransientHandleState(){
  root.querySelectorAll('.tg-handle').forEach(h=>{
    h.classList.remove('active','muted','hover-proxy');
  });
}
function resetTransientState({hideFloat=false}={}){
  awaitingTransformEnd=false;
  clearTransientHandleState();
  root.dataset.dragging='false';
  activeHandle=null;
  pointerId=null;
  explicitGizmoConstraint=null;
  globalThis.__boxlabActiveGizmoDrag=null;
  if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
  if(hideFloat)hideFloatInput();
}
function finish(event){
  if(pointerId!==event.pointerId)return;
  gestureDebug('GIZMO FINISH',{pid:event.pointerId,type:event.type});
  const finishedSpec=lastSpec;
  clearTransientHandleState();
  root.dataset.dragging='false';
  activeHandle=null;pointerId=null;
  explicitGizmoConstraint=null;
  globalThis.__boxlabActiveGizmoDrag=null;
  // Move is hands-on proven. Object-mode Rotate uses the same gizmo
  // release trigger; its transform math remains owned by transform-upgrade.
  if(event.type==='pointerup'&&['move','rotate','scale'].includes(finishedSpec?.tool)&&awaitingTransformEnd){
    awaitingTransformEnd=false;
    if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
    showFloatInput(finishedSpec);
  }
}
window.addEventListener('pointerup',finish,true);
document.addEventListener('pointercancel',event=>{awaitingTransformEnd=false;finish(event);},true);
window.addEventListener('boxlab-transform-end',event=>{
  if(!awaitingTransformEnd||!lastSpec)return;
  awaitingTransformEnd=false;
  clearTransientHandleState();
  root.dataset.dragging='false';
  activeHandle=null;pointerId=null;explicitGizmoConstraint=null;
  globalThis.__boxlabActiveGizmoDrag=null;
  if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
  showFloatInput(lastSpec);
});
document.addEventListener('pointerleave',event=>{
  if(pointerId===null)clearTransientHandleState();
},true);

const root=document.createElement('div');
root.id='totalGizmo';
root.hidden=true;
root.innerHTML=`
<button type="button" class="tg-activator" aria-label="Activate transform gizmo" title="Activate transform gizmo"><span></span></button>
<svg viewBox="0 0 ${SIZE} ${SIZE}" aria-label="BoxLab Total Gizmo">
  <circle class="tg-handle tg-screen-ring tg-rotation-ball" role="button" aria-label="Rotate around view axis" data-tool="rotate" data-constraint="free" data-kind="screen" cx="${HALF}" cy="${HALF}" r="52"/>
  <g class="tg-rotate tg-axis-rotate">
    <path class="tg-handle tg-arc tg-x" data-tool="rotate" data-constraint="x" data-ring-axis="x" d=""/>
    <path class="tg-handle tg-arc tg-y" data-tool="rotate" data-constraint="y" data-ring-axis="y" d=""/>
    <path class="tg-handle tg-arc tg-z" data-tool="rotate" data-constraint="z" data-ring-axis="z" d=""/>
  </g>
  <circle class="tg-handle tg-scale-ring" data-tool="scale" data-constraint="free" data-kind="uniform" cx="${HALF}" cy="${HALF}" r="78"/>
  <g class="tg-plane-handles">
    <polygon class="tg-handle tg-plane tg-plane-xy" role="button" aria-label="XY plane" data-tool="move" data-constraint="xy" data-kind="plane" points="0,0 0,0 0,0 0,0"/>
    <polygon class="tg-handle tg-plane tg-plane-xz" role="button" aria-label="XZ plane" data-tool="move" data-constraint="xz" data-kind="plane" points="0,0 0,0 0,0 0,0"/>
    <polygon class="tg-handle tg-plane tg-plane-yz" role="button" aria-label="YZ plane" data-tool="move" data-constraint="yz" data-kind="plane" points="0,0 0,0 0,0 0,0"/>
  </g>
  <g class="tg-move-axes">
    <g class="tg-axis-group tg-x-group">
      <line class="tg-handle tg-axis tg-x" data-tool="move" data-constraint="x" x1="${HALF}" y1="${HALF}" x2="${HALF+58}" y2="${HALF}"/>
      <rect class="tg-handle tg-scale-node tg-x" data-tool="scale" data-constraint="x" x="${HALF+34}" y="${HALF-4.5}" width="9" height="9" rx="1.5"/>
      <polygon class="tg-head tg-x-fill" points="${HALF+67},${HALF} ${HALF+55},${HALF-6} ${HALF+55},${HALF+6}"/>
    </g>
    <g class="tg-axis-group tg-y-group">
      <line class="tg-handle tg-axis tg-y" data-tool="move" data-constraint="y" x1="${HALF}" y1="${HALF}" x2="${HALF+58}" y2="${HALF}"/>
      <rect class="tg-handle tg-scale-node tg-y" data-tool="scale" data-constraint="y" x="${HALF+34}" y="${HALF-4.5}" width="9" height="9" rx="1.5"/>
      <polygon class="tg-head tg-y-fill" points="${HALF+67},${HALF} ${HALF+55},${HALF-6} ${HALF+55},${HALF+6}"/>
    </g>
    <g class="tg-axis-group tg-z-group">
      <line class="tg-handle tg-axis tg-z" data-tool="move" data-constraint="z" x1="${HALF}" y1="${HALF}" x2="${HALF+58}" y2="${HALF}"/>
      <rect class="tg-handle tg-scale-node tg-z" data-tool="scale" data-constraint="z" x="${HALF+34}" y="${HALF-4.5}" width="9" height="9" rx="1.5"/>
      <polygon class="tg-head tg-z-fill" points="${HALF+67},${HALF} ${HALF+55},${HALF-6} ${HALF+55},${HALF+6}"/>
    </g>
  </g>
  <circle class="tg-handle tg-center" data-tool="move" data-constraint="free" data-kind="free" cx="${HALF}" cy="${HALF}" r="14"/>
  <circle class="tg-center-dot" cx="${HALF}" cy="${HALF}" r="3"/>
</svg>
<!-- Shared modelling tool labels and action owners must use identical angle AND tier in every mode. See shared-radial test. -->
<div class="tg-tool-ring" data-ring-mode="face" aria-label="Face contextual tools">
  <button type="button" class="tg-tool-sector tg-brush-sector" style="--a:180deg" data-tool-target="#componentBrushesBtn">Brushes</button>
  <button type="button" class="tg-tool-sector" style="--a:0deg" data-tool-target="#extrudeBtn">Extrude</button>
  <button type="button" class="tg-tool-sector" style="--a:45deg" data-tool-target="#insetBtn">Inset</button>
  <button type="button" class="tg-tool-sector" style="--a:90deg" data-tool-target="#bevelBtn">Bevel</button>
  <button type="button" class="tg-tool-sector" style="--a:135deg" data-tool-target="#knifeBtn">Knife</button>
  <button type="button" class="tg-tool-sector" style="--a:180deg" data-tool-target="#duplicateFacesBtn">Duplicate</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:225.000deg;--r:230px" data-tool-target="#shellFacesBtn">Shell</button>
  <button type="button" class="tg-tool-sector" style="--a:270deg" data-tool-target=".sweep-selection-launch[data-sweep-selection-mode='face']">Sweep</button>
  <button type="button" class="tg-tool-sector tg-tool-danger" style="--a:315deg" data-tool-target="#deleteFaceBtn">Delete</button>
  <div class="tg-face-outer-guide" aria-hidden="true"></div>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:22.500deg;--r:230px" data-tool-target="#joinSelectedCoplanarFacesBtn">Join Coplanar</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:0.000deg;--r:230px" data-tool-target="#componentCircleBtn">Circle</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:45.000deg;--r:230px" data-tool-target="#pokeFacesBtn">Poke</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:67.500deg;--r:230px" data-tool-target="#makePlanarBtn">Make Planar</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:90.000deg;--r:230px" data-tool-target="#triangulateFacesBtn">Triangulate</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:112.500deg;--r:230px" data-tool-target="#flipFacesBtn">Flip Faces</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:135.000deg;--r:230px" data-tool-target="#orientFacesBtn">Orient Faces</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:157.500deg;--r:230px" data-tool-target="#orientShellOutwardBtn">Orient Outward</button>
  <button type="button" class="tg-tool-sector" style="--a:225deg" data-tool-target="#bridgeFacesBtn">Bridge</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:202.500deg;--r:230px" data-tool-target="#closeHolesBtn">Close Holes</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:180.000deg;--r:230px" data-tool-target="#quadPairCleanupBtn">Quad Cleanup</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:247.500deg;--r:230px" data-tool-target="#quadifyNgonsBtn">Quadify N-gons</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:270.000deg;--r:230px" data-tool-target="#cleanVerticesBtn">Clean Vertices</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:292.500deg;--r:230px" data-tool-target="#mergeByDistanceBtn">Merge Dist</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:337.500deg;--r:230px" data-tool-target="#extractFacesBtn">Extract</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:315.000deg;--r:230px" data-tool-target="#facegroupOpenPaint">FACEGROUP</button>
  <button type="button" class="tg-tool-center" aria-label="Close Face contextual tools" title="Close tools">×</button>
</div>
<div class="tg-tool-ring" data-ring-mode="edge" aria-label="Edge contextual tools">
  <button type="button" class="tg-tool-sector tg-brush-sector" style="--a:180deg" data-tool-target="#componentBrushesBtn">Brushes</button>
  <button type="button" class="tg-tool-sector" style="--a:0deg" data-tool-target="#edgeExtrudeBtn">Extrude</button>
  <button type="button" class="tg-tool-sector" style="--a:45deg" data-tool-target="#edgeSlideBtn">Slide</button>
  <button type="button" class="tg-tool-sector" style="--a:90deg" data-tool-target="#bevelBtn">Bevel</button>
  <button type="button" class="tg-tool-sector" style="--a:135deg" data-tool-target="#applyCreaseBtn">Crease</button>
  <button type="button" class="tg-tool-sector" style="--a:180deg" data-tool-target="#offsetLoopBtn">Offset</button>
  <button type="button" class="tg-tool-sector" style="--a:225deg" data-tool-target="#bridgeEdgesBtn">Bridge</button>
  <button type="button" class="tg-tool-sector" style="--a:270deg" data-tool-target=".sweep-selection-launch[data-sweep-selection-mode='edge']">Sweep</button>
  <button type="button" class="tg-tool-sector tg-tool-danger" style="--a:315deg" data-tool-target="#deleteEdgeBtn">Delete</button>
<div class="tg-face-outer-guide" aria-hidden="true"></div>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:0.000deg;--r:230px" data-tool-target="#componentCircleBtn">Circle</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:22.500deg;--r:230px" data-tool-target="#joinCoplanarBtn">Join Coplanar</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:45.000deg;--r:230px" data-tool-target="#loopCutBtn">Loop</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:67.500deg;--r:230px" data-tool-target="#cutUVEdgesBtn" title="Split existing UV islands at complete selected cuts; clear paint first">Cut UVs</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:90.000deg;--r:230px" data-tool-target="#faceSplitBtn">Split</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:112.500deg;--r:230px" data-tool-target="#stitchUVEdgeBtn" title="Join two flat UV islands at one selected seam and repack; clear paint first">Stitch UVs</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:157.500deg;--r:230px" data-tool-target="#markUVSeamsBtn" title="Mark selected edges for the next unwrap">Mark Seams</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:202.500deg;--r:230px" data-tool-target="#clearUVSeamsBtn" title="Clear seam marks from selected edges">Clear Seams</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:135.000deg;--r:230px" data-tool-target="#clearCreaseBtn">Uncrease</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:180.000deg;--r:230px" data-tool-target="#fillFaceBtn">Fill Face</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:225.000deg;--r:230px" data-tool-target="#gridFillBtn">Grid Fill</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:270.000deg;--r:230px" data-tool-target="#dissolveEdgeBtn">Dissolve</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:292.500deg;--r:230px" data-tool-target="#dissolveLoopBtn">Dissolve Loop</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:315.000deg;--r:230px" data-tool-target="#rotateEdgeBtn">Flip Edge</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:337.500deg;--r:230px" data-tool-target="#collapseEdgeBtn">Collapse</button>
    <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:247.5deg;--r:230px" data-tool-target="#tubeNetworkBtn">Tube Network</button>
<button type="button" class="tg-tool-center" aria-label="Close Edge contextual tools" title="Close tools">×</button>
</div>
<div class="tg-tool-ring" data-ring-mode="vertex" aria-label="Vertex contextual tools">
  <button type="button" class="tg-tool-sector" style="--a:0deg" data-tool-target="#vertexExtrudeBtn">Extrude</button>
  <button type="button" class="tg-tool-sector" style="--a:135deg" data-tool-target="#buildEdgeBtn">Build Edge</button>
  <button type="button" class="tg-tool-sector" style="--a:90deg" data-tool-target="#vertexBevelBtn">Bevel</button>
  <button type="button" class="tg-tool-sector" style="--a:45deg" data-tool-target="#vertexSlideBtn">Slide</button>
  <button type="button" class="tg-tool-sector" style="--a:225deg" data-tool-target="#connectVertexBtn">Join</button>
  <button type="button" class="tg-tool-sector" style="--a:180deg" data-tool-target="#weldVertexBtn">Weld</button>
  <button type="button" class="tg-tool-sector" style="--a:270deg" data-tool-target="#createFaceFromVerticesBtn">Create Face</button>
  <button type="button" class="tg-tool-sector tg-tool-danger" style="--a:315deg" data-tool-target="#deleteVertexBtn">Delete</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:45deg;--r:230px" data-tool-target="#addVertexBtn">Add</button>
  <button type="button" class="tg-tool-sector tg-brush-sector" style="--a:180deg" data-tool-target="#componentBrushesBtn">Brushes</button>
  <div class="tg-vertex-outer-guide" aria-hidden="true"></div>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:0deg;--r:230px" data-tool-target="#componentCircleBtn">Circle</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:90deg;--r:230px" data-tool-target="#mergeVerticesCenterBtn">Merge Center</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:135deg;--r:230px" data-tool-target="#mergeVerticesFirstBtn">Merge First</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:292.5deg;--r:230px" data-tool-target="#mergeByDistanceBtn">Merge Dist</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:270deg;--r:230px" data-tool-target="#cleanVerticesBtn">Clean Vertices</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:315deg;--r:230px" data-tool-target="#vertexRelaxBtn">Relax</button>
  <button type="button" class="tg-tool-center" aria-label="Close Vertex contextual tools" title="Close tools">×</button>
</div>
<div class="tg-tool-ring" data-ring-mode="object" aria-label="Object contextual tools">
  <button type="button" class="tg-tool-sector" style="--a:0deg" data-tool-target="#surfaceTransformBtn">Transform</button>
  <button type="button" class="tg-tool-sector" style="--a:45deg" data-tool-target="#surfaceInsertBtn">Insert</button>
  <button type="button" class="tg-tool-sector" style="--a:90deg" data-tool-target="#solidifyBtn">Solidify</button>
  <button type="button" class="tg-tool-sector" style="--a:135deg" data-tool-target="#linearArrayLaunchBtn">Array</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:180deg;--r:230px" data-tool-target="#booleanLaunchBtn">Boolean</button>
  <button type="button" class="tg-tool-sector" style="--a:225deg" data-tool-target="#joinObjectsBtn">Join</button>
  <button type="button" class="tg-tool-sector" style="--a:270deg" data-tool-target="#symmetryBisectBtn">Symmetry / Bisect</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:270deg;--r:230px" data-tool-target="#meshHealthBtn">Mesh Health</button>
  <div class="tg-object-outer-guide" aria-hidden="true"></div>
  <button type="button" class="tg-tool-sector" style="--a:180deg" data-tool-target="#outlinerDuplicateBtn">Duplicate</button>
  <button type="button" class="tg-tool-sector tg-tool-danger" style="--a:315deg" data-tool-target="#outlinerDeleteBtn">Delete</button>

  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:0deg;--r:230px" data-tool-target="#revolveProfileLaunchBtn">Revolve Profile</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:225deg;--r:230px" data-tool-target="#quadCleanBtn">Clean for SubD</button>
    <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:247.5deg;--r:230px" data-tool-target="#tubeNetworkBtn">Tube Network</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:90deg;--r:230px" data-tool-target="#surfaceWebBtn">Surface Web</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:135deg;--r:230px" data-tool-target="#solidWebBtn">Solid Web</button>
  <button type="button" class="tg-tool-sector tg-tool-outer" style="--a:315deg;--r:230px" data-tool-target="#surfaceDistributionLaunchBtn">Surface Distribution</button>
<button type="button" class="tg-tool-center" aria-label="Close Object contextual tools" title="Return to gizmo">×</button>
</div>
<div class="tg-edge-extrude-badge" hidden><strong>Extrude</strong><span>Plane ⟂ edge</span><small>Choose constraint • drag edge</small></div>
<button type="button" class="tg-radial-move" aria-label="Move radial menu" title="Drag to move radial menu"><svg class="radial-move-ring" viewBox="0 0 112 112" aria-hidden="true"><path class="radial-drag-annulus" fill-rule="evenodd" d="M100 56a44 44 0 1 0-88 0a44 44 0 1 0 88 0M86 56a30 30 0 1 1-60 0a30 30 0 1 1 60 0"/><path class="radial-move-arrows" d="M56 13V3m-4 4 4-4 4 4M56 99v10m-4-4 4 4 4-4M13 56H3m4-4-4 4 4 4M99 56h10m-4-4 4 4-4 4"/></svg></button>
<div class="tg-hud" hidden><span class="tg-hud-text"></span></div>`;
viewportWrap?.append(root);
const activator=root.querySelector('.tg-activator');
const cornerControls=mountGizmoCornerControls(root,{currentMode,openMeasure:showMeasureOnly,canMeasure,isBusy:()=>pointerId!==null,openTools:()=>{
  hideFloatInput();resetTransientState({hideFloat:true});
  const next=['face','edge','vertex','object'].includes(currentMode())?'tools':'closed';
  setHubState(next,{reason:'corner-radial-tools'});
  if(next==='tools')syncContextToolAvailability();
}});
const toolRings=[...root.querySelectorAll('.tg-tool-ring')];
const toolCenters=[...root.querySelectorAll('.tg-tool-center')];
const toolSectors=[...root.querySelectorAll('.tg-tool-sector')];
const hud=root.querySelector('.tg-hud'),hudText=root.querySelector('.tg-hud-text');
const radialMove=bindRadialMove(root.querySelector('.tg-radial-move'),{
 active:()=>!root.hidden&&hubState==='tools',mode:currentMode,window,
 changed:()=>{cancelAnimationFrame(raf);sync();}
});

const edgeExtrudeBadge=root.querySelector('.tg-edge-extrude-badge');
installLocalPivot({root,canvas,status,getMode:currentMode});
compactRadialLabels(toolSectors);
bindDragSelectionPuck(activator,{
 input:()=>globalThis.__boxlabSelectionInput,
 ready:()=>currentMode()==='face'&&globalThis.__boxlabSelectionInput?.dragPuck?.(),
 onFinish:anchor=>{
  root.__dragToolAnchor=anchor;
  lastSelectionKey=selectionKey(state()?.mesh,currentMode());hubSuppressedKey='';
  setHubState('transform',{reason:'drag-selection-puck'});cancelAnimationFrame(raf);sync();
 }
});

const edgeExtrudeStyle=document.createElement('style');
edgeExtrudeStyle.textContent=`
#totalGizmo[data-edge-extrude-constraint="true"] .tg-edge-extrude-badge{
  display:flex;position:absolute;left:50%;top:calc(50% + 58px);transform:translateX(-50%);
  min-width:128px;padding:5px 8px;border-radius:8px;background:rgba(18,20,24,.88);
  border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(8px);
  flex-direction:column;align-items:center;gap:1px;pointer-events:none;white-space:nowrap;
  font-size:11px;line-height:1.15;color:#f5f7fa;
}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-edge-extrude-badge strong{font-size:11px}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-edge-extrude-badge span{font-weight:750}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-edge-extrude-badge small{font-size:9px;opacity:.68}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-handle.edge-extrude-active{filter:brightness(1.55);stroke-width:4}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-center.edge-extrude-active{stroke-width:4}
#totalGizmo[data-edge-extrude-constraint="true"] .tg-plane.edge-extrude-active{opacity:1;stroke-width:3!important;fill:rgba(255,255,255,.2)}
`;
document.head.appendChild(edgeExtrudeStyle);

function syncEdgeExtrudeConstraintVisuals(){
  const vertex=vertexExtrudeConstraintSession();
  const active=edgeExtrudeConstraintSession||vertex;
  root.dataset.edgeExtrudeConstraint=active?'true':'false';
  const hideSelectors=['.tg-rotate','.tg-screen-ring','.tg-scale-ring','.tg-scale-node'];
  hideSelectors.forEach(selector=>root.querySelectorAll(selector).forEach(el=>{el.style.display=active?'none':'';}));
  root.querySelectorAll('.tg-move-axes,.tg-center,.tg-plane-handles').forEach(el=>{el.style.display='';});
  if(edgeExtrudeBadge)edgeExtrudeBadge.hidden=!active;
  root.querySelectorAll('.tg-handle').forEach(el=>el.classList.remove('edge-extrude-active'));
  if(!active)return;
  const constraint=vertex?globalThis.__boxlabVertexExtrude.direction():globalThis.__boxlabTransformArming?.constraint?.()||'plane';
  if(['x','y','z','xy','xz','yz'].includes(constraint)){
    root.querySelectorAll(`.tg-handle[data-tool="move"][data-constraint="${constraint}"]`).forEach(el=>el.classList.add('edge-extrude-active'));
  }else{
    root.querySelector('.tg-center[data-tool="move"]')?.classList.add('edge-extrude-active');
  }
  const label=constraint==='free'?'Free':constraint==='plane'?'Free ⟂ edge':String(constraint).toUpperCase()+(['xy','xz','yz'].includes(constraint)?' plane':' axis');
  edgeExtrudeBadge?.querySelector('small')?.replaceChildren(document.createTextNode(vertex?'Choose axis • drag vertex':'Choose constraint • drag edge'));
  edgeExtrudeBadge?.querySelector('span')?.replaceChildren(document.createTextNode(label));
}

function syncContextToolAvailability(){
  for(const sector of toolSectors){
    const selector=sector.dataset.toolTarget;
    const target=selector?document.querySelector(selector):null;
    const bridgeStart=sector.closest('.tg-tool-ring')?.dataset.ringMode==='edge'&&sector.textContent?.trim()==='Bridge'&&!!globalThis.__boxlabBridgeViewportSession?.canStart?.([...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])]);
    const faceRepair=sector.closest('.tg-tool-ring')?.dataset.ringMode==='face'&&['Close Holes','Quad Cleanup','Quadify N-gons','Clean Vertices','Merge Dist'].includes(sector.textContent?.trim());
    const faceAlign=sector.closest('.tg-tool-ring')?.dataset.ringMode==='face'&&sector.textContent?.trim()==='Align';
    const facegroup=sector.closest('.tg-tool-ring')?.dataset.ringMode==='face'&&sector.textContent?.trim()==='FACEGROUP';
    const faceBevel=sector.closest('.tg-tool-ring')?.dataset.ringMode==='face'&&sector.textContent?.trim()==='Bevel';
    let unavailable=facegroup?!globalThis.__boxlabFacegroupDock?.available?.():faceBevel?!globalThis.__boxlabDirectBevel?.faceBevelInfo?.()?.ok:faceAlign?!globalThis.__boxlabFaceAlignViewportSession?.available?.():faceRepair?!globalThis.__boxlabFaceRepairViewportSession?.available?.(sector.textContent.trim()):!target||(!bridgeStart&&!!target.disabled);
    const active=!!target&&(target.classList.contains('active')||target.getAttribute('aria-pressed')==='true');
    const vertexReadOnly=sector.closest('.tg-tool-ring')?.dataset.ringMode==='vertex'&&!!document.querySelector('#app')?.classList?.contains('boxlab-active-locked');
    const vertexSession=sector.closest('.tg-tool-ring')?.dataset.ringMode==='vertex'&&['Extrude','Add','Build Edge','Bevel','Slide','Merge Dist','Clean Vertices','Relax'].includes(sector.textContent?.trim());
    if(vertexSession)unavailable=!globalThis.__boxlabVertexViewportSession?.available?.(sector.textContent.trim());
    unavailable=unavailable||vertexReadOnly;
    if(sector.closest('.tg-tool-ring')?.dataset.ringMode==='object')unavailable=!globalThis.__boxlabObjectRadialSession?.available?.(sector.textContent.trim());
    unavailable=unavailable||!!document.querySelector('#app')?.classList?.contains('boxlab-active-locked');
    sector.disabled=unavailable;
    sector.classList.toggle('tg-tool-unavailable',unavailable);
    sector.classList.toggle('tg-tool-active',active&&!unavailable);
    sector.setAttribute('aria-disabled',unavailable?'true':'false');
    if(unavailable){
      sector.title=`${sector.textContent?.trim()||'Tool'} unavailable for current selection`;
    }else if(active){
      sector.title=`${sector.textContent?.trim()||'Tool'} active`;
    }else{
      sector.setAttribute('title',sector.dataset.radialTitle||sector.textContent.trim());
    }
  }
}

activator?.addEventListener('pointerdown',event=>{
  if(currentMode()==='object')return;
  event.preventDefault();
  event.stopPropagation();
  setHubState('transform',{reason:'puck'});
});


toolCenters.forEach(toolCenter=>toolCenter.addEventListener('pointerdown',event=>{
  event.preventDefault();
  event.stopPropagation();
  setHubState('closed',{reason:'tools-centre'});
}));

toolSectors.forEach(button=>{
  button.addEventListener('pointerdown',event=>{
    event.preventDefault();
    event.stopPropagation();
  });
  button.addEventListener('click',event=>{
    event.preventDefault();
    event.stopPropagation();
    syncContextToolAvailability();
    if(button.disabled)return;
    const mode=currentMode();
    const ringMode=button.closest('.tg-tool-ring')?.dataset.ringMode||'';
    if(mode!==ringMode)return;
    if(mode==='vertex'&&document.querySelector('#app')?.classList?.contains('boxlab-active-locked'))return;
    const selector=button.dataset.toolTarget;
    const target=selector?document.querySelector(selector):null;
    const pendingLabel=button.textContent?.trim()||'Tool';
    const guidedBridge=mode==='edge'&&pendingLabel==='Bridge'&&!!globalThis.__boxlabBridgeViewportSession?.canStart?.([...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])]);
    const contextualMerge=mode==='face'&&pendingLabel==='Merge Dist'&&globalThis.__boxlabFaceRepairViewportSession?.available?.(pendingLabel);
    const contextualVertex=mode==='vertex'&&['Extrude','Add','Build Edge','Bevel','Slide','Merge Dist','Clean Vertices','Relax'].includes(pendingLabel)&&globalThis.__boxlabVertexViewportSession?.available?.(pendingLabel);
    if(!target||(!guidedBridge&&!contextualMerge&&!contextualVertex&&target.disabled)){
      if(status)status.textContent=pendingLabel+' unavailable for current selection';
      return;
    }
    if(mode==='face'&&suspendedFaceTool){
      globalThis.__boxlabFaceDirect?.clearTransformSuspension?.();
      suspendedFaceTool=false;
    }
    // Tool arming must retain the chosen faces across the legacy button proxy.
    const faceValueLaunch=mode==='face'&&['Extrude','Inset'].includes(pendingLabel)?{mesh:state()?.mesh,object:globalThis.__boxlabObjectManager?.activeId,ids:[...(globalThis.__boxlabSelectionBridge?.indices?.()||[])]}:null;
    if(selector==='#componentBrushesBtn'){
      setHubState('closed',{reason:'tool:Brushes',resumeSuspended:false});
      target.click();
      return;
    }
    hubSuppressedKey=lastSelectionKey;
    setHubState('closed',{reason:`tool:${button.textContent?.trim()||'unknown'}`,resumeSuspended:false});
    root.hidden=true;
    const toolLabel=button.textContent?.trim()||'Tool';
    gestureDebug('SELECTION HUB TOOL',{tool:toolLabel,selector});
    const radialCrease=mode==='edge'&&toolLabel==='Crease';
    const radialOffset=mode==='edge'&&toolLabel==='Offset';
    const radialSlide=mode==='edge'&&toolLabel==='Slide';
    const radialBridge=mode==='edge'&&toolLabel==='Bridge';
    const radialSession=radialCrease||radialOffset||radialSlide||radialBridge;
    const launchIds=radialSession?[...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])]:null;
    let launchAccepted=true;
    const radialFaceRepair=mode==='face'&&['Close Holes','Quad Cleanup','Quadify N-gons','Clean Vertices','Merge Dist'].includes(toolLabel);
    if(mode==='object'){
      resetTransientState({hideFloat:true});
      launchAccepted=!!globalThis.__boxlabObjectRadialSession?.launch?.(toolLabel);
    }else if(mode==='vertex'&&contextualVertex){
      launchAccepted=!!globalThis.__boxlabVertexViewportSession?.openFromHub?.({tool:toolLabel});
    }else if(['face','edge'].includes(mode)&&toolLabel==='Sweep'){
      launchAccepted=!!globalThis.__boxlabSweepPath?.launchSelection?.();
    }else if(mode==='face'&&toolLabel==='Bevel'){
      // Semantic launch below arms the existing Bevel owner without switching modes.
    }else if(mode==='face'&&toolLabel==='FACEGROUP'){
      launchAccepted=!!globalThis.__boxlabFacegroupDock?.openFromHub?.();
    }else if(mode==='face'&&toolLabel==='Align'){
      launchAccepted=!!globalThis.__boxlabFaceAlignViewportSession?.openFromHub?.();
    }else if(radialFaceRepair){
      launchAccepted=!!globalThis.__boxlabFaceRepairViewportSession?.openFromHub?.({tool:toolLabel});
    }else if(radialCrease){
      launchAccepted=!!globalThis.__boxlabCreaseViewportSession?.openFromHub?.({ids:launchIds});
    }else if(radialBridge){
      launchAccepted=!!globalThis.__boxlabBridgeViewportSession?.openFromHub?.({ids:launchIds});
    }else{
      if(mode==='vertex')globalThis.__boxlabVertexViewportSession?.close?.({complete:false});
      target.click();
      if(faceValueLaunch&&currentMode()==='face'&&state()?.mesh===faceValueLaunch.mesh&&globalThis.__boxlabObjectManager?.activeId===faceValueLaunch.object&&faceValueLaunch.ids.length){
        globalThis.__boxlabSelectionBridge?.set?.('face',faceValueLaunch.ids);
      }
      if(radialOffset)launchAccepted=!!globalThis.__boxlabOffsetViewportSession?.openFromHub?.({ids:launchIds});
      if(radialSlide)launchAccepted=!!globalThis.__boxlabSlideViewportSession?.openFromHub?.({ids:launchIds});
      if((mode==='vertex'&&['Join','Weld','Create Face','Delete','Circle','Merge Center','Merge First'].includes(toolLabel))||(mode==='edge'&&['Cut UVs','Dissolve','Delete','Uncrease','Fill Face','Grid Fill','Dissolve Loop','Join Coplanar','Flip Edge','Collapse','Circle','Stitch UVs','Mark Seams','Clear Seams'].includes(toolLabel))||(mode==='face'&&(toolLabel==='Delete'||toolLabel==='Join Coplanar'||toolLabel==='Circle'||toolLabel==='Poke'||toolLabel==='Make Planar'||toolLabel==='Triangulate'||toolLabel==='Flip Faces'||toolLabel==='Orient Faces'||toolLabel==='Orient Outward'))){
        queueMicrotask(()=>{
          hubSuppressedKey='';
          const mesh=state()?.mesh,current=currentMode();
          const expectedMode=mode;
          if(current===expectedMode&&selectionAvailable(mesh,expectedMode)){
            lastSelectionKey=selectionKey(mesh,expectedMode);
            setHubState('closed',{reason:expectedMode+'-one-shot-complete'});
            root.hidden=false;
          }else{
            lastSelectionKey='';
            root.hidden=true;
          }
          gestureDebug('SELECTION HUB ONE SHOT COMPLETE',{tool:toolLabel,mode:current,selection:globalThis.__boxlabSelectionBridge?.indices?.()?.length||0});
        });
      }
    }
    if(!launchAccepted){
      hubSuppressedKey='';
      lastSelectionKey=selectionKey(state()?.mesh,currentMode());
      setHubState('closed',{reason:'tool-launch-rejected'});
      root.hidden=!selectionAvailable(state()?.mesh,currentMode());
      if(status)status.textContent=toolLabel+' unavailable for current selection';
      return;
    }
    window.dispatchEvent(new CustomEvent('boxlab-selection-hub-tool',{detail:{mode,tool:toolLabel,selector,selectionKey:lastSelectionKey,radialSession}}));
  });
});

toolButtons.forEach(button=>button.addEventListener('click',()=>{
  const s=state(),mesh=s?.mesh,mode=currentMode();
  if(mode!=='object'&&selectionAvailable(mesh,mode)){
    hubSuppressedKey='';
    setHubState('transform',{reason:'transform-control'});
  }
  queueMicrotask(syncContextToolAvailability);
}));
window.addEventListener('boxlab-selection-hub-session-complete',event=>{
  if(event.detail?.mode==='object'){
    hubSuppressedKey='';objectTransformDismissed=false;
    resetTransientState({hideFloat:true});
    lastSelectionKey=selectionKey(state()?.mesh,currentMode());
    setHubState(currentMode()==='object'?'transform':'closed',{reason:'object-session-complete'});
    return;
  }
  if(event.detail?.mode==='vertex'){
    hubSuppressedKey='';
    resetTransientState?.({hideFloat:true});
    const current=currentMode(),mesh=state()?.mesh;
    if(current==='vertex'&&selectionAvailable(mesh,'vertex')){
      lastSelectionKey=selectionKey(mesh,'vertex');
      setHubState('closed',{reason:'vertex-session-complete'});
      root.hidden=false;
    }else{lastSelectionKey='';root.hidden=true;}
    return;
  }
  if(event.detail?.mode==='edge'&&['Extrude','Loop','Split','Sweep','Bevel','Slide','Offset','Crease'].includes(event.detail?.tool)){
    hubSuppressedKey='';resetTransientState({hideFloat:true});
    lastSelectionKey=selectionKey(state()?.mesh,currentMode());
    setHubState('closed',{reason:'edge-session-complete'});
    root.hidden=!selectionAvailable(state()?.mesh,currentMode());
    return;
  }
  if(event.detail?.mode!=='face')return;
  const tool=event.detail?.tool;
  if(!['Knife','Shell','Sweep','Bridge','Extrude','Inset','Close Holes','Quad Cleanup','Quadify N-gons','Clean Vertices','Merge Dist','Align','Bevel','FACEGROUP'].includes(tool))return;
  hubSuppressedKey='';
  resetTransientState?.({hideFloat:true});
  const mesh=state()?.mesh,current=currentMode();
  if(current==='face'&&selectionAvailable(mesh,'face')){
    lastSelectionKey=selectionKey(mesh,'face');
    setHubState('closed',{reason:'face-session-complete:'+tool.toLowerCase()});
    root.hidden=false;
  }else{
    lastSelectionKey='';
    hubState='closed';
    expanded=false;
    root.dataset.hubState='closed';
    root.dataset.expanded='false';
    root.hidden=true;
  }
  gestureDebug('SELECTION HUB SESSION COMPLETE',{tool,mode:current,selection:globalThis.__boxlabSelectionBridge?.indices?.()?.length||0});
});

window.addEventListener('boxlab-bridge-state',()=>queueMicrotask(syncContextToolAvailability));
document.addEventListener('click',()=>queueMicrotask(syncContextToolAvailability),true);
document.addEventListener('pointerup',()=>queueMicrotask(syncContextToolAvailability),true);
syncContextToolAvailability();

window.addEventListener('boxlab-bridge-complete',event=>{
  if(event.detail?.source!=='selection-hub-edge'||!event.detail?.selected)return;
  requestAnimationFrame(()=>{
    const s=state(),mesh=s?.mesh,mode=currentMode();
    if(mode!=='face'||!selectionAvailable(mesh,mode))return;
    hubSuppressedKey='';
    setHubState('closed',{reason:'bridge-complete'});
    root.hidden=false;
    gestureDebug('SELECTION HUB RESTORE',{tool:'Bridge',mode:'face',count:event.detail?.created?.length||0});
  });
});

window.addEventListener('boxlab-face-extract-complete',event=>{
  objectTransformDismissed=false;
  requestAnimationFrame(()=>{
    const s=state(),mesh=s?.mesh,mode=currentMode();
    if(mode!=='object'||!objectSelected())return;
    hubSuppressedKey='';
    lastSelectionKey=selectionKey(mesh,'object');
    setHubState('transform',{reason:'face-extract-complete'});
    root.hidden=false;
    gestureDebug('SELECTION HUB RESTORE',{tool:'Extract',mode:'object',name:event.detail?.name||''});
  });
});

window.addEventListener('boxlab-face-duplicate-complete',event=>{
  objectTransformDismissed=false;
  requestAnimationFrame(()=>{
    const s=state(),mesh=s?.mesh,mode=currentMode();
    if(mode!=='object'||!objectSelected())return;
    hubSuppressedKey='';
    lastSelectionKey='object';
    setHubState('transform',{reason:'face-duplicate-complete'});
    root.hidden=false;
    gestureDebug('SELECTION HUB RESTORE',{tool:'Duplicate',mode:'object',name:event.detail?.name||''});
  });
});

document.addEventListener('boxlab-face-direct-committed',event=>{
  const tool=event.detail?.tool;
  if(tool!=='extrude'&&tool!=='inset')return;
  const s=state(),mesh=s?.mesh,mode=currentMode();
  if(mode!=='face'||!selectionAvailable(mesh,mode))return;
  hubSuppressedKey='';
  setHubState('closed',{reason:'direct-complete:'+tool});
  root.hidden=false;
  gestureDebug('SELECTION HUB RESTORE',{tool,key:selectionKey(mesh,mode)});
});

let hudHideTimer=null,lastSpec=null;

const floatPalette=document.createElement('div');
floatPalette.id='transformFloatInput';
floatPalette.hidden=true;
floatPalette.innerHTML=`
  <span class="tfi-label">Transform</span>
  <input class="tfi-input" inputmode="text" enterkeyhint="done" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Exact transform value" title="Enter a value or calculation, e.g. 12/2"/>
  <button type="button" class="tfi-apply">Apply</button>
  <div class="tfi-measure" hidden aria-label="Base mesh dimensions"></div>
  <button type="button" class="tfi-size" hidden aria-pressed="false">Set size</button>
  <label class="tfi-units">Project length units
   <select aria-label="Project length unit" title="Display and exact Gizmo and architectural Add+ lengths. 1 scene unit = 1 metre. No mesh rescaling.">
    <option value="model">Model units</option><option value="mm">Millimetres (mm)</option><option value="cm">Centimetres (cm)</option><option value="m">Metres (m)</option>
   </select>
  </label>
`;
viewportWrap?.append(floatPalette);
const floatLabel=floatPalette.querySelector('.tfi-label');
const floatInput=floatPalette.querySelector('.tfi-input');
const floatApply=floatPalette.querySelector('.tfi-apply');
const floatMeasure=floatPalette.querySelector('.tfi-measure');
const floatSize=floatPalette.querySelector('.tfi-size');
const floatUnits=floatPalette.querySelector('.tfi-units select');
let sizeMode=false,sizeObjectId=null,measurementOnly=false;
let floatHideTimer=null;

function floatTitle(spec){
  if(!spec)return'Transform';
  const tool=spec.tool?.[0]?.toUpperCase()+spec.tool?.slice(1);
  const constraint=spec.constraint==='free'?(spec.kind==='uniform'?'Uniform':'Free'):(spec.constraint||'').toUpperCase();
  return `${tool} ${constraint}`.trim();
}
function floatPlaceholder(spec){
  return spec?.tool==='rotate'?'Degrees':spec?.tool==='scale'?'Factor':projectUnit()==='model'?'Distance':`Distance (${lengthUnitLabel()})`;
}
function canMeasure(){
  const object=globalThis.__boxlabObjectManager?.activeObject?.();
  return !!object&&object.kind!=='reference'&&!multiObjectTransformActive()&&!!state()?.mesh;
}
function baseMeasure(){
  const mode=currentMode(),mesh=state()?.mesh;
  if(!mesh||!canMeasure())return null;
  const ids=componentVertexIndices(mesh,mode);
  const singleEdge=mode==='edge'&&globalThis.__boxlabSelectionBridge?.indices?.().length===1;
  return measureBaseSelection(mesh.vertices,ids,mode==='vertex'||singleEdge);
}
function sizeTarget(spec,measure){
  const o=globalThis.__boxlabObjectManager?.activeObject?.(),axis=spec?.constraint;
  if(!o||(o.locked&&!o.vertexPaint)||o.kind==='reference'||o.sourceId||o.arrayRecipe||o.booleanRecipe||o.curveProfile||
     currentMode()!=='object'||multiObjectTransformActive()||spec?.tool!=='scale'||!['x','y','z'].includes(axis)||
     globalThis.__boxlabLocalPivot?.frame?.()||document.querySelector('#subdToggle:checked,[data-mirror-axis]:checked')||
     Number(document.querySelector('#wholeMeshRelax')?.value||0)>0||Number(document.querySelector('#wholeMeshSmooth')?.value||0)>0)return null;
  const span=measure?.spans?.['xyz'.indexOf(axis)];
  return Number.isFinite(span)&&span>1e-9?{id:o.id,axis}:null;
}
function measureNumber(v){const n=displayLength(v);return n===null?'Out of range':String(Number(n.toPrecision(6)));}
function updateFloatMeasure(spec){
  const measure=baseMeasure();
  floatMeasure.hidden=!measure;
  if(measure){
    const [x,y,z]=measure.spans.map(measureNumber),mode=currentMode();
    const extra=measure.length!==null?' · '+(mode==='edge'?'Edge':'Distance')+' '+measureNumber(measure.length):'';
    floatMeasure.textContent=`Base · X ${x}  Y ${y}  Z ${z}${extra} · ${lengthUnitLabel()}`;
  }
  const target=sizeTarget(spec,measure);
  floatSize.hidden=!target;
  sizeObjectId=target?.id??null;
  return target;
}
function showMeasureOnly(){
  if(!canMeasure())return;
  if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
  clearTimeout(floatHideTimer);
  updateFloatMeasure(null);
  if(floatMeasure.hidden)return;
  measurementOnly=true;
  sizeMode=false;
  floatLabel.textContent=`Measure (${lengthUnitLabel()})`;
  floatUnits.value=projectUnit();
  floatInput.hidden=true;
  floatApply.textContent='Done';
  floatPalette.dataset.measureOnly='true';
  floatPalette.hidden=false;
}
function showFloatInput(spec,{focus=false}={}){
  if(!spec)return;
  if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
  clearTimeout(floatHideTimer);
  sizeMode=false;
  measurementOnly=false;
  floatInput.hidden=false;
  floatApply.textContent='Apply';
  delete floatPalette.dataset.measureOnly;
  floatSize.setAttribute('aria-pressed','false');
  floatLabel.textContent=floatTitle(spec);
  floatUnits.value=projectUnit();
  floatInput.placeholder=floatPlaceholder(spec);
  updateFloatMeasure(spec);
  floatInput.value='';
  floatInput.removeAttribute('aria-invalid');
  floatPalette.hidden=false;
  if(focus)focusFloatInput();
}
function focusFloatInput(){
  try{floatInput.focus({preventScroll:true});}catch{floatInput.focus();}
}
function hideFloatInput(){
  floatPalette.hidden=true;
  floatInput.blur();
}
function commitFloatInput(){
  if(!lastSpec)return;
  const value=parseTransformExpression(floatInput.value);
  if(value===null){
    floatInput.setAttribute('aria-invalid','true');
    if(status)status.textContent='Enter a valid calculation, e.g. 12/2. Division by zero is not allowed.';
    return;
  }
  floatInput.removeAttribute('aria-invalid');
  let resolved=sizeMode||lastSpec.tool==='move'?sceneLength(value):value;
  if(resolved===null){floatInput.setAttribute('aria-invalid','true');if(status)status.textContent='Length is outside the supported numeric range.';return;}
  if(sizeMode){
    const measure=baseMeasure(),target=sizeTarget(lastSpec,measure);
    resolved=target&&target.id===sizeObjectId?factorForAxisSize(measure,target.axis,resolved):null;
    if(resolved===null){
      floatInput.setAttribute('aria-invalid','true');
      if(status)status.textContent='Set size needs a positive target and a nonzero world axis on one unmodified object.';
      return;
    }
  }
  if(sizeMode&&Math.abs(resolved-1)<=1e-12){
    if(status)status.textContent='Already this size';
    hideFloatInput();
    return;
  }
  const ok=globalThis.__boxlabTransformUpgrade?.applyExact?.(lastSpec.tool,lastSpec.constraint,resolved,lastSpec);
  if(ok){
    const legacy=document.querySelector('#transformValue');
    if(legacy)legacy.value='';
    if(status)status.textContent=sizeMode?`Size ${lastSpec.constraint.toUpperCase()} • ${value} ${lengthUnitLabel()}`:`${floatTitle(lastSpec)} exact • ${value}${lastSpec.tool==='rotate'?'°':lastSpec.tool==='scale'?'×':` ${lengthUnitLabel()}`}`;
    hideFloatInput();
  }else{
    floatInput.select?.();
  }
}
for(const el of [floatPalette,floatInput,floatApply]){
  el?.addEventListener('pointerdown',event=>event.stopPropagation(),true);
  el?.addEventListener('touchstart',event=>event.stopPropagation(),{capture:true,passive:true});
}
floatSize.addEventListener('click',event=>{
  event.preventDefault();event.stopPropagation();
  if(floatSize.hidden||!lastSpec)return;
  sizeMode=!sizeMode;
  floatSize.setAttribute('aria-pressed',String(sizeMode));
  floatLabel.textContent=sizeMode?'Size '+lastSpec.constraint.toUpperCase():floatTitle(lastSpec);
  floatInput.placeholder=sizeMode?(projectUnit()==='model'?'Model units':lengthUnitLabel()):floatPlaceholder(lastSpec);
  floatInput.value='';
  floatInput.removeAttribute('aria-invalid');
});
floatUnits.addEventListener('change',()=>{
  // Do not reinterpret a partially typed value after changing its units.
  setProjectUnit(floatUnits.value);
  globalThis.__boxlabProjectRecovery?.noteChange?.();
  floatInput.value='';
  floatInput.removeAttribute('aria-invalid');
  if(measurementOnly)floatLabel.textContent=`Measure (${lengthUnitLabel()})`;
  if(!measurementOnly)floatInput.placeholder=sizeMode?(projectUnit()==='model'?'Model units':lengthUnitLabel()):floatPlaceholder(lastSpec);
  updateFloatMeasure(measurementOnly?null:lastSpec);
  if(status)status.textContent=`Project lengths: ${lengthUnitLabel()} · geometry unchanged. Physical units use 1 scene unit = 1 metre.`;
});
floatInput?.addEventListener('click',event=>{event.stopPropagation();focusFloatInput();});
floatInput?.addEventListener('input',()=>floatInput.removeAttribute('aria-invalid'));
floatInput?.addEventListener('keydown',event=>{
  if(event.key==='Enter'){event.preventDefault();event.stopPropagation();commitFloatInput();}
  else if(event.key==='Escape'){event.preventDefault();hideFloatInput();}
});
floatApply?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(measurementOnly)hideFloatInput();else commitFloatInput();});
document.addEventListener('pointerdown',event=>{
  if(floatPalette.hidden||event.target?.closest?.('#transformFloatInput'))return;
  hideFloatInput();
},true);

function objectHitAt(event){
  if(currentMode()!=='object')return false;
  try{
    const scenePicker=globalThis.__boxlabObjectManager?.pickObject;
    if(typeof scenePicker==='function')return !!scenePicker(event);
    const picker=globalThis.__boxlabSelectionBridge?.pickObject;
    return !!(typeof picker==='function'?picker(event):globalThis.__boxlabSelectionBridge?.pick?.('object',event));
  }catch{return false;}
}

canvas?.addEventListener('pointerdown',event=>{
  if(currentMode()!=='object'||!event.isPrimary)return;
  const hit=objectHitAt(event);
  if(objectTransformDismissed&&hit){
    objectTransformDismissed=false;
    hubSuppressedKey='';
    setHubState('transform',{reason:'object-reselect'});
    root.hidden=false;
    gestureDebug('OBJECT TRANSFORM REOPEN',{pid:event.pointerId});
    return;
  }
  if(hubState!=='transform'||hit)return;
  objectBackgroundTap={pointerId:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
},true);

canvas?.addEventListener('pointermove',event=>{
  if(!objectBackgroundTap||objectBackgroundTap.pointerId!==event.pointerId)return;
  if(Math.hypot(event.clientX-objectBackgroundTap.x,event.clientY-objectBackgroundTap.y)>=8)objectBackgroundTap.moved=true;
},true);

function finishObjectBackgroundTap(event){
  if(!objectBackgroundTap||objectBackgroundTap.pointerId!==event.pointerId)return;
  const tap=objectBackgroundTap;objectBackgroundTap=null;
  if(event.type!=='pointerup'||tap.moved)return;
  objectTransformDismissed=true;
  globalThis.__boxlabTransformArming?.disarm?.();
  resetTransientState?.({hideFloat:true});
  hubState='closed';
  expanded=false;
  root.dataset.hubState='closed';
  root.dataset.expanded='false';
  root.hidden=true;
  gestureDebug('OBJECT TRANSFORM DISMISS',{pid:event.pointerId});
}
canvas?.addEventListener('pointerup',finishObjectBackgroundTap,true);
canvas?.addEventListener('pointercancel',finishObjectBackgroundTap,true);

window.addEventListener('boxlab-pencil-background-tap',event=>{
  if(currentMode()!=='object'||hubState!=='transform'||objectTransformDismissed)return;
  // The Pencil gate tests the active mesh; an inactive Multi operand is still an object hit.
  if(objectHitAt(event.detail||{}))return;
  objectTransformDismissed=true;
  globalThis.__boxlabTransformArming?.disarm?.();
  resetTransientState?.({hideFloat:true});
  hubState='closed';
  expanded=false;
  root.dataset.hubState='closed';
  root.dataset.expanded='false';
  root.hidden=true;
  gestureDebug('OBJECT TRANSFORM DISMISS',{pid:event.detail?.pointerId,pointer:'pen',source:'pencil-background-tap'});
});

const style=document.createElement('style');
style.textContent=`
#totalGizmo{position:absolute;z-index:115;width:${SIZE}px;height:${SIZE}px;transform:translate(-50%,-50%);pointer-events:none;touch-action:none}
#totalGizmo[hidden]{display:none}
#totalGizmo .tg-activator{position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%);border:1px solid rgba(238,242,247,.72);border-radius:50%;background:rgba(12,14,18,.78);box-shadow:0 2px 8px rgba(0,0,0,.35);pointer-events:auto;touch-action:none;padding:0;z-index:3}
#totalGizmo .tg-activator span{position:absolute;left:50%;top:50%;width:6px;height:6px;transform:translate(-50%,-50%);border-radius:50%;background:#eef2f7;opacity:.92}
#totalGizmo .tg-activator::before,#totalGizmo .tg-activator::after{content:'';position:absolute;left:50%;top:50%;background:rgba(238,242,247,.62);transform:translate(-50%,-50%)}
#totalGizmo .tg-activator::before{width:14px;height:1px}
#totalGizmo .tg-activator::after{width:1px;height:14px}
#totalGizmo:not([data-hub-state="closed"]) .tg-activator{display:none}
#totalGizmo[data-hub-state="closed"][data-mode="vertex"][data-single-component="true"] .tg-activator{transform:translate(calc(-50% + 34px),calc(-50% - 34px))}
#totalGizmo:not([data-hub-state="transform"]) svg{display:none!important}
#totalGizmo svg{width:100%;height:100%;overflow:visible}
#totalGizmo>svg{overflow:hidden}
#totalGizmo .tg-tool-ring{position:absolute;inset:0;display:none;pointer-events:none}
#totalGizmo[data-hub-state="tools"][data-mode="face"] .tg-tool-ring[data-ring-mode="face"]{display:block}
#totalGizmo[data-hub-state="tools"][data-mode="edge"] .tg-tool-ring[data-ring-mode="edge"]{display:block}
#totalGizmo[data-hub-state="tools"][data-mode="vertex"] .tg-tool-ring[data-ring-mode="vertex"]{display:block}
#totalGizmo[data-hub-state="tools"][data-mode="object"] .tg-tool-ring[data-ring-mode="object"]{display:block}
#totalGizmo[data-mode="object"] .tg-tool-sector{width:86px;margin-left:-43px;white-space:normal;transform:rotate(var(--a)) translateY(-120px) rotate(calc(-1 * var(--a)))}
#totalGizmo[data-mode="object"] .tg-tool-outer{transform:rotate(var(--a)) translateY(calc(-1 * var(--r))) rotate(calc(-1 * var(--a)))}
.tg-object-outer-guide{position:absolute;width:460px;height:460px;left:50%;top:50%;transform:translate(-50%,-50%);border:1px solid rgba(255,255,255,.08);border-radius:50%;pointer-events:none}
#totalGizmo .tg-tool-sector{position:absolute;left:50%;top:50%;width:68px;height:34px;margin:-17px -34px;padding:3px 5px;border:1px solid rgba(255,255,255,.22);border-radius:11px;background:rgba(18,21,27,.96);color:#eef2f7;font-size:10px;font-weight:700;line-height:1;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.34);pointer-events:auto;touch-action:none;transform:rotate(var(--a)) translateY(-82px) rotate(calc(-1 * var(--a)))}
#totalGizmo .tg-face-outer-guide{position:absolute;left:50%;top:50%;width:460px;height:460px;transform:translate(-50%,-50%);border:1px solid rgba(238,242,247,.15);border-radius:50%;pointer-events:none}
#totalGizmo .tg-vertex-outer-guide{position:absolute;left:50%;top:50%;width:460px;height:460px;transform:translate(-50%,-50%);border:1px solid rgba(238,242,247,.15);border-radius:50%;pointer-events:none}
#totalGizmo .tg-tool-outer{width:86px;margin-left:-43px;transform:rotate(var(--a)) translateY(calc(-1 * var(--r))) rotate(calc(-1 * var(--a)))}
#totalGizmo .tg-tool-sector:active{background:rgba(238,242,247,.92);color:#111318}
#totalGizmo .tg-tool-danger{border-color:rgba(255,110,110,.48)}
#totalGizmo .tg-tool-center{position:absolute;left:50%;top:50%;width:30px;height:30px;min-height:30px;margin:0;padding:0;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%);border:1px solid rgba(238,242,247,.7);border-radius:50%;background:rgba(12,14,18,.96);color:#eef2f7;font-size:18px;line-height:1;pointer-events:auto;touch-action:none}
/* Pivot Edit previews the actual draft-aligned gizmo. Its existing handle owner
   consumes input and permits only centre/Y turning, without transforming geometry. */
#totalGizmo[data-pivot-edit="true"] .tg-center{fill:rgba(100,220,140,.25);stroke:#8fe3a5}
#totalGizmo .tg-shortcut[aria-pressed="true"]{border-color:#8fe3a5;background:#234033}
#totalGizmo .tg-handle{pointer-events:stroke;fill:none;stroke-width:1.15;vector-effect:non-scaling-stroke;transition:opacity .09s,stroke-width .09s,filter .09s}
#totalGizmo .tg-axis{stroke-width:1.35;pointer-events:stroke}
#totalGizmo .tg-head{pointer-events:none;opacity:.92}
#totalGizmo .tg-x{stroke:#ff5d5d}.tg-x-fill{fill:#ff5d5d}
#totalGizmo .tg-y{stroke:#65e67a}.tg-y-fill{fill:#65e67a}
#totalGizmo .tg-z{stroke:#6f91ff}.tg-z-fill{fill:#6f91ff}
#totalGizmo .tg-screen-ring{stroke:#eef2f7;stroke-width:1.05;opacity:.58}
#totalGizmo .tg-scale-ring{stroke:#ff9a66;stroke-width:1.1;opacity:.66}
#totalGizmo .tg-center{fill:rgba(238,242,247,.16);stroke:#f1f4f8;stroke-width:1.1;pointer-events:all}
#totalGizmo .tg-center-dot{fill:#eef2f7;pointer-events:none}
#totalGizmo .tg-corner{position:absolute;display:flex;gap:4px;transform:translate(-50%,-50%);pointer-events:auto}
#totalGizmo .tg-corner-tl{left:calc(50% - 96px);top:calc(50% - 96px)}
#totalGizmo .tg-corner-tr{left:calc(50% + 104px);top:calc(50% - 96px)}
#totalGizmo .tg-corner-br{left:calc(50% + 104px);top:calc(50% + 96px)}
#totalGizmo .tg-corner-bl{left:calc(50% - 96px);top:calc(50% + 96px)}
#totalGizmo:not([data-hub-state="transform"]) .tg-corner,#totalGizmo .tg-corner[hidden]{display:none!important}
#totalGizmo .tg-shortcut[hidden]{display:none!important}
#totalGizmo .tg-shortcut{width:40px;height:40px;min-height:40px;padding:8px;border:1px solid #ffffff45;border-radius:10px;background:rgba(18,21,27,.92);color:#edf2f8;touch-action:none;box-shadow:0 3px 10px #0005}
#totalGizmo .tg-shortcut svg{display:block!important;width:24px;height:24px;overflow:visible;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#totalGizmo .tg-shortcut[aria-pressed="true"]{background:#edf2f8;color:#141820}
#totalGizmo .tg-shortcut:disabled{opacity:.3}

#totalGizmo .tg-scale-node{fill:rgba(17,19,24,.78);stroke-width:1.25;pointer-events:all}
#totalGizmo .tg-plane{pointer-events:all;stroke-width:1;opacity:.5;transition:opacity .09s,stroke-width .09s,fill .09s,filter .09s}
#totalGizmo .tg-plane-xy{stroke:#ffd86a;fill:rgba(255,216,106,.07)}
#totalGizmo .tg-plane-xz{stroke:#d26eff;fill:rgba(210,110,255,.065)}
#totalGizmo .tg-plane-yz{stroke:#62e6dd;fill:rgba(98,230,221,.065)}
#totalGizmo .tg-plane:hover,#totalGizmo .tg-plane.active{opacity:1;stroke-width:2!important;fill:rgba(255,255,255,.16)}
#totalGizmo .tg-hud{position:absolute;left:50%;top:-8px;transform:translate(-50%,-100%);padding:5px 8px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:rgba(12,14,18,.92);font-size:11px;font-weight:650;letter-spacing:.02em;white-space:nowrap;color:#f2f5fa;pointer-events:auto;box-shadow:0 5px 15px rgba(0,0,0,.28)}
#totalGizmo .tg-hud[hidden]{display:none}
#transformFloatInput{
  position:absolute;
  z-index:132;
  display:grid;
  grid-template-columns:auto minmax(84px,1fr) auto;
  align-items:center;
  gap:6px;
  transform:translate(-50%,calc(-100% - 112px));
  padding:6px 7px;
  border:1px solid rgba(255,255,255,.18);
  border-radius:8px;
  background:rgba(12,14,18,.96);
  box-shadow:0 8px 22px rgba(0,0,0,.34);
  pointer-events:auto;
  touch-action:auto;
  user-select:text;
  -webkit-user-select:text;
}
#transformFloatInput[hidden]{display:none!important}
#transformFloatInput[data-measure-only] .tfi-apply{grid-column:3}
#transformFloatInput .tfi-input[hidden]{display:none}
#transformFloatInput .tfi-measure{grid-column:1/-1;font-size:11px;line-height:1.3;color:#bbc8d8;white-space:normal;pointer-events:none}
#transformFloatInput .tfi-units{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:#bbc8d8}
#transformFloatInput .tfi-units select{min-height:34px;max-width:132px;border:1px solid rgba(255,255,255,.2);border-radius:6px;color:inherit;background:#202833;font-size:11px;touch-action:manipulation}
#transformFloatInput .tfi-size{grid-column:1/-1;min-height:36px;margin:0;padding:3px 7px;font-size:11px;border-radius:6px;touch-action:manipulation}
#transformFloatInput .tfi-size[aria-pressed="true"]{background:#dceafa;color:#102035}
#transformFloatInput .tfi-measure[hidden],#transformFloatInput .tfi-size[hidden]{display:none}
#transformFloatInput .tfi-label{
  font-size:11px;
  font-weight:650;
  white-space:nowrap;
  color:#eef2f7;
  pointer-events:none;
}
#transformFloatInput .tfi-input{
  width:84px;
  min-height:30px;
  box-sizing:border-box;
  padding:4px 7px;
  border:1px solid rgba(255,255,255,.28);
  border-radius:6px;
  background:#080a0e;
  color:#fff;
  font-size:13px;
  line-height:1;
  outline:none;
  pointer-events:auto;
  touch-action:auto;
  -webkit-user-select:text;
  user-select:text;
}
#transformFloatInput .tfi-input:focus{border-color:rgba(255,255,255,.62)}
#transformFloatInput .tfi-apply{
  min-height:30px;
  padding:4px 7px;
  font-size:11px;
  border-radius:6px;
  pointer-events:auto;
  touch-action:manipulation;
}
#totalGizmo .tg-handle::before{pointer-events:stroke}
#totalGizmo .tg-arc{stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round;opacity:.9}
#totalGizmo .tg-handle:hover,#totalGizmo .tg-handle.hover-proxy,#totalGizmo .tg-handle.active{stroke-width:3!important;opacity:1!important}
#totalGizmo .tg-center:hover,#totalGizmo .tg-center.active{fill:rgba(255,255,255,.46)}
#totalGizmo .tg-handle.muted{opacity:.16!important}
#totalGizmo .tg-axis{stroke-linecap:round}
#totalGizmo .tg-arc,#totalGizmo .tg-screen-ring,#totalGizmo .tg-scale-ring{pointer-events:stroke}
#totalGizmo .tg-rotation-ball{pointer-events:all;fill:rgba(200,204,210,.025);stroke:#34373b;stroke-width:1.1;opacity:.9}
#totalGizmo .tg-rotation-ball:hover,#totalGizmo .tg-rotation-ball.hover-proxy,#totalGizmo .tg-rotation-ball.active{fill:rgba(255,221,80,.055);stroke:#48483e;stroke-width:1.2!important;opacity:1!important}
#totalGizmo .tg-handle{cursor:grab}
#totalGizmo[data-dragging="true"] .tg-handle.active{cursor:grabbing}
#totalGizmo .tg-handle{--tg-hit:14px}
#totalGizmo .tg-axis{stroke-width:1.35}
#totalGizmo .tg-hit{fill:none!important;stroke:transparent!important;stroke-width:16!important}
@media(max-width:900px){#totalGizmo{width:184px;height:184px}}

#totalGizmo .tg-tool-sector.tg-tool-unavailable{opacity:.28;filter:saturate(.25);cursor:not-allowed}
#totalGizmo .tg-tool-sector.tg-tool-unavailable::after{content:'×';position:absolute;right:5px;top:3px;font-size:9px;opacity:.7}
#totalGizmo .tg-tool-sector.tg-tool-active{box-shadow:inset 0 0 0 1px rgba(238,242,247,.8);background:rgba(238,242,247,.16)}
`;
document.head.append(style);

// SVG stroke hit targets are made touch-friendly by duplicating each stroked handle
// with an invisible fat stroke underneath while preserving the thin visible line.
for(const el of [...root.querySelectorAll('.tg-handle:not(.tg-center):not(.tg-plane):not(.tg-rotation-ball)')]){
  const hit=el.cloneNode(true);
  hit.classList.add('tg-hit');
  hit.classList.remove('tg-handle');
  hit.removeAttribute('filter');
  hit.style.pointerEvents='stroke';
  hit.style.fill='none';
  hit.setAttribute('fill','none');
  hit.style.stroke='transparent';
  const hitWidth=el.classList.contains('tg-scale-node')?22:el.classList.contains('tg-arc')?14:el.classList.contains('tg-screen-ring')||el.classList.contains('tg-scale-ring')?15:18;
  hit.style.strokeWidth=String(hitWidth);
  hit.__visual=el;
  el.__hitProxy=hit;
  el.parentNode.insertBefore(hit,el);
  hit.addEventListener('pointerdown',e=>onHandleDown.call(hit,e));
  hit.addEventListener('pointerenter',()=>el.classList.add('hover-proxy'));
  hit.addEventListener('pointerleave',()=>el.classList.remove('hover-proxy'));
}
for(const el of root.querySelectorAll('.tg-handle'))el.addEventListener('pointerdown',onHandleDown);

if(status&&hud){
  new MutationObserver(()=>{
    if(pointerId===null||root.dataset.dragging!=='true')return;
    const text=(status.textContent||'').trim();
    if(text){hudText.textContent=text.replace(/^Total Gizmo\s*•\s*/,'');hudText.hidden=false;}
  }).observe(status,{childList:true,subtree:true,characterData:true});
}

function planePoints(a,b){
  const o=new THREE.Vector2(HALF,HALF),startA=18,startB=18,size=15;
  const p0=o.clone().addScaledVector(a,startA).addScaledVector(b,startB);
  const p1=p0.clone().addScaledVector(a,size);
  const p2=p1.clone().addScaledVector(b,size);
  const p3=p0.clone().addScaledVector(b,size);
  return [p0,p1,p2,p3].map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}
function ringWorldRadius(center,camera,targetPixels=52){
  const rect=canvas.getBoundingClientRect();
  const distance=Math.max(.001,camera.position.distanceTo(center));
  const worldPerPixel=2*Math.tan(THREE.MathUtils.degToRad(camera.fov)*.5)*distance/Math.max(1,rect.height);
  return worldPerPixel*targetPixels;
}
function frameAxis(axis){const v=new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0),frame=globalThis.__boxlabLocalPivot?.frame?.();return frame?v.applyQuaternion(frame.quaternion):v;}
function ringBasis(axis){
  const frame=globalThis.__boxlabLocalPivot?.frame?.();if(frame){const pair=axis==='x'?['y','z']:axis==='y'?['x','z']:['x','y'];return pair.map(frameAxis);}
  if(axis==='x')return [new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
  if(axis==='y')return [new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1)];
  return [new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0)];
}
function projectedRingPath(center,camera,axis){
  const [u,v]=ringBasis(axis),radius=ringWorldRadius(center,camera),centerScreen=screenPoint(center,camera);
  const gizmoRect=root.getBoundingClientRect();
  if(root.hidden||!Number.isFinite(gizmoRect.width)||!Number.isFinite(gizmoRect.height)||gizmoRect.width<=0||gizmoRect.height<=0)return '';
  const sx=SIZE/gizmoRect.width,sy=SIZE/gizmoRect.height;
  const towardCamera=camera.position.clone().sub(center);
  const uDepth=u.dot(towardCamera),vDepth=v.dot(towardCamera),amplitude=Math.hypot(uDepth,vDepth);
  const full=amplitude<Math.max(1,towardCamera.length())*1e-8;
  const start=full?0:Math.atan2(vDepth,uDepth)-Math.PI/2;
  const sweep=full?Math.PI*2:Math.PI,segments=full?96:48;
  let d='';
  for(let i=0;i<=segments;i++){
    const a=start+i/segments*sweep;
    const world=center.clone().addScaledVector(u,Math.cos(a)*radius).addScaledVector(v,Math.sin(a)*radius);
    const screen=screenPoint(world,camera);
    const x=HALF+(screen.x-centerScreen.x)*sx,y=HALF+(screen.y-centerScreen.y)*sy;
    // Keep the existing singularity/local SVG bounds refusal. Rear geometry is
    // absent in BOTH visible path and hit proxy; no opaque occluding disc.
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>SIZE||y<0||y>SIZE)return '';
    d+=`${i?'L':'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim()+(full?' Z':'');
}
function syncRotationRings(center,camera){
  const ball=root.querySelector('.tg-rotation-ball'),rect=root.getBoundingClientRect();
  if(ball&&rect.width>0)ball.setAttribute('r',String(52*SIZE/rect.width));
  for(const axis of ['x','y','z']){
    const path=root.querySelector(`.tg-handle.tg-arc[data-ring-axis="${axis}"]`);
    if(!path)continue;
    const d=projectedRingPath(center,camera,axis);
    path.setAttribute('d',d);
    const hit=path.__hitProxy;
    if(hit)hit.setAttribute('d',d);
  }
}
function syncAxisVisuals(center,camera){
  const dirs={
    x:axisScreen(center,camera,frameAxis('x')),
    y:axisScreen(center,camera,frameAxis('y')),
    z:axisScreen(center,camera,frameAxis('z'))
  };
  for(const [name,d] of Object.entries(dirs)){
    const angle=Math.atan2(d.y,d.x)*180/Math.PI;
    const g=root.querySelector(`.tg-${name}-group`);
    if(g)g.setAttribute('transform',`rotate(${angle} ${HALF} ${HALF})`);
  }
  const xy=root.querySelector('.tg-plane-xy'),xz=root.querySelector('.tg-plane-xz'),yz=root.querySelector('.tg-plane-yz');
  if(xy)xy.setAttribute('points',planePoints(dirs.x,dirs.y));
  if(xz)xz.setAttribute('points',planePoints(dirs.x,dirs.z));
  if(yz)yz.setAttribute('points',planePoints(dirs.y,dirs.z));
  syncRotationRings(center,camera);
}

window.addEventListener('boxlab-selection-input-change',()=>{cancelAnimationFrame(raf);sync();});
function sync(){
  const perf=globalThis.__boxlabPerformance,start=perf?.start();try{
  raf=requestAnimationFrame(sync);
  if(globalThis.__boxlabVertexPaint?.active){gizmoEdgeSelectionMemo=null;root.hidden=true;hideFloatInput();return;}
  const s=state(),mesh=s?.mesh,camera=s?.camera,mode=currentMode();
  const dragSelecting=mode==='face'&&!!globalThis.__boxlabSelectionInput?.dragFaces?.();
  const dragPuck=dragSelecting?globalThis.__boxlabSelectionInput?.dragPuck?.():null;
  root.dataset.dragSelection=String(dragSelecting);
  if(dragSelecting&&!dragPuck){root.hidden=true;hideFloatInput();return;}
  if(dragSelecting){hubState='closed';expanded=false;hideFloatInput();}
  let frameComponentIndices=mesh&&mode!=='object'?componentVertexIndices(mesh,mode):null;
  if(!frameComponentIndices)gizmoEdgeSelectionMemo=null;
  const hasSelection=mesh&&selectionAvailable(mesh,mode,frameComponentIndices);
  const anchor=root.__dragToolAnchor,anchorValid=anchor?.mesh===mesh&&anchor?.objectId===(globalThis.__boxlabObjectManager?.activeId??null);
  const fallback=dragPuck||(mode==='face'&&hubState==='tools'&&anchorValid?anchor:null);
  if(mode!=='face'||hasSelection||!anchorValid)root.__dragToolAnchor=null;
  if(!canvas||!viewportWrap||!mesh?.vertices?.length||!camera||(!hasSelection&&!fallback)){
    if(edgeExtrudeConstraintSession&&mode==='edge'){
      edgeExtrudeConstraintSession=false;
      syncEdgeExtrudeConstraintVisuals?.();
      resetTransientState?.({hideFloat:true});
      queueMicrotask(()=>globalThis.__boxlabEdgeExtrude?.setArmed?.(false));
      gestureDebug('EDGE EXTRUDE SESSION CLOSE',{reason:'selection-lost'});
    }
    root.hidden=true;hideFloatInput();lastSelectionKey='';return;
  }
  const key=selectionKey(mesh,mode);
  if(key!==lastSelectionKey){
    lastSelectionKey=key;
    hubSuppressedKey='';
    if(mode==='object')objectTransformDismissed=false;
    if(!fallback){
      setHubState((edgeExtrudeConstraintSession&&mode==='edge')||vertexExtrudeConstraintSession()?'transform':(mode==='object'?'transform':'closed'),{reason:'selection-change'});
      frameComponentIndices=null; // a session transition may synchronously change selection
    }
  }else if(mode==='object'&&!objectTransformDismissed&&hubState!=='transform'&&hubState!=='tools'){
    setHubState('transform',{reason:'object-mode'});
  }
  if(vertexExtrudeConstraintSession()&&hubState!=='transform'){setHubState('transform',{reason:'vertex-extrude-constraint',resumeSuspended:false});frameComponentIndices=null;}
  // Pencil orbit is owned by OrbitControls, while this overlay has its own
  // animation-frame owner. Refresh the camera matrices before projecting the
  // gizmo anchor so an orbit frame cannot use the previous view transform.
  camera.updateMatrixWorld?.(true);
  const c=hasSelection?centerOf(mesh,mode,frameComponentIndices):null,p=hasSelection?screenPoint(c,camera):{x:fallback.clientX-canvas.getBoundingClientRect().left,y:fallback.clientY-canvas.getBoundingClientRect().top},cr=canvas.getBoundingClientRect(),vr=viewportWrap.getBoundingClientRect();
  const selectionLeft=cr.left-vr.left+p.x,selectionTop=cr.top-vr.top+p.y;
  let left=selectionLeft,top=selectionTop;
  if((edgeExtrudeConstraintSession&&mode==='edge')||vertexExtrudeConstraintSession()){
    const offset=122;
    const roomRight=vr.width-selectionLeft;
    const side=roomRight>offset+HALF+18?1:-1;
    left=selectionLeft+(offset*side);
  }
  if(hubState==='tools'){const offset=radialMove.offset(mode);left+=offset.x;top+=offset.y;}
  // Fit the tool picker only; transform handles stay on the selected geometry.
  if(hubState==='tools'&&globalThis.__boxlabCompactLayout?.active){
    const fit=globalThis.__boxlabCompactLayout.placeRadial(left,top,vr.width,vr.height,mode);
    left=fit.left;top=fit.top;
    root.style.setProperty('--compact-r',`${fit.radius}px`);
  }
  if(hubState==='tools'&&!globalThis.__boxlabCompactLayout?.active){
    const r=140;
    const fit=(v,size)=>size<2*(r+34)?size/2:Math.max(r+34,Math.min(size-r-34,v));
    left=fit(left,vr.width);top=fit(top,vr.height);
    if(mode!=='object'&&vr.height>410)top=Math.min(top,vr.height-224);
  }
  root.style.left=`${left}px`;
  root.style.top=`${top}px`;
  placeToolSessionPanel(floatPalette);
  const suppressed=['face','edge','vertex'].includes(mode)&&hubSuppressedKey===key&&!edgeExtrudeConstraintSession&&!vertexExtrudeConstraintSession();
  root.hidden=(mode==='edge'&&(!!globalThis.__boxlabEdgeViewportSession?.active?.()||!!globalThis.__boxlabSweepViewportSession?.active?.()||!!globalThis.__boxlabBevelViewportSession?.edgeActive?.()))||(mode==='object'&&!!globalThis.__boxlabObjectRadialSession?.hidesGizmo?.())||(mode==='vertex'&&!!globalThis.__boxlabVertexViewportSession?.active?.()&&!vertexExtrudeConstraintSession())||!!globalThis.__boxlabComponentAlignViewportSession?.active?.()||suppressed||(mode==='object'&&objectTransformDismissed)||(mode==='face'&&(!!globalThis.__boxlabFaceBridgePreview?.active?.()||!!globalThis.__boxlabFaceRepairViewportSession?.active?.()||!!globalThis.__boxlabFaceAlignViewportSession?.active?.()||!!globalThis.__boxlabDirectBevel?.faceActive?.()));
  root.dataset.hubState=hubState;
  root.dataset.expanded=expanded?'true':'false';
  root.dataset.mode=mode;
  cornerControls.sync();
  cornerControls.position(left,top,vr);
  root.dataset.singleComponent=mode!=='object'&&selectionKey(mesh,mode).split(':')[1]?.split(',').filter(Boolean).length===1?'true':'false';
  if(!root.hidden&&!suppressed&&!objectTransformDismissed&&(hubState==='transform'||mode==='object'))syncAxisVisuals(c,camera);
  syncEdgeExtrudeConstraintVisuals();
  }finally{perf?.callback?.('gizmo',start);}
}

sync();

globalThis.__boxlabTotalGizmo={
  element:root,
  activeConstraint:()=>explicitGizmoConstraint,
  activeDragSpec:()=>pointerId!==null&&lastSpec?{...lastSpec}:null,
  visible:()=>!root.hidden,
  refresh:()=>{},
  resetTransient:(options={})=>{resetTransientState(options);sync();return true;},
  completeExactEntry:(detail={})=>{
    const tap=detail.tap===true&&detail.owner==='transform-upgrade';
    if(!lastSpec||detail.tool!==lastSpec.tool||(!tap&&detail.tool!=='rotate'))return false;
    if(tap&&(!['x','y','z'].includes(detail.constraint)||detail.constraint!==lastSpec.constraint||
       !selectionAvailable(state()?.mesh)||multiObjectTransformActive()))return false;
    awaitingTransformEnd=false;
    clearTransientHandleState();
    root.dataset.dragging='false';
    activeHandle=null;pointerId=null;explicitGizmoConstraint=null;
    if(hud){clearTimeout(hudHideTimer);hud.hidden=true;}
    const spec={...lastSpec,constraint:detail.constraint||lastSpec.constraint||'free'};
    lastSpec=spec;
    showFloatInput(spec,{focus:tap});
    return true;
  },
  expanded:()=>expanded,
  hubState:()=>hubState,
  setExpanded:(next,options={})=>setExpanded(next,options),
  setHubState:(next,options={})=>setHubState(next,options),
  beginEdgeExtrudeConstraintSession:()=>{
    edgeExtrudeConstraintSession=true;
    hubSuppressedKey='';
    setHubState('transform',{reason:'edge-extrude-constraint',resumeSuspended:false});
    syncEdgeExtrudeConstraintVisuals();
    return true;
  },
  endEdgeExtrudeConstraintSession:()=>{
    edgeExtrudeConstraintSession=false;
    syncEdgeExtrudeConstraintVisuals();
    resetTransientState({hideFloat:true});
    return true;
  },
  edgeExtrudeConstraintSession:()=>edgeExtrudeConstraintSession,
  version:'0.36.18.690'
};
