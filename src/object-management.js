import {projectUnit,setProjectUnit} from './project-units.js?v=0.36.18.1478';
import {gizmoIcons} from './gizmo-corner-controls.js?v=0.36.18.1317';
import {encodeBoxlabScene,decodeBoxlabScene} from './boxlab-project-codec.js?v=0.36.18.1510';
import {EditableMesh} from './mesh.js';
import {installProjectRecovery} from './project-recovery.js?v=0.36.18.1462';
const list=document.querySelector('#outlinerList');
const drawer=document.querySelector('#objectsDrawer .drawer-content');
const duplicateButton=document.querySelector('#outlinerDuplicateBtn');
const renameButton=document.querySelector('#outlinerRenameBtn');
const deleteButton=document.querySelector('#outlinerDeleteBtn');
const joinButton=document.querySelector('#joinObjectsBtn');
const linkedDuplicateButton=document.querySelector('#linkedDuplicateBtn');
const makeUniqueButton=document.querySelector('#makeUniqueBtn');
const status=document.querySelector('#selectionStatus');
let selectedIds=new Set(),multiEnabled=false,internalAction=false,toolbar=null,multiButton=null,allButton=null,visibilityButton=null,lockButton=null,clearButton=null,countLabel=null;const toolbarOwner=`object-management-${Date.now()}-${Math.random()}`;
let historyBridgeInstalled=false,hierarchyDecorating=false;
const collapsedGroups=new Set(),groupNames=new Map();
function manager(){return globalThis.__boxlabObjectManager;}
function objects(){return manager()?.objects||[];}
function activeId(){return manager()?.activeId??null;}
function selectedObjects(){return objects().filter(o=>selectedIds.has(o.id));}
function setStatus(text){if(status)status.textContent=text;}
function forceRender(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));manager()?.activate?.(activeId());}
function currentMode(){return document.querySelector('#selectionModes button.active')?.dataset?.mode||'face';}
function cloneSettings(settings={}){return{mirror:{...(settings.mirror||{})},subd:!!settings.subd,subdLevel:Number(settings.subdLevel||1),...(settings.subdFlat?{subdFlat:true}:{}),...(Array.isArray(settings.subdAxes)?{subdAxes:[...settings.subdAxes]}:{}),...(settings.meshRelax>0?{meshRelax:settings.meshRelax}:{}),...(settings.meshSmooth>0?{meshSmooth:settings.meshSmooth}:{}),cage:settings.cage!==false};}
function cloneBooleanRecipe(recipe){return recipe?JSON.parse(JSON.stringify(recipe)):null;}
// Imported GLB and committed colour payloads are read-only. Share through history; future
// resource edits must replace the payload (copy-on-write), never mutate it in place.
function snapshotObject(o){return{id:o.id,name:o.name,mesh:o.mesh.clone(),visible:o.visible!==false,locked:!!o.locked,kind:o.kind,settings:cloneSettings(o.settings),history:o.history,...(o.retopoReferenceId?{retopoReferenceId:o.retopoReferenceId}:{}),origin:o.origin?{...o.origin}:null,groupId:o.groupId,sourceId:o.sourceId||null,instanceMatrix:Array.isArray(o.instanceMatrix)?[...o.instanceMatrix]:null,booleanRecipe:cloneBooleanRecipe(o.booleanRecipe),curveProfile:cloneBooleanRecipe(o.curveProfile),...(o.nativeNomadRecipe?{nativeNomadRecipe:cloneBooleanRecipe(o.nativeNomadRecipe)}:{}),...(o.architectureRecipe?{architectureRecipe:cloneBooleanRecipe(o.architectureRecipe)}:{}),...(o.arrayRecipe?{arrayRecipe:cloneBooleanRecipe(o.arrayRecipe)}:{}),...(o.glbPassthrough?{glbPassthrough:o.glbPassthrough}:{}),...(o.roughnessPaint?{roughnessPaint:o.roughnessPaint}:{}),...(o.metalnessPaint?{metalnessPaint:o.metalnessPaint}:{}),...(o.opacityPaint?{opacityPaint:o.opacityPaint}:{}),...(o.colourPaint?{colourPaint:o.colourPaint}:{}),...(o.vertexPaint?{vertexPaint:o.vertexPaint}:{})};}
function groupMetadataSnapshot(){return{names:[...groupNames.entries()],collapsed:[...collapsedGroups]};}
function restoreGroupMetadata(snapshot,restored){
  const validGroups=new Set(restored.map(o=>o.groupId).filter(id=>id!=null));
  groupNames.clear();collapsedGroups.clear();
  for(const [id,name] of snapshot?.groups?.names||[])if(validGroups.has(id)&&String(name||'').trim())groupNames.set(id,String(name));
  for(const id of snapshot?.groups?.collapsed||[])if(validGroups.has(id))collapsedGroups.add(id);
}
function captureScene(){const m=manager();if(!m)return null;const sceneObjects=m.objects.map(snapshotObject);return{activeId:m.activeId,objects:sceneObjects,selected:[...selectedIds],multi:multiEnabled,groups:groupMetadataSnapshot()};}
function restoreScene(snapshot){const m=manager();if(!m||!Array.isArray(snapshot?.objects))return;const target=m.objects,existing=new Map(target.map(o=>[o.id,o]));const restored=snapshot.objects.map(s=>{const prior=existing.get(s.id);const o={id:s.id,name:s.name,mesh:s.mesh.clone(),visible:s.visible!==false,locked:s.kind==='reference'?true:!!s.locked,kind:s.kind,settings:cloneSettings(s.settings),history:s.history||prior?.history||{undo:[],redo:[]}};if(s.retopoReferenceId)o.retopoReferenceId=s.retopoReferenceId;if(s.glbPassthrough)o.glbPassthrough=s.glbPassthrough;if(s.colourPaint)o.colourPaint=s.colourPaint;if(s.vertexPaint)o.vertexPaint=s.vertexPaint;if(s.roughnessPaint)o.roughnessPaint=s.roughnessPaint;if(s.metalnessPaint)o.metalnessPaint=s.metalnessPaint;if(s.opacityPaint)o.opacityPaint=s.opacityPaint;if(s.arrayRecipe)o.arrayRecipe=cloneBooleanRecipe(s.arrayRecipe);if(s.booleanRecipe)o.booleanRecipe=cloneBooleanRecipe(s.booleanRecipe);if(s.curveProfile)o.curveProfile=cloneBooleanRecipe(s.curveProfile);if(s.nativeNomadRecipe)o.nativeNomadRecipe=cloneBooleanRecipe(s.nativeNomadRecipe);if(s.architectureRecipe)o.architectureRecipe=cloneBooleanRecipe(s.architectureRecipe);if(s.origin)o.origin={...s.origin};if(s.groupId!=null)o.groupId=s.groupId;if(s.sourceId)o.sourceId=s.sourceId;if(Array.isArray(s.instanceMatrix)&&s.instanceMatrix.length===16)o.instanceMatrix=[...s.instanceMatrix];return o;});if(m.restoreSceneSnapshot){m.restoreSceneSnapshot(restored,snapshot.activeId);restoreGroupMetadata(snapshot,restored);multiEnabled=!!snapshot.multi;selectedIds=new Set((snapshot.selected||[]).filter(id=>restored.some(o=>o.id===id)));queueMicrotask(updateUI);return;}target.splice(0,target.length,...restored);restoreGroupMetadata(snapshot,restored);multiEnabled=!!snapshot.multi;selectedIds=new Set((snapshot.selected||[]).filter(id=>restored.some(o=>o.id===id)));const wanted=restored.some(o=>o.id===snapshot.activeId)?snapshot.activeId:restored[0]?.id;if(wanted!=null&&m.activeId!==wanted)m.activate?.(wanted);else forceRender();queueMicrotask(updateUI);}
function injectStyle(){if(document.querySelector('#boxlabObjectManagementStyle'))return;const s=document.createElement('style');s.id='boxlabObjectManagementStyle';s.textContent=`.object-management-tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:0 0 8px}.object-management-tools button{min-width:0;padding-left:6px;padding-right:6px}.object-management-tools .active{outline:1px solid currentColor}.object-management-count{grid-column:1/-1;font-size:11px;opacity:.72;padding:0 2px 2px}.outliner-row.object-selected:not(.active){box-shadow:inset 3px 0 0 currentColor}.outliner-row.object-selected .outliner-name{font-weight:600}.boxlab-group-block{position:relative;margin:1px 0 3px;border-radius:6px;background:transparent}.boxlab-group-row{display:grid;grid-template-columns:20px minmax(0,1fr) 26px 28px;gap:2px;align-items:center;min-height:32px;padding:1px 2px;border:1px solid rgba(255,255,255,.08);border-radius:6px;background:rgba(255,255,255,.035)}.boxlab-group-row.group-selected{box-shadow:inset 3px 0 0 #f3b34a;border-color:color-mix(in srgb,#f3b34a 65%,rgba(255,255,255,.25));background:color-mix(in srgb,#f3b34a 12%,rgba(255,255,255,.035))}.boxlab-group-row.group-selected .boxlab-group-name{font-weight:800;color:#f3b34a}.boxlab-group-block.group-context .outliner-row.active{border-color:rgba(255,255,255,.09);background:rgba(255,255,255,.025)}.boxlab-group-block.group-context .outliner-row.object-selected{box-shadow:none}.boxlab-group-block.group-context .outliner-row.object-selected .outliner-name{font-weight:500}.boxlab-group-row button,.boxlab-group-row summary{min-width:0;min-height:28px;margin:0;padding:3px 2px;border:0;border-radius:5px;background:transparent;color:inherit;font-size:11px}.compact-object-row{grid-template-columns:minmax(0,1fr) 28px 28px 30px!important;gap:2px!important;min-height:32px;padding:1px 2px!important;border-radius:6px!important}.compact-object-row button,.compact-object-row summary{min-height:28px!important;margin:0!important;border-radius:5px!important}.compact-object-row .outliner-mini{width:28px!important}.outliner-more,.object-action-more{position:relative;height:28px}.outliner-more>summary,.object-action-more>summary{display:flex;align-items:center;justify-content:center;min-height:28px;padding:2px;list-style:none;cursor:pointer;border-radius:5px}.outliner-more>summary::-webkit-details-marker,.object-action-more>summary::-webkit-details-marker{display:none}.outliner-more-menu,.object-action-menu{position:absolute!important;right:0!important;top:0!important;bottom:auto!important;transform:translateY(calc(-100% - 2px));z-index:80;display:grid;gap:3px;min-width:142px;padding:5px;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:rgba(18,21,27,.98);box-shadow:0 8px 24px rgba(0,0,0,.35)}.outliner-more-menu button,.object-action-menu button{width:100%;min-height:32px!important;margin:0!important;padding:5px 8px!important;text-align:left;background:rgba(255,255,255,.04)}.object-action-more{height:auto}.object-action-more>summary{min-height:36px;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.025)}.object-action-menu{top:0!important;bottom:auto!important;transform:translateY(calc(-100% - 3px))}.outliner-subd-toggle{font-size:10px!important;font-weight:700;opacity:.5}.outliner-subd-toggle.active{opacity:1;outline:1px solid currentColor;background:rgba(255,255,255,.10)}.outliner-subd-toggle:disabled{opacity:.2}.outliner-visibility{font-size:10px!important}.boxlab-group-row button:active,.boxlab-group-row summary:active{background:rgba(255,255,255,.08)}.boxlab-group-row .boxlab-group-name{text-align:left;font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.boxlab-group-disclosure{font-size:13px!important;opacity:.78}.boxlab-group-children{display:grid;gap:2px;margin-left:10px;padding:2px 0 1px 10px;border-left:1px solid rgba(255,255,255,.14)}.boxlab-group-children>.outliner-row{margin:0;padding:2px;border-radius:6px;gap:3px}.boxlab-group-children>.outliner-row button{min-height:28px;border-radius:5px}.boxlab-group-more{position:relative;height:28px}.boxlab-group-more>summary{display:flex;align-items:center;justify-content:center;list-style:none;cursor:pointer}.boxlab-group-more>summary::-webkit-details-marker{display:none}.boxlab-group-menu{position:absolute!important;right:0!important;top:0!important;bottom:auto!important;transform:translateY(calc(-100% - 2px));z-index:80;display:grid;gap:3px;min-width:130px;padding:5px;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:rgba(18,21,27,.98);box-shadow:0 8px 24px rgba(0,0,0,.35)}.boxlab-group-menu button{width:100%;text-align:left;padding:5px 8px;background:rgba(255,255,255,.04)}.boxlab-group-block.collapsed .boxlab-group-children{display:none}`;document.head.append(s);}
function buildToolbar(){if(!drawer||toolbar)return;injectStyle();toolbar=document.createElement('div');toolbar.className='object-management-tools';toolbar.id='objectManagementTools';toolbar.dataset.objectToolbarOwner=toolbarOwner;globalThis.__boxlabObjectToolbarOwner=toolbarOwner;
  multiButton=document.createElement('button');multiButton.id='objectMultiSelectBtn';multiButton.type='button';multiButton.textContent='Multi';multiButton.title='Select more than one object';
  const footer=duplicateButton?.parentElement;
  if(footer&&!document.querySelector('#outlinerMultiSelectBtn')){const shortcut=document.createElement('button');shortcut.type='button';shortcut.id='outlinerMultiSelectBtn';shortcut.title='Multi Select';shortcut.setAttribute('aria-label','Multi Select');shortcut.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+gizmoIcons.multi+'</svg>';shortcut.addEventListener('click',()=>multiButton.click());footer.appendChild(shortcut);}
  // A direct, contextual shortcut in the visible Objects browser, while the
  // original Object radial and Active Tools action stay authoritative.
  if(drawer&&list&&!document.querySelector('#outlinerJoinBtn')){
   const shortcut=document.createElement('button');shortcut.type='button';shortcut.id='outlinerJoinBtn';
   shortcut.textContent='Join selected meshes';shortcut.title='Combine selected meshes into one editable object (not Boolean union)';
   shortcut.hidden=true;shortcut.style.cssText='width:100%;min-height:32px;margin:3px 0';
   shortcut.addEventListener('click',()=>joinButton?.click());list.after(shortcut);
  }
  allButton=document.createElement('button');allButton.type='button';allButton.textContent='All';allButton.title='Select all objects';
  visibilityButton=document.createElement('button');visibilityButton.type='button';visibilityButton.textContent='Hide';
  lockButton=document.createElement('button');lockButton.type='button';lockButton.textContent='Lock';
  clearButton=document.createElement('button');clearButton.type='button';clearButton.textContent='Clear';
  countLabel=document.createElement('div');countLabel.className='object-management-count';toolbar.append(multiButton,allButton,visibilityButton,lockButton,clearButton,countLabel);const selectionHost=document.querySelector('#selectionDrawer');const prune=()=>{if(globalThis.__boxlabObjectToolbarOwner!==toolbarOwner)return;for(const candidate of document.querySelectorAll('#selectionDrawer #objectManagementTools,#selectionDrawer .object-management-tools'))if(candidate!==toolbar)candidate.remove();};prune();(selectionHost||drawer).appendChild(toolbar);prune();[0,50,150,400,900].forEach(delay=>setTimeout(prune,delay));
  multiButton.addEventListener('click',()=>{multiEnabled=!multiEnabled;selectedIds.clear();if(multiEnabled&&activeId()!=null)selectedIds.add(activeId());updateUI();});
  allButton.addEventListener('click',()=>{multiEnabled=true;const all=objects(),every=all.length&&all.every(o=>selectedIds.has(o.id));selectedIds=every?new Set():new Set(all.map(o=>o.id));updateUI();});
  joinButton.addEventListener('click',()=>{
    const chosen=selectedObjects();if(chosen.length<2)return;
    let result=manager()?.joinObjects?.([...selectedIds]);
    if(result?.canJoinWithoutUV&&window.confirm(result.reason+'\n\nJoin the meshes without UVs instead? Existing plain UVs will be removed from the result; Undo restores both original objects and UVs. No paint or imported materials will be removed.')){
      result=manager()?.joinObjects?.([...selectedIds],{withoutUV:true});
    }
    if(!result?.ok){setStatus(result?.reason||'Join failed');updateUI();return;}
    multiEnabled=false;selectedIds=new Set([result.primaryId]);updateUI();
  });
  visibilityButton.addEventListener('click',()=>{const chosen=selectedObjects();if(!chosen.length)return;const hide=chosen.some(o=>o.visible);for(const o of chosen)o.visible=!hide;forceRender();updateUI();});
  lockButton.addEventListener('click',()=>{const chosen=selectedObjects(),editable=chosen.filter(o=>o.kind!=='reference'&&!o.vertexPaint);if(!editable.length){setStatus('Clear vertex paint to change topology; reference guides stay read-only');return;}const lock=editable.some(o=>!o.locked);for(const o of editable)o.locked=lock;for(const o of chosen)if(o.kind==='reference')o.locked=true;if(lock&&editable.some(o=>o.id===activeId()))document.querySelector('#toolModes button[data-tool="move"]')?.click();setStatus(`${editable.length} editable object${editable.length===1?'':'s'} ${lock?'locked':'unlocked'}${chosen.length!==editable.length?' • Read-only and vertex-painted objects unchanged':''}`);forceRender();updateUI();});
  clearButton.addEventListener('click',()=>{selectedIds.clear();if(!multiEnabled&&activeId()!=null)selectedIds.add(activeId());updateUI();});
}
function cleanSelection(){const valid=new Set(objects().map(o=>o.id));selectedIds=new Set([...selectedIds].filter(id=>valid.has(id)));if(!multiEnabled){selectedIds.clear();if(activeId()!=null)selectedIds.add(activeId());}}
function groupMembers(groupId){return objects().filter(o=>o.groupId===groupId);}
function pruneGroupMetadata(){
  const valid=new Set(objects().map(o=>o.groupId).filter(id=>id!=null));
  for(const id of [...groupNames.keys()])if(!valid.has(id))groupNames.delete(id);
  for(const id of [...collapsedGroups])if(!valid.has(id))collapsedGroups.delete(id);
}
function groupLabel(groupId){return groupNames.get(groupId)||`Group ${groupId}`;}
function selectedWholeGroupId(chosen){
  // Cage observers need group membership only. manager.objects synchronizes the
  // active mesh/history; never trigger that write for each edge/vertex/picker.
  const available=manager()?.groupMetadata?.()||objects();
  chosen=chosen??available.filter(object=>selectedIds.has(object.id));
  if(!chosen.length)return null;
  const ids=new Set(chosen.map(o=>o.groupId).filter(id=>id!=null));
  if(ids.size!==1)return null;
  const groupId=[...ids][0],members=available.filter(object=>object.groupId===groupId);
  return members.length===chosen.length&&members.every(o=>selectedIds.has(o.id))?groupId:null;
}
function selectedCompleteGroupIds(){
  const ids=[...new Set(selectedObjects().map(o=>o.groupId).filter(id=>id!=null))];
  return ids.filter(groupId=>{const members=groupMembers(groupId);return members.length>=2&&members.every(o=>selectedIds.has(o.id));});
}
async function renameGroup(groupId){
  const dialog=globalThis.__boxlabRenameDialog;
  const value=dialog ? await dialog({title:'Rename Group',value:groupLabel(groupId)}) : window.prompt('Group name',groupLabel(groupId));
  if(value===null)return false;
  const clean=String(value).trim();if(!clean)return false;
  globalThis.__boxlabObjectHistory?.checkpoint?.();
  groupNames.set(groupId,clean);updateUI();setStatus(`${clean} renamed`);return true;
}
function ensureGroupPrimary(members){
  if(!members?.length)return;
  if(members.some(o=>o.id===activeId()))return;
  const target=members.find(o=>o.kind!=='reference'&&!o.locked)||members.find(o=>o.kind!=='reference')||members[0];
  if(target?.id!=null)manager()?.activate?.(target.id,true);
}
function selectGroup(groupId,{additive=false}={}){const members=groupMembers(groupId);if(!members.length)return false;const memberIds=new Set(members.map(o=>o.id)),alreadyComplete=members.every(o=>selectedIds.has(o.id));if(!additive){ensureGroupPrimary(members);selectedIds=new Set(memberIds);}else if(alreadyComplete){for(const id of memberIds)selectedIds.delete(id);}else{for(const id of memberIds)selectedIds.add(id);}multiEnabled=true;updateUI();forceRender();queueMicrotask(()=>globalThis.__boxlabBooleanUX?.sync?.());const complete=selectedCompleteGroupIds();setStatus(complete.length>1?`${complete.length} Groups selected • Boolean ready when both are valid`:`${groupLabel(groupId)} • ${members.length} objects ${additive&&alreadyComplete?'removed from':'selected in'} Multi`);return true;}
function reconcileExistingHierarchy(){
  if(!list)return;
  for(const block of [...list.querySelectorAll(':scope > .boxlab-group-block')]){
    const groupId=Number(block.dataset.groupId),members=groupMembers(groupId),memberIds=new Set(members.map(o=>o.id));
    const children=block.querySelector('.boxlab-group-children'),rows=[...(children?.querySelectorAll(':scope > .outliner-row')||[])],rowIds=new Set(rows.map(row=>Number(row.dataset.objectId)));
    const valid=members.length>=2&&memberIds.size===rowIds.size&&[...memberIds].every(id=>rowIds.has(id));
    if(!valid){
      for(const row of rows)block.before(row);
      block.remove();
      continue;
    }
    const collapsed=collapsedGroups.has(groupId);
    block.classList.toggle('collapsed',collapsed);
    const disclosure=block.querySelector('.boxlab-group-disclosure');
    if(disclosure){disclosure.textContent=collapsed?'▸':'▾';disclosure.title=collapsed?'Expand group':'Collapse group';}
    const name=block.querySelector('.boxlab-group-name');if(name)name.textContent=groupLabel(groupId);
    const visible=block.querySelector('.boxlab-group-visible'),allHidden=members.every(o=>!o.visible);
    if(visible){visible.textContent=allHidden?'○':'●';visible.title=allHidden?'Show group':'Hide group';}
    const editable=members.filter(o=>o.kind!=='reference'),allLocked=editable.length&&editable.every(o=>o.locked),lock=block.querySelector('.boxlab-group-lock');
    if(lock){lock.textContent=editable.length?(allLocked?'Unlock':'Lock'):'Reference • Read Only';lock.title=editable.length?(allLocked?'Unlock editable group members':'Lock editable group members'):'Reference-only group • read-only';lock.disabled=!editable.length;}
  }
}
function decorateHierarchy(){
  if(!list||hierarchyDecorating)return;
  const directRows=[...list.children].filter(el=>el.classList?.contains('outliner-row'));
  if(!directRows.length)return;
  const grouped=new Map();
  for(const row of directRows){const id=Number(row.dataset.objectId),object=objects().find(o=>o.id===id);if(object?.groupId!=null){if(!grouped.has(object.groupId))grouped.set(object.groupId,[]);grouped.get(object.groupId).push(row);}}
  if(!grouped.size)return;
  hierarchyDecorating=true;
  try{
    for(const [groupId,rows] of grouped){
      const first=rows[0],block=document.createElement('div'),header=document.createElement('div'),children=document.createElement('div');
      block.className=`boxlab-group-block${collapsedGroups.has(groupId)?' collapsed':''}`;block.dataset.groupId=String(groupId);
      header.className='boxlab-group-row';children.className='boxlab-group-children';
      const collapse=document.createElement('button');collapse.type='button';collapse.className='boxlab-group-disclosure';collapse.textContent=collapsedGroups.has(groupId)?'▸':'▾';collapse.title=collapsedGroups.has(groupId)?'Expand group':'Collapse group';collapse.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();collapsedGroups.has(groupId)?collapsedGroups.delete(groupId):collapsedGroups.add(groupId);updateUI();});
      const name=document.createElement('button');name.type='button';name.className='boxlab-group-name';name.textContent=groupLabel(groupId);name.title='Select whole group';name.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();selectGroup(groupId,{additive:multiEnabled&&selectedIds.size>0});});
      const visible=document.createElement('button');visible.type='button';visible.className='boxlab-group-visible';const members=groupMembers(groupId),allHidden=members.length&&members.every(o=>!o.visible);visible.textContent=allHidden?'○':'●';visible.title=allHidden?'Show group':'Hide group';visible.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();globalThis.__boxlabObjectHistory?.checkpoint?.();const hide=groupMembers(groupId).some(o=>o.visible);for(const o of groupMembers(groupId))o.visible=!hide;forceRender();updateUI();});
      const more=document.createElement('details');more.className='boxlab-group-more';
      const moreSummary=document.createElement('summary');moreSummary.textContent='•••';moreSummary.title='Group actions';
      const menu=document.createElement('div');menu.className='boxlab-group-menu';
      const editableMembers=members.filter(o=>o.kind!=='reference'&&!o.vertexPaint),allLocked=editableMembers.length&&editableMembers.every(o=>o.locked);
      const menuLock=document.createElement('button');menuLock.type='button';menuLock.className='boxlab-group-lock';menuLock.textContent=editableMembers.length?(allLocked?'Unlock':'Lock'):(members.some(o=>o.vertexPaint)?'Vertex paint • Protected':'Reference • Read Only');menuLock.disabled=!editableMembers.length;menuLock.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const editable=groupMembers(groupId).filter(o=>o.kind!=='reference'&&!o.vertexPaint);if(!editable.length)return;globalThis.__boxlabObjectHistory?.checkpoint?.();const next=editable.some(o=>!o.locked);for(const o of editable)o.locked=next;for(const o of groupMembers(groupId))if(o.kind==='reference')o.locked=true;if(next&&editable.some(o=>o.id===activeId()))document.querySelector('#toolModes button[data-tool="move"]')?.click();more.open=false;forceRender();updateUI();});
      const menuRename=document.createElement('button');menuRename.type='button';menuRename.textContent='Rename Group';menuRename.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();more.open=false;renameGroup(groupId);});
      const menuUngroup=document.createElement('button');menuUngroup.type='button';menuUngroup.textContent='Ungroup';menuUngroup.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();more.open=false;selectGroup(groupId);ungroupSelection(new Set(groupMembers(groupId).map(o=>o.id)));});
      menu.append(menuLock,menuRename,menuUngroup);more.append(moreSummary,menu);
      header.append(collapse,name,visible,more);block.append(header,children);first.before(block);for(const row of rows)children.append(row);
    }
  }finally{hierarchyDecorating=false;}
}
function updateRows(){
  const wholeGroupId=selectedWholeGroupId();
  list?.querySelectorAll('.outliner-row').forEach(r=>{const id=Number(r.dataset.objectId),object=objects().find(o=>o.id===id),selected=selectedIds.has(id);r.classList.toggle('object-selected',selected);r.classList.toggle('group-context-member',wholeGroupId!=null&&object?.groupId===wholeGroupId);r.setAttribute('aria-selected',selected?'true':'false');});
  list?.querySelectorAll('.boxlab-group-block').forEach(block=>block.classList.toggle('group-context',wholeGroupId!=null&&Number(block.dataset.groupId)===wholeGroupId));
  list?.querySelectorAll('.boxlab-group-row').forEach(r=>{const groupId=Number(r.parentElement?.dataset?.groupId),members=groupMembers(groupId);r.classList.toggle('group-selected',members.length>0&&members.every(o=>selectedIds.has(o.id)));});
}
function syncGroupControls(chosen){const host=document.querySelector('#objectGroupTools'),groupButton=host?.querySelector('[data-group-action="group"]'),ungroupButton=host?.querySelector('[data-group-action="ungroup"]'),wholeGroupId=selectedWholeGroupId(chosen),canGroup=chosen.length>=2&&wholeGroupId==null;if(groupButton)groupButton.disabled=!canGroup;if(ungroupButton)ungroupButton.disabled=!chosen.some(o=>o.groupId!=null);if(host)host.hidden=!canGroup;}
function updateUI(){document.querySelector('#outlinerMultiSelectBtn')?.setAttribute?.('aria-pressed',String(multiEnabled));cleanSelection();pruneGroupMetadata();reconcileExistingHierarchy();decorateHierarchy();const chosen=selectedObjects(),wholeGroupId=selectedWholeGroupId(chosen),multiContext=chosen.length>1||wholeGroupId!=null,lockable=chosen.filter(o=>o.kind!=='reference'&&!o.vertexPaint),editable=chosen.filter(o=>o.kind!=='reference'),linked=chosen.filter(o=>(manager()?.linkedIds?.(o.id)?.length||0)>1);document.documentElement.classList.toggle('boxlab-object-multi-context',multiContext);document.documentElement.classList.toggle('boxlab-object-single-context',!multiContext);multiButton?.classList.toggle('active',multiEnabled);if(allButton)allButton.textContent=objects().length&&objects().every(o=>selectedIds.has(o.id))?'None':'All';if(visibilityButton)visibilityButton.textContent=chosen.length&&chosen.every(o=>!o.visible)?'Show':'Hide';if(lockButton)lockButton.textContent=lockable.length&&lockable.every(o=>o.locked)?'Unlock':'Lock';if(joinButton)joinButton.disabled=chosen.length<2||chosen.some(o=>o.locked||o.kind==='reference');const joinShortcut=document.querySelector('#outlinerJoinBtn');if(joinShortcut){joinShortcut.hidden=chosen.length<2;joinShortcut.disabled=!!joinButton?.disabled;joinShortcut.textContent=`Join ${chosen.length} meshes`;joinShortcut.style.display=chosen.length<2?'none':'';}if(visibilityButton)visibilityButton.disabled=!chosen.length;if(lockButton)lockButton.disabled=!lockable.length;if(clearButton)clearButton.disabled=!chosen.length;if(countLabel)countLabel.textContent=wholeGroupId!=null?`${groupLabel(wholeGroupId)} • ${chosen.length} objects selected`:multiEnabled?`${chosen.length} of ${objects().length} selected • active object remains primary`:'Single object selection';if(renameButton){renameButton.textContent=wholeGroupId!=null?'Rename Group':'Rename';renameButton.disabled=multiEnabled?!(chosen.length===1||wholeGroupId!=null):false;}if(multiEnabled){if(duplicateButton)duplicateButton.disabled=!chosen.length;if(linkedDuplicateButton)linkedDuplicateButton.disabled=!editable.length;if(makeUniqueButton)makeUniqueButton.disabled=!linked.length;if(deleteButton)deleteButton.disabled=!chosen.length;}updateRows();syncGroupControls(chosen);}
function toggleObjectSelection(id){selectedIds.has(id)?selectedIds.delete(id):selectedIds.add(id);updateUI();}
function nextGroupId(){let max=0;for(const o of objects())if(Number.isInteger(o.groupId))max=Math.max(max,o.groupId);return max+1;}
function cleanupSingletonGroups(){
  const counts=new Map();
  for(const o of objects())if(o.groupId!=null)counts.set(o.groupId,(counts.get(o.groupId)||0)+1);
  for(const o of objects())if(o.groupId!=null&&(counts.get(o.groupId)||0)<2)delete o.groupId;
}
function groupSelection(ids=[...selectedIds]){
  const chosen=objects().filter(o=>ids.includes?.(o.id)||ids instanceof Set&&ids.has(o.id));
  if(chosen.length<2){setStatus('Select at least two objects to group');return false;}
  globalThis.__boxlabObjectHistory?.checkpoint?.();
  const groupId=nextGroupId();
  for(const o of chosen)o.groupId=groupId;
  cleanupSingletonGroups();multiEnabled=true;selectedIds=new Set(chosen.map(o=>o.id));
  updateUI();setStatus(`${chosen.length} objects grouped • ${groupLabel(groupId)}`);return true;
}
function ungroupSelection(ids=[...selectedIds]){
  const idSet=ids instanceof Set?ids:new Set(ids),groups=new Set();
  for(const o of objects())if(idSet.has(o.id)&&o.groupId!=null)groups.add(o.groupId);
  if(!groups.size){setStatus('Selected objects are not grouped');return false;}
  globalThis.__boxlabObjectHistory?.checkpoint?.();
  for(const o of objects())if(groups.has(o.groupId))delete o.groupId;
  cleanupSingletonGroups();pruneGroupMetadata();updateUI();
  setStatus(`${groups.size} group${groups.size===1?'':'s'} ungrouped`);return true;
}

