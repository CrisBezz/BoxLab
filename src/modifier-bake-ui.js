import {hasMeshRefinement,meshRefinementBlock} from './whole-mesh-refine.js?v=0.36.18.1342';
import {clearModifierUVsAndPaint,hasModifierUVResetData,planModifierUVReset} from './modifier-uv-reset.js?v=0.36.18.1348';
import {mirrorBaseUVError} from './uv-mirror-preparation.js?v=0.36.18.1339';
import {subdBaseUVError} from './uv-subd-preparation.js?v=0.36.18.1340';

const drawer=document.querySelector('#modifiersDrawer');
const status=document.querySelector('#selectionStatus');
const bridge=()=>globalThis.__boxlabSelectionBridge;
const mode=()=>bridge()?.mode?.()||document.querySelector('#selectionModes [data-mode].active')?.dataset.mode;
const manager=()=>globalThis.__boxlabObjectManager;
const signature=()=>globalThis.__boxlabExportAs?.topologySignature;
const history=()=>globalThis.__boxlabObjectHistory;
const busy=()=>globalThis.__boxlabToolSession?.isActive?.()||globalThis.__boxlabMeshHealth?.active;

function readTarget(){
  const axes=Object.fromEntries([...document.querySelectorAll('[data-mirror-axis]')].map(i=>[i.dataset.mirrorAxis,i.checked]));
  const mirrored=Object.values(axes).some(Boolean),subd=!!document.querySelector('#subdToggle')?.checked;
  const m=manager(),object=m?.activeObject?.(),mesh=globalThis.__boxlabBridgeState?.mesh,editMode=mode();
  let reason='';
  if(!subd&&!mirrored)reason='Turn on Mirror or Subdivision to bake it.';
  else if(globalThis.__boxlabRetopo?.active)reason='Tap Done in Retopo before baking.';
  else if(globalThis.__boxlabViewportPaint?.active)reason='Tap Done in Paint before baking.';
  else if(busy())reason='Finish the current tool before baking.';
  else if(!['object','face','edge','vertex'].includes(editMode)||(editMode!=='object'&&!bridge()?.set))reason='Finish the current workspace before baking.';
  else if(hasMeshRefinement(refineValues()))reason='Bake or zero Relax / Smooth first.';
  else if(!object||!mesh||object.locked||object.kind==='reference')reason='Select an unlocked editable object.';
  else if(globalThis.__boxlabObjectSelection?.ids?.size>1)reason='Select just one object to bake.';
  else if(object.sourceId)reason='Make this linked object unique before baking.';
  else if(mesh.looseEdges?.size||mesh.looseVertices?.size)reason='Finish or remove loose points and edges before baking.';
  else if(mirrored&&[...(mesh.creases?.values()||[])].some(v=>v>0))reason='Mirror Bake cannot retain marked creases yet.';
  else if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint)
    reason='Bake is blocked to protect this object’s paint.';
  else if(object.booleanRecipe||object.arrayRecipe||object.curveProfile)reason='Resolve this object’s other live modifier before baking.';
  else if(mesh.uvs||mesh.faceUVs||mesh.uvLayers||object.glbPassthrough?.uvCorners?.some(Boolean))
    reason='Bake is blocked to protect this object’s UVs.';
  else if(object.materials||object.textures||object.glbPassthrough?.images?.length)
    reason='Bake cannot preserve these material or texture maps yet.';
  else if(!history()?.capture||!history()?.checkpointSnapshot||
    !(subd?m.applySubdForUV:m.applyMirrorForUV))reason='Bake is not ready.';
  else{
    const staged={...object,settings:{...object.settings,mirror:axes,subd,
      subdLevel:Number(document.querySelector('#subdLevel')?.value||1),subdFlat:!!document.querySelector('#subdFlatToggle')?.checked,
      subdAxes:document.querySelector('#subdSeparateAxes')?.checked?[...document.querySelectorAll('[data-subd-axis]')].map(input=>Number(input.value)):null}};
    const error=(subd?subdBaseUVError:mirrorBaseUVError)(staged,mesh,signature());
    if(error)reason=humanReason(error);
  }
  return {subd,mirrored,reason,m,id:object?.id,editMode,object,mesh};
}

