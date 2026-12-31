import * as THREE from 'three';
import {TUBE_PRESETS,PRIMITIVE_PRESETS,loadNativePreset,collectTubeEdges,collectTubePath,tubeNetworkRecipe,continuousTubeRecipe,nativePrimitiveRecipe,recipeMesh} from './native-nomad-primitive.js?v=0.36.18.1500';
import {editableCurveProfile,spatialCurveProfile} from './curve-profile-core.js?v=0.36.18.1387';
const state=()=>globalThis.__boxlabBridgeState,manager=()=>globalThis.__boxlabObjectManager,history=()=>globalThis.__boxlabObjectHistory,tool=()=>globalThis.__boxlabToolSession;
const mode=()=>globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset.mode;
const status=t=>{const s=document.querySelector('#selectionStatus');if(s)s.textContent=t;};
const ID='native-nomad',panel=document.createElement('div');panel.id='nativeNomadControls';panel.hidden=true;panel.className='boxlab-tool-session-shell';document.body.append(panel);
let session=null,preview=null,candidate=null,ticket=0;
const q=id=>panel.querySelector('#'+id);
function dropPreview(){if(preview){preview.removeFromParent();preview.geometry.dispose();preview.material.dispose();preview=null;}candidate=null;}
function close({silent=false}={}){++ticket;session=null;dropPreview();tool()?.end?.(ID);panel.hidden=true;if(!silent)status('Native Nomad preview cancelled');}
function activeObject(){const m=manager();return m?.objects.find(o=>o.id===m.activeId);}
function signature(mesh){return JSON.stringify([mesh.vertices.map(v=>v.toArray()),mesh.faces,mesh.faceGroups,[...mesh.looseEdges||[]]]);}
function unchanged(){return session&&manager()?.projectIdentity===session.identity&&(!session.source||activeObject()===session.source&&mode()===session.mode&&JSON.stringify(session.source.settings)===session.settings&&signature(state().mesh)===session.signature);}
function setting(id,label,min,max,value,step){return '<label class="range-row"><span>'+label+'</span><input id="'+id+'" aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'"><output id="'+id+'Out"></output></label>';}
const label=p=>p==='tube'?'6 × 6':p.startsWith('tube-')?p.slice(5).replace('x',' × '):p[0].toUpperCase()+p.slice(1);
const choices=a=>a.map(p=>'<option value="'+p+'">'+label(p)+'</option>').join('');
async function rebuild(){
 const now=++ticket,active=session;dropPreview();if(!active)return;
 const apply=q('nativeNomadApply'),hint=q('nativeNomadHint');apply.disabled=true;hint.textContent='Building preview…';
 const val=id=>Number(q(id)?.value);
 for(const input of panel.querySelectorAll('input[type=range]'))q(input.id+'Out').textContent=Number(input.value).toFixed(input.id==='nativeSharp'?0:3);
 try{
  if(!unchanged())throw Error('Source changed; close and reopen');
  const preset=q('nativePreset').value,donor=await loadNativePreset(preset);if(ticket!==now||session!==active)return;
  let recipe;
  if(active.type==='tube'){
   const opts={scope:q('nativeScope').value,selected:active.selected,sharp:val('nativeSharp'),minLength:val('nativeMin')};
   const continuous=q('nativeTubeType').value==='path';q('nativePathOptions').hidden=!continuous;q('nativeOverlap').disabled=continuous;
   if(continuous){
    let path=active.curvePoints?active.curvePoints.map(v=>v.clone()):collectTubePath(active.mesh,opts);
    if(q('nativeReversePath').checked)path=path.slice().reverse();
    recipe=continuousTubeRecipe(path,{preset,diameter:val('nativeDiameter'),capStart:q('nativeCapStart').checked,capEnd:q('nativeCapEnd').checked});
   }else recipe=tubeNetworkRecipe(collectTubeEdges(active.mesh,opts),{preset,diameter:val('nativeDiameter'),overlap:val('nativeOverlap')});
  }else recipe=nativePrimitiveRecipe(preset,val('nativeSize'));
  const mesh=recipeMesh(recipe,donor);
  preview=new THREE.Mesh(mesh.triangulatedGeometry(),new THREE.MeshBasicMaterial({color:0x62d8ff,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
  preview.name='Native Nomad preview';preview.userData.boxlabNativeNomadPreview=true;preview.raycast=()=>{};state().scene.add(preview);
  candidate={mesh,recipe};hint.textContent=recipe.matrices.length+' live '+(active.type==='tube'?(recipe.matrices.length===1?'tube':'tubes')+(recipe.version===2?' · continuous path · '+recipe.path.length+' controls · '+(recipe.capStart&&recipe.capEnd?'both caps':recipe.capStart||recipe.capEnd?'one cap':'open ends'):' · capped · overlaps at junctions'):label(preset)+' primitive')+' · '+mesh.faces.length+' cached faces';apply.disabled=false;
 }catch(e){if(ticket===now&&session===active)hint.textContent=e.message;}
}
function open(type='tube'){
 const m=manager(),h=history(),source=type==='tube'?activeObject():null,sourceMode=mode(),live=state()?.mesh;
 if(!m||!h||!live||type==='tube'&&(!source||source.locked||source.kind==='reference'||source.visible===false||source.arrayRecipe||source.booleanRecipe||source.curveProfile?.output==='balloon'||source.retopoReferenceId||!['object','edge','face'].includes(sourceMode)||source.sourceId||source.settings?.subd||source.settings?.meshRelax||source.settings?.meshSmooth||Object.values(source.settings?.mirror||{}).some(Boolean))){status('Tube Network requires one editable Base mesh; bake live modifiers first');return false;}
 if(type==='tube'&&globalThis.__boxlabObjectSelection?.ids?.size>1){status('Select one object');return false;}
 const current=tool()?.current?.()?.id;if(current&&current!==ID){status('Finish the current tool first');return false;}if(session)close({silent:true});
 m.saveActive?.();
 const mesh=live.clone(),selected=[...(sourceMode==='edge'?globalThis.__boxlabSelectionBridge?.indices?.()||state().selectedEdges||[]:[])],size=mesh.vertices.length?new THREE.Box3().setFromPoints(mesh.vertices).getSize(new THREE.Vector3()).length():1;
 const base=Math.max(.001,Math.min(10,size*.035)),max=Math.max(base*8,.02),step=Math.max(.0001,base*.025);
 let curvePoints=null;
 if(type==='tube'&&source.curveProfile){
  try{const original=editableCurveProfile(source);if(!original||original.closed)throw Error('Choose one open editable Curve');const p=spatialCurveProfile(original),matrix=new THREE.Matrix4().fromArray(p.placement||new THREE.Matrix4().elements);curvePoints=p.points.map(v=>new THREE.Vector3(v.x,v.y,v.z||0).applyMatrix4(matrix));}
  catch(error){status(error.message);return false;}
 }
 session={type,source,mode:sourceMode,mesh,signature:signature(mesh),selected,curvePoints,identity:m.projectIdentity,settings:JSON.stringify(source?.settings)};
 panel.innerHTML='<div class="boxlab-tool-session-title">'+(type==='tube'?'Tube Network':'Live Nomad primitive')+'</div>'+
  (type==='tube'?'<label>Construction <select id="nativeTubeType"><option value="segments">Straight linked segments</option><option value="path">Continuous curved Tube</option></select></label><label>Edges <select id="nativeScope"><option value="selected">Selected edges</option><option value="all">All edges</option><option value="sharp">Sharp edges</option><option value="boundary">Boundary edges</option><option value="facegroup">Facegroup boundaries</option></select></label>':'')+
  '<label>'+ (type==='tube'?'Facets / sections':'Shape')+' <select id="nativePreset">'+choices(type==='tube'?TUBE_PRESETS:PRIMITIVE_PRESETS)+'</select></label>'+
  (type==='tube'?setting('nativeDiameter','Diameter',step,max,base,step)+setting('nativeSharp','Sharp angle',0,180,30,1)+setting('nativeMin','Min edge length',0,max,0,step)+setting('nativeOverlap','End overlap',0,1,0,.05)+'<div id="nativePathOptions" hidden><small>One open unbranched path. Choose 12 axial sections for longer paths.</small><label><input id="nativeCapStart" type="checkbox" checked> Start cap</label><label><input id="nativeCapEnd" type="checkbox" checked> End cap</label><label><input id="nativeReversePath" type="checkbox"> Reverse path</label></div><label><input id="nativeHideSource" type="checkbox"> Hide source on create</label>':setting('nativeSize','Size multiplier',.05,5,1,.05))+
  '<div id="nativeNomadHint" role="status" class="boxlab-tool-session-subtitle"></div><div class="outliner-actions"><button id="nativeNomadCancel" type="button">Cancel</button><button id="nativeNomadApply" type="button" disabled>Apply</button></div>';
 if(type==='tube'){q('nativeScope').value=sourceMode==='edge'&&selected.length?'selected':'all';q('nativePreset').value=curvePoints?'tube-6x12':'tube';if(curvePoints){q('nativeTubeType').value='path';q('nativeTubeType').disabled=true;q('nativeScope').disabled=true;q('nativeSharp').disabled=true;q('nativeMin').disabled=true;}}
 panel.hidden=false;globalThis.__boxlabTransformArming?.disarm?.();
 if(!tool()?.begin?.({id:ID,title:type==='tube'?'Tube Network':'Nomad primitive',node:panel,modifierDock:true})){close({silent:true});return false;}
 panel.querySelectorAll('input[type=range],select,#nativeCapStart,#nativeCapEnd,#nativeReversePath').forEach(el=>el.addEventListener('input',rebuild));
 for(const el of panel.querySelectorAll('input[type=range]')){
  let pointer=null;const update=e=>{const r=el.getBoundingClientRect(),f=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));el.value=String(+el.min+(+el.max-+el.min)*f);void rebuild();};
  el.addEventListener('pointerdown',e=>{if(e.pointerType!=='pen')return;pointer=e.pointerId;el.setPointerCapture?.(pointer);e.preventDefault();e.stopPropagation();update(e);},{capture:true,passive:false});
  el.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();update(e);},{capture:true,passive:false});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(pointer!==e.pointerId)return;if(type==='pointerup'){e.preventDefault();e.stopPropagation();update(e);}pointer=null;},{capture:true,passive:false});
 }q('nativeNomadCancel').onclick=()=>close();
 q('nativeNomadApply').onclick=()=>{
  if(!candidate||!unchanged()){close();status('Source changed; open the tool again');return;}
  const {mesh,recipe}=candidate,source=session.source,hide=q('nativeHideSource')?.checked===true,before=h.capture(),old=state().mesh.clone(),name=session.type==='tube'?'Tube Network':'Nomad '+label(recipe.preset);
  if(!before)return;close({silent:true});
  try{const created=m.addMesh(mesh,name,{nativeNomadRecipe:recipe,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true},enterObjectMode:true});if(!created)throw Error('Could not create native mesh');if(hide&&source)source.visible=false;globalThis.__boxlabObjectSelection?.single?.(created.id);if(!h.checkpointSnapshot(before,old))throw Error('Could not record history');m.saveActive?.();globalThis.__boxlabObjectSelection?.refresh?.();status(name+' created · live NOMAD export · Undo available');}catch(e){h.restore?.(before);status(e.message);}
 };
 void rebuild();return true;
}
for(const [id,kind] of [['tubeNetworkBtn','tube'],['liveNomadPrimitiveBtn','primitive']]){const b=document.createElement('button');b.id=id;b.hidden=true;b.type='button';document.body.append(b);b.onclick=()=>open(kind);}
window.addEventListener('boxlab-tool-session-change',e=>{if(session&&e.detail?.id===ID&&!e.detail.active)close({silent:true});});
window.addEventListener('boxlab-transform-end',()=>{if(session&&!unchanged())close({silent:true});});
window.addEventListener('keydown',e=>{if(session&&e.key==='Escape'){close();e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener('boxlab-bridge-state',()=>{if(session&&(manager()?.projectIdentity!==session.identity||session.source&&activeObject()!==session.source))close({silent:true});});
window.addEventListener('pagehide',()=>close({silent:true}));
window.addEventListener('pointerdown',e=>{if(session&&e.target===document.querySelector('#viewport')&&(e.pointerType==='pen'||e.pointerType==='mouse'&&e.button===0)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
document.addEventListener('click',e=>{if(session&&e.target.closest?.('#undoBtn,#redoBtn,#selectionModes button'))close({silent:true});},true);
globalThis.__boxlabNativeNomad={open,cancel:close,get active(){return !!session;},get candidate(){return candidate;}};
