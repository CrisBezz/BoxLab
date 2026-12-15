import * as THREE from 'three';
import {baseShearBlock,shearBase,SHEAR_LIMIT} from './base-shear-core.js?v=0.36.18.1370';

const ID='base-shear';
const drawer=document.querySelector('#modifiersDrawer'),content=drawer?.querySelector('.drawer-content');
const status=document.querySelector('#selectionStatus');
const manager=()=>globalThis.__boxlabObjectManager;
const bridge=()=>globalThis.__boxlabBridgeState;
const host=()=>globalThis.__boxlabToolSession;
const currentMode=()=>globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset.mode;
const announce=value=>{if(status)status.textContent=value;};
let preview=null,frame=0,queued=0,candidate=null,source=null;
const card=document.createElement('section');
card.id='baseShearCard';
card.style.cssText='display:grid;gap:4px;margin-top:12px';
card.innerHTML='<div class="drawer-subtitle">Deform Base</div><button type="button" id="baseShearLaunch" aria-describedby="baseShearNote" style="min-height:42px">Shear</button><small id="baseShearNote" class="drawer-hint" role="status"></small>';
content?.append(card);
const launch=card.querySelector('button'),note=card.querySelector('small');
const panel=document.createElement('div');
panel.id='baseShearSession';
panel.className='boxlab-tool-session-shell';
panel.hidden=true;
panel.innerHTML=`
 <div class="boxlab-tool-session-title"><span>Shear</span><span class="boxlab-tool-session-subtitle">Deform Base</span></div>
 <label class="range-row"><span>Direction</span><select id="baseShearAxes" style="min-height:40px">
  <option value="xy">Move X by height Y</option><option value="zy">Move Z by height Y</option>
  <option value="xz">Move X by depth Z</option><option value="yz">Move Y by depth Z</option>
  <option value="yx">Move Y by width X</option><option value="zx">Move Z by width X</option>
 </select></label>
 <label class="range-row"><span>Angle</span><input id="baseShearAngle" type="range" min="-${SHEAR_LIMIT}" max="${SHEAR_LIMIT}" step="1" value="20"/><output id="baseShearAngleOut">+20°</output></label>
 <small id="baseShearFeedback" class="drawer-hint" role="status"></small>
 <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
 <button type="button" id="baseShearCancel">Cancel</button><button type="button" id="baseShearApply" class="boxlab-tool-session-primary">Apply Shear</button></div>`;
content?.append(panel);
const direction=panel.querySelector('select'),angle=panel.querySelector('input'),output=panel.querySelector('output'),
 feedback=panel.querySelector('small'),apply=panel.querySelector('#baseShearApply');