function duplicateSelection(){const m=manager();if(!m)return;const chosen=selectedObjects();if(!chosen.length)return;const sourceGroups=new Map();for(const o of chosen)if(o.groupId!=null){if(!sourceGroups.has(o.groupId))sourceGroups.set(o.groupId,nextGroupId()+sourceGroups.size);}const snapshots=chosen.map(o=>({name:o.name,mesh:o.mesh.clone(),visible:o.visible,kind:o.kind,origin:o.origin?{...o.origin}:null,groupId:o.groupId,settings:cloneSettings(o.settings),curveProfile:cloneBooleanRecipe(o.curveProfile),...(o.nativeNomadRecipe?{nativeNomadRecipe:cloneBooleanRecipe(o.nativeNomadRecipe)}:{}),...(o.glbPassthrough?{glbPassthrough:o.glbPassthrough}:{}),...(o.roughnessPaint?{roughnessPaint:o.roughnessPaint}:{}),...(o.metalnessPaint?{metalnessPaint:o.metalnessPaint}:{}),...(o.opacityPaint?{opacityPaint:o.opacityPaint}:{}),...(o.colourPaint?{colourPaint:o.colourPaint}:{}),...(o.vertexPaint?{vertexPaint:o.vertexPaint}:{}),...(o.arrayRecipe?{arrayRecipe:cloneBooleanRecipe(o.arrayRecipe)}:{})}));const created=[];for(const src of snapshots){const copy=m.addMesh(src.mesh,m.nextDuplicateName?.(src.name)||`${src.name} 01`,{visible:src.visible,locked:false,kind:src.kind,settings:src.settings,arrayRecipe:src.arrayRecipe,nativeNomadRecipe:src.nativeNomadRecipe,glbPassthrough:src.glbPassthrough,colourPaint:src.colourPaint,roughnessPaint:src.roughnessPaint,metalnessPaint:src.metalnessPaint, opacityPaint:src.opacityPaint,vertexPaint:src.vertexPaint,enterObjectMode:false});if(!copy)continue;if(src.curveProfile)copy.curveProfile=cloneBooleanRecipe(src.curveProfile);if(src.origin)copy.origin={...src.origin};if(src.groupId!=null&&sourceGroups.has(src.groupId))copy.groupId=sourceGroups.get(src.groupId);created.push(copy.id);}for(const [sourceId,newId] of sourceGroups)if(groupNames.has(sourceId))groupNames.set(newId,`${groupNames.get(sourceId)} copy`);multiEnabled=created.length>1||multiEnabled;selectedIds=new Set(created);setStatus(`${created.length} object${created.length===1?'':'s'} duplicated${sourceGroups.size?' • group relationship preserved':''}`);forceRender();updateUI();requestAnimationFrame(()=>{if(currentMode()==='object')globalThis.__boxlabTransformArming?.activateRealMove?.();});}

