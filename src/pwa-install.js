const button = document.querySelector('#installAppBtn');
const status = document.querySelector('#selectionStatus');
let installPrompt = null;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  if (button) button.textContent = 'Install BoxLab';
});

button?.addEventListener('click', async () => {
  if (installPrompt) {
    await installPrompt.prompt();
    installPrompt = null;
    return;
  }
  if (status) status.textContent = 'Safari: Share → Add to Home Screen for a full workspace';
});

// Offline installation is explicit: a Home Screen icon alone is not a cache.
const moduleRoot=new URL('../',import.meta.url);
const offlineRoot=moduleRoot.pathname.endsWith('/offline/')?moduleRoot:new URL('offline/',moduleRoot);
const publicRoot=new URL('../',offlineRoot);
const filePanel=document.querySelector('#fileMenu .top-file-content');
const running=()=>String(globalThis.__boxlabLoadedShellVersion||document.querySelector('#appVersion')?.dataset?.releaseVersion||'');
if(filePanel&&'serviceWorker' in navigator){
 const section=document.createElement('section');
 section.className='file-menu-section';
 section.innerHTML='<h2 class="file-menu-heading">Offline workspace</h2><small class="panel-note" role="status" data-offline-note>Prepare a complete copy before going offline.</small><button type="button" data-offline-prepare>Prepare offline</button><button type="button" data-offline-open hidden>Open downloaded build</button><button type="button" data-offline-live hidden>Open live online</button><button type="button" data-offline-migrate hidden>Restore original online link</button>';
 filePanel.append(section);
 const note=section.querySelector('[data-offline-note]'),prepareButton=section.querySelector('[data-offline-prepare]'),openButton=section.querySelector('[data-offline-open]');
 const liveButton=section.querySelector('[data-offline-live]');
 liveButton.hidden=!new URL(location.href).searchParams.has('offline-release');
 liveButton.addEventListener('click',()=>{if(!navigator.onLine){note.textContent='Connect to the internet first.';return;}if(!window.confirm('Open the live online release? Save your current scene to Files first. Your downloaded offline copy will stay available.'))return;const url=new URL(publicRoot);url.searchParams.set('_reload',String(Date.now()));location.assign(url.href);});
 let registration=null,receipt=null,busy=false,legacy=null;
 const migrate=section.querySelector('[data-offline-migrate]');
 async function scopedRegistration(){
  const existing=await navigator.serviceWorker.getRegistration(offlineRoot.href);
  if(existing?.scope===offlineRoot.href&&existing.active)return existing;
  const reg=await navigator.serviceWorker.register(new URL('offline-sw.js',offlineRoot),{scope:offlineRoot.pathname});
  const deadline=Date.now()+20000;while(!reg.active&&Date.now()<deadline)await new Promise(r=>setTimeout(r,100));
  if(!reg.active)throw Error('Offline service is not ready');return reg;
 }
 async function ask(action,details={}){
  const worker=registration?.active;
  if(!worker)throw Error('Offline service is not ready');
  return new Promise((resolve,reject)=>{
   const channel=new MessageChannel();
   const timer=setTimeout(()=>{channel.port1.close();reject(Error('Download paused or timed out; retry online'));},240000);
   channel.port1.onmessage=e=>{
    const m=e.data;
    if(m?.progress){note.textContent='Downloading '+m.progress+' / '+m.total+' assets…';return;}
    clearTimeout(timer);channel.port1.close();
    if(m?.ok)resolve(m);else reject(Error(m?.error||'Offline request failed'));
   };
   worker.postMessage({action,...details},[channel.port2]);
  });
 }
 function display(value){
  receipt=value;
  const active=value?.active,ready=value?.ready;
  openButton.hidden=!ready;
  openButton.textContent=ready&&ready.version!==running()?'Open downloaded '+ready.version.split('.').pop():'Reopen offline copy';
  const latest=globalThis.__boxlabReleaseVersion?.latest;
  const newer=latest&&ready&&latest!==ready.version;
  prepareButton.textContent=newer?'Download build '+latest.split('.').pop():ready?'Check / download update':'Prepare offline';
  if(ready&&ready.version!==active?.version)note.textContent='New build downloaded · current offline release retained until you switch.';
  else if(active)note.textContent='Offline ready · build '+active.version.split('.').pop()+'. '+(new URL(location.href).searchParams.get('offline-release')===active.version?'This editor is using the prepared copy.':'Reopen the downloaded copy before going offline.');
  else note.textContent='Prepare a complete copy before going offline.';
 }
 async function refresh(){
  if(busy)return;
  try{
   legacy=await navigator.serviceWorker.getRegistration(publicRoot.href);
   migrate.hidden=legacy?.scope!==publicRoot.href;
   prepareButton.hidden=!migrate.hidden;openButton.disabled=!migrate.hidden;
   registration=await navigator.serviceWorker.getRegistration(offlineRoot.href);
   if(registration?.scope===offlineRoot.href&&registration.active)display(await ask('status'));
   else if(!migrate.hidden)note.textContent='Older offline worker detected · restore the original online link first.';
  }catch(error){note.textContent='Offline status unavailable · '+error.message;}
 }
 migrate.addEventListener('click',async()=>{
  if(busy||!navigator.onLine)return;
  if(!window.confirm('Save your current scene to Files and close other BoxLab tabs first. Restore the original online address? Your downloaded copy and recovery remain saved.'))return;
  busy=true;migrate.disabled=true;
  try{
   registration=await scopedRegistration();
   await ask('migration-check');
   const old=await navigator.serviceWorker.getRegistration(publicRoot.href);
   if(old?.scope===publicRoot.href&&!await old.unregister())throw Error('Could not retire the older worker');
   location.assign(publicRoot.href);
  }catch(error){note.textContent=error.message;busy=false;migrate.disabled=false;}
 });
 prepareButton.addEventListener('click',async()=>{
  if(busy)return;busy=true;prepareButton.disabled=openButton.disabled=true;
  note.textContent='Checking release…';
  try{
   if(legacy?.scope===publicRoot.href)throw Error('Restore the original online link first');
   registration=await scopedRegistration();
   const current=await ask('status');
   display(await ask('prepare',{expected:current.active?null:running()}));
  }catch(error){try{if(registration?.scope===offlineRoot.href&&registration.active)display(await ask('status'));}catch{}note.textContent='Download not completed · '+error.message+'. Previous ready copy, if any, is unchanged.';}
  finally{busy=false;prepareButton.disabled=openButton.disabled=false;}
 });
 openButton.addEventListener('click',async()=>{
  if(busy||!receipt?.ready)return;
  // Even without a positive recovery indicator, users explicitly control
  // reloading their editor. Safari download initiation is not a saved file.
  if(!window.confirm('Reopen BoxLab using the downloaded build? Save your current scene to Files first. Local recovery is not a permanent backup.'))return;
  busy=true;prepareButton.disabled=openButton.disabled=true;
  try{
   const state=await ask('activate',{version:receipt.ready.version});
   const url=new URL('index.html',offlineRoot);
   url.searchParams.set('build',receipt.ready.version);
   if(state.switchToken)url.searchParams.set('offline-switch',state.switchToken);
   else url.searchParams.set('offline-release',receipt.ready.version);
   location.assign(url.href);
  }catch(error){note.textContent=error.message;busy=false;prepareButton.disabled=openButton.disabled=false;}
 });
 window.addEventListener('pageshow',refresh);
 document.querySelector('#fileMenu')?.addEventListener('toggle',refresh);
 refresh();
}
