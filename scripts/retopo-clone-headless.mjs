import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:process.env.RETOPO_SMALL?1024:1366,height:process.env.RETOPO_SMALL?768:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-clone-practice.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabRetopo.retopoId===2);
 };

 const fixture=JSON.parse(await sample.text());if(process.env.CLONE_MIRROR)fixture.objects[1].settings.mirror.x=true;await open(name,Buffer.from(JSON.stringify(fixture)));
 const snap=()=>page.evaluate(()=>{const s=__boxlabBridgeState;return {verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,groups:s.mesh.faceGroups,ref:JSON.stringify(__boxlabObjectManager.getObject(1).mesh),steps:__boxlabHistory.undoStack.length,linked:__boxlabObjectManager.activeObject().retopoReferenceId};});
 const session=await page.context().newCDPSession(page);
 const points=await page.evaluate(()=>{
  const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  const v=mesh.faceCenter(0),q=v.clone().setY(.35).setZ(.191);
  return [v,q].map(v=>{const p=v.project(camera);return{x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2}});
 });
 const initial=await snap();assert.equal(initial.faces.length,3);assert.equal(await page.evaluate(()=>__boxlabRetopo.mirrorFor(2)),!!process.env.CLONE_MIRROR);
 await page.locator('#retopoClone').tap();
 await page.locator('#retopoFocusTools').tap();
 assert(await page.evaluate(pts=>pts.every(p=>document.elementFromPoint(p.x,p.y)?.id==='viewport'),points));
 const contact=(type,p)=>session.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:type==='mouseReleased'?0:.6});
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);await page.waitForFunction(n=>document.querySelectorAll('#retopoQuadGuide polygon').length===n,process.env.CLONE_MIRROR?4:2);
 assert.deepEqual(await snap(),initial);
 await page.keyboard.press('Escape');await contact('mouseReleased',points[1]);assert.deepEqual(await snap(),initial);
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);await contact('mouseReleased',points[1]);
 const final=await snap();assert.equal(final.faces.length,5);assert.deepEqual(final.faces.slice(0,3),initial.faces);assert.deepEqual(final.verts.slice(0,10),initial.verts);assert.equal(final.verts.length,16);assert.equal(final.steps,initial.steps+1);assert.equal(final.ref,initial.ref);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),initial);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),final);
 // An occupied clone destination refuses.
 await contact('mousePressed',points[0]);await contact('mouseMoved',points[1]);await contact('mouseReleased',points[1]);assert.deepEqual(await snap(),final);
 await page.locator('#retopoDone').tap();
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await open('clone-retopo-practice.boxlab',saved);
 assert.deepEqual(await snap(),{...final,steps:0});assert.deepEqual(errors,[]);
 console.log('Actual Pencil Clone connected 2-quad patch, preview Cancel, overlap refusal, source and reference exact, one history and Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