function linkedDuplicateSelection(){
  const m=manager();if(!m)return;
  const chosen=selectedObjects(),editable=chosen.filter(o=>o.kind!=='reference');
  if(!editable.length){setStatus('Linked Duplicate • no editable objects selected');return;}
  const beforeScene=globalThis.__boxlabObjectHistory?.capture?.()||null;
  const sourceGroups=new Map();
  for(const o of editable)if(o.groupId!=null&&!sourceGroups.has(o.groupId))sourceGroups.set(o.groupId,nextGroupId()+sourceGroups.size);
  const created=[];
  for(const source of editable){
    const copy=m.linkedDuplicateObject?.(source.id,{name:m.nextDuplicateName?.(source.name),enterObjectMode:false});
    if(!copy)continue;
    if(source.groupId!=null&&sourceGroups.has(source.groupId))copy.groupId=sourceGroups.get(source.groupId);
    created.push(copy.id);
  }
  if(!created.length){setStatus('Linked Duplicate • no copies created');return;}
  if(beforeScene)globalThis.__boxlabObjectHistory?.checkpointSnapshot?.(beforeScene);
  for(const [sourceId,newId] of sourceGroups)if(groupNames.has(sourceId))groupNames.set(newId,`${groupNames.get(sourceId)} linked`);
  multiEnabled=true;selectedIds=new Set(created);
  setStatus(`${created.length} linked duplicate${created.length===1?'':'s'} created${chosen.length!==editable.length?' • Reference guides skipped':''}${sourceGroups.size?' • group relationship preserved':''}`);
  forceRender();updateUI();
  requestAnimationFrame(()=>{if(currentMode()==='object')globalThis.__boxlabTransformArming?.activateRealMove?.();});
}

