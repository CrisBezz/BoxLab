import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-reference-edges-1332.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };
 await open(name,await sample.body());

 const snap=()=>page.evaluate(()=>JSON.stringify({objects:__boxlabObjectManager.objects.map(o=>[o.id,o.mesh,o.settings]),undo:__boxlabHistory.undoStack.length}));
 const render=()=>page.evaluate(()=>{const line=__boxlabBridgeState.scene.getObjectByName('Retopo reference feature edges');const g=line?.parent.geometry;return {count:g?.getAttribute('position')?.count,index:g?.index?Array.from(g.index.array):null};});
 await page.evaluate(()=>new Promise(resolve=>{
  let last='',stable=0;const frame=()=>{const c=__boxlabBridgeState.camera;const token=[...c.matrixWorld.elements,...c.projectionMatrix.elements].map(v=>v.toFixed(5)).join(',');stable=token===last?stable+1:0;last=token;stable>=5?resolve():requestAnimationFrame(frame);};requestAnimationFrame(frame);
 }));
 const points=await page.evaluate(()=>{
  const {camera}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),mesh=__boxlabObjectManager.getObject(1).mesh;
  return [3,7].map(id=>{const p=mesh.faceCenter(id).project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};});
 });
 const exportMesh=()=>page.evaluate(async()=>Array.from(new Uint8Array((await __boxlabExportAs.buildGLB(__boxlabObjectManager.objects,false)).buffer)));
 const initial=await snap(),initialGLB=await exportMesh();const base=await render();assert.equal(base.count,54);assert.equal(base.index,null);
 const session=await page.context().newCDPSession(page);
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 const loop=await page.evaluate(()=>{
  const {camera}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),mesh=__boxlabObjectManager.getObject(1).mesh;
  const pts=mesh.faces.map((_,i)=>{const p=mesh.faceCenter(i).project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};});
  const p=pts[3],gap=Math.min(...pts.filter((_,i)=>i!==3).map(q=>Math.hypot(p.x-q.x,p.y-q.y))),d=Math.max(8,Math.min(24,gap/3));
  return [[-d,-d],[d,-d],[d,d],[-d,d],[-d,-d]].map(([x,y])=>({x:p.x+x,y:p.y+y}));
 });
 await page.locator('#retopoLassoReference').tap();
 const trace=async(close=true)=>{await contact('mousePressed',loop[0]);for(const p of loop.slice(1,close?5:4))await contact('mouseMoved',p);};
 await trace(false);await contact('mouseReleased',loop[3]);assert.deepEqual(await render(),base);
 await trace();await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===1);
 assert.equal(await snap(),initial);assert.deepEqual(await render(),base);
 await page.keyboard.press('Escape');await contact('mouseReleased',loop[0]);assert.deepEqual(await render(),base);
 await trace();await contact('mouseReleased',loop[0]);
 await page.waitForFunction(()=>document.querySelector('#retopoShowReference').textContent==='Show all (1)');
 const masked=await render();assert.equal(masked.index.length,48);assert(!masked.index.some(i=>i>=18&&i<24));
 assert.equal(await snap(),initial);assert.deepEqual(await exportMesh(),initialGLB);
 await page.locator('#retopoMirrorX').tap();assert.equal(await page.locator('#retopoMirrorX').getAttribute('aria-pressed'),'false');
 await page.locator('#retopoVertex').tap();await contact('mousePressed',points[0]);await contact('mouseReleased',points[0]);assert.equal(await snap(),initial);
 await page.locator('#retopoShowReference').tap();assert.deepEqual(await render(),base);assert.equal(await snap(),initial);
 await page.locator('#retopoHideReference').tap();await contact('mousePressed',points[0]);await contact('mouseReleased',points[0]);assert.equal((await render()).index.length,48);
 await page.locator('#retopoDone').tap();
 await page.locator('#retopoModeBtn').tap();await page.waitForFunction(()=>__boxlabRetopo.active);
 assert.deepEqual(await render(),base);assert.equal(await snap(),initial);
 await page.locator('#retopoHideReference').tap();await contact('mousePressed',points[0]);await contact('mouseReleased',points[0]);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await open('Unmodified-reference.boxlab',saved);assert.deepEqual(await render(),base);assert.equal(await snap(),initial);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const pickAfter=await page.evaluate(()=>{const {camera}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=__boxlabObjectManager.getObject(1).mesh.faceCenter(3).project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};});
 await page.locator('#retopoHideReference').tap();await contact('mousePressed',pickAfter);await contact('mouseReleased',pickAfter);assert.equal((await render()).index.length,48);
 const beforeView=await page.evaluate(()=>__boxlabBridgeState.camera.matrixWorld.elements.slice());
 const orbit=await page.evaluate(()=>{const c=document.querySelector('#viewport'),r=c.getBoundingClientRect();for(let y=r.top+100;y<r.bottom-150;y+=100)for(let x=r.left+100;x<r.right-150;x+=100)if(document.elementFromPoint(x,y)===c&&document.elementFromPoint(x+100,y+50)===c)return {x,y};throw Error('Viewport obstructed');});
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...orbit,id:1}]});
 for(let dx=20;dx<=100;dx+=20)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:orbit.x+dx,y:orbit.y+dx/2,id:1}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(500);
 assert.notDeepEqual(await page.evaluate(()=>__boxlabBridgeState.camera.matrixWorld.elements.slice()),beforeView);
 assert.equal((await render()).index.length,48);assert.equal(await snap(),initial);
 await page.locator('#retopoShowReference').tap();assert.deepEqual(await render(),base);assert.deepEqual(errors,[]);
 console.log('Real closed Pencil reference lasso, open-loop refusal, private preview, Escape, exact visible face mask, legacy stroke, untouched source and history, GLB, touch orbit, Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
