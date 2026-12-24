import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const select=async(name,buffer)=>{
  await openMenu();
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
  await picker.setFiles({name,mimeType:'application/octet-stream',buffer});
 };
 const snapshot=()=>page.evaluate(()=>__boxlabObjectManager.objects.map(o=>({id:o.id,name:o.name,kind:o.kind||'editable',locked:o.locked,vertices:o.mesh.vertices.map(v=>[v.x,v.y,v.z]),faces:o.mesh.faces,groups:o.mesh.faceGroups})));
 const note=page.locator('#nomImportResult'),cancel=page.locator('#cancelMeshImport');
 const waitNote=async(pattern)=>{await openMenu();await note.filter({hasText:pattern}).waitFor({timeout:15000}).catch(async e=>{console.error('receipt',await note.textContent(),await snapshot());throw e;});};
 const slow=async(name)=>page.evaluate(n=>{globalThis.__delayFile=n;},name);
 const waitDelayed=async()=>page.waitForFunction(()=>!!globalThis.__releaseFile);
 const release=async()=>{await page.evaluate(()=>{const fn=__releaseFile;__releaseFile=null;fn();});};
 // Delay the actual read at the File input entry point. Releasing after
 // cancellation represents an already queued, non-abortable completion.
 await page.evaluate(()=>{
  for(const key of ['readAsText','readAsArrayBuffer']){
   const original=FileReader.prototype[key];
   FileReader.prototype[key]=function(file,...args){
    if(file.name!==globalThis.__delayFile)return original.call(this,file,...args);
    globalThis.__releaseFile=()=>original.call(this,file,...args);
   };
  }
  const original=Blob.prototype.arrayBuffer;
  Blob.prototype.arrayBuffer=function(){
   if(this.name!==globalThis.__delayFile)return original.call(this);
   return new Promise((resolve,reject)=>{globalThis.__releaseFile=()=>original.call(this).then(resolve,reject);});
  };
  const text=Blob.prototype.text;
  Blob.prototype.text=function(){
   if(this.name!==globalThis.__delayFile)return text.call(this);
   return new Promise((resolve,reject)=>{globalThis.__releaseFile=()=>text.call(this).then(resolve,reject);});
  };
 });
 const obj=Buffer.from('o Two panels\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nv 2 0 0\nv 2 1 0\ng Left\nf 1 2 3 4\ng Right\nf 2 5 6 3\n'.replaceAll('\\n','\n'));
 const gltf=await fs.readFile(path.join(root,'tests/fixtures/twin-pads-1369.gltf'));
 const nom=await fs.readFile(path.join(root,'tests/fixtures/nomad-layer-notice-1400.nom'));
 const original=await snapshot();await openMenu();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const project=await fs.readFile(await download.path());
 // The File request's Editable choice is latched, preserving the existing OBJ group metadata.
 await page.locator('[data-import-kind="editable"]').tap();
 await page.locator('label:has(#splitImportGroups)').tap();
 await slow('Slow split.obj');await select('Slow split.obj',obj);await waitDelayed();
 await waitNote(/Importing Slow split.obj.*editable/);assert(await cancel.isVisible());
 await openMenu();await page.locator('[data-import-kind="reference"]').tap();
 await page.locator('label:has(#splitImportGroups)').tap();await release();
 await waitNote(/OBJ imported.*1 object.*editable/);
 const split=(await snapshot()).slice(original.length);
 assert.equal(split.length,1);assert(split.every(o=>o.kind==="editable"&&!o.locked&&o.faces.length===2));assert.deepEqual(split[0].groups,["Left","Right"]);
 assert(!await cancel.isVisible());
 // Read GLTF while changing both the requested kind and the source-scale
 // toggle. Preserve the initial locked reference and actual 120 mm span.
 await openMenu();await page.locator('label:has(#keepImportScale)').tap();
 await slow('Slow reference.gltf');await select('Slow reference.gltf',gltf);await waitDelayed();
 await openMenu();
 await page.locator('[data-import-kind="editable"]').tap();await page.locator('label:has(#keepImportScale)').tap();
 await release();await waitNote(/GLTF imported.*2 objects.*locked reference/);
 const refs=(await snapshot()).slice(-2);assert(refs.every(o=>o.kind==='reference'&&o.locked));
 const x=refs.flatMap(o=>o.vertices.map(v=>v[0]));assert(Math.abs(Math.max(...x)-Math.min(...x)-.12)<1e-6);
 // Mixed-material GLTF uses the Split choice made at File selection, not
 // the toggle's new value when the delayed loader runs.
 const mixed=await fs.readFile(path.join(root,'tests/fixtures/mixed-default-finish-1398.gltf'));
 const mixedCount=(await snapshot()).length;
 await slow('Mixed material.gltf');await select('Mixed material.gltf',mixed);await waitDelayed();await openMenu();
 await page.locator('label:has(#splitImportGroups)').tap();await release();await waitNote(/GLTF imported.*1 object.*editable/);
 assert.equal((await snapshot()).length,mixedCount+1);
 const slots=await page.evaluate(()=>__boxlabObjectManager.objects.at(-1).glbPassthrough.faceMaterialIndices);
 assert.deepEqual([...new Set(slots)],[0,1]);
 await page.locator('label:has(#splitImportGroups)').tap();

 // Supersede an old read: success and old delayed failure must not overwrite
 // the latest receipt or the scene. Use invalid OBJ data to exercise errors.
 await slow('Old broken.obj');await select('Old broken.obj',Buffer.from('invalid'));await waitDelayed();
 await select('Newest.obj',obj);await waitNote(/OBJ imported.*1 object/);
 const newest=await snapshot(),receipt=await note.textContent();await release();
 await page.waitForTimeout(400);assert.deepEqual(await snapshot(),newest);assert.equal(await note.textContent(),receipt);
 // Actual explicit cancellation remains effective even after a read arrives.
 await slow('Cancelled.nom');await select('Cancelled.nom',nom);await waitDelayed();await openMenu();await cancel.tap();
 await waitNote(/Import cancelled/);assert(!await cancel.isVisible());
 await release();await page.waitForTimeout(400);assert.deepEqual(await snapshot(),newest);
 // Actual native Open replaces the scene, invalidating a late NOM result.
 await slow('After project.nom');await select('After project.nom',nom);await waitDelayed();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Original.boxlab',mimeType:'application/octet-stream',buffer:project});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab'));
 await waitNote(/Import cancelled.*project changed/);await release();await page.waitForTimeout(400);
 assert.deepEqual(await snapshot(),original);
 // Delayed GLTF parse completion (not just FileReader) also cannot add into
 // the next project. Delay the real loader's parse callback after decoding.
 await page.evaluate(async()=>{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const original=GLTFLoader.prototype.parse;
  GLTFLoader.prototype.parse=function(data,path,onLoad,onError){
   return original.call(this,data,path,gltf=>{globalThis.__releaseFile=()=>onLoad(gltf);},onError);
  };
 });
 await slow('');await select('Delayed decode.gltf',gltf);await waitDelayed();await openMenu();await cancel.tap();await release();
 await waitNote(/Import cancelled/);await page.waitForTimeout(400);assert.deepEqual(await snapshot(),original);
 // A genuine new NOM request still works after cancellations.
 await select('Fresh.nom',nom);await waitNote(/NOM imported.*saved shape imported/);
 assert.equal((await snapshot()).length,original.length+1);
 // Two actual native Open selections: the obsolete reader may not show a
 // confirmation or replace the newer, differently named project.
 await openMenu();const [freshDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const freshProject=await fs.readFile(await freshDownload.path()),fresh=await snapshot();
 await slow('Old.boxlab');await page.locator('#projectOpenBasicInput').setInputFiles({name:'Old.boxlab',mimeType:'application/octet-stream',buffer:project});await waitDelayed();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'New.boxlab',mimeType:'application/octet-stream',buffer:freshProject});
 await page.waitForFunction(()=>document.querySelector('#exportFileName').value==='New');
 await release();await page.waitForTimeout(400);
 assert.deepEqual(await snapshot(),fresh);assert.equal(await page.locator('#exportFileName').inputValue(),'New');
 assert.deepEqual(errors,[]);console.log('1466 actual File delayed OBJ/GLTF/NOM: immutable settings, newest request, cancellation, project replacement, late decode and fresh NOM PASS');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
