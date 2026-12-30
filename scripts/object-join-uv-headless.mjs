import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {EditableMesh} from '../src/mesh.js';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';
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
 const fixture=await page.evaluate(()=>{
  const m=__boxlabObjectManager.activeObject().mesh,vertices=m.vertices.map(v=>v.toArray()),faces=m.faces;
  const objects=[1,2,3,4].map((id,i)=>({id,name:'Piece '+id,visible:true,locked:false,kind:'editable',settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true},origin:null,groupId:null,sourceId:null,instanceMatrix:null,booleanRecipe:null,curveProfile:null,mesh:{vertices:vertices.map(v=>[v[0]+i*2.5,v[1],v[2]]),faces,creases:[],faceGroups:faces.map(()=> 'Group '+id),looseEdges:[],looseVertices:[]}}));
  return {format:'boxlab',version:1,activeId:1,selected:[1],multi:false,groups:{names:[],collapsed:[]},objects};
 });
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const open=async(data,count=4)=>{await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Join parts.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(data))});await page.waitForFunction(n=>__boxlabObjectManager.objects.length===n,count);if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 fixture.objects=fixture.objects.map(o=>{const m=new EditableMesh(o.mesh.vertices,o.mesh.faces,new Map(),o.mesh.faceGroups);return {glbResource:{version:3,payload:createNativeUVCandidate(m,'box')},...o};});
 await open(fixture);
 const show=async()=>{if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();if(!await page.locator('#objectsDrawer').evaluate(n=>n.open))await page.locator('#objectsDrawer > summary').tap();};
 const snapshot=()=>page.evaluate(()=>{const h=__boxlabObjectHistory.capture();return {id:h.activeId,selected:h.selected,multi:h.multi,objects:h.objects.map(o=>({id:o.id,name:o.name,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,groups:o.mesh.faceGroups,settings:o.settings,uv:o.glbPassthrough})),undo:__boxlabHistory.undoStack.length};});
 await show();await page.locator('#outlinerMultiSelectBtn').tap();await page.waitForFunction(()=>__boxlabObjectSelection.multi);
 // Multi retains active object as primary; choose two more visible objects.
 for(const id of [2,3]){
  const target=page.locator(`#outlinerList [data-object-id="${id}"] .outliner-name`);
  await target.tap();await page.waitForFunction(id=>__boxlabObjectSelection.ids.has(id),id);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 }
 const before=await snapshot();assert.deepEqual(before.selected.slice().sort(),[1,2,3]);assert.equal(before.id,1);
 const join=page.locator('#outlinerJoinBtn');await join.waitFor();assert.equal(await join.textContent(),'Join 3 meshes');
 // Refusal must not create history or alter model; selected live modifier mismatch.
 await page.evaluate(()=>{__boxlabObjectManager.objects.find(o=>o.id===3).settings.subd=true;});
 const blocked=await snapshot();await join.tap();assert.deepEqual(await snapshot(),blocked);
 await page.evaluate(()=>{__boxlabObjectManager.objects.find(o=>o.id===3).settings.subd=false;});
 await join.tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 const after=await snapshot();assert.equal(after.id,1);assert.deepEqual(after.selected,[1]);assert.equal(after.multi,false);assert.equal(after.undo,before.undo+1);
 assert.equal(after.objects[0].verts.length,24);assert.equal(after.objects[0].faces.length,18);assert.equal(after.objects[0].uv.uvCorners.length,18);
 assert.deepEqual(after.objects[0].verts,before.objects.slice(0,3).flatMap(o=>o.verts));
 assert.deepEqual(after.objects[0].faces,before.objects.slice(0,3).flatMap((o,i)=>o.faces.map(f=>f.map(x=>x+i*8))));
 assert.deepEqual(after.objects[0].groups,before.objects.slice(0,3).flatMap(o=>o.groups));assert.deepEqual(after.objects[1],before.objects[3]);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);
 const undone=await snapshot();assert.deepEqual({...undone,undo:before.undo},before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 const redone=await snapshot();assert.deepEqual({...redone,undo:after.undo},after);
 await menu();const pending=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();const saved=JSON.parse(await fs.readFile(await (await pending).path()));
 assert.equal(saved.objects.length,2);assert.equal(saved.objects[0].mesh.faces.length,18);assert.deepEqual(saved.objects[0].mesh.vertices,after.objects[0].verts);
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabObjectHistory&&globalThis.__boxlabObjectManager);await open(saved,2);
 const reopened=await snapshot();assert.deepEqual(reopened.objects,after.objects);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const download=async button=>{await menu();console.log('Downloading',button);const [f]=await Promise.all([page.waitForEvent('download').catch(async e=>{console.log('Export state',await page.locator('#fileMenu').innerText(),await page.locator('#selectionStatus').textContent(),errors);throw e;}),page.locator(button).tap()]);const b=await fs.readFile(await f.path());if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();return b;};
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn'),decoded=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));
 assert(decoded.json.meshes.every(m=>m.primitives.every(p=>p.attributes.TEXCOORD_0!=null)));
 const nom=readNomadProject(await download('#exportShareBtn'));assert(nom.json.meshes.every(m=>m.faces_uv));
 assert.deepEqual(errors,[]);console.log('PASS visible Objects Multi Join 3 shells with active primary, atomic modifier refusal, exact coordinates/groups, Undo/Redo and native Save');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
