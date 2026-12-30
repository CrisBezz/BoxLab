import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:process.env.RETOPO_SMALL?1024:1366,height:process.env.RETOPO_SMALL?768:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-transition5-practice.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };

 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{const s=__boxlabBridgeState;return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,groups:s.mesh.faceGroups,ref:JSON.stringify(__boxlabObjectManager.getObject(1).mesh),steps:__boxlabHistory.undoStack.length,linked:__boxlabObjectManager.activeObject().retopoReferenceId};});
 const session=await page.context().newCDPSession(page);
 if(process.env.RETOPO_SMALL){
  const pair=(dy)=>[{x:760,y:210+dy,id:1},{x:805,y:210+dy,id:2}];
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pair(0)});
  for(let dy=30;dy<=210;dy+=30)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pair(dy)});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(800);
 }
 const points=await page.evaluate(()=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  const project=(a,b)=>{const p=mesh.vertices[a].clone().lerp(mesh.vertices[b],.5).project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};};
  return [project(2,3),project(6,7),project(5,6)];
 });
 const initial=await snap();assert.equal(initial.faces.length,6);
 await page.locator('#retopoTransition5').tap();
 // The expanded inspector can overlap this central fixture; use the real Focus model control.
 await page.locator('#retopoFocusTools').tap();
 assert(await page.evaluate(pts=>pts.every(p=>document.elementFromPoint(p.x,p.y)?.id==='viewport'),points),'all three Pencil targets must be visible in the viewport');
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[2]);await contact('mouseReleased',points[2]);assert.deepEqual(await snap(),initial);
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);
 await page.waitForFunction(()=>document.querySelectorAll('#retopoQuadGuide polygon').length===7);
 assert.deepEqual(await snap(),initial);
 await page.keyboard.press('Escape');await contact('mouseReleased',points[1]);assert.deepEqual(await snap(),initial);
 const length=Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y);
 const dx=(points[1].x-points[0].x)/length,dy=(points[1].y-points[0].y)/length;
 const near={x:points[0].x+dx*22,y:points[0].y+dy*22},far={x:points[1].x-dx*13,y:points[1].y-dy*13};
 assert(await page.evaluate(pts=>pts.every(p=>document.elementFromPoint(p.x,p.y)?.id==='viewport'),[near,far]));
 await contact('mousePressed',near);await contact('mouseMoved',far);await contact('mouseReleased',far);
 const final=await snap();assert.equal(final.faces.length,13);assert.deepEqual(final.verts.slice(0,16),initial.verts);assert.equal(final.verts.length,20);assert(final.faces.every(f=>f.length===4));assert.equal(final.steps,initial.steps+1);
 assert.equal(final.ref,initial.ref);assert.equal(final.linked,initial.linked);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),final);
 await page.locator('#retopoDone').tap();
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('transition-retopo-practice.boxlab',saved);
 assert.deepEqual(await snap(),{...final,steps:0});assert.deepEqual(errors,[]);
 console.log('Actual Pencil Bridge 1:5 preview/cancel, exact native shared endpoints, one history, unchanged curved reference and Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
