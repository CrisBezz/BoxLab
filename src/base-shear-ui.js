import * as THREE from 'three';
import {baseShearBlock,shearBase,SHEAR_LIMIT} from './base-shear-core.js?v=0.36.18.1371';

import {taperBase,TAPER_MIN,TAPER_MAX} from './base-taper-core.js?v=0.36.18.1371';

import {twistBase,TWIST_LIMIT} from './base-twist-core.js?v=0.36.18.1372';

import {bendBase,BEND_LIMIT} from './base-bend-core.js?v=0.36.18.1373';

import {inflateBase,INFLATE_LIMIT} from './base-inflate-core.js?v=0.36.18.1374';

const ID='base-deform';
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
card.innerHTML='<div class="drawer-subtitle">Deform Base</div><button type="button" id="baseShearLaunch" aria-describedby="baseShearNote" style="min-height:42px">Shear</button><button type="button" id="baseTaperLaunch" aria-describedby="baseShearNote" style="min-height:42px">Taper</button><button type="button" id="baseTwistLaunch" aria-describedby="baseShearNote" style="min-height:42px">Twist</button><button type="button" id="baseBendLaunch" aria-describedby="baseShearNote" style="min-height:42px">Bend</button><button type="button" id="baseInflateLaunch" aria-describedby="baseShearNote" style="min-height:42px">Inflate</button><small id="baseShearNote" class="drawer-hint" role="status"></small>';
content?.append(card);
const launch=card.querySelector('#baseShearLaunch'),taperLaunch=card.querySelector('#baseTaperLaunch'),twistLaunch=card.querySelector('#baseTwistLaunch'),bendLaunch=card.querySelector('#baseBendLaunch'),inflateLaunch=card.querySelector('#baseInflateLaunch'),note=card.querySelector('small');
const panel=document.createElement('div');
panel.id='baseShearSession';
panel.className='boxlab-tool-session-shell';
panel.hidden=true;
panel.innerHTML=`
 <div class="boxlab-tool-session-title"><span>Shear</span><span class="boxlab-tool-session-subtitle">Deform Base</span></div>
 <label class="range-row" id="baseShearDirection"><span>Direction</span><select id="baseShearAxes" style="min-height:40px">
  <option value="xy">Move X by height Y</option><option value="zy">Move Z by height Y</option>
  <option value="xz">Move X by depth Z</option><option value="yz">Move Y by depth Z</option>
  <option value="yx">Move Y by width X</option><option value="zx">Move Z by width X</option>
 </select></label>
 <label class="range-row" id="baseTaperDirection" hidden><span>Axis</span><select id="baseTaperAxis" style="min-height:40px">
  <option value="y">Y · height</option><option value="x">X · width</option><option value="z">Z · depth</option>
 </select></label>
 <label class="toggle-row" id="baseTaperFixRow" hidden><input id="baseTaperFixHigh" type="checkbox"/><span>Fix the high end instead</span></label>
 <label class="range-row"><span id="baseDeformRangeLabel">Angle</span><input id="baseShearAngle" type="range" min="-${SHEAR_LIMIT}" max="${SHEAR_LIMIT}" step="1" value="20"/><output id="baseShearAngleOut">+20°</output></label>
 <small id="baseShearFeedback" class="drawer-hint" role="status"></small>
 <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
 <button type="button" id="baseShearCancel">Cancel</button><button type="button" id="baseShearApply" class="boxlab-tool-session-primary">Apply Shear</button></div>`;
content?.append(panel);
const direction=panel.querySelector('#baseShearAxes'),axis=panel.querySelector('#baseTaperAxis'),flip=panel.querySelector('#baseTaperFixHigh'),
 range=panel.querySelector('input[type=range]'),output=panel.querySelector('output'),
 feedback=panel.querySelector('small'),apply=panel.querySelector('#baseShearApply'),cancel=panel.querySelector('#baseShearCancel'),
 title=panel.querySelector('.boxlab-tool-session-title > span'),rangeLabel=panel.querySelector('#baseDeformRangeLabel');
