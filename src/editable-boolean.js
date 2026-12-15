import * as THREE from 'three';
import {createEditableBooleanController,editableBooleanEligibility,recordBooleanRecipe,booleanMeshSignature} from './editable-boolean-core.js?v=0.36.18.1368';
import {createLiveBooleanPreview} from './live-boolean-preview.js?v=0.36.18.803';

const VERSION='0.36.18.806';
const style=document.createElement('style');style.id='editableBooleanStyle';
style.textContent='#editableBooleanPanel{font-size:12px}#editableBooleanPanel button{font-size:11px;padding:5px 7px;min-height:34px}';
document.head.appendChild(style);
const panel=document.createElement('div');
panel.id='editableBooleanPanel';panel.className='boxlab-tool-session-shell';panel.hidden=true;
panel.innerHTML=`<div class="boxlab-tool-session-title">Edit Boolean</div>
<div class="outliner-actions" style="grid-template-columns:1fr 1fr">
<button type="button" data-edit-source="a" style="color:#f3b34a">A · Base</button>
<button type="button" data-edit-source="b" style="color:#5da9ff">B · Cutter</button></div>
<div class="outliner-actions" style="grid-template-columns:repeat(3,1fr)">
<button type="button" data-edit-operation="union">Union</button><button type="button" data-edit-operation="difference">A − B</button><button type="button" data-edit-operation="intersection">Intersect</button></div>
<div class="outliner-actions" style="grid-template-columns:1fr 1fr"><button type="button" data-edit-view="result">Result</button><button type="button" data-edit-view="sources">Sources</button></div>
<div class="drawer-hint">Edit A/B with the gizmo · preview updates automatically.</div>
<div role="status" id="editableBooleanNote"></div>
<div class="outliner-actions"><button type="button" id="editableBooleanCancel">Cancel</button><button type="button" id="editableBooleanApply" class="boxlab-tool-session-primary">Apply</button></div>`;
document.querySelector('[data-mode-tools="object"]')?.appendChild(panel);
const note=panel.querySelector('#editableBooleanNote');
let overlay=null,overlaySignature='',queued=false,previewView='result';
const manager=()=>globalThis.__boxlabObjectManager;
const mode=()=>globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset.mode;
const busy=()=>document.querySelector('#totalGizmo')?.dataset.dragging==='true'||!!globalThis.__boxlabMainDirectTool?.busy?.();
const status=text=>{if(note)note.textContent=text;const node=document.querySelector('#selectionStatus');if(node)node.textContent=text;};
function disposeOverlay(){
  if(overlay){overlay.removeFromParent();overlay.traverse(o=>{o.geometry?.dispose?.();o.material?.dispose?.();});}
  overlay=null;overlaySignature='';
}
function refreshOverlay(){
  const s=controller.state(),scene=globalThis.__boxlabBridgeState?.scene;if(!s||!scene){disposeOverlay();return;}
  const objects=manager().objects,a=objects.find(o=>o.id===s.aId),b=objects.find(o=>o.id===s.bId);
  if(!a||!b)return;
  const signature=JSON.stringify([previewView,booleanMeshSignature(a.mesh),booleanMeshSignature(b.mesh),s.previewSignature,s.operation]);
  if(signature===overlaySignature)return;
  disposeOverlay();overlaySignature=signature;overlay=new THREE.Group();overlay.name='Editable Boolean guides';
  if(previewView==='sources')for(const [object,color] of [[a,0xf3b34a],[b,0x5da9ff]]){
    const positions=[];for(const e of object.mesh.edges())for(const i of [e.a,e.b])positions.push(...object.mesh.vertices[i].toArray());
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.7}));lines.renderOrder=20;overlay.add(lines);
  }
  if(previewView==='result'){
    const mesh=s.preview||objects.find(o=>o.id===s.resultId)?.mesh;
    if(mesh)overlay.add(new THREE.Mesh(mesh.triangulatedGeometry(),new THREE.MeshStandardMaterial({color:0x65dbc7,roughness:.62,metalness:.02,side:THREE.DoubleSide})));
  }
  scene.add(overlay);
}
function sync(){
  queued=false;
  const launch=document.querySelector('#booleanLaunchBtn');
  const eligibility=eligible(),label=eligibility.ok?'Edit Boolean':'Boolean';
  if(launch){launch.textContent=label;launch.title=eligibility.ok?'Reopen the sources of this Boolean result':eligibility.reason;}
  const radial=document.querySelector('.tg-tool-ring[data-ring-mode="object"] [data-tool-target="#booleanLaunchBtn"]');
  if(radial)radial.textContent=label;
  if(!controller.active())return;
  const s=controller.state(),objects=manager().objects;
  for(const key of ['a','b']){const object=objects.find(o=>o.id===s[key+'Id']),button=panel.querySelector(`[data-edit-source="${key}"]`);button.textContent=`${key.toUpperCase()} · ${object?.name||'Missing source'}`;button.classList.toggle('active',manager().activeId===object?.id);}
  panel.querySelectorAll('[data-edit-operation]').forEach(button=>button.classList.toggle('active',button.dataset.editOperation===s.operation));
  panel.querySelectorAll('[data-edit-view]').forEach(button=>button.classList.toggle('active',button.dataset.editView===previewView));
  const e=controller.context();
  if(!e.ok){if(!busy())cancel();return;}
  refreshOverlay();
  livePreview.notify();
}
function queueSync(){if(!queued){queued=true;queueMicrotask(sync);}}
const controller=createEditableBooleanController({manager,objectHistory:()=>globalThis.__boxlabObjectHistory,history:()=>globalThis.__boxlabHistory,
  solve:(a,b,op)=>globalThis.__boxlabBooleanPrototype.buildResult(a,b,op),busy,
  changed:detail=>{
    if(detail?.applied!=null)globalThis.__boxlabObjectSelection?.single?.(detail.applied);
    if(detail?.frozen!=null){
      manager()?.refreshOutliner?.();
      globalThis.__boxlabObjectSelection?.refresh?.();
      document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
    }
    queueSync();
  }});
