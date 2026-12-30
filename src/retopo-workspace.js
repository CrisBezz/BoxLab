import {retopoCloneRegion} from './retopo-patch-clone.js?v=0.36.18.1490';
import {mirrorOffset} from './mirror.js';
import {sceneLength,displayLength,lengthUnitLabel} from './project-units.js?v=0.36.18.1478';
import {mergeInfo,applyMergeInfo} from './vertex-merge-core.js?v=0.36.18.1484';
import {createRetopoBrushTopology,smoothRetopoDab,fairRetopoBoundary,spaceRetopoRim} from './retopo-smooth.js?v=0.36.18.1477';
import {createRetopoMirrorLine,onRetopoMirror as isOnRetopoMirror,retopoHalfSide as halfSide,retopoMirrorCompatible as mirrorCompatible} from './retopo-mirror.js?v=0.36.18.1486';
import {getRetopoQuadColor,setRetopoQuadColor} from './retopo-display.js?v=0.36.18.1488';
import {cutRetopoStroke,deleteRetopoZigzag,loopRetopoDrag} from './retopo-cut.js?v=0.36.18.1244';
import {quadRelaxFlow,polygonRelaxFlow,quadTopologyAudit} from './quad-clean-core.js?v=0.36.18.1321';
import {openQuadStrokeCorners,quadStrokeCorners,polygonStrokeCorners,straightQuadStroke,quadStrokeCrossing,quadStrokeGuide} from './retopo-stroke.js?v=0.36.18.1240';
import {buildRetopoQuad} from './retopo-quad.js?v=0.36.18.1236';
import {EditableMesh} from './mesh.js';
import {createRetopoSurface,nearestRetopoVertex,retopoMoveWeights,beginRetopoSurfaceSlide} from './retopo-surface.js?v=0.36.18.1488';
import {placeToolSessionPanel} from './tool-session-panel-position.js?v=0.36.18.732';

const canvas=document.querySelector('#viewport'),bar=document.querySelector('#selectionModes'),status=document.querySelector('#selectionStatus');
const state=()=>globalThis.__boxlabBridgeState,manager=()=>globalThis.__boxlabObjectManager;
const objectById=(m,id)=>m?.getObject?m.getObject(id):m?.objects?.find(o=>o.id===id);
const button=document.createElement('button');button.id='retopoModeBtn';button.type='button';button.title='Retopology';button.setAttribute('aria-pressed','false');button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 7 8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M8 5l8 4M8 9v10M4 12l8 4 8-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="mode-label">Retopo</span>';bar?.appendChild(button);
const panel=document.createElement('div');panel.id='retopoSession';panel.className='boxlab-tool-session-shell';panel.hidden=true;
panel.innerHTML='<div class="boxlab-tool-session-title">Retopo · Surface modelling</div><div id="retopoHint" class="boxlab-tool-session-subtitle"></div><div class="outliner-actions"><button type="button" id="retopoVertex" aria-pressed="false">Vertex</button><button type="button" id="retopoQuad" aria-pressed="true">Quad</button><button type="button" id="retopoTriangle" aria-pressed="false">Tri</button><button type="button" id="retopoNgon" aria-pressed="false">N-gon</button><button type="button" id="retopoFinishFace" hidden>Finish face</button><button type="button" id="retopoRelax" aria-pressed="false">Relax</button><button type="button" id="retopoSmooth" aria-pressed="false">Smooth</button><button type="button" id="retopoMove" aria-pressed="false">Move</button><label class="retopo-colour" id="retopoMoveOption" hidden><span>Move radius</span><input type="range" id="retopoMoveRadius" min="48" max="240" step="16" value="128" aria-label="Move radius"></label><button type="button" id="retopoExtend" aria-pressed="false" title="Drag from a visible boundary edge midpoint outward">Extend edge</button><button type="button" id="retopoBridge" aria-pressed="false" title="Drag between the midpoints of two compatible open quad edges">Bridge edges</button><button type="button" id="retopoTransition" aria-pressed="false" title="Drag from one open edge midpoint to the centre of three facing open edges">Bridge 1:3</button><button type="button" id="retopoTransition5" aria-pressed="false" title="Drag from one open edge midpoint to the centre of five facing open edges">Bridge 1:5</button><button type="button" id="retopoFillGap" aria-pressed="false" title="Tap inside a closed even-sided gap, drag its central junction, then apply">Fill gap</button><button type="button" id="retopoClone" aria-pressed="false" title="Drag a connected quad patch onto a clear reference area">Clone patch</button><button type="button" id="retopoWeld" aria-pressed="false" title="Drag one near-matching open edge onto another to weld both endpoints">Weld edges</button><button type="button" id="retopoSpaceRim" aria-pressed="false" title="Trace one open rim from vertex to vertex">Space rim</button><button type="button" id="retopoPin" aria-pressed="false" title="Tap visible vertices to pin or unpin; temporary for this session">Pin</button><button type="button" id="retopoClearPins" hidden>Clear pins</button><button type="button" id="retopoErase" aria-pressed="false" title="Stroke across visible faces, release to erase">Erase</button><button type="button" id="retopoMirrorX" aria-pressed="false">Mirror X</button><select id="retopoMirrorAxis" title="Mirror centre plane" aria-label="Mirror centre plane"><option value="x">X axis</option><option value="y">Y axis</option><option value="z">Z axis</option></select><label id="retopoPlaneOption" class="retopo-colour"><span id="retopoPlaneLabel">Plane</span><input id="retopoPlaneOffset" type="number" inputmode="decimal" step="any" value="0" aria-label="Mirror plane position"></label><button type="button" id="retopoPlaneCentre">Ref centre</button><button type="button" id="retopoHideReference" aria-pressed="false" title="Pencil stroke across visible reference faces to hide temporarily">Hide ref.</button><button type="button" id="retopoLassoReference" aria-pressed="false" title="Draw a closed Pencil loop to hide visible reference face centres">Hide lasso</button><button type="button" id="retopoShowReference" title="Restore all reference faces without editing the mesh" hidden>Show all</button><button type="button" id="retopoClear">Clear corners</button><label class="retopo-colour"><span>Quad colour</span><input type="color" id="retopoColour"></label><button type="button" id="retopoDone">Done</button><label class="retopo-colour" id="retopoPreviewOption"><span>Preview patches</span><input type="checkbox" id="retopoPreview"></label><button type="button" id="retopoApplyPatch" hidden>Apply patch</button><button type="button" id="retopoCancelPatch" hidden>Cancel patch</button></div>';
const focusTools=document.createElement('button');
focusTools.id='retopoFocusTools';focusTools.type='button';focusTools.textContent='Focus model';
focusTools.setAttribute('aria-expanded','true');focusTools.setAttribute('aria-controls','retopoSession');
focusTools.title='Reduce Retopo controls while keeping the active tool and terminal actions';
panel.querySelector('.boxlab-tool-session-title').appendChild(focusTools);
let focusedTools=false;
function setFocusedTools(value){
  focusedTools=Boolean(value);panel.dataset.focusTools=String(focusedTools);
  focusTools.textContent=focusedTools?'Show tools':'Focus model';
  focusTools.setAttribute('aria-expanded',String(!focusedTools));
}
focusTools.addEventListener('click',()=>setFocusedTools(!focusedTools));
const focusStyle=document.createElement('style');
focusStyle.textContent='#retopoSession .boxlab-tool-session-title{display:flex;align-items:center;justify-content:space-between;gap:8px}#retopoFocusTools{min-height:32px;font:600 11px/1.15 system-ui;white-space:nowrap}#retopoSession[data-focus-tools="true"]>.outliner-actions>*:not([aria-pressed="true"]):not(#retopoDone):not(#retopoFinishFace):not(#retopoApplyPatch):not(#retopoCancelPatch):not(#retopoClearPins):not(#retopoShowReference){display:none!important}#retopoSession[data-focus-tools="true"]>.outliner-actions{grid-template-columns:repeat(3,minmax(0,1fr))!important}';
document.head.appendChild(focusStyle);
const quadColour=panel.querySelector('#retopoColour');
quadColour.value=getRetopoQuadColor();
quadColour.addEventListener('input',()=>{setRetopoQuadColor(quadColour.value);if(pendingPatch)drawCorners();});
quadColour.addEventListener('change',()=>{setRetopoQuadColor(quadColour.value);if(pendingPatch)drawCorners();});
document.querySelector('#viewportWrap')?.appendChild(panel);placeToolSessionPanel(panel,{compact:true});
// Retopo's persistent palette belongs against the viewport edge, not over
// the central surface where Pencil gestures begin. Preserve the shared size/scroll layout.
Object.assign(panel.style,{left:'auto',right:'12px',transform:'none'});
const style=document.createElement('style');style.textContent='#retopoSession [hidden]{display:none!important}#retopoSession .retopo-colour{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 8px;font-size:13px}#retopoColour{width:42px;height:34px;cursor:pointer}#retopoSession button[aria-pressed=true]{background:#eef1f7;color:#15171b}#retopoModeBtn svg{width:22px;height:22px}#retopoSession{width:340px;padding:12px;background:#1b2029;color:#eef1f7;border:1px solid #454c59;border-radius:14px}#retopoSession .outliner-actions{grid-template-columns:repeat(4,minmax(0,1fr))}#retopoSession .outliner-actions button{min-width:0;min-height:42px;white-space:normal;padding:4px}#retopoMirrorAxis{min-width:0;min-height:42px;border:1px solid #454c59;border-radius:8px;background:#1e222a;color:#eef1f7;font:inherit}#retopoSession .retopo-colour:has(#retopoColour){grid-column:span 2}#retopoPreviewOption,#retopoMoveOption{grid-column:span 2}#retopoPlaneOption{grid-column:span 2}#retopoPlaneOffset{min-width:0;width:100%;height:36px;background:#252a34;border:1px solid #454c59;color:#eef1f7;border-radius:6px}#retopoMoveRadius{min-width:0;width:100%;touch-action:pan-x}#retopoModeBtn[aria-pressed=true]{background:#eef1f7;color:#15171b}#app.boxlab-retopo-session #selectionModes [data-mode].active{background:#1e222a;color:#eef1f7}#app.boxlab-retopo-session #totalGizmo{visibility:hidden!important}';document.head.appendChild(style);
const mirrorButton=panel.querySelector('#retopoMirrorX'),axisSelect=panel.querySelector('#retopoMirrorAxis');axisSelect.value='x';
const planeOption=panel.querySelector('#retopoPlaneOption'),planeInput=panel.querySelector('#retopoPlaneOffset'),planeLabel=panel.querySelector('#retopoPlaneLabel'),planeCentre=panel.querySelector('#retopoPlaneCentre');
const previewOption=panel.querySelector('#retopoPreviewOption');
const previewToggle=panel.querySelector('#retopoPreview');
const applyPatch=panel.querySelector('#retopoApplyPatch');
const cancelPatch=panel.querySelector('#retopoCancelPatch');
let pendingPatch=null;
let picking=false,sourceTap=null;
const hint=panel.querySelector('#retopoHint');
const toolButtons=['#retopoVertex','#retopoQuad','#retopoTriangle','#retopoNgon','#retopoRelax','#retopoSmooth','#retopoMove','#retopoExtend','#retopoBridge','#retopoTransition','#retopoTransition5','#retopoClone','#retopoFillGap','#retopoWeld','#retopoSpaceRim','#retopoPin','#retopoErase','#retopoClear'].map(selector=>panel.querySelector(selector));
let mirrorLine=null,mirrorLineAxis=null,mirrorPending=false,chosenAxis='x',chosenOffset=0,mirrorLineOffset=0;
let active=false,referenceId=null,retopoId=null,surface=null,drag=null,previousMode='face',entryObjectId=null,tool='quad',corners=[],cornerContext=null;
const guide=document.createElement('div');guide.id='retopoQuadGuide';
Object.assign(guide.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'40'});document.querySelector('#viewportWrap')?.appendChild(guide);
const pinGuide=document.createElement('div');pinGuide.id='retopoPinGuide';
Object.assign(pinGuide.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'41'});document.querySelector('#viewportWrap')?.appendChild(pinGuide);
const moveButton=panel.querySelector('#retopoMove'),moveOption=panel.querySelector('#retopoMoveOption'),moveRadius=panel.querySelector('#retopoMoveRadius');
const pinButton=panel.querySelector('#retopoPin'),clearPinsButton=panel.querySelector('#retopoClearPins');
const hiddenReferenceFaces=new Set();let referenceMaskMesh=null;
const visibilityButton=panel.querySelector('#retopoHideReference'),showReferenceButton=panel.querySelector('#retopoShowReference'),lassoReferenceButton=panel.querySelector('#retopoLassoReference');
toolButtons.push(visibilityButton,lassoReferenceButton,showReferenceButton);
function canMaskReference(){
  const ref=objectById(manager(),referenceId),settings=ref?.settings||{};
  return !!(retopoId&&ref&&ref.visible!==false&&surface&&surface.triangleCount<=100000&&!mirrorOn()&&!ref.sourceId&&!ref.instanceMatrix&&!ref.arrayRecipe&&!ref.booleanRecipe&&!ref.curveProfile&&!settings.subd&&!settings.meshRelax&&!settings.meshSmooth&&!Object.values(settings.mirror||{}).some(Boolean));
}
function syncVisibilityControls(){
  visibilityButton.setAttribute('aria-pressed',String(tool==='hideReference'));
  lassoReferenceButton.setAttribute('aria-pressed',String(tool==='lassoReference'));
  showReferenceButton.hidden=picking||!hiddenReferenceFaces.size;
  showReferenceButton.textContent=hiddenReferenceFaces.size?`Show all (${hiddenReferenceFaces.size})`:'Show all';
}
function clearReferenceVisibility(){
  const changed=hiddenReferenceFaces.size>0;hiddenReferenceFaces.clear();syncVisibilityControls();if(changed&&active)render();
}
function hideReferenceDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||d.world.some((v,i)=>v!==camera.matrixWorld.elements[i])||d.projection.some((v,i)=>v!==camera.projectionMatrix.elements[i])||['left','top','width','height'].some(k=>rect[k]!==d.area[k])){cancelDrag();return false;}
  const prev=d.last||{x:e.clientX,y:e.clientY},distance=Math.hypot(prev.x-e.clientX,prev.y-e.clientY),steps=Math.min(32,Math.max(1,Math.ceil(distance/5)));
  for(let j=1;j<=steps;j++){
    const x=prev.x+(e.clientX-prev.x)*j/steps,y=prev.y+(e.clientY-prev.y)*j/steps;
    if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)continue;
    const h=surface.hit(camera,rect,x,y);if(h?.faceId!=null&&d.hide.size<2048)d.hide.add(h.faceId);
  }
  d.last={x:e.clientX,y:e.clientY};drawCorners();return true;
}
// Explicit closed lasso selects only face centres whose front reference ray
// still resolves to that face. Bounds prevent an unbounded preview workload.
function lassoReferenceDab(d,e,final=false){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||d.world.some((v,i)=>v!==camera.matrixWorld.elements[i])||d.projection.some((v,i)=>v!==camera.projectionMatrix.elements[i])||['left','top','width','height'].some(k=>rect[k]!==d.area[k])||objectById(manager(),referenceId)?.mesh!==d.reference){cancelDrag();return false;}
  const point={x:e.clientX,y:e.clientY},poly=d.lasso,last=poly.at(-1);
  if(point.x<rect.left||point.x>rect.right||point.y<rect.top||point.y>rect.bottom){cancelDrag();return false;}
  if(!last||Math.hypot(point.x-last.x,point.y-last.y)>=4||final){
    if(poly.length>=512){cancelDrag();message('Retopo · use a shorter visibility lasso');return false;}
    poly.push(point);
  }
  d.hide.clear();d.closed=poly.length>=4&&Math.hypot(point.x-poly[0].x,point.y-poly[0].y)<=20;
  const span=Math.max(...poly.map(p=>p.x))-Math.min(...poly.map(p=>p.x)),height=Math.max(...poly.map(p=>p.y))-Math.min(...poly.map(p=>p.y));
  if(d.closed&&span>=12&&height>=12){
    const candidates=d.centres.filter(p=>containsPolygonPoint(poly,p));
    if(candidates.length>512){d.closed=false;message('Retopo · lasso up to 512 visible face centres at once');drawCorners();return true;}
    for(const p of candidates){const hit=surface.hit(camera,rect,p.x,p.y);if(hit?.faceId===p.id)d.hide.add(p.id);}
  }
  drawCorners();message(d.closed?`Retopo · ${d.hide.size} visible face centres · lift to hide`:'Retopo · close the loop near its starting point');return true;
}
const MAX_PINS=128,pins=new Set();let pinContext=null;
function syncPinControls(){
  pinButton.textContent=pins.size?`Pin (${pins.size})`:'Pin';
  clearPinsButton.hidden=!pins.size||picking;
}
function clearPins(){
  pins.clear();pinContext=null;pinGuide.innerHTML='';syncPinControls();
}
function pinSignature(mesh){
  return mesh.faces.map(f=>f.join(',')).join(';')+'|'+[...(mesh.looseEdges||[])].sort().join(',')+'|'+[...(mesh.looseVertices||[])].sort((a,b)=>a-b).join(',');
}
function pinsCurrent(exact=false){
  if(!pins.size)return false;
  const mesh=state()?.mesh;
  if(!active||!valid()||mesh!==pinContext?.mesh||retopoId!==pinContext.id||
    mesh.faces!==pinContext.faces||mesh.faces.length!==pinContext.faceCount||
    mesh.vertices.length!==pinContext.vertexCount||(exact&&pinSignature(mesh)!==pinContext.signature)){
    clearPins();return false;
  }
  return true;
}
function drawPins(){
  if(!pinsCurrent()){pinGuide.innerHTML='';return;}
  const mesh=state().mesh,camera=state().camera,r=canvas.getBoundingClientRect();
  const marks=[];
  function mark(vertex,index,reflected=false){
    const p=screenPoint(vertex,r,camera);
    if(Math.abs(p.z)>1||p.x<r.left||p.x>r.left+r.width||p.y<r.top||p.y>r.top+r.height||!visibleBoundaryVertex(vertex,p,r,camera))return;
    const x=p.x-r.left,y=p.y-r.top;
    marks.push(`<g data-pin="${index}"${reflected?' data-reflected="true"':''}><circle cx="${x}" cy="${y}" r="7" fill="#a31775" stroke="#ffe0f5" stroke-width="2"/><path d="M${x-3} ${y}h6M${x} ${y-3}v6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`);
  }
  for(const index of pins){
    const v=mesh.vertices[index];if(!v)continue;
    mark(v,index);
    if(mirrorOn()&&!onRetopoMirror(v))mark(reflect(v),index,true);
  }
  pinGuide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${r.width} ${r.height}" aria-hidden="true">${marks.join('')}</svg>`;
}
function togglePin(index){
  pinsCurrent(true);const mesh=state().mesh;
  if(pins.has(index)){pins.delete(index);if(!pins.size)clearPins();}
  else{
    if(pins.size>=MAX_PINS){message(`Retopo · maximum ${MAX_PINS} temporary pins`);return;}
    pinContext??={mesh,faces:mesh.faces,id:retopoId,faceCount:mesh.faces.length,vertexCount:mesh.vertices.length,signature:pinSignature(mesh)};
    pins.add(index);
  }
  syncPinControls();drawPins();message(`Retopo · ${pins.size} pinned ${pins.size===1?'vertex':'vertices'} · temporary movement anchors`);
}

