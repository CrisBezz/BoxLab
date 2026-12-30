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
const offlineRoot=new URL('../',import.meta.url);
const filePanel=document.querySelector('#fileMenu .top-file-content');
const running=()=>String(globalThis.__boxlabLoadedShellVersion||document.querySelector('#appVersion')?.dataset?.releaseVersion||'');
const liveEntry=new URL('live.html',offlineRoot);
const livePage=new URL(location.href).pathname===liveEntry.pathname;
if(filePanel&&'serviceWorker' in navigator&&livePage){
 // An old worker may not recognise this entry as an editor message client.
 // Don't send it status commands or overwrite its downloaded generation.
 const section=document.createElement('section');section.className='file-menu-section';
 section.innerHTML='<h2 class="file-menu-heading">Live online</h2><small class="panel-note">Always uses the online editor. Your downloaded offline copy is separate.</small><button type="button" data-open-offline-workspace>Open offline workspace</button>';
 filePanel.append(section);section.querySelector('[data-open-offline-workspace]').addEventListener('click',()=>{
  if(!window.confirm('Open the offline workspace? Save your current scene to Files first.'))return;
  const url=new URL('index.html',offlineRoot);url.searchParams.set('offline-release','prepared');location.assign(url.href);
 });
}else if(filePanel&&'serviceWorker' in navigator){
 const section=document.createElement('section');
 section.className='file-menu-section';
 section.innerHTML='<h2 class="file-menu-heading">Offline workspace</h2><small class="panel-note" role="status" data-offline-note>Prepare a complete copy before going offline.</small><button type="button" data-offline-prepare>Prepare offline</button><button type="button" data-offline-open hidden>Open downloaded build</button><button type="button" data-offline-live hidden>Open live online</button>';
 filePanel.append(section);
 const note=section.querySelector('[data-offline-note]'),prepareButton=section.querySelector('[data-offline-prepare]'),openButton=section.querySelector('[data-offline-open]');
 const liveButton=section.querySelector('[data-offline-live]');
 liveButton.hidden=!new URL(location.href).searchParams.has('offline-release');
 liveButton.addEventListener('click',()=>{if(!navigator.onLine){note.textContent='Connect to the internet first.';return;}if(!window.confirm('Open the live online release? Save your current scene to Files first. Your downloaded offline copy will stay available.'))return;const url=new URL(liveEntry);url.searchParams.set('_reload',String(Date.now()));location.assign(url.href);});
 let registration=null,receipt=null,busy=false;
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
   registration=await navigator.serviceWorker.getRegistration(offlineRoot.href);
   if(registration?.active)display(await ask('status'));
  }catch(error){note.textContent='Offline status unavailable · '+error.message;}
 }
 prepareButton.addEventListener('click',async()=>{
  if(busy)return;busy=true;prepareButton.disabled=openButton.disabled=true;
  note.textContent='Checking release…';
  try{
   registration=await navigator.serviceWorker.register(new URL('offline-sw.js',offlineRoot),{scope:offlineRoot.pathname});
   if(!registration.active)registration=await navigator.serviceWorker.ready;
   const current=await ask('status');
   display(await ask('prepare',{expected:current.active?null:running()}));
  }catch(error){try{if(registration?.active)display(await ask('status'));}catch{}note.textContent='Download not completed · '+error.message+'. Previous ready copy, if any, is unchanged.';}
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
