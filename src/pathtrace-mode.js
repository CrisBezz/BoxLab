import * as THREE from 'three';
import {LIGHTING_FILE_LIMIT,lightingSetupText,parseLightingSetup,lightingSetupPatch,RENDER_SETUP_FILE_LIMIT,renderSetupText,parseRenderSetup,renderSetupPatch} from './helios-lighting-setup.js?v=0.36.18.1493';
import {existingMaterialDraft,buildMaterialSlotsPayload,prepareMaterialSlot} from './uv-material-slots.js?v=0.36.18.1516';
import {placed,bakeMaterialPlacement} from './material-placement.js?v=0.36.18.1507';
import {installProjection} from './logo-viewcube.js?v=0.36.18.1190';

const wrap=document.querySelector('#viewportWrap');
const status=document.querySelector('#selectionStatus');
const HELIOS_BUNDLE='./helios-tracer.bundle.js?v=0.36.18.1516';
const savedMaterialMaps=new Map();

let active=false;
let interacting=false;
let tracer=null;
let camera=null;
let defaultLights=[];
let defaultMaterials=new Map();
let hud=null;
let modulePromise=null;
let generation=0;
let rebuildTimer=0;
let settleTimer=0;
let lastCameraSignature='';
let lastHudUpdate=0;
let animationFrame=0;
let resizeObserver=null;
let savedControls=null, savedControlsScene='', traceFingerprint='', traceScene='';
let output=null, outputFile=null, pendingEdits=0,traceNotes=[];
const traceDetail=()=>traceNotes.length?'\n'+traceNotes.join(' • '):'';

function state(){return globalThis.__boxlabBridgeState||null;}
function getCamera(){return state()?.camera||null;}
function getRenderer(){return state()?.renderer||globalThis.__boxlabPathTraceBridge?.renderer||null;}

function ensureHud(){
  if(hud||!wrap)return;
  hud=document.createElement('div');
  hud.id='boxlabPathTraceHud';
  hud.style.cssText='position:absolute;right:14px;bottom:34px;z-index:3;pointer-events:none;max-width:min(76vw,520px);padding:8px 10px;border-radius:7px;background:rgba(12,14,18,.88);color:#eef3f8;font:600 11px/1.35 system-ui,-apple-system,sans-serif;letter-spacing:.01em;display:none;white-space:pre-line;backdrop-filter:blur(8px);';
  wrap.append(hud);
}

function message(text,detail=''){
  ensureHud();
  if(hud){hud.style.display=active?'block':'none';hud.textContent=`Helios • ${text}${detail?`\n${detail}`:''}`;}
  if(status)status.textContent=`Helios • ${text}`;
}

function cameraSignature(source){
  if(!source)return'';
  source.updateMatrixWorld(true);
  return [...source.matrixWorld.elements,...source.projectionMatrix.elements].map(value=>Math.round(value*10000)/10000).join(',');
}

function syncCamera(){
  const source=getCamera();
  if(!tracer||!source)return false;
  source.updateMatrixWorld(true);
  const transform=tracer.transform;
  camera.position.copy(source.position).multiplyScalar(transform.scale).add(transform.offset);
  camera.quaternion.copy(source.quaternion);
  camera.up.copy(source.up);
  camera.fov=source.fov;
  camera.aspect=source.aspect;
  camera.near=Math.max(0.001,source.near*transform.scale);
  camera.far=Math.max(camera.near+1,source.far*transform.scale);
  installProjection(camera).set(!!source.isOrthographicCamera,(source.top-source.bottom)*transform.scale);
  camera.zoom=source.zoom;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const signature=cameraSignature(source);
  if(signature!==lastCameraSignature){lastCameraSignature=signature;tracer.reset();return true;}
  return false;
}

function visibleEditableObjects(){
  const manager=globalThis.__boxlabObjectManager;
  manager?.saveActive?.();
  return (manager?.objects||[]).filter(object=>object?.kind!=='reference'&&object?.mesh&&object.visible!==false);
}

function materialMapSceneKey(){
  const manager=globalThis.__boxlabObjectManager;
  manager?.saveActive?.();
  return (manager?.objects||[])
    .filter(object=>object?.kind!=='reference')
    .map(object=>String(object?.id??''))
    .sort()
    .join('|');
}

