import {vertexPaintTopologyMatches} from './vertex-paint-core.js?v=0.36.18.1501';
import {hasNativeModifierPaint,stageNativeModifierPaint,paintFields} from './paint-modifier-bake.js?v=0.36.18.1516';
import {setProjectUnit} from './project-units.js?v=0.36.18.1478';
import {validateNomadResource} from './nomad-material-resource.js?v=0.36.18.1501';
import {createRefinementCache,refineMeshForModifiers,refinementSettings,meshRefinementBlock,hasMeshRefinement,writeRefinementRange,nativeRefinementStackBlock} from './whole-mesh-refine.js?v=0.36.18.1494';
import {addKeepShapeEdges} from './subd-keep-shape-edges.js?v=0.36.18.1340';
import {createNativeUVCandidate} from './imported-uv-edit.js?v=0.36.18.1502';
import * as THREE from 'three';
import { editableBooleanEligibility } from './editable-boolean-core.js?v=0.36.18.1368';
import { EditableMesh } from './mesh.js';
import { subdivide, subdivideWithCornerUVs, directionalSubdLevels } from './subdivision.js?v=0.36.18.1340';
import { applyMirror,mirrorOffset,mirrorInputValue } from './mirror.js';
import {mirrorBaseForUV} from './uv-mirror-preparation.js?v=0.36.18.1502';
import {subdBaseForUV} from './uv-subd-preparation.js?v=0.36.18.1502';
import { createSubdDisplayCache, subdCornerUVPreviewSource } from './subd-display-cache.js?v=0.36.18.1486';
import { combineEditableMeshes, modifierSettingsCompatible } from './object-join-core.js?v=0.36.18.1486';
import {stageJoinedUV} from './object-join-uv.js?v=0.36.18.1514';
import { matrixForInstance, setInstanceMatrix, transformEditableMesh, meshesNear, deriveInstancePlacement, localMeshFromWorld } from './instance-core.js?v=0.36.18.343';

const canvas = document.querySelector('#viewport');
const list = document.querySelector('#outlinerList');
const modeLabel = document.querySelector('#outlinerMode');
const addButton = document.querySelector('#outlinerAddBtn');
const duplicateButton = document.querySelector('#outlinerDuplicateBtn');
const renameButton = document.querySelector('#outlinerRenameBtn');
const deleteButton = document.querySelector('#outlinerDeleteBtn');
let linkedDuplicateButton = null;
let makeUniqueButton = null;
const status = document.querySelector('#selectionStatus');
const app = document.querySelector('#app');
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const OBJECT_HIT_EPSILON = 1e-5;
const TOUCH_TAP_MOVE_PX = 10;

let objects = [];
let activeId = null;
let soloId = null;
let nextId = 1;
let inactiveBodies = [];
let inactiveLayer = null;
let activeBody = null;
let activeRoot = null;
let initialized = false;
let renderQueued = false;
let touchTap = null;
let nextSourceId = 1;
const linkedSources = new Map();

function state() { return globalThis.__boxlabBridgeState; }
function history() { return globalThis.__boxlabHistory; }
function activeObject() { return objects.find(object => object.id === activeId) || null; }
// Derived metadata only: no geometry/history synchronization or retained cache.
function groupMetadata(){return objects.map(object=>({id:object.id,groupId:object.groupId}));}
function currentMode() { return globalThis.__boxlabSelectionBridge?.mode?.() || document.querySelector('#selectionModes button.active')?.dataset?.mode || 'face'; }
function cap(text) { return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''; }

function ensureRenameDialogStyle() {
  if (document.querySelector('#boxlabRenameDialogStyle')) return;
  const style = document.createElement('style');
  style.id = 'boxlabRenameDialogStyle';
  style.textContent = `
#boxlabRenameDialog{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:24px;background:rgba(4,6,9,.48);backdrop-filter:blur(5px)}
#boxlabRenameDialog .rename-card{width:min(390px,calc(100vw - 32px));padding:14px;border:1px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(20,23,29,.98);box-shadow:0 20px 54px rgba(0,0,0,.46)}
#boxlabRenameDialog .rename-title{font-size:13px;font-weight:700;margin:0 0 8px;color:#eef1f7}
#boxlabRenameDialog input{width:100%;min-height:42px;padding:9px 11px;border:1px solid rgba(255,255,255,.24);border-radius:9px;background:#0f1217;color:#eef1f7;font-size:16px;outline:none;user-select:text;-webkit-user-select:text}
#boxlabRenameDialog input:focus{border-color:#eef1f7;box-shadow:0 0 0 2px rgba(238,241,247,.12)}
#boxlabRenameDialog .rename-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#boxlabRenameDialog .rename-actions button{min-height:38px}
`;
  document.head.append(style);
}
function requestRename({title='Rename',value=''}={}) {
  ensureRenameDialogStyle();
  document.querySelector('#boxlabRenameDialog')?.remove();
  return new Promise(resolve => {
    const overlay=document.createElement('div');overlay.id='boxlabRenameDialog';
    const form=document.createElement('form');form.className='rename-card';
    const label=document.createElement('div');label.className='rename-title';label.textContent=title;
    const input=document.createElement('input');input.type='text';input.value=String(value||'');input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;input.enterKeyHint='done';
    const actions=document.createElement('div');actions.className='rename-actions';
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';
    const done=document.createElement('button');done.type='submit';done.textContent='Rename';done.className='primary';
    actions.append(cancel,done);form.append(label,input,actions);overlay.append(form);document.body.append(overlay);
    let settled=false;
    const finish=result=>{if(settled)return;settled=true;overlay.remove();resolve(result);};
    cancel.addEventListener('click',()=>finish(null));
    overlay.addEventListener('pointerdown',event=>{if(event.target===overlay)finish(null);});
    form.addEventListener('submit',event=>{event.preventDefault();finish(input.value);});
    input.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();finish(null);}});
    const focusAndSelect=()=>{try{input.focus({preventScroll:true});}catch{input.focus();}input.select();};
    focusAndSelect();
    requestAnimationFrame(focusAndSelect);
    setTimeout(focusAndSelect,80);
  });
}
globalThis.__boxlabRenameDialog=requestRename;

function cloneLooseValue(value) {
  if (value instanceof Map) return new Map(value);
  if (value instanceof Set) return new Set(value);
  if (Array.isArray(value)) return value.map(item => item?.clone ? item.clone() : Array.isArray(item) ? [...item] : item);
  if (value?.clone) return value.clone();
  if (value && typeof value === 'object') return { ...value };
  return value;
}

function replaceMeshInPlace(target, source) {
  if (!target || !source) return false;
  const copy = source.clone();
  for (const key of Object.keys(target)) if (!(key in copy)) delete target[key];
  for (const [key, value] of Object.entries(copy)) target[key] = cloneLooseValue(value);
  target.edges?.();
  return true;
}

function captureSettings() {
  const mirror = { x:false, y:false, z:false };
  const subdAxes=document.querySelector('#subdSeparateAxes')?.checked?[...document.querySelectorAll('[data-subd-axis]')].map(input=>Number(input.value)):null;
  const meshRelax=Number(document.querySelector('#wholeMeshRelax')?.value)||0,
    meshSmooth=Number(document.querySelector('#wholeMeshSmooth')?.value)||0;
  document.querySelectorAll('[data-mirror-axis]').forEach(input => { mirror[input.dataset.mirrorAxis] = mirrorInputValue(input); });
  return {
    mirror,
    subd: !!document.querySelector('#subdToggle')?.checked,
    subdLevel: Number(document.querySelector('#subdLevel')?.value || 1),
    ...(document.querySelector('#subdFlatToggle')?.checked?{subdFlat:true}:{}),...(subdAxes?{subdAxes}:{}),
    ...(meshRelax>0?{meshRelax}:{}),...(meshSmooth>0?{meshSmooth}:{}),
    cage: !!document.querySelector('#cageToggle')?.checked
  };
}

function cloneSettings(settings = captureSettings()) {
  return { mirror:{ ...settings.mirror }, subd:!!settings.subd, subdLevel:Number(settings.subdLevel || 1), ...(settings.subdFlat?{subdFlat:true}:{}), ...(Array.isArray(settings.subdAxes)?{subdAxes:[...settings.subdAxes]}:{}), ...(settings.meshRelax>0?{meshRelax:settings.meshRelax}:{}),...(settings.meshSmooth>0?{meshSmooth:settings.meshSmooth}:{}), cage:settings.cage !== false };
}

function restoreSettings(settings) {
  if (!settings) return;
  for(const [id,key] of [['wholeMeshRelax','meshRelax'],['wholeMeshSmooth','meshSmooth']]){
    const input=document.getElementById?.(id);
    if(input)writeRefinementRange(input,refinementSettings(settings)[key]||0);
  }
  document.querySelectorAll('[data-mirror-axis]').forEach(input => {
    const value=settings.mirror?.[input.dataset.mirrorAxis],next=!!value,offset=String(mirrorOffset(value)||0);
    if (input.checked===next&&(input.dataset.mirrorOffset||'0')===offset) return;
    input.dataset.mirrorOffset=offset;
    input.checked = next;
    input.dispatchEvent(new Event('change', { bubbles:true }));
  });
  const axisToggle=document.querySelector('#subdSeparateAxes');
  if(axisToggle){
    const directional=directionalSubdLevels(settings.subdAxes);
    axisToggle.checked=!!directional;
    [...document.querySelectorAll('[data-subd-axis]')].forEach((input,index)=>input.value=String(directional?.[index]??1));
    axisToggle.closest('#directionalSubd').dispatchEvent(new Event('change',{bubbles:true}));
  }
  const flat = document.querySelector('#subdFlatToggle');
  if(flat&&flat.checked!==!!settings.subdFlat){flat.checked=!!settings.subdFlat;flat.dispatchEvent(new Event('change',{bubbles:true}));}
  const subd = document.querySelector('#subdToggle');
  if (subd && subd.checked !== !!settings.subd) {
    subd.checked = !!settings.subd;
    subd.dispatchEvent(new Event('change', { bubbles:true }));
  }
  const level = document.querySelector('#subdLevel');
  const nextLevel = String(Math.max(1, Math.min(4, Number(settings.subdLevel || 1))));
  if (level && level.value !== nextLevel) {
    level.value = nextLevel;
    level.dispatchEvent(new Event('input', { bubbles:true }));
  }
  const cage = document.querySelector('#cageToggle');
  if (cage && cage.checked !== (settings.cage !== false)) {
    cage.checked = settings.cage !== false;
    cage.dispatchEvent(new Event('change', { bubbles:true }));
  }
}

