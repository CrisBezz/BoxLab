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
  return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,ref:ref.mesh.vertices.map(v=>v.toArray()),
   steps:__boxlabHistory.undoStack.length,linked:__boxlabObjectManager.activeObject().retopoReferenceId};
 });
 const coords=async points=>page.evaluate(points=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  return points.map(([x,y])=>{
   const v=mesh.vertices[0].clone().set(x,y,.24-.14*Math.abs(y)).project(camera);
   return {x:r.left+r.width*(v.x+1)/2,y:r.top+r.height*(1-v.y)/2};
  });
 },points);
 const pen=(type,p)=>page.evaluate(({type,p})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{
  bubbles:true,cancelable:true,pointerType:'pen',pointerId:36,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,
  pressure:type==='pointerup'?0:.7,clientX:p.x,clientY:p.y
 })),{type,p});
 const outline=await coords([[-1.45,-.15],[-1.45,.35],[-.45,.35],[-.45,-.15]]);
 const draw=async points=>{
  await pen('pointerdown',points[0]);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/7));
   for(let j=1;j<=n;j++)if(i<points.length-1||j<n)await pen('pointermove',{x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n});
  }
  await pen('pointerup',points.at(-1));
 };
 const initial=await snap();assert.equal(initial.linked,1);assert.equal(initial.faces.length,6);
 await page.locator('#retopoPreview').tap();
 await draw(outline);
 assert.deepEqual(await snap(),initial);
 assert.equal(await page.locator('#retopoQuadGuide polygon').count(),2,'two-cell preview, not one long quad');
 await page.locator('#retopoCancelPatch').tap();
 assert.deepEqual(await snap(),initial);
 await draw([...outline].reverse());
 await page.locator('#retopoApplyPatch').tap();
 const filled=await snap();
 assert.equal(filled.faces.length,8);assert.equal(filled.verts.length,18);assert.equal(filled.steps,initial.steps+1);
 assert.deepEqual(filled.verts.slice(0,15),initial.verts);assert.deepEqual(filled.ref,initial.ref);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),filled);
 await page.locator('#retopoSmooth').tap();
 const dab=await coords([[1.02,.14],[.94,.10],[.9,.065]]);
 await pen('pointerdown',dab[0]);await page.waitForTimeout(35);await pen('pointermove',dab[1]);
 await pen('pointercancel',dab[1]);assert.deepEqual(await snap(),filled);
 await pen('pointerdown',dab[0]);await page.waitForTimeout(35);await pen('pointermove',dab[1]);
 await page.waitForTimeout(35);await pen('pointermove',dab[2]);await pen('pointerup',dab[2]);
 const smoothed=await snap(),error=([x,y])=>Math.hypot(x-.78,y);
 assert(error(smoothed.verts[10])<error(filled.verts[10])*.85,'off-centre junction moves toward a square grid');
 assert.equal(smoothed.steps,filled.steps+1);
 assert(Math.abs(smoothed.verts[10][2]-(.24-.14*Math.abs(smoothed.verts[10][1])))<1e-7,'point follows the reference bend');
 assert.deepEqual(smoothed.faces,filled.faces);assert.deepEqual(smoothed.ref,filled.ref);
 smoothed.verts.forEach((v,i)=>{if(i!==10)assert.deepEqual(v,filled.verts[i]);});
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),filled);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),smoothed);
 const saved=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  return encodeBoxlabScene(__boxlabObjectHistory.capture());
 });
 await open('Saved-retopo-practice.boxlab',Buffer.from(JSON.stringify(saved)));
 assert.deepEqual(await snap(),{...smoothed,steps:0});assert.deepEqual(errors,[]);
 console.log('Native Open, two-quad Pencil preview/Cancel/Apply, surface Smooth, one Undo each and reopen PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
