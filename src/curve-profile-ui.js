import {appendStrokePoint,simplifyStroke} from './stroke-sampling.js?v=0.36.18.808';
import {curvePoints,makeCurveProfile,editableCurveProfile,spatialCurveProfile,editSpatialCurvePoint} from './curve-profile-core.js?v=0.36.18.1387';
import {createAddObjectPreview} from './add-object-preview.js?v=0.36.18.814';
import {createCurveViewportEdit} from './curve-viewport-edit.js?v=0.36.18.1389';
const VERSION='0.36.18.1387',W=320,H=180,NS='http://www.w3.org/2000/svg';
const manager=()=>globalThis.__boxlabObjectManager,session=()=>globalThis.__boxlabToolSession;
const activeObject=()=>{const m=manager();return m?.objects.find(o=>o.id===m.activeId);};
let panel=null,pad=null,path=null,handles=null,note=null,applyButton=null,profile=null,objectId=null,drag=null,edit=false,undos=[],committing=false,preview=null,viewportEdit=null,worldBefore=null,selectedKnot=null,dragPlane='view',ghostOriginal=false,insertButton=null,removeButton=null;
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
const svgNode=tag=>document.createElementNS(NS,tag);
const style=node('style');style.textContent='#curveProfilePanel{font-size:12px}#curveProfilePanel button{font-size:11px;min-height:34px;padding:5px 7px}#curveProfilePad{width:320px;max-width:100%;height:180px;display:block;background:#10141b;border:1px solid #ffffff30;border-radius:7px;touch-action:none}#curveProfilePad circle{fill:#f3b34a;stroke:#15171b;stroke-width:1}#curveProfilePanel label{display:grid;grid-template-columns:60px 1fr 32px;gap:5px;align-items:center;font-size:11px}';document.head.appendChild(style);
const clone=()=>structuredClone(profile),status=t=>{if(note)note.textContent=t;};
function remember(){undos.push(clone());if(undos.length>30)undos.shift();}
function point(event){const r=pad.getBoundingClientRect();return{x:Math.max(0,Math.min(W,(event.clientX-r.left)*W/r.width)),y:Math.max(0,Math.min(H,(event.clientY-r.top)*H/r.height))};}
const local=p=>({x:(p.x-W/2)/H,y:(H/2-p.y)/H}),screen=p=>({x:W/2+p.x*H,y:H/2-p.y*H});
function release(){if(drag){const g=drag;drag=null;if(g.controls)g.controls.owner.enabled=g.controls.enabled;try{pad.releasePointerCapture(g.id);}catch{}}}
function clearPreviews(){viewportEdit?.close();viewportEdit=null;worldBefore=null;preview?.dispose();preview=null;}
function finish(){release();panel?.releaseStrokeListeners?.();clearPreviews();const old=panel;panel=null;profile=null;session()?.end?.('curve-profile');old?.remove();window.dispatchEvent(new CustomEvent('boxlab-selection-hub-session-complete',{detail:{mode:'object',tool:'Curve'}}));}
function cancel(){if(!panel)return false;finish();return true;}
function syncKnotControls(){
 if(!viewportEdit)return;
 if(selectedKnot>=profile.points.length)selectedKnot=profile.points.length-1;
 const available=selectedKnot!==null&&selectedKnot>=0;
 insertButton.disabled=!available||!!worldBefore||profile.points.length>=128;
 removeButton.disabled=!available||!!worldBefore||profile.points.length<=(profile.closed?3:2);
 viewportEdit.setSelected(selectedKnot);
}
function editKnot(action){
 const result=editSpatialCurvePoint(profile,selectedKnot,action);
 if(!result){status('That point can’t be changed without making the curve invalid.');return false;}
 remember();profile=result.profile;selectedKnot=result.index;return true;
}
function draw(){
 if(!panel)return;handles.replaceChildren();let points=[],mesh=null;
 try{points=curvePoints(profile);mesh=drag&&profile.output==='balloon'?null:makeCurveProfile(profile);preview?.setMesh(mesh,drag?'Release Pencil to preview':'');applyButton.disabled=!!drag||!!worldBefore;status(mesh&&profile.output==='balloon'?`${mesh.vertices.length} vertices · ${mesh.faces.length} faces`:`${profile.points.length} control points · ${points.length} curve vertices`);}catch(e){preview?.setMesh(null,e.message);applyButton.disabled=true;status(e.message);}
 if(viewportEdit){viewportEdit.render(profile,mesh);syncKnotControls();}
 path.setAttribute('points',points.map(screen).map(p=>`${p.x},${p.y}`).join(' ')+(profile.closed&&points.length?' '+Object.values(screen(points[0])).join(','):''));
 if(edit&&!viewportEdit)profile.points.forEach((p,i)=>{const dot=svgNode('circle'),q=screen(p);dot.setAttribute('cx',q.x);dot.setAttribute('cy',q.y);dot.setAttribute('r',drag?.mergeTarget===i?7:4);if(drag?.mergeTarget===i){dot.style.fill='#e34b4b';dot.style.stroke='#ffbbbb';}dot.dataset.curvePoint=String(i);handles.append(dot);});
 const modeButton=panel.querySelector('[data-curve-action="mode"]');if(modeButton)modeButton.textContent=edit?'Edit points':'Draw';
 panel.querySelector('[data-curve-action="closed"]').textContent=profile.closed?'Closed':'Open';
 panel.querySelector('[data-curve-action="smooth"]').textContent=profile.smooth?'Smooth':'Straight';
 panel.querySelector('[data-curve-action="undo"]').disabled=!undos.length;
}
function apply(){
 if(!panel||drag||worldBefore||viewportEdit?.dragging)return false;
 const m=manager(),history=globalThis.__boxlabObjectHistory,before=history?.capture?.();
 if(!m?.addMesh||!m?.replaceActiveMesh||!before){status('Object history is not ready');return false;}
 if(objectId!==null&&(m.activeId!==objectId||!editableCurveProfile(activeObject()))){status('Select the original editable curve first');return false;}
 let mesh;try{mesh=makeCurveProfile(profile);}catch(e){status(e.message);return false;}
 const saved=clone(),h=globalThis.__boxlabHistory,undo=h?[...h.undoStack]:null,redo=h?[...h.redoStack]:null;let created;committing=true;
 try{if(objectId!==null){const object=activeObject();if(!m.replaceActiveMesh(mesh))return false;object.curveProfile=saved;created=object;}else created=m.addMesh(mesh,profile.output==='balloon'?'Balloon':'Curve',{enterObjectMode:true,curveProfile:saved,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true}});
  if(!created)return false;if(h){h.undoStack.splice(0,h.undoStack.length,...undo);h.redoStack.splice(0,h.redoStack.length,...redo);}globalThis.__boxlabObjectSelection?.single?.(created.id);history.checkpointSnapshot(before,before.objects.find(o=>o.id===before.activeId)?.mesh);finish();return true;
 }finally{committing=false;}
}
function open(existing=false,balloon=false){
 if(panel)cancel();const current=session()?.current?.();if(current&&!globalThis.__boxlabObjectRadialSession?.cancelCurrent?.()){return false;}
 const source=existing?activeObject():null,record=existing?editableCurveProfile(source):{version:1,points:[],closed:true,smooth:true,detail:balloon?16:32,...(balloon?{output:'balloon',depth:.25,balloonResolution:4,balloonTopology:'quads',balloonPoleQuads:true,balloonPolePatch:'grid',balloonGridVersion:2}:{})};
 if(!record||!session()){return false;}
 globalThis.__boxlabLasso?.setArmed?.(false);globalThis.__boxlabTransformArming?.disarm?.();
 const wrap=document.querySelector('#viewportWrap'),view=globalThis.__boxlabBridgeState;
 const spatial=!!(existing&&record.output!=='balloon'&&source.visible!==false&&wrap&&view?.scene&&view?.camera&&view?.renderer);
 try{profile=spatial?spatialCurveProfile(record):record;}catch{return false;}
 objectId=source?.id??null;edit=existing;undos=[];selectedKnot=null;dragPlane='view';ghostOriginal=false;panel=node('div');panel.id='curveProfilePanel';panel.className='boxlab-tool-session-shell';
 panel.append(node('div',profile.output==='balloon'?(existing?'Edit Balloon':'Draw Balloon'):(existing?'Edit Curve':'Draw Curve')));panel.firstChild.className='boxlab-tool-session-title';
 pad=svgNode('svg');pad.id='curveProfilePad';pad.setAttribute('viewBox',`0 0 ${W} ${H}`);pad.setAttribute('aria-label','Draw curve with Pencil; Edit points to reshape');
 path=svgNode('polyline');path.setAttribute('fill','none');path.setAttribute('stroke','#65dbc7');path.setAttribute('stroke-width','2');handles=svgNode('g');pad.append(path,handles);if(!spatial)panel.append(pad);
 function button(row,text,action,fn){const b=node('button',text);b.type='button';b.dataset.curveAction=action;b.addEventListener('click',()=>{if(drag||worldBefore||viewportEdit?.dragging)return;if(fn()!==false)draw();});row.append(b);return b;}
 const tools=node('div');tools.className='outliner-actions';tools.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';panel.append(tools);
 if(!spatial)button(tools,'Draw','mode',()=>{edit=!edit;});button(tools,'Closed','closed',()=>{remember();profile.closed=!profile.closed;});button(tools,'Smooth','smooth',()=>{remember();profile.smooth=!profile.smooth;});
 const row=node('label'),slider=node('input'),out=node('output',String(profile.detail));row.append(node('span','Detail'),slider,out);slider.type='range';slider.min='8';slider.max='128';slider.step='8';slider.value=String(profile.detail);slider.addEventListener('change',()=>{remember();profile.detail=Number(slider.value);out.textContent=slider.value;draw();});panel.append(row);
 if(profile.output==='balloon'){const depthRow=node('label'),input=node('input'),depthOut=node('output',String(profile.depth));input.type='range';input.min='.05';input.max='.8';input.step='.05';input.value=String(profile.depth);input.dataset.curveAction='depth';depthRow.append(node('span','Depth'),input,depthOut);input.addEventListener('change',()=>{remember();profile.depth=Number(input.value);depthOut.textContent=input.value;draw();});panel.append(depthRow);
  const densityRow=node('label'),density=node('input'),densityOut=node('output',String(profile.balloonResolution??'Legacy'));
  density.type='range';density.min='4';density.max='12';density.step='1';density.value=String(profile.balloonResolution??12);density.dataset.curveAction='balloon-density';
  densityRow.append(node('span','Density'),density,densityOut);
  density.addEventListener('change',()=>{remember();profile.balloonResolution=Number(density.value);densityOut.textContent=density.value;draw();});panel.append(densityRow);
  const topologyRow=node('div');topologyRow.className='outliner-actions';const topo=node('button');topo.type='button';topo.dataset.curveAction='topology';const showTopo=()=>{topo.textContent='Topology: '+(profile.balloonTopology==='quads'?'Quads':'Triangles');};showTopo();topo.addEventListener('click',()=>{if(drag)return;remember();profile.balloonTopology=profile.balloonTopology==='quads'?'triangles':'quads';showTopo();draw();});topologyRow.append(topo);panel.append(topologyRow);
  preview=createAddObjectPreview(panel);}
 if(spatial){
  const edits=node('div');edits.className='outliner-actions';panel.append(edits);
  insertButton=button(edits,'Add Point','insert',()=>editKnot('insert'));
  removeButton=button(edits,'Remove Point','remove',()=>editKnot('remove'));
  const planeRow=node('label'),plane=node('select');planeRow.style.gridTemplateColumns='auto 1fr';plane.style.minHeight='34px';plane.dataset.curveAction='drag-plane';
  for(const [key,label] of [['view','View'],['xy','XY (lock Z)'],['xz','XZ (lock Y)'],['yz','YZ (lock X)']]){
   const option=node('option',label);option.value=key;plane.append(option);
  }
  plane.addEventListener('change',()=>{dragPlane=plane.value;});
  planeRow.append(node('span','Drag plane'),plane);panel.append(planeRow);
  const compare=node('div');compare.className='outliner-actions';panel.append(compare);
  const ghost=button(compare,'Ghost Original','ghost',()=>{ghostOriginal=!ghostOriginal;ghost.setAttribute('aria-pressed',String(ghostOriginal));viewportEdit?.showOriginal(ghostOriginal);});
  ghost.setAttribute('aria-pressed','false');
 }
 const helpers=node('div');helpers.className='outliner-actions';panel.append(helpers);button(helpers,'Undo','undo',()=>{profile=undos.pop()||profile;slider.value=String(profile.detail);out.textContent=slider.value;if(profile.output==='balloon'){const input=panel.querySelector('[data-curve-action="depth"]');input.value=String(profile.depth);input.parentElement.children[2].textContent=input.value;const density=panel.querySelector('[data-curve-action="balloon-density"]');density.value=String(profile.balloonResolution??12);density.parentElement.children[2].textContent=String(profile.balloonResolution??'Legacy');panel.querySelector('[data-curve-action="topology"]').textContent='Topology: '+(profile.balloonTopology==='quads'?'Quads':'Triangles');}});if(!spatial)button(helpers,'Clear','clear',()=>{remember();profile.points=[];});
 panel.append(node('small',spatial?'Tap a point to add or remove one. Drag to reshape; cyan dashes show the original.':profile.output==='balloon'?'Draw a closed outline · Shallow concave dents OK · Relative depth · Fits 1 × 1 × 1 · Editable triangle/quad solid':'Pencil: draw or drag points · New curve fits 1 × 1 · Curves become solids in later tools.'));
 note=node('div');note.setAttribute('role','status');panel.append(note);const actions=node('div');actions.className='outliner-actions';panel.append(actions);button(actions,'Cancel','cancel',cancel);applyButton=button(actions,'Apply','apply',apply);
 function beginStroke(e){
  if(!panel||!pad.contains(e.target))return;
  if(!e.isPrimary||e.button>0||drag)return;e.preventDefault();e.stopImmediatePropagation();const p=point(e),before=clone();
  if(edit){let index=-1,near=14;profile.points.forEach((v,i)=>{const q=screen(v),d=Math.hypot(p.x-q.x,p.y-q.y);if(d<near){near=d;index=i;}});if(index<0)return;drag={id:e.pointerId,before,index,mergeTarget:-1};profile.points[index]=local(p);}
  else{drag={id:e.pointerId,before,stroke:[p]};profile.points=[local(p)];}
  const controls=globalThis.__boxlabBridgeState?.controls;if(controls){drag.controls={owner:controls,enabled:controls.enabled};controls.enabled=false;}
  pad.setPointerCapture(e.pointerId);draw();
 }
 function moveStroke(e){if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();const p=point(e);if(edit){profile.points[drag.index]=local(p);let candidate=-1,nearest=12;profile.points.forEach((v,i)=>{if(i===drag.index)return;const q=screen(v),dist=Math.hypot(p.x-q.x,p.y-q.y);if(dist<nearest){nearest=dist;candidate=i;}});drag.mergeTarget=candidate;status(candidate>=0?'Release to merge control points':'Drag point over another to merge');}else if(drag.stroke.length<2000&&appendStrokePoint(drag.stroke,p)){profile.points=drag.stroke.map(local);}draw();}
 function end(e,cancelled=false){if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();const g=drag;
  if(cancelled)profile=g.before;else{if(g.index!=null&&g.mergeTarget>=0){const minimum=profile.closed?3:2;if(profile.points.length<=minimum){profile=g.before;status('Cannot merge: outline needs at least '+minimum+' points');}else{profile.points.splice(g.index,1);status('Control points merged');}}if(g.stroke){appendStrokePoint(g.stroke,point(e),0);let tolerance=3,points=simplifyStroke(g.stroke,tolerance);while(points.length>128)points=simplifyStroke(g.stroke,tolerance*=1.5);if(points.length>2&&Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y)<8)points.pop();profile.points=points.map(local);edit=true;}undos.push(g.before);if(undos.length>30)undos.shift();}
  release();draw();
 }
 // Same authoring owner, before document-capture modelling consumers. Only
 // primary strokes originating inside this pad are claimed, including touch.
 const down=e=>beginStroke(e),move=e=>moveStroke(e),up=e=>end(e),cancelled=e=>end(e,true);
 window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancelled,true);
 panel.releaseStrokeListeners=()=>{window.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cancelled,true);};
 pad.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId){profile=drag.before;release();draw();}});
 wrap?.append(panel);session().begin({id:'curve-profile',title:'Curve',node:panel,modifierDock:existing});
 if(spatial)viewportEdit=createCurveViewportEdit({wrap,id:objectId,original:{vertices:source.mesh.vertices,closed:record.closed},
  getPlane:()=>dragPlane,onSelect(index){selectedKnot=index;syncKnotControls();},
  onEdgeOn(kind){status(kind==='view'?'Orbit to see the point.':'Orbit to face the '+kind.toUpperCase()+' plane, or choose View.');},
  isValid:()=>{const object=activeObject();return object?.id===objectId&&object.visible!==false&&!object.locked;},
  onInvalid:cancel,
  onDrag(index,point){if(!worldBefore)worldBefore=clone();profile.points[index]=point;draw();},
  onEnd(cancelled,moved){if(worldBefore){if(cancelled)profile=worldBefore;else if(moved){undos.push(worldBefore);if(undos.length>30)undos.shift();}worldBefore=null;draw();}}
 });
 draw();return true;
}
window.addEventListener('keydown',e=>{if(panel&&e.key==='Escape'){e.preventDefault();cancel();}});
window.addEventListener('boxlab-tool-session-change',e=>{if(panel&&e.detail?.active&&e.detail.id!=='curve-profile'){release();panel.releaseStrokeListeners?.();clearPreviews();panel.remove();panel=null;profile=null;}});
document.addEventListener('click',e=>{if(panel&&!committing&&(e.target?.id==='resetBtn'||e.target?.closest?.('#selectionModes button,#outlinerAddBtn,#outlinerDeleteBtn'))&&!panel.contains(e.target))cancel();},true);
globalThis.__boxlabCurveProfile={version:VERSION,open,apply,cancel,eligible:()=>!!editableCurveProfile(activeObject()),active:()=>!!panel,get dragging(){return !!drag;}};