function captureHistory() {
  const h = history();
  return {
    undo: (h?.undoStack || []).map(mesh => mesh.clone()),
    redo: (h?.redoStack || []).map(mesh => mesh.clone())
  };
}

function restoreHistory(snapshot) {
  const h = history();
  if (!h) return;
  h.undoStack = (snapshot?.undo || []).map(mesh => mesh.clone());
  h.redoStack = (snapshot?.redo || []).map(mesh => mesh.clone());
}

function linkedCount(sourceId) {
  return sourceId ? objects.filter(object => object.sourceId === sourceId).length : 0;
}
// Reconstruct the existing linked-source pool from persisted world meshes.
// Validation uses the same placement/geometry owners as normal linked editing.
function projectLinkedSources(sceneObjects){
  const sources=new Map();let next=nextSourceId;
  for(const object of sceneObjects){
    if(!object.sourceId)continue;
    const number=typeof object.sourceId==='string'&&/^source-[1-9][0-9]*$/.test(object.sourceId)?Number(object.sourceId.slice(7)):NaN;
    const a=object.instanceMatrix;
    if(!Number.isSafeInteger(number)||number>=Number.MAX_SAFE_INTEGER||object.kind==='reference'||
      !Array.isArray(a)||a.length!==16||!a.every(Number.isFinite)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1)
      throw Error('Invalid linked instance');
    const matrix=matrixForInstance(object);
    if(!Number.isFinite(matrix.determinant())||matrix.determinant()===0)throw Error('Invalid linked placement');
    const local=localMeshFromWorld(object.mesh,matrix);
    if(!local||local.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))throw Error('Invalid linked mesh');
    const attributes=m=>JSON.stringify([[...(m.creases||[])],m.faceGroups||[],[...(m.looseEdges||[])].sort(),[...(m.looseVertices||[])].sort()]);
    const prior=sources.get(object.sourceId);
    if(prior&&(!meshesNear(prior.mesh,local)||attributes(prior.mesh)!==attributes(local)))throw Error('Linked meshes disagree');
    if(!prior)sources.set(object.sourceId,{id:object.sourceId,mesh:local,revision:0});
    next=Math.max(next,number+1);
  }
  return {sources,next};
}
function newLinkedSource(mesh) {
  const id=`source-${nextSourceId++}`;
  linkedSources.set(id,{ id, mesh:mesh.clone(), revision:0 });
  return id;
}
function ensureLinkedSource(object) {
  if(!object)return null;
  if(object.sourceId&&linkedSources.has(object.sourceId))return linkedSources.get(object.sourceId);
  object.sourceId=newLinkedSource(object.mesh);
  setInstanceMatrix(object,new THREE.Matrix4());
  return linkedSources.get(object.sourceId);
}
function syncLinkedPeers(sourceId, activeObjectId=null) {
  const source=linkedSources.get(sourceId);
  if(!source)return;
  for(const peer of objects){
    if(peer.sourceId!==sourceId||peer.id===activeObjectId)continue;
    const evaluated=transformEditableMesh(source.mesh,matrixForInstance(peer));
    if(evaluated)peer.mesh=evaluated;
  }
}
function evaluatedLinkedMesh(object){
  if(!object?.sourceId)return object?.mesh?.clone?.()||null;
  const source=linkedSources.get(object.sourceId);
  if(!source)return object?.mesh?.clone?.()||null;
  return transformEditableMesh(source.mesh,matrixForInstance(object))||object?.mesh?.clone?.()||null;
}
function materializeLinkedObject(object){
  if(!object?.sourceId)return object?.mesh?.clone?.()||null;
  const evaluated=evaluatedLinkedMesh(object);
  if(!evaluated)return null;
  object.mesh=evaluated.clone();
  return evaluated;
}
function detachLinkedObject(object) {
  if(!object?.sourceId)return false;
  delete object.sourceId;
  delete object.instanceMatrix;
  return true;
}
function linkedDuplicateObject(sourceObject,{name=null,enterObjectMode=true,worldTransform=null}={}) {
  if(sourceObject?.vertexPaint||sourceObject?.metalnessPaint||sourceObject?.opacityPaint||sourceObject?.roughnessPaint||sourceObject?.colourPaint||sourceObject?.glbPassthrough?.source==='boxlab'){if(status)status.textContent='Native UVs / colour paint currently support ordinary Duplicate only';return null;}
  if(!sourceObject||sourceObject.kind==='reference')return null;
  const relative=worldTransform===null?null:canonicalLinkedPlacement(worldTransform);
  if(worldTransform!==null&&!relative)return null;
  if(sourceObject.id===activeId)saveActive();
  const source=ensureLinkedSource(sourceObject);
  if(!source)return null;
  const base=matrixForInstance(sourceObject);
  const placement=canonicalLinkedPlacement(relative?relative.clone().multiply(base):base);
  if(!placement)return null;
  const evaluated=transformEditableMesh(source.mesh,placement);
  if(!evaluated||evaluated.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return null;
  const origin=relative&&sourceObject.origin?new THREE.Vector3().copy(sourceObject.origin).applyMatrix4(relative):sourceObject.origin;
  const copy=addObject(evaluated,name||nextDuplicateName(sourceObject.name),{
    settings:sourceObject.settings,
    visible:sourceObject.visible!==false,
    locked:false,
    enterObjectMode,
    sourceId:sourceObject.sourceId,
    instanceMatrix:placement.elements,
    origin:origin||null
  });
  return copy||null;
}
function traceLinkedSourceWrite(object,source,local,branch){
  const debug=globalThis.__boxlabGestureDebug;if(!debug?.enabled)return;
  const centre=mesh=>{const box=new THREE.Box3().setFromPoints(mesh.vertices),v=box.getCenter(new THREE.Vector3());return [v.x,v.y,v.z].map(n=>Number(n.toFixed(3))).join(',');};
  debug.log('LINKED SOURCE WRITE',{id:object.id,branch,mode:currentMode(),from:centre(source.mesh),to:centre(local),live:centre(state()?.mesh),stored:centre(object.mesh),placement:object.instanceMatrix?.slice(12,15),stack:new Error().stack?.split('\n').slice(2,7).join(' | ')});
}
// The paint lock protects vertex identity rather than position. All retained
// topology tools still see object.locked. Reject an unexpected topology edit
// before publishing geometry or overwriting the last valid Base mesh.
function protectVertexPaintTopology(live,publishing=false) {
  const object=activeObject();
  if(!object?.vertexPaint||vertexPaintTopologyMatches(object.vertexPaint,live)){if(publishing)globalThis.__boxlabObjectHistory?.settleVertexEdit?.(object);return true;}
  if(!vertexPaintTopologyMatches(object.vertexPaint,object.mesh))return false;
  replaceMeshInPlace(live,object.mesh);
  globalThis.__boxlabObjectHistory?.settleVertexEdit?.(object,true);
  if(status)status.textContent='Vertex paint retained · topology changes need Clear paint.';
  return false;
}
function saveActive() {
  const object = activeObject(), live = state()?.mesh;
  if (!object || !live) return;
  if(!protectVertexPaintTopology(live))return;
  if(object.sourceId&&linkedSources.has(object.sourceId)){
    const source=linkedSources.get(object.sourceId);
    if(currentMode()==='object'){
      const placement=deriveInstancePlacement(source.mesh,live);
      const persistedPlacement=canonicalLinkedPlacement(placement);
      if(persistedPlacement){
        setInstanceMatrix(object,persistedPlacement);
      }else{
        const local=localMeshFromWorld(live,matrixForInstance(object));
        if(local&&!meshesNear(local,source.mesh)){
          traceLinkedSourceWrite(object,source,local,currentMode()==='object'?'object fallback':'component');
          source.mesh=local.clone();
          source.revision++;
          syncLinkedPeers(object.sourceId,object.id);
        }
      }
      object.mesh=live.clone();
    }else{
      const local=localMeshFromWorld(live,matrixForInstance(object));
      if(local&&!meshesNear(local,source.mesh)){
        traceLinkedSourceWrite(object,source,local,currentMode()==='object'?'object fallback':'component');
          source.mesh=local.clone();
        source.revision++;
        syncLinkedPeers(object.sourceId,object.id);
      }
      object.mesh=live.clone();
    }
  }else{
    object.mesh = live.clone();
  }
  object.settings = captureSettings();
  object.history = captureHistory();
}

// Affine frame inversion can leave a uniform homogeneous factor (e.g.
// 1 + machine epsilon). Normalize before storing; keep the file validator strict.
function canonicalLinkedPlacement(matrix) {
  const a=matrix?.elements,w=a?.[15];
  if(!a||a.length!==16||!a.every(Number.isFinite)||a[3]!==0||a[7]!==0||a[11]!==0||w===0)return null;
  const out=matrix.clone();
  if(w!==1){out.multiplyScalar(1/w);out.elements[15]=1;}
  const det=out.determinant();
  return out.elements.every(Number.isFinite)&&Number.isFinite(det)&&det!==0?out:null;
}

function activeShouldShow() {
  const object = activeObject();
  if(globalThis.__boxlabLinearArray?.hiddenObjectId===object?.id)return false;
  const edit=globalThis.__boxlabEditableBoolean?.state?.();
  if(edit&&globalThis.__boxlabEditableBoolean?.view?.()==='result'&&[edit.aId,edit.bId].includes(object?.id))return false;
  return !!object?.visible && !!(!soloId || soloId === object.id || edit&&[edit.aId,edit.bId].includes(object.id));
}

function shouldShow(object) {
  if(globalThis.__boxlabLinearArray?.hiddenObjectId===object?.id)return false;
  const edit=globalThis.__boxlabEditableBoolean?.state?.();
  if(edit&&globalThis.__boxlabEditableBoolean?.view?.()==='result'&&[edit.aId,edit.bId].includes(object?.id))return false;
  return !!object?.visible && !!(!soloId || soloId === object.id || edit&&[edit.aId,edit.bId].includes(object.id));
}

const inactiveSubdCaches=new WeakMap(),inactiveRefinementCaches=new WeakMap();
const inactiveSubdUVPreviews=new WeakMap();
function isStaticReference(object){
  return object.kind==='reference'&&!object.sourceId&&!object.settings?.subd&&
    !Object.values(object.settings?.mirror||{}).some(Boolean);
}
function displayMeshFor(object) {
  if(isStaticReference(object))return object.mesh;
  let display = object.mesh;
  if(object?.sourceId&&linkedSources.has(object.sourceId)){
    const source=linkedSources.get(object.sourceId);
    const evaluated=transformEditableMesh(source.mesh,matrixForInstance(object));
    if(evaluated){
      object.mesh=evaluated;
      display=evaluated;
    }
  }
  if(object.settings?.meshRelax||object.settings?.meshSmooth){
    let evaluate=inactiveRefinementCaches.get(object);
    if(!evaluate){evaluate=createRefinementCache();inactiveRefinementCaches.set(object,evaluate);}
    display=evaluate(display,object);
  }
  if(object.settings?.subd&&!object.sourceId){
    let cache=inactiveSubdCaches.get(object);
    if(!cache){cache=createSubdDisplayCache(subdivide,applyMirror,subdivideWithCornerUVs);inactiveSubdCaches.set(object,cache);}
    const level=Math.max(1,Math.min(4,object.settings.subdLevel||1)),axes=object.settings.mirror||{},signature=globalThis.__boxlabExportAs?.topologySignature;
    const source=subdCornerUVPreviewSource(display,object,level,axes,signature,globalThis.__boxlabExportAs?.maxUVPreviewCorners??20000,object.settings.subdFlat?directionalSubdLevels(object.settings.subdAxes):null);
    let result=null;
    if(source){try{result=cache.getWithCornerUVs(display,level,axes,source.payload.uvCorners,!!object.settings.subdFlat,object.settings.subdAxes);}catch{result=null;}}
    if(result){
      inactiveSubdUVPreviews.set(result.display,{...source.payload,uvTopologySignature:signature(result.display),uvCorners:result.cornerUVs});
      globalThis.__boxlabPerformance?.cache?.(cache.hit,'inactive');
      return result.display;
    }
    const plain=cache.get(display,level,axes,!!object.settings.subdFlat,object.settings.subdAxes);
    inactiveSubdUVPreviews.delete(plain);
    globalThis.__boxlabPerformance?.cache?.(cache.hit,'inactive');
    return plain;
  }
  inactiveSubdCaches.delete(object);
  const plain=object.settings?.subd?subdivide(display,Math.max(1,Math.min(4,object.settings.subdLevel||1)),!!object.settings.subdFlat,object.settings.subdAxes):display;
  inactiveSubdUVPreviews.delete(plain);
  return applyMirror(plain, object.settings?.mirror || { x:false, y:false, z:false });
}
function displayUVPreviewFor(mesh){return inactiveSubdUVPreviews.get(mesh)||null;}

function queueOutliner() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; renderOutliner(); });
}