function materialMapState(material){
  const sceneKey=traceScene;
  let saved=savedMaterialMaps.get(material.id);
  if(!saved||saved.sceneKey!==sceneKey||saved.materialName!==material.name){
    saved={sceneKey,materialName:material.name,restorePresetMaps:false,files:new Map()};
    savedMaterialMaps.set(material.id,saved);
  }
  return saved;
}

async function reapplyMaterialMaps(target,sceneKey){
  const materials=target.getState?.().materials||[];
  const byId=new Map(materials.map(material=>[material.id,material]));
  for(const [id,saved] of savedMaterialMaps){
    const material=byId.get(id);
    if(!material||saved.sceneKey!==sceneKey||saved.materialName!==material.name){
      savedMaterialMaps.delete(id);
      continue;
    }
    if(saved.restorePresetMaps)target.restoreMaterialPresetMaps(id);
    for(const [slot,file] of saved.files)await target.uploadMaterialMap(id,slot,file);
  }
}

async function buildCurrentGLB(current){
  const owner=globalThis.__boxlabExportAs;
  if(typeof owner?.buildGLB!=='function')throw new Error('BoxLab GLB exporter is not ready');
  const objects=visibleEditableObjects();
  if(!objects.length)throw new Error('There are no visible editable objects to trace');
  // Trace uses private GLB plus an exact native height sidecar. Live material
  // placement is sampled without changing source images, UVs or exports.
  const prepared=[],notes=new Set(),displacements=[];
  for(const object of objects){
    if(!current())throw Error('Helios preparation cancelled');
    const p=object.glbPassthrough,d=existingMaterialDraft(p);
    if(!d||(!d.maps.displacement&&!placed(d.placement))){prepared.push(object);continue;}
    let draft={...d,maps:{...d.maps}};
    if(placed(draft.placement)){
      message('sampling material placement…',object.name||'Visible object');
      draft=await bakeMaterialPlacement(draft,prepareMaterialSlot,{uvCorners:p.uvCorners,current});
      notes.add('Placement sampled for render only');
    }
    if(!current())throw Error('Helios preparation cancelled');
    if(draft.maps.displacement){
      displacements.push({id:String(object.id),data:draft.maps.displacement.data,strength:draft.values.displacement,midpoint:draft.values.displacementMid});
      delete draft.maps.displacement;
      notes.add('Height: bounded render-only geometry; NOM map retained');
    }
    const {payload,reason}=buildMaterialSlotsPayload(p,draft);
    if(!payload)throw Error(reason||'Could not prepare material for Helios');
    prepared.push({...object,glbPassthrough:payload});
  }
  if(!current())throw Error('Helios preparation cancelled');
  const result=await owner.buildGLB(prepared,false);
  if(!result?.verification?.pass||!(result.buffer instanceof ArrayBuffer))throw new Error('BoxLab GLB export did not pass verification');
  return {buffer:result.buffer,notes:[...notes],displacements};
}

function resize(interactingNow=interacting){
  if(!active||!tracer||!wrap)return;
  if(output){if(wrap.clientWidth!==output.viewportWidth||wrap.clientHeight!==output.viewportHeight)finishOutput('Output cancelled: viewport resized.');else return;}
  tracer.resize(wrap.clientWidth,wrap.clientHeight,interactingNow);
}

function releaseTracer(){
  if(output)finishOutput('Output cancelled: trace changed.',false);
  const old=tracer;tracer=null;camera=null;lastCameraSignature='';traceNotes=[];
  try{old?.dispose?.();}catch(error){console.warn('Helios trace cleanup failed',error);}
}

