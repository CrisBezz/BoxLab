import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>document.querySelector('#selectionModes button[data-mode="vertex"]').click());
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge.mode()==='vertex');
 const selected=[0,5,10];
 await page.evaluate(ids=>{
  const m=globalThis.__boxlabBridgeState.mesh,Vector=m.vertices[0].constructor;
  m.vertices=Array.from({length:16},(_,i)=>new Vector((i%4)-1.5,Math.floor(i/4)-1.5,0));
  m.vertices[5].x+=.32;m.vertices[5].y-=.18;m.vertices[10].x-=.20;m.vertices[10].y+=.16;
  m.faces=Array.from({length:9},(_,i)=>{const a=i%3+4*Math.floor(i/3);return[a,a+1,a+5,a+4];});
  m.creases=new Map();m.faceGroups=m.faces.map(()=>null);
  if(!globalThis.__boxlabSelectionBridge.set('vertex',ids))throw Error('Vertex mode not active');
  document.querySelector('#cageToggle').dispatchEvent(new Event('change',{bubbles:true}));
 },selected);
 const snap=()=>page.evaluate(()=>{const m=globalThis.__boxlabBridgeState.mesh;return {xyz:m.vertices.map(v=>v.toArray()),faces:m.faces,ids:globalThis.__boxlabSelectionBridge.indices(),undo:globalThis.__boxlabHistory.undoStack.length};});
 const before=await snap();assert.deepEqual(before.ids,selected);
 const relax=page.locator('#totalGizmo [data-tool-target="#vertexRelaxBtn"]');
 const open=()=>page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));globalThis.__boxlabTotalGizmo.setHubState('tools');});
 await open();
 await relax.tap();
 const after=await snap();
 assert.notDeepEqual(after.xyz,before.xyz);assert.deepEqual(after.faces,before.faces);
 assert.deepEqual(after.ids,selected);assert.equal(after.undo,before.undo+1);
 assert.deepEqual(after.xyz.flatMap((p,i)=>p.some((x,k)=>x!==before.xyz[i][k])?[i]:[]),[5,10]);
 await page.locator('#undoBtn').tap();assert.deepEqual((await snap()).xyz,before.xyz);
 await page.locator('#redoBtn').tap();assert.deepEqual((await snap()).xyz,after.xyz);
 await page.evaluate(()=>{globalThis.__boxlabSelectionBridge.set('vertex',[0]);document.querySelector('#cageToggle').dispatchEvent(new Event('change',{bubbles:true}));});
 await open();
 const rim=await snap();await relax.tap();assert.deepEqual(await snap(),rim,'protected rim produces no change and no Undo');
 assert.deepEqual(errors,[]);
 console.log('Vertex Relax radial touch, mesh, selection, Undo/Redo and rim guard: PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