function updateLockUI() {
  app?.classList.toggle('boxlab-no-active', !activeObject());
  if(!document.querySelector('#boxlabEmptySceneStyle')){const style=document.createElement('style');style.id='boxlabEmptySceneStyle';style.textContent='#app.boxlab-no-active #totalGizmo{display:none!important}#app.boxlab-no-active #selectionDrawer{pointer-events:auto;opacity:1}';document.head.appendChild(style);}
  const painted=!!activeObject()?.vertexPaint;
  app?.classList.toggle('boxlab-active-locked', !activeObject() || !!activeObject()?.locked);
  app?.classList.toggle('boxlab-vertex-paint-protected', painted);
  // Only selection and Move/Scale/Rotate are reopened; topology radials,
  // modifiers, direct editing and explicit replacement retain the lock.
  if(!document.querySelector('#boxlabVertexPaintTransformStyle')){
    const style=document.createElement('style');style.id='boxlabVertexPaintTransformStyle';
    style.textContent='#app.boxlab-active-locked.boxlab-vertex-paint-protected #selectionDrawer,#app.boxlab-active-locked.boxlab-vertex-paint-protected #transformDrawer,#app.boxlab-active-locked.boxlab-vertex-paint-protected #transformStrip{pointer-events:auto;opacity:1}#app .outliner-row.locked.paint-protected .outliner-name{opacity:1}';
    document.head.appendChild(style);
  }
}

function setObjectSubd(object,next){
  if(!object||object.kind==='reference'||object.vertexPaint)return false;
  const reason=next&&nativeRefinementStackBlock(object);
  if(reason){if(status)status.textContent=reason;return false;}
  globalThis.__boxlabObjectHistory?.checkpoint?.();
  const enabled=!!next;
  if(object.id===activeId){
    const input=document.querySelector('#subdToggle');
    if(input){
      input.checked=enabled;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    object.settings=cloneSettings(captureSettings());
    saveActive();
  }else{
    object.settings=cloneSettings(object.settings);
    object.settings.subd=enabled;
  }
  forceRender();
  renderOutliner();
  globalThis.__boxlabObjectSelection?.refresh?.();
  if(status)status.textContent=`${object.name} • SubD ${enabled?'On':'Off'}`;
  return true;
}

function renderOutliner() {
  if (!list) return;
  const mode = currentMode();
  const active = activeObject();
  if (modeLabel) modeLabel.textContent = active ? `${mode === 'object' ? 'Object Mode' : `Edit • ${cap(mode)}`} • ${active.name}${active.kind === 'reference' ? ' • Reference' : ''}${active.vertexPaint ? ' • V Paint · transforms OK' : active.locked ? ' • Locked' : ''}` : 'No active object';
  list.replaceChildren();
  // Sources belong to the editable result; retain them in the scene/history.
  // Unusable recipes expose their sources again rather than stranding objects.
  const booleanSources = new Set();
  for (const result of objects) {
    if (!result.booleanRecipe) continue;
    const editable = editableBooleanEligibility(objects, {...result, locked:false});
    if (editable.ok) { booleanSources.add(editable.a.id); booleanSources.add(editable.b.id); }
  }
  for (const object of objects) {
    if (booleanSources.has(object.id)) continue;
    const row = document.createElement('div');
    row.className = `outliner-row compact-object-row${object.id === activeId ? ' active' : ''}${object.locked ? ' locked' : ''}${object.vertexPaint?' paint-protected':''}`;
    row.dataset.objectId = String(object.id);

    const name = document.createElement('button');
    name.className = 'outliner-name';
    const baseName = object.kind === 'reference' ? `${object.name} • Ref` : object.name;
    const links = linkedCount(object.sourceId);
    name.textContent = object.arrayRecipe ? `${baseName} • Array ×${object.arrayRecipe.count}` : links > 1 ? `${baseName} • Link ×${links}` : baseName;
    name.title = object.kind === 'reference'
      ? 'Reference guide — read-only snapping geometry'
      : (object.vertexPaint ? 'Vertex paint retained · Move, Scale and Rotate allowed' : object.locked ? 'Locked object — unlock from More' : 'Make active object');
    name.addEventListener('click', () => activateObject(object.id));

    const subd = document.createElement('button');
    subd.type = 'button';
    subd.className = 'outliner-mini outliner-subd-toggle';
    subd.textContent = 'S';
    subd.title = object.kind === 'reference' ? 'Reference guides do not use SubD Preview' : (object.settings?.subd ? 'Turn SubD Preview off' : 'Turn SubD Preview on');
    subd.disabled = object.kind === 'reference'||!!object.vertexPaint;
    subd.classList.toggle('active', !!object.settings?.subd);
    subd.setAttribute('aria-pressed', object.settings?.subd ? 'true' : 'false');
    subd.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      setObjectSubd(object,!object.settings?.subd);
    });

    const visible = document.createElement('button');
    visible.className = 'outliner-mini outliner-visibility';
    visible.textContent = object.visible ? '●' : '○';
    visible.title = object.visible ? 'Hide object' : 'Show object';
    visible.addEventListener('click', event => {
      event.stopPropagation();
      object.visible = !object.visible;
      forceRender();
      renderOutliner();
    });

    const more = document.createElement('details');
    more.className = 'outliner-more';
    const moreSummary = document.createElement('summary');
    moreSummary.textContent = '•••';
    moreSummary.title = 'Object actions';
    const menu = document.createElement('div');
    menu.className = 'outliner-more-menu';

    const referenceGuide = object.kind === 'reference';
    const lock = document.createElement('button');
    lock.type = 'button';
    lock.className = 'outliner-lock-action';
    lock.textContent = referenceGuide ? 'Reference • Read Only' : (object.locked ? 'Unlock' : 'Lock');
    lock.disabled = referenceGuide||!!object.vertexPaint;if(object.vertexPaint){lock.textContent='Topology protected';lock.title='Move, Scale and Rotate are available. Clear paint first to change topology.';}
    lock.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if(referenceGuide||object.vertexPaint)return;
      object.locked = !object.locked;
      if (object.id === activeId && object.locked) document.querySelector('#toolModes button[data-tool="move"]')?.click();
      more.open=false;
      updateLockUI();
      renderOutliner();
    });

    const solo = document.createElement('button');
    solo.type = 'button';
    solo.className = 'outliner-solo-action';
    solo.textContent = soloId === object.id ? 'Exit Solo' : 'Solo';
    solo.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      soloId = soloId === object.id ? null : object.id;
      more.open=false;
      if (soloId && !object.locked) activateObject(object.id);
      else { forceRender(); renderOutliner(); }
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'outliner-delete-action danger';
    remove.textContent = 'Delete Object';
    remove.disabled = false;
    remove.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      more.open=false;
      deleteObjectById(object.id);
    });

    menu.append(lock,solo,remove);
    more.append(moreSummary,menu);
    row.append(name, subd, visible, more);
    list.append(row);
  }
  if (duplicateButton) duplicateButton.disabled = !active;
  if (renameButton) renameButton.disabled = !active;
  if (deleteButton) deleteButton.disabled = !active;
  if(linkedDuplicateButton)linkedDuplicateButton.disabled=!active||active.kind==='reference';
  if(makeUniqueButton)makeUniqueButton.disabled=!active||!active.sourceId;
  updateLockUI();
}

