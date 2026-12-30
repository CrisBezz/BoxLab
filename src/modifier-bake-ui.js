import {mirrorInputValue} from './mirror.js';
import {hasMeshRefinement,meshRefinementBlock,MAX_REFINEMENT_PERCENT,writeRefinementRange} from './whole-mesh-refine.js?v=0.36.18.1468';
import {clearModifierUVsAndPaint,hasModifierUVResetData,planModifierUVReset} from './modifier-uv-reset.js?v=0.36.18.1488';
import {mirrorBaseUVError} from './uv-mirror-preparation.js?v=0.36.18.1488';
import {subdBaseUVError} from './uv-subd-preparation.js?v=0.36.18.1488';

let paintBakePending=false;
const drawer=document.querySelector('#modifiersDrawer');
const status=document.querySelector('#selectionStatus');
const bridge=()=>globalThis.__boxlabSelectionBridge;
const mode=()=>bridge()?.mode?.()||document.querySelector('#selectionModes [data-mode].active')?.dataset.mode;
const manager=()=>globalThis.__boxlabObjectManager;
const signature=()=>globalThis.__boxlabExportAs?.topologySignature;
const history=()=>globalThis.__boxlabObjectHistory;
const busy=()=>globalThis.__boxlabToolSession?.isActive?.()||globalThis.__boxlabMeshHealth?.active;

// Present the source editor beside the evaluated preview, without introducing
// another editor, conversion path, or editable stack.
function sourceControls(object){
  if(object?.booleanRecipe)return {
    name:'Editable Boolean',action:'Edit Boolean',
    hint:'Edit the Base and Cutter. Apply updates the result and keeps its sources.',
    bake:'The Boolean still has editable sources. Convert the result to a mesh first. Bake stays separate.',
    unavailable:()=>{const result=globalThis.__boxlabEditableBoolean?.eligible?.();return result?.ok?'':result?.reason||'Boolean editor is not ready.';},
    open:()=>globalThis.__boxlabEditableBoolean?.open?.()
  };
  if(object?.arrayRecipe)return {
    name:'Live Array',action:'Edit Array',
    hint:'Change the count or END, choose Edit Source, or Convert to Mesh to keep the current result.',
    bake:'Open Edit Array, then choose Convert to Mesh before baking Mirror or Subdivision.',
    unavailable:()=>{const launch=document.querySelector('#linearArrayLaunchBtn');return launch&&!launch.disabled?'':'Array editor is not ready.';},
    open:()=>document.querySelector('#linearArrayLaunchBtn')?.click()
  };
  if(object?.curveProfile){
    const kind=object.curveProfile.output==='balloon'?'Balloon':'Curve';
    return {name:kind+' Profile',action:'Edit '+kind,
      hint:'Edit the original outline. Apply keeps the profile.',
      bake:kind==='Balloon'?'Convert the Balloon to a mesh first. Bake is a separate step.':
        'A Curve is an outline with no faces. Use it as a profile or rail rather than baking it.',
      unavailable:()=>globalThis.__boxlabCurveProfile?.eligible?.()?'':'This outline can no longer be reopened in its current state.',
      open:()=>globalThis.__boxlabCurveProfile?.open?.(true)};
  }
  return null;
}
function sourceControlBlock(object,editMode){
  if(globalThis.__boxlabRetopo?.active||globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabUVWorkspace?.active||busy()||
    globalThis.__boxlabMainDirectTool?.ownsModellingGesture?.()||globalThis.__boxlabFaceDirect?.active?.()||
    globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabVertexTweak?.active)return 'Finish the current tool first.';
  if(editMode!=='object')return 'Switch to Object mode to edit the source.';
  if(object.locked||object.kind==='reference'||object.sourceId)return 'Select an unlocked independent object.';
  if(globalThis.__boxlabObjectSelection?.ids?.size>1)return 'Select just one object to edit its source.';
  return '';
}