function eligible(){
  const m=manager();if(!m||mode()!=='object')return{ok:false,reason:'Select an editable Boolean result in Object mode'};
  const objects=m.objects;return editableBooleanEligibility(objects,objects.find(o=>o.id===m.activeId));
}
const livePreview=createLiveBooleanPreview({
  read:()=>{const s=controller.state();return s?{session:s,signature:controller.inputSignature(),previewSignature:s.previewSignature}:null;},
  update:()=>controller.update({live:true}),
  result:r=>status(r.ok?'Live preview updated · Apply keeps this result':`Live preview refused · last valid result retained · ${r.reason}`)
});
function finish(){
  livePreview.stop();
  panel.hidden=true;disposeOverlay();globalThis.__boxlabToolSession?.end?.('boolean-edit');
  globalThis.__boxlabTransformArming?.disarm?.();
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  window.dispatchEvent(new CustomEvent('boxlab-selection-hub-session-complete',{detail:{mode:'object',tool:'Boolean'}}));queueSync();
}
function open(){
  if(!globalThis.__boxlabToolSession)return false;
  globalThis.__boxlabBooleanToolSession?.close?.({silent:true});
  previewView='result';
  const result=controller.open(manager()?.activeId);if(!result.ok){status(result.reason);return false;}
  panel.hidden=false;
  globalThis.__boxlabToolSession.begin({id:'boolean-edit',title:'Edit Boolean',node:panel});
  globalThis.__boxlabObjectSelection?.single?.(manager().activeId);
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  status('Live preview · edit source A or B');queueSync();return true;
}
function cancel(){
  // Recover a visible host left behind by an interrupted activation.
  if(!controller.active()){if(panel.hidden&&globalThis.__boxlabToolSession?.current?.()?.id!=='boolean-edit')return false;finish();status('Boolean editor closed');return true;}
  if(!controller.cancel())return false;finish();status('Boolean edit cancelled');return true;
}
function update(){const result=controller.update();status(result.ok?'Preview updated · Apply keeps this result':`Preview refused · ${result.reason}`);return result;}
function apply(){const result=controller.apply();if(result.ok){finish();status(result.unchanged?'Boolean unchanged':'Boolean updated · sources hidden');}else status(`Boolean update refused · ${result.reason}`);return result;}
function freeze(revealSources=false){
  if(mode()!=='object'||globalThis.__boxlabToolSession?.isActive?.()||
    globalThis.__boxlabObjectSelection?.ids?.size>1||globalThis.__boxlabViewportPaint?.active||
    globalThis.__boxlabRetopo?.active||globalThis.__boxlabUVWorkspace?.active)
    return{ok:false,reason:'Finish the current tool and select only the Boolean result'};
  return controller.freeze({revealSources});
}
panel.querySelectorAll('[data-edit-source]').forEach(button=>button.addEventListener('click',()=>{if(controller.choose(controller.state()?.[button.dataset.editSource+'Id'])){globalThis.__boxlabObjectSelection?.single?.(manager().activeId);document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}}));
panel.querySelectorAll('[data-edit-operation]').forEach(button=>button.addEventListener('click',()=>controller.operation(button.dataset.editOperation)));
panel.querySelectorAll('[data-edit-view]').forEach(button=>button.addEventListener('click',()=>{
  if(!controller.active()||busy())return;
  previewView=button.dataset.editView;queueSync();
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
}));
panel.querySelector('#editableBooleanCancel').addEventListener('click',cancel);
panel.querySelector('#editableBooleanApply').addEventListener('click',apply);
window.addEventListener('boxlab-bridge-state',queueSync);
window.addEventListener('boxlab-transform-end',queueSync);
window.addEventListener('boxlab-object-manager-ready',queueSync);
window.addEventListener('boxlab-tool-session-change',event=>{if(controller.active()&&event.detail?.id==='boolean-edit'&&!event.detail.active)cancel();});
// Use existing gesture/transform owners; no new viewport pointer handler.
document.addEventListener('click',event=>{
  if(!controller.active()||panel.contains(event.target))return;
  const nextMode=event.target?.closest?.('#selectionModes button')?.dataset?.mode;
  // Activation clicks the CURRENT mode internally to clear component selection.
  // Only a real mode change cancels this transaction.
  if(nextMode&&nextMode!==mode()||event.target?.closest?.('#outlinerAddBtn,#outlinerDuplicateBtn,#outlinerDeleteBtn,#resetBtn,#importMeshBtn,#exportAsBtn,#exportBaseBtn,#exportSubdBtn,#linkedDuplicateBtn,#makeUniqueBtn,#modifiersDrawer input,#modifiersDrawer button,.outliner-more-menu,.object-action-menu,.mode-tools[data-mode-tools="object"] button')){
    if(busy()){event.preventDefault();event.stopImmediatePropagation();return;}
    cancel();
  }
},true);
window.addEventListener('keydown',event=>{if(controller.active()&&['Escape','Delete','Backspace'].includes(event.key)&&!event.target?.closest?.('input,textarea,[contenteditable="true"]')){if(cancel()){event.preventDefault();event.stopImmediatePropagation();}}},true);
globalThis.__boxlabEditableBoolean={version:VERSION,record:recordBooleanRecipe,eligible,open,cancel,update,apply,freeze,active:controller.active,state:controller.state,view:()=>previewView};
queueSync();
