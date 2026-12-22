// Debug simulator only: exercise real UI owners, on a fresh WebKit data store.
// The native bridge writes files instead of presenting the system sheets in this test.
void (async()=>{
 const check=(v,m)=>{if(!v)throw Error(m);};
 const wait=async(fn,label)=>{
  for(let i=0;i<200;i++){const value=fn();if(value)return value;await new Promise(r=>setTimeout(r,100));}
  throw Error('Timed out '+label);
 };
 const click=sel=>{const node=document.querySelector(sel);check(node,'Missing '+sel);node.click();};
 try{
  await wait(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&document.querySelector('#projectSaveBasicBtn')&&document.querySelector('#exportShareBtn'),'boot');
  check(isSecureContext&&crypto.subtle,'Secure context or Web Crypto missing');
  await wait(()=>document.querySelector('#appVersion')?.textContent.includes('1461'),'installed build stamp');
  const manager=__boxlabObjectManager, initial=manager.objects.length;
  check(manager.activeObject().mesh.faces.length===6,'Expected initial cube');
  click('#projectSaveBasicBtn');
  await wait(()=>document.querySelector('#projectAuditResult')?.textContent.startsWith('.boxlab saved'),'Native project save');
  // Add a real text mesh; this fetches the font from local app assets on demand.
  click('#outlinerAddBtn');
  await wait(()=>document.querySelector('[data-primitive="text"]'),'Add gallery');
  click('[data-primitive="text"]');
  await wait(()=>{const a=document.querySelector('[data-add-action="apply"]');return a&&!a.disabled;},'Text font and mesh preview');
  click('[data-add-action="apply"]');
  await wait(()=>manager.objects.length===initial+1,'Text creation');
  const raw=await webkit.messageHandlers.boxlabDocument.postMessage({action:'smokeReadProject'});
  const bytes=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));
  const input=document.querySelector('#projectOpenBasicInput'),transfer=new DataTransfer();
  transfer.items.add(new File([bytes],'Smoke.boxlab',{type:'application/octet-stream'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  await wait(()=>document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab'),'Native project reopen');
  check(manager.objects.length===1&&manager.activeObject().mesh.faces.length===6,'Reopened cube geometry');
  // Load the real UV worker and its bundled WASM lazily; cancel without editing.
  click('#selectionModes [data-mode="object"]');click('#uvModeBtn');
  await wait(()=>document.querySelector('[data-autouv="preview"]'),'UV menu');
  click('[data-autouv="preview"]');
  await wait(()=>{const a=document.querySelector('[data-autouv="apply"]');return a&&!a.hidden;},'UV worker preview');
  click('[data-autouv="cancel"]');click('#meshHealthClose');
  document.querySelector('#exportFileName').value='BoxLab Smoke';
  click('#exportGeometry [data-export-geometry="base"]');
  click('#exportShareBtn');
  await wait(()=>!document.querySelector('#exportShareBtn').disabled,'NOM completion');
  check(document.querySelector('#selectionStatus')?.textContent.includes('1 object • 6 faces'),'NOM result: '+document.querySelector('#selectionStatus')?.textContent);
  click('#exportFormat [data-export-format="glb"]');click('#exportGeometry [data-export-geometry="base"]');click('#exportAsBtn');
  await wait(()=>!document.querySelector('#exportAsBtn').disabled&&document.querySelector('#selectionStatus')?.textContent.includes('GLB verified'),'GLB export');
  check(performance.getEntriesByType('resource').every(e=>e.name.startsWith(location.origin)||e.name.startsWith('blob:')||e.name.startsWith('data:')),'External resource found');
  globalThis.__boxlabSmokeResult='SMOKE PASS: offline assets, Text, UV worker, project save/open, NOM and GLB';
 }catch(e){globalThis.__boxlabSmokeResult='SMOKE FAIL: '+e.message;}
})();