async function rebuild(runId=generation){
  if(!active||runId!==generation)return;
  publishControlState(false);
  message('building current BoxLab GLB…');
  releaseTracer();
  try{
    const renderer=getRenderer();
    const source=getCamera();
    if(!renderer||!source)throw new Error('BoxLab renderer or camera is unavailable');
    const current=()=>active&&runId===generation&&!rebuildTimer;
    const {buffer:glb,notes,displacements}=await buildCurrentGLB(current);
    if(!current())return;
    // Private height sidecars are included in render setup identity even though
    // the standards-compliant GLB transport cannot contain them.
    let fingerprint='';
    if(globalThis.crypto?.subtle){
      const hash=async(bytes)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      fingerprint=await hash(glb);
      if(displacements.length){
        const digests=[];for(const d of displacements)digests.push([d.id,d.strength,d.midpoint,await hash(d.data)]);
        fingerprint=await hash(new TextEncoder().encode(JSON.stringify([fingerprint,digests])));
      }
    }
    const sceneKey=materialMapSceneKey()+'|'+fingerprint;
    if(!current())return;
    if(!modulePromise)modulePromise=import(HELIOS_BUNDLE);
    const helios=await modulePromise;
    if(!current())return;
    const next=await helios.createBoxLabHeliosTrace(renderer,glb,displacements);
    if(!current()){next.dispose();return;}
    const defaults=next.getState?.()||{};
    defaultLights=(defaults.lights||[]).map(light=>({...light}));
    defaultMaterials=new Map((defaults.materials||[]).map(material=>[material.id,{...material}]));
    if(savedControls)next.applyPreferences({...savedControls,materials:savedControlsScene===sceneKey?savedControls.materials:[]});
    await reapplyMaterialMaps(next,sceneKey);
    if(!current()){next.dispose();return;}
    tracer=next;traceFingerprint=fingerprint;traceScene=sceneKey;traceNotes=notes;
    publishControlState();
    camera=source.clone();
    camera.matrixAutoUpdate=true;
    syncCamera();
    tracer.resize(wrap.clientWidth,wrap.clientHeight,false);
    message('ready','Helios GPU path tracer • BoxLab materials and GLB textures'+traceDetail());
  }catch(error){
    if(!active||runId!==generation||rebuildTimer)return;
    message('failed',error?.message||String(error));
    console.error('[BoxLab Helios Trace]',error);
    document.dispatchEvent(new CustomEvent('boxlab-pathtrace-failed',{detail:{message:error?.message||String(error)}}));
  }
}

function scheduleRebuild(){
  if(!active)return;
  if(output)finishOutput('Output cancelled: model changed.');
  clearTimeout(rebuildTimer);
  rebuildTimer=setTimeout(()=>{rebuildTimer=0;const runId=++generation;rebuild(runId);},450);
}

function setInteraction(value){
  if(!active||!tracer||output||interacting===value)return;
  interacting=value;
  tracer.reset();
  resize(interacting);
}

function bindControls(){
  const controls=state()?.controls;
  if(!controls||controls.__boxlabHeliosTraceBound)return;
  const start=()=>{clearTimeout(settleTimer);setInteraction(true);};
  const change=()=>{
    if(!active)return;
    clearTimeout(settleTimer);
    setInteraction(true);
    settleTimer=setTimeout(()=>setInteraction(false),180);
  };
  const end=()=>{clearTimeout(settleTimer);settleTimer=setTimeout(()=>setInteraction(false),180);};
  controls.addEventListener('start',start);
  controls.addEventListener('change',change);
  controls.addEventListener('end',end);
  controls.__boxlabHeliosTraceBound={start,change,end};
}

function unbindControls(){
  const controls=state()?.controls,bound=controls?.__boxlabHeliosTraceBound;
  if(!controls||!bound)return;
  controls.removeEventListener('start',bound.start);
  controls.removeEventListener('change',bound.change);
  controls.removeEventListener('end',bound.end);
  delete controls.__boxlabHeliosTraceBound;
}

async function activate(){
  clearTimeout(rebuildTimer);rebuildTimer=0;clearTimeout(settleTimer);
  active=true;interacting=false;generation++;
  globalThis.__boxlabHeliosTraceActive=true;
  ensureHud();if(hud)hud.style.display='block';
  bindControls();
  if(!animationFrame)animationFrame=requestAnimationFrame(animate);
  if(!resizeObserver&&wrap&&'ResizeObserver'in window){resizeObserver=new ResizeObserver(()=>resize());resizeObserver.observe(wrap);}
  await rebuild(generation);
}

function deactivate(){
  active=false;interacting=false;generation++;
  clearTimeout(rebuildTimer);rebuildTimer=0;clearTimeout(settleTimer);
  globalThis.__boxlabHeliosTraceActive=false;
  unbindControls();
  if(animationFrame){cancelAnimationFrame(animationFrame);animationFrame=0;}
  resizeObserver?.disconnect();resizeObserver=null;
  if(hud)hud.style.display='none';
  releaseTracer();
  outputFile=null;outputNotice('');
  document.dispatchEvent(new CustomEvent('boxlab-helios-trace-state',{detail:{active:false,ready:false,state:null}}));
}