function makeUniqueSelection(){
  const m=manager();if(!m)return;
  const linked=selectedObjects().filter(o=>(m.linkedIds?.(o.id)?.length||0)>1);
  if(!linked.length){setStatus('Make Unique • selected objects are already unique');return;}
  globalThis.__boxlabObjectHistory?.checkpoint?.();
  const detached=m.makeUniqueIds?.(linked.map(o=>o.id))||[];
  if(!detached.length){setStatus('Make Unique • no linked objects detached');return;}
  setStatus(`${detached.length} selected object${detached.length===1?'':'s'} made unique`);
  forceRender();updateUI();
}
function deleteSelection(){const m=manager();if(!m)return;const chosen=new Set(selectedIds),all=m.objects;if(!chosen.size)return;if(m.deleteObjects){m.deleteObjects([...chosen]);selectedIds.clear();updateUI();return;}const current=m.activeId,activeSelected=chosen.has(current);for(let i=all.length-1;i>=0;i--){const o=all[i];if(chosen.has(o.id)&&o.id!==current)all.splice(i,1);}if(activeSelected){internalAction=true;deleteButton?.click();internalAction=false;}else m.activate(current);selectedIds.clear();if(m.activeId!=null)selectedIds.add(m.activeId);if(multiEnabled)selectedIds.clear();setStatus(`${chosen.size} object${chosen.size===1?'':'s'} deleted`);updateUI();}
function installCaptureHandlers(){list?.addEventListener('click',e=>{const b=e.target.closest('.outliner-name');if(!b)return;const id=Number(b.closest('.outliner-row')?.dataset.objectId);if(!Number.isFinite(id))return;if(multiEnabled){e.preventDefault();e.stopImmediatePropagation();toggleObjectSelection(id);return;}queueMicrotask(()=>{selectedIds=new Set(activeId()==null?[]:[activeId()]);updateUI();});},true);duplicateButton?.addEventListener('click',e=>{if(internalAction||!multiEnabled)return;e.preventDefault();e.stopImmediatePropagation();duplicateSelection();},true);linkedDuplicateButton?.addEventListener('click',e=>{if(internalAction||!multiEnabled)return;e.preventDefault();e.stopImmediatePropagation();linkedDuplicateSelection();},true);makeUniqueButton?.addEventListener('click',e=>{if(internalAction||!multiEnabled)return;e.preventDefault();e.stopImmediatePropagation();makeUniqueSelection();},true);renameButton?.addEventListener('click',e=>{if(internalAction||!multiEnabled)return;const chosen=selectedObjects(),wholeGroupId=selectedWholeGroupId(chosen);if(wholeGroupId!=null){e.preventDefault();e.stopImmediatePropagation();renameGroup(wholeGroupId);return;}const ids=[...selectedIds];if(ids.length!==1){e.preventDefault();e.stopImmediatePropagation();setStatus('Select one object or one whole group to rename');return;}if(ids[0]!==activeId())manager()?.activate?.(ids[0]);},true);deleteButton?.addEventListener('click',e=>{if(internalAction||!multiEnabled)return;e.preventDefault();e.stopImmediatePropagation();deleteSelection();},true);}
function installObserver(){if(!list)return;new MutationObserver(()=>{if(hierarchyDecorating)return;queueMicrotask(updateUI);}).observe(list,{childList:true,subtree:false});}
function installHistoryBridge(){if(historyBridgeInstalled)return;const h=globalThis.__boxlabHistory;if(!h||h.__boxlabObjectBridge)return;historyBridgeInstalled=true;h.__boxlabObjectBridge=true;const meta=new WeakMap(),basePush=h.push.bind(h),baseUndo=h.undo.bind(h),baseRedo=h.redo.bind(h);let pendingVertexEdit=null;
const recordVertexEdit=()=>{const o=manager()?.activeObject?.();pendingVertexEdit=o?.vertexPaint?{object:o.id,paint:o.vertexPaint,undo:[...h.undoStack],redo:[...h.redoStack],token:null}:null;};
const markVertexEdit=()=>{if(pendingVertexEdit)pendingVertexEdit.token=h.undoStack.at(-1);};
const settleVertexEdit=(object,rejected=false)=>{const p=pendingVertexEdit;pendingVertexEdit=null;if(!rejected||!p||p.object!==object?.id||p.paint!==object?.vertexPaint||p.token!==h.undoStack.at(-1))return;h.undoStack.splice(0,h.undoStack.length,...p.undo);h.redoStack.splice(0,h.redoStack.length,...p.redo);};
const tagLast=(stack,snapshot)=>{const token=stack?.[stack.length-1];if(token&&snapshot)meta.set(token,snapshot);};const checkpointSnapshot=(snapshot,mesh)=>{const live=mesh||(snapshot?.activeId==null?new EditableMesh([],[]):globalThis.__boxlabBridgeState?.mesh);if(!live||!snapshot)return false;recordVertexEdit();basePush(live);tagLast(h.undoStack,snapshot);markVertexEdit();return true;};const restoreWithTokens=snapshot=>{const undo=[...h.undoStack],redo=[...h.redoStack];try{restoreScene(snapshot);}finally{h.undoStack.splice(0,h.undoStack.length,...undo);h.redoStack.splice(0,h.redoStack.length,...redo);}};const checkpoint=()=>checkpointSnapshot(captureScene());h.push=function(mesh){const snapshot=currentMode()==='object'?captureScene():null;recordVertexEdit();basePush(mesh);if(snapshot)tagLast(h.undoStack,snapshot);markVertexEdit();};h.undo=function(current){pendingVertexEdit=null;if(globalThis.__boxlabLinearArray?.active){globalThis.__boxlabLinearArray.cancel();return null;}if(globalThis.__boxlabEditableBoolean?.active?.()){globalThis.__boxlabEditableBoolean.cancel();return null;}const token=h.undoStack?.[h.undoStack.length-1],snapshot=token?meta.get(token):null,currentScene=snapshot?captureScene():null,result=baseUndo(current);if(snapshot&&result){tagLast(h.redoStack,currentScene);restoreWithTokens(snapshot);}return result;};h.redo=function(current){pendingVertexEdit=null;if(globalThis.__boxlabLinearArray?.active){globalThis.__boxlabLinearArray.cancel();return null;}if(globalThis.__boxlabEditableBoolean?.active?.()){globalThis.__boxlabEditableBoolean.cancel();return null;}const token=h.redoStack?.[h.redoStack.length-1],snapshot=token?meta.get(token):null,currentScene=snapshot?captureScene():null,result=baseRedo(current);if(snapshot&&result){tagLast(h.undoStack,currentScene);restoreWithTokens(snapshot);}return result;};globalThis.__boxlabObjectHistory={checkpoint,checkpointSnapshot,capture:captureScene,restore:restoreScene,settleVertexEdit};document.addEventListener('click',e=>{const target=e.target?.closest?.('#objectOriginTools button[data-origin],#outlinerDuplicateBtn,#quadCleanBtn');if(!target||target.disabled)return;
    const label=target.textContent?.trim();
    checkpoint();},true);}