function uiBlock(){
 if(currentMode()!=='object')return 'Switch to Object mode first.';
 if(globalThis.__boxlabObjectSelection?.ids?.size>1)return 'Select just one object.';
 if((host()?.isActive?.()&&!host()?.isActive?.(ID))||globalThis.__boxlabRetopo?.active||
    globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabViewportPaint?.active||
    globalThis.__boxlabMeshHealth?.active||globalThis.__boxlabVertexTweak?.active||
    globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabMainDirectTool?.ownsModellingGesture?.())return 'Finish the current tool first.';
 return '';
}
function validity(object=manager()?.activeObject?.(),mesh=bridge()?.mesh){
 return uiBlock()||baseShearBlock(object,mesh)||
   (!globalThis.__boxlabObjectHistory?.checkpointSnapshot||!host()?.begin||!bridge()?.scene?'Shear is not ready.':'');
}
function protectedOperand(object){
 return manager()?.objects?.some(o=>o.booleanRecipe?.aId===object.id||o.booleanRecipe?.bId===object.id||o.retopoReferenceId===object.id);
}
function refresh(){
 if(!drawer?.open)return;
 const reason=validity();
 launch.disabled=!!reason;
 const label=reason||'Preview a lean on one mesh. Apply edits the Base once.';
 if(note.textContent!==label)note.textContent=label;
}
function dispose(){
 if(!preview)return;
 preview.removeFromParent();
 for(const node of preview.children){node.geometry.dispose();node.material.dispose();}
 preview=null;
}
function close(label){
 if(!source)return;
 source=null;candidate=null;
 cancelAnimationFrame(frame);cancelAnimationFrame(queued);frame=queued=0;
 dispose();panel.hidden=true;host()?.end?.(ID);refresh();
 if(label)announce(label);
}
function liveSource(){
 const mesh=bridge()?.mesh;
 return source&&mesh===source.live&&manager()?.activeObject?.()===source.object&&host()?.isActive?.(ID)&&!uiBlock();
}
function unchanged(){
 const before=source.base,mesh=source.live;
 return before.vertices.length===mesh.vertices.length&&before.faces.length===mesh.faces.length&&
   before.vertices.every((v,i)=>v.equals(mesh.vertices[i]))&&
   before.faces.every((f,i)=>f.length===mesh.faces[i].length&&f.every((id,k)=>mesh.faces[i][k]===id));
}
function watch(){
 if(!liveSource())return close();
 frame=requestAnimationFrame(watch);
}
function draw(){
 queued=0;
 if(!liveSource()||!unchanged())return close('Shear cancelled because the active mesh changed.');
 const degrees=Number(angle.value),[move,drive]=direction.value;
 output.textContent=(degrees>0?'+':'')+degrees+'°';
 dispose();candidate=null;apply.disabled=true;
 try{
   const result=shearBase(source.base,move,drive,degrees);
   if(!degrees){feedback.textContent='0° leaves the mesh unchanged.';return;}
   candidate=result.mesh;
   feedback.textContent=`Cyan preview · low ${drive.toUpperCase()} side stays fixed · far side moves ${Number(result.offset.toPrecision(4))} units.`;
   preview=new THREE.Group();
   preview.name='BoxLab shear preview';
   const edges=[];
   for(const e of candidate.edges()){
     const a=candidate.vertices[e.a],b=candidate.vertices[e.b];
     edges.push(a.x,a.y,a.z,b.x,b.y,b.z);
   }
   const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
   const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x62d8ff,depthTest:false,depthWrite:false}));
   const body=new THREE.Mesh(candidate.triangulatedGeometry(),new THREE.MeshBasicMaterial({
     color:0x62d8ff,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false
   }));
   lines.raycast=body.raycast=()=>{};
   lines.renderOrder=20;
   preview.add(body,lines);
   bridge().scene.add(preview);
   apply.disabled=false;
 }catch(error){feedback.textContent=error.message;dispose();}
}
function requestDraw(){if(!queued)queued=requestAnimationFrame(draw);}
launch.addEventListener('click',()=>{
 const reason=validity();if(reason){announce(reason);return;}
 const object=manager().activeObject(),mesh=bridge().mesh;
 if(protectedOperand(object)){note.textContent='This mesh is a source for a live Boolean or Retopo.';return;}
 source={object,live:mesh,base:mesh.clone()};
 angle.value='20';direction.value='xy';panel.hidden=false;
 if(!host().begin({id:ID,title:'Shear',node:panel,subtitle:'Angle · Direction · Apply'}))return close();
 draw();frame=requestAnimationFrame(watch);
});
panel.querySelector('#baseShearCancel').addEventListener('click',()=>close('Shear cancelled.'));
direction.addEventListener('change',requestDraw);
angle.addEventListener('input',requestDraw);
// Native range handles finger/keyboard. For Pencil, map the track directly
// so Safari/Chromium do not treat a stroke as a compatibility click.
let pen=null;
function movePen(e){
 const {left,width}=angle.getBoundingClientRect();
 if(!width)return;
 const t=Math.min(1,Math.max(0,(e.clientX-left)/width));
 angle.value=String(Math.round((t*2-1)*SHEAR_LIMIT));
 requestDraw();
}
angle.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='pen'||!source)return;
 e.preventDefault();e.stopPropagation();
 pen=e.pointerId;angle.setPointerCapture(pen);movePen(e);
});
angle.addEventListener('pointermove',e=>{
 if(e.pointerId!==pen)return;
 e.preventDefault();e.stopPropagation();movePen(e);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])angle.addEventListener(type,e=>{
 if(e.pointerId!==pen)return;
 if(type==='pointerup'){e.preventDefault();e.stopPropagation();}
 pen=null;
});
apply.addEventListener('click',()=>{
 if(!liveSource()||!unchanged())return close('Shear cancelled because the active mesh changed.');
 if(queued){cancelAnimationFrame(queued);draw();}
 if(!candidate)return;
 const {object,live}=source,history=globalThis.__boxlabObjectHistory;
 const reason=validity(object,live);
 if(reason||protectedOperand(object)){feedback.textContent=reason||'This mesh is a live source.';return;}
 // Checkpoint exactly once, then write only positions to the native mesh.
 const before=history.capture?.();
 if(!before||!history.checkpointSnapshot(before,live)){feedback.textContent='History is not ready. Try again.';return;}
 live.vertices.forEach((v,i)=>v.copy(candidate.vertices[i]));
 close();
 manager().saveActive();
 document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
 manager().refreshOutliner?.();
 announce('Shear applied · one Undo step.');
});
window.addEventListener('boxlab-tool-session-change',e=>{if(source&&e.detail?.id===ID&&!e.detail.active)close();refresh();});
window.addEventListener('boxlab-transform-end',()=>{if(source&&!unchanged())close('Shear cancelled because the mesh changed.');});
window.addEventListener('keydown',e=>{if(source&&e.key==='Escape'){e.preventDefault();close('Shear cancelled.');}});
drawer?.addEventListener('toggle',refresh);
document.addEventListener('change',e=>{if(e.target?.closest?.('#modifiersDrawer,#subdToggle'))queueMicrotask(refresh);});
document.addEventListener('click',e=>{if(e.target?.closest?.('#objectsDrawer,#modifiersDrawer,#selectionModes,#undoBtn,#redoBtn,#outliner'))queueMicrotask(refresh);});
