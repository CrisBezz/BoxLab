import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-surface-move-1328.boxlab',file=await page.request.get(origin+'/tests/fixtures/'+name);assert(file.ok());
 page.once('dialog',d=>d.accept());
 await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer:await file.body()});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'}),follow=hub.locator('[data-gizmo-action="follow"]');
 const showHub=async()=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();
 };
 const snap=()=>page.evaluate(()=>{
  const m=__boxlabBridgeState.mesh,manager=__boxlabObjectManager,ref=manager.getObject(1),h=__boxlabHistory;
  return {active:manager.activeId,link:manager.activeObject().retopoReferenceId,xyz:m.vertices.map(v=>v.toArray()),faces:m.faces,ref:ref.mesh.vertices.map(v=>v.toArray()),ids:__boxlabSelectionBridge.indices(),undo:h.undoStack.length,redo:h.redoStack.length};
 });
 const cdp=await page.context().newCDPSession(page);
 const send=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]});
 const start=async()=>{
  await showHub();
  const p=await hub.locator('.tg-center').evaluate(el=>{const b=el.getBoundingClientRect();
   for(const [x,y] of [[.5,.5],[.65,.5],[.5,.65],[.35,.5],[.5,.35],[.75,.75],[.25,.25],[.75,.25],[.25,.75]]){
    const px=b.x+x*b.width,py=b.y+y*b.height,hit=document.elementFromPoint(px,py);
    if(hit===el||hit?.classList.contains('tg-hit')&&hit.dataset.tool==='move'&&hit.dataset.kind==='free')return [px,py];
   }
   throw Error('Centre puck is not reachable');});
  await send('touchStart',p);return p;
 };
 const pick=async(mode,vertices)=>{
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  const at=await page.evaluate(({mode,vertices})=>{
   const s=__boxlabBridgeState,m=s.mesh,r=document.querySelector('#viewport').getBoundingClientRect();
   const v=m.vertices[vertices[0]].clone().set(0,0,0);
   for(const i of vertices)v.add(m.vertices[i]);
   v.multiplyScalar(1/vertices.length).project(s.camera);
   const id=mode==='edge'?m.edges().findIndex(e=>vertices.includes(e.a)&&vertices.includes(e.b)):mode==='face'?0:vertices[0];
   return {id,xy:[r.left+r.width*(v.x+1)/2,r.top+r.height*(1-v.y)/2]};
  },{mode,vertices});
  await page.touchscreen.tap(...at.xy);
  await page.waitForFunction(({mode,id})=>__boxlabSelectionBridge.mode()===mode&&__boxlabSelectionBridge.indices().includes(id),{mode,id:at.id});
  const s=await snap();assert.equal(s.link,1);assert.equal(s.active,2);assert.deepEqual(s.ids,[at.id]);return s;
 };
 const zAt=x=>.9+(x<0?.325:-.375)*x;
 const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const assertOnSurface=(s,base,ids)=>{
  assert.deepEqual(s.ref,base.ref);assert.deepEqual(s.faces,base.faces);assert.deepEqual(s.ids,base.ids);
  s.xyz.forEach((v,i)=>{if(ids.includes(i)){assert(distance(v,base.xyz[i])>1e-4);assert(Math.abs(v[2]-zAt(v[0]))<1e-6);}else assert.deepEqual(v,base.xyz[i]);});
 };
 for(const [mode,vertices] of [['edge',[1,4]],['face',[0,1,4,3]]]){
  const base=await pick(mode,vertices);await showHub();
  await follow.waitFor({state:'visible'});
  if(mode==='edge'){assert.equal(await follow.getAttribute('aria-pressed'),'false');await follow.tap();}
  assert.equal(await follow.getAttribute('aria-pressed'),'true');
  let p=await start();
  for(const amount of [6,12,18])await send('touchMove',[p[0]+amount,p[1]-3]);
  assert.equal(await page.locator('#selectionStatus').textContent(),'Move · Following Reference',mode+' surface gesture should start');
  const preview=await snap();
  assertOnSurface(preview,base,vertices);assert.equal(preview.undo,base.undo);
  await send('touchMove',[4,4]);await page.waitForFunction(()=>/invalid landing/.test(document.querySelector('#selectionStatus').textContent));
  assert.deepEqual(await snap(),preview,'invalid landing keeps previous complete candidate');
  await send('touchCancel');assert.deepEqual(await snap(),base);
  p=await start();for(const amount of [6,12,18])await send('touchMove',[p[0]+amount,p[1]-3]);await send('touchEnd');
  const committed=await snap();assertOnSurface(committed,base,vertices);assert.equal(committed.undo,base.undo+1);
  await page.locator('#undoBtn').tap();assert.deepEqual((await snap()).xyz,base.xyz);
  await page.locator('#redoBtn').tap();assert.deepEqual((await snap()).xyz,committed.xyz);
  await page.locator('#undoBtn').tap();
 }
 await showHub();await follow.tap();assert.equal(await follow.getAttribute('aria-pressed'),'false');
 const p=await start();await send('touchMove',[p[0]+18,p[1]-3]);await send('touchEnd');
 assert((await snap()).xyz.some(v=>Math.abs(v[2]-zAt(v[0]))>.0001),'off restores unconstrained movement');
 assert.deepEqual(errors,[]);
 console.log('Downloaded retopo patch: touch Edge and Face surface Move, invalid landing hold, cancel, Undo/Redo and opt-out PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