function resetTarget({object,mesh,editMode}){
  const shown=hasModifierUVResetData(object,mesh);
  if(!shown)return {shown};
  let reason='';
  if(globalThis.__boxlabObjectSelection?.ids?.size>1)reason='Select just one object to remove UVs and paint.';
  else if(globalThis.__boxlabRetopo?.active||globalThis.__boxlabViewportPaint?.active||busy()||!['object','face','edge','vertex'].includes(editMode))
    reason='Finish the current tool before removing UVs and paint.';
  else if(!history()?.capture||!history()?.checkpointSnapshot)reason='Scene history is not ready.';
  else reason=planModifierUVReset(object,mesh,signature()).reason||'';
  return {shown,reason};
}

function humanReason(error){
  if(error.includes('preparation limit'))return 'The result exceeds the 20,000 face-corner limit. Lower the level or turn off an axis.';
  if(error.startsWith('Apply Mirror for UV')||error.startsWith('Apply SubD for UV'))return 'Bake needs a plain, unpainted mesh without UV maps or other live modifiers.';
  return error;
}

function refineValues(){
 return {meshRelax:Number(document.querySelector('#wholeMeshRelax')?.value)||0,
   meshSmooth:Number(document.querySelector('#wholeMeshSmooth')?.value)||0};
}
function install(){
  const content=drawer?.querySelector('.drawer-content');
  if(!content||drawer.querySelector('#bakeModifiersBtn'))return;
  const block=document.createElement('section');
  block.className='boxlab-bake-modifier';
  block.style.cssText='display:grid;gap:5px;margin-top:12px;';
  block.innerHTML='<button type="button" id="bakeModifiersBtn" aria-disabled="true" style="min-height:42px;margin:0" aria-describedby="bakeModifiersHint">Bake Modifiers</button><small id="bakeModifiersHint" role="status" style="font-size:12px;line-height:1.3"></small><button type="button" id="bakeRemoveUVPaintBtn" class="danger" aria-describedby="bakeRemoveUVPaintHint" style="min-height:42px;margin:0" hidden>Remove UVs &amp; Paint</button><small id="bakeRemoveUVPaintHint" style="font-size:12px;line-height:1.3" hidden></small>';
  content.append(block);
  const refine=document.createElement('section');
  refine.id='wholeMeshRefinement';
  refine.style.cssText='display:grid;gap:5px;margin-top:12px';
  refine.innerHTML='<div class="drawer-subtitle">Whole Mesh</div><label class="range-row"><span>Relax</span><input id="wholeMeshRelax" aria-label="Whole Mesh Relax" type="range" min="0" max="100" value="0"><output>0%</output></label><label class="range-row"><span>Smooth</span><input id="wholeMeshSmooth" aria-label="Whole Mesh Smooth" type="range" min="0" max="100" value="0"><output>0%</output></label><button type="button" id="bakeWholeMeshRefine" style="min-height:42px;margin:0">Bake Relax / Smooth</button><button type="button" id="zeroWholeMeshRefine" style="min-height:42px;margin:0" hidden>Reset Relax / Smooth</button><small id="wholeMeshRefineHint" role="status" style="font-size:12px"></small>';
  content.append(refine);
  const sliders=[...refine.querySelectorAll('input')],refineBake=refine.querySelector('#bakeWholeMeshRefine'),
    refineReset=refine.querySelector('#zeroWholeMeshRefine'),refineHint=refine.querySelector('#wholeMeshRefineHint');
  let frame=0;
  const redraw=()=>document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  const refineBlock=()=>{
    if(!['object','vertex','edge','face'].includes(mode())||busy()||globalThis.__boxlabRetopo?.active||
      globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabVertexTweak?.active)
      return 'Finish the current tool first.';
    if(globalThis.__boxlabObjectSelection?.ids?.size>1)return 'Select one object first.';
    return meshRefinementBlock(manager()?.activeObject?.(),globalThis.__boxlabBridgeState?.mesh);
  };
  sliders.forEach(input=>input.addEventListener('input',()=>{
    refresh();
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;redraw();});
  }));
  refineReset.addEventListener('click',()=>{
    if(!manager()?.activeObject?.())return;
    sliders.forEach(input=>input.value='0');redraw();refresh();
  });
  refineBake.addEventListener('click',()=>{
    if(refineBlock())return refresh();
    const result=manager()?.bakeMeshRefinement?.();
    refresh();
    if(status)status.textContent=result?.ok?'Relax / Smooth baked · Undo restores the live preview':result?.reason||'Refinement is not ready.';
  });
  const button=block.querySelector('#bakeModifiersBtn'),hint=block.querySelector('small'),remove=block.querySelector('#bakeRemoveUVPaintBtn'),removeHint=block.querySelector('#bakeRemoveUVPaintHint');
  let queued=false;
  function refresh(){
    if(!drawer.open)return;
    const refinementReason=refineBlock(),refining=hasMeshRefinement(refineValues());
    for(const input of sliders){input.disabled=!!refinementReason;input.nextElementSibling.textContent=input.value+'%';}
    refineBake.disabled=!refining||!!refinementReason;
    refineReset.hidden=!refining;
    refineHint.textContent=refinementReason||(refining?'Relax, then Smooth, before SubD and Mirror. Bake commits only Relax and Smooth.':'Relax evens spacing. Smooth softens the shape.');
    const target=readTarget(),{subd,mirrored,reason}=target;
    const reset=resetTarget(target);
    remove.hidden=!reset.shown;remove.disabled=!!reset.reason;
    removeHint.hidden=!reset.shown;
    removeHint.textContent=reset.shown?(reset.reason||'Remove only from this object. This is a separate Undo step from Bake.'):'';

    button.textContent=subd?(mirrored?'Bake SubD + Mirror':'Bake Subdivision'):mirrored?'Bake Mirror':'Bake Modifiers';
    button.setAttribute('aria-disabled',String(!!reason));
    button.style.opacity=reason?'0.72':'';
    hint.style.color=reason&&(subd||mirrored)?'#ffe0a6':'';
    hint.textContent=reason||(subd&&mirrored?'Bake both active modifiers into the mesh. One Undo restores both.':
      'Convert the preview to editable geometry. One Undo restores the modifier.');
  }
  function queue(){
    if(queued||!drawer.open)return;queued=true;
    queueMicrotask(()=>{queued=false;refresh();});
  }
  button.addEventListener('click',()=>{
    const {m,subd,mirrored,reason,id,editMode}=readTarget();
    if(reason||m?.activeId!==id){
      refresh();
      if(status)status.textContent=reason||'Select the object to bake again.';
      return;
    }
    const label=subd?(mirrored?'SubD + Mirror':'Subdivision'):'Mirror';
    const result=subd?m.applySubdForUV():m.applyMirrorForUV();
    // A bake creates new indices. Stay in the current edit mode, but never
    // silently carry old vertex/edge/face selections onto different geometry.
    if(result?.ok&&editMode!=='object'&&bridge()?.mode?.()===editMode)bridge().set(editMode,[]);
    refresh();
    if(status)status.textContent=result?.ok?label+' baked into editable mesh · Undo restores preview':
      'Bake refused · '+humanReason(result?.reason||'could not evaluate the mesh');
  });
  remove.addEventListener('click',()=>{
    const target=readTarget();
    const reset=resetTarget(target);
    if(!reset.shown||reset.reason)return refresh();
    const name=target.object.name||'this object';
    if(!confirm(`Remove all UVs and paint from “${name}”? The mesh, modifiers and other objects stay unchanged. This is a separate Undo step from Bake.`))return;
    const current=readTarget();
    const checked=resetTarget(current);
    if(current.object!==target.object||current.mesh!==target.mesh||!checked.shown||checked.reason)return refresh();
    const result=clearModifierUVsAndPaint(current.object,current.mesh,signature(),history());
    if(result.ok&&result.changed){
      current.m.saveActive();
      document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
    }
    refresh();
    if(status)status.textContent=result.ok?'UVs & paint removed · Undo to restore · Bake is separate':
      `Nothing removed · ${result.reason}`;
  });
  drawer.addEventListener('toggle',queue);
  document.addEventListener('change',e=>{if(e.target.closest?.('[data-mirror-axis],#subdToggle,#subdLevel,#subdFlatToggle,#directionalSubd'))queue();});
  document.addEventListener('input',e=>{if(e.target.id==='subdLevel'||e.target.matches('[data-subd-axis]'))queue();});
  document.addEventListener('click',e=>{if(e.target.closest?.('#selectionModes,#objectBrowserBtn,#undoBtn,#redoBtn'))queue();});
  const outliner=document.querySelector('#outlinerList');
  if(outliner)new MutationObserver(queue).observe(outliner,{childList:true,subtree:true});
  window.addEventListener('boxlab-object-manager-ready',queue);
  window.addEventListener('boxlab-bridge-state',queue);
  window.addEventListener('boxlab-tool-session-change',queue);
  refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