const axes=['x','y','z'];
function mirrorInput(axis='x'){return document.querySelector(`[data-mirror-axis="${axis}"]`);}
function mirrorAxisFor(id){
  if(!active||id!==retopoId||!id)return null;
  const o=objectById(manager(),id),enabled=axes.filter(a=>o?.settings?.mirror?.[a]);
  return enabled.length===1&&!o.settings?.subd?enabled[0]:null;
}
function mirrorFor(id){return !!mirrorAxisFor(id);}
function mirrorOn(){if(!active)return false;return objectById(manager(),retopoId)?mirrorFor(retopoId):mirrorPending;}
function mirrorAxis(){return mirrorAxisFor(retopoId)||chosenAxis;}
function mirrorPositionFor(id){const axis=mirrorAxisFor(id);return axis?mirrorOffset(objectById(manager(),id)?.settings?.mirror?.[axis]):0;}
function mirrorPosition(){return mirrorAxisFor(retopoId)?mirrorPositionFor(retopoId):chosenOffset;}
function axisValue(v){return v[mirrorAxis()]-mirrorPosition();}
function planeText(){return `${mirrorAxis().toUpperCase()}=${displayLength(mirrorPosition())} ${lengthUnitLabel()}`;}
function choosePlane(value){
 if(!active||mirrorOn()||value===null||!Number.isFinite(value)||Math.abs(value)>1e6){syncMirrorGuide();message('Retopo · turn Mirror off to enter a finite plane position');return;}
 cancelDrag();clearCorners();chosenOffset=value||0;syncMirrorGuide();message(`Retopo · plane ${planeText()} · tap Mirror to enable`);
}
planeInput.addEventListener('change',()=>choosePlane(planeInput.value.trim()?sceneLength(Number(planeInput.value)):null));
planeCentre.addEventListener('click',()=>{
 const vertices=objectById(manager(),referenceId)?.mesh?.vertices||[];let min=Infinity,max=-Infinity;
 for(const v of vertices){min=Math.min(min,v[mirrorAxis()]);max=Math.max(max,v[mirrorAxis()]);}
 choosePlane((min+max)/2);
});
window.addEventListener('boxlab-project-unit-change',()=>{if(active)syncMirrorGuide();});
function onRetopoMirror(v){return isOnRetopoMirror(v,mirrorAxis(),mirrorPosition());}
function retopoHalfSide(mesh){return halfSide(mesh,mirrorAxis(),mirrorPosition());}
function retopoMirrorCompatible(mesh){return mirrorCompatible(mesh,mirrorAxis(),mirrorPosition());}
function reflect(v){const p=v.clone(),axis=mirrorAxis();p[axis]=2*mirrorPosition()-p[axis];return p;}
function onPlane(v){const p=v.clone();p[mirrorAxis()]=mirrorPosition();return p;}
function syncMirrorGuide(){
  const on=mirrorOn(),axis=mirrorAxis(),offset=mirrorPosition();if(on){chosenAxis=axis;chosenOffset=offset;}
  mirrorButton.setAttribute('aria-pressed',String(on));mirrorButton.textContent=`Mirror ${axis.toUpperCase()}`;
  axisSelect.value=axis;axisSelect.disabled=on;planeInput.disabled=planeCentre.disabled=on;planeLabel.textContent=`${axis.toUpperCase()} (${lengthUnitLabel()})`;planeInput.value=String(displayLength(offset));
  if(mirrorLine&&(mirrorLineAxis!==axis||mirrorLineOffset!==offset)){mirrorLine.dispose();mirrorLine=null;mirrorLineAxis=null;}
  if(on&&!mirrorLine){
    const ref=objectById(manager(),referenceId);
    if(ref?.mesh)mirrorLine=createRetopoMirrorLine(ref.mesh,axis,mirrorPosition());
    if(mirrorLine){mirrorLineAxis=axis;mirrorLineOffset=mirrorPosition();state()?.scene?.add(mirrorLine.line);}
  }
  if(mirrorLine)mirrorLine.line.visible=on;
}
function toggleMirror(){
  if(!valid())return;
  if(hiddenReferenceFaces.size){message('Retopo · Show all reference faces before changing Mirror');return;}
  const on=mirrorOn(),axis=mirrorAxis(),edit=objectById(manager(),retopoId),activeAxes=axes.filter(a=>edit?.settings?.mirror?.[a]);
  if(!on&&edit&&(!retopoMirrorCompatible(state().mesh)||activeAxes.length||edit.settings?.subd||
    edit.sourceId||edit.arrayRecipe||edit.booleanRecipe||edit.curveProfile||edit.textures||edit.materials||
    edit.colourPaint||edit.roughnessPaint||edit.metalnessPaint||edit.opacityPaint||edit.normalPaint||
    state().mesh.uvs||state().mesh.faceUVs||state().mesh.uvLayers)){
    message(`Retopo · Mirror ${axis.toUpperCase()} needs an unpainted Base patch on one side of ${planeText()}`);return;
  }
  if(!on&&!mirrorLine){
    const ref=objectById(manager(),referenceId);
    mirrorLine=ref?.mesh?createRetopoMirrorLine(ref.mesh,axis,mirrorPosition()):null;
    if(!mirrorLine){message(`Retopo · use a reference with a usable ${planeText()} section`);return;}
    mirrorLineAxis=axis;mirrorLineOffset=mirrorPosition();state()?.scene?.add(mirrorLine.line);
  }
  cancelDrag();clearCorners();
  if(edit){
    const input=mirrorInput(axis);
    if(!input)return;
    input.dataset.mirrorOffset=String(mirrorPosition());
    input.checked=!on;
    input.dispatchEvent(new Event('change',{bubbles:true}));
    manager().saveActive();
  }
  mirrorPending=!on;syncMirrorGuide();
  message(on?`Retopo · Mirror ${axis.toUpperCase()} off · editable half retained`:`Retopo · Mirror ${axis.toUpperCase()} on · draw on one side of the centre line`);
}
function retopoSettings(){return {mirror:Object.fromEntries(axes.map(a=>[a,mirrorOn()&&a===mirrorAxis()?(mirrorPosition()||true):false])),subd:false,subdLevel:1,cage:true};}
function authoringHit(camera,rect,x,y){
  const h=surface?.hit(camera,rect,x,y);
  return mirrorOn()?(mirrorLine?.snap(h,surface,camera,rect,x,y)||h):h;
}
function clearPatch(){
  if(!pendingPatch)return;
  pendingPatch=null;
  applyPatch.hidden=cancelPatch.hidden=true;
  guide.innerHTML='';
}
const brushTool=()=>tool==='relax'||tool==='smooth';
function drawCorners(){
  drawPins();
  if(drag?.hide){
    const ref=objectById(manager(),referenceId),rect=canvas.getBoundingClientRect(),camera=state().camera;
    const polygons=[...drag.hide].map(i=>{
      const f=ref.mesh.faces[i],points=f.map(j=>screenPoint(ref.mesh.vertices[j],rect,camera));
      return points.every(p=>Math.abs(p.z)<=1)?`<polygon points="${points.map(p=>`${p.x-rect.left},${p.y-rect.top}`).join(' ')}" fill="#d763ed" fill-opacity=".42" stroke="#e89af6" stroke-width="1.5"/>`:'';
    });
    const line=drag.lasso?`<polyline data-reference-lasso points="${drag.lasso.map(p=>`${p.x-rect.left},${p.y-rect.top}`).join(' ')}" fill="${drag.closed?'#d763ed':'none'}" fill-opacity=".12" stroke="#e89af6" stroke-width="2" stroke-dasharray="6 3"/>`:'';
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${rect.width} ${rect.height}">${polygons.join('')}${line}</svg>`;return;
  }
  if(drag?.rimPreview){
    const rect=canvas.getBoundingClientRect(),camera=state().camera,{path,mesh}=drag.rimPreview;
    const marks=(reflected=false)=>{const points=path.map(i=>screenPoint(reflected?reflect(mesh.vertices[i]):mesh.vertices[i],rect,camera));return `<polyline points="${points.map(p=>`${p.x-rect.left},${p.y-rect.top}`).join(' ')}" fill="none" stroke="#85e9ff" stroke-width="3"/>${points.map((p,i)=>`<circle data-rim="${path[i]}" cx="${p.x-rect.left}" cy="${p.y-rect.top}" r="5" fill="#85e9ff" stroke="#232e35"/>`).join('')}`;};
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${rect.width} ${rect.height}">${marks()}${mirrorOn()?marks(true):''}</svg>`;return;
  }
  if(pendingPatch||drag?.extension){
    const patch=pendingPatch||drag.extension;
    if(!valid()||state().mesh!==patch.source){if(drag?.extension){drag.extension=null;guide.innerHTML='';}clearPatch();return;}
    const rect=canvas.getBoundingClientRect(),camera=state().camera;
    const {mesh,firstFace,faceIndexes}=patch;
    const points=new Map();
    const faces=faceIndexes?faceIndexes.map(i=>mesh.faces[i]):mesh.faces.slice(firstFace);
    const polygons=[...faces.map(face=>({face,reflected:false})),...(mirrorOn()?faces.map(face=>({face,reflected:true})):[])].map(({face,reflected})=>{
      const projected=face.map(index=>{
        const key=reflected?-index-1:index;
        if(!points.has(key)){const v=mesh.vertices[index];points.set(key,screenPoint(reflected?reflect(v):v,rect,camera));}
        return points.get(key);
      });
      if(projected.some(point=>Math.abs(point.z)>1))return '';
      return `<polygon points="${projected.map(p=>[p.x-rect.left,p.y-rect.top].join(',')).join(' ')}"/>`;
    });
    guide.innerHTML=`<svg width="100%" height="100%" fill="${getRetopoQuadColor()}" fill-opacity=".45" stroke="#252236" stroke-width="2">${polygons.join('')}</svg>`;
    return;
  }
  if(drag?.region){
    const r=canvas.getBoundingClientRect(),camera=state().camera;
    const lines=drag.region.faces.map(i=>{const p=drag.mesh.faces[i].map(v=>screenPoint(drag.mesh.vertices[v],r,camera));return `<polyline points="${[...p,p[0]].map(v=>[v.x-r.left,v.y-r.top].join(',')).join(' ')}"/>`;});
    guide.innerHTML=`<svg width="100%" height="100%" fill="none" stroke="#85e9ff" stroke-width="2" stroke-dasharray="6 4">${lines.join('')}</svg>`;return;
  }
  if(drag?.eraseFaces){
    const rect=canvas.getBoundingClientRect(),camera=state().camera;
    const polygons=[...drag.eraseFaces].map(i=>drag.mesh.faces[i]?.map(index=>screenPoint(drag.mesh.vertices[index],rect,camera))).filter(p=>p?.every(v=>Math.abs(v.z)<=1));
    const mirror=mirrorOn()?[...drag.eraseFaces].map(i=>drag.mesh.faces[i]?.map(index=>screenPoint(reflect(drag.mesh.vertices[index]),rect,camera))).filter(p=>p?.every(v=>Math.abs(v.z)<=1)):[];
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${rect.width} ${rect.height}" fill="#e95762" fill-opacity=".48" stroke="#ffb2b8" stroke-width="2">${[...polygons,...mirror].map(points=>`<polygon points="${points.map(p=>[p.x-rect.left,p.y-rect.top].join(',')).join(' ')}"/>`).join('')}</svg>`;
    return;
  }
  if(drag?.slide){
    const r=drag.area,camera=state().camera;
    const marks=[...drag.weights].map(([i,w])=>{const p=screenPoint(drag.mesh.vertices[i],r,camera);return `<circle data-move="${i}" cx="${p.x-r.left}" cy="${p.y-r.top}" r="${3+4*w}" fill="#85e9ff" opacity="${.35+.65*w}"/>`;});
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${r.width} ${r.height}"><circle cx="${drag.x-r.left}" cy="${drag.y-r.top}" r="${drag.radius}" fill="none" stroke="#85e9ff" stroke-width="2" stroke-dasharray="6 4"/>${marks.join('')}</svg>`;
    return;
  }
  if(drag?.brush&&brushTool()){
    const r=canvas.getBoundingClientRect(),p=drag.brush;
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${r.width} ${r.height}"><circle cx="${p.x-r.left}" cy="${p.y-r.top}" r="48" fill="none" stroke="${tool==='smooth'?'#acd8ff':'#50efc6'}" stroke-width="2" opacity=".7"/></svg>`;
    return;
  }
  if(drag?.stroke&&drag.moved){
    const r=canvas.getBoundingClientRect();
    const xy=quadStrokeGuide(drag.stroke).map(p=>`${p.x-r.left},${p.y-r.top}`);
    guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${r.width} ${r.height}"><polyline points="${xy.join(' ')}" fill="none" stroke="#50efc6" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    return;
  }
  if(!active||!corners.length){guide.innerHTML='';return;}
  if(cornerContext?.mesh!==state()?.mesh||cornerContext?.id!==manager()?.activeId){clearCorners();return;}
  const r=canvas.getBoundingClientRect(),points=corners.map(c=>c.index===null?c.point:state().mesh.vertices[c.index]);
  const projected=points.map(v=>v.clone().project(state().camera));
  if(projected.some(p=>p.z< -1||p.z>1)){guide.innerHTML='';return;}
  const xy=projected.map(p=>[(p.x*.5+.5)*r.width,(-p.y*.5+.5)*r.height]);
  guide.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${r.width} ${r.height}"><polyline points="${xy.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#50efc6" stroke-width="2"/>${xy.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#50efc6" stroke="#102921" stroke-width="2"/><text x="${p[0]+9}" y="${p[1]-8}" fill="#fff" font-size="14">${i+1}</text>`).join('')}</svg>`;
}
function clearCorners(){clearPatch();corners=[];cornerContext=null;panel.querySelector('#retopoFinishFace').hidden=true;guide.innerHTML='';}
function setTool(next){cancelDrag();clearCorners();tool=next;syncVisibilityControls();panel.querySelector('#retopoVertex').setAttribute('aria-pressed',String(tool==='vertex'));panel.querySelector('#retopoQuad').setAttribute('aria-pressed',String(tool==='quad'));panel.querySelector('#retopoTriangle').setAttribute('aria-pressed',String(tool==='triangle'));panel.querySelector('#retopoNgon').setAttribute('aria-pressed',String(tool==='ngon'));panel.querySelector('#retopoRelax').setAttribute('aria-pressed',String(tool==='relax'));panel.querySelector('#retopoSmooth').setAttribute('aria-pressed',String(tool==='smooth'));panel.querySelector('#retopoErase').setAttribute('aria-pressed',String(tool==='erase'));pinButton.setAttribute('aria-pressed',String(tool==='pin'));moveButton.setAttribute('aria-pressed',String(tool==='move'));panel.querySelector('#retopoExtend').setAttribute('aria-pressed',String(tool==='extend'));panel.querySelector('#retopoBridge').setAttribute('aria-pressed',String(tool==='bridge'));panel.querySelector('#retopoTransition').setAttribute('aria-pressed',String(tool==='transition'));panel.querySelector('#retopoTransition5').setAttribute('aria-pressed',String(tool==='transition5'));panel.querySelector('#retopoFillGap').setAttribute('aria-pressed',String(tool==='fillGap'));panel.querySelector('#retopoClone').setAttribute('aria-pressed',String(tool==='clone'));panel.querySelector('#retopoWeld').setAttribute('aria-pressed',String(tool==='weld'));panel.querySelector('#retopoSpaceRim').setAttribute('aria-pressed',String(tool==='spaceRim'));moveOption.hidden=tool!=='move'||picking;render();message(tool==='fillGap'?'Retopo · tap a visible closed even-sided gap · drag its centre · Apply or Cancel':tool==='lassoReference'?'Retopo · draw a closed loop around visible reference face centres · Show all restores them':tool==='hideReference'?'Retopo · Pencil stroke to hide visible reference faces · Show all restores them':tool==='spaceRim'?'Retopo · trace one open rim between vertices · anchors stay fixed':tool==='clone'?'Retopo · drag a visible connected quad patch onto an empty reference area':tool==='weld'?'Retopo · drag one near-matching open edge midpoint onto another · target stays fixed':tool==='transition5'?'Retopo · drag one open edge midpoint to the middle of five facing edges':tool==='transition'?'Retopo · drag one open edge midpoint to the middle of three facing edges':tool==='bridge'?'Retopo · drag from one open edge midpoint to another facing edge · live bridge preview':tool==='extend'?'Retopo · drag from a visible open edge midpoint outward · live quad strip preview':tool==='move'?'Retopo · drag an unpinned vertex · connected falloff, projected to reference':tool==='pin'?'Retopo · tap a visible editable vertex to pin or unpin · pins clear on topology edits, Undo or Done':tool==='erase'?'Retopo · stroke across visible faces · release to erase':tool==='smooth'?'Retopo · brush quads or the outer edge on the reference':tool==='relax'?'Retopo · brush the quads to relax their spacing':tool==='quad'?'Retopo · draw a quad, connect corners or cut across a row':tool==='triangle'?'Retopo · draw a triangle or connect two boundary corners':tool==='ngon'?'Retopo · draw an N-gon or connect two boundary corners':'Retopo · tap surface to place · drag vertices to move');}
function quadCorner(d){
  if(cornerContext&&(cornerContext.mesh!==state().mesh||cornerContext.id!==manager().activeId))clearCorners();
  cornerContext??={mesh:state().mesh,id:manager().activeId};
  if(d.index!==null&&corners.some(c=>c.index===d.index)){message('Retopo · choose a different corner');return;}
  corners.push({index:d.index,point:d.point.clone(),normal:d.normal.clone()});drawCorners();
  if(tool==='ngon'){panel.querySelector('#retopoFinishFace').hidden=corners.length<5;message(`Retopo · ${corners.length} corners · tap Finish face after at least five`);return;}
  const count=tool==='triangle'?3:4;
  if(corners.length<count){message(`Retopo · corner ${corners.length}/${count} · tap the next corner`);return;}
  if(tool==='triangle')commitPolygon(corners);else commitQuad(corners);
}
function validateSurfaceFaces(mesh,firstFace,faceIndexes=null){
  const rect=canvas.getBoundingClientRect(),camera=state().camera,checked=new Map();
  function pointOnReference(index){
    if(checked.has(index))return checked.get(index);
    const vertex=mesh.vertices[index],p=screenPoint(vertex,rect,camera);
    const result=Math.abs(p.z)<=1&&visibleBoundaryVertex(vertex,p,rect,camera)?p:null;
    checked.set(index,result);
    return result;
  }
  for(const face of (faceIndexes?faceIndexes.map(index=>mesh.faces[index]):mesh.faces.slice(firstFace))){
    const points=face.map(pointOnReference);
    if(points.some(point=>!point))return false;
    // Screen y points down. An outward face must turn consistently in the
    // negative direction around the whole polygon, not only at one triangle.
    let curved=false;
    for(let i=0;i<face.length;i++){
      const a=points[i],b=points[(i+1)%face.length],c=points[(i+2)%face.length];
      const turn=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
      if(turn>1e-6)return false;
      if(turn< -1e-6)curved=true;
    }
    if(!curved)return false;
    const corners=face.map(index=>mesh.vertices[index]);
    const center=corners.reduce((sum,vertex)=>sum.add(vertex),corners[0].clone().multiplyScalar(0)).multiplyScalar(1/corners.length);
    const span=Math.max(...corners.map(vertex=>vertex.distanceTo(center)));
    // Reject faces bridging holes or jumping to a different depth layer.
    for(let i=0;i<=face.length;i++){
      const sample=i===face.length?center:corners[i].clone().lerp(corners[(i+1)%face.length],.5);
      const p=screenPoint(sample,rect,camera),hit=surface.hit(camera,rect,p.x,p.y);
      if(!hit||sample.distanceTo(hit.point)>span*.5)return false;
    }
  }
  return true;
}
function commitPolygon(outline,{splitEven=false}={}){
  const before=retopoId?state().mesh:new EditableMesh([],[]),mesh=before.clone(),indices=[];
  for(const corner of outline){
    if(corner.index!==null)indices.push(corner.index);
    else indices.push(mesh.addLooseVertex(corner.point));
  }
  if(new Set(indices).size!==indices.length){clearCorners();return;}
  const shared=mesh.edges().filter(edge=>edge.faces.length&&indices.some((a,i)=>
    (a===edge.a&&indices[(i+1)%indices.length]===edge.b)||(a===edge.b&&indices[(i+1)%indices.length]===edge.a)));
  if(shared.some(edge=>edge.faces.length!==1)){clearCorners();message('Retopo · use an open boundary');return;}
  if(shared.length){
    const edge=shared[0],face=mesh.faces[edge.faces[0]];
    const forward=indices.some((a,i)=>a===edge.a&&indices[(i+1)%indices.length]===edge.b);
    const occupied=face.some((a,i)=>a===(forward?edge.a:edge.b)&&face[(i+1)%face.length]===(forward?edge.b:edge.a));
    if(occupied)indices.reverse();
  }else if(outline[0].normal){
    const a=mesh.vertices[indices[0]],b=mesh.vertices[indices[1]],c=mesh.vertices[indices[2]];
    if(b.clone().sub(a).cross(c.clone().sub(a)).dot(outline[0].normal)<0)indices.reverse();
  }
  if(splitEven&&(indices.length===6||indices.length===8)){
    let best=null;
    for(let rotation=0;rotation<indices.length;rotation++){
      const ring=[...indices.slice(rotation),...indices.slice(0,rotation)],trial=mesh.clone();
      const cells=[];
      for(let i=1;i<ring.length-2;i+=2)cells.push([ring[0],ring[i],ring[i+1],ring[i+2]]);
      for(const cell of cells){trial.faces.push(cell);trial.faceGroups.push(null);}
      if(!validateSurfaceFaces(trial,before.faces.length))continue;
      const rect=canvas.getBoundingClientRect(),camera=state().camera;
      const score=cells.reduce((sum,face)=>{
        const p=face.map(index=>screenPoint(trial.vertices[index],rect,camera));
        const edges=p.map((a,i)=>({x:p[(i+1)%4].x-a.x,y:p[(i+1)%4].y-a.y}));
        return sum+edges.reduce((s,e,i)=>{
          const next=edges[(i+1)%4],scale=Math.hypot(e.x,e.y)*Math.hypot(next.x,next.y);
          return s+Math.abs(e.x*next.x+e.y*next.y)/Math.max(scale,1e-9);
        },0);
      },0);
      if(!best||score<best.score)best={mesh:trial,score};
    }
    if(!best){clearCorners();message('Retopo · no valid quad division on the reference');return;}
    commitQuad(null,{ok:true,mesh:best.mesh});return;
  }
  mesh.faces.push(indices);mesh.faceGroups.push(null);
  if(!validateSurfaceFaces(mesh,before.faces.length)){clearCorners();message('Retopo · could not place a valid face on the reference');return;}
  commitQuad(null,{ok:true,mesh});
}
function commitQuad(outline, result=null, preview=false){
  const before=retopoId?state().mesh.clone():new EditableMesh([],[]);
  result??=buildRetopoQuad(before,outline,outline[0].normal);
  if(!result.ok){clearCorners();message(`Retopo · ${result.reason} · try another outline`);return;}
  if(mirrorOn()&&!retopoMirrorCompatible(result.mesh)){
    clearCorners();message('Retopo · draw up to the centre line, not across it');return;
  }
  if(!result.splitFaces&&!result.deletedEdge&&!validateSurfaceFaces(result.mesh,before.faces.length,result.dissolvedEdge?[result.mergedFaceIndex]:null)){
    clearCorners();message('Retopo · could not place a valid patch on the reference');return;
  }
  if(preview&&previewToggle.checked&&result.mesh.faces.length-before.faces.length>1){
    clearCorners();
    pendingPatch={mesh:result.mesh,firstFace:before.faces.length,source:state().mesh};
    applyPatch.hidden=cancelPatch.hidden=false;
    drawCorners();
    message(`Retopo · ${result.mesh.faces.length-before.faces.length} quads ready to apply`);
    return;
  }
  if(!retopoId){
    const snapshot=globalThis.__boxlabObjectHistory?.capture?.();if(!snapshot){clearCorners();return;}
    clearPins();retopoId=manager().addMesh(result.mesh,'Retopo',{enterObjectMode:false,retopoReferenceId:referenceId,settings:retopoSettings()}).id;
    globalThis.__boxlabObjectHistory.checkpointSnapshot(snapshot,snapshot.objects.find(o=>o.id===snapshot.activeId)?.mesh||new EditableMesh([],[]));
  }else{
    const live=state().mesh;
    clearPins();globalThis.__boxlabHistory.push(before);
    for(const key of ['vertices','faces','faceGroups','creases','looseEdges','looseVertices'])live[key]=result.mesh[key];
  }
  clearCorners();manager().saveActive();syncMirrorGuide();globalThis.__boxlabSelectionBridge?.clear?.();render();const added=result.mesh.faces.length-before.faces.length;message(result.weldedEdges?'Retopo · welded matching boundary edges · Undo available':result.dissolvedEdge?`Retopo · edge dissolved · ${result.mergedSides===3?'Tri':result.mergedSides===4?'quad':'N-gon'} created`:result.deletedEdge?`Retopo · edge deleted · ${result.deletedFaces} face removed`:result.loopGesture?'Retopo · loop added':result.splitFaces?`Retopo · split ${result.splitFaces} ${result.splitFaces===1?'quad':'quads'}`:`Retopo · ${added===1?'quad':added+' quads'} created`);
}
function message(text){if(status)status.textContent=text;}
function render(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));drawPins();}
function consume(e){e.preventDefault();e.stopImmediatePropagation();}
function valid(){
  const m=manager(),ref=objectById(m,referenceId),edit=objectById(m,retopoId);
  return active&&surface&&ref?.visible!==false&&!!ref&&((!retopoId&&m.activeId===entryObjectId)||(m.activeId===retopoId&&!!edit&&!edit.locked&&!edit.sourceId));
}
function release(d){try{canvas.releasePointerCapture(d.pointer);}catch{}if(d.controls)d.controls.enabled=d.enabled;}
function cancelDrag(){
  if(!drag)return;const d=drag;drag=null;
  if(d.index!==null&&manager()?.activeId===d.object&&state()?.mesh===d.mesh)d.mesh.vertices[d.index].copy(d.start);
  if(d.slide)d.slide.dispose();
  if(d.brushed&&manager()?.activeId===d.object&&state()?.mesh===d.mesh)d.mesh.vertices=d.beforeMesh.vertices;
  release(d);drawCorners();render();
}
function showPanel(show){
  panel.hidden=!show;
  if(!show||picking)setFocusedTools(false);focusTools.hidden=picking;
  button.setAttribute('aria-pressed',String(show));
  const app=document.querySelector('#app');
  if(show)app?.classList.add('boxlab-retopo-session');
  else app?.classList.remove('boxlab-retopo-session');
  for(const control of [...toolButtons,previewOption,mirrorButton,axisSelect,planeOption,planeCentre])control.hidden=picking;moveOption.hidden=picking||tool!=='move';syncPinControls();syncVisibilityControls();
}
function chooseSource(){
  if(!canEnter())return;
  if(resumeSaved())return;
  picking=true;
  hint.textContent='Tap the mesh you want to retopologise';
  showPanel(true);
}
function close(){
  if(picking){picking=false;sourceTap=null;showPanel(false);return;}
  if(!active)return;
  cancelDrag();clearCorners();clearPins();hiddenReferenceFaces.clear();referenceMaskMesh=null;active=false;showPanel(false);
  state()?.controls?.removeEventListener?.('change',drawCorners);surface?.dispose();surface=null;mirrorLine?.dispose();mirrorLine=null;mirrorLineAxis=null;mirrorPending=false;syncMirrorGuide();
  globalThis.__boxlabToolSession?.end?.('retopo');
  document.querySelector(`#selectionModes [data-mode="${previousMode}"]`)?.click();
  message('Retopo closed · mesh retained · Undo/Redo available');
}
function canEnter(){
  if(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabUVWorkspace?.active){message('Finish the current workspace before Retopo');return false;}
  const session=globalThis.__boxlabToolSession;
  if(session?.isActive?.()){message('Close the current tool before entering Retopo');return false;}
  return true;
}
function start({fresh=false,reference=null}={}){
  if(active)close();
  if(!canEnter())return false;
  const m=manager();m?.saveActive?.();
  const explicit=reference!==null,activeObject=objectById(m,m?.activeId);
  const requested=explicit?objectById(m,reference):null;
  if(explicit&&(!requested?.mesh?.faces?.length||requested.visible===false)){
    message('Retopo · select a visible reference mesh first');return false;
  }
  const savedId=activeObject?.retopoReferenceId;
  const canResume=activeObject?.kind!=='reference'&&!activeObject?.locked&&!activeObject?.sourceId;
  const legacy=explicit&&requested?.kind==='reference'&&!savedId&&/^Retopo(?: \d+)?$/.test(activeObject?.name||'');
  const sourceId=savedId??(activeObject?.id===retopoId?referenceId:legacy?reference:null);
  let source=!fresh&&canResume&&sourceId&&(!explicit||reference===sourceId)?objectById(m,sourceId):null;
  if(source){
    if(axes.filter(a=>activeObject.settings?.mirror?.[a]).length>1){message('Retopo · finish multiple Mirror axes outside Retopo first');return false;}
    retopoId=activeObject.id;
    if(legacy)activeObject.retopoReferenceId=source.id;
  }else{
    source=explicit?requested:activeObject;
    retopoId=null;
  }
  if(!explicit&&(!source?.mesh?.faces?.length||source.visible===false)){source=m?.objects?.find(o=>o.visible!==false&&o.mesh?.faces?.length);retopoId=null;}
  if(!source?.mesh?.faces?.length){message('Retopo · select a visible reference mesh first');return false;}
  if(source.visible===false){message('Retopo · show the reference object first');return false;}
  try{surface=createRetopoSurface(source.mesh,{hiddenFaces:hiddenReferenceFaces});referenceMaskMesh=source.mesh;}catch(e){message(`Retopo · ${e.message}`);return false;}
  previousMode=globalThis.__boxlabSelectionBridge?.mode?.()||'face';referenceId=source.id;entryObjectId=m.activeId;
  globalThis.__boxlabAddVertex?.stop?.(false);globalThis.__boxlabBuildEdge?.disarm?.();globalThis.__boxlabVertexExtrude?.disarm?.();globalThis.__boxlabDirectVertexBevel?.disarm?.();globalThis.__boxlabVertexSlidePolish?.disarm?.({cancelDrag:true});globalThis.__boxlabTransformArming?.disarm?.();
  document.dispatchEvent(new CustomEvent('boxlab-direct-tool-exclusive',{detail:{tool:'retopo'}}));
  document.querySelector('#selectionModes [data-mode="vertex"]')?.click();
  picking=false;sourceTap=null;clearCorners();mirrorPending=false;chosenOffset=0;active=true;syncMirrorGuide();setTool('quad');
  state().controls?.addEventListener?.('change',drawCorners);showPanel(true);
  hint.textContent=`${source.name} · Draw a quad or connect boundary corners · fingers: navigate`;
  return true;
}
function resumeSaved(){
  const m=manager(),edit=objectById(m,m?.activeId);
  if(!edit?.retopoReferenceId||edit.locked||edit.sourceId)return false;
  return start({reference:edit.retopoReferenceId});
}
function selectReference(id){
  const source=objectById(manager(),id);
  if(!source?.mesh?.faces?.length){message('Retopo · select a visible reference mesh first');return false;}
  if(source.visible===false){message('Retopo · show the reference object first');return false;}
  if(id===referenceId&&valid())return true;
  return start({reference:id});
}
function hit(e){return authoringHit(state().camera,canvas.getBoundingClientRect(),e.clientX,e.clientY);}
function sourceDown(e){
  if(sourceTap){sourceTap.cancelled=true;return;}
  if(e.target!==canvas||e.button!==0||e.isPrimary===false)return;
  sourceTap={pointer:e.pointerId,x:e.clientX,y:e.clientY};
  if(e.pointerType!=='touch')consume(e);
}
function sourceMove(e){
  if(sourceTap?.pointer===e.pointerId&&Math.hypot(e.clientX-sourceTap.x,e.clientY-sourceTap.y)>8)sourceTap.cancelled=true;
}
function sourceUp(e){
  if(sourceTap?.pointer!==e.pointerId)return;
  sourceMove(e);
  const tap=sourceTap;sourceTap=null;
  if(e.pointerType!=='touch')consume(e);
  if(e.type!=='pointerup'||tap.cancelled)return;
  const id=manager()?.pickObject?.(e,{anyMode:true})?.id;
  if(id!=null&&selectReference(id))return;
  if(id==null)message('Retopo · tap a visible mesh');
}
function down(e){
  if(picking){sourceDown(e);return;}
  if(active&&e.pointerType==='touch'&&drag){cancelDrag();return;}
  if(!active||e.target!==canvas||!['pen','mouse'].includes(e.pointerType)||(e.button!==0&&(tool==='quad'||!(e.pressure>0))))return;
  if(!valid()){close();return;}
  if(drag)return;
  consume(e);
  if(pendingPatch)return;
  pinsCurrent(true);
  if(tool==='fillGap'){
    const mesh=state().mesh,area=canvas.getBoundingClientRect(),camera=state().camera;
    if(eraseBlock(mesh)||mesh.faces.length>1024||mesh.looseEdges?.size||mesh.looseVertices?.size||hiddenReferenceFaces.size){message('Retopo · Fill gap needs a visible unmapped Base patch up to 1,024 faces');return;}
    const ring=pickGapRing(mesh,{x:e.clientX,y:e.clientY},area,camera);
    if(!ring){message('Retopo · choose one visible closed 6–16 sided even gap');return;}
    if(ring.length*surface.triangleCount>240000){message('Retopo · use a smaller gap on this reference');return;}
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,ring,valid:true,area,camera,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    gapDab(drag,e);return;
  }
  if(tool==='hideReference'||tool==='lassoReference'){
    if(!canMaskReference()){message('Retopo · Hide ref. needs a Base reference, visible patch, Mirror off and up to 100,000 triangles');return;}
    const area=canvas.getBoundingClientRect(),camera=state().camera;
    drag={pointer:e.pointerId,object:manager().activeId,mesh:state().mesh,index:null,hide:new Set(),valid:true,area,camera,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(tool==='lassoReference'){
      drag.reference=objectById(manager(),referenceId).mesh;
      if(drag.reference.faces.length>20000){drag=null;message('Retopo · lasso needs a reference up to 20,000 faces; use Hide ref. on denser references');return;}
      drag.lasso=[];drag.centres=drag.reference.faces.map((_,id)=>({...screenPoint(drag.reference.faceCenter(id),area,camera),id})).filter(p=>Math.abs(p.z)<=1&&!hiddenReferenceFaces.has(p.id)&&p.x>=area.left&&p.x<=area.right&&p.y>=area.top&&p.y<=area.bottom);
    }
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    if(drag.lasso)lassoReferenceDab(drag,e);else hideReferenceDab(drag,e);return;
  }
  if(tool==='pin'){
    const mesh=state().mesh;
    if(!retopoId||!mesh.vertices.length){message('Retopo · create a patch before pinning');return;}
    if(mesh.faces.length>20000||mesh.vertices.length>24000){message('Retopo · choose a smaller patch for pins');return;}
    const h=hit(e),rect=canvas.getBoundingClientRect(),camera=state().camera;
    const index=nearestRetopoVertex(mesh,camera,rect,e.clientX,e.clientY,h,16,surface);
    if(index===null||!visibleBoundaryVertex(mesh.vertices[index],screenPoint(mesh.vertices[index],rect,camera),rect,camera)){
      message('Retopo · tap a visible vertex on the editable patch');return;
    }
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,pinIndex:index,pinSignature:pinSignature(mesh),valid:true,x:e.clientX,y:e.clientY,moved:false,controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    return;
  }
  if(tool==='spaceRim'){
    const mesh=state().mesh,rect=canvas.getBoundingClientRect(),camera=state().camera;
    if(eraseBlock(mesh)||mesh.faces.length>1024){message('Retopo · Space rim needs an unmapped Base patch up to 1,024 faces');return;}
    const adjacent=boundaryNeighbors(mesh),start=rimAnchor(mesh,adjacent,camera,rect,e.clientX,e.clientY);
    if(start===null){message('Retopo · start at a visible open rim vertex');return;}
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,beforeMesh:mesh.clone(),valid:true,x:e.clientX,y:e.clientY,startRim:start,adjacent,stroke:[{x:e.clientX,y:e.clientY}],area:rect,camera,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    return;
  }
  if(tool==='extend'||tool==='bridge'||tool==='transition'||tool==='transition5'||tool==='weld'){
    const mesh=state().mesh,block=eraseBlock(mesh);
    if(block||mesh.faces.length>1024){message('Retopo · Extend / Bridge needs an unmapped Base patch up to 1,024 faces');return;}
    const rect=canvas.getBoundingClientRect(),camera=state().camera;
    const seed=extensionSeed(mesh,camera,rect,e.clientX,e.clientY,tool==='transition'||tool==='transition5');
    if(!seed){message('Retopo · drag from a visible open quad edge');return;}
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,beforeMesh:mesh.clone(),valid:true,x:e.clientX,y:e.clientY,seed,area:rect,camera,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    return;
  }
  if(tool==='clone'){
    const mesh=state().mesh,rect=canvas.getBoundingClientRect(),camera=state().camera;
    if(eraseBlock(mesh)||mesh.faces.length>1024||hiddenReferenceFaces.size||mesh.looseEdges?.size||mesh.looseVertices?.size){message('Retopo · Clone needs a visible unmapped Base quad patch');return;}
    const project=i=>screenPoint(mesh.vertices[i],rect,camera),visible=i=>visibleBoundaryVertex(mesh.vertices[i],project(i),rect,camera);
    const point={x:e.clientX,y:e.clientY},picks=mesh.faces.map((f,i)=>({f,i})).filter(({f})=>containsPolygonPoint(f.map(project),point)&&f.every(visible));
    const region=picks.length===1?retopoCloneRegion(mesh,picks[0].i):null;
    if(!region||!region.vertices.every(visible)||region.vertices.length*surface.triangleCount>240000||mirrorOn()&&region.vertices.some(i=>onRetopoMirror(mesh.vertices[i]))){message('Retopo · choose a visible isolated quad patch up to 64 faces, clear of the mirror seam');return;}
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,beforeMesh:mesh.clone(),region,valid:true,x:e.clientX,y:e.clientY,area:rect,camera,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;try{canvas.setPointerCapture(e.pointerId);}catch{}drawCorners();return;
  }
  if(tool==='erase'){
    const mesh=state().mesh,block=eraseBlock(mesh);
    if(block){message(block);return;}
    const rect=canvas.getBoundingClientRect(),camera=state().camera;
    const points=mesh.vertices.map(v=>screenPoint(v,rect,camera));
    const polygons=mesh.faces.map((face,id)=>{
      const polygon=face.map(index=>points[index]);
      if(!polygon.every(p=>Math.abs(p.z)<=1))return null;
      const bounds={id,polygon,left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
      for(const p of polygon){bounds.left=Math.min(bounds.left,p.x);bounds.right=Math.max(bounds.right,p.x);bounds.top=Math.min(bounds.top,p.y);bounds.bottom=Math.max(bounds.bottom,p.y);}
      return bounds;
    }).filter(Boolean);
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,beforeMesh:mesh.clone(),valid:true,eraseFaces:new Set(),erasePolygons:polygons,eraseRect:rect,eraseCamera:camera,eraseWorld:[...camera.matrixWorld.elements],eraseProjection:[...camera.projectionMatrix.elements],eraseVisibility:new Map(),controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    eraseDab(drag,e);return;
  }
  if(tool==='move'){
    const mesh=state().mesh,rect=canvas.getBoundingClientRect(),camera=state().camera,h=hit(e);
    if(!retopoId||!h||!mesh.faces.length){message('Retopo · start Move on a visible patch vertex');return;}
    const index=nearestRetopoVertex(mesh,camera,rect,e.clientX,e.clientY,h,16,surface);
    const mirror=mirrorOn(),side=mirror?retopoHalfSide(mesh):0;
    if(index===null||side===null){message('Retopo · choose a visible editable vertex');return;}
    const radius=Math.max(48,Math.min(240,Number(moveRadius.value)||128));
    const seed=mesh.vertices[index],p=seed.clone().project(camera);
    const worldRadius=p.clone().setX(p.x+2*radius/rect.width).unproject(camera).distanceTo(seed);
    const locked=i=>pins.has(i)||mirror&&onRetopoMirror(mesh.vertices[i]);
    const visible=i=>{const v=mesh.vertices[i],q=screenPoint(v,rect,camera);return Math.abs(q.z)<=1&&q.x>=rect.left&&q.x<=rect.left+rect.width&&q.y>=rect.top&&q.y<=rect.top+rect.height&&visibleBoundaryVertex(v,q,rect,camera);};
    const result=retopoMoveWeights(mesh,index,worldRadius,{visible,locked,max:Math.max(0,Math.min(24,Math.floor(240000/surface.triangleCount)))});
    if(result.reason){message('Retopo · '+result.reason);return;}
    const ref=objectById(manager(),referenceId);
    const slide=beginRetopoSurfaceSlide(mesh,ref.mesh,[...result.weights.keys()],camera,rect,{weights:result.weights,sameShell:true,hiddenFaces:hiddenReferenceFaces,accept:(_,next)=>!mirror||side*axisValue(next)>0&&!onRetopoMirror(next)});
    if(slide.reason){message('Retopo · '+slide.reason);return;}
    drag={pointer:e.pointerId,object:manager().activeId,mesh,index:null,beforeMesh:mesh.clone(),valid:true,x:e.clientX,y:e.clientY,slide,weights:result.weights,area:rect,radius,world:[...camera.matrixWorld.elements],projection:[...camera.projectionMatrix.elements],controls:state().controls,enabled:state().controls?.enabled};
    if(drag.controls)drag.controls.enabled=false;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    drawCorners();return;
  }
  const h=hit(e);if(!h&&tool!=='quad'){message('Retopo · point at the reference surface');return;}
  const m=state().mesh,side=mirrorOn()&&retopoId?retopoHalfSide(m):0;
  if(mirrorOn()&&(side===null||side&&h&&side*axisValue(h.point)<0&&!onRetopoMirror(h.point))){
    message('Retopo · draw on the editable side of the centre line');return;
  }
  const index=retopoId&&!brushTool()?nearestRetopoVertex(m,state().camera,canvas.getBoundingClientRect(),e.clientX,e.clientY,h,16,surface):null;
  if(tool==='vertex'&&index!==null&&pins.has(index)){message('Retopo · pinned vertex · unpin before dragging');return;}
  drag={pointer:e.pointerId,object:manager().activeId,mesh:m,index,start:index===null?null:m.vertices[index].clone(),beforeMesh:['quad','triangle','ngon'].includes(tool)?null:m.clone(),point:h?.point,normal:h?.normal,valid:true,x:e.clientX,y:e.clientY,moved:false,before:tool==='vertex'&&!retopoId?globalThis.__boxlabObjectHistory?.capture?.():null,controls:state().controls,enabled:state().controls?.enabled};
  drag.stroke=[{x:e.clientX,y:e.clientY}];
  if(brushTool()&&retopoId)drag.brushTopology=createRetopoBrushTopology(m);
  if(brushTool())brushDab(drag,e,true);
  if(drag.controls)drag.controls.enabled=false;
  try{canvas.setPointerCapture(e.pointerId);}catch{}
}
function move(e){
  if(picking){sourceMove(e);return;}
  if(!drag||e.pointerId!==drag.pointer)return;
  consume(e);if(!valid()||state().mesh!==drag.mesh){cancelDrag();return;}
  if(tool==='fillGap'){gapDab(drag,e);return;}
  if(tool==='hideReference'){hideReferenceDab(drag,e);return;}
  if(tool==='lassoReference'){lassoReferenceDab(drag,e);return;}
  if(tool==='spaceRim'){spaceRimDab(drag,e);return;}
  if(tool==='extend'||tool==='bridge'||tool==='transition'||tool==='transition5'||tool==='weld'){tool==='weld'||tool==='bridge'||tool==='transition'||tool==='transition5'?bridgeDab(drag,e):extendDab(drag,e);return;}
  if(tool==='clone'){cloneDab(drag,e);return;}
  if(tool==='erase'){eraseDab(drag,e);return;}
  if(tool==='move'){moveSlide(drag,e);return;}
  if(tool==='pin'){drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8;return;}
  recordStroke(drag,e);
  if(brushTool()){brushDab(drag,e);return;}
  if(tool!=='vertex'){drawCorners();return;}
  const h=hit(e);drag.valid=!!h;drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5;
  if(!h)return;
  if(mirrorOn()&&drag.index!==null){
    const side=Math.sign(axisValue(drag.start))||retopoHalfSide(drag.beforeMesh);
    if(onRetopoMirror(drag.start)?!onRetopoMirror(h.point):side*axisValue(h.point)<0&&!onRetopoMirror(h.point)){
      drag.valid=false;return;
    }
  }
  drag.point=h.point;
  if(tool==='vertex'&&drag.index!==null){drag.mesh.vertices[drag.index].copy(h.point);render();}
}
function recordStroke(d,e){
  const last=d.stroke.at(-1);
  if(Math.hypot(e.clientX-last.x,e.clientY-last.y)<(d.moved?2:5))return;
  if(d.stroke.length>=256)d.stroke=d.stroke.filter((_,i)=>i%2===0);
  d.stroke.push({x:e.clientX,y:e.clientY});
  d.moved ||= Math.hypot(e.clientX-d.x,e.clientY-d.y)>5;
}
function finishZigzag(d,e){
  if(!retopoId)return false;
  recordStroke(d,e);
  const rect=canvas.getBoundingClientRect(),camera=state().camera,mesh=d.beforeMesh||d.mesh;
  const project=vertex=>screenPoint(vertex,rect,camera);
  const visible=(vertex,point)=>visibleBoundaryVertex(vertex,point,rect,camera);
  const deletion=deleteRetopoZigzag(mesh,d.stroke,project,visible);
  if(!deletion)return false;
  // Vertex or a brush may have moved live vertices during the gesture. Commit
  // the dissolve against the untouched start mesh as a single Undo step.
  if(d.beforeMesh)d.mesh.vertices=d.beforeMesh.vertices.map(vertex=>vertex.clone());
  commitQuad(null,deletion);
  return true;
}
function deleteCrossedFace(point,d){
  const rect=canvas.getBoundingClientRect(),camera=state().camera,mesh=d.beforeMesh||d.mesh;
  if(!surface.hit(camera,rect,point.x,point.y))return false;
  const projected=index=>screenPoint(mesh.vertices[index],rect,camera);
  const faces=mesh.faces.map((face,i)=>({face,i})).filter(({face})=>
    containsPolygonPoint(face.map(projected),point)&&
    face.every(index=>visibleBoundaryVertex(mesh.vertices[index],projected(index),rect,camera)));
  if(faces.length!==1)return false;
  if(d.beforeMesh)d.mesh.vertices=d.beforeMesh.vertices.map(vertex=>vertex.clone());
  const before=d.mesh.clone();clearPins();d.mesh.deleteFace(faces[0].i);d.mesh.compactUnusedVertices();
  const remaining=new Set(d.mesh.edges().map(({a,b})=>d.mesh.edgeKey(a,b)));
  for(const key of d.mesh.creases.keys())if(!remaining.has(key))d.mesh.creases.delete(key);
  globalThis.__boxlabHistory.push(before);clearCorners();manager().saveActive();
  globalThis.__boxlabSelectionBridge?.clear?.();render();message('Retopo · face deleted');return true;
}
function finishCrossGesture(d,e){
  if(!retopoId)return false;
  recordStroke(d,e);
  const crossing=quadStrokeCrossing(d.stroke);
  if(!crossing)return false;
  if(deleteCrossedFace(crossing,d))return true;
  if(tool!=='vertex'&&!brushTool())return false;
  if(d.beforeMesh)d.mesh.vertices=d.beforeMesh.vertices.map(vertex=>vertex.clone());
  clearCorners();render();message('Retopo · choose Quad, Tri or N-gon to fill an open gap');
  return true;
}
function finishStroke(d,e){
  recordStroke(d,e);
  if(!d.moved){if(d.point)quadCorner(d);else message('Retopo · tap the visible reference');return;}
  clearCorners();
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  const mesh=state().mesh,project=vertex=>screenPoint(vertex,rect,camera);
  const snap=point=>authoringHit(camera,rect,point.x,point.y)?.point;
  const visible=(vertex,point)=>visibleBoundaryVertex(vertex,point,rect,camera);
  if(retopoId){
    const crossing=quadStrokeCrossing(d.stroke);
    if(crossing){
      if(!fillCrossedQuad(crossing,rect,camera))message('Retopo · draw the cross inside a quad or a four-edge gap');
      return;
    }
  }
  const outline=quadStrokeCorners(d.stroke);
  // A tall narrow U can end close enough to look closed to the outline fitter.
  // Distinct boundary anchors take priority only for a validated rectangular grid.
  if(outline&&retopoId&&Math.hypot(d.stroke[0].x-d.stroke.at(-1).x,d.stroke[0].y-d.stroke.at(-1).y)>=12&&
    completeOpenStroke(d.stroke,rect,camera,true))return;
  if(!outline){
    if(retopoId){
      const result=cutRetopoStroke(mesh,d.stroke,project,snap,visible);
      if(result){commitQuad(null,result);return;}
    }
    if(retopoId&&completeOpenStroke(d.stroke,rect,camera))return;
    if(retopoId&&straightQuadStroke(d.stroke)){
      const loop=loopRetopoDrag(mesh,d.stroke,project,snap,visible);
      if(loop){commitQuad(null,loop);return;}
    }
    message('Retopo · close the outline or start and end near boundary corners');return;
  }
  const projected=[];
  const snapRadius=Math.min(16,Math.min(...outline.map((p,i)=>Math.hypot(p.x-outline[(i+1)%4].x,p.y-outline[(i+1)%4].y)))*.3);
  const center=outline.reduce((sum,p)=>({x:sum.x+p.x/4,y:sum.y+p.y/4}),{x:0,y:0});
  for(const point of outline){
    let {x,y}=point,pick=authoringHit(camera,rect,x,y);
    const distance=Math.hypot(center.x-x,center.y-y);
    if(!pick&&distance>0){
      const step=Math.min(6,distance*.12)/distance;
      x+=(center.x-x)*step;y+=(center.y-y)*step;
      pick=authoringHit(camera,rect,x,y);
    }
    if(!pick){message('Retopo · a quad corner missed the reference');return;}
    const index=retopoId?nearestRetopoVertex(state().mesh,camera,rect,x,y,pick,snapRadius,surface):null;
    projected.push({...pick,index});
  }
  commitQuad(projected);
}
function finishPolygonStroke(d,e){
  recordStroke(d,e);
  if(!d.moved){if(d.point)quadCorner(d);else message('Retopo · tap the visible reference');return;}
  if(retopoId){
    const crossing=quadStrokeCrossing(d.stroke);
    if(crossing){
      if(!fillCrossedPolygon(crossing))message('Retopo · cross a bounded open face of the selected type');
      return;
    }
    if(straightQuadStroke(d.stroke)&&completeOpenPolygonStroke(d.stroke))return;
  }
  const outline=polygonStrokeCorners(d.stroke,tool);
  if(!outline){message(tool==='triangle'?'Retopo · close a three-sided outline':'Retopo · close an outline with at least five sides');return;}
  clearCorners();
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  const count=outline.length;
  const center=outline.reduce((sum,p)=>({x:sum.x+p.x/count,y:sum.y+p.y/count}),{x:0,y:0});
  const radius=Math.min(16,Math.min(...outline.map((p,i)=>Math.hypot(p.x-outline[(i+1)%count].x,p.y-outline[(i+1)%count].y)))*.3);
  const projected=[];
  for(const point of outline){
    let {x,y}=point,pick=authoringHit(camera,rect,x,y);
    const distance=Math.hypot(center.x-x,center.y-y);
    if(!pick&&distance>0){const step=Math.min(6,distance*.12)/distance;x+=(center.x-x)*step;y+=(center.y-y)*step;pick=authoringHit(camera,rect,x,y);}
    if(!pick){message('Retopo · a face corner missed the reference');return;}
    const index=retopoId?nearestRetopoVertex(state().mesh,camera,rect,x,y,pick,radius,surface):null;
    projected.push({...pick,index});
  }
  commitPolygon(projected,{splitEven:tool==='ngon'});
}
function boundaryNeighbors(mesh){
  const adjacent=new Map();
  for(const {a,b,faces} of mesh.edges()){
    if(faces.length!==1)continue;
    if(!adjacent.has(a))adjacent.set(a,new Set());
    if(!adjacent.has(b))adjacent.set(b,new Set());
    adjacent.get(a).add(b);adjacent.get(b).add(a);
  }
  return adjacent;
}
function boundaryPaths(adjacent,start,end,maxEdges){
  const paths=[],pending=[[start]];
  let budget=Math.max(256,adjacent.size*4);
  while(pending.length&&--budget>=0){
    const path=pending.pop(),tip=path.at(-1);
    if(tip===end&&path.length>1){paths.push(path);continue;}
    if(path.length>maxEdges)continue;
    for(const next of adjacent.get(tip)||[]){
      if(!path.includes(next))pending.push([...path,next]);
    }
  }
  return budget<0?[]:paths;
}
function rimAnchor(mesh,adjacent,camera,rect,x,y){
  const hit=surface.hit(camera,rect,x,y),index=nearestRetopoVertex(mesh,camera,rect,x,y,hit,16,surface);
  return index!==null&&adjacent.get(index)?.size===2?index:null;
}
function pathDistance(point,path){
  let best=Infinity;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
    if(!l)continue;const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l));
    best=Math.min(best,Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy));
  }return best;
}
function spaceRimDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||d.world.some((v,i)=>v!==camera.matrixWorld.elements[i])||d.projection.some((v,i)=>v!==camera.projectionMatrix.elements[i])||['left','top','width','height'].some(k=>rect[k]!==d.area[k])){cancelDrag();return false;}
  recordStroke(d,e);d.rimPreview=null;
  const end=rimAnchor(d.mesh,d.adjacent,camera,rect,e.clientX,e.clientY);
  if(end===null||end===d.startRim||!d.moved){drawCorners();return true;}
  const paths=boundaryPaths(d.adjacent,d.startRim,end,16).filter(path=>path.length>=3&&path.every(i=>d.adjacent.get(i)?.size===2));
  const candidates=paths.filter(path=>{
    const points=path.map(i=>screenPoint(d.mesh.vertices[i],rect,camera));
    return points.every((p,j)=>Math.abs(p.z)<=1&&visibleBoundaryVertex(d.mesh.vertices[path[j]],p,rect,camera)&&pathDistance(p,d.stroke)<=16)&&d.stroke.every(p=>pathDistance(p,points)<=16);
  });
  if(candidates.length!==1){drawCorners();message('Retopo · trace one connected unbranched rim');return true;}
  const path=candidates[0];
  if((path.length+32)*surface.triangleCount>1250000){drawCorners();message('Retopo · use a shorter rim on this reference');return true;}
  const mirror=mirrorOn(),side=mirror?retopoHalfSide(d.mesh):0;
  const pick=v=>{const p=screenPoint(v,rect,camera);return Math.abs(p.z)<=1?surface.hit(camera,rect,p.x,p.y,true):null;};
  const result=spaceRetopoRim(d.mesh,path,{
    locked:i=>pins.has(i)||mirror&&onRetopoMirror(d.mesh.vertices[i]),
    reference:v=>{const h=pick(v);return h&&h.point.distanceTo(v)<=Math.max(.00001,h.distance*.00001)?h:null;},
    project:v=>{const h=pick(v);return h&&(!mirror||side*axisValue(h.point)>0&&!onRetopoMirror(h.point))?h:null;},
    valid:(mesh,faces)=>(!mirror||retopoMirrorCompatible(mesh))&&validateSurfaceFaces(mesh,0,faces)
  });
  if(result){d.rimPreview={...result,path};message(`Retopo · ${result.changed.size} rim vertices spaced · lift to apply`);}
  else message('Retopo · rim spacing unchanged or unsafe');
  drawCorners();return true;
}
// A bounded internal gap has one consistently wound boundary, unlike an
// exterior rim. Use the real native edges and existing quad/project validators.
// No topology is changed until the user accepts the private, projected fan.
function pickGapRing(mesh,point,rect,camera){
  const outgoing=new Map(),incoming=new Map(),project=i=>screenPoint(mesh.vertices[i],rect,camera);
  for(const edge of mesh.edges()){
    if(edge.faces.length!==1)continue;
    const face=mesh.faces[edge.faces[0]],a=face.some((v,i)=>v===edge.a&&face[(i+1)%face.length]===edge.b)?edge.b:edge.a,b=a===edge.a?edge.b:edge.a;
    if(!outgoing.has(a))outgoing.set(a,[]);outgoing.get(a).push(b);
    incoming.set(b,(incoming.get(b)||0)+1);
  }
  const seen=new Set(),rings=[];
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  function intersects(a,b,c,d){
    if(Math.max(a.x,b.x)<Math.min(c.x,d.x)-1e-6||Math.max(c.x,d.x)<Math.min(a.x,b.x)-1e-6||Math.max(a.y,b.y)<Math.min(c.y,d.y)-1e-6||Math.max(c.y,d.y)<Math.min(a.y,b.y)-1e-6)return false;
    return cross(a,b,c)*cross(a,b,d)<=1e-6&&cross(c,d,a)*cross(c,d,b)<=1e-6;
  }
  // Reject a projected face covering the tap (including disconnected islands).
  if(mesh.faces.some(face=>containsPolygonPoint(face.map(project),point)))return null;
  for(const start of outgoing.keys()){
    if(seen.has(start))continue;
    let ring=[],v=start;
    while(!seen.has(v)&&outgoing.get(v)?.length===1&&incoming.get(v)===1){
      seen.add(v);ring.push(v);v=outgoing.get(v)[0];
    }
    if(v!==start||ring.length<6||ring.length>16||ring.length%2)continue;
    const points=ring.map(project),area=points.reduce((sum,p,i)=>sum+p.x*points[(i+1)%points.length].y-p.y*points[(i+1)%points.length].x,0);
    if(area>=-1||!containsPolygonPoint(points,point)||!ring.every((index,i)=>Math.abs(points[i].z)<=1&&visibleBoundaryVertex(mesh.vertices[index],points[i],rect,camera)))continue;
    // Reject self-crossings and any unrelated projected edge touching the gap.
    const next=i=>(i+1)%ring.length;
    if(points.some((p,i)=>points.some((q,j)=>i<j&&j!==next(i)&&i!==next(j)&&intersects(p,points[next(i)],q,points[next(j)]))))continue;
    const ringSet=new Set(ring);
    if(mesh.vertices.some((_,i)=>!ringSet.has(i)&&containsPolygonPoint(points,project(i))))continue;
    if(mesh.edges().some(edge=>points.some((p,i)=>{
      const a=ring[i],b=ring[next(i)];
      return ![a,b].includes(edge.a)&&![a,b].includes(edge.b)&&intersects(p,points[next(i)],project(edge.a),project(edge.b));
    })))continue;
    rings.push(ring);
  }
  return rings.length===1?rings[0]:null;
}
function gapDab(d,e){
  const camera=state().camera,rect=canvas.getBoundingClientRect();
  if(camera!==d.camera||d.world.some((v,i)=>v!==camera.matrixWorld.elements[i])||d.projection.some((v,i)=>v!==camera.projectionMatrix.elements[i])||['left','top','width','height'].some(k=>rect[k]!==d.area[k])){cancelDrag();return false;}
  d.extension=null;
  const point={x:e.clientX,y:e.clientY},ring=d.ring,points=ring.map(i=>screenPoint(d.mesh.vertices[i],rect,camera)),hit=authoringHit(camera,rect,point.x,point.y);
  if(!hit||!containsPolygonPoint(points,point)||mirrorOn()&&(onRetopoMirror(hit.point)||retopoHalfSide(d.mesh)*axisValue(hit.point)<=0)){drawCorners();return true;}
  // Two alternating quad flows are possible. Prefer the best worst corner and
  // edge balance; the artist can drag the projected centre to improve either.
  let best=null;
  for(let phase=0;phase<2;phase++){
    const candidate=d.mesh.clone(),center=candidate.addLooseVertex(hit.point);
    let score=1,ok=true;
    for(let i=0;i<ring.length;i+=2){
      const ids=[ring[(phase+i)%ring.length],ring[(phase+i+1)%ring.length],ring[(phase+i+2)%ring.length],center];
      const result=buildRetopoQuad(candidate,ids.map(index=>({index})),hit.normal,{privateCandidate:true});
      if(!result.ok){ok=false;break;}
      const face=candidate.faces.at(-1),edges=face.map((v,k)=>candidate.vertices[face[(k+1)%4]].clone().sub(candidate.vertices[v])),lengths=edges.map(v=>v.length());
      const balance=Math.min(...lengths)/Math.max(...lengths);
      const angle=Math.min(...edges.map((v,k)=>1-Math.abs(v.dot(edges[(k+1)%4])/(lengths[k]*lengths[(k+1)%4]))));
      const q=Math.min(balance,angle);
      if(!Number.isFinite(q)||q<.035){ok=false;break;}
      score=Math.min(score,q);
    }
    if(ok&&(!mirrorOn()||retopoMirrorCompatible(candidate))&&quadTopologyAudit(candidate).ok&&validateSurfaceFaces(candidate,d.mesh.faces.length)&&(!best||score>best.score))best={mesh:candidate,firstFace:d.mesh.faces.length,source:d.mesh,score};
  }
  d.extension=best;
  drawCorners();
  message(best?'Retopo · '+ring.length/2+' projected quads · adjust junction, lift to review':'Retopo · move the junction inside the gap for safe quads');
  return true;
}
function closeQuadGap(mesh,adjacent,start,end){
  const paths=boundaryPaths(adjacent,end.index,start.index,3);
  const candidates=paths.filter(path=>path.length===4).map(path=>[
    start,end,...path.slice(1,-1).map(index=>({index}))
  ]).map(outline=>({outline,result:buildRetopoQuad(mesh,outline,start.normal)})).filter(item=>item.result.ok);
  if(candidates.length!==1)return false;
  commitQuad(candidates[0].outline,candidates[0].result);
  return true;
}
function screenPoint(vertex,rect,camera){
  const p=vertex.clone().project(camera);
  return {x:rect.left+(p.x*.5+.5)*rect.width,y:rect.top+(-p.y*.5+.5)*rect.height,z:p.z};
}
function containsQuadPoint(points,point){
  if(points.some(p=>Math.abs(p.z)>1))return false;
  const signs=points.map((p,i)=>{
    const q=points[(i+1)%4];
    return (q.x-p.x)*(point.y-p.y)-(q.y-p.y)*(point.x-p.x);
  });
  return signs.every(s=>s>0)||signs.every(s=>s<0);
}
function visibleBoundaryVertex(vertex,point,rect,camera){
  const front=surface.hit(camera,rect,point.x,point.y);
  return front&&front.point.distanceTo(vertex)<=Math.max(.00001,front.distance*.00001);
}
function containsPolygonPoint(points,point){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
// Direct erase uses the same visible-reference rule and existing face
// deletion/compaction owners as the X gesture. Only a private face selection
// is accumulated during a stroke, so finger navigation or cancellation is safe.
function eraseBlock(mesh){
  const edit=objectById(manager(),retopoId);
  if(!edit||edit.locked||edit.visible===false||edit.kind==='reference'||!mesh?.faces.length)return 'Retopo · create a patch before erasing';
  if(mesh.faces.length>20000)return 'Retopo · direct Erase supports up to 20,000 editable faces';
  if(edit.sourceId||edit.arrayRecipe||edit.booleanRecipe||edit.curveProfile||edit.glbPassthrough||
    edit.textures||edit.materials||edit.colourPaint||edit.roughnessPaint||edit.metalnessPaint||
    edit.opacityPaint||edit.normalPaint||mesh.uvs||mesh.faceUVs||mesh.uvLayers||mesh.materialSlots)
    return 'Retopo · Erase needs an unmapped, unpainted Base patch';
  if(edit.settings?.subd||axes.filter(a=>edit.settings?.mirror?.[a]).length>1||
    edit.settings?.meshSmooth||edit.settings?.meshRelax)return 'Retopo · finish other live modifiers before Erase';
  return '';
}
function eraseDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.eraseCamera||!camera.matrixWorld.elements.every((n,i)=>n===d.eraseWorld[i])||
    !camera.projectionMatrix.elements.every((n,i)=>n===d.eraseProjection[i])||rect.left!==d.eraseRect.left||rect.top!==d.eraseRect.top||
    rect.width!==d.eraseRect.width||rect.height!==d.eraseRect.height){cancelDrag();return false;}
  const next={x:e.clientX,y:e.clientY},previous=d.eraseLast||next;
  d.eraseLast=next;
  const length=Math.hypot(next.x-previous.x,next.y-previous.y);
  // Include intermediate samples so a quick drag does not jump over faces.
  // A large off-canvas jump must not erase a chord through the model.
  const count=Math.min(128,Math.max(1,Math.ceil(length/4)));
  if(length>512||next.x<rect.left||next.x>rect.left+rect.width||
    next.y<rect.top||next.y>rect.top+rect.height){d.eraseLast=null;return true;}
  let changed=false;
  for(let j=1;j<=count;j++){
    const point={x:previous.x+(next.x-previous.x)*j/count,y:previous.y+(next.y-previous.y)*j/count};
    const candidates=d.erasePolygons.filter(p=>point.x>=p.left&&point.x<=p.right&&point.y>=p.top&&point.y<=p.bottom&&containsPolygonPoint(p.polygon,point)).filter(p=>{
      if(!d.eraseVisibility.has(p.id))d.eraseVisibility.set(p.id,d.mesh.faces[p.id].every((index,k)=>visibleBoundaryVertex(d.mesh.vertices[index],p.polygon[k],rect,camera)));
      return d.eraseVisibility.get(p.id);
    });
    if(candidates.length!==1||d.eraseFaces.has(candidates[0].id)||!surface.hit(camera,rect,point.x,point.y))continue;
    d.eraseFaces.add(candidates[0].id);changed=true;
  }
  if(changed||!length){drawCorners();message(d.eraseFaces.size?`Retopo · ${d.eraseFaces.size} face${d.eraseFaces.size===1?'':'s'} ready to erase`:'Retopo · stroke over visible faces');}
  return true;
}
function finishErase(d){
  const mesh=d.mesh,before=d.beforeMesh,block=eraseBlock(mesh);
  if(block){clearCorners();message(block);return;}
  if(!d.eraseFaces.size){clearCorners();message('Retopo · no visible faces crossed');return;}
  // The preview refers to indices of the untouched start mesh. Refuse if a
  // separate edit changed that mesh rather than applying stale face indices.
  if(mesh.faces.length!==before.faces.length||mesh.vertices.length!==before.vertices.length||
    !mesh.faces.every((face,i)=>face.length===before.faces[i].length&&face.every((v,j)=>v===before.faces[i][j]))||
    !mesh.vertices.every((v,i)=>v.equals(before.vertices[i]))){clearCorners();message('Retopo · patch changed · redraw Erase');return;}
  const result=mesh.clone();
  for(const i of [...d.eraseFaces].sort((a,b)=>b-a))result.deleteFace(i);
  result.compactUnusedVertices();
  const remaining=new Set(result.edges().map(({a,b})=>result.edgeKey(a,b)));
  for(const key of result.creases.keys())if(!remaining.has(key))result.creases.delete(key);
  clearPins();globalThis.__boxlabHistory.push(before);
  for(const key of ['vertices','faces','faceGroups','creases','looseEdges','looseVertices'])mesh[key]=result[key];
  clearCorners();manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();
  message(`Retopo · ${d.eraseFaces.size} face${d.eraseFaces.size===1?'':'s'} erased · Undo available`);
}
function fillCrossedPolygon(point){
  const mesh=state().mesh,rect=canvas.getBoundingClientRect(),camera=state().camera;
  const hit=surface.hit(camera,rect,point.x,point.y);
  if(!hit)return false;
  const projected=index=>screenPoint(mesh.vertices[index],rect,camera);
  const occupied=mesh.faces.map((face,i)=>({face,i})).filter(({face})=>
    containsPolygonPoint(face.map(projected),point)&&face.every(index=>visibleBoundaryVertex(mesh.vertices[index],projected(index),rect,camera)));
  if(occupied.length){
    if(occupied.length!==1||!(tool==='triangle'?occupied[0].face.length===3:occupied[0].face.length>=5))return false;
    const before=mesh.clone();clearPins();mesh.deleteFace(occupied[0].i);mesh.compactUnusedVertices();
    globalThis.__boxlabHistory.push(before);manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();
    message('Retopo · face deleted');return true;
  }
  const adjacent=boundaryNeighbors(mesh),candidates=[],seen=new Set();
  // A hole can touch other patches at a corner. Walk boundary cycles rather
  // than demanding a disconnected, degree-two boundary component.
  const starts=[...adjacent.keys()].filter(i=>visibleBoundaryVertex(mesh.vertices[i],projected(i),rect,camera))
    .sort((a,b)=>Math.hypot(projected(a).x-point.x,projected(a).y-point.y)-Math.hypot(projected(b).x-point.x,projected(b).y-point.y)).slice(0,6);
  let budget=12000;
  for(const start of starts){
    const pending=[[start]];
    while(pending.length&&budget-->0){
      const path=pending.pop(),tip=path.at(-1);
      if(path.length>64)continue;
      for(const next of adjacent.get(tip)||[]){
        if(next===start){
          if(path.length>=3){
            const key=[...path].sort((a,b)=>a-b).join(':');
            if(!seen.has(key)){seen.add(key);consider(path);}
          }
        }else if(!path.includes(next)&&path.length<64)pending.push([...path,next]);
      }
    }
    if(budget<=0)break;
  }
  function consider(cycle){
    const expected=tool==='triangle'?cycle.length===3:cycle.length>=5&&cycle.length<=8;
    if(!expected||!containsPolygonPoint(cycle.map(projected),point))return;
    if(!cycle.every(index=>visibleBoundaryVertex(mesh.vertices[index],projected(index),rect,camera)))return;
    const points=cycle.map(projected);
    const turns=points.map((a,i)=>{const b=points[(i+1)%points.length],c=points[(i+2)%points.length];return(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);});
    if(!turns.every(t=>t>1e-6)&&!turns.every(t=>t< -1e-6))return;
    if(mesh.faces.some(face=>{
      const vertices=face.map(projected),center=vertices.reduce((p,v)=>({x:p.x+v.x/vertices.length,y:p.y+v.y/vertices.length}),{x:0,y:0});
      return containsPolygonPoint(points,center);
    }))return;
    const area=Math.abs(points.reduce((sum,p,i)=>sum+p.x*points[(i+1)%points.length].y-p.y*points[(i+1)%points.length].x,0));
    candidates.push({cycle,area});
  }
  candidates.sort((a,b)=>a.area-b.area);
  if(!candidates.length||(candidates.length>1&&candidates[1].area<candidates[0].area*1.2))return false;
  commitPolygon(candidates[0].cycle.map(index=>({index,normal:hit.normal})),{splitEven:true});
  return true;
}
function completeOpenPolygonStroke(stroke){
  const mesh=state().mesh,rect=canvas.getBoundingClientRect(),camera=state().camera;
  const first=stroke[0],last=stroke.at(-1),length=Math.hypot(last.x-first.x,last.y-first.y);
  const radius=Math.min(32,Math.max(14,length*.35));
  function anchor(point){
    const pick=authoringHit(camera,rect,point.x,point.y);
    const index=pick?nearestRetopoVertex(mesh,camera,rect,point.x,point.y,pick,radius,surface):null;
    return index===null?null:{index,normal:pick.normal};
  }
  const start=anchor(first),end=anchor(last);
  if(!start||!end||start.index===end.index)return false;
  const adjacent=boundaryNeighbors(mesh);
  if(!adjacent.has(start.index)||!adjacent.has(end.index))return false;
  const paths=boundaryPaths(adjacent,start.index,end.index,Math.min(64,adjacent.size));
  const candidates=[];
  for(const path of paths){
    if(!(tool==='triangle'?path.length===3:path.length>=5)||path.length>64)continue;
    // The drawn segment is the only missing side; do not duplicate an edge.
    if(adjacent.get(start.index).has(end.index))continue;
    const projected=path.map(index=>screenPoint(mesh.vertices[index],rect,camera));
    if(projected.some((point,i)=>!visibleBoundaryVertex(mesh.vertices[path[i]],point,rect,camera)))continue;
    const center=projected.reduce((sum,p)=>({x:sum.x+p.x/path.length,y:sum.y+p.y/path.length}),{x:0,y:0});
    if(mesh.faces.some(face=>containsPolygonPoint(face.map(index=>screenPoint(mesh.vertices[index],rect,camera)),center)))continue;
    const turns=projected.map((p,i)=>{
      const b=projected[(i+1)%path.length],c=projected[(i+2)%path.length];
      return(b.x-p.x)*(c.y-b.y)-(b.y-p.y)*(c.x-b.x);
    });
    if(!turns.every(t=>t>1e-6)&&!turns.every(t=>t< -1e-6))continue;
    const area=Math.abs(projected.reduce((sum,p,i)=>sum+p.x*projected[(i+1)%path.length].y-p.y*projected[(i+1)%path.length].x,0));
    candidates.push({path,area});
  }
  candidates.sort((a,b)=>a.area-b.area);
  if(!candidates.length||(candidates.length>1&&candidates[1].area<candidates[0].area*1.2))return false;
  commitPolygon(candidates[0].path.map(index=>({index,normal:start.normal})),{splitEven:tool==='ngon'});
  return true;
}
function fillCrossedQuad(point,rect,camera){
  const mesh=state().mesh,adjacent=boundaryNeighbors(mesh),hit=surface.hit(camera,rect,point.x,point.y);
  if(!hit)return false;
  const selected=[];
  for(let i=0;i<mesh.faces.length;i++){
    const face=mesh.faces[i];
    if(face.length!==4)continue;
    const points=face.map(index=>screenPoint(mesh.vertices[index],rect,camera));
    if(!containsQuadPoint(points,point))continue;
    const winding=points.reduce((sum,p,j)=>{
      const q=points[(j+1)%4];return sum+p.x*q.y-p.y*q.x;
    },0);
    if(winding>=0||!face.every((index,j)=>visibleBoundaryVertex(mesh.vertices[index],points[j],rect,camera)))continue;
    selected.push(i);
  }
  if(selected.length>1)return false;
  if(selected.length){
    const before=mesh.clone();
    clearPins();mesh.deleteFace(selected[0]);
    mesh.compactUnusedVertices();
    globalThis.__boxlabHistory.push(before);
    manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();
    message('Retopo · quad deleted');
    return true;
  }
  const candidates=[];
  const projected=new Map([...adjacent.keys()].map(index=>[index,screenPoint(mesh.vertices[index],rect,camera)]));
  for(const [a,neighbors] of adjacent){
    for(const b of neighbors){
      if(b<=a)continue;
      for(const path of boundaryPaths(adjacent,b,a,3)){
        if(path.length!==4||path.slice(1,-1).some(index=>index<a)||b>path[2])continue;
        const polygon=[a,...path.slice(0,-1)];
        const points=polygon.map(index=>projected.get(index));
        if(!containsQuadPoint(points,point)||!polygon.every((index,j)=>visibleBoundaryVertex(mesh.vertices[index],points[j],rect,camera)))continue;
        const outline=polygon.map(index=>({index}));
        const result=buildRetopoQuad(mesh,outline,hit.normal);
        if(result.ok)candidates.push({outline,result});
        if(candidates.length>1)return false;
      }
    }
  }
  if(!candidates.length)return false;
  commitQuad(candidates[0].outline,candidates[0].result);
  return true;
}
function boundaryFractions(mesh,path){
  const lengths=[0];
  for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+mesh.vertices[path[i-1]].distanceTo(mesh.vertices[path[i]]));
  return lengths.map(length=>length/lengths.at(-1));
}
function straightRail(a,b,fractions){
  return fractions.map(t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}));
}
function balancedFractions(mesh,path){
  return boundaryFractions(mesh,path).map((fraction,i)=>(fraction+i/(path.length-1))*.5);
}
function buildStrokeGrid(mesh,bottom,right,left,top,rect,camera,normal,drawnRight=null,qualityOnly=false,projectSample=null){
  const project=index=>screenPoint(mesh.vertices[index],rect,camera);
  const bottomPoints=bottom.map(project),rightPoints=right?.map(project)||drawnRight;
  const u=balancedFractions(mesh,bottom);
  const v=right?balancedFractions(mesh,right):left.map((_,i)=>i/(left.length-1));
  const blend=(a,b,t,key)=>a[key]+(b[key]-a[key])*t;
  const grid=[];
  for(let j=0;j<v.length;j++){
    const row=[];
    for(let i=0;i<u.length;i++){
      let index=j===0?bottom[i]:i===u.length-1&&right?right[j]:null;
      if(index!==null){row.push({index});continue;}
      const coords={};
      for(const key of ['x','y']){
        const base=blend(bottomPoints[0],bottomPoints.at(-1),u[i],key);
        const far=blend(top[0],top.at(-1),u[i],key);
        coords[key]=blend(bottomPoints[i],top[i],v[j],key)+blend(left[j],rightPoints[j],u[i],key)
          -(base+(far-base)*v[j]);
      }
      const hit=projectSample?projectSample(coords,i,j):authoringHit(camera,rect,coords.x,coords.y);
      if(!hit)return null;
      row.push({index:null,point:hit.point});
    }
    grid.push(row);
  }
  let quality=1;
  const point=corner=>corner.index===null?corner.point:mesh.vertices[corner.index];
  for(let j=0;j<v.length-1;j++){
    for(let i=0;i<u.length-1;i++){
      const cell=[grid[j][i],grid[j+1][i],grid[j+1][i+1],grid[j][i+1]].map(point);
      const edges=cell.map((vertex,k)=>cell[(k+1)%4].clone().sub(vertex));
      const lengths=edges.map(edge=>edge.length());
      for(let k=0;k<4;k++){
        const next=(k+1)%4,opposite=(k+2)%4;
        const angle=Math.abs(edges[k].dot(edges[next])/(lengths[k]*lengths[next]));
        const balance=Math.min(lengths[k],lengths[opposite])/Math.max(lengths[k],lengths[opposite]);
        if(!Number.isFinite(angle)||angle>.6||balance<.55)return null;
        quality=Math.min(quality,(1-angle)*balance);
      }
    }
  }
  if(qualityOnly)return quality;
  const output=mesh.clone();
  for(let j=0;j<v.length-1;j++){
    for(let i=0;i<u.length-1;i++){
      const outline=[grid[j][i],grid[j+1][i],grid[j+1][i+1],grid[j][i+1]];
      let index=output.vertices.length;
      const result=buildRetopoQuad(output,outline,normal,{privateCandidate:true});
      if(!result.ok)return null;
      for(const corner of outline)if(corner.index===null)corner.index=index++;
    }
  }
  return output;
}
// Direct edge extension shares the private projected grid and native quad
// transaction. No guessing of a hidden rail or welding across another patch.
function transitionSeedDistance(p,q,x,y){
  const dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);
  const along=((x-(p.x+q.x)/2)*dx+(y-(p.y+q.y)/2)*dy)/l;
  const across=(-(x-(p.x+q.x)/2)*dy+(y-(p.y+q.y)/2)*dx)/l;
  // A wide rectangular capture strip follows the visible edge. Extend almost
  // to its ends instead of requiring a tiny midpoint circle; do not cross into
  // the neighbouring rim edge. Physical topology thresholds remain unchanged.
  return Math.abs(along)>l*.49||Math.abs(across)>Math.min(30,Math.max(18,l*.65));
}
function extensionSeed(mesh,camera,rect,x,y,grace=false){
  const seeds=[];
  for(const {a,b,faces} of mesh.edges()){
    if(faces.length!==1||mesh.faces[faces[0]].length!==4)continue;
    const p=screenPoint(mesh.vertices[a],rect,camera),q=screenPoint(mesh.vertices[b],rect,camera);
    if(Math.abs(p.z)>1||Math.abs(q.z)>1)continue;
    const l=Math.hypot(p.x-q.x,p.y-q.y);if(l<12)continue;
    const distance=Math.hypot(x-(p.x+q.x)/2,y-(p.y+q.y)/2);
    if((grace?transitionSeedDistance(p,q,x,y):distance>Math.min(18,l*.35))||!visibleBoundaryVertex(mesh.vertices[a],p,rect,camera)||!visibleBoundaryVertex(mesh.vertices[b],q,rect,camera))continue;
    const owner=mesh.faces[faces[0]],center=screenPoint(mesh.faceCenter(faces[0]),rect,camera);
    const nx=-(q.y-p.y)/l,ny=(q.x-p.x)/l;
    const inside=(center.x-p.x)*nx+(center.y-p.y)*ny;
    if(Math.abs(inside)<4)continue;
    const h=surface.hit(camera,rect,(p.x+q.x)/2,(p.y+q.y)/2);
    if(!h)continue;
    const sign=inside>0?-1:1;
    seeds.push({a,b,p,q,nx:nx*sign,ny:ny*sign,size:Math.max(12,Math.abs(inside)*2),normal:h.normal,distance,owner});
  }
  seeds.sort((a,b)=>a.distance-b.distance);
  return seeds.length&&(!seeds[1]||seeds[1].distance-seeds[0].distance>3)?seeds[0]:null;
}
function stripOverlaps(mesh,output,rect,camera,faceIndexes=null){
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const interior=(points,p)=>containsPolygonPoint(points,p)&&points.every((v,i)=>Math.abs(cross(v,points[(i+1)%points.length],p))>1e-6);
  const touches=(p,a,b)=>{
    const l=Math.hypot(b.x-a.x,b.y-a.y);
    return l>1e-6&&Math.abs(cross(a,b,p))/l<.15&&
      (p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y)>=-1e-6&&
      (p.x-b.x)*(a.x-b.x)+(p.y-b.y)*(a.y-b.y)>=-1e-6;
  };
  const projected=mesh.vertices.map(v=>screenPoint(v,rect,camera)),seen=new Map();
  const visible=mesh.faces.map((face,id)=>({id,points:face.map(i=>projected[i])})).filter(({points,id})=>points.every((p,j)=>{
    const index=mesh.faces[id][j];
    if(!seen.has(index))seen.set(index,Math.abs(p.z)<=1&&visibleBoundaryVertex(mesh.vertices[index],p,rect,camera));
    return seen.get(index);
  }));
  for(const id of (faceIndexes??Array.from({length:output.faces.length-mesh.faces.length},(_,i)=>i+mesh.faces.length))){
    const face=output.faces[id];
    const points=face.map(i=>screenPoint(output.vertices[i],rect,camera));
    const center=points.reduce((p,q)=>({x:p.x+q.x/4,y:p.y+q.y/4}),{x:0,y:0});
    for(const {id:oldID,points:old} of visible){
      if(faceIndexes&&oldID===id)continue;
      if(interior(old,center)||points.some(p=>interior(old,p))||old.some(p=>interior(points,p)))return true;
      if(points.some((p,k)=>face[k]>=mesh.vertices.length&&old.some((a,j)=>touches(p,a,old[(j+1)%old.length]))))return true;
      if(old.some(p=>!points.some((q,k)=>face[k]<mesh.vertices.length&&Math.hypot(q.x-p.x,q.y-p.y)<1e-6)&&points.some((a,j)=>touches(p,a,points[(j+1)%points.length]))))return true;
      for(let i=0;i<points.length;i++)for(let j=0;j<old.length;j++){
        const a=points[i],b=points[(i+1)%points.length],c=old[j],d=old[(j+1)%old.length];
        if(cross(a,b,c)*cross(a,b,d)<-1e-7&&cross(c,d,a)*cross(c,d,b)<-1e-7)return true;
      }
    }
    // Do not create coincident unwelded vertices at another patch.
    for(const i of face)if(i>=mesh.vertices.length&&mesh.vertices.some(v=>v.distanceToSquared(output.vertices[i])<1e-12))return true;
  }
  return false;
}
function cloneDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||!camera.matrixWorld.elements.every((n,i)=>n===d.world[i])||!camera.projectionMatrix.elements.every((n,i)=>n===d.projection[i])||rect.left!==d.area.left||rect.top!==d.area.top||rect.width!==d.area.width||rect.height!==d.area.height){cancelDrag();return false;}
  d.extension=null;
  const refuse=()=>{drawCorners();message('Retopo · drag clone to clear visible reference · no overlap or mirror crossing');return true;};
  if(eraseBlock(d.mesh)||d.mesh.faces.length!==d.beforeMesh.faces.length||d.mesh.vertices.length!==d.beforeMesh.vertices.length||!d.mesh.vertices.every((v,i)=>v.equals(d.beforeMesh.vertices[i]))||!d.mesh.faces.every((f,i)=>f.join(',')===d.beforeMesh.faces[i].join(',')))return refuse();
  const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)<8)return refuse();
  const out=d.mesh.clone(),map=new Map(),normals=new Map(),side=mirrorOn()?retopoHalfSide(d.mesh):0;
  for(const i of d.region.vertices){
    const p=screenPoint(d.mesh.vertices[i],rect,camera),x=p.x+dx,y=p.y+dy;
    if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return refuse();
    const h=surface.hit(camera,rect,x,y);
    if(!h||mirrorOn()&&(side*axisValue(h.point)<=0||onRetopoMirror(h.point)))return refuse();
    if(mirrorOn()){const reflected=reflect(h.point),r=screenPoint(reflected,rect,camera);if(!visibleBoundaryVertex(reflected,r,rect,camera))return refuse();}
    map.set(i,out.addLooseVertex(h.point));normals.set(i,h.normal);
  }
  for(const i of d.region.faces){
    const face=d.mesh.faces[i],result=buildRetopoQuad(out,face.map(v=>({index:map.get(v)})),normals.get(face[0]),{privateCandidate:true});
    if(!result.ok)return refuse();
    out.faceGroups[out.faces.length-1]=d.mesh.faceGroups[i];
    if(mirrorOn()){
      const vs=result.corners.map(v=>reflect(out.vertices[v])),c=vs.reduce((sum,p)=>sum.add(p),vs[0].clone().multiplyScalar(0)).multiplyScalar(.25),span=Math.max(...vs.map(v=>v.distanceTo(c)));
      if([...vs.map((v,i)=>v.clone().lerp(vs[(i+1)%4],.5)),c].some(v=>{const p=screenPoint(v,rect,camera),h=surface.hit(camera,rect,p.x,p.y);return !h||h.point.distanceTo(v)>span*.5;}))return refuse();
    }
  }
  for(const {a,b} of d.mesh.edges()){const weight=d.mesh.creases.get(d.mesh.edgeKey(a,b));if(weight!==undefined&&map.has(a)&&map.has(b))out.creases.set(out.edgeKey(map.get(a),map.get(b)),weight);}
  if(mirrorOn()&&!retopoMirrorCompatible(out)||!validateSurfaceFaces(out,d.mesh.faces.length)||stripOverlaps(d.mesh,out,rect,camera))return refuse();
  d.extension={mesh:out,firstFace:d.mesh.faces.length,source:d.mesh};drawCorners();message(`Retopo · clone ${d.region.faces.length} quads · lift to apply`);return true;
}
function extendDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||!camera.matrixWorld.elements.every((n,i)=>n===d.world[i])||!camera.projectionMatrix.elements.every((n,i)=>n===d.projection[i])||rect.left!==d.area.left||rect.top!==d.area.top||rect.width!==d.area.width||rect.height!==d.area.height){cancelDrag();return false;}
  d.extension=null;
  const {a,b,p,q,nx,ny,size,normal}=d.seed;
  const dx=e.clientX-d.x,dy=e.clientY-d.y,depth=dx*nx+dy*ny;
  const side=Math.abs(dx*ny-dy*nx);
  if(depth<Math.max(10,size*.25)||side>depth*.45||depth>size*12||eraseBlock(d.mesh)||
    d.mesh.faces.length!==d.beforeMesh.faces.length||d.mesh.vertices.length!==d.beforeMesh.vertices.length||
    !d.mesh.vertices.every((v,i)=>v.equals(d.beforeMesh.vertices[i]))||
    !d.mesh.faces.every((f,i)=>f.join(',')===d.beforeMesh.faces[i].join(','))){
    drawCorners();message('Retopo · drag outward from the boundary edge');return true;
  }
  const count=Math.max(1,Math.min(12,Math.round(depth/size)));
  const steps=Array.from({length:count+1},(_,i)=>i/count);
  const far=[{x:p.x+nx*depth,y:p.y+ny*depth},{x:q.x+nx*depth,y:q.y+ny*depth}];
  if(far.some(v=>v.x<rect.left||v.y<rect.top||v.x>rect.left+rect.width||v.y>rect.top+rect.height)){drawCorners();return true;}
  const onMirrorRail=[a,b].map(i=>mirrorOn()&&onRetopoMirror(d.mesh.vertices[i]));
  const sample=(coords,i)=>{
    if(!onMirrorRail[i])return authoringHit(camera,rect,coords.x,coords.y);
    const h=surface.hit(camera,rect,coords.x,coords.y);
    if(!h)return null;
    if(onRetopoMirror(h.point))return {...h,point:onPlane(h.point)};
    // Explicitly anchored centre-line rail may curve in screen space on an
    // oblique view. Reuse the real visible X-section picker, never guess X=0.
    return mirrorLine?.snap(h,surface,camera,rect,coords.x,coords.y,Math.max(13,Math.min(96,depth*.55)))||null;
  };
  const output=buildStrokeGrid(d.mesh,[a,b],null,straightRail(p,far[0],steps),far,rect,camera,normal,straightRail(q,far[1],steps),false,sample);
  if(output&&(!mirrorOn()||retopoMirrorCompatible(output))&&validateSurfaceFaces(output,d.mesh.faces.length)&&!stripOverlaps(d.mesh,output,rect,camera)){
    d.extension={mesh:output,firstFace:d.mesh.faces.length,source:d.mesh};
    message(`Retopo · ${count} quad${count===1?'':'s'} · lift to apply`);
  }else message('Retopo · strip must stay on the visible open reference');
  drawCorners();return true;
}
// A one-cell bridge joins two existing visible open edges exactly. It never
// creates vertices, guesses cross-patch correspondences, or changes source
// winding. If both possible endpoint pairings are valid, refuse ambiguity.
// Bounded 1:3 and 1:5 transitions: explicitly aim for the centre edge of a
// straight rim. Reuse native Grid Fill per cell and surface validation.
function transitionCandidate(mesh,source,target,rect,camera,count=3){
  const project=i=>screenPoint(mesh.vertices[i],rect,camera);
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const len=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
  const from=mid(source.p,source.q),toward=mid(target.p,target.q),dx=toward.x-from.x,dy=toward.y-from.y,depth=Math.hypot(dx,dy);
  const blocked=new Set([source.a,source.b,target.a,target.b]);
  const edges=mesh.edges().filter(e=>e.faces.length===1&&mesh.faces[e.faces[0]].length===4);
  const extend=(i,j)=>{
    const p=project(i),q=project(j),l=len(p,q);
    const results=[];
    for(const e of edges){
      if(e.a!==i&&e.b!==i)continue;
      const k=e.a===i?e.b:e.a;
      if(blocked.has(k))continue;
      const r=project(k),m=len(p,r);
      if(m<12||m/l<.45||m/l>2.2||Math.abs(r.z)>1||!visibleBoundaryVertex(mesh.vertices[k],r,rect,camera))continue;
      // Continued rim must be approximately collinear with the middle edge.
      if(((p.x-q.x)*(r.x-p.x)+(p.y-q.y)*(r.y-p.y))/(l*m)<.94)continue;
      const c=screenPoint(mesh.faceCenter(e.faces[0]),rect,camera),ctr=mid(p,r);
      if((c.x-ctr.x)*dx+(c.y-ctr.y)*dy<4*depth)continue;
      results.push(k);
    }
    return results.length===1?results[0]:null;
  };
  const l=extend(target.a,target.b),r=extend(target.b,target.a);
  if(l===null||r===null||l===r)return null;
  const rim=[l,target.a,target.b,r],candidates=[];
  if(count===5){
    blocked.add(l);blocked.add(r);
    const ll=extend(l,target.a),rr=extend(r,target.b);
    if(ll===null||rr===null||ll===rr)return null;
    rim.unshift(ll);rim.push(rr);
  }
  for(const row of [rim,rim.slice().reverse()]){
    const [a,b]=[source.a,source.b],p=source.p,q=source.q,t=row.map(project);
    const ratio=len(t[0],t[count])/len(p,q);
    if(ratio<.65||ratio>1.55)continue;
    // Private interior points at roughly halfway between the two rims.
    // Position them along the target interior two thirds but ease towards
    // the source span for modestly nonuniform spacing.
    // The 1:5 template nests another 1:3 transition in the central cell:
    // two outer vertices on the first rail and two inner vertices farther
    // toward the fine rim. Nothing is split on either existing boundary.
    const positions=count===3?[[1,.5],[2,.5]]:[[1,1/3],[4,1/3],[2,2/3],[3,2/3]];
    const hits=positions.map(([i,v])=>{
      const u=i/count,base={x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u};
      return authoringHit(camera,rect,base.x+(t[i].x-base.x)*v,base.y+(t[i].y-base.y)*v);
    });
    if(hits.some(h=>!h))continue;
    const out=mesh.clone(),ids=hits.map(h=>out.addLooseVertex(h.point)),[c,d,e,f]=ids;
    const cells=count===3?[[a,b,d,c],[a,c,row[1],row[0]],[c,d,row[2],row[1]],[d,b,row[3],row[2]]]:
      [[a,b,d,c],[a,c,row[1],row[0]],[d,b,row[5],row[4]],[c,d,f,e],[c,e,row[2],row[1]],[e,f,row[3],row[2]],[f,d,row[4],row[3]]];
    if(!cells.every(face=>buildRetopoQuad(out,face.map(index=>({index})),source.normal,{privateCandidate:true}).ok))continue;
    if(mirrorOn()&&!retopoMirrorCompatible(out)||!validateSurfaceFaces(out,mesh.faces.length)||stripOverlaps(mesh,out,rect,camera))continue;
    candidates.push(out);
  }
  return candidates.length===1?candidates[0]:null;
}
// A single isolated vertex merge could make a bow-tie fan. Weld the full
// matching edge with two Merge-to-First operations in one private mesh.
function weldCandidate(mesh,source,target,rect,camera,depth,dx,dy){
  if(depth<3||source.nx*dx+source.ny*dy<depth*.55||target.nx*dx+target.ny*dy>-depth*.55)return null;
  if(mesh.looseVertices?.size||mesh.looseEdges?.size||pins.has(source.a)||pins.has(source.b))return null;
  const sourceLength=mesh.vertices[source.a].distanceTo(mesh.vertices[source.b]),targetLength=mesh.vertices[target.a].distanceTo(mesh.vertices[target.b]);
  const tolerance=Math.min(sourceLength,targetLength)*.25;
  // A third coincident vertex at either endpoint would leave an unwelded seam.
  if([source.a,source.b,target.a,target.b].some(v=>mesh.vertices.some((point,i)=>i!==v&&point.distanceToSquared(mesh.vertices[v])<1e-14)))return null;
  if(sourceLength/targetLength<.75||sourceLength/targetLength>1.333)return null;
  const faceIndexes=mesh.faces.flatMap((f,i)=>f.includes(source.a)||f.includes(source.b)?[i]:[]);
  const affected=new Set(faceIndexes);
  if(faceIndexes.some(i=>mesh.faces[i].includes(target.a)||mesh.faces[i].includes(target.b)))return null;
  const candidates=[];
  for(const pair of [[target.a,target.b],[target.b,target.a]]){
    if([source.a,source.b].some((v,i)=>mesh.vertices[v].distanceTo(mesh.vertices[pair[i]])>tolerance||mirrorOn()&&onRetopoMirror(mesh.vertices[v])!==onRetopoMirror(mesh.vertices[pair[i]])))continue;
    const out=mesh.clone(),first=mergeInfo(out,[pair[0],source.a],'first');
    if(!first.ok)continue;
    const a=applyMergeInfo(out,first,out.clone()),next=[a.map.get(pair[1]),a.map.get(source.b)];
    if(next.some(v=>!Number.isInteger(v)))continue;
    const second=mergeInfo(out,next,'first');if(!second.ok)continue;
    const b=applyMergeInfo(out,second,out.clone()),seam=[b.map.get(a.vertex),b.vertex];
    if(seam.some(v=>!Number.isInteger(v))||out.vertices.length!==mesh.vertices.length-2||out.faces.length!==mesh.faces.length||out.faces.some((f,i)=>f.length!==mesh.faces[i].length)||!quadTopologyAudit(out).ok)continue;
    const edges=out.edges(),joined=edges.find(e=>e.a===Math.min(...seam)&&e.b===Math.max(...seam));
    if(joined?.faces.length!==2||joined.faces.filter(fi=>affected.has(fi)).length!==1)continue;
    // Validate oriented edges and one connected, manifold fan at each endpoint.
    let unsafe=false;
    for(const e of edges)if(e.faces.length===2&&seam.some(v=>e.a===v||e.b===v)){
      const sign=fi=>out.faces[fi].some((v,i)=>v===e.a&&out.faces[fi][(i+1)%out.faces[fi].length]===e.b);
      if(sign(e.faces[0])===sign(e.faces[1]))unsafe=true;
    }
    for(const v of seam){
      const incident=out.faces.flatMap((f,i)=>f.includes(v)?[i]:[]),neighbors=new Map(incident.map(i=>[i,new Set()]));
      const ring=edges.filter(e=>e.a===v||e.b===v);
      if(![0,2].includes(ring.filter(e=>e.faces.length===1).length)){unsafe=true;break;}
      for(const e of ring)if(e.faces.length===2){neighbors.get(e.faces[0]).add(e.faces[1]);neighbors.get(e.faces[1]).add(e.faces[0]);}
      const stack=[incident[0]],seen=new Set();
      while(stack.length){const i=stack.pop();if(seen.has(i))continue;seen.add(i);stack.push(...neighbors.get(i));}
      if(seen.size!==incident.length)unsafe=true;
    }
    if(unsafe||faceIndexes.some(i=>mesh.faceNormal(i).dot(out.faceNormal(i))<.8)||mirrorOn()&&!retopoMirrorCompatible(out)||!validateSurfaceFaces(out,0,faceIndexes)||stripOverlaps(out,out,rect,camera,faceIndexes))continue;
    candidates.push({mesh:out,faceIndexes});
  }
  return candidates.length===1?candidates[0]:null;
}
function bridgeDab(d,e){
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  if(camera!==d.camera||!camera.matrixWorld.elements.every((n,i)=>n===d.world[i])||!camera.projectionMatrix.elements.every((n,i)=>n===d.projection[i])||rect.left!==d.area.left||rect.top!==d.area.top||rect.width!==d.area.width||rect.height!==d.area.height){cancelDrag();return false;}
  d.extension=null;const source=d.seed,target=extensionSeed(d.mesh,camera,rect,e.clientX,e.clientY,tool==='transition'||tool==='transition5');
  const unchanged=d.mesh.faces.length===d.beforeMesh.faces.length&&d.mesh.vertices.length===d.beforeMesh.vertices.length&&
    d.mesh.vertices.every((v,i)=>v.equals(d.beforeMesh.vertices[i]))&&d.mesh.faces.every((f,i)=>f.join(',')===d.beforeMesh.faces[i].join(','));
  if(!target||!unchanged||eraseBlock(d.mesh)||new Set([source.a,source.b,target.a,target.b]).size!==4){
    drawCorners();message('Retopo · find a separate facing open edge');return true;
  }
  const dx=(target.p.x+target.q.x-source.p.x-source.q.x)/2,dy=(target.p.y+target.q.y-source.p.y-source.q.y)/2;
  const depth=Math.hypot(dx,dy);
  if(tool==='weld'){
    const result=weldCandidate(d.mesh,source,target,rect,camera,depth,dx,dy);
    if(result){d.extension={...result,firstFace:d.mesh.faces.length,source:d.mesh};message('Retopo · two endpoint weld · lift to apply');}
    else message('Retopo · Weld edges needs nearby facing edges, matching lengths and manifold seam');
    drawCorners();return true;
  }
  if(depth<8||source.nx*dx+source.ny*dy<depth*.55||target.nx*dx+target.ny*dy>-depth*.55){
    drawCorners();message('Retopo · the boundary edges must face the gap');return true;
  }
  if(tool==='transition'||tool==='transition5'){
    const five=tool==='transition5',output=transitionCandidate(d.mesh,source,target,rect,camera,five?5:3);
    if(output){d.extension={mesh:output,firstFace:d.mesh.faces.length,source:d.mesh};message(`Retopo · ${five?'seven':'four'} quad transition · lift to apply`);}
    else message(`Retopo · Bridge 1:${five?5:3} needs ${five?'five':'three'} aligned, visible facing boundary edges`);
    drawCorners();return true;
  }
  const candidates=[];
  for(const pair of [[target.a,target.b],[target.b,target.a]]){
    const outline=[source.a,source.b,...pair].map(index=>({index}));
    const result=buildRetopoQuad(d.mesh,outline,source.normal);
    if(!result.ok||mirrorOn()&&!retopoMirrorCompatible(result.mesh)||!validateSurfaceFaces(result.mesh,d.mesh.faces.length)||stripOverlaps(d.mesh,result.mesh,rect,camera))continue;
    candidates.push(result.mesh);
  }
  if(candidates.length===1){
    d.extension={mesh:candidates[0],firstFace:d.mesh.faces.length,source:d.mesh};
    message('Retopo · one quad bridge · lift to apply');
  }else message('Retopo · no unambiguous quad bridge on this reference');
  drawCorners();return true;
}
function extendLengthwise(mesh,adjacent,start,end,stroke,rect,camera){
  if(!adjacent.get(start.index)?.has(end.index))return false;
  const corners=openQuadStrokeCorners(stroke,3);
  if(!corners)return false;
  const [near,far]=[stroke[0],stroke.at(-1)];
  const a=screenPoint(mesh.vertices[start.index],rect,camera),b=screenPoint(mesh.vertices[end.index],rect,camera);
  const owner=mesh.edges().find(edge=>
    edge.a===Math.min(start.index,end.index)&&edge.b===Math.max(start.index,end.index));
  const face=mesh.faces[owner?.faces[0]];
  let size=Math.hypot(a.x-b.x,a.y-b.y);
  if(face?.length===4){
    const inward=(index,partner,p)=>{
      const i=face.indexOf(index),next=face[(i+1)%4];
      const q=screenPoint(mesh.vertices[next===partner?face[(i+3)%4]:next],rect,camera);
      return Math.hypot(p.x-q.x,p.y-q.y);
    };
    const height=(inward(start.index,end.index,a)+inward(end.index,start.index,b))/2;
    if(height>=5)size=height;
  }
  const depth=(Math.hypot(corners[0].x-near.x,corners[0].y-near.y)+Math.hypot(corners[1].x-far.x,corners[1].y-far.y))/2;
  const count=Math.min(128,Math.round(depth/size));
  if(!Number.isFinite(count)||count<2)return false;
  const steps=Array.from({length:count+1},(_,i)=>i/count);
  const left=straightRail(a,corners[0],steps);
  const right=straightRail(b,corners[1],steps);
  const output=buildStrokeGrid(mesh,[start.index,end.index],null,left,corners,rect,camera,start.normal,right);
  if(!output)return false;
  commitQuad(null,{ok:true,mesh:output},true);
  return true;
}
function fillBoundaryPatch(mesh,adjacent,start,end,stroke,rect,camera){
  const corners=openQuadStrokeCorners(stroke,2);
  if(!corners)return false;
  const [outer]=corners,solutions=[];
  for(const path of boundaryPaths(adjacent,start.index,end.index,adjacent.size-1)){
    if(path.length<4)continue;
    const points=path.map(index=>screenPoint(mesh.vertices[index],rect,camera));
    const bend=points.indexOf(openQuadStrokeCorners(points,2)?.[0]);
    if(bend<1||points.some((p,i)=>!visibleBoundaryVertex(mesh.vertices[path[i]],p,rect,camera)))continue;
    const a=points[0],b=points.at(-1);
    const side=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
    const candidates=[];
    for(let split=Math.max(1,bend-2);split<=Math.min(path.length-2,bend+2);split++){
      if(side(outer)*side(points[split])>=0)continue;
      const bottom=path.slice(0,split+1),right=path.slice(split);
      const left=straightRail(a,outer,balancedFractions(mesh,right));
      const top=straightRail(outer,b,balancedFractions(mesh,bottom));
      const args=[mesh,bottom,right,left,top,rect,camera,start.normal,null];
      const quality=buildStrokeGrid(...args,true);
      if(quality!==null)candidates.push({args,quality});
    }
    candidates.sort((a,b)=>b.quality-a.quality);
    for(const {args} of candidates){
      const output=buildStrokeGrid(...args);
      if(output){solutions.push(output);break;}
    }
    if(solutions.length>1)return false;
  }
  if(!solutions.length)return false;
  commitQuad(null,{ok:true,mesh:solutions[0]},true);
  return true;
}
function extendRibbon(mesh,adjacent,start,end,stroke,rect,camera){
  const paths=boundaryPaths(adjacent,start.index,end.index,adjacent.size-1).filter(path=>path.length>=3);
  if(!paths.length)return false;
  const corners=openQuadStrokeCorners(stroke,3);
  if(!corners)return false;
  const candidates=[];
  for(const path of paths){
    const base=path.map(index=>screenPoint(mesh.vertices[index],rect,camera));
    const a=base[0],b=base.at(-1),dx=b.x-a.x,dy=b.y-a.y;
    const progress=base.map(p=>(p.x-a.x)*dx+(p.y-a.y)*dy);
    if(progress.some((value,i)=>i&&value-progress[i-1]<progress.at(-1)*.08/(base.length-1)))continue;
    const lengths=base.slice(1).map((p,i)=>Math.hypot(p.x-base[i].x,p.y-base[i].y)).sort((x,y)=>x-y);
    const spacing=lengths[Math.floor(lengths.length/2)];
    const depth=(Math.hypot(corners[0].x-a.x,corners[0].y-a.y)+Math.hypot(corners[1].x-b.x,corners[1].y-b.y))/2;
    if(spacing<1)continue;
    const count=Math.max(1,Math.min(128,Math.round(depth/spacing)));
    const steps=Array.from({length:count+1},(_,i)=>i/count);
    const top=straightRail(...corners,balancedFractions(mesh,path));
    const left=straightRail(a,corners[0],steps),right=straightRail(b,corners[1],steps);
    const output=buildStrokeGrid(mesh,path,null,left,top,rect,camera,start.normal,right);
    if(output)candidates.push(output);
    if(candidates.length>1)return false;
  }
  if(!candidates.length)return false;
  commitQuad(null,{ok:true,mesh:candidates[0]},true);
  return true;
}
function completeOpenStroke(stroke,rect,camera,gridOnly=false){
  const mesh=state().mesh, first=stroke[0], last=stroke.at(-1);
  const radius=Math.min(32,Math.max(12,Math.hypot(last.x-first.x,last.y-first.y)*.45));
  function anchor(point){
    const pick=authoringHit(camera,rect,point.x,point.y);
    const index=pick?nearestRetopoVertex(mesh,camera,rect,point.x,point.y,pick,radius,surface):null;
    return index===null?null:{...pick,index};
  }
  const start=anchor(first),end=anchor(last);
  if(!start||!end||start.index===end.index)return false;
  const adjacent=boundaryNeighbors(mesh);
  if(!gridOnly&&straightQuadStroke(stroke)&&closeQuadGap(mesh,adjacent,start,end))return true;
  if(extendRibbon(mesh,adjacent,start,end,stroke,rect,camera))return true;
  if(extendLengthwise(mesh,adjacent,start,end,stroke,rect,camera))return true;
  if(fillBoundaryPatch(mesh,adjacent,start,end,stroke,rect,camera))return true;
  if(gridOnly)return false;
  const from=adjacent.get(start.index),to=adjacent.get(end.index);
  if(!from||!to)return false;
  for(const sharedSides of [2,1]){
    const paths=sharedSides===2?[...from].filter(index=>to.has(index)).map(index=>[{index}]):from.has(end.index)?[[]]:[];
    if(!paths.length)continue;
    const corners=openQuadStrokeCorners(stroke,4-sharedSides);
    if(!corners)continue;
    const drawn=corners.map(({x,y})=>authoringHit(camera,rect,x,y));
    if(drawn.some(point=>!point))continue;
    let candidate=null;
    for(const path of paths){
      const outline=[start,...drawn.map(point=>({...point,index:null})),end,...path];
      const result=buildRetopoQuad(mesh,outline,start.normal);
      if(!result.ok)continue;
      if(candidate)return false;
      candidate={outline,result};
    }
    if(candidate){
      commitQuad(candidate.outline,candidate.result);
      return true;
    }
  }
  return false;
}
function brushDab(d,e,initial=false){
  d.brush={x:e.clientX,y:e.clientY};drawCorners();
  if(!retopoId||!d.mesh.faces.length)return;
  if(!initial&&Number.isFinite(e.timeStamp)&&e.timeStamp-d.lastDab<24)return;
  d.lastDab=e.timeStamp;
  const previous=d.lastBrush||d.brush;
  d.lastBrush=d.brush;
  const rect=canvas.getBoundingClientRect(),camera=state().camera;
  const dx=d.brush.x-previous.x,dy=d.brush.y-previous.y;
  const length=dx*dx+dy*dy;
  function weight(index,vertex,onBoundary,checkVisible=true,reach=onBoundary?40:48){
    if(pins.has(index)||mirrorOn()&&onRetopoMirror(vertex))return 0;
    const p=screenPoint(vertex,rect,camera);
    if(Math.abs(p.z)>1)return 0;
    const t=length?Math.max(0,Math.min(1,((p.x-previous.x)*dx+(p.y-previous.y)*dy)/length)):0;
    const distance=Math.hypot(p.x-previous.x-t*dx,p.y-previous.y-t*dy);
    return distance<reach&&(!checkVisible||visibleBoundaryVertex(vertex,p,rect,camera))?1-(distance/reach)**2:0;
  }
  function project(target,current,averageEdge){
    const p=screenPoint(target,rect,camera),hit=surface.hit(camera,rect,p.x,p.y);
    if(mirrorOn()&&hit&&Math.sign(axisValue(current))!==Math.sign(axisValue(hit.point)))return null;
    return hit&&current.distanceTo(hit.point)<=averageEdge*.48?hit.point:null;
  }
  const pressure=e.pointerType==='pen'&&Number.isFinite(e.pressure)?Math.max(0,Math.min(1,e.pressure)):.5;
  const pick=vertex=>{
    const p=screenPoint(vertex,rect,camera);
    return Math.abs(p.z)<=1&&p.x>=rect.left&&p.y>=rect.top&&p.x<=rect.left+rect.width&&p.y<=rect.top+rect.height?
      surface.hit(camera,rect,p.x,p.y,true):null;
  };
  const onReference={
    weight:(index,vertex,boundary)=>weight(index,vertex,boundary,false,boundary?25:48),
    strength:.45+.55*pressure,
    limit:Math.max(1,Math.min(16,Math.floor(1250000/surface.triangleCount))),
    reference:vertex=>{const h=pick(vertex);return h&&h.point.distanceTo(vertex)<=Math.max(.00001,h.distance*.00001)?h:null;},
    project:(target,original)=>{
      const h=pick(target);
      return h&&(!mirrorOn()||Math.sign(axisValue(h.point))===Math.sign(axisValue(original.point)))?h:null;
    },
    valid:faces=>validateSurfaceFaces(d.mesh,0,faces)
  };
  let changed=false;
  if(tool==='smooth'){
    if(d.brushTopology?.interior.length)changed=smoothRetopoDab(d.mesh,d.brushTopology.interior,onReference);
  }else{
    const settings={strength:.65+.8*pressure,maxFraction:.22+.22*pressure,weight,project};
    const quad=quadRelaxFlow(d.mesh,{...settings,relaxBoundary:true,boundaryAlignment:.45});
    const polygon=d.mesh.faces.some(face=>face.length!==4)?polygonRelaxFlow(d.mesh,settings):{changed:false};
    changed=quad.changed||polygon.changed;
  }
  const rim=d.brushTopology?.rim.length&&fairRetopoBoundary(d.mesh,d.brushTopology.rim,{...onReference,origin:d.beforeMesh.vertices});
  if(changed||rim){d.brushed=true;render();}
}
function moveSlide(d,e){
  const camera=state().camera,r=canvas.getBoundingClientRect();
  if(['left','top','width','height'].some(k=>r[k]!==d.area[k])||d.world.some((v,i)=>v!==camera.matrixWorld.elements[i])||d.projection.some((v,i)=>v!==camera.projectionMatrix.elements[i])){cancelDrag();return;}
  const candidate=d.slide.proposal(e.clientX-d.x,e.clientY-d.y);
  if(!candidate){message('Retopo · Move held at last safe position');return;}
  for(const [i,v] of candidate)d.mesh.vertices[i].copy(v);
  d.brushed=true;render();drawCorners();
}
function finishBrush(d){
  clearCorners();
  if(!d.brushed){message(tool==='smooth'?'Retopo · brush a visible quad junction or a bend in the outer edge':'Retopo · brush across visible face vertices or along an outer edge');return;}
  globalThis.__boxlabHistory.push(d.beforeMesh);
  manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();
  message(tool==='smooth'?'Retopo · quad shapes smoothed on the reference':'Retopo · quad spacing relaxed');
}
function up(e){
  if(picking){sourceUp(e);return;}
  if(!drag||e.pointerId!==drag.pointer)return;
  consume(e);const d=drag;
  if(e.type!=='pointerup'||!valid()||state().mesh!==d.mesh||!d.valid){cancelDrag();return;}
  if(tool==='fillGap'){
    if(!gapDab(d,e))return;
    drag=null;release(d);
    if(d.extension){pendingPatch=d.extension;applyPatch.hidden=cancelPatch.hidden=false;message('Retopo · gap preview ready · Apply or Cancel');}
    else message('Retopo · no safe quad division at this centre');
    drawCorners();return;
  }
  if(tool==='hideReference'||tool==='lassoReference'){
    if(!(d.lasso?lassoReferenceDab(d,e,true):hideReferenceDab(d,e)))return;drag=null;release(d);
    if(d.lasso&&!d.closed){drawCorners();return;}
    const ref=objectById(manager(),referenceId);
    if(!canMaskReference()||hiddenReferenceFaces.size+d.hide.size>=ref.mesh.faces.length){drawCorners();message('Retopo · leave at least one reference face visible');return;}
    for(const i of d.hide)hiddenReferenceFaces.add(i);
    syncVisibilityControls();render();drawCorners();message(`Retopo · ${hiddenReferenceFaces.size} reference faces hidden · Show all restores them`);return;
  }
  if(tool==='spaceRim'){
    if(!spaceRimDab(d,e))return;drag=null;release(d);const candidate=d.rimPreview;
    if(!candidate||eraseBlock(d.mesh)||pinSignature(d.mesh)!==pinSignature(d.beforeMesh)||!d.mesh.vertices.every((v,i)=>v.equals(d.beforeMesh.vertices[i]))){drawCorners();message('Retopo · rim spacing unchanged');return;}
    for(const i of candidate.changed)d.mesh.vertices[i].copy(candidate.mesh.vertices[i]);
    globalThis.__boxlabHistory.push(d.beforeMesh);manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();drawCorners();message('Retopo · rim spacing applied · anchors retained');return;
  }
  if(tool==='move'){
    moveSlide(d,e);if(drag!==d)return;
    drag=null;release(d);d.slide.dispose();clearCorners();
    const changed=[...d.weights.keys()].some(i=>d.mesh.vertices[i].distanceToSquared(d.beforeMesh.vertices[i])>1e-16);
    if(changed){globalThis.__boxlabHistory.push(d.beforeMesh);manager().saveActive();globalThis.__boxlabSelectionBridge?.clear?.();render();message('Retopo · connected patch moved on reference');}
    else{d.mesh.vertices=d.beforeMesh.vertices;render();message('Retopo · Move unchanged');}
    return;
  }
  if(tool==='extend'||tool==='bridge'||tool==='transition'||tool==='transition5'||tool==='weld'){
    if(!(tool==='weld'||tool==='bridge'||tool==='transition'||tool==='transition5'?bridgeDab(d,e):extendDab(d,e)))return;
    drag=null;release(d);
    const result=d.extension;
    if(!result){drawCorners();message(tool==='bridge'||tool==='transition'||tool==='transition5'?'Retopo · no valid bridge · drag to a facing open edge':'Retopo · no valid outward strip · start again');return;}
    if(tool==='weld'){commitQuad(null,{ok:true,mesh:result.mesh,weldedEdges:true});return;}
    commitQuad(null,{ok:true,mesh:result.mesh});
    return;
  }
  if(tool==='clone'){if(!cloneDab(d,e))return;drag=null;release(d);if(d.extension)commitQuad(null,{ok:true,mesh:d.extension.mesh});else drawCorners();return;}
  if(tool==='erase'){if(!eraseDab(d,e))return;drag=null;release(d);finishErase(d);return;}
  if(tool==='pin'){
    drag=null;release(d);
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<=8&&d.pinIndex<d.mesh.vertices.length&&d.pinSignature===pinSignature(d.mesh))togglePin(d.pinIndex);
    return;
  }
  drag=null;release(d);
  if(finishZigzag(d,e))return;
  if(finishCrossGesture(d,e))return;
  if(tool==='quad'){finishStroke(d,e);return;}
  if(tool==='triangle'||tool==='ngon'){finishPolygonStroke(d,e);return;}
  if(brushTool()){finishBrush(d);return;}
  if(d.index!==null){
    if(mirrorOn()&&!retopoMirrorCompatible(d.mesh)){d.mesh.vertices[d.index].copy(d.start);render();message('Retopo · keep the editable patch on one side');return;}
    if(d.start.distanceToSquared(d.mesh.vertices[d.index])>1e-16)globalThis.__boxlabHistory?.push?.(d.beforeMesh);
  }else if(!d.moved){
    if(!retopoId){
      if(!d.before){message('Retopo · history is still loading');return;}
      const mesh=new EditableMesh([],[]);mesh.addLooseVertex(d.point);
      const o=manager().addMesh(mesh,'Retopo',{enterObjectMode:false,retopoReferenceId:referenceId,settings:retopoSettings()});
      retopoId=o.id;
      globalThis.__boxlabObjectHistory.checkpointSnapshot(d.before,d.before.objects.find(o=>o.id===d.before.activeId)?.mesh||new EditableMesh([],[]));
    }else {clearPins();globalThis.__boxlabHistory.push(d.beforeMesh);d.mesh.addLooseVertex(d.point);}
  }
  manager().saveActive();syncMirrorGuide();globalThis.__boxlabSelectionBridge?.clear?.();render();message('Retopo · surface vertex retained · Undo/Redo available');
}
button.addEventListener('click',()=>active||picking?close():chooseSource());
applyPatch.addEventListener('click',()=>{
  const patch=pendingPatch;
  clearPatch();
  if(!patch||!valid()||patch.source!==state().mesh)return;
  commitQuad(null,{ok:true,mesh:patch.mesh});
});
cancelPatch.addEventListener('click',()=>{clearPatch();message('Retopo · patch cancelled');});
previewToggle.addEventListener('change',()=>{if(!previewToggle.checked)clearPatch();});
panel.querySelector('#retopoDone').addEventListener('click',close);
panel.querySelector('#retopoVertex').addEventListener('click',()=>setTool('vertex'));
panel.querySelector('#retopoQuad').addEventListener('click',()=>setTool('quad'));
panel.querySelector('#retopoTriangle').addEventListener('click',()=>setTool('triangle'));
panel.querySelector('#retopoNgon').addEventListener('click',()=>setTool('ngon'));
panel.querySelector('#retopoFinishFace').addEventListener('click',()=>{if(corners.length>=5)commitPolygon(corners,{splitEven:true});});
mirrorButton.addEventListener('click',toggleMirror);
axisSelect.addEventListener('change',()=>{if(mirrorOn()||!axes.includes(axisSelect.value)){syncMirrorGuide();return;}cancelDrag();clearCorners();chosenAxis=axisSelect.value;chosenOffset=0;syncMirrorGuide();message(`Retopo · Mirror plane ${planeText()} selected · tap Mirror to enable`);});
panel.querySelector('#retopoRelax').addEventListener('click',()=>setTool('relax'));
panel.querySelector('#retopoSmooth').addEventListener('click',()=>setTool('smooth'));
panel.querySelector('#retopoSpaceRim').addEventListener('click',()=>setTool('spaceRim'));
panel.querySelector('#retopoBridge').addEventListener('click',()=>setTool('bridge'));
panel.querySelector('#retopoTransition').addEventListener('click',()=>setTool('transition'));
panel.querySelector('#retopoTransition5').addEventListener('click',()=>setTool('transition5'));
panel.querySelector('#retopoFillGap').addEventListener('click',()=>setTool('fillGap'));
panel.querySelector('#retopoClone').addEventListener('click',()=>setTool('clone'));
panel.querySelector('#retopoWeld').addEventListener('click',()=>setTool('weld'));
panel.querySelector('#retopoExtend').addEventListener('click',()=>setTool('extend'));
panel.querySelector('#retopoErase').addEventListener('click',()=>setTool('erase'));
moveButton.addEventListener('click',()=>setTool('move'));
moveRadius.addEventListener('input',()=>{if(drag)cancelDrag();});
visibilityButton.addEventListener('click',()=>{if(canMaskReference())setTool('hideReference');else message('Retopo · Hide ref. needs a Base reference, visible patch, Mirror off and up to 100,000 triangles');});
lassoReferenceButton.addEventListener('click',()=>{if(canMaskReference())setTool('lassoReference');else message('Retopo · Hide lasso needs a Base reference, visible patch and Mirror off');});
showReferenceButton.addEventListener('click',()=>{cancelDrag();clearCorners();clearReferenceVisibility();message('Retopo · reference visibility restored');});
pinButton.addEventListener('click',()=>setTool('pin'));
clearPinsButton.addEventListener('click',()=>{cancelDrag();clearPins();message('Retopo · pins cleared');});
panel.querySelector('#retopoClear').addEventListener('click',()=>{cancelDrag();clearCorners();message('Retopo · corners cleared');});
window.addEventListener('resize',drawCorners);
// One explicit editing owner. Touch contacts remain with native navigation.
window.addEventListener('pointerdown',down,{capture:true,passive:false});window.addEventListener('pointermove',move,{capture:true,passive:false});
window.addEventListener('pointerup',up,{capture:true,passive:false});window.addEventListener('pointercancel',up,{capture:true,passive:false});
canvas.addEventListener('lostpointercapture',cancelDrag);
window.addEventListener('blur',()=>{sourceTap=null;cancelDrag();});window.addEventListener('pagehide',()=>{if(active||picking)close();});
window.addEventListener('keydown',e=>{if(active&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){consume(e);cancelDrag();clearPins();document.querySelector(e.shiftKey?'#redoBtn':'#undoBtn')?.click();return;}if((active||picking)&&e.key==='Escape'){consume(e);if(drag)cancelDrag();else if(pendingPatch){clearPatch();message('Retopo · patch cancelled');}else if(corners.length){clearCorners();message('Retopo · corners cleared');}else close();}},true);
document.addEventListener('click',e=>{
  if(!active&&!picking)return;
  if(e.target.closest?.('#undoBtn,#redoBtn')){cancelDrag();clearCorners();clearPins();clearReferenceVisibility();}
  else if(e.target.closest?.('#selectionModes button')&&e.target.closest('button')!==button){
    const picked=e.target.closest('button');
    // Object activation/history clears native selection by clicking the CURRENT
    // Vertex button. This is not a request to leave the Retopo workspace.
    if(picked.dataset.mode==='vertex'&&!e.isTrusted)return;
    close();
  }
},true);
globalThis.__boxlabRetopo= {start,close,selectReference,resumeSaved,mirrorFor,mirrorAxisFor,mirrorPositionFor,beforeHistory(){if(active&&(hiddenReferenceFaces.size||drag?.hide)){cancelDrag();clearCorners();clearReferenceVisibility();}},hiddenReferenceFaces:id=>id===referenceId&&canMaskReference()?hiddenReferenceFaces:null,get active(){if(active&&hiddenReferenceFaces.size){const ref=objectById(manager(),referenceId);if(ref?.mesh!==referenceMaskMesh||!canMaskReference()){hiddenReferenceFaces.clear();syncVisibilityControls();}}return active||picking;},get referenceId(){return referenceId;},get retopoId(){return retopoId;},get drawQuads(){return active&&tool!=='vertex';}};