function auditProjectSnapshot(){
 const scene=captureScene();
 if(!scene)return {ok:false,reason:'Scene not ready'};
 const counts={objects:scene.objects.length,faces:0,vertices:0,groups:scene.groups?.names?.length||0,booleanRecipes:0,curveProfiles:0,linkedObjects:0,referenceObjects:0};
 const issues=[];
 for(const obj of scene.objects){
  const mesh=obj.mesh;
  if(!mesh||!Array.isArray(mesh.vertices)||!Array.isArray(mesh.faces)){issues.push('Missing editable mesh: '+obj.name);continue;}
  counts.vertices+=mesh.vertices.length;counts.faces+=mesh.faces.length;
  if(obj.booleanRecipe)counts.booleanRecipes++;
  if(obj.curveProfile)counts.curveProfiles++;
  if(obj.sourceId)counts.linkedObjects++;
  if(obj.kind==='reference')counts.referenceObjects++;
  if(mesh.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))issues.push('Non-finite vertex: '+obj.name);
 }
 return {ok:issues.length===0,counts,issues,hasSelection:scene.selected.length>0,activeId:scene.activeId};
}
function projectFileName(){
 const input=document.querySelector('#exportFileName');
 const name=String(input?.value||'BoxLab_Project').replace(/[^a-zA-Z0-9 _.-]/g,'_').replace(/\.boxlab(?:\.json)?$/i,'').trim();
 return (name||'BoxLab_Project')+'.boxlab';
}
function exportBasicProject(button,output){
 if(button.disabled)return;
 button.disabled=true;
 let url=null;
 try{
  const {blob,data}=captureValidatedProject();
  url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=projectFileName();
  document.body.appendChild(a);a.click();a.remove();
  globalThis.__boxlabProjectRecovery?.downloadRequested?.();
  output.textContent='.boxlab download requested · '+data.objects.length+' objects · UV / imported GLB / colour resources included; Undo history not included. Use Open .boxlab from Files to restore it.';
 }catch(error){output.textContent='Save refused · '+(error?.message||error);}
 finally{
  button.disabled=false;
  if(url)setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
}
function captureValidatedProject(){
  manager()?.saveActive?.();
  const scene=captureScene();
  // Imported GLB/native UV payloads are encoded by the codec; other resource owners remain unsupported.
  for(const source of manager()?.objects||[]){
   if(source?.materials||source?.textures||
      source?.mesh?.uvs||source?.mesh?.faceUVs||
      source?.mesh?.uvLayers||source?.mesh?.materialSlots)
    throw Error('Scene contains resource channels not yet supported by basic .boxlab Save');
  }
  if(scene.objects.some(o=>o.sourceId)&&!manager()?.validateBasicProjectLinks?.(scene.objects))
   throw Error('Linked instance data failed validation');
  scene.quickSelections=globalThis.__boxlabSelectionSetPolish?.exportQuick?.()||[];
  scene.uvSeamGuides=globalThis.__boxlabUVTools?.exportSeamGuides?.(manager()?.objects)||[];
  if(projectUnit()!=='model')scene.lengthUnit=projectUnit();
  const gridPrecision=globalThis.__boxlabProjectGrid?.get?.();if(gridPrecision&&(gridPrecision.step!==.1||gridPrecision.snap))scene.gridPrecision=gridPrecision;
  const data=encodeBoxlabScene(scene);
  const text=JSON.stringify(data);
  const restored=decodeBoxlabScene(JSON.parse(text),(v,f,c,g)=>new EditableMesh(v,f,c,g));
  if(JSON.stringify(encodeBoxlabScene(restored))!==text)throw Error('Project round-trip verification failed');
  // Keep JSON content, but avoid application/json: Safari appends .json to the custom .boxlab suffix.
  const blob=new Blob([text],{type:'application/octet-stream'});
  const limit=restored.objects.some(o=>o.colourPaint?.version>=2&&o.colourPaint.width===1024&&o.colourPaint.height===1024)?96:32;
  if(blob.size>limit*1024*1024)throw Error('Project exceeds the '+limit+' MB Open limit');
  return {blob,data,name:projectFileName()};
}
async function openBasicProject(file,output){
 if(!file)return;
 // A late Files read must not replace a newer Open or a different project.
 const revision=openBasicProject.revision=(openBasicProject.revision||0)+1;
 const projectIdentity=manager()?.projectIdentity;
 const current=()=>revision===openBasicProject.revision;
 const sameProject=()=>manager()?.projectIdentity===projectIdentity;
 try{
  if(!/\.boxlab(?:\.json)?$/i.test(file.name)||file.size>96*1024*1024)throw Error('Choose a .boxlab project (or Safari-suffixed .boxlab.json) smaller than 96 MB');
  const text=await file.text();
  if(!current())return;
  if(!sameProject()){output.textContent='Open cancelled · current project changed';return;}
  const receipt={},incoming=validateProjectText(text,file.size,receipt);
  const response=window.confirm('Replace the CURRENT BoxLab scene with '+incoming.objects.length+' objects from '+file.name+'?\n\nThis clears the current scene and Undo history. Save your current project first.');
  if(!response){output.textContent='Open cancelled · current scene unchanged';return;}
  const recovery=globalThis.__boxlabProjectRecovery;
  const recoveryBlob=recovery?new Blob([receipt.canonical],{type:'application/octet-stream'}):null;
  applyProjectSnapshot(incoming,file.name);
  recovery?.projectOpened?.(recoveryBlob);
  output.textContent='Opened .boxlab · '+incoming.objects.length+' objects · Undo history reset.'+(incoming.objects.some(o=>o.colourPaint)?' Colour paint preserved; Studio / Solid / UV Image display requires matching Base UVs.':'')+(incoming.objects.some(o=>o.roughnessPaint)?' Roughness data preserved.':'')+(incoming.objects.some(o=>o.metalnessPaint)?' Metalness data preserved.':'')+(incoming.objects.some(o=>o.opacityPaint)?' Opacity data preserved.':'');
 }catch(error){if(current())output.textContent=sameProject()?'Open refused · '+(error?.message||error):'Open cancelled · current project changed';}
}
function validateProjectText(text,size,receipt=null){
  const source=JSON.parse(text);
  const incoming=decodeBoxlabScene(source,(v,f,c,g)=>new EditableMesh(v,f,c,g));
  // Eligibility follows validated resources, never a filename or unchecked flag.
  const limit=incoming.objects.some(o=>o.colourPaint?.version>=2&&o.colourPaint.width===1024&&o.colourPaint.height===1024)?96:32;
  if(size>limit*1024*1024)throw Error('Project exceeds the '+limit+' MB Open limit');
  if(incoming.objects.some(o=>o.materials||o.textures))
   throw Error('Rich-resource projects are not supported by basic Open');
  const ids=new Set(incoming.objects.map(o=>o.id));
  if(ids.size!==incoming.objects.length||[...ids].some(id=>!Number.isSafeInteger(id)||id<1||id>=Number.MAX_SAFE_INTEGER))
   throw Error('Invalid or duplicate object IDs');
  if(incoming.objects.some(o=>!['editable','reference'].includes(o.kind)||o.kind==='reference'&&!o.locked))
   throw Error('Invalid object kind or unlocked reference');
  const canonical=JSON.stringify(source);
  if(JSON.stringify(encodeBoxlabScene(incoming))!==canonical)
   throw Error('Project data failed round-trip validation');
  if(incoming.objects.some(o=>o.sourceId)&&!manager()?.validateBasicProjectLinks?.(incoming.objects))
   throw Error('Linked instance data failed validation');
  if(receipt)receipt.canonical=canonical;
  return incoming;
}
function applyProjectSnapshot(incoming,name){
  const ids=new Set(incoming.objects.map(o=>o.id));
  globalThis.__boxlabRetopo?.close?.();
  const managerApi=manager();
  if(!managerApi?.replaceBasicProjectScene?.(incoming.objects,incoming.activeId))
   throw Error('Scene replacement was refused; current scene unchanged');
  setProjectUnit(incoming.lengthUnit??'model');
  globalThis.__boxlabProjectGrid?.set?.(incoming.gridPrecision);
  globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});
  globalThis.__boxlabSelectionSetPolish?.importQuick?.(incoming.quickSelections||[]);
  globalThis.__boxlabUVTools?.importSeamGuides?.(incoming.uvSeamGuides||[],managerApi.objects);
  restoreGroupMetadata(incoming,incoming.objects);
  multiEnabled=!!incoming.multi;
  selectedIds=new Set(incoming.selected.filter(id=>ids.has(id)));
  updateUI();
  globalThis.__boxlabRetopo?.resumeSaved?.();
  const nameInput=globalThis.document?.querySelector?.('#exportFileName');
  if(nameInput)nameInput.value=name.replace(/\.boxlab(?:\.json)?$/i,'');
  return true;
}
function installProjectAudit(){
 const menu=document.querySelector('#fileMenu .top-file-content');
 if(!menu||menu.querySelector('#projectAuditBtn'))return;
 const button=document.createElement('button');button.id='projectAuditBtn';button.type='button';button.textContent='Check project snapshot';button.title='Check the current scene for .boxlab Save/Open';
 const output=document.createElement('div');output.id='projectAuditResult';output.className='export-destination-note';output.setAttribute('role','status');
 const snapshotOutput=document.createElement('div');snapshotOutput.id='projectSnapshotResult';snapshotOutput.className=output.className;snapshotOutput.setAttribute('role','status');
 button.addEventListener('click',()=>{
  manager()?.saveActive?.();
  const report=auditProjectSnapshot(),n=report.counts;
  if(report.ok){
   try{
    const scene=captureScene();if(projectUnit()!=='model')scene.lengthUnit=projectUnit();
    const gridPrecision=globalThis.__boxlabProjectGrid?.get?.();if(gridPrecision&&(gridPrecision.step!==.1||gridPrecision.snap))scene.gridPrecision=gridPrecision;
    const encoded=encodeBoxlabScene(scene);
    const recovered=decodeBoxlabScene(JSON.parse(JSON.stringify(encoded)),(v,f,c,g)=>new EditableMesh(v,f,c,g));
    const again=encodeBoxlabScene(recovered);
    if(JSON.stringify(encoded)!==JSON.stringify(again))throw Error('Round-trip mismatch');
    snapshotOutput.textContent='BOXLAB v1 round-trip verified in memory · '+n.objects+' objects · '+n.vertices+' vertices · '+n.faces+' faces. Use Open .boxlab from Files to import.';
    return;
   }catch(error){snapshotOutput.textContent='Project codec not ready · '+error.message;return;}
  }
  snapshotOutput.textContent=report.ok?`Project snapshot: ${n.objects} objects · ${n.vertices} vertices · ${n.faces} faces · ${n.groups} groups · ${n.booleanRecipes} Boolean recipes · ${n.curveProfiles} Curve profiles · ${n.linkedObjects} links · ${n.referenceObjects} references. Ready for .boxlab Save.`:`Project snapshot issues: ${report.issues.slice(0,3).join('; ')||report.reason}`;
 });
 const save=document.createElement('button');save.id='projectSaveBasicBtn';save.type='button';save.textContent='Save .boxlab';save.title='Download scene geometry, metadata, UV channels and imported GLB resources; Undo history is not saved';save.addEventListener('click',()=>exportBasicProject(save,output));
 const open=document.createElement('button');open.id='projectOpenBasicBtn';open.type='button';open.textContent='Open .boxlab from Files';open.title='Choose your downloaded .boxlab (or Safari-suffixed .boxlab.json) from iPad Files';
 const input=document.createElement('input');input.id='projectOpenBasicInput';input.type='file';input.accept='';input.hidden=true;
 open.addEventListener('click',()=>{output.textContent='Choose a .boxlab file in the picker (Browse → Downloads). Older Safari .boxlab.json downloads are accepted too.';input.click();});
 input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';void openBasicProject(file,output);});
 (menu.querySelector('#fileProjectActions')||menu).append(open,save,input,output);
 (menu.querySelector('#fileProjectCheck')||menu).append(button,snapshotOutput);
 installProjectRecovery({capture:captureValidatedProject,restore:async(blob,name,ready)=>{const incoming=validateProjectText(await blob.text(),blob.size);if(!ready())throw Error('Scene changed while reading recovery copy');return applyProjectSnapshot(incoming,name);},menu,summary:document.querySelector('#fileMenu summary'),list});
}
globalThis.__boxlabProjectSnapshotAudit={version:'0.36.18.828',inspect:auditProjectSnapshot};
function initialize(){if(globalThis.__boxlabObjectSelectionRuntime?.initialized)return true;if(!manager()||!drawer||!list)return false;globalThis.__boxlabObjectSelectionRuntime={initialized:true,owner:toolbarOwner};buildToolbar();selectedIds=new Set(activeId()==null?[]:[activeId()]);installCaptureHandlers();installObserver();updateUI();globalThis.__boxlabObjectSelection={__authoritative:true,owner:toolbarOwner,get ids(){return new Set(selectedIds);},get multi(){return multiEnabled;},invert(seed=[...selectedIds]){const have=new Set(seed);multiEnabled=true;selectedIds=new Set(objects().filter(o=>o.visible!==false&&!have.has(o.id)).map(o=>o.id));updateUI();},get wholeGroupId(){return selectedWholeGroupId();},select(ids=[]){multiEnabled=true;selectedIds=new Set(ids);updateUI();},single(id=activeId()){multiEnabled=false;selectedIds=new Set(id==null?[]:[id]);updateUI();},clear(){selectedIds.clear();updateUI();},refresh(){updateUI();}};globalThis.__boxlabObjectGroups={groupSelection,ungroupSelection,selectGroup,renameGroup,refresh:updateUI,label:groupLabel,members:groupMembers,completeSelectedGroupIds:selectedCompleteGroupIds};installHistoryBridge();installProjectAudit();return true;}
if(!initialize()){const ready=()=>{if(!initialize())return;window.removeEventListener('boxlab-object-manager-ready',ready);};window.addEventListener('boxlab-object-manager-ready',ready);}
