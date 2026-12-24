import fs from 'node:fs/promises';import {makeChristmasLantern} from './christmas-lantern-1466.mjs';import {readNomadProject} from '../src/nomad-export-core.js';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const original=JSON.parse((await makeChristmasLantern()).toString());
 // Three repeated bays; identical material resources, separate editable nodes.
 const nodes=original.nodes;
 const small=Buffer.from(JSON.stringify(original));
 original.nodes=Array.from({length:3},(_,bay)=>nodes.map(n=>({...n,name:n.name,translation:[n.translation[0]+bay*2,n.translation[1],n.translation[2]]}))).flat();
 original.scenes=[{nodes:original.nodes.map((_,i)=>i)}];
 const input=Buffer.from(JSON.stringify(original));
 async function run(sequential,reference,buffer=small,parts=19){
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
   await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs&&globalThis.__boxlabPerformance);
   await page.locator('#fileMenu > summary').tap();
   if(reference)await page.locator('[data-import-kind="reference"]').tap();
   // Compare to the actual former serial addMesh route, not a synthetic kernel.
   await page.evaluate(serial=>{
    const manager=__boxlabObjectManager,p=__boxlabPerformance,original=manager.addImportedMeshes;
    const stage=p.stage;
    let working=false,walks=0;
    p.stage=function(key,...args){if(working&&key==='inactive')walks++;return stage.call(this,key,...args);};
    manager.addImportedMeshes=function(entries){
     working=true;const start=performance.now();
     try{return serial?entries.map(({mesh,name,options})=>manager.addMesh(mesh,name,options)):original(entries);}
     finally{globalThis.__ingestStats={ms:performance.now()-start,walks};working=false;}
    };
   },sequential);
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
   await picker.setFiles({name:'Lantern Court.gltf',mimeType:'application/octet-stream',buffer});
   await page.locator('#nomImportResult').filter({hasText:new RegExp("GLTF imported.*"+parts+" objects")}).waitFor({state:'attached',timeout:90000});
   // Allow real viewport and outliner microtasks to finish before comparison.
   await page.waitForFunction(n=>document.querySelectorAll('.outliner-row[data-object-id]').length>=n,parts+1,{timeout:90000});
   const result=await page.evaluate(()=>({stats:__ingestStats,active:__boxlabObjectManager.activeId,mode:__boxlabSelectionBridge.mode(),selection:[...__boxlabObjectSelection.ids],rows:[...document.querySelectorAll('.outliner-row[data-object-id]')].map(n=>n.dataset.objectId),objects:__boxlabObjectManager.objects.map(o=>({id:o.id,name:o.name,kind:o.kind||'editable',locked:o.locked,visible:o.visible,settings:o.settings,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,faceGroups:o.mesh.faceGroups,glb:o.glbPassthrough}))}));
   if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
   const saved=await fs.readFile(await download.path());
   assert.deepEqual(errors,[]);
   return {result,saved};
  }finally{await page.close();}
 }
 for(const reference of [false,true]){
  const slow=await run(true,reference),fast=await run(false,reference);
  const {stats:a,...before}=slow.result,{stats:b,...after}=fast.result;
  assert.deepEqual(after,before);assert.deepEqual(fast.saved,slow.saved);
  assert.equal(after.objects.length,20);
  assert.equal(after.active,reference?1:20);
  assert(after.objects.slice(1).every(o=>o.locked===reference));
  assert(b.walks<a.walks/4,JSON.stringify({a,b}));
  console.log(JSON.stringify({kind:reference?'Reference':'Editable',parts:19,serial:a,batched:b,byteExactSave:true}));
 }
 // Test larger repeated assembly on the production path only; the old
 // 57-part serial path is deliberately not repeated on memory-limited CI.
 const larger=await run(false,false,input,57);
 assert.equal(larger.result.objects.length,58);assert.equal(larger.result.active,58);
 assert(larger.result.objects.slice(1).every(o=>!o.locked&&o.glb));
 console.log(JSON.stringify({kind:'Editable',parts:57,batched:larger.result.stats}));
 if(process.env.BOXLAB_COURT_OUTPUT)await fs.writeFile(process.env.BOXLAB_COURT_OUTPUT,input);
 console.log('1467 actual File assembly parity: 19-part exact scene/selection/GLB metadata and Save, 57-part larger File import, fewer inactive rebuilds PASS');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
