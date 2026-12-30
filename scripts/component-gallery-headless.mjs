import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1100,height:800},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabToolSession);

 await page.locator('#selectionModes [data-mode="object"]').tap();
 // Use actual File Open for a four-piece fixture, each with distinct placement, names and facegroups.
 const fixture=await page.evaluate(async()=>{
  const m=__boxlabObjectManager.activeObject().mesh,vertices=m.vertices.map(v=>v.toArray()),faces=m.faces;
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1474');
  const objects=[1,2,3,4].map((id,i)=>{
   const mesh=m.clone();for(const v of mesh.vertices)v.x+=i*2.5;
   mesh.faceGroups=faces.map(()=> 'Group '+id);const o={id,name:'Piece '+id,visible:true,locked:false,kind:'editable',settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true},origin:null,groupId:null,mesh};
   if(id===2)o.glbPassthrough={source:'boxlab',version:1,uvTopologySignature:__boxlabExportAs.topologySignature(mesh),uvCorners:faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])};
   return o;
  });
  return encodeBoxlabScene({activeId:1,selected:[1],multi:false,groups:{names:[],collapsed:[]},objects});
 });
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const open=async(data,count=4)=>{await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Join parts.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(data))});await page.waitForFunction(n=>__boxlabObjectManager.objects.length===n,count);if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await open(fixture);
 const show=async()=>{if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();if(!await page.locator('#objectsDrawer').evaluate(n=>n.open))await page.locator('#objectsDrawer > summary').tap();};
 const snapshot=()=>page.evaluate(()=>{const h=__boxlabObjectHistory.capture();return {id:h.activeId,selected:h.selected,multi:h.multi,objects:h.objects.map(o=>({id:o.id,name:o.name,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,groups:o.mesh.faceGroups,settings:o.settings,uv:o.glbPassthrough??null})),undo:__boxlabHistory.undoStack.length};});
 await show();await page.locator('#outlinerMultiSelectBtn').tap();await page.waitForFunction(()=>__boxlabObjectSelection.multi);
 // Multi retains active object as primary; choose two more visible objects.
 for(const id of [2,3]){
  const target=page.locator(`#outlinerList [data-object-id="${id}"] .outliner-name`);
  await target.tap();await page.waitForFunction(id=>__boxlabObjectSelection.ids.has(id),id);
  // Simulate the observed deferred left Active Tools open after Multi selection.
  // The real independent right browser must remain open, not be reopened by the test.
  if(id===2)await page.evaluate(async()=>{
   const left=document.querySelector('#editDrawer');
   left.open=false;await new Promise(r=>setTimeout(r,40));left.open=true;
   await new Promise(r=>setTimeout(r,40));
  });
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await page.locator('#objectsDrawer').evaluate(n=>n.open),true);
  assert.equal(await page.locator('#objectBrowserPanel').isVisible(),true);
 }
 const before=await snapshot();assert.deepEqual(before.selected.slice().sort(),[1,2,3]);assert.equal(before.id,1);

 await menu();
 await page.locator('#componentLibraryName').fill('Three-part Assembly');
 await page.locator('#componentGallery > summary').tap();
 await page.locator('#componentGallerySave').tap();
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.includes('Saved Three-part Assembly'));
 const gallery=page.locator('#componentGalleryRows');
 const card=gallery.locator('[data-component-id]');
 await card.waitFor();assert.equal(await card.locator('img').count(),1);
 assert.deepEqual(await snapshot(),before);
 await page.locator('#componentGallerySave').tap();
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.includes('already exists'));
 assert.equal(await card.count(),1);assert.deepEqual(await snapshot(),before);
 await card.getByRole('textbox').fill('My three parts');
 await card.getByRole('button',{name:'Rename',exact:true}).tap();
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.includes('Renamed to My three parts'));
 await page.waitForFunction(()=>document.querySelector('#componentGalleryRows input')?.value==='My three parts');
 const pending=page.waitForEvent('download');await card.getByRole('button',{name:'Back up to Files'}).tap();
 const download=await pending;assert.equal(download.suggestedFilename(),'My three parts.boxlab-component');
 const bytes=await fs.readFile(await download.path());const data=JSON.parse(bytes);
 assert.equal(data.name,'My three parts');assert.equal(data.scene.objects.length,3);
 await card.getByRole('button',{name:'Add',exact:true}).tap();
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===7);
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.startsWith('Added '));
 const added=await snapshot();
 assert.deepEqual(added.objects.slice(0,4),before.objects);assert.equal(added.undo,before.undo+1);
 for(let i=0;i<3;i++){assert.deepEqual(added.objects[4+i].verts,before.objects[i].verts);assert.deepEqual(added.objects[4+i].groups,before.objects[i].groups);assert.notEqual(added.objects[4+i].id,before.objects[i].id);assert.deepEqual(added.objects[4+i].uv,before.objects[i].uv);}
 await page.locator('#fileMenu > summary').tap();
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);assert.deepEqual(await snapshot(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===7);assert.deepEqual(await snapshot(),added);
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabObjectHistory&&globalThis.__boxlabObjectManager);await menu();await page.locator('#componentGallery > summary').tap();
 await card.waitFor();assert.equal(await card.getByRole('textbox').inputValue(),'My three parts');
 const reloadSnapshot=await snapshot();
 await card.getByRole('button',{name:'Delete',exact:true}).tap();
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.includes('Local component deleted'));
 await gallery.getByText('No local components yet.').waitFor();assert.deepEqual(await snapshot(),reloadSnapshot);
 await page.locator('#componentGalleryFile').setInputFiles({name:download.suggestedFilename(),mimeType:'application/octet-stream',buffer:bytes});
 await card.waitFor();assert.equal(await card.getByRole('textbox').inputValue(),'My three parts');
 const bad=JSON.parse(bytes);bad.scene.objects[0].mesh.faces[0][0]=999999;
 await page.locator('#componentGalleryFile').setInputFiles({name:'bad.boxlab-component',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(bad))});
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.startsWith('Gallery refused'));
 assert.equal(await card.count(),1);assert.deepEqual(await snapshot(),reloadSnapshot);
 // Force a real transaction write failure and ensure the previous record survives.
 await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='components'){IDBObjectStore.prototype.put=put;throw new DOMException('Simulated quota failure','QuotaExceededError');}return put.apply(this,args);};});
 await card.getByRole('textbox').fill('Quota test');
 await card.getByRole('button',{name:'Rename',exact:true}).tap();
 await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.includes('Simulated quota failure'));
 await page.waitForFunction(()=>document.querySelector('#componentGalleryRows input')?.value==='My three parts');
 assert.deepEqual(await snapshot(),reloadSnapshot);
 assert.deepEqual(errors,[]);console.log('PASS local gallery real geometry thumbnail, named save, duplicate refusal, rename, portable backup, add/Undo/Redo, reload persistence, delete, import, invalid refusal and atomic quota failure');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