function forceRender() {
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change', { bubbles:true }));
}

function clearComponentSelection() {
  document.querySelector('#selectionModes button.active')?.click();
}

function enterObjectMode() {
  document.querySelector('#selectionModes button[data-mode="object"]')?.click();
}

function activateObject(id, forceLocked = false) {
  const target = objects.find(object => object.id === id);
  if (!target || target.id === activeId) { renderOutliner(); return !!target; }
  if (!forceLocked && (globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)) return false;
  if (target.locked && !target.vertexPaint && !forceLocked) {
    if (status) status.textContent = target.kind === 'reference'
      ? `${target.name} • Reference guide • read-only • available for snapping`
      : `${target.name} is locked • unlock it in the Outliner to edit`;
    renderOutliner();
    return false;
  }
  const live = state()?.mesh;
  if (!live) return false;
  saveActive();
  activeId = target.id;
  if(target.sourceId&&linkedSources.has(target.sourceId)){
    const source=linkedSources.get(target.sourceId);
    const evaluated=transformEditableMesh(source.mesh,matrixForInstance(target));
    if(evaluated)target.mesh=evaluated;
  }
  replaceMeshInPlace(live, target.mesh);
  restoreHistory(target.history);
  restoreSettings(target.settings);
  clearComponentSelection();
  forceRender();
  renderOutliner();
  queueMicrotask(()=>{ if(activeBody) rebuildInactiveLayer(activeBody); });
  requestAnimationFrame(()=>{ if(activeBody) rebuildInactiveLayer(activeBody); });
  if (status) status.textContent = `${target.name} active`;
  return true;
}

