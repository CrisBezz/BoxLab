import fs from 'node:fs/promises';import {parseNomadMeshes} from '../src/nomad-import-core.js';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-transition-practice.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };

 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{const s=__boxlabBridgeState;return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,groups:s.mesh.faceGroups,ref:JSON.stringify(__boxlabObjectManager.getObject(1).mesh),steps:__boxlabHistory.undoStack.length,linked:__boxlabObjectManager.activeObject().retopoReferenceId};});
 const session=await page.context().newCDPSession(page);
 const tool=page.locator('#retopoTransition');await tool.tap();
 const panel=page.locator('#retopoSession'),expanded=await panel.boundingBox();
 const focus=page.locator('#retopoFocusTools');await focus.tap();
 const reduced=await panel.boundingBox();
 assert(reduced.height<expanded.height*.7,JSON.stringify({expanded,reduced}));
 assert(await tool.isVisible());assert(await page.locator('#retopoDone').isVisible());assert(await page.locator('#retopoWeld').isHidden());
 await focus.tap();assert(await page.locator('#retopoWeld').isVisible());await focus.tap();
 // This fixture is now reachable without extra panning at 1024 × 768.
 const points=await page.evaluate(()=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  const project=(a,b)=>{const p=mesh.vertices[a].clone().lerp(mesh.vertices[b],.5).project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};};
  return [project(2,3),project(5,6),project(4,5)];
 });
 const initial=await snap();assert.equal(initial.faces.length,4);
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[2]);await contact('mouseReleased',points[2]);assert.deepEqual(await snap(),initial);
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);
 await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===4);
 assert.deepEqual(await snap(),initial);
 await page.keyboard.press('Escape');await contact('mouseReleased',points[1]);assert.deepEqual(await snap(),initial);
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);await contact('mouseReleased',points[1]);
 const final=await snap();assert.equal(final.faces.length,8);assert.deepEqual(final.verts.slice(0,12),initial.verts);assert.equal(final.verts.length,14);assert(final.faces.every(f=>f.length===4));assert.equal(final.steps,initial.steps+1);
 assert.equal(final.ref,initial.ref);assert.equal(final.linked,initial.linked);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),final);
 await page.locator('#retopoDone').tap();
 assert(await panel.isHidden());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('transition-retopo-practice.boxlab',saved);
 assert.deepEqual(await snap(),{...final,steps:0});
 assert.equal(await page.locator('#retopoFocusTools').getAttribute('aria-expanded'),'true');
 await page.locator('#retopoDone').tap();
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('[data-autouv="preview"]').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,{},{timeout:60000});
 await page.locator('[data-autouv="apply"]').tap();
 const mapped=await page.evaluate(()=>{const m=__boxlabObjectManager,o=m.activeObject();m.saveActive();return {faces:o.mesh.faces,uv:o.glbPassthrough?.uvCorners,verts:o.mesh.vertices.map(v=>v.toArray()),reference:JSON.stringify(m.getObject(1).mesh)}});
 assert.deepEqual(mapped.faces,final.faces);assert.deepEqual(mapped.verts,final.verts);assert.equal(mapped.reference,final.ref);assert.equal(mapped.uv.length,final.faces.length);
 await page.locator('#meshHealthClose').tap();
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const menu=page.locator('#fileMenu');
 if(!await menu.evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const [glb]=await Promise.all([page.waitForEvent('download'),page.locator('#exportAsBtn').tap()]).catch(async e=>{throw new Error(await page.locator('#selectionStatus').textContent()+' '+await page.locator('#exportDestinationNote').textContent(),{cause:e})});
 const glbBytes=await fs.readFile(await glb.path());assert.equal(glbBytes.toString('ascii',0,4),'glTF');
 // The same active editable patch can export directly via the Native File action.
 if(!await menu.evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const [nom]=await Promise.all([page.waitForEvent('download'),page.locator('#exportShareBtn').tap()]);
 const nomBytes=await fs.readFile(await nom.path());
 const rows=parseNomadMeshes(nomBytes).meshes;
 assert.equal(rows.length,1);assert(rows[0].mesh.faces.length===final.faces.length);assert(rows[0].cornerUVs?.length===final.faces.length);
 assert.deepEqual(errors,[]);

 console.log('Retopo focus tools compact viewport, actual Pencil transition, Cancel/Undo/Redo, native Save/Open, UV and GLB/NOM PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
