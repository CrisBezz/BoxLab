// Device-local gallery; the payload is the exact existing portable component file.
// Writes have a cross-tab revision guard and one atomic budget check. No auto eviction.
const MB=1024*1024;
export const COMPONENT_GALLERY_LIMITS=Object.freeze({entries:24,bytes:48*MB,individual:32*MB,thumbnail:64*1024});
const DB='boxlab-component-gallery-v1',STORE='components',L=COMPONENT_GALLERY_LIMITS;
export const validGalleryName=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=100&&!/[\x00-\x1f]/.test(n);
const validRecord=r=>r&&typeof r.id==='string'&&r.id.length>0&&Number.isSafeInteger(r.revision)&&r.revision>0&&validGalleryName(r.name)&&Number.isFinite(r.updated)&&r.blob instanceof Blob&&r.blob.size>0&&r.blob.size<=L.individual&&Number.isInteger(r.parts)&&r.parts>=1&&r.parts<=128&&(!r.thumbnail||typeof r.thumbnail==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(r.thumbnail)&&r.thumbnail.length<=L.thumbnail);
const size=r=>r.blob.size+(r.thumbnail?.length||0);
export function checkGalleryWrite(rows,record,expectedRevision){
 if(!validRecord(record)||!rows.every(validRecord))throw Error('Invalid component gallery record.');
 const current=rows.find(r=>r.id===record.id),others=rows.filter(r=>r.id!==record.id);
 if((current?.revision??0)!==expectedRevision||record.revision!==expectedRevision+1)throw Error('Component changed in another tab; reopen the gallery.');
 if(others.some(r=>r.name.toLowerCase()===record.name.toLowerCase()))throw Error('A component with that name already exists. Choose a different name.');
 if(others.length>=L.entries||others.reduce((n,r)=>n+size(r),size(record))>L.bytes)throw Error('Component gallery is full. Back up and delete a component, or save to Files.');
 return true;
}
export function openComponentGallery(indexedDB){
 let pending;
 const open=()=>pending||=new Promise((resolve,reject)=>{
  if(!indexedDB){reject(Error('Local component storage unavailable.'));return;}
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();pending=null;};resolve(db);};
  request.onerror=()=>reject(request.error||Error('Local component storage unavailable.'));
  request.onblocked=()=>reject(Error('Component storage blocked by another tab.'));
 });
 const transact=async(mode,run)=>{const db=await open();return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result,failure;
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||tx.error||Error('Component storage transaction failed.'));
  const request=store.getAll();request.onsuccess=()=>{try{if(!request.result.every(validRecord))throw Error('Invalid local component data.');result=run(store,request.result);}catch(e){failure=e;tx.abort();}};
 });};
 return {
  list:()=>transact('readonly',(_,rows)=>rows.sort((a,b)=>b.updated-a.updated)),
  write:(record,expectedRevision)=>transact('readwrite',(store,rows)=>{checkGalleryWrite(rows,record,expectedRevision);store.put(record);return record;}),
  remove:record=>transact('readwrite',(store,rows)=>{if(rows.find(r=>r.id===record.id)?.revision!==record.revision)throw Error('Component changed in another tab; reopen the gallery.');store.delete(record.id);return true;})
 };
}