function uniqueName(base, excludeId = null) {
  const names = new Set(objects.filter(object => object.id !== excludeId).map(object => object.name));
  if (!names.has(base)) return base;
  let i = 2;
  while (names.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}

function duplicateStem(name) {
  let stem = String(name || 'Object').trim().replace(/\s+(?:copy|linked)$/i, '');
  const numbered = stem.match(/^(.*)\s(\d{2,})$/);
  if (numbered) stem = numbered[1].trim();
  return stem || 'Object';
}
function nextDuplicateName(name) {
  const stem = duplicateStem(name);
  const names = new Set(objects.map(object => object.name));
  let i = 1, candidate = '';
  do {
    candidate = `${stem} ${String(i++).padStart(2, '0')}`;
  } while (names.has(candidate));
  return candidate;
}

function addObject(mesh, name = 'Cube', options = {}, staged = null) {
  if(!staged)saveActive();
  const object = {
    id: staged?staged.nextId++:nextId++,
    name: staged?staged.uniqueName(name):uniqueName(name),
    mesh: mesh.clone(),
    visible: options.visible !== false,
    locked: options.kind === 'reference' ? true : !!options.locked,
    kind: options.kind === 'reference' ? 'reference' : 'editable',
    settings: cloneSettings(options.settings || captureSettings()),
    history: { undo:[], redo:[] }
  };
  if(options.retopoReferenceId)object.retopoReferenceId=options.retopoReferenceId;
  if(options.glbPassthrough)object.glbPassthrough=options.glbPassthrough;
  if(options.colourPaint)object.colourPaint=options.colourPaint;if(options.vertexPaint){object.vertexPaint=options.vertexPaint;object.locked=true;}
  if(options.roughnessPaint)object.roughnessPaint=options.roughnessPaint;
  if(options.metalnessPaint)object.metalnessPaint=options.metalnessPaint;
  if(options.opacityPaint)object.opacityPaint=options.opacityPaint;
  if(options.curveProfile)object.curveProfile=cloneLooseValue(options.curveProfile);
  if(options.nativeNomadRecipe)object.nativeNomadRecipe=cloneLooseValue(options.nativeNomadRecipe);
  if(options.arrayRecipe)object.arrayRecipe=JSON.parse(JSON.stringify(options.arrayRecipe));
  if(options.sourceId)object.sourceId=options.sourceId;
  if(Array.isArray(options.instanceMatrix)&&options.instanceMatrix.length===16)object.instanceMatrix=[...options.instanceMatrix];
  if(options.origin)object.origin={...options.origin};
  if(staged){staged.records.push(object);return object;}
  objects.push(object);
  if (!object.locked||object.vertexPaint) {
    activateObject(object.id);
    if (options.enterObjectMode !== false) enterObjectMode();
  } else {
    forceRender();
    renderOutliner();
  }
  return object;
}

// File assemblies share a single final activation/render. Do not activate
// transient parts: each active rebuild walks every inactive object again.
// Use the ordinary record factory and the original final activation owner.
function addImportedMeshes(entries) {
  if(!entries.length)return [];
  if(entries.length===1||(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)||globalThis.__boxlabRetopo?.active||
     globalThis.__boxlabUVWorkspace?.active)
    return entries.map(({mesh,name,options})=>addObject(mesh,name,options));
  const names=new Set(objects.map(o=>o.name));
  const staged={records:[],nextId,uniqueName(base){
    let name=base,i=2;
    while(names.has(name))name=base+' '+i++;
    names.add(name);return name;
  }};
  // All clones are prepared before scene mutation; a failed clone consumes
  // neither IDs nor names and cannot leave a half-imported assembly.
  for(const {mesh,name,options} of entries)addObject(mesh,name,options,staged);
  const lastEditable=staged.records.findLastIndex(o=>!o.locked||o.vertexPaint);
  // The serial path initialized default origins for intermediate parts when
  // Object mode was active. Preserve that saved metadata without a viewport
  // activation, through the existing origin owner (never invent a pivot).
  let objectMode=currentMode()==='object';
  for(let i=0;i<lastEditable;i++){
    const object=staged.records[i];
    if(object.locked&&!object.vertexPaint)continue;
    if(objectMode)globalThis.__boxlabObjectOrigins?.originFor?.(object,object.mesh);
    if(entries[i].options.enterObjectMode!==false)objectMode=true;
  }
  if(lastEditable<0)saveActive();
  for(const object of staged.records)objects.push(object);
  nextId=staged.nextId;
  if(lastEditable>=0){
    const object=staged.records[lastEditable];
    activateObject(object.id);
    if(entries[lastEditable].options.enterObjectMode!==false)enterObjectMode();
  }else{
    forceRender();
    renderOutliner();
  }
  return staged.records;
}

// Keep the current Base geometry. Balloon recipes are only outline-editor
// metadata; Mirror/SubD stay live, and no profile is regenerated here.
function balloonMeshBlock(object,mesh){
  if(object!==activeObject()||currentMode()!=='object')return 'Select the Balloon in Object mode.';
  if(object?.curveProfile?.output!=='balloon'||object.curveProfile.version!==1||!mesh?.faces?.length)
    return 'Convert needs a Balloon with faces.';
  if(object.locked||object.kind==='reference'||object.sourceId||object.visible===false)
    return 'Select one visible, unlocked, independent Balloon.';
  if(globalThis.__boxlabObjectSelection?.ids?.size>1||globalThis.__boxlabToolSession?.isActive?.()||
    globalThis.__boxlabRetopo?.active||globalThis.__boxlabUVWorkspace?.active||(globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)||
    globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabMainDirectTool?.ownsModellingGesture?.()||
    globalThis.__boxlabFaceDirect?.active?.()||globalThis.__boxlabMeshHealth?.active||globalThis.__boxlabVertexTweak?.active)
    return 'Finish the current tool and select just one Balloon.';
  if(object.booleanRecipe||object.arrayRecipe||object.retopoReferenceId||
    objects.some(o=>o.booleanRecipe?.aId===object.id||o.booleanRecipe?.bId===object.id))
    return 'This Balloon is part of another live workflow.';
  if(mesh.looseEdges?.size||mesh.looseVertices?.size||mesh.uvs||mesh.faceUVs||mesh.uvLayers||
    ['glbPassthrough','materials','textures','colourPaint','roughnessPaint','metalnessPaint','opacityPaint','normalPaint'].some(key=>object[key]))
    return 'Convert supports a plain Balloon without UVs, paint or loose geometry.';
  const history=globalThis.__boxlabObjectHistory;
  if(!history?.capture||!history?.checkpointSnapshot||!globalThis.__boxlabHistory)return 'History is not ready.';
  return '';
}

function convertBalloonToMesh(keepOutline=false){
  const object=activeObject(),mesh=state()?.mesh,h=globalThis.__boxlabHistory,sceneHistory=globalThis.__boxlabObjectHistory;
  const reason=balloonMeshBlock(object,mesh);if(reason)return {ok:false,reason};
  const before=sceneHistory.capture();
  if(!before||!sceneHistory.checkpointSnapshot(before,mesh))return {ok:false,reason:'History is not ready.'};
  if(keepOutline){
    // Native add switches per-object histories; carry the single scene step
    // to the new active object just as native profile creation does.
    const undo=[...h.undoStack],redo=[...h.redoStack];
    const copy=addObject(mesh,object.name+' Mesh',{settings:object.settings,origin:object.origin,enterObjectMode:false});
    if(object.groupId!=null)copy.groupId=object.groupId;
    object.visible=false;
    h.undoStack.splice(0,h.undoStack.length,...undo);h.redoStack.splice(0,h.redoStack.length,...redo);
    globalThis.__boxlabObjectSelection?.single?.(copy.id);
  }else delete object.curveProfile;
  forceRender();renderOutliner();
  return {ok:true};
}

function duplicateActive() {
  const source = activeObject();
  if (!source) return;
  saveActive();
  const copy = addObject(source.mesh, nextDuplicateName(source.name), { settings:source.settings, curveProfile:source.curveProfile, arrayRecipe:source.arrayRecipe, nativeNomadRecipe:source.nativeNomadRecipe, glbPassthrough:source.glbPassthrough, colourPaint:source.colourPaint, roughnessPaint:source.roughnessPaint, metalnessPaint:source.metalnessPaint, opacityPaint:source.opacityPaint, vertexPaint:source.vertexPaint, enterObjectMode:true });
  if (!copy) return;
  requestAnimationFrame(() => {
    if (currentMode() !== 'object') return;
    globalThis.__boxlabTransformArming?.activateRealMove?.();
  });
}

function linkedDuplicateActive() {
  const sourceObject=activeObject();
  if(!sourceObject||sourceObject.kind==='reference')return null;
  const beforeScene=globalThis.__boxlabObjectHistory?.capture?.()||null;
  const copy=linkedDuplicateObject(sourceObject,{enterObjectMode:true});
  if(!copy)return null;
  if(beforeScene)globalThis.__boxlabObjectHistory?.checkpointSnapshot?.(beforeScene);
  renderOutliner();
  if(status)status.textContent=`Linked Duplicate created • ${linkedCount(copy.sourceId)} share geometry`;
  requestAnimationFrame(()=>{if(currentMode()==='object')globalThis.__boxlabTransformArming?.activateRealMove?.();});
  return copy;
}

function makeObjectsUnique(ids=[],checkpoint=true) {
  const chosen=objects.filter(object=>ids.includes(object.id)&&object.sourceId);
  if(!chosen.length)return[];
  if(checkpoint)globalThis.__boxlabObjectHistory?.checkpoint?.();
  saveActive();
  const detached=[];
  const live=state()?.mesh||null;
  for(const object of chosen){
    const evaluated=materializeLinkedObject(object);
    if(!evaluated)continue;
    if(object.id===activeId&&live)replaceMeshInPlace(live,evaluated);
    if(detachLinkedObject(object))detached.push(object.id);
  }
  forceRender();
  renderOutliner();
  globalThis.__boxlabObjectSelection?.refresh?.();
  return detached;
}
function makeActiveUnique() {
  const object=activeObject();
  // The last surviving instance still needs detachment before independent UVs.
  if(!object?.sourceId){
    if(status)status.textContent='Object is already unique';
    return false;
  }
  const detached=makeObjectsUnique([object.id],true);
  if(status&&detached.length)status.textContent=`${object.name} made unique`;
  return !!detached.length;
}

function joinObjects(ids = [], options = {}) {
  const requested = [...new Set((ids || []).map(Number).filter(Number.isFinite))];
  const chosen = objects.filter(object => requested.includes(object.id));
  if (chosen.length < 2 || chosen.length!==requested.length) return { ok:false, reason:'Select at least two existing objects' };
  if (chosen.some(object => object.kind === 'reference')) return { ok:false, reason:'Reference objects cannot be joined' };
  if (chosen.some(object => object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)) return { ok:false, reason:'UV Paint objects cannot be joined yet; preserve them with .boxlab' };
  if (chosen.some(object => object.locked)) return { ok:false, reason:'Unlock selected objects before Join' };
  if (chosen.some(object => object.visible===false)) return { ok:false, reason:'Show all selected objects before Join' };
  if (chosen.some(object => object.booleanRecipe||object.arrayRecipe||object.curveProfile)) return { ok:false, reason:'Bake live Arrays, Booleans and Curves before Join' };
  if ((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active) || globalThis.__boxlabToolSession?.isActive?.()) return {ok:false,reason:'Finish the active tool before Join'};

  const live = state()?.mesh;
  if (!live) return { ok:false, reason:'No active editable mesh' };
  saveActive();
  const primary = chosen.find(object => object.id === activeId) || chosen[0];
  if (!modifierSettingsCompatible(chosen)) return { ok:false, reason:'Bake or match the Mirror/SubD settings before Join' };
  // Linked copies use already evaluated world-space geometry; source objects and
  // nonselected linked peers must not adopt the joined vertices.
  const inputs=chosen.map(object=>object.sourceId?evaluatedLinkedMesh(object):object.mesh);
  if(inputs.some(m=>!m?.vertices?.length||m.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite))||m.faces.some(f=>f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=m.vertices.length))))return {ok:false,reason:'One selected mesh has invalid or empty geometry'};
  const combined = combineEditableMeshes(inputs);
  if (!combined) return { ok:false, reason:'Could not combine selected meshes' };
  const uv=stageJoinedUV(chosen,inputs,combined,globalThis.__boxlabExportAs?.topologySignature,options);
  if(!uv.ok)return uv;
  const sceneHistory=globalThis.__boxlabObjectHistory,before=sceneHistory?.capture?.(),oldMesh=live.clone();
  if(!before||!sceneHistory?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
  if (primary.id !== activeId && !activateObject(primary.id)) return { ok:false, reason:'Could not activate primary object' };

  primary.mesh = combined.clone();
  if(uv.payload)primary.glbPassthrough=uv.payload;
  else if(uv.clearedUV)delete primary.glbPassthrough;
  // Joining changes the Base topology; the original recipe no longer describes it.
  delete primary.architectureRecipe;delete primary.nativeNomadRecipe;
  detachLinkedObject(primary);
  replaceMeshInPlace(live, combined);
  primary.history = captureHistory();
  const removedIds = new Set(chosen.filter(object => object.id !== primary.id).map(object => object.id));
  for (let i = objects.length - 1; i >= 0; i--) if (removedIds.has(objects[i].id)) objects.splice(i, 1);
  if (soloId && removedIds.has(soloId)) soloId = null;
  // A join is a scene operation, not an undo of only one object's mesh.
  clearComponentSelection();
  forceRender();
  renderOutliner();
  sceneHistory.checkpointSnapshot(before,oldMesh);
  if (status) status.textContent = `${chosen.length} objects joined • ${uv.payload?uv.islandCount+' UV islands packed'+(uv.generated?' (missing UVs created)':'')+' • ':uv.clearedUV?'UVs cleared • ':''}${primary.name} remains active`;
  return { ok:true, primaryId:primary.id, removedIds:[...removedIds], objectCount:chosen.length, vertexCount:combined.vertices.length, faceCount:combined.faces.length };
}


async function renameActive() {
  const object = activeObject();
  if (!object) return;
  const value = await requestRename({ title:'Rename Object', value:object.name });
  if (value === null) return;
  const clean = value.trim();
  if (!clean) return;
  object.name = uniqueName(clean, object.id);
  renderOutliner();
  if (status) status.textContent = `${object.name} renamed`;
}

// No editable object is represented by an empty live carrier, never a scene
// object. Locked references stay inactive and keep their read-only identity.
function restoreSceneObjects(sceneObjects,wantedId){
  const live=state()?.mesh;if(!live||!Array.isArray(sceneObjects))return false;
  activeId=null;
  objects.splice(0,objects.length,...sceneObjects);
  const editable=o=>o.kind!=='reference'&&(!o.locked||o.vertexPaint);
  const active=objects.find(o=>o.id===wantedId&&editable(o))||objects.find(editable);
  replaceMeshInPlace(live,active?.mesh||new EditableMesh([],[]));
  activeId=active?.id??null;soloId=null;
  restoreSettings(active?.settings||{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true});
  clearComponentSelection();forceRender();renderOutliner();return true;
}
function deleteObjects(ids,{checkpoint=true}={}){
  const chosen=new Set(ids),removed=objects.filter(o=>chosen.has(o.id));if(!removed.length)return false;
  saveActive();const before=globalThis.__boxlabObjectHistory?.capture?.(),oldMesh=state()?.mesh?.clone?.();
  const remaining=objects.filter(o=>!chosen.has(o.id));
  restoreSceneObjects(remaining,activeId);
  if(checkpoint&&before&&oldMesh)globalThis.__boxlabObjectHistory?.checkpointSnapshot?.(before,oldMesh);
  globalThis.__boxlabObjectSelection?.refresh?.();
  if(status)status.textContent=objects.length?'Object deleted':'Scene empty · Add or Import to begin';
  return true;
}
function deleteObjectById(id,{checkpoint=true}={}) {
  return deleteObjects([id],{checkpoint});
}
function deleteActive() {
  deleteObjectById(activeId);
}

