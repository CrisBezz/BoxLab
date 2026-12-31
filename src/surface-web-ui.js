import * as THREE from 'three';
import {inspectWebSource,buildSurfaceWeb} from './surface-web-core.js?v=0.36.18.1498';
const ID='surface-web',state=()=>globalThis.__boxlabBridgeState,manager=()=>globalThis.__boxlabObjectManager,host=()=>globalThis.__boxlabToolSession,bridge=()=>globalThis.__boxlabSelectionBridge;
const status=document.querySelector('#selectionStatus');
const say=text=>{if(status)status.textContent=text;};
const panel=document.createElement('div');panel.id='surfaceWebSession';panel.className='boxlab-tool-session-shell';panel.hidden=true;
panel.innerHTML='<div class="boxlab-tool-session-title"><span id="webTitle">Surface Web</span><small>New editable object</small></div><label class="range-row"><span>Width</span><input id="webWidth" type="range" aria-label="Web width"><output id="webWidthOut"></output></label><label class="toggle-row"><span>Solid thickness</span><input id="webSolid" type="checkbox"></label><label class="range-row" id="webThicknessRow"><span>Thickness</span><input id="webThickness" type="range" min="5" max="100" step="1" value="50" aria-label="Web thickness"><output id="webThicknessOut"></output></label><label class="toggle-row"><span>Preview source</span><input id="webShowSource" type="checkbox"></label><label class="toggle-row"><span>Hide source on create</span><input id="webHideSource" type="checkbox"></label><small>Width per face rim; adjoining rims share the original edge. Output is new unpainted geometry. Source retained.</small><small id="webFeedback" role="status"></small><div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button id="webCancel" type="button">Cancel</button><button id="webApply" class="boxlab-tool-session-primary" type="button" disabled>Create Web</button></div>';
document.querySelector('#editDrawer .drawer-content')?.append(panel);
const q=s=>panel.querySelector(s),width=q('#webWidth'),thickness=q('#webThickness'),show=q('#webShowSource'),apply=q('#webApply'),feedback=q('#webFeedback');
let session=null,preview=null,queued=0,watchFrame=0,candidate=null;
function context(){
 const object=manager()?.activeObject?.(),mesh=state()?.mesh,mode=bridge()?.mode?.();
 const s=object?.settings;
 if(!mesh||!object||object.visible===false||object.locked||object.kind==='reference'||object.sourceId||object.arrayRecipe||object.booleanRecipe||object.curveProfile||object.retopoReferenceId||s?.subd||Object.values(s?.mirror||{}).some(Boolean)||s?.meshRelax||s?.meshSmooth)return {reason:'Select a visible independent Base mesh; bake live modifiers first.'};
 if(globalThis.__boxlabRetopo?.active||globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)return {reason:'Finish the current Retopo, UV or Paint session first.'};
 if(mode==='object'&&(globalThis.__boxlabObjectSelection?.ids?.size||0)>1)return {reason:'Select a single source object.'};
 if(mode!=='object'&&mode!=='face')return {reason:'Select faces or use Object mode.'};
 const ids=mode==='face'?[...new Set(bridge()?.indices?.()||[])]:null;
 if(mode==='face'&&!ids.length)return {reason:'Select one or more faces.'};
 return {object,mesh,mode,ids};
}
const signature=m=>JSON.stringify([m.vertices.map(v=>v.toArray()),m.faces,m.faceGroups,[...m.creases]]);
function sameContext(){
 const c=context();return session&&!c.reason&&c.object===session.object&&c.mesh===session.mesh&&c.mode===session.mode&&JSON.stringify(c.ids)===JSON.stringify(session.ids)&&host()?.isActive?.(ID);
}
function unchanged(){return sameContext()&&signature(session.mesh)===session.signature;}
function dispose(){
 if(!preview)return;
 preview.removeFromParent();for(const x of preview.children){x.geometry.dispose();x.material.dispose();}preview=null;
}
function sourceVisibility(){if(session?.root)session.root.visible=show.checked||!candidate?session.rootVisible:false;}
function close(message=''){
 if(!session)return;
 const old=session;session=null;candidate=null;
 cancelAnimationFrame(queued);cancelAnimationFrame(watchFrame);queued=watchFrame=0;
 if(old.root)old.root.visible=old.rootVisible;
 dispose();panel.hidden=true;host()?.end?.(ID);if(typeof message==='string'&&message)say(message);
}
function watch(){
 if(!sameContext())return close('Web preview cancelled · source changed');
 watchFrame=requestAnimationFrame(watch);
}
function draw(){
 queued=0;if(!unchanged())return close('Web preview cancelled · source changed');
 dispose();candidate=null;apply.disabled=true;
 const w=Number(width.value),t=session.kind==='solid'?Number(thickness.value)*w/100:0;
 q('#webWidthOut').textContent=Number(w.toPrecision(4)).toString();q('#webThicknessOut').textContent=Number(t.toPrecision(4)).toString();
 const result=buildSurfaceWeb(session.base,session.ids,{width:w,thickness:t});
 if(!result.ok){feedback.textContent=result.reason;sourceVisibility();return;}
 candidate=result.mesh;preview=new THREE.Group();preview.name='BoxLab Web Preview';
 const body=new THREE.Mesh(candidate.triangulatedGeometry(),new THREE.MeshStandardMaterial({color:0x82c7d9,roughness:.65,side:THREE.DoubleSide}));
 const points=[];for(const e of candidate.edges()){points.push(candidate.vertices[e.a],candidate.vertices[e.b]);}
 const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x173744,transparent:true,opacity:.7,depthTest:true}));
 preview.add(body,lines);state().scene.add(preview);
 feedback.textContent=`${result.sourceFaces} hole${result.sourceFaces===1?'':'s'} · ${candidate.faces.length} faces${t?' · closed topology':''}`;apply.disabled=false;sourceVisibility();
}
function schedule(){if(!session)return;apply.disabled=true;if(!queued)queued=requestAnimationFrame(draw);}
function open(kind='surface'){
 if(!['surface','solid'].includes(kind))return false;
 if(session)close();
 const c=context();if(c.reason){say(c.reason);return false;}
 const p=inspectWebSource(c.mesh,c.ids);if(!p.ok){say(p.reason);return false;}
 const root=state().root;
 session={...c,kind,root,rootVisible:root?.visible,base:c.mesh.clone(),signature:signature(c.mesh)};
 width.min=String(p.minWidth);width.max=String(p.maxWidth);width.step='any';width.value=String(Math.max(p.minWidth,p.minEdge*.1));thickness.value='50';show.checked=false;q('#webHideSource').checked=false;
 q('#webSolid').checked=kind==='solid';q('#webTitle').textContent=kind==='solid'?'Solid Web':'Surface Web';q('#webThicknessRow').hidden=kind!=='solid';panel.hidden=false;
 if(!host()?.begin?.({id:ID,title:q('#webTitle').textContent,node:panel,modifierDock:true})){close();return false;}
 draw();if(session)watch();return !!session;
}
function installPencilRange(input){
 let pointer=null;
 const update=e=>{const r=input.getBoundingClientRect(),t=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),lo=Number(input.min),hi=Number(input.max);input.value=String(lo+(hi-lo)*t);schedule();};
 input.addEventListener('pointerdown',e=>{if(e.pointerType!=='pen')return;pointer=e.pointerId;input.setPointerCapture?.(pointer);e.preventDefault();e.stopPropagation();update(e);},{capture:true,passive:false});
 input.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;e.preventDefault();e.stopPropagation();update(e);},{capture:true,passive:false});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(event,e=>{if(e.pointerId!==pointer)return;if(e.type==='pointerup'){e.preventDefault();e.stopPropagation();update(e);}pointer=null;},{capture:true,passive:false});
}
installPencilRange(width);installPencilRange(thickness);
q('#webSolid').addEventListener('change',()=>{if(!session)return;session.kind=q('#webSolid').checked?'solid':'surface';q('#webThicknessRow').hidden=session.kind!=='solid';q('#webTitle').textContent=session.kind==='solid'?'Solid Web':'Surface Web';schedule();});
width.addEventListener('input',schedule);thickness.addEventListener('input',schedule);show.addEventListener('change',sourceVisibility);
q('#webCancel').addEventListener('click',()=>close('Web preview cancelled'));
apply.addEventListener('click',()=>{
 if(!unchanged())return close('Web preview cancelled · source changed');
 if(queued){cancelAnimationFrame(queued);draw();}
 if(!session||!candidate)return;
 const old=session,mesh=candidate,m=manager(),h=globalThis.__boxlabObjectHistory;
 const before=h?.capture?.();if(!before){feedback.textContent='History not ready';return;}
 const undo=[...(globalThis.__boxlabHistory?.undoStack||[])],redo=[...(globalThis.__boxlabHistory?.redoStack||[])];
 const hide=q('#webHideSource').checked;close();if(hide)old.object.visible=false;
 try{
  const result=m.addMesh(mesh,old.kind==='solid'?'Solid Web':'Surface Web',{enterObjectMode:true,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true}});
  if(!result)throw Error('Could not create Web');
  const history=globalThis.__boxlabHistory;if(history){history.undoStack.splice(0,history.undoStack.length,...undo);history.redoStack.splice(0,history.redoStack.length,...redo);}
  globalThis.__boxlabObjectSelection?.single?.(result.id);
  if(!h.checkpointSnapshot(before,before.objects.find(o=>o.id===before.activeId)?.mesh))throw Error('Could not record Web history');
  m.saveActive?.();say('Web created · original retained'+(hide?' and hidden':' (hide in Objects if needed)')+' · Undo available');
 }catch(error){h.restore?.(before);say(error.message);}
});
for(const [id,kind] of [['surfaceWebBtn','surface'],['solidWebBtn','solid']]){
 let b=document.querySelector('#'+id);if(!b){b=document.createElement('button');b.id=id;b.hidden=true;b.type='button';document.body.append(b);}
 b.addEventListener('click',()=>open(kind));
}
// The Face radial already has all 16 compact outer slots occupied. Keep its
// accepted hit targets unchanged; put selected-face Web beside the mode tools.
const faceTools=document.querySelector('.mode-tools[data-mode-tools="face"]');
if(faceTools){const row=document.createElement('div');row.className='outliner-actions';row.innerHTML='<button id="surfaceWebFaceBtn" type="button">Surface Web</button>';faceTools.prepend(row);row.querySelector('button').addEventListener('click',()=>open('surface'));}
window.addEventListener('boxlab-tool-session-change',e=>{if(session&&e.detail?.id===ID&&!e.detail.active)close();});
window.addEventListener('boxlab-transform-end',()=>{if(session&&!unchanged())close('Web preview cancelled · source changed');});
window.addEventListener('keydown',e=>{if(session&&(e.key==='Escape'||(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')){close('Web preview cancelled');if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}}},true);
window.addEventListener('pagehide',()=>close());
document.addEventListener('click',e=>{if(session&&e.target.closest?.('#undoBtn,#redoBtn'))close();},true);
// Preview is private; Pencil must not edit the hidden original. Finger
// navigation remains with native viewport controls.
window.addEventListener('pointerdown',e=>{if(session&&e.target===document.querySelector('#viewport')&&(e.pointerType==='pen'||e.pointerType==='mouse'&&e.button===0)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
globalThis.__boxlabSurfaceWeb={open,cancel:close,get active(){return!!session;},get candidate(){return candidate;}};