function outputNotice(text){
  document.dispatchEvent(new CustomEvent('boxlab-helios-output-notice',{detail:{text,running:!!output,available:!!outputFile}}));
}
function finishOutput(text,restore=true){
  if(!output)return;
  output=null;
  if(restore&&active&&tracer&&wrap){
    tracer.resize(wrap.clientWidth,wrap.clientHeight,interacting);
    tracer.reset();
    publishControlState();
  }
  outputNotice(text);
}
function startOutput(width,height){
  if(output||!tracer||!camera||!wrap)return;
  if(rebuildTimer||pendingEdits){outputNotice('Wait for the current model or material change to settle.');return;}
  outputFile=null;
  clearTimeout(settleTimer);interacting=false;
  try{
    syncCamera();
    const snapshot=camera.clone();
    const orthographic=!!camera.isOrthographicCamera;
    snapshot.aspect=width/height;
    installProjection(snapshot).set(orthographic,camera.top-camera.bottom);
    snapshot.zoom=camera.zoom;
    snapshot.updateProjectionMatrix();snapshot.updateMatrixWorld(true);
    tracer.beginOutput(width,height);
    output={camera:snapshot,width,height,samples:0,target:tracer.getState().settings.maxSamples,
      signature:cameraSignature(getCamera()),viewportWidth:wrap.clientWidth,viewportHeight:wrap.clientHeight};
    outputNotice(`Tracing ${width} × ${height} • 0/${output.target} spp. Viewport will resume when finished.`);
  }catch(error){
    // Restore normal preview even if the exact target failed to allocate.
    tracer.resize(wrap.clientWidth,wrap.clientHeight,interacting);tracer.reset();publishControlState();
    outputNotice('Render output refused: '+(error?.message||String(error)));
  }
}

function publishControlState(isReady=Boolean(tracer)){
  const current=tracer?.getState?.()||null;
  if(current){savedControls=current;savedControlsScene=traceScene;}
  const base=current||savedControls;
  const stateWithCamera=base?{...base,cameraFov:getCamera()?.fov||42}:null;
  document.dispatchEvent(new CustomEvent('boxlab-helios-trace-state',{detail:{active,ready:isReady,state:stateWithCamera}}));
}

function lightingNotice(text){
  document.dispatchEvent(new CustomEvent('boxlab-helios-lighting-notice',{detail:{text}}));
}
function saveLighting(stateNow){
  const bytes=lightingSetupText(stateNow),url=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='BoxLab-lighting.boxlab-lighting';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  lightingNotice('Lighting file prepared. Save it in Files to reuse it.');
}
async function openLighting(file){
  if(!file)return;
  const target=tracer,runId=generation;
  pendingEdits++;
  try{
    if(file.size>LIGHTING_FILE_LIMIT)throw Error('Lighting setup is too large');
    const setup=parseLightingSetup(await file.text());
    if(!active||target!==tracer||runId!==generation){lightingNotice('Lighting load cancelled: trace changed.');return;}
    const patch=lightingSetupPatch(target.getState(),setup);
    target.updateLights(patch.lights);target.updateSettings(patch.settings);
    lightingNotice('Lighting loaded. Materials, camera and model unchanged.');
    publishControlState();
  }catch(error){lightingNotice('Lighting refused: '+(error?.message||String(error)));}
  finally{pendingEdits--;}
}

