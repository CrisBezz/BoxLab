import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-mirror-1329.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 };
 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,patch=m.activeObject(),source=m.getObject(1),s=__boxlabBridgeState;
  const body=s.root?.children.find(b=>b.userData.kind==='body');
  return {active:m.activeId,ref:source.mesh.vertices.map(v=>v.toArray()),sourceMirror:source.settings.mirror.x,sourceLocked:source.locked,linked:patch?.retopoReferenceId,mirror:patch?.settings?.mirror?.x,verts:patch?s.mesh.vertices.map(v=>v.toArray()):[],faces:patch?s.mesh.faces:[],triangles:patch?body?.geometry.getAttribute('position').count/3:0,
   edges:body?.children.find(c=>c.isLineSegments2)?.geometry.getAttribute('instanceStart').count??0,
   line:!!s.scene.getObjectByName('Retopo X centre line')?.visible};
 });
 await page.locator('#retopoModeBtn').tap();
 const points=await page.evaluate(()=>{
   const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),v=__boxlabObjectManager.getObject(1).mesh.vertices[0].clone();
   return [[.48,-.35,1],[.006,-.35,1],[.006,.13,1],[.48,.13,1],[.006,.6,1],[.48,.6,1],[-.48,-.35,1],[-.48,.13,1]].map(([x,y,z])=>{
    v.set(x,y,z).project(s.camera);return {x:r.left+r.width*(v.x+1)/2,y:r.top+r.height*(1-v.y)/2};
   });
 });
 const openSource=points[0];await page.touchscreen.tap(openSource.x,openSource.y);
 await page.waitForFunction(()=>__boxlabRetopo.referenceId===1);
 const before=await snap();assert.equal(before.sourceLocked,true);assert.equal(before.active,null);
 const toggle=page.locator('#retopoMirrorX');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
 await toggle.tap();assert.equal(await toggle.getAttribute('aria-pressed'),'true');assert.equal((await snap()).line,true);
 const pen=(type,i)=>page.evaluate(({type,p})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'pen',pointerId:41,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,pressure:type==='pointerup'?0:.5,clientX:p.x,clientY:p.y})),{type,p:points[i]});
 const tap=async i=>{await pen('pointerdown',i);await pen('pointerup',i);};
 await tap(0);await tap(1);await tap(2);assert.equal((await snap()).active,null);
 await tap(3);
 const first=await snap();assert.equal(first.linked,1);assert.equal(first.sourceMirror,false);assert.equal(first.mirror,true);assert.equal(first.line,true);
 assert.deepEqual(first.ref,before.ref);assert.equal(first.faces.length,1);assert.equal(first.verts.length,4);
 assert.equal(first.verts.filter(v=>v[0]===0).length,2,'near-centre Pencil contacts snap exactly to X=0');
 assert(first.verts.every(v=>v[0]>=0));assert.equal(first.triangles,4);assert.equal(first.edges,7,'mirrored stroke uses the native welded seam');
 for(const i of [2,3,5,4])await tap(i);
 const second=await snap();assert.equal(second.faces.length,2);assert.equal(second.verts.length,6);assert.equal(second.triangles,8);
 for(const i of [6,1,2,7])await tap(i);
 assert.deepEqual(await snap(),second,'the generated side is not a second editable mesh');
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),first);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),second);
 await toggle.tap();const off=await snap();assert.equal(off.mirror,false);assert.equal(off.line,false);assert.equal(off.triangles,4);assert.deepEqual(off.verts,second.verts);
 await toggle.tap();assert.deepEqual(await snap(),second);
 // Direct face Erase works on the editable half and previews its evaluated copy.
 await page.locator('#retopoErase').tap();
 const center=await page.evaluate(()=>{
  const {mesh,camera}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=mesh.faceCenter(1).project(camera);
  return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};
 });
 const erase=(type)=>page.evaluate(({type,center})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{
  bubbles:true,cancelable:true,pointerType:'pen',pointerId:51,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,
  pressure:type==='pointerup'?0:.5,clientX:center.x,clientY:center.y})),{type,center});
 await erase('pointerdown');assert.equal(await page.locator('#retopoQuadGuide polygon').count(),2);
 assert.deepEqual(await snap(),second);await erase('pointerup');
 const erased=await snap();assert.equal(erased.faces.length,1);assert.equal(erased.triangles,4);assert.equal(erased.mirror,true);
 assert.deepEqual(erased.ref,second.ref);assert.equal(erased.edges,7);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),second);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),erased);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),second);
 await page.locator('#retopoDone').tap();assert.equal((await snap()).line,false);
 const saved=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  return encodeBoxlabScene(__boxlabObjectHistory.capture());
 });
 assert.equal(saved.objects.at(-1).settings.mirror.x,true);assert.equal(saved.objects.at(-1).mesh.faces.length,2);assert.equal(saved.objects.at(-1).retopoReferenceId,1);
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('Mirrored-x-retopo.boxlab',Buffer.from(JSON.stringify(saved)));
 await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId!=null);
 assert.deepEqual(await snap(),second,'saved half, Mirror modifier and reference rebind on real Open');
 assert.deepEqual(errors,[]);
 console.log('Downloaded reference: Pencil-authored half, visible symmetry line, welded evaluated copy, one Undo per stroke, toggle and native reopen PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
