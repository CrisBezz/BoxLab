// Settings only; drag maths, snapping, pivot and history stay in transform-upgrade.
import * as THREE from 'three';
import {placeToolSessionPanel} from './tool-session-panel-position.js?v=0.36.18.732';
import {gizmoFalloffDistances,weightsInRadius,falloffRadiusAt} from './gizmo-falloff-weights.js?v=0.36.18.1326';

// Keep opting in for one component mode from softening another mode by surprise.
const enabledModes=new Set();
let level=75;
const mode=()=>globalThis.__boxlabSelectionBridge?.mode?.();
const supportsMove=m=>['vertex','edge','face'].includes(m);
function setEnabled(on){const m=mode();if(supportsMove(m)){if(on)enabledModes.add(m);else enabledModes.delete(m);}}
function editable(mesh){
 const o=globalThis.__boxlabObjectManager?.activeObject?.();
 return supportsMove(mode())&&
  !globalThis.__boxlabObjectSelection?.multi&&!!o&&!!mesh&&
  mesh===globalThis.__boxlabBridgeState?.mesh&&mesh.vertices.length<=20000&&mesh.faces.length<=20000&&
  !o.locked&&o.kind!=='reference'&&!o.sourceId&&!o.arrayRecipe&&!o.booleanRecipe&&
  !o.curveProfile&&!o.retopoReferenceId&&!o.settings?.subd&&!Object.values(o.settings?.mirror||{}).some(Boolean)&&
  !mesh.uvs&&!mesh.faceUVs&&!mesh.uvLayers&&!o.materials&&!o.textures&&
  (!o.glbPassthrough||(o.glbPassthrough.source==='boxlab'&&o.glbPassthrough.version===1))&&
  !o.colourPaint&&!o.roughnessPaint&&!o.metalnessPaint&&!o.opacityPaint&&!o.normalPaint;
}
export function transformFalloff(mesh,ids,tool){
 const m=mode();
 if(!enabledModes.has(m)||!(tool==='move'||m==='vertex'&&['rotate','scale'].includes(tool))||!editable(mesh))return null;
 if(level===0)return new Map(ids.map(i=>[i,1]));
 const extent=meshExtent(mesh);
 if(!extent)return null;
 const radius=falloffRadiusAt(extent,level);
 return weightsInRadius(gizmoFalloffDistances(mesh,ids,radius),radius);
}

function meshExtent(mesh){
 const bounds=new THREE.Box3().setFromPoints(mesh.vertices);
 const extent=bounds.getSize(new THREE.Vector3()).length();
 return Number.isFinite(extent)?extent:0;
}

const panel=document.createElement('section');
panel.id='gizmoFalloffPanel';panel.hidden=true;
panel.style.cssText='width:294px;padding:10px;background:#141820;color:#edf3fb;border:1px solid #637083;border-radius:10px;font-size:12px;pointer-events:auto';
panel.innerHTML='<strong>Vertex Falloff</strong><p class="gf-scope" hidden>For Move only.</p><p><label><input type="checkbox" class="gf-enabled"/> Use Falloff</label></p><label style="display:block">Falloff reach<input type="range" min="0" max="100" step="1" value="75" class="gf-reach" style="display:block;width:100%;height:44px;touch-action:none;accent-color:#86aaff;margin:0"/></label><div aria-hidden="true" style="display:flex;justify-content:space-between;color:#bec9d7">Selected only<span>Wider</span></div><p><output class="gf-count"></output></p><small>Amber is strongest. Blue is weaker.</small> <button type="button" style="min-height:40px">Done</button>';
document.querySelector('#viewportWrap')?.append(panel);
placeToolSessionPanel(panel,{compact:true});
const check=panel.querySelector('.gf-enabled'),input=panel.querySelector('.gf-reach');
let preview=null,frame=0,reach=null;
function clearPreview(){
 if(!preview)return;
 preview.removeFromParent();
 preview.geometry.dispose();preview.material.dispose();preview=null;
}
function updatePreview(){
 clearPreview();
 const count=panel.querySelector('.gf-count');
 const s=globalThis.__boxlabBridgeState,m=mode();
 if(!available()||!enabledModes.has(m)){count.textContent='Falloff is off';return;}
 if(!reach){
  const selected=globalThis.__boxlabSelectionBridge.indices();
  const seeds=globalThis.__boxlabTransformUpgrade.selectionVertices(s.mesh,m,selected);
  const extent=meshExtent(s.mesh);
  reach={extent,seeds,distances:seeds.length&&extent?gizmoFalloffDistances(s.mesh,seeds,falloffRadiusAt(extent,100)):null};
 }
 if(!reach.seeds.length){count.textContent='Nothing selected';return;}
 const weights=weightsInRadius(reach.distances,falloffRadiusAt(reach.extent,level));
 if(!weights){count.textContent='Mesh exceeds the Falloff limit';return;}
 const points=[],colors=[],cold=new THREE.Color(0x608bff),warm=new THREE.Color(0xffcb64),colour=new THREE.Color();
 for(const [i,weight] of weights){
  points.push(...s.mesh.vertices[i].toArray());
  colors.push(...colour.copy(cold).lerp(warm,weight).toArray());
 }
 const near=weights.size-reach.seeds.length;
 count.textContent=near?near+' neighbouring '+(near===1?'vertex':'vertices')+' in range':'No neighbours in range';
 if(!s.scene||!points.length)return;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 preview=new THREE.Points(geometry,new THREE.PointsMaterial({size:8,sizeAttenuation:false,vertexColors:true,depthTest:false,depthWrite:false}));
 preview.name='BoxLab Gizmo Falloff Preview';preview.renderOrder=17;s.scene.add(preview);
}
function queuePreview(){
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!panel.hidden)updatePreview();});
}
function close(){panel.hidden=true;cancelAnimationFrame(frame);frame=0;reach=null;clearPreview();}
function available(){return editable(globalThis.__boxlabBridgeState?.mesh)&&!!globalThis.__boxlabTransformUpgrade?.selectionVertices&&!!globalThis.__boxlabSelectionBridge?.indices?.().length;}
export function closeFalloffPanel(){close();}
globalThis.__boxlabGizmoFalloff={available,weights:transformFalloff,close:closeFalloffPanel,enabled:()=>enabledModes.has(mode())&&available(),toggle(){
 if(!available())return;
 if(!panel.hidden){close();return;}
 const m=mode();
 panel.querySelector('strong').textContent=m[0].toUpperCase()+m.slice(1)+' Falloff';
 panel.querySelector('.gf-scope').hidden=m==='vertex';
 check.checked=enabledModes.has(m);input.value=String(level);panel.hidden=false;updatePreview();
}};
input.addEventListener('input',()=>{
 level=input.valueAsNumber;
 input.setAttribute('aria-valuetext',level===0?'Selected only':level<40?'Local':level<80?'Moderate':'Wide');
 if(!enabledModes.has(mode())){setEnabled(true);check.checked=true;}
 queuePreview();
});
check.addEventListener('change',()=>{setEnabled(check.checked);updatePreview();});
panel.querySelector('button').addEventListener('click',close);
panel.addEventListener('pointerdown',e=>e.stopPropagation(),true);
window.addEventListener('boxlab-bridge-state',()=>{if(!panel.hidden)close();});
window.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!e.target?.closest?.('[data-gizmo-action="falloff"]'))close();},true);
