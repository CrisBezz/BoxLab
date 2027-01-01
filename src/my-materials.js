// Portable material snapshots, independent of any mesh or project storage.
// PNG bytes are stored directly, not base64-expanded. Local gallery is an
// optional bounded cache; a Files backup never depends on browser site data.
import {validateProceduralMetadata} from './procedural-material-recipe.js?v=0.36.18.1515';
import {materialPlacement,placed} from './material-placement.js?v=0.36.18.1507';
const MB=1024*1024,MAX=24*MB,LIB=48*MB,COUNT=24,HEADER=128*1024;
const MAGIC='BLMAT001',BUNDLE='BLMLB001',enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const slots=['color','normal','roughness','metalness','emissive','opacity','displacement'];
const limits={roughness:1,metalness:1,normal:2,emissive:1,opacity:1,displacement:1,displacementMid:1};
function nameOf(name){if(typeof name!=='string'||!name.trim()||name!==name.trim()||name.length>100||/[\x00-\x1f]/.test(name))throw Error('Choose a material name (1–100 characters).');return name;}
function thumbnailOf(value){if(value==null||value==='')return '';if(typeof value!=='string'||value.length>64*1024||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value))throw Error('Invalid material thumbnail.');return value;}
function valuesOf(values){if(!values||Object.keys(values).length!==7||Object.keys(limits).some(k=>!Number.isFinite(values[k])||values[k]<0||values[k]>limits[k]))throw Error('Invalid material factors.');return {...values};}
function frame(magic,meta,parts){
 const json=enc.encode(JSON.stringify(meta));if(json.length>HEADER)throw Error('Material metadata is too large.');
 const head=new Uint8Array(12);head.set(enc.encode(magic));new DataView(head.buffer).setUint32(8,json.length,true);
 return new Blob([head,json,...parts],{type:'application/octet-stream'});
}
async function readFrame(blob,magic,cap){
 if(!(blob instanceof Blob)||blob.size<13||blob.size>cap+HEADER+12)throw Error('Invalid or oversized material file.');
 const head=new Uint8Array(await blob.slice(0,12).arrayBuffer());if(dec.decode(head.subarray(0,8))!==magic)throw Error('Unrecognised material file type.');
 const n=new DataView(head.buffer).getUint32(8,true);if(n<2||n>HEADER||12+n>blob.size)throw Error('Invalid material metadata.');
 const meta=JSON.parse(dec.decode(await blob.slice(12,12+n).arrayBuffer()));if(!meta||typeof meta!=='object'||Array.isArray(meta))throw Error('Invalid material metadata.');
 return {meta,at:12+n};
}
export function encodeMaterialFile({name,draft,thumbnail=''}){
 name=nameOf(name);thumbnail=thumbnailOf(thumbnail);const values=valuesOf(draft.values),placement=materialPlacement(draft.placement);
 if(!draft.maps?.color||Object.keys(draft.maps).some(k=>!slots.includes(k)))throw Error('Material needs a base colour map.');
 const maps=[],parts=[];let bytes=0;
 for(const slot of slots){const m=draft.maps[slot];if(!m)continue;if(!(m.data instanceof Uint8Array)||m.data.length<45||m.data.length>16*MB||typeof m.name!=='string'||m.name.length>100)throw Error('Invalid material map.');bytes+=m.data.length;maps.push({slot,name:m.name,length:m.data.length});parts.push(m.data);}
 if(bytes>MAX)throw Error('Material exceeds 24 MiB.');
 const procedural=draft.procedural?validateProceduralMetadata(draft.procedural,draft.maps):null;
 return frame(MAGIC,{name,thumbnail,values,placement,maps,...(procedural?{procedural}:{})},parts);
}
export async function decodeMaterialFile(blob,prepare){
 const {meta,at}=await readFrame(blob,MAGIC,MAX);const name=nameOf(meta.name),thumbnail=thumbnailOf(meta.thumbnail),values=valuesOf(meta.values),placement=materialPlacement(meta.placement);
 if(!Array.isArray(meta.maps)||meta.maps.length<1||meta.maps.length>7)throw Error('Invalid map list.');
 let offset=at,total=0;const maps={};
 for(const item of meta.maps){
  if(!item||!slots.includes(item.slot)||maps[item.slot]||typeof item.name!=='string'||item.name.length>100||!Number.isSafeInteger(item.length)||item.length<45||item.length>16*MB||offset+item.length>blob.size)throw Error('Invalid material map bounds.');
  total+=item.length;if(total>MAX)throw Error('Material exceeds 24 MiB.');
  maps[item.slot]=await prepare(item.slot,new Uint8Array(await blob.slice(offset,offset+item.length).arrayBuffer()),item.name);offset+=item.length;
 }
 if(offset!==blob.size||!maps.color)throw Error('Material file is incomplete.');
 if(maps.roughness&&maps.metalness&&(maps.roughness.width!==maps.metalness.width||maps.roughness.height!==maps.metalness.height))throw Error('Roughness and metalness resolutions differ.');
 const procedural=meta.procedural===undefined?null:validateProceduralMetadata(meta.procedural,maps);
 return {name,thumbnail,draft:{maps,values,...(placed(placement)?{placement}:{}),...(procedural?{procedural}:{})}};
}
export function encodeMaterialBackup(records){
 if(records.length>COUNT||records.some(r=>!(r.blob instanceof Blob)||r.blob.size<13||r.blob.size>MAX+HEADER+12)||records.reduce((n,r)=>n+r.blob.size,0)>LIB)throw Error('Material library exceeds backup budget.');
 return frame(BUNDLE,{lengths:records.map(r=>r.blob.size)},records.map(r=>r.blob));
}
export async function decodeMaterialBackup(blob,prepare){
 const {meta,at}=await readFrame(blob,BUNDLE,LIB);if(!Array.isArray(meta.lengths)||meta.lengths.length>COUNT)throw Error('Invalid material library.');
 let offset=at,total=0;const entries=[],names=new Set();
 for(const length of meta.lengths){if(!Number.isSafeInteger(length)||length<13||offset+length>blob.size)throw Error('Invalid material backup bounds.');total+=length;if(total>LIB)throw Error('Material library exceeds 48 MiB.');const part=blob.slice(offset,offset+length),entry=await decodeMaterialFile(part,prepare);if(names.has(entry.name.toLowerCase()))throw Error('Duplicate material names in backup.');names.add(entry.name.toLowerCase());entries.push({entry,blob:part});offset+=length;}
 if(offset!==blob.size)throw Error('Material backup has unexpected trailing data.');return entries;
}
function storage(indexedDB){
 let opening;
 const open=()=>opening||=new Promise((resolve,reject)=>{if(!indexedDB){reject(Error('Local browser storage unavailable.'));return;}const r=indexedDB.open('boxlab-my-materials-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('materials',{keyPath:'id'});r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Material storage blocked by another tab.'));});
 const run=async(mode,fn)=>{const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('materials',mode),store=tx.objectStore('materials');let result,error;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Material storage unavailable.'));const r=store.getAll();r.onsuccess=()=>{try{const rows=r.result;if(rows.some(x=>!x||!(x.blob instanceof Blob)||x.blob.size>MAX+HEADER+12||typeof x.id!=='string'||nameOf(x.name)!==x.name||thumbnailOf(x.thumbnail)!==x.thumbnail))throw Error('Invalid local material records.');result=fn(store,rows);}catch(e){error=e;tx.abort();}};});};
 const record=({entry,blob})=>({id:crypto.randomUUID(),name:entry.name,thumbnail:entry.thumbnail,blob,updated:Date.now(),...(entry.draft.procedural?{procedural:true}:{})});
 const validate=rows=>{if(rows.length>COUNT||rows.reduce((n,r)=>n+r.blob.size,0)>LIB)throw Error('My Materials is full (24 materials / 48 MiB). Back up and remove entries.');if(new Set(rows.map(r=>r.name.toLowerCase())).size!==rows.length)throw Error('Material name already exists. Choose another name.');};
 return {list:()=>run('readonly',(_,rows)=>rows.sort((a,b)=>b.updated-a.updated)),add:entry=>run('readwrite',(s,rows)=>{const r=record(entry);validate([...rows,r]);s.add(r);}),remove:id=>run('readwrite',(s)=>s.delete(id)),restore:entries=>run('readwrite',(s)=>{const rows=entries.map(record);validate(rows);s.clear();for(const r of rows)s.add(r);})};
}
function download(name,blob,extension){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=(name.replace(/[^a-z0-9 _.-]/gi,'_').replace(/\.+$/,'')||'Material')+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
export function installMyMaterials({dialog,prepare,getDraft,thumbnail,onLoad,onOpen,onClose}){
 const panel=document.createElement('section');panel.className='my-materials-panel';panel.hidden=true;panel.innerHTML='<div class="my-material-heading"><strong>My Materials</strong><button type="button" data-mm-back>Back to slots</button></div><label>Material name<input data-mm-name maxlength="100" placeholder="Name material"></label><div class="my-material-actions"><button type="button" data-mm-save>Save to gallery</button><button type="button" data-mm-file>Save to Files</button><button type="button" data-mm-open>Load material file</button><button type="button" data-mm-backup>Backup library</button><button type="button" data-mm-restore>Restore library</button></div><input type="file" data-mm-input hidden><input type="file" data-mm-backup-input hidden><div data-mm-list></div><output data-mm-status role="status"></output><small>Device gallery is temporary site data. Portable backups retain recipes and maps. Use an editable recipe, then open Edit procedural recipe in PBR slots. Saved projects keep applied maps independently. 24 materials / 48 MiB.</small>';
 dialog.querySelector('.pbr-heading').after(panel);
 const q=s=>panel.querySelector(s),status=q('[data-mm-status]'),list=q('[data-mm-list]'),name=q('[data-mm-name]'),db=storage(globalThis.indexedDB);
 let visible=false,busy=false,generation=0,preview='';
 const current=token=>visible&&token===generation;
 function sync(){for(const b of panel.querySelectorAll('button'))if(!b.matches('[data-mm-back]'))b.disabled=busy;}
 async function refresh(token=generation){try{const rows=await db.list();if(!current(token))return;list.replaceChildren();for(const r of rows){
  const card=document.createElement('div');card.className='my-material-card';const thumb=document.createElement('img');thumb.alt='';if(r.thumbnail)thumb.src=r.thumbnail;const n=document.createElement('strong');n.textContent=r.name;if(r.procedural){const badge=document.createElement('small');badge.textContent='Editable recipe';badge.style.display='block';badge.style.color='#9ee4c8';n.append(badge);}card.append(thumb,n);
  for(const [label,fn] of [['Use',async()=>{const record=await decodeMaterialFile(r.blob,prepare);return record;}],['Files',async()=>{download(r.name,r.blob,'.boxlab-material');return 'Material backup download requested · check Files.';}],['Delete',async()=>{if(!confirm('Delete '+r.name+' from the local gallery? Files backups and projects are unaffected.'))return 'Delete cancelled.';await db.remove(r.id);return 'Local material deleted.';}]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>operate(fn,label==='Use');card.append(b);}list.append(card);
  }if(!rows.length)list.textContent='No saved materials yet.';sync();}catch(e){if(current(token)){list.textContent='Gallery unavailable. Portable Files still work.';status.textContent=e.message;}}}
 async function operate(fn,load=false){if(!visible||busy)return;const token=generation;busy=true;sync();status.textContent='Working…';try{const result=await fn();if(!current(token))return;if(load){onLoad(result);close();return;}status.textContent=result;await refresh(token);}catch(e){if(current(token))status.textContent=e.message||'Material operation failed.';}finally{if(current(token)){busy=false;sync();}}}
 function snapshot(){const state=getDraft();if(!state)throw Error('Material setup closed.');return {name:nameOf(name.value.trim()),draft:state.draft,thumbnail:preview};}
 q('[data-mm-save]').onclick=()=>operate(async()=>{const entry=snapshot(),blob=encodeMaterialFile(entry);await db.add({entry,blob});return 'Saved in My Materials. Back up to Files for safekeeping.';});
 q('[data-mm-file]').onclick=()=>{if(busy)return;try{const entry=snapshot();download(entry.name,encodeMaterialFile(entry),'.boxlab-material');status.textContent='Material download requested · check Files.';}catch(e){status.textContent=e.message;}};
 q('[data-mm-open]').onclick=()=>q('[data-mm-input]').click();q('[data-mm-input]').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file)operate(()=>decodeMaterialFile(file,prepare),true);};
 q('[data-mm-backup]').onclick=()=>operate(async()=>{const rows=await db.list();download('BoxLab My Materials',encodeMaterialBackup(rows),'.boxlab-materials');return 'Library backup download requested · check Files.';});
 q('[data-mm-restore]').onclick=()=>q('[data-mm-backup-input]').click();q('[data-mm-backup-input]').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file){const token=generation;operate(async()=>{const entries=await decodeMaterialBackup(file,prepare);if(!current(token))throw Error('Restore cancelled.');if((await db.list()).length&&!confirm('Replace local My Materials with this validated backup? Existing project and Files materials are unaffected.'))return 'Restore cancelled.';if(!current(token))throw Error('Restore cancelled.');await db.restore(entries);return 'Restored '+entries.length+' materials.';});}};
 function close(){if(!visible)return;generation++;visible=false;busy=false;panel.hidden=true;dialog.classList.remove('pbr-my-materials-open');onClose?.();}
 function open(){const state=getDraft();if(!state)return;generation++;visible=true;busy=false;name.value=state.name.slice(0,100);preview=thumbnail?.()||'';if(preview.length>64*1024)preview='';panel.hidden=false;dialog.classList.add('pbr-my-materials-open');onOpen?.();status.textContent='';sync();void refresh();}
 q('[data-mm-back]').onclick=close;
 const css=document.createElement('style');css.textContent='#boxlabMaterialSlots .my-material-heading{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:5px 0}#boxlabMaterialSlots .my-materials-panel input[type=text],#boxlabMaterialSlots [data-mm-name]{width:100%;box-sizing:border-box;min-height:34px;margin:3px 0;background:#222b38;color:#eef1f7;border:1px solid #ffffff30;border-radius:6px;padding:5px}#boxlabMaterialSlots .my-material-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin:4px 0}#boxlabMaterialSlots .my-material-card{display:grid;grid-template-columns:40px minmax(0,1fr) auto auto auto;align-items:center;gap:3px;padding:4px;border:1px solid #ffffff20;margin:4px 0;border-radius:6px}#boxlabMaterialSlots .my-material-card img{width:40px;height:40px;background:#26313e;border-radius:4px}#boxlabMaterialSlots .my-material-card strong{overflow-wrap:anywhere}#boxlabMaterialSlots .my-material-card button{padding-inline:4px;font-size:11px}#boxlabMaterialSlots [data-mm-status]{display:block;color:#c7dffa;margin:5px 0;overflow-wrap:anywhere}';document.head.append(css);
 return {open,close};
}
