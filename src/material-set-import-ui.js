// A local file picker and explicit map-role review, hosted inside the existing
// private PBR draft dock. Only a validated complete set replaces that draft.
import {SET_ROLES,collectMaterialSet,reviewMaterialSet,matchedSetFactors,prepareMaterialSet} from './material-set-import.js?v=0.36.18.1516';
export function installMaterialSetImport({dialog,prepare,onOpen,onSet,onClose}){
 const panel=document.createElement('section');panel.className='texture-set-panel';panel.hidden=true;
 panel.innerHTML='<div class="texture-set-heading"><strong>Import texture set</strong><button type="button" data-set-back>Back to slots</button></div><small>Select a ZIP or several baked PNG/JPEG maps together from Files. Review channel roles, then use the entire set. Originals stay untouched. For Material Maker, export baked PNG maps (GLTF/Plane is a good option with OpenGL normals); .ptex graphs are not supported.</small><button type="button" data-set-choose>Choose maps / ZIP</button><input type="file" multiple hidden data-set-files><label data-set-name-label hidden>Material name<input data-set-name maxlength="100" placeholder="Imported material"></label><div data-set-rows></div><small data-set-notes></small><output data-set-status role="status"></output><button type="button" data-set-use disabled>Use complete set</button>';
 const q=s=>panel.querySelector(s),input=q('[data-set-files]'),status=q('[data-set-status]'),notes=q('[data-set-notes]'),use=q('[data-set-use]'),name=q('[data-set-name]'),choose=q('[data-set-choose]');
 let active=false,busy=false,serial=0,selection=null;
 function sync(){
  choose.disabled=busy;q('[data-set-name-label]').hidden=!selection;name.disabled=busy;
  if(!selection){use.disabled=true;notes.textContent='';return;}
  const check=reviewMaterialSet(selection.rows),factor=matchedSetFactors(selection.manifest,selection.rows);
  notes.textContent=(selection.ignored.length?selection.ignored.length+' other files ignored (e.g. scripts, EXR, AO): '+selection.ignored.map(s=>s.split('/').at(-1)).slice(0,5).join(', ')+'. ':'')+(selection.rows.some(r=>r.role==='orm')?'ORM/ARM extracts G roughness and B metalness; AO is not a material slot. ':'')+(selection.rows.some(r=>r.role==='normal-dx')?'DirectX normal green is inverted to OpenGL. ':'')+(selection.manifestPresent?(factor?'BoxLab baked map factors retained.':'Map factors not matched; default slot factors used. '):'');
  use.disabled=busy||!!check.reason;use.textContent='Use complete set'+(!check.reason?' · '+check.slots.length+' maps':'');
  if(!busy)status.textContent=check.reason||'Ready to decode and validate the complete texture set. Only selected roles will be loaded.';
  for(const select of q('[data-set-rows]').querySelectorAll('select'))select.disabled=busy;
 }
 function rows(){
  q('[data-set-rows]').replaceChildren();if(!selection)return;
  for(const row of selection.rows){
   const label=document.createElement('label'),file=document.createElement('strong'),s=document.createElement('small'),select=document.createElement('select');
   label.className='texture-set-row';file.textContent=row.name.split('/').at(-1);s.textContent=row.width+' × '+row.height;
   select.setAttribute('aria-label','Map role for '+file.textContent);select.dataset.setRole=row.name;
   const opts=row.role==='normal-unspecified'?[['normal-unspecified','Choose normal convention…'],...SET_ROLES]:SET_ROLES;
   for(const [role,title] of opts){const o=document.createElement('option');o.value=role;o.textContent=title;select.append(o);}
   select.value=row.role;
   select.onchange=()=>{if(busy||!active)return;row.role=select.value;sync();};
   label.append(file,s,select);q('[data-set-rows]').append(label);
  }
 }
 choose.onclick=()=>{if(active&&!busy)input.click();};
 input.onchange=async()=>{
  if(!active||busy)return;const files=[...input.files];input.value='';if(!files.length)return;
  const id=++serial;busy=true;selection=null;rows();sync();status.textContent='Reading local texture files…';
  try{const result=await collectMaterialSet(files,{current:()=>active&&id===serial});if(!active||id!==serial)return;selection=result;name.value=result.name;rows();busy=false;sync();}
  catch(e){if(active&&id===serial){busy=false;sync();status.textContent=e.message;}}
 };
 use.onclick=async()=>{
  if(!selection||busy||!active||reviewMaterialSet(selection.rows).reason)return;
  const id=++serial,current=()=>active&&id===serial,prior=selection;busy=true;sync();status.textContent='Decoding complete texture set…';
  try{const next=await prepareMaterialSet(prior.rows,prepare,{manifest:prior.manifest,current,progress:(i,n,file)=>{if(current())status.textContent='Preparing '+(i+1)+'/'+n+' · '+file+'…';}});if(!current())return;onSet(next,name.value.trim()||prior.name);close();}
  catch(e){if(current()){busy=false;sync();status.textContent=e.message+' Existing draft retained.';}}
 };
 q('[data-set-back]').onclick=()=>close();
 function open(){
  if(active)return;active=true;busy=false;selection=null;name.value='';input.value='';rows();sync();status.textContent='Choose maps or a ZIP to begin.';panel.hidden=false;dialog.classList.add('pbr-texture-set-open');onOpen?.();
 }
 function close(){
  if(!active)return;active=false;busy=false;++serial;selection=null;rows();input.value='';panel.hidden=true;dialog.classList.remove('pbr-texture-set-open');onClose?.();
 }
 const style=document.createElement('style');style.textContent=`
 #boxlabMaterialSlots [data-texture-set-open]{width:100%;margin:2px 0 4px;background:#356982}
 #boxlabMaterialSlots .texture-set-panel{display:grid;gap:6px}
 #boxlabMaterialSlots .texture-set-heading{display:flex;justify-content:space-between;align-items:center;gap:4px}
 #boxlabMaterialSlots .texture-set-panel small{color:#c3cedb;line-height:1.35;overflow-wrap:anywhere}
 #boxlabMaterialSlots .texture-set-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;align-items:center;background:#ffffff08;border-radius:7px;padding:5px;margin:4px 0}
 #boxlabMaterialSlots .texture-set-row strong{font-size:11px;overflow-wrap:anywhere}
 #boxlabMaterialSlots .texture-set-panel select,#boxlabMaterialSlots .texture-set-panel input:not([type=file]){width:100%;min-width:0;box-sizing:border-box;color:#eef1f7;background:#202a36;border:1px solid #ffffff30;border-radius:6px;font:inherit;min-height:36px;padding:5px}
 #boxlabMaterialSlots .texture-set-row select{grid-column:1/-1}
 #boxlabMaterialSlots [data-set-name-label]{display:grid;gap:3px}
 #boxlabMaterialSlots [data-set-status]{color:#c7dffa;overflow-wrap:anywhere}
 #boxlabMaterialSlots [data-set-use]{background:#265e83;position:sticky;bottom:-8px;z-index:1}
 #boxlabMaterialSlots.pbr-texture-set-open :is([data-material-library],[data-my-materials],[data-procedural-open],[data-smart-open],[data-texture-set-open],.pbr-preview,.pbr-placement,.pbr-maps,.pbr-caption,.pbr-actions,.pbr-zone-intro){display:none!important}
 #boxlabMaterialSlots:is(.pbr-library-open,.pbr-my-materials-open,.pbr-procedural-open,.pbr-smart-open,.pbr-zone-review) [data-texture-set-open]{display:none!important}
 `;
 document.head.append(style);dialog.append(panel);
 return {open,close,get active(){return active;}};
}