// Reuse the authoritative orbit camera and renderer controls. Aspect is the
// current viewport's; rendering settings never change the saved model.
function cameraSetup(){
 const source=getCamera(),controls=state()?.controls;
 if(!source||!controls?.target)throw Error('Camera is unavailable');
 return {position:source.position.toArray(),target:controls.target.toArray(),up:source.up.toArray(),fov:source.fov,zoom:source.zoom,
  orthographic:!!source.isOrthographicCamera,height:source.userData.boxlabProjection?.height||6};
}
function applyCameraSetup(setup){
 const source=getCamera(),controls=state()?.controls;
 controls.stopSpin?.();controls.target.fromArray(setup.target);source.position.fromArray(setup.position);source.up.fromArray(setup.up);
 source.fov=setup.fov;installProjection(source).set(setup.orthographic,setup.height);source.zoom=setup.zoom;source.updateProjectionMatrix();controls.update();
}
function assertSetupMaps(){
 if([...savedMaterialMaps.values()].some(m=>m.sceneKey===traceScene&&(m.restorePresetMaps||m.files.size)))throw Error('Temporary render-map replacements are not portable. Save the model and reload BoxLab to clear temporary overrides, or save lighting only.');
}
function saveRenderSetup(stateNow){
 if(rebuildTimer||pendingEdits)throw Error('Wait for the current render change to settle');
 assertSetupMaps();
 const bytes=renderSetupText(stateNow,cameraSetup(),traceFingerprint),url=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='BoxLab-render.boxlab-render';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 lightingNotice('Render setup prepared. Reopen with the matching model.');
}
async function openRenderSetup(file){
 if(!file)return;
 const target=tracer,runId=generation;
 if(rebuildTimer||pendingEdits){lightingNotice('Wait for the current render change to settle');return;}
 pendingEdits++;
 try{
  if(file.size>RENDER_SETUP_FILE_LIMIT)throw Error('Render setup is too large');
  const setup=parseRenderSetup(await file.text());
  if(!active||target!==tracer||runId!==generation||rebuildTimer||pendingEdits!==1){lightingNotice('Render setup cancelled: trace changed.');return;}
  assertSetupMaps();
  const patch=renderSetupPatch(target.getState(),setup,traceFingerprint);
  cameraSetup(); // verify camera owner before applying anything
  target.updateLights(patch.lights);target.updateSettings(patch.settings);for(const {id,patch:material} of patch.materials)target.updateMaterial(id,material);
  applyCameraSetup(patch.camera);target.reset();publishControlState();
  lightingNotice('Render setup loaded. Source model and texture maps unchanged.');
 }catch(error){lightingNotice('Render setup refused: '+(error?.message||String(error)));}
 finally{pendingEdits--;}
}
async function applyDockAction(detail={}){
  if(!active||!tracer)return;
  if(detail.action==='cancel-sized-output'){finishOutput('Render output cancelled.');return;}
  if(detail.action==='save-sized-output'&&outputFile){
    const link=document.createElement('a');link.href=outputFile.url;link.download=outputFile.name;document.body.append(link);link.click();link.remove();return;
  }
  if(output)return; // Freeze all Helios edits during an explicit output.
  if(detail.action==='sized-output'){startOutput(detail.width,detail.height);return;}
  const stateNow=tracer.getState();
  if(detail.action==='save-lighting'){try{saveLighting(stateNow)}catch(error){lightingNotice('Lighting save refused: '+(error?.message||String(error)));}return;}
  if(detail.action==='open-lighting'){await openLighting(detail.file);return;}
  if(detail.action==='save-render-setup'){try{saveRenderSetup(stateNow)}catch(error){lightingNotice('Render setup refused: '+(error?.message||String(error)));}return;}
  if(detail.action==='open-render-setup'){await openRenderSetup(detail.file);return;}
  if(detail.action==='light'){
    const lights=stateNow.lights.map(light=>light.id===detail.id?{...light,...detail.patch}:light);
    tracer.updateLights(lights);
  }else if(detail.action==='reset-light'){
    const defaults=defaultLights.find(light=>light.id===detail.id);
    if(defaults)tracer.updateLights(stateNow.lights.map(light=>light.id===detail.id?{...defaults}:light));
  }else if(detail.action==='material')tracer.updateMaterial(detail.id,detail.patch||{});
  else if(detail.action==='upload-map'){
    pendingEdits++;
    try{
      const target=tracer,runId=generation;
      await target.uploadMaterialMap(detail.id,detail.slot,detail.file);
      if(!active||tracer!==target||generation!==runId)return;
      const material=stateNow.materials.find(item=>item.id===detail.id);
      if(material)materialMapState(material).files.set(detail.slot,detail.file);
    }
    catch(error){message('map upload failed',error?.message||String(error));}
    finally{pendingEdits--;}
  }
  else if(detail.action==='restore-maps'){
    tracer.restoreMaterialPresetMaps(detail.id);
    const material=stateNow.materials.find(item=>item.id===detail.id);
    if(material){const saved=materialMapState(material);saved.restorePresetMaps=true;saved.files.clear();}
  }
  else if(detail.action==='reset-material'){
    const defaults=defaultMaterials.get(detail.id);
    if(defaults){
      const keys=['color','roughness','metalness','ior','transmission','clearcoat','emissiveIntensity','emissiveOpacity','surfaceOpacity','texturePreset','uvScale','uvScaleX','uvScaleY','uvOffsetX','uvOffsetY','uvRotation','normalStrength'];
      const patch=Object.fromEntries(keys.filter(key=>defaults[key]!==undefined).map(key=>[key,defaults[key]]));
      tracer.updateMaterial(detail.id,patch);
    }
  }
  else if(detail.action==='material-preset')tracer.applyMaterialPreset(detail.id,detail.presetId);
  else if(detail.action==='settings')tracer.updateSettings(detail.patch||{});
  else if(detail.action==='lighting-rig')tracer.applyLightingRig(detail.id);
  else if(detail.action==='render-output'){
    const dataUrl=tracer.captureSnapshot?.();
    if(!dataUrl){message('render not complete','Wait for the selected sample target before saving the image.');return;}
    const link=document.createElement('a');
    link.href=dataUrl;
    link.download=`BoxLab-raytrace-${new Date().toISOString().replace(/[:.]/g,'-')}.png`;
    link.click();
  }
  else if(detail.action==='restart')tracer.reset();
  else if(detail.action==='camera')applyCameraPreset(detail.preset);
  else if(detail.action==='camera-fov'){
    const source=getCamera();
    if(source){source.fov=Math.max(20,Math.min(65,Number(detail.value)||42));source.updateProjectionMatrix();tracer.reset();}
  }
  publishControlState();
}

