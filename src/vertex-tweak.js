import {createRefineBrushPlan,applyRefineBrushDab} from './component-refine-brush-core.js?v=0.36.18.1342';
import * as THREE from 'three';
import {surfaceTweakWeights,applyTweak,tweakHalfInfluenceRadius,activeTweakIndices} from './vertex-tweak-core.js?v=0.36.18.1273';

const canvas=document.querySelector('#viewport'),tools=document.querySelector('[data-mode-tools="vertex"]');
const row=document.createElement('div');row.className='vertex-tweak-controls';
row.innerHTML='<button type="button" id="vertexTweakBtn" aria-pressed="false">Soft Tweak</button><label>Radius <input type="range" min="12" max="240" value="120" aria-label="Soft Tweak brush radius"><output>120 px</output></label><label>Strength <input type="range" min="10" max="100" value="100" aria-label="Soft Tweak strength"><output>100%</output></label><label>Falloff <input type="range" min="0" max="100" value="50" aria-label="Soft Tweak falloff"><output>50</output></label><small>Drag surface to tweak · three-finger vertical drag resizes</small>';
tools?.appendChild(row);
const button=row.querySelector('button'),slider=row.querySelector('input[aria-label="Soft Tweak brush radius"]'),readout=slider.nextElementSibling,strength=row.querySelector('input[aria-label="Soft Tweak strength"]'),strengthOut=strength.nextElementSibling,falloff=row.querySelector('input[aria-label="Soft Tweak falloff"]'),falloffOut=falloff.nextElementSibling;
const style=document.createElement('style');style.textContent='.vertex-tweak-controls{display:grid;gap:6px;margin:8px 0;padding:8px;border:1px solid #637f9b66;border-radius:9px;background:#152030}.vertex-tweak-controls[data-floating=true]{position:fixed;top:calc(var(--boxlab-topbar-h,60px) + 12px);right:12px;z-index:72;width:min(260px,calc(100vw - 24px));box-sizing:border-box;box-shadow:0 8px 25px #0009;pointer-events:auto;touch-action:auto}.vertex-tweak-controls label{display:grid;grid-template-columns:52px 1fr 45px;align-items:center;gap:6px;font-size:11px}.vertex-tweak-controls small{font-size:10px;color:#a9bed0}.vertex-tweak-controls #vertexTweakBtn[aria-pressed=true]{background:#245b91;color:#fff;border-color:#83bfff}#vertexTweakRing{position:fixed;z-index:70;pointer-events:none;border:2px solid #69d9ff;border-radius:50%;box-shadow:0 0 0 1px #0b2532,0 0 12px #4fd4ff66;transform:translate(-50%,-50%);background:radial-gradient(circle,#ff63222e 0%,#ffcf0020 45%,#3989ff10 80%,transparent 100%)}#vertexTweakRing::after{content:\"\";position:absolute;top:50%;left:50%;width:var(--tweak-half-radius);height:var(--tweak-half-radius);box-sizing:border-box;border:1px dashed #e5f3ffbb;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none}#vertexTweakDragGuide{position:fixed;z-index:71;pointer-events:none;height:2px;background:#8adfff;box-shadow:0 0 6px #4fc7ff;transform-origin:left center}#vertexTweakDragGuide::after{content:\"\";position:absolute;right:-4px;top:-3px;width:8px;height:8px;border-radius:50%;background:#e7f9ff;box-shadow:0 0 6px #6ad6ff}#vertexTweakDragGuide[hidden]{display:none!important}#vertexTweakRing[hidden]{display:none!important}';document.head.appendChild(style);
const ring=document.createElement('div');ring.id='vertexTweakRing';ring.hidden=true;document.body.appendChild(ring);
const dragGuide=document.createElement('div');dragGuide.id='vertexTweakDragGuide';dragGuide.hidden=true;document.body.appendChild(dragGuide);
function guideAt(x0,y0,x1,y1){dragGuide.style.left=x0+'px';dragGuide.style.top=y0+'px';dragGuide.style.width=Math.hypot(x1-x0,y1-y0)+'px';dragGuide.style.transform='rotate('+Math.atan2(y1-y0,x1-x0)+'rad)';dragGuide.hidden=false;}
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane();
const heatMaterial=new THREE.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'attribute float heat; varying float vHeat; void main(){vHeat=heat;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying float vHeat; void main(){if(vHeat<0.005)discard;vec3 cold=vec3(0.08,0.45,1.0),warm=vec3(1.0,0.88,0.08),hot=vec3(1.0,0.18,0.05);vec3 colour=vHeat<0.5?mix(cold,warm,vHeat*2.0):mix(warm,hot,(vHeat-0.5)*2.0);gl_FragColor=vec4(colour,0.68*smoothstep(0.0,0.25,vHeat));}'});
let armed=false,brushMode=null,kind='tweak',stroke=null,resizing=null,lastPoint=null,heatMesh=null,previewFrame=0;
const state=()=>globalThis.__boxlabBridgeState,manager=()=>globalThis.__boxlabObjectManager;
const mode=()=>globalThis.__boxlabSelectionBridge?.mode?.();
const component=()=>['vertex','edge','face'].includes(mode());
const valid=()=>armed&&mode()===brushMode&&!globalThis.__boxlabViewportPaint?.active&&!globalThis.__boxlabRetopo?.active&&!globalThis.__boxlabUVWorkspace?.active;
const editable=()=>{const o=manager()?.activeObject?.();return o&&!o.locked&&o.kind!=='reference'&&!o.sourceId&&!o.booleanRecipe&&!o.arrayRecipe&&!o.curveProfile&&!(o.settings?.meshRelax>0||o.settings?.meshSmooth>0)&&!o.settings?.subd&&!Object.values(o.settings?.mirror||{}).some(Boolean);};
const quiet=()=>!globalThis.__boxlabViewportPaint?.active&&!globalThis.__boxlabRetopo?.active&&
 !globalThis.__boxlabUVWorkspace?.active&&!globalThis.__boxlabToolSession?.isActive?.()&&!globalThis.__boxlabMeshHealth?.active;
