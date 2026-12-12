// BoxLab v0.36.18.21 — component selection set polish.
// Adds Invert and normalises All / Deselect feedback for Vertex / Edge / Face only.

const dock=document.querySelector('.selection-dock');
const allBtn=document.querySelector('#selectAllBtn');
const deselectBtn=document.querySelector('#deselectAllBtn');
const multiToggle=document.querySelector('#multiSelectToggle');
const status=document.querySelector('#selectionStatus');

function bridge(){return globalThis.__boxlabSelectionBridge;}
function state(){return globalThis.__boxlabBridgeState;}
function mode(){return bridge()?.mode?.()||null;}
function selected(){return [...new Set(bridge()?.indices?.()||[])].filter(Number.isInteger);}
function componentMode(){return ['vertex','edge','face'].includes(mode());}
function totalFor(m,mesh){if(!mesh)return 0;if(m==='vertex')return mesh.vertices?.length||0;if(m==='edge')return mesh.edges?.().length||0;if(m==='face')return mesh.faces?.length||0;return 0;}
function label(m){return m?m[0].toUpperCase()+m.slice(1):'Selection';}
function render(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}
function setMulti(count){if(!multiToggle)return;if(count>1&&!multiToggle.checked){multiToggle.checked=true;multiToggle.dispatchEvent(new Event('change',{bubbles:true}));}}
function setSelection(ids,text){const b=bridge(),m=mode();if(!b?.set||!componentMode())return false;b.set(m,ids);setMulti(ids.length);render();if(status)status.textContent=text;return true;}

let invertBtn=document.querySelector('#invertSelectionBtn');
if(!invertBtn&&dock){
  invertBtn=document.createElement('button');
  invertBtn.id='invertSelectionBtn';
  invertBtn.type='button';
  invertBtn.textContent='Invert';
  invertBtn.title='Invert current component selection';
  deselectBtn?.insertAdjacentElement('beforebegin',invertBtn);
}

function selectAll(){
  if(!componentMode())return false;
  const m=mode(),total=totalFor(m,state()?.mesh),ids=Array.from({length:total},(_,i)=>i);
  return setSelection(ids,`${label(m)} All • ${total} selected`);
}
function deselectAll(){
  if(!componentMode())return false;
  const m=mode(),before=selected().length;
  return setSelection([],`${label(m)} Deselect • ${before} → 0 selected`);
}
function invert(seed=selected()){
  if(!componentMode())return;
  const m=mode(),mesh=state()?.mesh,total=totalFor(m,mesh),before=seed,have=new Set(before),result=[];
  for(let i=0;i<total;i++)if(!have.has(i))result.push(i);
  setSelection(result,`${label(m)} Invert • ${before.length} → ${result.length} selected`);
}

