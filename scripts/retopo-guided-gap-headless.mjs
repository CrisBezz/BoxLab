import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-guided-gap.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };
 await open(name,await sample.body());


 const snap=()=>page.evaluate(()=>({mesh:JSON.stringify(__boxlabBridgeState.mesh),ref:JSON.stringify(__boxlabObjectManager.getObject(1).mesh),steps:__boxlabHistory.undoStack.length}));
 await page.evaluate(()=>new Promise(resolve=>{
  let last='',stable=0;const frame=()=>{const c=__boxlabBridgeState.camera;const token=[...c.matrixWorld.elements,...c.projectionMatrix.elements].map(v=>v.toFixed(5)).join(',');stable=token===last?stable+1:0;last=token;stable>=5?resolve():requestAnimationFrame(frame);};requestAnimationFrame(frame);
 }));
 const coords=async points=>page.evaluate(points=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  return points.map(([x,y])=>{const v=mesh.vertices[0].clone().set(x,y,.24-.14*Math.abs(y)).project(camera);return {x:r.left+r.width*(v.x+1)/2,y:r.top+r.height*(1-v.y)/2};});
 },points);
 const [center,shift,outside,occupied]=await coords([[0,0],[.07,.045],[-1.3,0],[-.7,0]]);
 const session=await page.context().newCDPSession(page);
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 const initial=await snap();
 await page.locator('#retopoFillGap').tap();
 for(const p of [outside,occupied]){
  await contact('mousePressed',p);await contact('mouseReleased',p);
  assert.deepEqual(await snap(),initial);
  assert.equal(await page.locator('#retopoQuadGuide polygon').count(),0);
 }
 await contact('mousePressed',center);
 await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===4);
 const poly=await page.locator('#retopoQuadGuide').innerHTML();
 await contact('mouseMoved',shift);
 await page.waitForFunction(poly=>document.querySelector('#retopoQuadGuide').innerHTML!==poly,poly);
 assert.deepEqual(await snap(),initial);
 await page.keyboard.press('Escape');await contact('mouseReleased',shift);
 assert.deepEqual(await snap(),initial);assert.equal(await page.locator('#retopoQuadGuide polygon').count(),0);
 await contact('mousePressed',center);await contact('mouseMoved',shift);await contact('mouseReleased',shift);
 await page.waitForFunction(()=>!document.querySelector('#retopoApplyPatch').hidden);
 assert.equal(await page.locator('#retopoQuadGuide polygon').count(),4);assert.deepEqual(await snap(),initial);
 await page.locator('#retopoCancelPatch').tap();assert.deepEqual(await snap(),initial);
 await contact('mousePressed',center);await contact('mouseMoved',shift);await contact('mouseReleased',shift);
 await page.locator('#retopoApplyPatch').tap();
 const filled=await snap(),stats=await page.evaluate(()=>{
  const mesh=__boxlabBridgeState.mesh,v=mesh.vertices.at(-1);
  return {faces:mesh.faces,vertices:mesh.vertices.map(v=>v.toArray()),loose:mesh.looseVertices.size,edges:mesh.edges().every(e=>e.faces.length<=2),surfaceError:Math.abs(v.z-(.24-.14*Math.abs(v.y)))};
 });
 assert.equal(stats.faces.length,12);assert.equal(stats.vertices.length,17);assert(stats.faces.every(f=>f.length===4));assert.equal(stats.loose,0);assert(stats.edges);assert(stats.surfaceError<1e-8);
 assert.equal(filled.steps,initial.steps+1);assert.equal(filled.ref,initial.ref);assert.deepEqual(JSON.parse(filled.mesh).vertices.slice(0,16),JSON.parse(initial.mesh).vertices);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),filled);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await open('Filled-gap.boxlab',saved);assert.deepEqual(await snap(),{...filled,steps:0});assert.deepEqual(errors,[]);
 console.log('Real Pencil guided curved eight-sided gap, live projected four-quad preview, exact refusal/Escape/Cancel/Apply, unchanged rim/reference, Undo/Redo and File Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