const shearLabels=Array.from(direction.options,o=>o.textContent);
const toolTitle=()=>source?.tool||'Shear';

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
   (!globalThis.__boxlabObjectHistory?.checkpointSnapshot||!host()?.begin||!bridge()?.scene?'Deform Base is not ready.':'');
}
function protectedOperand(object){
 return manager()?.objects?.some(o=>o.booleanRecipe?.aId===object.id||o.booleanRecipe?.bId===object.id||o.retopoReferenceId===object.id);
}
function refresh(){
 if(!drawer?.open)return;
 const reason=validity();
 launch.disabled=taperLaunch.disabled=twistLaunch.disabled=bendLaunch.disabled=inflateLaunch.disabled=!!reason||!!source;
 const label=reason||'Preview a mesh deformation. Apply edits the Base once.';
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
 if(!liveSource()||!unchanged())return close(toolTitle()+' cancelled because the active mesh changed.');
 const tool=toolTitle(),taper=tool==='Taper',twist=tool==='Twist',bend=tool==='Bend',inflate=tool==='Inflate',amount=Number(range.value),[move,drive]=direction.value;
 output.textContent=(taper?'':amount>0?'+':'')+amount+(taper||inflate?'%':'°');
 dispose();candidate=null;apply.disabled=true;
 try{
   if(amount===(taper?100:0)){feedback.textContent=(taper?'100%':inflate?'0%':'0°')+' leaves the mesh unchanged.';return;}
   const result=inflate?inflateBase(source.base,amount)
     :bend?bendBase(source.base,move,drive,amount,flip.checked)
     :twist?twistBase(source.base,axis.value,amount,flip.checked)
     :taper?taperBase(source.base,axis.value,amount,flip.checked):shearBase(source.base,move,drive,amount);
   candidate=result.mesh;
   feedback.textContent=inflate
     ?`Cyan preview · each face moves ${Number(Math.abs(result.distance).toPrecision(4))} units ${amount<0?'inward':'outward'}. Percentage is of the shortest overall dimension.`
     :bend
     ?`Cyan preview · ${flip.checked?'high':'low'} ${drive.toUpperCase()} end stays fixed · bend ${output.textContent} toward ${amount<0?'−':'+'}${move.toUpperCase()}.`
     :twist
     ?`Cyan preview · ${flip.checked?'high':'low'} ${axis.value.toUpperCase()} end stays fixed · the other end turns ${output.textContent}.`
     :taper
     ?`Cyan preview · ${flip.checked?'high':'low'} ${axis.value.toUpperCase()} end stays fixed · the other end is ${amount}% of its original size.`
     :`Cyan preview · low ${drive.toUpperCase()} side stays fixed · far side moves ${Number(result.offset.toPrecision(4))} units.`;
   preview=new THREE.Group();
   preview.name='BoxLab '+tool.toLowerCase()+' preview';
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
function open(tool){
 const taper=tool==='Taper',twist=tool==='Twist',axial=taper||twist,bend=tool==='Bend',inflate=tool==='Inflate';
 if(source)return;
 const reason=validity();if(reason){announce(reason);return;}
 const object=manager().activeObject(),mesh=bridge().mesh;
 if(protectedOperand(object)){note.textContent='This mesh is a source for a live Boolean or Retopo.';return;}
 source={object,live:mesh,base:mesh.clone(),tool};
 const prefix='base'+tool,name=tool;
 panel.id=prefix+'Session';apply.id=prefix+'Apply';cancel.id=prefix+'Cancel';feedback.id=prefix+'Feedback';
 range.id=prefix+(taper?'Size':'Angle');output.id=range.id+'Out';rangeLabel.textContent=taper?'End size':inflate?'Face offset':'Angle';
 title.textContent=name;apply.textContent='Apply '+name;
 panel.querySelector('#baseShearDirection').hidden=axial||inflate;
 panel.querySelector('#baseTaperDirection').hidden=!axial;
 panel.querySelector('#baseTaperFixRow').hidden=!(axial||bend);
 Array.from(direction.options).forEach((o,i)=>{o.textContent=bend?`${o.value[1].toUpperCase()} toward ${o.value[0].toUpperCase()}`:shearLabels[i];});
 const limit=inflate?INFLATE_LIMIT:bend?BEND_LIMIT:twist?TWIST_LIMIT:SHEAR_LIMIT;
 range.min=String(taper?TAPER_MIN:-limit);range.max=String(taper?TAPER_MAX:limit);
 range.value=taper?'60':inflate?'8':'20';direction.value='xy';axis.value='y';flip.checked=false;panel.hidden=false;
 if(!host().begin({id:ID,title:name,node:panel,subtitle:inflate?'Inward · Outward · Apply':taper?'End size · Axis · Apply':twist?'Angle · Axis · Apply':'Angle · Direction · Apply'}))return close();
 draw();frame=requestAnimationFrame(watch);refresh();
}
launch.addEventListener('click',()=>open('Shear'));
taperLaunch.addEventListener('click',()=>open('Taper'));
twistLaunch.addEventListener('click',()=>open('Twist'));
bendLaunch.addEventListener('click',()=>open('Bend'));
inflateLaunch.addEventListener('click',()=>open('Inflate'));
cancel.addEventListener('click',()=>close(toolTitle()+' cancelled.'));
for(const input of [direction,axis,flip])input.addEventListener('change',requestDraw);
range.addEventListener('input',requestDraw);
// Native range handles finger/keyboard. For Pencil, map the track directly
// so Safari/Chromium do not treat a stroke as a compatibility click.
let pen=null;
function movePen(e){
 const {left,width}=range.getBoundingClientRect();
 if(!width)return;
 const t=Math.min(1,Math.max(0,(e.clientX-left)/width));
 const min=Number(range.min),max=Number(range.max);
 range.value=String(Math.round(min+t*(max-min)));
 requestDraw();
}
range.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='pen'||!source)return;
 e.preventDefault();e.stopPropagation();
 pen=e.pointerId;range.setPointerCapture(pen);movePen(e);
});
range.addEventListener('pointermove',e=>{
 if(e.pointerId!==pen)return;
 e.preventDefault();e.stopPropagation();movePen(e);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])range.addEventListener(type,e=>{
 if(e.pointerId!==pen)return;
 if(type==='pointerup'){e.preventDefault();e.stopPropagation();}
 pen=null;
});
apply.addEventListener('click',()=>{
 if(!liveSource()||!unchanged())return close(toolTitle()+' cancelled because the active mesh changed.');
 if(queued){cancelAnimationFrame(queued);draw();}
 if(!candidate)return;
 const {object,live}=source,history=globalThis.__boxlabObjectHistory,name=toolTitle();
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
 announce(name+' applied · one Undo step.');
});
window.addEventListener('boxlab-tool-session-change',e=>{if(source&&e.detail?.id===ID&&!e.detail.active)close();refresh();});
window.addEventListener('boxlab-transform-end',()=>{if(source&&!unchanged())close(toolTitle()+' cancelled because the mesh changed.');});
window.addEventListener('keydown',e=>{if(source&&e.key==='Escape'){e.preventDefault();close(toolTitle()+' cancelled.');}});
drawer?.addEventListener('toggle',refresh);
document.addEventListener('change',e=>{if(e.target?.closest?.('#modifiersDrawer,#subdToggle'))queueMicrotask(refresh);});
document.addEventListener('click',e=>{if(e.target?.closest?.('#objectsDrawer,#modifiersDrawer,#selectionModes,#undoBtn,#redoBtn,#outliner'))queueMicrotask(refresh);});