// Quick A/B/C and bounded named selections share the authoritative object and
// project owner. A changed face layout invalidates saved component indices.
const quickSets=new Map();
const quickRow=document.createElement('div');quickRow.className='selection-grow-actions';
const quickSlot=document.createElement('select');quickSlot.setAttribute('aria-label','Quick selection slot');
for(const name of ['A','B','C']){const option=document.createElement('option');option.value=name;option.textContent=name;quickSlot.appendChild(option);}
quickSlot.value='A';
const quickSave=document.createElement('button'),quickRecall=document.createElement('button'),quickClear=document.createElement('button');
quickSave.type=quickRecall.type=quickClear.type='button';
quickSave.textContent='Save Set';quickRecall.textContent='Recall Set';quickClear.textContent='Clear Set';
quickSave.title='Remember this component selection for this session';
quickRecall.title='Restore the remembered selection on the same object and topology';
quickClear.title='Forget this quick selection slot';
quickRow.append(quickSlot,quickSave,quickRecall,quickClear);
const namedRow=document.createElement('div');namedRow.className='selection-grow-actions';
const namedInput=document.createElement('input');namedInput.type='text';namedInput.maxLength=32;namedInput.placeholder='Selection name';namedInput.setAttribute('aria-label','New selection set name');
const namedSave=document.createElement('button');namedSave.type='button';namedSave.textContent='Save Named';namedSave.title='Save this selection under a name on the current object';
namedRow.append(namedInput,namedSave);
document.querySelector('.selection-context')?.append(quickRow,namedRow);
function activeObject(){const manager=globalThis.__boxlabObjectManager;return manager?.objects?.find(o=>o.id===manager.activeId)||null;}
function topology(mesh){return mesh?`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`:null;}
function quickKey(object,slot){return `${object.id}:${slot}`;}
const builtin=new Set(['A','B','C']),validName=name=>typeof name==='string'&&/^[A-Za-z0-9][A-Za-z0-9 _-]{0,31}$/.test(name);
let shownOwner=null,shownNames='',namedOptions=[];
function syncNames(){
 const object=activeObject(),names=[...quickSets].filter(([key,saved])=>saved.object===object&&!builtin.has(key.slice(key.lastIndexOf(':')+1))).map(([key])=>key.slice(key.lastIndexOf(':')+1)),signature=names.join('\u0000');
 if(object===shownOwner&&signature===shownNames)return;
 const previous=quickSlot.value;for(const option of namedOptions)option.remove();namedOptions=[];
 for(const name of names){const option=document.createElement('option');option.value=name;option.textContent=name;quickSlot.appendChild(option);namedOptions.push(option);}
 shownOwner=object;shownNames=signature;quickSlot.value=builtin.has(previous)||names.includes(previous)?previous:'A';
}
function saveQuick(){
 const mesh=state()?.mesh,m=mode(),ids=selected(),object=componentMode()&&ids.length?activeObject():null;
 if(!object||!mesh||!ids.every(i=>i>=0&&i<totalFor(m,mesh)))return false;
 quickSets.set(quickKey(object,quickSlot.value),{object,mode:m,ids,topology:topology(mesh)});
 if(status)status.textContent=`Set ${quickSlot.value} • ${ids.length} ${m} selected saved`;
 return true;
}
function recallQuick(){
 const object=componentMode()?activeObject():null,mesh=state()?.mesh,slot=quickSlot.value;
 const saved=object&&quickSets.get(quickKey(object,slot));
 if(!saved||saved.object!==object||saved.mode!==mode()||saved.topology!==topology(mesh)){
  if(status)status.textContent=`Quick ${slot} • unavailable for this object, mode or topology`;
  return false;
 }
 return setSelection(saved.ids,`Set ${slot} • ${saved.ids.length} ${saved.mode} selected`);
}
function clearQuick(){
 const object=activeObject();if(!object)return false;
 const cleared=quickSets.delete(quickKey(object,quickSlot.value));
 if(status)status.textContent=`Quick ${quickSlot.value} • ${cleared?'cleared':'empty'}`;
 if(cleared)syncNames();
 return cleared;
}
function saveNamed(){
 const name=namedInput.value.trim(),object=activeObject();
 if(!validName(name)||builtin.has(name)||!object){if(status)status.textContent='Name must be 1–32 letters, numbers, spaces, _ or -';return false;}
 const existing=[...quickSets.values()].filter(s=>s.object===object).length;
 if(!quickSets.has(quickKey(object,name))&&existing>=12){if(status)status.textContent='Maximum 12 sets per object';return false;}
 const prior=quickSlot.value;quickSlot.value=name;
 if(!saveQuick()){quickSlot.value=prior;return false;}
 namedInput.value='';syncNames();return true;
}
function exportQuick(){
 const objects=globalThis.__boxlabObjectManager?.objects||[],out=[];
 for(const [key,saved] of quickSets){
  const object=objects.find(o=>o===saved.object),mesh=object?.mesh;
  if(!object||!mesh||saved.topology!==topology(mesh)||!saved.ids.every(i=>i>=0&&i<totalFor(saved.mode,mesh)))continue;
  out.push({objectId:object.id,slot:key.slice(key.lastIndexOf(':')+1),mode:saved.mode,indices:[...saved.ids],topology:saved.topology});
 }
 return out;
}
function importQuick(entries=[]){
 const objects=globalThis.__boxlabObjectManager?.objects||[],next=new Map();
 for(const item of entries){
  const object=objects.find(o=>o.id===item.objectId),mesh=object?.mesh;
  if(!object||!mesh||item.topology!==topology(mesh))return false;
  next.set(quickKey(object,item.slot),{object,mode:item.mode,ids:[...item.indices],topology:item.topology});
 }
 quickSets.clear();for(const [key,value] of next)quickSets.set(key,value);
 shownOwner=null;sync();return true;
}
quickSave.addEventListener('click',saveQuick);
quickRecall.addEventListener('click',recallQuick);
quickClear.addEventListener('click',clearQuick);
namedSave.addEventListener('click',saveNamed);

// Capture component-mode All/Deselect so the result is deterministic and the
// legacy Object-mode behaviour remains completely untouched.
allBtn?.addEventListener('click',event=>{if(!componentMode())return;event.preventDefault();event.stopImmediatePropagation();selectAll();},true);
deselectBtn?.addEventListener('click',event=>{if(!componentMode())return;event.preventDefault();event.stopImmediatePropagation();deselectAll();},true);
invertBtn?.addEventListener('click',event=>{if(!componentMode())return;event.preventDefault();event.stopImmediatePropagation();invert();},true);

function sync(){
  syncNames();
  const active=componentMode(),total=totalFor(mode(),state()?.mesh),count=selected().length;
  quickRow.hidden=!active;quickSave.disabled=!active||!count;
  namedRow.hidden=!active;namedSave.disabled=!active||!count;
  quickRecall.disabled=!active;quickClear.disabled=!active;
  if(invertBtn)invertBtn.disabled=!active||total===0;
  if(allBtn&&active)allBtn.disabled=total===0||count===total;
  if(deselectBtn&&active)deselectBtn.disabled=count===0;
}

document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(sync));
window.addEventListener('boxlab-bridge-state',sync);
document.addEventListener('pointerup',()=>queueMicrotask(sync),true);
sync();

globalThis.__boxlabSelectionSetPolish={version:'0.36.18.21',selectAll,deselectAll,invert,exportQuick,importQuick};
