import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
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
 const at=async id=>page.evaluate(i=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=mesh.vertices[i].clone().project(camera);
  return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};
 },id);
 const initial=await snap(),p=await at(10),q={x:p.x-5,y:p.y+3};assert.equal(initial.faces.length,6);
 const session=await page.context().newCDPSession(page);
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.7});
 const penTap=async p=>{await contact('mousePressed',p);await contact('mouseReleased',p);};
 const stroke=async(start,end)=>{await contact('mousePressed',start);await page.waitForTimeout(34);await contact('mouseMoved',end);await contact('mouseReleased',end);};
 const marker=page.locator('#retopoPinGuide [data-pin="10"]');
 await page.locator('#retopoPin').tap();assert.equal(await page.locator('#retopoPin').getAttribute('aria-pressed'),'true');
 await contact('mousePressed',p);await page.keyboard.press('Escape');await contact('mouseReleased',p);
 assert.equal(await marker.count(),0);assert.deepEqual(await snap(),initial);
 await penTap(p);await marker.waitFor();assert.deepEqual(await snap(),initial);assert.match(await page.locator('#retopoPin').textContent(),/Pin \(1\)/);
 for(const tool of ['Smooth','Relax','Vertex']){
  await page.locator('#retopo'+tool).tap();await stroke(p,q);
  assert.deepEqual(await snap(),initial,tool+' cannot move the pinned isolated junction');assert.equal(await marker.count(),1);
 }
 await page.locator('#retopoPin').tap();await penTap(p);assert.equal(await marker.count(),0);
 await penTap(p);assert.equal(await marker.count(),1);await page.locator('#retopoClearPins').tap();assert.equal(await marker.count(),0);
 await page.locator('#retopoSmooth').tap();await stroke(p,q);
 const moved=await snap();assert.notDeepEqual(moved.verts[10],initial.verts[10]);assert.equal(moved.steps,initial.steps+1);assert.deepEqual(moved.faces,initial.faces);assert.equal(moved.ref,initial.ref);
 await page.locator('#retopoPin').tap();await penTap(await at(10));assert.equal(await marker.count(),1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);assert.equal(await marker.count(),0,'Undo discards temporary index pins');
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),moved);assert.equal(await marker.count(),0);
 // Pins intentionally do not enter the saved project or survive Done.
 await page.locator('#retopoPin').tap();await penTap(await at(10));assert.equal(await marker.count(),1);
 await page.locator('#retopoDone').tap();assert.equal(await marker.count(),0);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('Pinned-retopo-practice.boxlab',saved);assert.deepEqual(await snap(),{...moved,steps:0});assert.equal(await marker.count(),0);
 assert.deepEqual(errors,[]);
 console.log('Actual Pencil pin/cancel/toggle/clear, pinned Smooth/Relax/Vertex exact, unpinned Smooth moves, Undo and File Save/Open discard temporary pins PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
