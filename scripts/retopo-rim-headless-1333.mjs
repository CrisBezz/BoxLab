import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-rim-1333.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&
    __boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };
 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{
  const s=__boxlabBridgeState,ref=__boxlabObjectManager.getObject(1),obj=__boxlabObjectManager.activeObject();
  const body=s.root.children.find(o=>o.userData.kind==='body');
  return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,ref:ref.mesh.vertices.map(v=>v.toArray()),
   steps:__boxlabHistory.undoStack.length,mirror:obj.settings.mirror.x,link:obj.retopoReferenceId,
   tris:body.geometry.getAttribute('position').count/3};
 });
 const at=async id=>page.evaluate(i=>{
  const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=s.mesh.vertices[i].clone().project(s.camera);
  return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};
 },id);
 const pen=(type,p)=>page.evaluate(({type,p})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{
  bubbles:true,cancelable:true,pointerType:'pen',pointerId:33,isPrimary:true,button:0,
  buttons:type==='pointerup'?0:1,pressure:type==='pointerup'?0:.85,clientX:p.x,clientY:p.y
 })),{type,p});
 const base=await snap();
 assert.equal(base.tris,24);assert.equal(base.mirror,true);assert.equal(base.link,1);
 // A real bowed-rim anchor is protected by both brushes; the reflected marker
 // describes native Mirror, while only the authored point is selectable.
 const pin=await at(9);
 await page.locator('#retopoPin').tap();await pen('pointerdown',pin);await pen('pointerup',pin);
 assert.equal(await page.locator('#retopoPinGuide [data-pin="9"]').count(),2);
 for(const tool of ['Smooth','Relax']){
  await page.locator('#retopo'+tool).tap();await pen('pointerdown',pin);
  assert.deepEqual((await snap()).verts[9],base.verts[9],tool+' respects manually pinned rim');
  await pen('pointerup',pin);assert.deepEqual(await snap(),base);
  assert.equal(await page.locator('#retopoPinGuide [data-pin="9"]').count(),2);
 }
 await page.locator('#retopoClearPins').tap();assert.equal(await page.locator('#retopoPinGuide [data-pin]').count(),0);
 for(const tool of ['Smooth','Relax']){
  await page.locator('#retopo'+tool).tap();
  const p=await at(9),q={x:p.x+4,y:p.y+3};
  await pen('pointerdown',p);
  assert((await snap()).verts[9][1]<base.verts[9][1]-.015,tool+' moves the rim even before lift');
  await pen('pointercancel',p);assert.deepEqual(await snap(),base);
  await pen('pointerdown',p);await page.waitForTimeout(34);await pen('pointermove',q);await pen('pointerup',q);
  const moved=await snap(),[x,y,z]=moved.verts[9];
  assert(y<base.verts[9][1]-.025,tool+' softens the sideways bow, not just along-edge spacing');
  assert(Math.abs(z-(.44-.16*Math.abs(x)-.14*Math.abs(y)))<1e-6);
  for(const id of [0,4,8,11])assert.deepEqual(moved.verts[id],base.verts[id],'mirror seam and corners stay anchored');
  assert.deepEqual(moved.ref,base.ref);assert.deepEqual(moved.faces,base.faces);assert.equal(moved.tris,24);
  assert.equal(moved.steps,base.steps+1);
  await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),base);
  await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),moved);
  if(tool==='Smooth')await page.locator('#undoBtn').tap();
 }
 const final=await snap();
 const saved=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  return encodeBoxlabScene(__boxlabObjectHistory.capture());
 });
 await open('Saved-retopo-rim.boxlab',Buffer.from(JSON.stringify(saved)));
 assert.deepEqual(await snap(),{...final,steps:0});assert.deepEqual(errors,[]);
 console.log('Native Open: Smooth and Relax fair the curved rim, preserve the welded mirror seam, support Cancel and one Undo each, and survive native reopen');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