function resetAll() {
  const live = state()?.mesh;
  if (!live) return false;
  const settings = { mirror:{ x:false, y:false, z:false }, subd:false, subdLevel:1, cage:true };
  replaceMeshInPlace(live, EditableMesh.cube(1));
  history()?.clear?.();
  soloId = null;
  linkedSources.clear();
  const initial = {
    id: nextId++,
    name:'Cube',
    mesh:live.clone(),
    visible:true,
    locked:false,
    kind:'editable',
    settings:cloneSettings(settings),
    history:{ undo:[], redo:[] }
  };
  initial.glbPassthrough=createNativeUVCandidate(initial.mesh,'box');
  objects = [initial];
  globalThis.__boxlabImportMesh?.cancelPending?.('Import cancelled • project reset');
  setProjectUnit('model');
  globalThis.__boxlabProjectGrid?.set?.();
  globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});
  activeId = initial.id;
  restoreSettings(initial.settings);
  forceRender();
  renderOutliner();
  return true;
}

function setPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitObject(event, object) {
  const camera = state()?.camera;
  if (!camera || !object) return false;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(object, false).length > 0;
}

// The same scene picker serves activation and Object gizmo hit classification.
function pickViewportObject(event, { anyMode = false } = {}) {
  const camera = state()?.camera;
  if ((!anyMode && currentMode() !== 'object') || !camera) return null;
  setPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const activeHit = activeBody?.visible ? raycaster.intersectObject(activeBody, false)[0] : null;
  const inactiveHit = raycaster.intersectObjects(inactiveBodies.filter(body => body.visible), false)[0];
  if (inactiveHit && (!activeHit || inactiveHit.distance < activeHit.distance - OBJECT_HIT_EPSILON)) {
    return { id:Number(inactiveHit.object.userData.objectId), inactive:true };
  }
  return activeHit ? { id:activeId, inactive:false } : null;
}

function handleViewportActivation(event, stopEvent = true) {
  if ((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)) return false;
  if (currentMode() === 'object') {
    const objectHit = pickViewportObject(event);
    // A distribution draft owns target taps without activating another object.
    if(globalThis.__boxlabSurfaceDistribution?.active&&objectHit){
      if(stopEvent){event.preventDefault();event.stopImmediatePropagation();}
      globalThis.__boxlabSurfaceDistribution.chooseTarget?.(objectHit.id);return true;
    }
    if (objectHit?.inactive) {
      if (stopEvent) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      const id = objectHit.id;
      const objectSelection = globalThis.__boxlabObjectSelection;
      if (objectSelection?.multi) {
        const ids = objectSelection.ids;
        ids.has(id) ? ids.delete(id) : ids.add(id);
        objectSelection.select([...ids]);
        const object = objects.find(item => item.id === id);
        if (status) status.textContent = `${object?.name || 'Object'} ${ids.has(id) ? 'added to' : 'removed from'} Multi selection`;
      } else {
        activateObject(id);
      }
      return true;
    }
  }
  const active = activeObject();
  if (active?.locked && !active.vertexPaint && activeBody && hitObject(event, activeBody)) {
    if (stopEvent) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    if (status) status.textContent = active.kind === 'reference'
      ? `${active.name} • Reference guide • read-only • available for snapping`
      : `${active.name} is locked • unlock it in the Outliner to edit`;
    return true;
  }
  return false;
}

function installViewportActivation() {
  const beginActivation = event => {
    if((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active)){touchTap=null;return;}
    if(event.target!==canvas)return;
    if(event.pointerType==='touch'&&globalThis.__boxlabSurfaceTransform?.active){touchTap=null;return;}
    if(event.pointerType!=='touch'&&globalThis.__boxlabLasso?.isArmed?.())return;
    if(currentMode()==='object'&&pickViewportObject(event))window.dispatchEvent(new CustomEvent('boxlab-background-tap-cancelled'));
    if (event.pointerType === 'touch'||(globalThis.__boxlabObjectSelection?.multi&&!pickViewportObject(event))) {
      if (!event.isPrimary) {
        if (touchTap) touchTap.cancelled = true;
        return;
      }
      touchTap = {
        pointerId:event.pointerId,
        x:event.clientX,
        y:event.clientY,
        cancelled:false,
        objectMode:currentMode() === 'object',
        startedAt:performance.now()
      };
      return;
    }
    if (!event.isPrimary) return;
    handleViewportActivation(event, true);
  };
  // Multi activation must precede transform document/window consumers.
  window.addEventListener('pointerdown',event=>{if(globalThis.__boxlabObjectSelection?.multi)beginActivation(event);},true);
  canvas?.addEventListener('pointerdown',event=>{if(!globalThis.__boxlabObjectSelection?.multi)beginActivation(event);},true);

  window.addEventListener('pointermove', event => {
    if (!touchTap || event.pointerId !== touchTap.pointerId) return;
    const dx=event.clientX-touchTap.x,dy=event.clientY-touchTap.y;
    if (!touchTap.cancelled&&dx*dx+dy*dy > TOUCH_TAP_MOVE_PX*TOUCH_TAP_MOVE_PX){touchTap.cancelled=true;window.dispatchEvent(new CustomEvent('boxlab-background-tap-cancelled'));}
  }, true);

  window.addEventListener('pointerup', event => {
    if (!touchTap || event.pointerId !== touchTap.pointerId) return;
    const candidate=touchTap;touchTap=null;
    if ((globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexPaint?.active||globalThis.__boxlabSurfaceTransform?.active) || candidate.cancelled || !candidate.objectMode || currentMode() !== 'object') return;
    if(performance.now()-candidate.startedAt>350)return;
    if(!pickViewportObject(event)){if(globalThis.__boxlabSurfaceDistribution?.active)return;window.dispatchEvent(new CustomEvent('boxlab-pencil-background-tap',{detail:{pointerId:event.pointerId,timeStamp:event.timeStamp,clientX:event.clientX,clientY:event.clientY,source:'object-activation'}}));return;}
    handleViewportActivation(event, false);
  }, true);

  window.addEventListener('pointercancel', event => {
    if (touchTap && event.pointerId === touchTap.pointerId) touchTap=null;
  }, true);
}

function ensureInactiveLayer(){
  const scene=state()?.scene;
  if(!scene)return null;
  if(inactiveLayer?.parent===scene)return inactiveLayer;
  clearInactiveLayer();
  inactiveLayer=new THREE.Group();
  inactiveLayer.name='BoxLab Inactive Objects';
  inactiveLayer.userData.boxlabInactiveLayer=true;
  scene.add(inactiveLayer);
  return inactiveLayer;
}
function clearInactiveLayer(keepGeometry=false){
  if(!inactiveLayer)return;
  for(const child of [...inactiveLayer.children]){
    inactiveLayer.remove(child);
    globalThis.__boxlabRenderModes?.clear?.(child);
    child.traverse?.(node=>{
      if(node.geometry?.dispose&&node.geometry!==child.userData.boxlabCachedGeometry)node.geometry.dispose();
    });
    const original=child.userData.boxlabOriginalMaterial;
    if(original!==child.material&&original?.userData?.disposable)original.dispose?.();
    if(child.material?.userData?.disposable)child.material.dispose?.();
  }
  inactiveBodies=[];
  if(!keepGeometry){
    for(const entry of inactiveLayer.userData.boxlabGeometryCache?.values()||[])entry.geometry.dispose();
    inactiveLayer.userData.boxlabGeometryCache?.clear();
  }
}
function rebuildInactiveLayer(body){
  const perf=globalThis.__boxlabPerformance,perfStart=perf?.start();
  const layer=ensureInactiveLayer();
  if(!layer)return;
  clearInactiveLayer(true);
  const geometryCache=layer.userData.boxlabGeometryCache ||= new Map(),usedCacheObjects=new Set();
  for(const object of objects){
    if(object.id===activeId||!shouldShow(object))continue;
    try{
      const staticReference=isStaticReference(object);
      const display=displayMeshFor(object);
      const material=body.material?.clone?.()||new THREE.MeshStandardMaterial({roughness:.62,metalness:.02,side:THREE.DoubleSide});
      material.transparent=true;
      material.opacity=object.locked?.32:.52;
      material.userData={...(material.userData||{}),disposable:true};
      let geometry,cachedGeometry=null;
      if(staticReference||(object.settings?.subd&&!object.sourceId)){
        let entry=geometryCache.get(object);
        if(entry?.display!==display){
          geometry=display.triangulatedGeometry();
          entry?.geometry.dispose();entry={display,geometry};geometryCache.set(object,entry);
        }
        geometry=entry.geometry;cachedGeometry=geometry;usedCacheObjects.add(object);
      }else geometry=display.triangulatedGeometry();
      const inactive=new THREE.Mesh(geometry,material);
      inactive.userData={kind:'boxlab-inactive-body',objectId:object.id};
      inactive.userData.boxlabSnapName=object.name;inactive.userData.boxlabSnapMesh=display;
      const uvPayload=displayUVPreviewFor(display);
      if(uvPayload)inactive.userData.boxlabSubdUVPreview={mesh:display,payload:uvPayload};
      if(cachedGeometry)inactive.userData.boxlabCachedGeometry=cachedGeometry;
      inactive.renderOrder=-1;
      inactiveBodies.push(inactive);
      layer.add(inactive);
      if(object.settings?.meshRelax||object.settings?.meshSmooth)inactive.userData.boxlabRefinedDisplay=display;
      if(object.settings?.subd&&object.settings.subdFlat)addKeepShapeEdges(inactive,display);
      else if((object.settings?.meshRelax||object.settings?.meshSmooth)&&hasMeshRefinement(object.settings)&&!meshRefinementBlock(object,object.mesh))addKeepShapeEdges(inactive,display,true);
      globalThis.__boxlabRenderModes?.apply?.(inactive);
    }catch(error){
      globalThis.__boxlabGestureDebug?.log?.('LINKED RENDER ERROR',{id:object.id,message:error?.message||String(error)});
      console.warn('BoxLab inactive object render skipped',error);
    }
  }
  for(const [object,entry] of geometryCache)if(!usedCacheObjects.has(object)){entry.geometry.dispose();geometryCache.delete(object);}
  globalThis.__boxlabRenderModes?.refreshStudio?.();
  perf?.stage?.('inactive',perfStart);
}

