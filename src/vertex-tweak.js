import * as THREE from 'three';
import {surfaceTweakWeights,applyTweak,tweakHalfInfluenceRadius} from './vertex-tweak-core.js?v=0.36.18.1270';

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
let armed=false,stroke=null,resizing=null,lastPoint=null,heatMesh=null,previewFrame=0;
const state=()=>globalThis.__boxlabBridgeState,manager=()=>globalThis.__boxlabObjectManager;
const valid=()=>armed&&globalThis.__boxlabSelectionBridge?.mode?.()==='vertex'&&!globalThis.__boxlabViewportPaint?.active&&!globalThis.__boxlabRetopo?.active&&!globalThis.__boxlabUVWorkspace?.active;
const editable=()=>{const o=manager()?.activeObject?.();return o&&!o.locked&&o.kind!=='reference'&&!o.sourceId&&!o.booleanRecipe&&!o.arrayRecipe&&!o.curveProfile&&!o.settings?.subd&&!Object.values(o.settings?.mirror||{}).some(Boolean);};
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
function stop(cancel=false){if(!stroke)return;const d=stroke;stroke=null;dragGuide.hidden=true;if(cancel&&d.changed){for(let i=0;i<d.m.vertices.length;i++)d.m.vertices[i].copy(d.before.vertices[i]);}if(d.changed){if(previewFrame)flushPreview();else if(cancel)render();if(!cancel)globalThis.__boxlabHistory?.push(d.before);}clearHeat();state().controls.enabled=d.controls;try{canvas.releasePointerCapture(d.id);}catch{}if(!cancel&&d.changed)document.querySelector('#selectionStatus').textContent='Soft Tweak committed · Undo restores the stroke';}
function disarm(){stop(true);armed=false;dragGuide.hidden=true;button.setAttribute('aria-pressed','false');button.textContent='Soft Tweak';row.removeAttribute('data-floating');tools?.appendChild(row);ring.hidden=true;clearHeat();}
button.addEventListener('click',()=>{if(armed){disarm();return;}if(globalThis.__boxlabSelectionBridge?.mode?.()!=='vertex'||!editable())return;document.dispatchEvent(new CustomEvent('boxlab-direct-tool-exclusive',{detail:{tool:'vertex-tweak'}}));armed=true;button.setAttribute('aria-pressed','true');button.textContent='Done Tweak';row.dataset.floating='true';document.querySelector('#viewportWrap')?.appendChild(row);});
slider.addEventListener('input',()=>{readout.textContent=radius()+' px';if(lastPoint&&armed)ringAt(lastPoint.x,lastPoint.y);});
strength.addEventListener('input',()=>{strengthOut.textContent=strength.value+'%';});
falloff.addEventListener('input',()=>{falloffOut.textContent=falloff.value;if(lastPoint&&armed&&!stroke)ringAt(lastPoint.x,lastPoint.y);});
canvas.addEventListener('pointermove',e=>{if(!valid()||stroke||resizing)return;if(e.pointerType==='pen'||e.pointerType==='mouse')ringAt(e.clientX,e.clientY);},true);
canvas.addEventListener('pointerleave',()=>{if(!stroke&&!resizing)ring.hidden=true;});
canvas.addEventListener('pointerdown',e=>{
 if(stroke&&e.pointerId!==stroke.id){stop(true);return;}
 if(!valid()||!editable()||!e.isPrimary||e.button!==0||stroke||resizing)return;
 const hit=surface(e);if(!hit)return;
 e.preventDefault();e.stopImmediatePropagation();
 const s=state(),m=s.mesh,original=m.clone(),centre=hit.point.clone(),body=hit.object;body.updateWorldMatrix(true,false);
 const inverse=body.matrixWorld.clone().invert();
 const r=canvas.getBoundingClientRect(),distance=s.camera.position.distanceTo(centre),span=s.camera.isPerspectiveCamera?2*distance*Math.tan(THREE.MathUtils.degToRad(s.camera.fov)/2)/r.height:(s.camera.top-s.camera.bottom)/s.camera.zoom/r.height;
 const selectedFalloff=Number(falloff.value);
 const weights=surfaceTweakWeights(m,m.vertices.map(v=>v.clone().applyMatrix4(body.matrixWorld)),centre,Math.max(1e-8,span*radius()),hit.faceIndex,selectedFalloff);
 if(!weights.some(w=>w>0)){document.querySelector('#selectionStatus').textContent='Soft Tweak · increase radius to reach a vertex';return;}
 const normal=new THREE.Vector3();s.camera.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,centre);
 const start=onPlane(e);if(!start)return;
 stroke={id:e.pointerId,m,before:original,object:manager()?.activeId,centre,start,weights,inverse,strength:Number(strength.value)/100,falloff:selectedFalloff,radius:radius(),changed:false,controls:s.controls.enabled,x:e.clientX,y:e.clientY};ringAt(e.clientX,e.clientY);heat(m,weights.map(w=>w*stroke.strength),body);
 try{canvas.setPointerCapture(e.pointerId);}catch{}
},true);
canvas.addEventListener('pointermove',e=>{if(!stroke||e.pointerId!==stroke.id)return;e.preventDefault();e.stopImmediatePropagation();const d=stroke;if(state()?.mesh!==d.m||manager()?.activeId!==d.object||!valid()){stop(true);disarm();return;}if(!d.changed&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;const point=onPlane(e);if(!point)return;if(!d.changed)state().controls.enabled=false;d.changed=true;const delta=point.sub(d.start).applyMatrix3(new THREE.Matrix3().setFromMatrix4(d.inverse)).multiplyScalar(d.strength);applyTweak(d.m.vertices,d.before.vertices,d.weights,delta);ringAt(d.x,d.y);guideAt(d.x,d.y,e.clientX,e.clientY);requestPreview();},true);
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{if(!stroke||stroke.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();stop(type==='pointercancel');},true);
window.addEventListener('boxlab-bridge-state',()=>{if(armed&&(!valid()||!editable()))disarm();});
document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(()=>{if(armed&&!valid())disarm();}));
document.addEventListener('boxlab-direct-tool-exclusive',e=>{if(armed&&e.detail?.tool!=='vertex-tweak')disarm();});
window.addEventListener('blur',()=>{stop(true);ring.hidden=true;});
window.addEventListener('pagehide',()=>{stop(true);ring.hidden=true;});
globalThis.__boxlabVertexTweak={get active(){return valid();},beginBrushResize(){if(!valid()||stroke)return false;resizing={radius:radius()};const r=canvas.getBoundingClientRect();ringAt(lastPoint?.x??r.left+r.width/2,lastPoint?.y??r.top+r.height/2);return true;},updateBrushResize(dy){if(!resizing)return;slider.value=String(Math.max(12,Math.min(240,Math.round(resizing.radius*Math.exp(-dy/120)))));slider.dispatchEvent(new Event('input'));},endBrushResize(cancel=false){if(cancel){slider.value=String(resizing?.radius??radius());slider.dispatchEvent(new Event('input'));}resizing=null;ring.hidden=true;},disarm};
