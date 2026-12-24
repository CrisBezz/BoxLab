// Device-local recovery only. The authoritative File owner supplies validated
// .boxlab bytes; no parallel scene format or persistent Undo history.
const MiB=1024*1024;
export const RECOVERY_LIMITS=Object.freeze({drafts:3,bytes:128*MiB,individual:96*MiB});
const DB_NAME='boxlab-project-recovery-v1',STORE='drafts';
const validRecord=r=>r&&typeof r.id==='string'&&Number.isSafeInteger(r.revision)&&r.revision>0&&r.blob instanceof Blob&&r.blob.size>0&&r.blob.size<=RECOVERY_LIMITS.individual;
export function checkDraftWrite(rows,record,expected){
 if(!validRecord(record))throw Error('Invalid recovery copy');
 const current=rows.find(r=>r.id===record.id);
 if((current?.revision??0)!==expected||record.revision!==expected+1)throw Error('Recovery copy changed in another tab');
 const others=rows.filter(r=>r.id!==record.id);
 if(others.length>=RECOVERY_LIMITS.drafts||others.reduce((sum,r)=>sum+(r.blob?.size||0),record.blob.size)>RECOVERY_LIMITS.bytes)throw Error('Recovery storage full; discard a copy or save to Files');
 return true;
}
export function openRecoveryStore(indexedDB){
 let promise;
 const open=()=>promise||=new Promise((resolve,reject)=>{
  if(!indexedDB){reject(Error('Local recovery unavailable'));return;}
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||Error('Recovery storage unavailable'));request.onblocked=()=>reject(Error('Recovery storage blocked'));
 });
 const transact=async(mode,run)=>{const db=await open();return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result,failure;
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||tx.error||Error('Recovery storage write failed'));
  const ready=store.getAll();ready.onsuccess=()=>{try{result=run(store,ready.result);}catch(error){failure=error;tx.abort();}};
 });};
 return {
  list:()=>transact('readonly',(_,rows)=>rows.filter(validRecord).sort((a,b)=>b.updated-a.updated)),
  write:(record,expected)=>transact('readwrite',(store,rows)=>{checkDraftWrite(rows,record,expected);store.put(record);return record;}),
  discard:(record)=>transact('readwrite',(store,rows)=>{if(rows.find(r=>r.id===record.id)?.revision!==record.revision)throw Error('Recovery copy changed in another tab');store.delete(record.id);return true;})
 };
}
const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
async function fingerprint(blob){
 const data=await blob.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',data);
 return [...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
const delay=1500;
export function installProjectRecovery({capture,restore,menu,summary,list,win=window}){
 if(globalThis.__boxlabProjectRecovery)return globalThis.__boxlabProjectRecovery;
 const doc=win.document,storage=openRecoveryStore(win.indexedDB),pointers=new Set();
 let id=newId(),revision=0,serial=0,handled=0,baseline=null,last=null,dirty=false,loaded=false,busy=false,timer=null,unavailable=false,pendingChoice=false,rows=[],suppress=false,engaged=false,checking=true,notice='Checking recovery storage…';
 const mark=doc.createElement('span');mark.id='projectUnsavedIndicator';mark.style.cssText='display:inline-block;font-size:10px;margin-left:4px;color:#ffbf72';summary?.append(mark);
 const region=doc.createElement('section');region.id='projectRecoverySection';region.className='file-menu-section';region.style.cssText='display:grid;gap:5px';
 const heading=doc.createElement('h2');heading.className='file-menu-heading';heading.textContent='Local recovery';
 const status=doc.createElement('small');status.className='panel-note';status.id='projectRecoveryStatus';status.setAttribute('role','status');
 const records=doc.createElement('div');records.id='projectRecoveryCopies';records.style.cssText='display:grid;gap:6px';
 const hint=doc.createElement('small');hint.className='panel-note';hint.textContent='Up to three local copies / 128 MB total. Browsers may clear them. Save a .boxlab in Files for a lasting backup. Recovery does not contain Undo history.';
 region.append(heading,status,records,hint);menu.insertBefore(region,menu.querySelector('#fileImportSection'));
 const unsafe=()=>pointers.size>0||doc.hidden||!!globalThis.__boxlabActiveGizmoDrag||!!globalThis.__boxlabToolSession?.isActive?.()||!!globalThis.__boxlabUVTools?.busy||!!globalThis.__boxlabUVWorkspace?.active||!!globalThis.__boxlabDirectBevel?.faceActive?.()||!!globalThis.__boxlabFaceValueViewportSession?.active?.()||!!globalThis.__boxlabEdgeViewportSession?.active?.()||!!globalThis.__boxlabVertexViewportSession?.active?.()||!!globalThis.__boxlabEdgeExtrudeViewportSession?.active?.()||!!globalThis.__boxlabFaceBridgeViewportSession?.active?.()||!!globalThis.__boxlabBevelViewportSession?.edgeActive?.()||!!globalThis.__boxlabSlideViewportSession?.active?.();
 const refreshStatus=()=>{mark.textContent=dirty||serial!==handled||pendingChoice?'•':'';
  mark.title=mark.textContent?'Project may have changes not saved to Files':'No detected changes since startup or opening Files';
  status.textContent=serial!==handled&&unsafe()?'Recovery waiting for the current tool or gesture to finish':notice;
 };
 function renderRows(){
  records.replaceChildren();for(const row of rows){
   const item=doc.createElement('div');item.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';
   const label=doc.createElement('small');label.style.gridColumn='1/-1';label.textContent=row.name+' · '+new Date(row.updated).toLocaleString()+' · '+Math.max(.01,row.blob.size/MiB).toFixed(2)+' MB';
   const load=doc.createElement('button'),discard=doc.createElement('button');load.type=discard.type='button';load.textContent='Restore';discard.textContent='Discard';
   load.addEventListener('click',async()=>{
    if(busy||unsafe()){notice='Finish the current tool before restoring';refreshStatus();return;}
    if(!win.confirm('Restore '+row.name+' from this device? This replaces the current scene and resets Undo history. Save the current project to Files first.'))return;
    busy=true;const generation=serial;try{
     const latest=(await storage.list()).find(r=>r.id===row.id);
     if(latest?.revision!==row.revision)throw Error('Recovery copy changed in another tab');
     if(unsafe())throw Error('Finish the current tool before restoring');
     const hash=await fingerprint(latest.blob);
     const restored=await restore(latest.blob,latest.name,()=>{if(unsafe()||generation!==serial)return false;suppress=true;return true;});if(!restored)throw Error('Recovery restore refused');
     id=latest.id;revision=latest.revision;loaded=true;dirty=true;last=hash;baseline=null;handled=serial;pendingChoice=false;
     notice='Recovery restored · save a .boxlab in Files for a lasting backup';
    }catch(error){notice=error.message||'Recovery restore failed';}finally{suppress=false;busy=false;refreshStatus();void refreshRows();}
   });
   discard.addEventListener('click',async()=>{
    if(busy||!win.confirm('Discard the local recovery copy of '+row.name+'? This will not delete any Files backup.'))return;
    busy=true;try{await storage.discard(row);if(row.id===id){id=newId();revision=0;last=null;handled=serial;}notice='Local recovery copy discarded';pendingChoice=rows.some(r=>r.id!==row.id);}catch(error){notice=error.message||'Recovery discard failed';}finally{busy=false;refreshStatus();void refreshRows();}
   });
   item.append(label,load,discard);records.append(item);
  }
 }
 async function refreshRows(){try{rows=await storage.list();renderRows();}catch(error){unavailable=true;notice='Local recovery unavailable · save to Files';refreshStatus();}}
 function schedule(){if(timer!==null)win.clearTimeout(timer);if(serial===handled||suppress||busy||unavailable)return;timer=win.setTimeout(()=>{timer=null;void flush();},delay);}
 function noteChange(){if(suppress||!engaged)return;const first=serial===handled;serial++;if(unsafe()){if(first)refreshStatus();queueMicrotask(()=>{if(!unsafe())schedule();});return;}schedule();if(first)refreshStatus();}
 async function flush(){
  if(suppress||busy||unavailable||serial===handled||unsafe())return;
  busy=true;const generation=serial,project=id,expected=revision;
  try{
   const snapshot=capture(),hash=await fingerprint(snapshot.blob);
   if(unsafe()||generation!==serial||project!==id)return;
   dirty=baseline!==hash;
   if(!dirty&&revision===0||hash===last){handled=generation;notice=revision?'Local recovery is current · save to Files for backup':'No recovery changes';return;}
   const record={id:project,revision:expected+1,name:snapshot.name,updated:Date.now(),blob:snapshot.blob};
   await storage.write(record,expected);
   if(project===id){revision=record.revision;last=hash;handled=generation;notice='Local recovery stored '+new Date(record.updated).toLocaleTimeString()+' · Save to Files for backup';}
   void refreshRows();
  }catch(error){if(project===id){dirty=true;handled=generation;notice='Recovery not stored: '+(error.message||'storage failed')+' · previous copy kept; save to Files';}}
  finally{busy=false;refreshStatus();schedule();}
 }
 async function projectOpened(blob){
  engaged=true;const generation=++serial;id=newId();revision=0;last=null;loaded=true;dirty=false;baseline=null;handled=generation;
  const project=id;notice='Opened from Files · changes will be recovered locally';
  try{const hash=await fingerprint(blob);if(id===project)baseline=hash;}catch{notice='Recovery fingerprint unavailable · save to Files';}
  refreshStatus();schedule();
 }
 function downloadRequested(){notice='Files download requested · check Files for the saved project';refreshStatus();}
 const api={blocksReload:()=>checking||loaded||dirty||serial!==handled||unsafe()||pendingChoice||busy,
  noteChange,projectOpened,downloadRequested,
  get dirty(){return dirty||serial!==handled;},
  get status(){return notice;},
  flush};
 globalThis.__boxlabProjectRecovery=api;
 // Startup render/selection normalisation is not an edit. Capture the settled
 // scene before the first actual interaction; never persist initialization.
 function beginInteraction(event){
  if(engaged||!event?.isTrusted)return;engaged=true;
  try{const project=id,initial=capture();busy=true;void fingerprint(initial.blob).then(hash=>{if(id===project){baseline=hash;last=hash;}}).catch(()=>{unavailable=true;notice='Local recovery fingerprint unavailable · save to Files';}).finally(()=>{busy=false;refreshStatus();schedule();});}
  catch{unavailable=true;notice='Local recovery unavailable · save to Files';}
 }
 win.addEventListener('pointerdown',event=>{beginInteraction(event);pointers.add(event.pointerId);},{capture:true,passive:true});
 win.addEventListener('keydown',beginInteraction,{capture:true});
 for(const name of ['pointerup','pointercancel'])win.addEventListener(name,event=>{pointers.delete(event.pointerId);schedule();},{capture:true,passive:true});
 win.addEventListener('blur',()=>{pointers.clear();schedule();});
 doc.addEventListener('visibilitychange',()=>{pointers.clear();if(!doc.hidden)schedule();});
 for(const name of ['boxlab-core-mesh-published','boxlab-tool-session-change'])win.addEventListener(name,noteChange);
 // Covers committed name/visibility/settings and quick-selection commands that
 // may not publish a new core mesh. No pointermove serialization.
 for(const name of ['click','change','keyup'])doc.addEventListener(name,event=>{beginInteraction(event);if(!region.contains(event.target)&&!event.target?.closest?.('#fileMenu'))noteChange();},true);
 if(typeof MutationObserver==='function'&&list)new MutationObserver(noteChange).observe(list,{childList:true,subtree:false});
 void refreshRows().then(()=>{checking=false;pendingChoice=rows.length>0;if(rows.length){notice='Recovery copies available · File → Local recovery';mark.textContent='•';}else if(!unavailable){notice='Local recovery ready';}refreshStatus();});
 return api;
}