function installRenderObserver() {
  if (THREE.Group.prototype.__boxlabMultiObjectInstalled) return;
  const baseAdd = THREE.Group.prototype.add;
  const groupSuppressedKinds=new Set(['edge','vertex','mirror-edge','edge-selection-overlay','cage-edge-batch','cage-vertex-batch']);
  THREE.Group.prototype.add = function (...items) {
    const body = items.find(item => item?.userData?.kind === 'body');
    const activeSource = body ? state()?.mesh : null;
    if (body) {
      activeRoot = this;
      activeBody = body;
      const perf=globalThis.__boxlabPerformance,perfStart=perf?.start();
      saveActive();
      perf?.stage?.('scene-sync',perfStart);
      body.visible = activeShouldShow();
    } else if (this === activeRoot) {
      const show = activeShouldShow(),groupContext=globalThis.__boxlabObjectSelection?.wholeGroupId!=null;
      for (const item of items) if (item?.userData?.kind !== 'boxlab-inactive-body') item.visible = show && !(groupContext&&groupSuppressedKinds.has(item?.userData?.kind));
      const retopo=globalThis.__boxlabRetopo;
      if(retopo?.active&&activeId!=null&&(activeId===retopo.referenceId||(retopo.drawQuads&&activeId===retopo.retopoId))){
        for(const item of items)if(['cage-edge-batch','cage-vertex-batch','mirror-edge'].includes(item?.userData?.kind))item.visible=false;
      }
    }

    const result = baseAdd.apply(this, items);
    if (body) {
      rebuildInactiveLayer(body);
      activeSource?.edges?.();
      queueOutliner();
      queueMicrotask(()=>globalThis.__boxlabBooleanUX?.sync?.());
    }
    return result;
  };
  THREE.Group.prototype.__boxlabMultiObjectInstalled = true;
}

// Commit the outgoing Object placement before main changes selection mode.
// The render observer otherwise sees Face mode and can treat a pending object
// transform as a shared component edit using the previous instance matrix.
function linkedModeTrace(stage){
  const debug=globalThis.__boxlabGestureDebug,object=activeObject();
  if(!debug?.enabled||!object?.sourceId)return;
  const bounds=mesh=>{if(!mesh?.vertices?.length)return '-';const box=new THREE.Box3().setFromPoints(mesh.vertices),v=box.getCenter(new THREE.Vector3());return [v.x,v.y,v.z].map(n=>Number(n.toFixed(3))).join(',');};
  const source=linkedSources.get(object.sourceId),evaluated=source?transformEditableMesh(source.mesh,matrixForInstance(object)):null;
  debug.log('LINKED '+stage,{mode:currentMode(),id:object.id,live:bounds(state()?.mesh),stored:bounds(object.mesh),evaluated:bounds(evaluated),source:bounds(source?.mesh),visible:object.visible,solo:soloId,body:activeBody?.visible,faces:state()?.mesh?.faces?.length,ui:document.querySelector('#selectionModes button.active')?.dataset?.mode,peers:objects.map(o=>o.id+':'+(o.visible?'on':'off')+':'+bounds(o.mesh)).join(';'),inactive:inactiveBodies.length});
}
function flushLinkedPlacementOnModeChange(event){
  const button=event.target?.closest?.('#selectionModes button'),next=button?.dataset?.mode;
  if(currentMode()==='object'&&next&&next!=='object'&&activeObject()?.sourceId){
    linkedModeTrace('BEFORE '+next);saveActive();linkedModeTrace('SAVED');
    setTimeout(()=>linkedModeTrace('AFTER '+next),0);
  }
}
function installUI() {
  document.addEventListener('click',event=>{
    if(!activeObject()?.vertexPaint||!event.target?.closest?.('#editDrawer button,#modifiersDrawer button,#editDrawer input,#modifiersDrawer input'))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(status)status.textContent='Topology protected · use Move, Scale, Rotate or Clear paint.';
  },true);

  const standardRow=addButton?.parentElement;
  if(standardRow&&!document.querySelector('#objectActionMore')){
    linkedDuplicateButton=document.createElement('button');
    linkedDuplicateButton.type='button';
    linkedDuplicateButton.id='linkedDuplicateBtn';
    linkedDuplicateButton.textContent='Linked Duplicate';
    linkedDuplicateButton.title='Create a linked copy with independent object placement';
    makeUniqueButton=document.createElement('button');
    makeUniqueButton.type='button';
    makeUniqueButton.id='makeUniqueBtn';
    makeUniqueButton.textContent='Make Unique';
    makeUniqueButton.title='Detach the active linked instance from shared geometry';

    const more=document.createElement('details');
    more.id='objectActionMore';
    more.className='object-action-more';
    const summary=document.createElement('summary');
    summary.textContent='•••';
    summary.title='More object actions';
    const menu=document.createElement('div');
    menu.className='object-action-menu';
    menu.append(renameButton,linkedDuplicateButton,makeUniqueButton,deleteButton);
    more.append(summary,menu);
    standardRow.style.gridTemplateColumns='minmax(0,1fr) minmax(0,1fr) 42px';
    standardRow.append(more);
    menu.addEventListener('click',event=>{if(event.target.closest('button'))queueMicrotask(()=>{more.open=false;});});
  }
  addButton?.addEventListener('click', () => addObject(EditableMesh.cube(1), 'Cube', { enterObjectMode:true }));
  duplicateButton?.addEventListener('click', duplicateActive);
  linkedDuplicateButton?.addEventListener('click', linkedDuplicateActive);
  makeUniqueButton?.addEventListener('click', makeActiveUnique);
  renameButton?.addEventListener('click', renameActive);
  deleteButton?.addEventListener('click', deleteActive);
  document.querySelectorAll('#selectionModes button').forEach(button => button.addEventListener('click', queueOutliner));
  window.addEventListener('boxlab-bridge-state', () => {
    const live = state()?.mesh;
    const active = activeObject();
    if (live && active) {
      active.mesh = live.clone();
      active.settings = captureSettings();
    }
    queueOutliner();
  });
}