const refineReady=()=>{const o=manager()?.activeObject?.(),m=state()?.mesh;return editable()&&quiet()&&!(globalThis.__boxlabObjectSelection?.ids?.size>1)&&
  m?.faces?.length>0&&m?.faces?.length<=8000&&m?.vertices?.length<=8000&&
  !o.colourPaint&&!o.roughnessPaint&&!o.metalnessPaint&&!o.opacityPaint&&!o.normalPaint&&!o.materials&&!o.textures&&
  (!o.glbPassthrough||o.glbPassthrough.source==='boxlab');};
const launch=document.createElement('button');launch.type='button';launch.id='componentBrushesBtn';launch.textContent='Brushes';
launch.setAttribute('aria-expanded','false');launch.style.cssText='min-height:40px;padding:4px 7px;';
launch.hidden=true;document.querySelector('#viewportWrap')?.appendChild(launch);
const menu=document.createElement('div');menu.id='componentBrushMenu';menu.className='vertex-tweak-controls';menu.dataset.floating='true';
menu.innerHTML='<button type="button" id="componentTweakBrush">Soft Tweak</button><button type="button" id="componentRelaxBrush">Relax Brush</button><button type="button" id="componentSmoothBrush">Smooth Brush</button><button type="button" id="componentPinSelected">Pin Selected</button><button type="button" id="componentClearPins">Clear Pins</button><small id="componentPinCount" aria-live="polite"></small><button type="button" id="componentBrushClose">Close</button>';
document.querySelector('#viewportWrap')?.append(menu);
const menuCSS=document.createElement('style');menuCSS.textContent='#componentBrushMenu[hidden],#componentBrushesBtn[hidden]{display:none!important}#componentBrushMenu button{min-height:42px}';
document.head.append(menuCSS);
const pinsByObject=new WeakMap();
const pinMaterial=new THREE.PointsMaterial({color:0x65ffb4,size:10,sizeAttenuation:false,depthWrite:false,depthTest:true});
let pinDots=null;
const topology=m=>m.vertices.length+'|'+m.faces.map(f=>f.join(',')).join(';');
function currentPins(){
 const m=state()?.mesh,o=manager()?.activeObject?.(),p=m&&o&&pinsByObject.get(o);
 if(!p)return null;
 if(p.topology!==topology(m)){pinsByObject.delete(o);return null;}
 return p.ids;
}
function selectedPinVertices(){
 const m=state()?.mesh,ids=globalThis.__boxlabSelectionBridge?.indices?.()||[];
 if(!m)return [];
 return [...new Set(mode()==='vertex'?ids:mode()==='edge'?ids.flatMap(i=>{
  const edge=m.edges()[i];return edge?[edge.a,edge.b]:[];
 }):mode()==='face'?ids.flatMap(i=>m.faces[i]||[]):[])].filter(i=>m.vertices[i]);
}
function syncPins(){
 const scene=state()?.scene;
 if(pinDots){pinDots.removeFromParent();pinDots.geometry.dispose();pinDots=null;}
 const ids=component()&&editable()?currentPins():null;
 const body=state()?.root?.children?.find(o=>o.visible&&o.userData?.kind==='body');
 if(scene&&body&&ids?.size){
  body.updateWorldMatrix(true,false);
  const geometry=new THREE.BufferGeometry().setFromPoints([...ids].map(i=>state().mesh.vertices[i].clone().applyMatrix4(body.matrixWorld)));
  pinDots=new THREE.Points(geometry,pinMaterial);pinDots.renderOrder=100;scene.add(pinDots);
 }
 if(!menu.hidden){
  menu.querySelector('#componentTweakBrush').hidden=mode()!=='vertex';
  menu.querySelector('#componentPinSelected').disabled=!refineReady()||!selectedPinVertices().length;
  menu.querySelector('#componentClearPins').disabled=!ids?.size;
  menu.querySelector('#componentPinCount').textContent=ids?.size?ids.size+' pinned vertices':'No pins';
 }
}
menu.querySelector('#componentPinSelected').addEventListener('click',()=>{
 if(!refineReady())return;
 const m=state().mesh,o=manager().activeObject(),ids=new Set([...(currentPins()||[]),...selectedPinVertices()]);
 if(ids.size)pinsByObject.set(o,{ids,topology:topology(m)});
 syncPins();
});
menu.querySelector('#componentClearPins').addEventListener('click',()=>{pinsByObject.delete(manager()?.activeObject?.());syncPins();});
menu.querySelector('#componentTweakBrush').addEventListener('click',()=>arm('tweak'));
menu.querySelector('#componentBrushClose').addEventListener('click',()=>menuOpen(false));
const brushHelp=row.querySelector('small');
const edgeControl=document.createElement('label');
edgeControl.style.cssText='grid-template-columns:auto 1fr;min-height:40px';
edgeControl.innerHTML='<input type="checkbox" id="smoothProtectEdges"> <span>Protect Sharp Edges</span>';
const edgeAngleControl=document.createElement('label');
edgeAngleControl.innerHTML='<span>Bend Limit</span><input type="range" id="smoothBendLimit" min="5" max="180" value="47" aria-label="Smooth bend limit" aria-describedby="smoothBendHint"><output for="smoothBendLimit">47°</output><small id="smoothBendHint" style="grid-column:1/-1">Bends above this angle stay sharp.</small>';
const edgeProtect=edgeControl.querySelector('input'),edgeAngle=edgeAngleControl.querySelector('input'),edgeAngleOut=edgeAngleControl.querySelector('output');
function syncEdgeControl(){
 const smooth=armed&&kind==='smooth';
 edgeControl.hidden=!smooth;edgeControl.style.display=smooth?'':'none';
 const angle=smooth&&edgeProtect.checked;
 edgeAngleControl.hidden=!angle;edgeAngleControl.style.display=angle?'':'none';
 edgeAngleOut.textContent=edgeAngle.value+'°';
 edgeAngle.setAttribute('aria-valuetext',edgeAngle.value+' degrees');
}
row.insertBefore(edgeControl,brushHelp);
row.insertBefore(edgeAngleControl,edgeControl.nextSibling);
edgeProtect.addEventListener('change',syncEdgeControl);
edgeAngle.addEventListener('input',syncEdgeControl);
function menuOpen(open){menu.hidden=!open;launch.setAttribute('aria-expanded',String(open));if(open)syncPins();}
menuOpen(false);
syncEdgeControl();
function syncLauncher(){if(!component()||!quiet())menuOpen(false);syncPins();}
function arm(which){
 if(which==='tweak'?(mode()!=='vertex'||!editable()):(!component()||!refineReady()))return false;
 document.dispatchEvent(new CustomEvent('boxlab-direct-tool-exclusive',{detail:{tool:'vertex-tweak'}}));
 kind=which;brushMode=mode();armed=true;menuOpen(false);
 button.setAttribute('aria-pressed','true');button.textContent=which==='tweak'?'Done Tweak':which==='relax'?'Done Relax':'Done Smooth';
 brushHelp.textContent=which==='tweak'?'Drag surface to tweak · three-finger vertical drag resizes':'Brush with Pencil · fingers navigate · one Undo per stroke';
 syncEdgeControl();
 row.dataset.floating='true';document.querySelector('#viewportWrap')?.appendChild(row);
 return true;
}
launch.addEventListener('click',()=>{
 if(!component()||!quiet())return;if(armed)disarm();
 menuOpen(menu.hidden);
});
for(const name of ['Relax','Smooth'])menu.querySelector('#component'+name+'Brush').addEventListener('click',()=>{
 if(!arm(name.toLowerCase()))document.querySelector('#selectionStatus').textContent='Brushes need one unpainted Base mesh (up to 8,000 vertices and faces)';
});
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest?.('[data-tool-target],#componentBrushesBtn,#componentBrushMenu'))menuOpen(false);},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&armed&&kind!=='tweak'){e.preventDefault();disarm();}});
syncLauncher();
function radius(){return Number(slider.value);}
function ringAt(x,y){lastPoint={x,y};ring.style.left=x+'px';ring.style.top=y+'px';const brushRadius=stroke?.radius??radius();ring.style.width=ring.style.height=brushRadius*2+'px';ring.style.setProperty('--tweak-half-radius',brushRadius*2*tweakHalfInfluenceRadius(stroke?.falloff??falloff.value)+'px');ring.hidden=false;}
function render(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}
function requestPreview(){if(previewFrame)return;previewFrame=requestAnimationFrame(()=>{previewFrame=0;render();if(stroke)updateHeat(stroke.m);});}
function flushPreview(){if(!previewFrame)return;cancelAnimationFrame(previewFrame);previewFrame=0;render();if(stroke)updateHeat(stroke.m);}
function clearHeat(){if(heatMesh){heatMesh.parent?.remove(heatMesh);heatMesh.geometry.dispose();heatMesh=null;}}
function heat(m,weights,body){clearHeat();const ids=[];for(const face of m.faces||[])for(let j=1;j<face.length-1;j++){const tri=[face[0],face[j],face[j+1]];if(tri.some(i=>weights[i]>0))ids.push(...tri);}if(!ids.length)return;
 const geometry=new THREE.BufferGeometry(),position=new Float32Array(ids.length*3),intensity=new Float32Array(ids.map(i=>weights[i]));geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('heat',new THREE.BufferAttribute(intensity,1));
 heatMesh=new THREE.Mesh(geometry,heatMaterial);heatMesh.frustumCulled=false;heatMesh.renderOrder=100;heatMesh.matrixAutoUpdate=false;heatMesh.matrix.copy(body.matrixWorld);heatMesh.userData.vertexIds=ids;state().scene.add(heatMesh);updateHeat(m);
}
function updateHeat(m){if(!heatMesh)return;const a=heatMesh.geometry.attributes.position,ids=heatMesh.userData.vertexIds;for(let i=0;i<ids.length;i++){const p=m.vertices[ids[i]];a.setXYZ(i,p.x,p.y,p.z);}a.needsUpdate=true;}
function surface(e){const s=state(),r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(pointer,s.camera);return ray.intersectObjects(s.root?.children?.filter(o=>o.visible&&o.userData?.kind==='body')||[],false)[0]||null;}
function onPlane(e){const s=state(),r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(pointer,s.camera);return ray.ray.intersectPlane(plane,new THREE.Vector3());}
function stop(cancel=false){if(!stroke)return;const d=stroke;stroke=null;dragGuide.hidden=true;if(cancel&&d.changed){if(state()?.mesh===d.m&&manager()?.activeId===d.object)for(let i=0;i<d.m.vertices.length;i++)d.m.vertices[i].copy(d.before.vertices[i]);}if(d.changed){if(previewFrame)flushPreview();else if(cancel)render();if(!cancel)globalThis.__boxlabHistory?.push(d.before);}clearHeat();state().controls.enabled=d.controls;try{canvas.releasePointerCapture(d.id);}catch{}if(!cancel&&d.changed)document.querySelector('#selectionStatus').textContent=(d.refine?d.kind==='relax'?'Relax':'Smooth':'Soft Tweak')+' committed · Undo restores the stroke';}
function disarm(){stop(true);armed=false;dragGuide.hidden=true;syncEdgeControl();button.setAttribute('aria-pressed','false');button.textContent='Soft Tweak';brushHelp.textContent='Drag surface to tweak · three-finger vertical drag resizes';row.removeAttribute('data-floating');tools?.appendChild(row);ring.hidden=true;clearHeat();}
button.addEventListener('click',()=>{
 if(!armed){arm('tweak');return;}
 const returnToBrushes=kind!=='tweak'&&valid();
 disarm();
 // Only the explicit Done action returns to the menu. Mode switches,
 // Escape and other tools still disarm without opening a panel.
 if(returnToBrushes&&component()&&quiet())menuOpen(true);
});
slider.addEventListener('input',()=>{readout.textContent=radius()+' px';if(lastPoint&&armed)ringAt(lastPoint.x,lastPoint.y);});
strength.addEventListener('input',()=>{strengthOut.textContent=strength.value+'%';});
falloff.addEventListener('input',()=>{falloffOut.textContent=falloff.value;if(lastPoint&&armed&&!stroke)ringAt(lastPoint.x,lastPoint.y);});
canvas.addEventListener('pointermove',e=>{if(!valid()||stroke||resizing)return;if(e.pointerType==='pen'||e.pointerType==='mouse')ringAt(e.clientX,e.clientY);},true);
canvas.addEventListener('pointerleave',()=>{if(!stroke&&!resizing)ring.hidden=true;});
function brushDown(e){
 if(e.target!==canvas)return;
 if(stroke&&e.pointerId!==stroke.id){stop(true);return;}
 if(!valid()||!editable()||!e.isPrimary||e.button!==0||stroke||resizing||(kind!=='tweak'&&(e.pointerType==='touch'||!refineReady())))return;
 const hit=surface(e);if(!hit)return;
 e.preventDefault();e.stopImmediatePropagation();
 const s=state(),m=s.mesh,original=m.clone(),centre=hit.point.clone(),body=hit.object;body.updateWorldMatrix(true,false);
 const inverse=body.matrixWorld.clone().invert();
 const r=canvas.getBoundingClientRect(),distance=s.camera.position.distanceTo(centre),span=s.camera.isPerspectiveCamera?2*distance*Math.tan(THREE.MathUtils.degToRad(s.camera.fov)/2)/r.height:(s.camera.top-s.camera.bottom)/s.camera.zoom/r.height;
 const selectedFalloff=Number(falloff.value);
 const weights=surfaceTweakWeights(m,m.vertices.map(v=>v.clone().applyMatrix4(body.matrixWorld)),centre,Math.max(1e-8,span*radius()),hit.faceIndex,selectedFalloff);
 if(kind!=='tweak'){
  const plan=createRefineBrushPlan(m);if(!plan)return;
  stroke={id:e.pointerId,m,before:original,object:manager()?.activeId,refine:plan,kind,changed:false,controls:s.controls.enabled,
    strength:Number(strength.value)/100,falloff:selectedFalloff,radius:radius(),pins:currentPins(),bendAngle:kind==='smooth'&&edgeProtect.checked?Number(edgeAngle.value):null};s.controls.enabled=false;
  ringAt(e.clientX,e.clientY);refineDab(stroke,e,hit,weights);
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  return;
 }
 if(!weights.some(w=>w>0)){document.querySelector('#selectionStatus').textContent='Soft Tweak · increase radius to reach a vertex';return;}
 const normal=new THREE.Vector3();s.camera.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,centre);
 const start=onPlane(e);if(!start)return;
 stroke={id:e.pointerId,m,before:original,indices:activeTweakIndices(weights),object:manager()?.activeId,centre,start,weights,inverse,strength:Number(strength.value)/100,falloff:selectedFalloff,radius:radius(),changed:false,controls:s.controls.enabled,x:e.clientX,y:e.clientY};ringAt(e.clientX,e.clientY);heat(m,weights.map(w=>w*stroke.strength),body);
 try{canvas.setPointerCapture(e.pointerId);}catch{}
}
window.addEventListener('pointerdown',e=>{if(kind!=='tweak')brushDown(e);},true);
canvas.addEventListener('pointerdown',e=>{if(kind==='tweak')brushDown(e);},true);
function refineDab(d,e,hit,weights=null){
 if(!hit||!Number.isInteger(hit.faceIndex))return;
 if(d.last&&((e.timeStamp-d.last.time<30)||Math.hypot(e.clientX-d.last.x,e.clientY-d.last.y)<3))return;
 d.last={time:e.timeStamp,x:e.clientX,y:e.clientY};
 const s=state(),body=hit.object;body.updateWorldMatrix(true,false);
 const r=canvas.getBoundingClientRect(),distance=s.camera.position.distanceTo(hit.point);
 const span=s.camera.isPerspectiveCamera?2*distance*Math.tan(THREE.MathUtils.degToRad(s.camera.fov)/2)/r.height:(s.camera.top-s.camera.bottom)/s.camera.zoom/r.height;
 weights??=surfaceTweakWeights(d.m,d.m.vertices.map(v=>v.clone().applyMatrix4(body.matrixWorld)),hit.point,Math.max(1e-8,span*d.radius),hit.faceIndex,d.falloff);
 const inverse=body.matrixWorld.clone().invert(),eye=s.camera.position.clone().applyMatrix4(inverse),ortho=s.camera.isOrthographicCamera?s.camera.getWorldDirection(new THREE.Vector3()).negate().transformDirection(inverse):null;
 const pressure=e.pointerType==='pen'&&e.pressure>0?e.pressure:.5;
 if(applyRefineBrushDab(d.m,d.refine,weights,{kind:d.kind,pins:d.pins,bendAngle:d.bendAngle,strength:d.strength*(.35+.65*pressure),view:p=>ortho||eye.clone().sub(p).normalize()})){
   d.changed=true;requestPreview();
 }
}
function brushMove(e){if(!stroke||e.pointerId!==stroke.id)return;e.preventDefault();e.stopImmediatePropagation();const d=stroke;if(state()?.mesh!==d.m||manager()?.activeId!==d.object||!valid()){stop(true);disarm();return;}if(d.refine){ringAt(e.clientX,e.clientY);refineDab(d,e,surface(e));return;}if(!d.changed&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;const point=onPlane(e);if(!point)return;if(!d.changed)state().controls.enabled=false;d.changed=true;const delta=point.sub(d.start).applyMatrix3(new THREE.Matrix3().setFromMatrix4(d.inverse)).multiplyScalar(d.strength);applyTweak(d.m.vertices,d.before.vertices,d.weights,delta,d.indices);ringAt(d.x,d.y);guideAt(d.x,d.y,e.clientX,e.clientY);requestPreview();}
window.addEventListener('pointermove',e=>{if(stroke?.refine)brushMove(e);},true);
canvas.addEventListener('pointermove',e=>{if(!stroke?.refine)brushMove(e);},true);
function brushEnd(e){if(!stroke||stroke.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();stop(e.type==='pointercancel');}
for(const type of ['pointerup','pointercancel']){
 window.addEventListener(type,e=>{if(stroke?.refine)brushEnd(e);},true);
 canvas.addEventListener(type,e=>{if(!stroke?.refine)brushEnd(e);},true);
}
window.addEventListener('boxlab-bridge-state',()=>{if(armed&&(!valid()||!editable()))disarm();syncLauncher();});
document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(()=>{if(armed&&!valid())disarm();syncLauncher();}));
document.addEventListener('boxlab-direct-tool-exclusive',e=>{if(armed&&e.detail?.tool!=='vertex-tweak')disarm();});
window.addEventListener('blur',()=>{stop(true);ring.hidden=true;});
window.addEventListener('pagehide',()=>{stop(true);ring.hidden=true;});
globalThis.__boxlabVertexTweak={get active(){return valid();},beginBrushResize(){if(!valid()||stroke)return false;resizing={radius:radius()};const r=canvas.getBoundingClientRect();ringAt(lastPoint?.x??r.left+r.width/2,lastPoint?.y??r.top+r.height/2);return true;},updateBrushResize(dy){if(!resizing)return;slider.value=String(Math.max(12,Math.min(240,Math.round(resizing.radius*Math.exp(-dy/120)))));slider.dispatchEvent(new Event('input'));},endBrushResize(cancel=false){if(cancel){slider.value=String(resizing?.radius??radius());slider.dispatchEvent(new Event('input'));}resizing=null;ring.hidden=true;},disarm};
