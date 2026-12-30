// Main BoxLab workspace only. Never handle a frozen beta or another app.
// A release is usable only after all local/pinned CDN bytes match its manifest.
const base=new URL('../',self.location.href);
const scope=new URL('./',self.location.href);
const prefix='boxlab-offline-v1:'+base.pathname+':';
const control=prefix+'control';
const key=name=>new URL('__boxlab_offline__/'+name,base).href;
const rootURL=u=>u.origin===base.origin&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html');
const publicURL=u=>u.origin===base.origin&&[base.pathname,base.pathname+'index.html',base.pathname+'live.html'].includes(u.pathname);
const windowURL=u=>rootURL(u)||publicURL(u);
const editorURL=u=>rootURL(u)||u.origin===base.origin&&u.pathname.startsWith(scope.pathname+'src/');
const cdn='https://cdn.jsdelivr.net/npm/three@0.179.1/';
const versionOK=v=>typeof v==='string'&&/^\d+\.\d+\.\d+\.\d+$/.test(v);
const nonce=()=>crypto.randomUUID();
const read=async(name)=>{const cache=await caches.open(control);const item=await cache.match(key(name));return item?item.json():null;};
let activeMemo=null;
const write=async(name,value)=>{const cache=await caches.open(control);await cache.put(key(name),new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));if(name==='state')activeMemo=null;};
async function available(record,strict=false){
 if(!record?.name||!record.name.startsWith(prefix)||!versionOK(record.version)||!await caches.has(record.name))return null;
 const c=await caches.open(record.name);
 const seal=await c.match(key('seal'));
 if(!seal)return null;
 const data=await seal.json();
 return data.version===record.version&&data.count===record.count&&(!strict||(await c.keys()).length===record.count+1)?record:null;
}
const state=async()=>{const value=await read('state')||{};return {active:await available(value.active,true),ready:await available(value.ready,true)};};
const remote=async(rel)=>{const u=new URL(rel,base);u.searchParams.set('_boxlab_offline',nonce());const r=await fetch(u,{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error(rel+' returned '+r.status);return r.json();};
function assetURL(path){
 if(typeof path!=='string')throw Error('Invalid asset path');
 if(path.startsWith(cdn)){
  if(!/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.179\.1\/(build|examples\/jsm)\/[\w/.\-]+\.js$/.test(path))throw Error('Invalid vendor URL');
  return new URL(path);
 }
 if(!/^[\w.\-/]+$/.test(path)||path.split('/').some(p=>p==='..'||p==='.')||path.startsWith('/'))throw Error('Invalid local asset path');
 if(!/^(src\/|icons\/|evaluations\/uv-paint\/|index\.html$|version\.json$|manifest\.webmanifest$|icon\.svg$|[\w-]+\.css$)/.test(path))throw Error('Outside editor assets');
 return new URL(path,base);
}
const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
let preparing=null;
async function prepare(expected,port){
 const latest=await remote('version.json');
 const manifest=await remote('offline-manifest.json');
 if(!versionOK(latest.version)||manifest.protocol!==1||manifest.version!==latest.version||!Array.isArray(manifest.assets)||manifest.assets.length<1||manifest.assets.length>1000)throw Error('Release is publishing; try again once it is complete');
 if(expected&&expected!==manifest.version)throw Error('Newer build available; reopen online before preparing it');
 const found=new Set();let size=0;
 const records=manifest.assets.map(([path,digest,bytes])=>{
  const u=assetURL(path);if(found.has(u.href)||!/^([a-f0-9]{64})$/.test(digest)||!Number.isSafeInteger(bytes)||bytes<0||bytes>16*1024*1024)throw Error('Invalid release asset manifest');
  found.add(u.href);size+=bytes;return {u,digest,bytes};
 });
 if(size>32*1024*1024||!['index.html','version.json','src/templates/nomad-tube.nom'].every(p=>found.has(new URL(p,base).href)))throw Error('Incomplete or oversized editor manifest');
 const previous=await state();
 // Interrupted downloads leave no sealed manifest. Reclaim only those
 // incomplete staging caches; the previous verified generation stays intact.
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==control&&name!==previous.active?.name&&name!==previous.ready?.name){
  if(!await (await caches.open(name)).match(key('seal')))await caches.delete(name);
 }
 if(previous.active&&previous.ready?.version===manifest.version)return previous;
 const candidate={name:prefix+manifest.version+':'+nonce(),version:manifest.version,count:records.length};
 const cache=await caches.open(candidate.name);
 let cursor=0,done=0,failed;
 try{
  const fill=async()=>{
   while(!failed&&cursor<records.length){
    const {u,digest,bytes}=records[cursor++];
    try{
     const fetchURL=new URL(u);
     if(u.origin===base.origin)fetchURL.searchParams.set('_boxlab_offline',manifest.version+'-'+nonce());
     const response=await fetch(fetchURL,{cache:'no-store',mode:'cors',credentials:u.origin===base.origin?'same-origin':'omit'});
     if(!response.ok)throw Error(u.pathname+' returned '+response.status);
     const b=await response.clone().arrayBuffer();
     if(b.byteLength!==bytes||hex(await crypto.subtle.digest('SHA-256',b))!==digest)throw Error('Release file did not match: '+u.pathname);
     // Synthetic same-origin response preserves the requested module URL
     // (including its original loader pin), not the download nonce.
     const saved=u.origin===base.origin?new Response(b,{headers:{'Content-Type':response.headers.get('Content-Type')||'application/octet-stream'}}):response;
     await cache.put(u.href,saved);done++;
     if(done%20===0||done===records.length)port.postMessage({progress:done,total:records.length});
    }catch(e){failed=e;}
   }
  };
  await Promise.all(Array.from({length:12},fill));
  if(failed)throw failed;
  await cache.put(key('seal'),new Response(JSON.stringify(candidate)));
  if(!await available(candidate,true))throw Error('Offline cache could not be verified');
  // Single metadata write commits the entire candidate; previous cache stays
  // active until explicit navigation. First install can only use current shell.
  const next={active:previous.active||candidate,ready:candidate};
  await write('state',next);
  return next;
 }catch(error){await caches.delete(candidate.name);throw error;}
}
async function activateReady(source,version){
 const old=await state();
 if(old.ready?.version!==version)throw Error('That download is not ready');
 if(old.active?.name===old.ready.name)return old;
 // Do not switch shared resource generations under another open editor tab.
 const others=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.id!==source.id&&windowURL(new URL(c.url)));
 if(others.length)throw Error('Close other BoxLab editor tabs before switching builds');
 // Activation is tied to the ensuing top-level navigation, not the old
 // editor tab's message. Keep serving its original generation until it leaves.
 const token=nonce();
 await write('switch',{token,source:source.id,version,at:Date.now()});
 return {...old,switchToken:token};
}
self.addEventListener('message',event=>{
 const port=event.ports?.[0],source=event.source;
 if(!port||!source?.url||!windowURL(new URL(source.url)))return;
 event.waitUntil((async()=>{
  try{
   let value;
   if(event.data?.action==='status')value=await state();
   else if(event.data?.action==='migration-check'){
    if(preparing)throw Error('Wait for the download to finish');
    if(!publicURL(new URL(source.url)))throw Error('Restore the public link from the online editor');
    const others=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.id!==source.id&&windowURL(new URL(c.url)));
    if(others.length)throw Error('Close other BoxLab editor tabs before restoring the public link');
    const raw=await read('state'),verified=await state();
    if(raw?.active&&!verified.active||raw?.ready&&!verified.ready)throw Error('Previous offline copy cannot be verified; it has not been removed');
    value=verified;
   }
   else if(event.data?.action==='prepare'){
    if(preparing)throw Error('A download is already running');
    preparing=prepare(event.data.expected||null,port);
    try{value=await preparing;}finally{preparing=null;}
   }else if(event.data?.action==='activate'){
    if(preparing)throw Error('Wait for the download to finish');
    value=await activateReady(source,event.data.version);
   }else throw Error('Unknown offline action');
   port.postMessage({ok:true,...value});
  }catch(e){port.postMessage({ok:false,error:String(e?.message||e)});}
 })());
});
async function route(event){
 const request=event.request,url=new URL(request.url);
 if(request.mode==='navigate'&&url.pathname===scope.pathname+'live.html')return Response.redirect(new URL('live.html',base).href,302);
 if(request.mode==='navigate'&&rootURL(url)&&url.searchParams.has('_reload')&&!url.searchParams.has('offline-release'))return Response.redirect(base.href,302);
 let record=await (activeMemo??=(async()=>available((await read('state'))?.active))());
 if(request.mode==='navigate'&&rootURL(url)&&url.searchParams.has('offline-switch')){
  const pending=await read('switch'),old=await state();
  const others=pending?(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.id!==pending.source&&windowURL(new URL(c.url))):[];
  if(pending&&pending.token===url.searchParams.get('offline-switch')&&Date.now()-pending.at<120000&&!others.length&&old.ready?.version===pending.version){
   await write('state',{active:old.ready,ready:old.ready});record=old.ready;
   const keep=new Set([control,old.active?.name,old.ready.name]);
   for(const name of await caches.keys())if(name.startsWith(prefix)&&!keep.has(name))await caches.delete(name);
  }
  url.searchParams.delete('offline-switch');
  if(record)url.searchParams.set('offline-release',record.version);
  return Response.redirect(url.href,302);
 }
 if(request.mode==='navigate'&&rootURL(url)){
  // A browser can evict local site data. Never strand an online editor on a
  // partially evicted cache; it is no longer an offline-ready release.
  record=await available(record,true);
  if(!record){activeMemo=null;return Response.redirect(base.href,302);}
 }
 if(!record)return fetch(request);
 const cache=await caches.open(record.name);
 if(request.mode==='navigate'&&rootURL(url)){
  if(url.searchParams.get('offline-release')!==record.version){
   url.searchParams.set('offline-release',record.version);
   return Response.redirect(url.href,302);
  }
  const shell=await cache.match(new URL('index.html',base).href);return shell?new Response(await shell.arrayBuffer(),{headers:shell.headers}):Response.error();
 }
 // Non-editor windows, especially beta builds, always use their normal network.
 // Dedicated workers use the same active release; switching is blocked while
 // any other main editor window is open.
 const client=event.clientId?await self.clients.get(event.clientId):null;
 if(client&&!editorURL(new URL(client.url)))return fetch(request);
 // Public editor clients are outside this dedicated scope; workers from
 // older sealed editors can lack an offline-release query and still need
 // their generation's checked assets.

 const isLocal=url.origin===base.origin&&url.pathname.startsWith(scope.pathname);
 if(isLocal)url.pathname=base.pathname+url.pathname.slice(scope.pathname.length);
 if(isLocal&&url.pathname===base.pathname+'version.json'){
  try{const response=await fetch(url,{cache:'no-store'});if(response.ok)return response;}catch{}
  return (await cache.match(new URL('version.json',base).href))||Response.error();
 }
 if(!isLocal&&!url.href.startsWith(cdn))return fetch(request);
 if(isLocal&&!(url.pathname.startsWith(base.pathname+'src/')||url.pathname.startsWith(base.pathname+'icons/')||url.pathname.startsWith(base.pathname+'evaluations/uv-paint/')||/\.(css|webmanifest|svg)$/.test(url.pathname)))return fetch(request);
 // Cache pin queries are aliases inside this checksum-verified release only.
 if(isLocal)url.search='';
 const hit=await cache.match(url.href,{ignoreVary:true});
 return hit&&isLocal?new Response(await hit.arrayBuffer(),{headers:hit.headers}):hit||new Response('Not included in the prepared BoxLab release',{status:503});
}
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET')return;
 if(event.request.mode==='navigate'&&!rootURL(u)&&u.pathname!==scope.pathname+'live.html')return;
 if(u.origin!==base.origin&&!u.href.startsWith(cdn))return;
 event.respondWith(route(event));
});
// No clients.claim or automatic skipWaiting: never take over a running editor.