function initialize() {
  if (initialized || !state()?.mesh || !history()) return false;
  initialized = true;
  const initial = {
    id: nextId++,
    name:'Cube',
    mesh:state().mesh.clone(),
    visible:true,
    locked:false,
    settings:cloneSettings(),
    history:captureHistory()
  };
  initial.glbPassthrough=createNativeUVCandidate(initial.mesh,'box');
  objects = [initial];
  activeId = initial.id;
  installRenderObserver();
  installUI();
  window.addEventListener('click',flushLinkedPlacementOnModeChange,true);
  window.addEventListener('keydown', event => {
    if(globalThis.__boxlabUVWorkspace?.active)return;
    if (currentMode() !== 'object') return;
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target=event.target;
    if (target?.matches?.('input,textarea,select,[contenteditable="true"]') || target?.closest?.('#boxlabRenameDialog')) return;
    if (!deleteButton || deleteButton.disabled) return;
    event.preventDefault();
    deleteButton.click();
  }, true);
  globalThis.__boxlabObjectManager = {
    protectVertexPaintTopology,
    deleteObjects,
    restoreSceneSnapshot:restoreSceneObjects,
    replaceActiveMesh(mesh) {
      const object=activeObject(),live=state()?.mesh;
      if(!object||!live||object.locked||object.kind==='reference'||object.sourceId||!mesh?.clone)return false;
      replaceMeshInPlace(live,mesh);object.mesh=mesh.clone();forceRender();renderOutliner();return true;
    },
    validateBasicProjectLinks(sceneObjects) { try { projectLinkedSources(sceneObjects);return true; } catch { return false; } },
    replaceBasicProjectScene(sceneObjects, wantedId) {
      const live=state()?.mesh;
      if(!live||!Array.isArray(sceneObjects))return false;
      if(sceneObjects.some(o=>!o.mesh?.clone||(o.glbPassthrough&&(o.glbPassthrough.version!==1||!['glb','boxlab','nomad'].includes(o.glbPassthrough.source)))))return false;
      // All validation and confirmation must be performed by the caller.
      const ids=new Set(sceneObjects.map(o=>o.id));
      if(ids.size!==sceneObjects.length||[...ids].some(id=>!Number.isSafeInteger(id)||id<1||id>=Number.MAX_SAFE_INTEGER))return false;
      const editable=o=>o.kind!=='reference'&&(!o.locked||o.vertexPaint);
      const active=sceneObjects.find(o=>o.id===wantedId&&editable(o))||sceneObjects.find(editable);
      // Stage independent meshes/settings before touching the live scene.
      let prepared, previous, links;
      const h=history();
      try {
        for(const o of sceneObjects)if(o.glbPassthrough?.source==='nomad')validateNomadResource(o.glbPassthrough);
        prepared=sceneObjects.map(o=>({...o,locked:o.kind==='reference'?true:!!o.locked,mesh:o.mesh.clone(),history:{undo:[],redo:[]},settings:cloneSettings(o.settings)}));
        links=projectLinkedSources(prepared);
        previous={mesh:live.clone(),settings:captureSettings(),objects,activeId,soloId,nextId,nextSourceId,
          sources:new Map(linkedSources),undo:h?.undoStack?.slice(),redo:h?.redoStack?.slice()};
      } catch { return false; }
      try {
        replaceMeshInPlace(live,active?prepared.find(o=>o.id===active.id).mesh:new EditableMesh([],[]));
        objects=prepared;
        activeId=active?.id??null;
        soloId=null;
        linkedSources.clear();for(const [id,source] of links.sources)linkedSources.set(id,source);
        nextSourceId=links.next;
        nextId=prepared.reduce((id,o)=>Math.max(id,o.id+1),nextId);
        restoreSettings(active?.settings||{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true});
        forceRender();
        renderOutliner();
        // History is cleared only after successful replacement/render setup.
        h?.clear?.();
      } catch {
        objects=previous.objects;activeId=previous.activeId;soloId=previous.soloId;nextId=previous.nextId;nextSourceId=previous.nextSourceId;
        linkedSources.clear();for(const [id,source] of previous.sources)linkedSources.set(id,source);
        if(previous.undo&&h?.undoStack)h.undoStack.splice(0,h.undoStack.length,...previous.undo);
        if(previous.redo&&h?.redoStack)h.redoStack.splice(0,h.redoStack.length,...previous.redo);
        replaceMeshInPlace(live,previous.mesh);
        try { restoreSettings(previous.settings);forceRender();renderOutliner(); } catch {}
        return false;
      }
      globalThis.__boxlabImportMesh?.cancelPending?.('Import cancelled • project changed');
      return true;
    },
    addMesh(mesh, name = 'Object', options = {}) { return addObject(mesh, name, options); },
    addImportedMeshes,
    activate(id) { return activateObject(id); },
    pickObject(event, options) { return pickViewportObject(event, options); },
    joinObjects(ids,options) { return joinObjects(ids,options); },
    linkedDuplicate() { return linkedDuplicateActive(); },
    linkedDuplicateObject(id, options={}) { return linkedDuplicateObject(objects.find(item=>item.id===id),options); },
    nextDuplicateName(name) { return nextDuplicateName(name); },
    makeUnique() { return makeActiveUnique(); },
    balloonMeshBlock() { return balloonMeshBlock(activeObject(),state()?.mesh); },
    convertBalloonToMesh,
    bakeMeshRefinement() {
      const object=activeObject(),live=state()?.mesh,settings=captureSettings();
      const blocked=meshRefinementBlock(object,live,{settings});
      if(blocked)return {ok:false,reason:blocked};
      const next=refineMeshForModifiers(live,object,settings);
      if(next===live)return {ok:false,reason:'No movable vertices at these settings.'};
      const sceneHistory=globalThis.__boxlabObjectHistory,before=sceneHistory?.capture?.();
      if(!before||!sceneHistory?.checkpointSnapshot?.(before,live))return {ok:false,reason:'Scene history is not ready.'};
      replaceMeshInPlace(live,next);object.mesh=next.clone();
      object.settings=cloneSettings({...settings,meshRelax:0,meshSmooth:0});
      restoreSettings(object.settings);saveActive();forceRender();renderOutliner();
      return {ok:true};
    },
    async bakeNativePaintModifiers(options) {
      const object=activeObject(),live=state()?.mesh;
      if(!object||!live||!hasNativeModifierPaint(object)||object.glbPassthrough?.source!=='boxlab')return {ok:false,reason:'Select a native painted mesh'};
      saveActive();
      const settings=JSON.stringify(captureSettings()),geometry=JSON.stringify({v:live.vertices.map(v=>v.toArray()),f:live.faces,c:[...live.creases],g:live.faceGroups,e:[...(live.looseEdges||[])],l:[...(live.looseVertices||[])]});
      const payload=object.glbPassthrough,payloadJSON=JSON.stringify(payload),resources=paintFields.map(field=>object[field]);
      const same=()=>activeObject()===object&&state()?.mesh===live&&!object.locked&&object.kind!=='reference'&&!object.sourceId&&!object.booleanRecipe&&!object.arrayRecipe&&!object.curveProfile&&object.glbPassthrough===payload&&JSON.stringify(payload)===payloadJSON&&paintFields.every((field,i)=>object[field]===resources[i])&&JSON.stringify(captureSettings())===settings&&JSON.stringify({v:live.vertices.map(v=>v.toArray()),f:live.faces,c:[...live.creases],g:live.faceGroups,e:[...(live.looseEdges||[])],l:[...(live.looseVertices||[])]})===geometry&&(!options.isCurrent||options.isCurrent());
      const owner=globalThis.__boxlabExportAs,subd=object.settings.subd;
      const evaluated=(subd?subdBaseForUV:mirrorBaseForUV)(object,live,owner?.topologySignature,options);
      if(!evaluated.ok)return evaluated;
      const staged=await stageNativeModifierPaint(object,live,evaluated,owner);
      if(!staged.ok)return staged;
      if(!same())return {ok:false,reason:'Object or live modifiers changed during Bake.'};
      const sceneHistory=globalThis.__boxlabObjectHistory,before=sceneHistory?.capture?.();
      if(!before||!sceneHistory?.checkpointSnapshot?.(before,live))return {ok:false,reason:'Scene history is not ready'};
      replaceMeshInPlace(live,evaluated.mesh);object.mesh=evaluated.mesh.clone();object.glbPassthrough=evaluated.payload;Object.assign(object,staged.replacements);
      object.settings=cloneSettings({...object.settings,subd:false,mirror:{x:false,y:false,z:false}});
      restoreSettings(object.settings);saveActive();forceRender();renderOutliner();
      return {ok:true};
    },
    applyMirrorForUV(options) {
      const object=activeObject(),live=state()?.mesh;
      if(!object||!live||object.vertexPaint)return {ok:false,reason:'Select an active Base mesh; clear vertex paint before topology edits'};
      if(hasNativeModifierPaint(object))return {ok:false,reason:'Use Modifiers → Bake to retain native paint.'};
      saveActive();
      const result=mirrorBaseForUV(object,live,globalThis.__boxlabExportAs?.topologySignature,options);if(!result.ok)return result;
      const sceneHistory=globalThis.__boxlabObjectHistory,before=sceneHistory?.capture?.();
      if(!before||!sceneHistory?.checkpointSnapshot?.(before,live))return {ok:false,reason:'Scene history is not ready'};
      replaceMeshInPlace(live,result.mesh);object.mesh=result.mesh.clone();if(result.payload)object.glbPassthrough=result.payload;
      object.settings=cloneSettings({...object.settings,mirror:{x:false,y:false,z:false}});
      restoreSettings(object.settings);saveActive();forceRender();renderOutliner();
      return {ok:true};
    },
    applySubdForUV(options) {
      const object=activeObject(),live=state()?.mesh;
      if(!object||!live||object.vertexPaint)return {ok:false,reason:'Select an active Base mesh; clear vertex paint before topology edits'};
      if(hasNativeModifierPaint(object))return {ok:false,reason:'Use Modifiers → Bake to retain native paint.'};
      saveActive();
      const result=subdBaseForUV(object,live,globalThis.__boxlabExportAs?.topologySignature,options);if(!result.ok)return result;
      const sceneHistory=globalThis.__boxlabObjectHistory,before=sceneHistory?.capture?.();
      if(!before||!sceneHistory?.checkpointSnapshot?.(before,live))return {ok:false,reason:'Scene history is not ready'};
      replaceMeshInPlace(live,result.mesh);object.mesh=result.mesh.clone();if(result.payload)object.glbPassthrough=result.payload;
      object.settings=cloneSettings({...object.settings,subd:false,mirror:{x:false,y:false,z:false}});
      restoreSettings(object.settings);saveActive();forceRender();renderOutliner();
      return {ok:true};
    },
    makeUniqueIds(ids=[]) { return makeObjectsUnique(ids,false); },
    linkedIds(id) { const object=objects.find(item=>item.id===id); return object?.sourceId?objects.filter(item=>item.sourceId===object.sourceId).map(item=>item.id):[]; },
    sourceId(id) { return objects.find(item=>item.id===id)?.sourceId||null; },
    resetAll,
    saveActive,
    getObject(id) { return objects.find(item=>item.id===id); },
    refreshOutliner() { renderOutliner(); },
    activeObject, // Stored identity for display readers; does not save mesh/history.
    get activeId() { return activeId; },
    // Identity changes only on full scene replacement/reset; no save or clone.
    get projectIdentity() { return objects; },
    groupMetadata,
    get objects() { saveActive(); return objects; },
    get soloId() { return soloId; }
  };
  globalThis.__boxlabObjectGeometry={version:'0.36.18.346',sourceId:id=>globalThis.__boxlabObjectManager?.sourceId?.(id)||null,linkedIds:id=>globalThis.__boxlabObjectManager?.linkedIds?.(id)||[]};
  window.dispatchEvent(new Event('boxlab-object-manager-ready'));
  renderOutliner();
  forceRender();
  return true;
}

installViewportActivation();
if (!initialize()) {
  const tryInit = () => { if (initialize()) window.removeEventListener('boxlab-bridge-state', tryInit); };
  window.addEventListener('boxlab-bridge-state', tryInit);
}