function readTarget(){
  const axes=Object.fromEntries([...document.querySelectorAll('[data-mirror-axis]')].map(i=>[i.dataset.mirrorAxis,mirrorInputValue(i)]));
  const mirrored=Object.values(axes).some(Boolean),subd=!!document.querySelector('#subdToggle')?.checked;
  const m=manager(),object=m?.activeObject?.(),mesh=globalThis.__boxlabBridgeState?.mesh,editMode=mode();
  const source=sourceControls(object),nativeUV=object?.glbPassthrough?.source==='boxlab',nativePaint=nativeUV&&['colourPaint','roughnessPaint','metalnessPaint','opacityPaint'].some(f=>!!object[f]);
  const importedColour=object?.glbPassthrough?.source==='nomad'&&!!object.glbPassthrough.nomadMaterial?.textures?.color;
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
  else if(source)reason=source.bake;
  else if(mesh.looseEdges?.size||mesh.looseVertices?.size)reason='Finish or remove loose points and edges before baking.';
  else if(mirrored&&[...(mesh.creases?.values()||[])].some(v=>v>0))reason='Mirror Bake cannot retain marked creases yet.';
  else if(object.normalPaint||!nativePaint&&(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint))
    reason='Bake is blocked to protect this object’s paint.';
  else if(importedColour&&(!subd||mirrored))reason='Imported colour texture Bake supports Subdivision without Mirror.';
  else if(mesh.uvs||mesh.faceUVs||mesh.uvLayers||(!nativeUV&&!importedColour&&object.glbPassthrough?.uvCorners?.some(Boolean)))
    reason='Bake is blocked to protect this object’s UVs.';
  else if(object.materials||object.textures||(!importedColour&&object.glbPassthrough?.images?.length))
    reason='Bake cannot preserve these material or texture maps yet.';
  else if(!history()?.capture||!history()?.checkpointSnapshot||
    !(subd?m.applySubdForUV:m.applyMirrorForUV))reason='Bake is not ready.';
  else{
    const staged={...object,settings:{...object.settings,mirror:axes,subd,
      subdLevel:Number(document.querySelector('#subdLevel')?.value||1),subdFlat:!!document.querySelector('#subdFlatToggle')?.checked,
      subdAxes:document.querySelector('#subdSeparateAxes')?.checked?[...document.querySelectorAll('[data-subd-axis]')].map(input=>Number(input.value)):null}};
    const error=(subd?subdBaseUVError:mirrorBaseUVError)(staged,mesh,signature(),nativeUV?{retainNativeUVs:true,shareMirroredUVs:true,retainNativePaint:nativePaint}:importedColour?{retainImportedColour:true}:undefined);
    if(error)reason=humanReason(error);
  }
  return {subd,mirrored,reason,m,id:object?.id,editMode,object,mesh,source,nativeUV,nativePaint,importedColour};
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
  const sourceCard=document.createElement('section');
  sourceCard.id='modifierSourceCard';
  sourceCard.hidden=true;
  sourceCard.innerHTML='<div class="drawer-subtitle" id="modifierSourceTitle"></div><button type="button" id="modifierEditSourceBtn" aria-describedby="modifierSourceHint" style="min-height:42px;width:100%;margin:4px 0"></button><small id="modifierSourceHint" class="drawer-hint" role="status"></small>';
  const stack=document.createElement('section');
  stack.id='modifierStackOverview';
  stack.style.cssText='display:grid;gap:4px;margin:2px 0 10px;';
  stack.innerHTML='<div class="drawer-subtitle">Modifier Order</div><strong id="modifierStackObject" style="overflow-wrap:anywhere"></strong><small id="modifierStackStages" aria-label="Live modifier order"></small>';
  const uniqueCard=document.createElement('section');
  uniqueCard.id='modifierLinkedCard';
  uniqueCard.hidden=true;
  uniqueCard.innerHTML='<div class="drawer-subtitle">Linked geometry</div><button type="button" id="modifierMakeUnique" aria-describedby="modifierUniqueHint" style="min-height:42px;width:100%;margin:4px 0">Make Unique</button><small id="modifierUniqueHint" class="drawer-hint"></small>';
  content.prepend(stack,sourceCard,uniqueCard);
  const uniqueButton=uniqueCard.querySelector('button'),uniqueHint=uniqueCard.querySelector('small');
  const stackObject=stack.querySelector('strong'),stackStages=stack.querySelector('small');
  const sourceTitle=sourceCard.querySelector('#modifierSourceTitle'),sourceButton=sourceCard.querySelector('button'),sourceHint=sourceCard.querySelector('small');
  const conversion=document.createElement('div');
  conversion.id='modifierBalloonConversion';conversion.hidden=true;
  conversion.innerHTML='<button type="button" id="modifierBalloonConvert" style="width:100%;min-height:42px" aria-describedby="modifierBalloonHint">Convert to Mesh</button><button type="button" id="modifierBalloonCopy" style="width:100%;min-height:42px" aria-describedby="modifierBalloonHint">Keep Outline + Mesh Copy</button><small id="modifierBalloonHint" class="drawer-hint"></small>';
  sourceCard.append(conversion);
  const convert=conversion.querySelector('#modifierBalloonConvert'),copy=conversion.querySelector('#modifierBalloonCopy'),conversionHint=conversion.querySelector('small');
  const boolActions=document.createElement('div');
  boolActions.id='modifierBooleanConversion';boolActions.hidden=true;
  boolActions.innerHTML='<small id="modifierBooleanSources" class="drawer-hint"></small><button type="button" id="modifierBooleanConvert" style="width:100%;min-height:42px" aria-describedby="modifierBooleanSources">Convert Result to Mesh</button><button type="button" id="modifierBooleanReveal" style="width:100%;min-height:42px" aria-describedby="modifierBooleanSources">Convert + Show Sources</button>';
  sourceCard.append(boolActions);
  const boolSources=boolActions.querySelector('small'),boolConvert=boolActions.querySelector('#modifierBooleanConvert'),boolReveal=boolActions.querySelector('#modifierBooleanReveal');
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
  const passControls=new Map();
  for(const input of sliders){
    const controls=document.createElement('div');
    controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap;';
    input.closest('label').after(controls);
    const label=input.id==='wholeMeshRelax'?'Relax':'Smooth';
    const reset=document.createElement('button');
    reset.type='button';reset.textContent='Reset '+label;reset.style.minHeight='42px';
    controls.append(reset);
    const step=(amount,text,label)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=text;button.setAttribute('aria-label',label);
      button.style.minHeight='42px';
      button.addEventListener('click',()=>{
        if(!scrub&&!refineBlock())setAmount(input,Number(input.value)+amount);
      });
      return button;
    };
    const minus=step(-100,'−1 pass','Remove one '+label+' pass');
    const plus=step(100,'+1 pass','Add one '+label+' pass');
    controls.prepend(minus,plus);
    passControls.set(input,{reset,minus,plus});
    reset.addEventListener('click',()=>{
      if(!scrub&&!refineBlock())setAmount(input,0);
    });
  }
  let frame=0;
  const redraw=()=>document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  const refineBlock=()=>{
    if(!['object','vertex','edge','face'].includes(mode())||busy()||globalThis.__boxlabRetopo?.active||
      globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabVertexTweak?.active)
      return 'Finish the current tool first.';
    if(globalThis.__boxlabObjectSelection?.ids?.size>1)return 'Select one object first.';
    return meshRefinementBlock(manager()?.activeObject?.(),globalThis.__boxlabBridgeState?.mesh);
  };
  let scrub=null;
  const sameTarget=g=>manager()?.activeId===g.id&&globalThis.__boxlabBridgeState?.mesh===g.mesh;
  const refreshPreview=()=>{
    refresh();
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;redraw();});
  };
  const setAmount=(input,value)=>{
    writeRefinementRange(input,value);refreshPreview();
  };
  function endScrub(event,cancel=false){
    const g=scrub;
    if(!g||event&&event.pointerId!==g.pointerId)return;
    scrub=null;
    if(sameTarget(g)){
      if(cancel)setAmount(g.input,g.amount);
      else if(!g.moved){
        const fraction=Math.max(0,Math.min(1,(event.clientX-g.left)/g.width));
        setAmount(g.input,fraction*g.trackMax);
      }
    }
    try{g.input.releasePointerCapture?.(g.pointerId);}catch{}
  }
  for(const input of sliders){
    input.style.touchAction='none';
    // Range inputs have a separate native touch default in WebKit/Chromium.
    // Suppress that owner so it cannot overwrite a relative PointerEvent drag.
    for(const type of ['touchstart','touchmove'])input.addEventListener(type,event=>{
      if(!input.disabled&&event.cancelable)event.preventDefault();
    },{passive:false});
    input.title='Drag left or right. Lift and drag again to keep going.';
    input.addEventListener('input',()=>setAmount(input,input.value));
    input.addEventListener('pointerdown',event=>{
      if(scrub||input.disabled||!event.isPrimary||event.button!==0||refineBlock())return;
      const r=input.getBoundingClientRect();
      if(!r.width)return;
      event.preventDefault();
      input.focus({preventScroll:true});
      scrub={input,id:manager()?.activeId,mesh:globalThis.__boxlabBridgeState?.mesh,pointerId:event.pointerId,
        start:event.clientX,left:r.left,width:r.width,trackMax:Number(input.max),amount:Number(input.value),moved:false};
      try{input.setPointerCapture(event.pointerId);}catch{scrub=null;}
    });
    input.addEventListener('pointermove',event=>{
      const g=scrub;
      if(!g||g.pointerId!==event.pointerId||g.input!==input)return;
      if(!sameTarget(g)||!drawer.open||refineBlock()){endScrub(event,true);return;}
      const dx=event.clientX-g.start;
      if(!g.moved&&Math.abs(dx)<4)return;
      g.moved=true;setAmount(input,g.amount+dx*100/g.width);
    });
    input.addEventListener('pointerup',event=>endScrub(event));
    input.addEventListener('pointercancel',event=>endScrub(event,true));
    input.addEventListener('lostpointercapture',event=>endScrub(event,true));
  }
  window.addEventListener('blur',()=>endScrub(null,true));
  drawer.addEventListener('toggle',()=>{if(!drawer.open)endScrub(null,true);});
  refineReset.addEventListener('click',()=>{
    if(!manager()?.activeObject?.())return;
    endScrub(null,true);
    sliders.forEach(input=>writeRefinementRange(input,0));redraw();refresh();
  });
  refineBake.addEventListener('click',()=>{
    if(scrub||refineBlock())return refresh();
    const result=manager()?.bakeMeshRefinement?.();
    refresh();
    if(status)status.textContent=result?.ok?'Relax / Smooth baked · Undo restores the live preview':result?.reason||'Refinement is not ready.';
  });
  const button=block.querySelector('#bakeModifiersBtn'),hint=block.querySelector('small'),remove=block.querySelector('#bakeRemoveUVPaintBtn'),removeHint=block.querySelector('#bakeRemoveUVPaintHint');
  let queued=false;
  function refresh(){
    if(!drawer.open)return;
    const refinementReason=refineBlock(),refining=hasMeshRefinement(refineValues());
    for(const input of sliders){
      input.disabled=!!refinementReason;input.nextElementSibling.textContent=input.value+'%';
      const {reset,minus,plus}=passControls.get(input),amount=Number(input.value);
      reset.disabled=minus.disabled=input.disabled||amount===0;
      plus.disabled=input.disabled||amount>=MAX_REFINEMENT_PERCENT;
    }
    refineBake.disabled=!refining||!!refinementReason;
    refineReset.hidden=!refining;
    refineHint.textContent=refinementReason||(
      sliders.some(input=>Number(input.value)>=MAX_REFINEMENT_PERCENT)?'Live preview limit reached. Bake before adding more passes.':
      'Lift and drag again to go past 100%. Each 100% adds one pass. Bake commits only Relax and Smooth.');
    const target=readTarget(),{subd,mirrored,reason,source,object,editMode,nativeUV,nativePaint,importedColour}=target;
    const {meshRelax,meshSmooth}=refineValues();
    const stages=[];
    if(source)stages.push(source.name);
    if(meshRelax)stages.push('Relax '+meshRelax+'%');
    if(meshSmooth)stages.push('Smooth '+meshSmooth+'%');
    if(subd){
      const keep=!!document.querySelector('#subdFlatToggle')?.checked;
      const separate=keep&&document.querySelector('#subdSeparateAxes')?.checked;
      const levels=[...document.querySelectorAll('[data-subd-axis]')].map(i=>i.dataset.subdAxis.toUpperCase()+i.value);
      stages.push(separate?'Keep Shape ('+levels.join(' / ')+')':
        (keep?'Keep Shape':'Subdivision')+' L'+(document.querySelector('#subdLevel')?.value||1));
    }
    if(mirrored)stages.push('Mirror '+[...document.querySelectorAll('[data-mirror-axis]:checked')].map(i=>i.dataset.mirrorAxis.toUpperCase()).join('/'));
    const objectLabel=object?.name||'No active object';
    const stagesLabel=stages.join(' → ')||'No live modifiers';
    if(stackObject.textContent!==objectLabel)stackObject.textContent=objectLabel;
    if(stackStages.textContent!==stagesLabel)stackStages.textContent=stagesLabel;
    uniqueCard.hidden=!object?.sourceId;
    if(object?.sourceId){
      // The existing source gate treats linked objects as blocked by design;
      // the shortcut only checks whether this one can be made independent.
      const blocked=uniqueBlock(object,editMode);
      uniqueButton.disabled=!!blocked;
      uniqueHint.textContent=blocked||'Detach only this object. Other linked copies stay linked. Bake is a separate step.';
    }
    sourceCard.hidden=!source;
    if(source){
      const isBoolean=!!object.booleanRecipe;
      const gate=sourceControlBlock(object,editMode);
      const eligibility=isBoolean&&!gate?globalThis.__boxlabEditableBoolean?.eligible?.():null;
      const blocked=gate||(isBoolean?(eligibility?.ok?'':eligibility?.reason||'Boolean editor is not ready.'):source.unavailable());
      sourceTitle.textContent=source.name;
      sourceButton.textContent=source.action;
      sourceButton.disabled=!!blocked;
      sourceHint.textContent=blocked||source.hint;
      if(isBoolean){
        const describe=o=>o?(o.name||'Unnamed object')+(o.visible===false?' (hidden)':''):'Missing';
        const a=manager()?.getObject?.(object.booleanRecipe.aId),b=manager()?.getObject?.(object.booleanRecipe.bId);
        boolSources.textContent='Base: '+describe(a)+' · Cutter: '+describe(b);
        boolConvert.disabled=boolReveal.disabled=!!blocked||object.visible===false;
        boolReveal.hidden=!(a?.visible===false||b?.visible===false);
      }
    }
    boolActions.hidden=!object?.booleanRecipe;
    conversion.hidden=object?.curveProfile?.output!=='balloon';
    if(!conversion.hidden){
      const blocked=manager()?.balloonMeshBlock?.()??'Conversion is not ready.';
      convert.disabled=copy.disabled=!!blocked;
      conversionHint.textContent=blocked||'Both keep this shape and the live modifiers. A mesh copy hides the original outline-editable Balloon.';
    }
    const reset=resetTarget(target);
    remove.hidden=!reset.shown;remove.disabled=!!reset.reason;
    removeHint.hidden=!reset.shown;
    removeHint.textContent=reset.shown?(reset.reason||'Remove only from this object. This is a separate Undo step from Bake.'):'';

    button.textContent=subd?(mirrored?'Bake SubD + Mirror':'Bake Subdivision'):mirrored?'Bake Mirror':'Bake Modifiers';
    button.setAttribute('aria-disabled',String(!!reason||paintBakePending));
    button.style.opacity=reason?'0.72':'';
    hint.style.color=reason&&(subd||mirrored)?'#ffe0a6':'';
    hint.textContent=paintBakePending?'Checking and retaining paint…':reason||(importedColour?'Bake Subdivision with the original NOM colour image and UVs. One Undo restores the preview.':nativeUV?(mirrored?'Keep native UVs'+(nativePaint?' and paint':'')+'; mirrored faces share the same atlas space (confirmation required). One Undo restores the preview.':'Keep native UVs and seams'+(nativePaint?' and paint':'')+' when baking subdivision. One Undo restores the preview.'):(subd&&mirrored?'Bake both active modifiers into the mesh. One Undo restores both.':
      'Convert the preview to editable geometry. One Undo restores the modifier.'));
  }
  function queue(){
    if(queued||!drawer.open)return;queued=true;
    queueMicrotask(()=>{queued=false;refresh();});
  }
  function uniqueBlock(object,editMode){
    if(!object?.sourceId)return 'Select a linked object first.';
    return sourceControlBlock({locked:object.locked,kind:object.kind},editMode)||
      (typeof manager()?.makeUnique==='function'&&history()?.checkpoint?'':'Make Unique is not ready.');
  }
  uniqueButton.addEventListener('click',()=>{
    const m=manager(),object=m?.activeObject?.();
    if(uniqueBlock(object,mode()))return refresh();
    if(!confirm(`Make “${object.name||'this object'}” unique? Other linked copies stay linked. Undo restores this link.`))return;
    if(m.activeObject()!==object||uniqueBlock(object,mode()))return refresh();
    m.makeUnique();
    refresh();
  });
  function convertBalloon(keepOutline){
    const m=manager(),target=m?.activeObject?.();
    if(m?.balloonMeshBlock?.()!=='')return refresh();
    const prompt=keepOutline?'Make a mesh copy and hide the outline-editable original? Undo restores the original visibility.':
      'Keep this shape as a mesh and remove its editable outline? Undo restores the outline.';
    if(!confirm(prompt)||target!==m.activeObject())return;
    const result=m.convertBalloonToMesh(keepOutline);
    refresh();
    if(status)status.textContent=result.ok?(keepOutline?'Mesh copy ready. Find the hidden Balloon in Objects.':
      'Balloon converted to mesh. Undo restores the outline.'):result.reason;
  }
  convert.addEventListener('click',()=>convertBalloon(false));
  copy.addEventListener('click',()=>convertBalloon(true));
  function freezeBoolean(revealSources){
    const m=manager(),object=m?.activeObject?.(),api=globalThis.__boxlabEditableBoolean;
    if(!object?.booleanRecipe||sourceControlBlock(object,mode())||!api?.eligible?.().ok)return refresh();
    const warning=revealSources?'Convert the result to a mesh and show both source objects? They may overlap the result. Undo restores the live Boolean.':
      'Convert the current result to a mesh? Source objects stay as they are. Undo restores the live Boolean.';
    if(!confirm(warning)||object!==m.activeObject())return;
    if(sourceControlBlock(object,mode()))return refresh();
    const result=api.freeze(revealSources);refresh();
    if(status)status.textContent=result.ok?'Boolean result converted · Undo restores source editing':result.reason;
  }
  boolConvert.addEventListener('click',()=>freezeBoolean(false));
  boolReveal.addEventListener('click',()=>freezeBoolean(true));
  sourceButton.addEventListener('click',()=>{
    const m=manager(),object=m?.activeObject?.(),source=sourceControls(object);
    if(!source||sourceControlBlock(object,mode())||source.unavailable())return refresh();
    source.open();
  });
  button.addEventListener('click',async()=>{
    if(paintBakePending)return;
    const target=readTarget(),{m,subd,mirrored,reason,id,editMode,nativeUV,nativePaint,importedColour}=target;
    if(reason||m?.activeId!==id){
      refresh();
      if(status)status.textContent=reason||'Select the object to bake again.';
      return;
    }
    const label=subd?(mirrored?'SubD + Mirror':'Subdivision'):'Mirror';
    if(nativeUV&&mirrored){
      if(!confirm('Keep native UVs when baking Mirror? Reflected faces will share the existing UV atlas space; painting either side later will affect both. Cancel to leave the preview unchanged.'))return;
      const current=readTarget();
      if(current.reason||current.object!==target.object||current.mesh!==target.mesh||current.subd!==subd||current.mirrored!==mirrored||!current.nativeUV)return refresh();
    }
    const options=nativeUV?{retainNativeUVs:true,shareMirroredUVs:mirrored}:importedColour?{retainImportedColour:true}:undefined;
    let result;
    if(nativePaint){
      paintBakePending=true;refresh();
      try{result=await m.bakeNativePaintModifiers({...options,retainNativePaint:true,isCurrent:()=>{const now=readTarget();return !now.reason&&now.object===target.object&&now.mesh===target.mesh&&now.editMode===editMode&&now.nativePaint;}});}
      catch(error){result={ok:false,reason:error.message};}
      finally{paintBakePending=false;}
    }else result=subd?m.applySubdForUV(options):m.applyMirrorForUV(options);
    // A bake creates new indices. Stay in the current edit mode, but never
    // silently carry old vertex/edge/face selections onto different geometry.
    if(result?.ok&&editMode!=='object'&&bridge()?.mode?.()===editMode)bridge().set(editMode,[]);
    refresh();
    if(status)status.textContent=result?.ok?label+' baked into editable mesh'+(importedColour?' · original NOM colour texture and UVs retained':nativeUV?' · native UVs retained'+(nativePaint?' with paint':''):'')+' · Undo restores preview':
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
  document.addEventListener('change',e=>{if(e.target.closest?.('[data-mirror-axis],#subdToggle,#subdLevel,#subdFlatToggle,#subdSeparateAxes,#directionalSubd'))queue();});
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
