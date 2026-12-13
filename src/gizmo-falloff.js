// Settings only; drag maths, snapping, pivot and history stay in transform-upgrade.
import * as THREE from 'three';
import {placeToolSessionPanel} from './tool-session-panel-position.js?v=0.36.18.732';
import {gizmoFalloffWeights} from './gizmo-falloff-weights.js?v=0.36.18.1323';

let enabled=false,radius=2.5;
function editable(mesh){
 const o=globalThis.__boxlabObjectManager?.activeObject?.();
 return globalThis.__boxlabSelectionBridge?.mode?.()==='vertex'&&
  !globalThis.__boxlabObjectSelection?.multi&&!!o&&!!mesh&&
  mesh===globalThis.__boxlabBridgeState?.mesh&&mesh.vertices.length<=20000&&mesh.faces.length<=20000&&
  !o.locked&&o.kind!=='reference'&&!o.sourceId&&!o.arrayRecipe&&!o.booleanRecipe&&
  !o.curveProfile&&!o.retopoReferenceId&&!o.settings?.subd&&!Object.values(o.settings?.mirror||{}).some(Boolean)&&
  !mesh.uvs&&!mesh.faceUVs&&!mesh.uvLayers&&!o.materials&&!o.textures&&
  (!o.glbPassthrough||(o.glbPassthrough.source==='boxlab'&&o.glbPassthrough.version===1))&&
  !o.colourPaint&&!o.roughnessPaint&&!o.metalnessPaint&&!o.opacityPaint&&!o.normalPaint;
}
export function transformFalloff(mesh,ids,tool){
 return enabled&&['move','rotate','scale'].includes(tool)&&editable(mesh)?gizmoFalloffWeights(mesh,ids,radius):null;
}

const panel=document.createElement('section');
panel.id='gizmoFalloffPanel';panel.hidden=true;
panel.style.cssText='width:230px;padding:10px;background:#141820;color:#edf3fb;border:1px solid #637083;border-radius:10px;font-size:12px;pointer-events:auto';
panel.innerHTML='<strong>Vertex Falloff</strong><p><label><input type="checkbox" class="gf-enabled"/> Use Falloff</label></p><p><label>Radius <input type="number" min="0.001" step="any" inputmode="decimal" value="2.5" class="gf-radius" style="width:6em"/> units</label></p><output class="gf-count" role="status"></output><br/><small>Move, Rotate or Scale with the gizmo. Neighbours on the same mesh soften with distance.</small> <button type="button">Done</button>';
document.querySelector('#viewportWrap')?.append(panel);
placeToolSessionPanel(panel,{compact:true});
const check=panel.querySelector('.gf-enabled'),input=panel.querySelector('.gf-radius');
let preview=null;
function clearPreview(){
 if(!preview)return;
 preview.removeFromParent();
 preview.geometry.dispose();preview.material.dispose();preview=null;
}
function updatePreview(){
 clearPreview();
 const count=panel.querySelector('.gf-count');
 const s=globalThis.__boxlabBridgeState,ids=globalThis.__boxlabSelectionBridge?.indices?.()||[];
 if(!available()||!enabled){count.textContent='Falloff is off';return;}
 const weights=gizmoFalloffWeights(s.mesh,ids,radius);
 if(!weights){count.textContent='Mesh exceeds the Falloff limit';return;}
 const points=[],colors=[],cold=new THREE.Color(0x608bff),warm=new THREE.Color(0xffcb64);
 for(const [i,weight] of weights){
  points.push(...s.mesh.vertices[i].toArray());
  colors.push(...cold.clone().lerp(warm,weight).toArray());
 }
 const near=weights.size-new Set(ids).size;
 count.textContent=near?near+' neighbouring '+(near===1?'vertex':'vertices')+' in range':'No neighbours in range';
 if(!s.scene||!points.length)return;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 preview=new THREE.Points(geometry,new THREE.PointsMaterial({size:8,sizeAttenuation:false,vertexColors:true,depthTest:false,depthWrite:false}));
 preview.name='BoxLab Gizmo Falloff Preview';preview.renderOrder=17;s.scene.add(preview);
}
function close(){panel.hidden=true;clearPreview();}
function available(){return editable(globalThis.__boxlabBridgeState?.mesh)&&!!globalThis.__boxlabSelectionBridge?.indices?.().length;}
export function closeFalloffPanel(){close();}
globalThis.__boxlabGizmoFalloff={available,weights:transformFalloff,close:closeFalloffPanel,enabled:()=>enabled&&available(),toggle(){
 if(!available())return;
 if(!panel.hidden){close();return;}
 check.checked=enabled;input.value=String(radius);panel.hidden=false;updatePreview();
}};
input.addEventListener('change',()=>{const n=input.valueAsNumber;if(Number.isFinite(n)&&n>=.001)radius=n;else input.value=String(radius);updatePreview();});
check.addEventListener('change',()=>{enabled=check.checked;updatePreview();});
panel.querySelector('button').addEventListener('click',close);
panel.addEventListener('pointerdown',e=>e.stopPropagation(),true);
window.addEventListener('boxlab-bridge-state',()=>{if(!panel.hidden)close();});
window.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!e.target?.closest?.('[data-gizmo-action="falloff"]'))close();},true);