function applyCameraPreset(preset){
  const source=getCamera(),controls=state()?.controls;
  if(!source||!controls?.target)return;
  const directions={
    hero:[.58,.42,.70],front:[0,0,1],side:[1,.08,0],top:[.03,1,.08],closeup:[.58,.42,.70],
  };
  const direction=directions[preset];
  if(!direction)return;
  const target=controls.target.clone();
  const currentDistance=Math.max(.25,source.position.distanceTo(target));
  const distance=preset==='closeup'?currentDistance*.48:currentDistance;
  const vector=new THREE.Vector3(...direction).normalize();
  source.position.copy(target).addScaledVector(vector,distance);
  source.fov=preset==='closeup'?30:preset==='hero'?38:preset==='top'?40:36;
  source.updateProjectionMatrix();
  controls.update();
}

function animate(time){
  animationFrame=0;
  if(!active)return;
  animationFrame=requestAnimationFrame(animate);
  if(!tracer||!camera)return;
  if(output){
    if(cameraSignature(getCamera())!==output.signature){finishOutput('Output cancelled: camera moved.');return;}
    try{
      const job=output;
      job.samples=tracer.renderOutput(job.camera);
      if(job.samples>=job.target){
        const dataUrl=tracer.captureOutput();
        outputFile={url:dataUrl,name:`BoxLab-raytrace-${job.width}x${job.height}-${new Date().toISOString().replace(/[:.]/g,'-')}.png`};
        finishOutput(`Rendered ${job.width} × ${job.height} PNG at ${job.samples} spp. Viewport restored. Tap Save PNG.`);
      }else if(time-lastHudUpdate>250){
        lastHudUpdate=time;
        outputNotice(`Tracing ${job.width} × ${job.height} • ${job.samples}/${job.target} spp.`);
        message('rendering output',`${job.width} × ${job.height} • ${job.samples}/${job.target} spp`+traceDetail());
      }
    }catch(error){finishOutput('Render output failed: '+(error?.message||String(error)));}
    return;
  }
  const changed=syncCamera();
  try{
    const samples=tracer.render(camera,interacting);
    if(time-lastHudUpdate>250){lastHudUpdate=time;const sampleLimit=tracer.getState?.().settings?.maxSamples||128;publishControlState();if(hud)hud.textContent=`Helios Ray Trace • ${samples}/${sampleLimit} spp\n${interacting?'Interactive preview':'PBR materials • studio lighting'}${traceDetail()}`;}
  }catch(error){
    message('render failed',error?.message||String(error));
    console.error('[BoxLab Helios Trace render]',error);
    document.dispatchEvent(new CustomEvent('boxlab-pathtrace-failed',{detail:{message:error?.message||String(error)}}));
  }
}

window.addEventListener('resize',()=>resize());
document.addEventListener('boxlab-helios-dock-action',event=>applyDockAction(event.detail||{}));
window.addEventListener('boxlab-core-mesh-published',scheduleRebuild);
document.addEventListener('boxlab-render-mode-change',event=>{
  if(event.detail?.mode==='pathtrace')activate();
  else if(active)deactivate();
});
ensureHud();
