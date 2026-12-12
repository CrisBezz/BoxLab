import { placeToolSessionPanel } from './tool-session-panel-position.js?v=0.36.18.732';
// Shared Edge/Vertex Extrude panel plus original Vertex tool settings.
// Presentation delegates geometry, gestures and history to authoritative owners.
const targets={Extrude:'#vertexExtrudeBtn',Add:'#addVertexBtn','Build Edge':'#buildEdgeBtn',Bevel:'#vertexBevelBtn',Slide:'#vertexSlideBtn','Merge Dist':'#mergeByDistanceBtn','Clean Vertices':'#cleanVerticesBtn',Relax:'#vertexRelaxBtn'};
const panel=document.createElement('div');panel.id='vertexToolViewportSession';panel.hidden=true;
panel.innerHTML='<strong class="vts-title"></strong><div class="vts-note" role="status"></div><div class="vts-extrude-direction" hidden><button type="button" data-vertex-extrude-direction="free">Free</button><button type="button" data-vertex-extrude-direction="x" data-axis="x">X</button><button type="button" data-vertex-extrude-direction="y" data-axis="y">Y</button><button type="button" data-vertex-extrude-direction="z" data-axis="z">Z</button></div><button type="button" class="vts-extrude-repeat" hidden>Repeat Previous</button><label class="vts-width-row">Width <input class="vts-width" type="range" aria-label="Vertex Bevel Width"/><output class="vts-width-out"></output></label><div class="vts-relax-scope" role="group" aria-label="Relax scope" hidden><button type="button" data-relax-scope="selected">Selected</button><button type="button" data-relax-scope="whole">Whole Model</button></div><label class="vts-follow-row" hidden><input class="vts-follow-surface" type="checkbox"/>Follow Surface</label><label class="vts-follow-row vts-tri-row" hidden><input class="vts-include-triangles" type="checkbox"/>Include Triangles</label><label class="vts-strength-row" hidden>Strength <input type="range" class="vts-strength" aria-label="Relax Strength" min="0" max="100" step="1" value="50"/><output class="vts-strength-out">50%</output></label><label class="vts-follow-row vts-original-row" hidden><input class="vts-show-original" type="checkbox"/>Show Original</label><label class="vts-value-row"><span class="vts-value-label"></span><input class="vts-value" type="number" inputmode="decimal" aria-label="Exact Vertex tool value"/></label><div class="vts-actions"><button type="button" class="vts-done">Done</button><button type="button" class="vts-apply">Apply Exact</button></div>';
document.querySelector('#viewportWrap')?.appendChild(panel);
const style=document.createElement('style');style.textContent='#app:has(#vertexToolViewportSession[data-tool=Extrude]:not([hidden])) #transformStrip{display:none!important}#vertexToolViewportSession{width:280px;padding:10px;border:1px solid #ffffff30;border-radius:12px;background:rgba(16,19,24,.965);color:#eef2f7;font-size:12px;pointer-events:auto;touch-action:none}#vertexToolViewportSession[hidden],#vertexToolViewportSession [hidden]{display:none!important}#vertexToolViewportSession .vts-note{font-size:11px;line-height:1.4;margin:7px 0}#vertexToolViewportSession .vts-extrude-direction{display:flex;gap:5px}#vertexToolViewportSession label{display:grid;grid-template-columns:65px 1fr;gap:6px;align-items:center;margin:8px 0}#vertexToolViewportSession .vts-width-row{grid-template-columns:40px 1fr 35px}#vertexToolViewportSession .vts-relax-scope{display:flex;gap:5px}#vertexToolViewportSession .vts-relax-scope button[aria-pressed=true]{background:#245b91;color:#fff;border-color:#83bfff}#vertexToolViewportSession .vts-follow-row{grid-template-columns:18px 1fr;align-items:center;min-height:32px}#vertexToolViewportSession .vts-strength-row{grid-template-columns:auto minmax(96px,1fr) 4ch;min-height:36px}#vertexToolViewportSession input{width:100%;min-width:0}#vertexToolViewportSession .vts-value{padding:6px;background:#ffffff0c;color:inherit;border:1px solid #ffffff30;border-radius:6px}#vertexToolViewportSession .vts-actions{display:flex;gap:6px}#vertexToolViewportSession button{min-height:34px;font-size:11px;flex:1;padding:6px}';document.head.appendChild(style);
const followSurface=panel.querySelector('.vts-follow-surface'),strength=panel.querySelector('.vts-strength'),width=panel.querySelector('.vts-width'),value=panel.querySelector('.vts-value'),apply=panel.querySelector('.vts-apply'),done=panel.querySelector('.vts-done');
let session=null,raf=0,message='',ready=false;
const bridge=()=>globalThis.__boxlabSelectionBridge;
const includeTriangles=panel.querySelector('.vts-include-triangles');
const showOriginal=panel.querySelector('.vts-show-original');
const relaxOwner=()=>globalThis.__boxlabVertexRelax;
const mesh=()=>globalThis.__boxlabBridgeState?.mesh;
const sessionMode=()=>session?.mode||'vertex';
const extrudeOwner=()=>sessionMode()==='edge'?globalThis.__boxlabEdgeExtrude:globalThis.__boxlabVertexExtrude;
const ids=()=>bridge()?.mode?.()===sessionMode()?[...new Set(bridge().indices?.()||[])]:[];
const editable=()=>!document.querySelector('#app')?.classList?.contains('boxlab-active-locked');
function busy(){return !!(globalThis.__boxlabEdgeExtrude?.busy?.()||globalThis.__boxlabVertexExtrude?.busy?.()||globalThis.__boxlabDirectVertexBevel?.busy?.()||globalThis.__boxlabVertexSlidePolish?.busy?.()||globalThis.__boxlabBuildEdge?.busy?.()||globalThis.__boxlabAddVertex?.busy?.());}
function available(tool,mode='vertex'){
  if(mode==='edge')return tool==='Extrude'&&editable()&&!busy()&&!!globalThis.__boxlabEdgeExtrude?.available?.();
  if(!targets[tool]||bridge()?.mode?.()!=='vertex'||!mesh()||!editable()||busy())return false;
  const target=document.querySelector(targets[tool]);if(!target)return false;
  if(tool==='Relax')return !!relaxOwner()?.available();
  if(tool==='Extrude')return !!globalThis.__boxlabVertexExtrude?.available?.();
  if(tool==='Bevel')return !!(globalThis.__boxlabDirectVertexBevel?.info?.()&&globalThis.__boxlabPrecisionBevel?.vertex);
  if(tool==='Slide'){globalThis.__boxlabVertexSlidePolish?.sync?.();return !target.disabled&&!!globalThis.__boxlabVertexSlidePolish?.apply;}
  if(tool==='Merge Dist')return ids().length>=2&&!!globalThis.__boxlabMergeByDistance?.applyFor;
  if(tool==='Clean Vertices'){globalThis.__boxlabCleanVertices?.syncUI?.();return !target.disabled&&!!globalThis.__boxlabCleanVertices?.apply;}
  return !target.disabled&&(tool==='Add'?!!globalThis.__boxlabAddVertex:!!globalThis.__boxlabBuildEdge);
}
function stopOwners({cancelDrag=false,selectLast=false}={}){
  globalThis.__boxlabVertexExtrude?.disarm?.();
  globalThis.__boxlabAddVertex?.stop?.(selectLast);
  globalThis.__boxlabBuildEdge?.disarm?.();
  globalThis.__boxlabDirectVertexBevel?.disarm?.();
  globalThis.__boxlabVertexSlidePolish?.disarm?.({cancelDrag});
  globalThis.__boxlabTransformArming?.disarm?.();
}
function close({complete=true,cancelDrag=false,preserveOwners=false}={}){
  if(busy()&&!cancelDrag)return false;
  const was=session;session=null;panel.hidden=true;cancelAnimationFrame(raf);
  if(was?.relax)relaxOwner()?.discard(was.relax);
  if(was?.mode==='edge'){globalThis.__boxlabEdgeExtrude?.setArmed?.(false);if(!preserveOwners)globalThis.__boxlabTransformArming?.disarm?.();}
  else if(!preserveOwners)stopOwners({cancelDrag,selectLast:!!was&&complete&&was.tool==='Add'&&was.mesh===mesh()&&bridge()?.mode?.()==='vertex'});
  if(was&&complete)queueMicrotask(()=>window.dispatchEvent(new CustomEvent('boxlab-selection-hub-session-complete',{detail:{mode:was.mode,tool:was.tool}})));
  return true;
}
function contextValid(){return !!(session&&mesh()===session.mesh&&globalThis.__boxlabObjectManager?.activeId===session.object&&bridge()?.mode?.()===sessionMode()&&editable()&&(!session.relax||relaxOwner()?.valid(session.relax))&&(session.relax||['Add','Build Edge','Clean Vertices'].includes(session.tool)||ids().length));}
function refreshReady(){
  if(!session)return;
  const tool=session.tool,raw=Number(value.value);
  ready=false;
  if(tool==='Relax'){
    session.lastStrength=strength.value;
    const plan=relaxOwner()?.preview(session.relax,Number(strength.value),session.relaxScope,!!followSurface.checked,includeTriangles.checked);
    for(const b of panel.querySelectorAll('[data-relax-scope]')){b.disabled=b.dataset.relaxScope==='selected'&&!session.relax.ids.length;b.setAttribute('aria-pressed',String(session.relaxScope===b.dataset.relaxScope));}
    ready=!!plan?.changed;showOriginal.disabled=!ready;
    panel.querySelector('.vts-strength-out').textContent=strength.value+'%';
    message=ready?`${plan.positions.length} ${plan.positions.length===1?'vertex':'vertices'} will move ${session.relaxScope==='whole'?'across the active model':'in this selection'}. ${showOriginal.checked?'Showing original.':'Apply to commit.'}`:plan?.reason||'No safe spacing improvement';
  }else if(tool==='Merge Dist'){
    const plan=globalThis.__boxlabMergeByDistance?.plan?.(mesh(),ids(),raw);ready=!!plan?.ok;
    message=plan?.ok?`Selected vertices only • ${plan.clusters.length} eligible cluster(s).`:plan?.reason||'Select regular mesh vertices within the chosen distance.';
  }else if(tool==='Clean Vertices'){
    globalThis.__boxlabCleanVertices?.syncUI?.();ready=!document.querySelector(targets[tool])?.disabled;
  }else if(tool==='Bevel')ready=value.value.trim()!==''&&Number.isFinite(raw)&&raw>=2&&raw<=49&&!!globalThis.__boxlabDirectVertexBevel?.info?.();
  else if(tool==='Extrude')ready=value.value.trim()!==''&&Number.isFinite(raw)&&Math.abs(raw)>1e-9&&ids().length>0;
  else if(tool==='Slide')ready=value.value.trim()!==''&&Number.isFinite(raw)&&Math.abs(raw)>1e-6&&Math.abs(raw)<=98&&ids().length>0;
}
function sync(){
  cancelAnimationFrame(raf);if(!session)return;
  if(!contextValid()){close({cancelDrag:true});return;}
  const tool=session.tool;
  if(tool==='Relax'&&session.lastStrength!==strength.value)refreshReady();
  if(tool==='Extrude'){
    const owner=extrudeOwner();
    if(!owner?.isArmed?.()){close({cancelDrag:true});return;}
    for(const b of panel.querySelectorAll('[data-vertex-extrude-direction]')){b.disabled=busy();const on=b.dataset.vertexExtrudeDirection===owner.direction();b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}
    const repeat=panel.querySelector('.vts-extrude-repeat'),last=owner.last();
    repeat.disabled=busy()||!last;repeat.classList.toggle('active',owner.repeat());
    repeat.textContent=last?`${owner.repeat()?'REPEAT ON':'Repeat'} ${last.length().toFixed(3)}`:'Repeat Previous';
    ready=value.value.trim()!==''&&Number.isFinite(Number(value.value))&&Math.abs(Number(value.value))>1e-9&&ids().length>0;
  }
  if(tool==='Bevel'){
    globalThis.__boxlabDirectVertexBevel?.syncPreview?.();
    ready=ready&&!!globalThis.__boxlabDirectVertexBevel?.previewState?.()?.ok;
    const source=document.querySelector('#vertexBevelWidth');
    if(source&&document.activeElement!==width)width.value=source.value;
    panel.querySelector('.vts-width-out').textContent=(source?.value||width.value)+'%';
  }
  const notes={Extrude:'Choose Free, X/Y/Z arrows or XY/XZ/YZ squares on the viewport chooser, then drag a vertex to add an edge; new tips stay selected. Free Exact follows the last pull, or view up for the first pull. Repeat ON: tap a vertex. Done keeps completed edges.',Add:'Tap to add vertices; drag to orbit or slide along an edge. Done ends Add.', 'Build Edge':'Drag from one vertex to another; continue building, then Done.',Bevel:'Blue Width preview • Apply Bevel commits. Pencil-drag a vertex for the existing direct bevel.',Slide:'Drag selected vertices along their existing rails, or apply an exact signed percentage.','Merge Dist':'Selected vertices only • enter distance in model units.','Clean Vertices':'Whole active object • removes safe redundant vertices, including outside your selection.'};
  panel.querySelector('.vts-note').textContent=message||(tool==='Extrude'&&session.mode==='edge'?'Choose an axis, XY/XZ/YZ square or Free centre, then drag an edge. Plane squares lock the named world plane; Free stays perpendicular to the edge. Exact follows the chosen axis or last pull. Repeat ON: tap an edge. Done keeps completed ribbons.':notes[tool]);
  apply.disabled=!ready||busy();done.disabled=busy();width.disabled=busy();value.disabled=busy();if(tool==='Relax')strength.disabled=busy();
  placeToolSessionPanel(panel);raf=requestAnimationFrame(sync);
}
function openFromHub({tool,mode='vertex'}={}){
  if(!available(tool,mode))return false;
  if(!close({complete:false}))return false;
  if(mode==='vertex')stopOwners();
  document.dispatchEvent(new CustomEvent('boxlab-direct-tool-exclusive',{detail:{tool:mode==='edge'?'edge-extrude':tool==='Build Edge'?'build-edge':'vertex-'+tool.toLowerCase().replaceAll(' ','-')}}));
  if(tool==='Extrude'){if(mode==='edge'){globalThis.__boxlabEdgeExtrude.setArmed(false);globalThis.__boxlabEdgeExtrude.setArmed(true);}else if(!globalThis.__boxlabVertexExtrude?.arm?.())return false;}
  if(['Add','Build Edge','Bevel','Slide'].includes(tool))document.querySelector(targets[tool]).click();
  const relax=tool==='Relax'?relaxOwner()?.begin():null;
  if(tool==='Relax'&&!relax)return false;
  panel.dataset.tool=tool;
  session={tool,mode,mesh:mesh(),object:globalThis.__boxlabObjectManager?.activeId,relax,relaxScope:relax?.ids.length?'selected':'whole'};
  if(tool==='Bevel')globalThis.__boxlabDirectVertexBevel?.setPopupPreview?.(true);message='';
  panel.querySelector('.vts-title').textContent=tool==='Merge Dist'?'Merge by Distance':tool==='Clean Vertices'?tool:(mode==='edge'?'Edge ':'Vertex ')+tool;
  const exact=['Extrude','Bevel','Slide','Merge Dist'].includes(tool);
  panel.querySelector('.vts-extrude-direction').hidden=true;panel.querySelector('.vts-extrude-repeat').hidden=tool!=='Extrude';
  panel.querySelector('.vts-width-row').hidden=tool!=='Bevel';panel.querySelector('.vts-value-row').hidden=!exact;
  panel.querySelector('.vts-relax-scope').hidden=tool!=='Relax';
  panel.querySelector('.vts-follow-row').hidden=tool!=='Relax';if(tool==='Relax')followSurface.checked=false;
  panel.querySelector('.vts-tri-row').hidden=tool!=='Relax';if(tool==='Relax')includeTriangles.checked=false;
  panel.querySelector('.vts-original-row').hidden=tool!=='Relax';if(tool==='Relax')showOriginal.checked=false;
  panel.querySelector('.vts-strength-row').hidden=tool!=='Relax';if(tool==='Relax')strength.value='50';
  apply.hidden=!exact&&tool!=='Clean Vertices'&&tool!=='Relax';apply.textContent=tool==='Relax'?'Apply Relax':tool==='Clean Vertices'?'Apply Cleanup':tool==='Merge Dist'?'Apply Merge':tool==='Bevel'?'Apply Bevel':'Apply Exact';
  done.textContent=['Bevel','Merge Dist','Clean Vertices','Relax'].includes(tool)?'Cancel':'Done';
  panel.querySelector('.vts-value-label').textContent=tool==='Merge Dist'?'Distance':tool==='Extrude'?'Distance':tool==='Slide'?'Slide %':'Exact %';
  value.step=['Extrude','Merge Dist'].includes(tool)?'0.001':'0.1';value.min=tool==='Slide'?'-98':tool==='Bevel'?'2':'0';if(tool==='Extrude')value.removeAttribute('min');
  if(['Extrude','Merge Dist'].includes(tool))value.removeAttribute('max');else value.max=tool==='Slide'?'98':'49';
  value.value=tool==='Merge Dist'?document.querySelector('#mergeByDistanceValue')?.value||'0.001':tool==='Bevel'?document.querySelector('#vertexBevelWidth')?.value||'20':'';
  if(tool==='Bevel'){const source=document.querySelector('#vertexBevelWidth');for(const attr of ['min','max','step'])width.setAttribute(attr,source?.getAttribute(attr)||'');width.value=source?.value||'20';}
  panel.hidden=false;refreshReady();sync();queueMicrotask(()=>{if(session)sync();});return true;
}
showOriginal.addEventListener('change',()=>{
  if(!session?.relax)return;
  relaxOwner()?.setPreviewVisible(session.relax,!showOriginal.checked);
  refreshReady();sync();
});
includeTriangles.addEventListener('change',()=>{if(session?.relax){refreshReady();sync();}});
followSurface.addEventListener('change',()=>{if(session?.relax){refreshReady();sync();}});
for(const b of panel.querySelectorAll('[data-relax-scope]'))b.addEventListener('click',()=>{
  if(!session?.relax||b.disabled)return;
  session.relaxScope=b.dataset.relaxScope;refreshReady();sync();
});
for(const b of panel.querySelectorAll('[data-vertex-extrude-direction]'))b.addEventListener('click',()=>{globalThis.__boxlabVertexExtrude?.setDirection?.(b.dataset.vertexExtrudeDirection);sync();});
panel.querySelector('.vts-extrude-repeat').addEventListener('click',()=>{extrudeOwner()?.toggleRepeat?.();sync();});
for(const type of ['boxlab-vertex-extrude-state','boxlab-edge-extrude-state'])window.addEventListener(type,()=>{if(session?.tool==='Extrude')sync();});
panel.addEventListener('pointerdown',event=>event.stopPropagation(),true);
panel.addEventListener('touchstart',event=>event.stopPropagation(),{capture:true,passive:true});
width.addEventListener('input',()=>{
  if(!session||session.tool!=='Bevel'||busy())return;
  const source=document.querySelector('#vertexBevelWidth');if(source){source.value=width.value;source.dispatchEvent(new Event('input',{bubbles:true}));}value.value=width.value;message='';refreshReady();sync();
});
value.addEventListener('input',()=>{if(session?.tool==='Bevel'&&!busy()){const source=document.querySelector('#vertexBevelWidth');if(source){source.value=value.value;source.dispatchEvent(new Event('input',{bubbles:true}));}}message='';refreshReady();sync();});
function applyCurrent(){
  if(!contextValid()||apply.disabled||busy())return;
  refreshReady();if(!ready){sync();return;}
  const tool=session.tool;let result;
  if(tool==='Extrude')result=extrudeOwner().apply(Number(value.value));
  else if(tool==='Bevel')result=globalThis.__boxlabDirectVertexBevel.applyPreview(Number(value.value));
  else if(tool==='Slide')result=globalThis.__boxlabVertexSlidePolish.apply(Number(value.value));
  else if(tool==='Merge Dist')result=globalThis.__boxlabMergeByDistance.applyFor({ids:ids(),tolerance:Number(value.value),expectedMesh:session.mesh,selectResults:true});
  else if(tool==='Clean Vertices')result=globalThis.__boxlabCleanVertices.apply();
  else if(tool==='Relax')result=relaxOwner()?.apply(session.relax,Number(strength.value),session.relaxScope,!!followSurface.checked,includeTriangles.checked);
  if(result?.ok){if(tool==='Extrude'){message='';refreshReady();sync();}else close();return;}
  message=result?.reason||document.querySelector(tool==='Slide'?'#precisionVertexSlideReadout':'#selectionStatus')?.textContent||'Operation unavailable';refreshReady();sync();
}
apply.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();applyCurrent();});
value.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();applyCurrent();value.blur();}});
done.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();close();});
window.addEventListener('boxlab-vertex-tool-complete',event=>{if(session?.tool===event.detail?.tool)close();});
window.addEventListener('boxlab-selection-hub-tool',event=>{if(session&&(event.detail?.mode!==session.mode||event.detail?.tool!==session.tool))close({complete:false});if(event.detail?.mode==='edge'&&event.detail?.tool==='Extrude')openFromHub({mode:'edge',tool:'Extrude'});});
window.addEventListener('boxlab-core-mesh-published',()=>{if(session?.relax&&!relaxOwner()?.valid(session.relax,true))close({cancelDrag:true});});
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&session?.relax){event.preventDefault();close({cancelDrag:true});}});
window.addEventListener('boxlab-bridge-state',()=>{if(session){refreshReady();sync();}});
globalThis.__boxlabVertexViewportSession={version:'0.36.18.759',available,openFromHub,close,backgroundExitAllowed:()=>!!session&&session.tool!=='Add',active:()=>!!session&&session.mode==='vertex',element:panel,sync};

globalThis.__boxlabEdgeExtrudeViewportSession={openFromHub:()=>openFromHub({mode:'edge',tool:'Extrude'}),active:()=>session?.mode==='edge',close:options=>session?.mode==='edge'?close(options):true,element:panel,sync};
