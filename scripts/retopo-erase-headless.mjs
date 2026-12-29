import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-practice-1330.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };
 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{
  const s=__boxlabBridgeState,ref=__boxlabObjectManager.getObject(1);
  return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,groups:s.mesh.faceGroups,
   ref:JSON.stringify(ref.mesh),steps:__boxlabHistory.undoStack.length,linked:__boxlabObjectManager.activeObject().retopoReferenceId};
 });
 const points=await page.evaluate(()=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  return [0,1].map(id=>{
   const p=mesh.faceCenter(id).project(camera);
   return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};
  });
 });
 const initial=await snap();assert.equal(initial.faces.length,6);
 await page.locator('#retopoErase').tap();assert.equal(await page.locator('#retopoErase').getAttribute('aria-pressed'),'true');
 const session=await page.context().newCDPSession(page);
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 // Real pen pointer events through Chromium input and a red preview before release.
 await contact('mousePressed',points[0]);
 await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===1);
 await contact('mouseMoved',points[1]);
 await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===2);
 assert.deepEqual(await snap(),initial);assert.match(await page.locator('#retopoQuadGuide svg').getAttribute('fill'),/#e95762/);
 // Escape cancels a real pen stroke before pointer release.
 await page.keyboard.press('Escape');await contact('mouseReleased',points[1]);
 assert.deepEqual(await snap(),initial);assert.equal(await page.locator('#retopoQuadGuide polygon').count(),0);
 assert.equal(await page.evaluate(()=>__boxlabRetopo.active),true,'Cancel keeps the Retopo session active');
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);await contact('mouseReleased',points[1]);
 const final=await snap();assert.equal(final.faces.length,4);assert.equal(final.verts.length,9);assert.equal(final.steps,initial.steps+1);
 assert.deepEqual(final.verts,initial.verts.slice(6));assert.deepEqual(final.faces,initial.faces.slice(2).map(f=>f.map(i=>i-6)));assert.equal(final.ref,initial.ref);assert.equal(final.linked,initial.linked);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),final);
 await page.locator('#retopoDone').tap();
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('Erased-retopo-practice.boxlab',saved);
 assert.deepEqual(await snap(),{...final,steps:0});assert.deepEqual(errors,[]);
 console.log('Actual Pencil Erase preview/cancel and two-face commit, exact Undo/Redo, unchanged curved reference, File Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
