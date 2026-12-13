// Settings only; drag maths, snapping, pivot and history stay in transform-upgrade.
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
panel.innerHTML='<strong>Vertex Falloff</strong><p><label><input type="checkbox" class="gf-enabled"/> Use Falloff</label></p><p><label>Radius <input type="number" min="0.001" step="any" inputmode="decimal" value="2.5" class="gf-radius" style="width:6em"/> units</label></p><small>Move, Rotate or Scale with the gizmo. Neighbours on the same mesh soften with distance.</small> <button type="button">Done</button>';
document.querySelector('#viewportWrap')?.append(panel);
placeToolSessionPanel(panel,{compact:true});
const check=panel.querySelector('.gf-enabled'),input=panel.querySelector('.gf-radius');
function close(){panel.hidden=true;}
function available(){return editable(globalThis.__boxlabBridgeState?.mesh)&&!!globalThis.__boxlabSelectionBridge?.indices?.().length;}
export function closeFalloffPanel(){close();}
globalThis.__boxlabGizmoFalloff={available,weights:transformFalloff,close:closeFalloffPanel,enabled:()=>enabled&&available(),toggle(){
 if(!available())return;
 if(!panel.hidden){close();return;}
 check.checked=enabled;input.value=String(radius);panel.hidden=false;
}};
input.addEventListener('change',()=>{const n=input.valueAsNumber;if(Number.isFinite(n)&&n>=.001)radius=n;else input.value=String(radius);});
check.addEventListener('change',()=>{enabled=check.checked;});
panel.querySelector('button').addEventListener('click',close);
panel.addEventListener('pointerdown',e=>e.stopPropagation(),true);
window.addEventListener('boxlab-bridge-state',()=>{if(!available())close();});
window.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!e.target?.closest?.('[data-gizmo-action="falloff"]'))close();},true);
