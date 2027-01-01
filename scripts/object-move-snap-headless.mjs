import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(75000);

 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabTransformUpgrade&&globalThis.__boxlabLocalPivot?.pickMoveGeometry&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{
  const s=__boxlabBridgeState,m=__boxlabObjectManager;
  const C=s.mesh.constructor,source=C.cube(1.5),target=C.cube(1.5);source.vertices.forEach(v=>v.x-=1.6);target.vertices.forEach(v=>{v.x+=1.6;v.z-=.5;});
  const settings={mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true};
  if(!m.replaceBasicProjectScene([{id:1,name:'Moving',mesh:source,visible:true,settings},{id:2,name:'Fixed guide',mesh:target,visible:true,kind:'reference',locked:true,settings}],1))throw Error('Scene fixture failed');
  s.controls.target.set(0,0,0);s.camera.position.set(0,0,7.5);s.camera.lookAt(0,0,0);s.controls.update();s.camera.updateMatrixWorld(true);
  __boxlabObjectSelection.single(1);window.showSaveFilePicker=undefined;
 });
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const geo=page.locator('#inferenceSnapToggle');if(!await geo.isChecked())await page.locator('#viewportGeoSnap').tap();assert(await geo.isChecked());
 const hub=page.locator('#totalGizmo');await page.waitForFunction(()=>{const g=document.querySelector('#totalGizmo');return !g.hidden&&g.dataset.mode==='object'&&g.dataset.hubState==='transform';});
 const snapshot=()=>page.evaluate(()=>{const s=__boxlabBridgeState,m=__boxlabObjectManager;return {vertices:s.mesh.vertices.map(v=>v.toArray()),target:m.getObject(2).mesh.vertices.map(v=>v.toArray()),active:m.activeId,undo:__boxlabHistory.undoStack.length,redo:__boxlabHistory.redoStack.length};});
 const original=await snapshot(),centre=a=>[0,1,2].map(i=>a.reduce((s,v)=>s+v[i],0)/a.length);
 const worldScreen=async p=>page.evaluate(v=>{const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),q=s.mesh.vertices[0].clone().fromArray(v).project(s.camera);return [r.left+(q.x+1)*r.width/2,r.top+(1-q.y)*r.height/2];},p);
 const near=(a,b,epsilon=2e-4)=>assert(a.every((v,i)=>Math.abs(v-b[i])<epsilon),JSON.stringify({a,b}));
 const cdp=await page.context().newCDPSession(page),touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1]}]:[]});
 const puck=()=>hub.locator('.tg-handle.tg-center[data-tool="move"]').evaluate(el=>{
  const r=el.getBoundingClientRect(),p=[r.x+r.width/2,r.y+r.height/2];if(document.elementFromPoint(...p)!==el)throw Error('Centre puck is not reachable');return p;
 });
 const status=page.locator('#selectionStatus');
 for(const [type,w] of [['Face',[1.6,0,.25]],['Midpoint',[1.6,.75,.25]],['Edge',[1.95,.75,.25]],['Vertex',[.85,.75,.25]]]){
  const before=await snapshot(),p=await puck(),dest=await worldScreen(w);
  await touch('touchStart',p);await touch('touchMove',dest);
  await page.waitForFunction(t=>document.querySelector('#selectionStatus').textContent.includes('Fixed guide '+t),type,{timeout:12000});
  const live=await snapshot();near(centre(live.vertices),w,.025);assert.deepEqual(live.target,original.target);assert.equal(live.active,1);assert.equal(live.undo,before.undo,'no checkpoint during preview');
  // Move away from target while still down, then reacquire; never retain stale snap.
  const away=[dest[0]-38,dest[1]-115];await touch('touchMove',away);await page.waitForFunction(()=>!document.querySelector('#selectionStatus').textContent.includes('Fixed guide'));assert.notDeepEqual((await snapshot()).vertices,live.vertices);
  await touch('touchMove',dest);await page.waitForFunction(t=>document.querySelector('#selectionStatus').textContent.includes('Fixed guide '+t),type);
  await touch('touchEnd');const after=await snapshot();near(centre(after.vertices),w,.025);assert.equal(after.undo,before.undo+1);assert.deepEqual(after.target,original.target);assert.equal(after.active,1);
  await page.locator('#undoBtn').tap();assert.deepEqual((await snapshot()).vertices,before.vertices);
  await page.locator('#redoBtn').tap();assert.deepEqual((await snapshot()).vertices,after.vertices);
  await page.locator('#undoBtn').tap();assert.deepEqual((await snapshot()).vertices,before.vertices);
 }
 // Cancel after a valid live snap: original transform and history intact.
 const beforeCancel=await snapshot(),p=await puck(),dest=await worldScreen([1.6,0,.25]);
 await touch('touchStart',p);await touch('touchMove',dest);await page.waitForFunction(()=>document.querySelector('#selectionStatus').textContent.includes('Fixed guide Face'));
 await touch('touchCancel');assert.deepEqual(await snapshot(),beforeCancel);
 // Disable Geo Snap: normal screen-space movement retains original depth.
 await page.locator('#viewportGeoSnap').tap();assert(!await geo.isChecked());const noSnap=await puck();
 await touch('touchStart',noSnap);await touch('touchMove',dest);await touch('touchEnd');const free=await snapshot();
 assert(Math.abs(centre(free.vertices)[2])<1e-9);assert.deepEqual(free.target,original.target);
 await page.locator('#undoBtn').tap();assert.deepEqual((await snapshot()).vertices,original.vertices);
 // Direct Pencil Move grabs an actual source corner rather than the centre.
 await page.locator('#viewportGeoSnap').tap();assert(await geo.isChecked());
 const targetVertex=[.85,.75,.25],targetPixel=await worldScreen(targetVertex);
 let sourceVertex,start,end;
 for(const [x,y] of [[-.85,-.75],[-.85,.75],[-2.35,.75],[-2.35,-.75]]){
  const v=[x,y,.75],p=await worldScreen(v),offset=[x> -1.6?-3:3,y>0?3:-3],q=p.map((n,i)=>n+offset[i]);
  if(await page.evaluate(([a,b])=>document.elementFromPoint(a,b)?.id==='viewport',q)){sourceVertex=v;start=q;end=targetPixel.map((n,i)=>n+offset[i]);break;}
 }
 assert(sourceVertex,'at least one unobscured source corner');
 const pen=(type,p,buttons)=>cdp.send('Input.dispatchMouseEvent',{type,x:p[0],y:p[1],pointerType:'pen',button:type==='mouseMoved'?'none':'left',buttons,clickCount:1});
 const directBefore=await snapshot();
 await pen('mousePressed',start,1);await pen('mouseMoved',end,1);
 await page.waitForFunction(()=>document.querySelector('#selectionStatus').textContent.includes('Fixed guide Vertex'),null,{timeout:12000});
 const directLive=await snapshot();
 const delta=targetVertex.map((v,i)=>v-sourceVertex[i]);for(let i=0;i<directBefore.vertices.length;i++)near(directLive.vertices[i],directBefore.vertices[i].map((v,j)=>v+delta[j]),1e-8);
 assert.deepEqual(directLive.target,original.target);assert.equal(directLive.undo,directBefore.undo);
 await pen('mouseReleased',end,0);assert.equal((await snapshot()).undo,directBefore.undo+1);
 await page.locator('#undoBtn').tap();assert.deepEqual((await snapshot()).vertices,directBefore.vertices);
 await page.locator('#redoBtn').tap();const savedState=await snapshot();assert.deepEqual(savedState.vertices,directLive.vertices);
 if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const file=await fs.readFile(await download.path());await page.reload();
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Snap.boxlab',mimeType:'application/octet-stream',buffer:file});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'),null,{timeout:20000}).catch(async e=>{console.error('Open result:',await page.locator('#projectAuditResult').textContent());throw e;});
 const reopened=await snapshot();assert.deepEqual(reopened.vertices,savedState.vertices);assert.deepEqual(reopened.target,savedState.target);assert.equal(reopened.active,1);
 assert.deepEqual(errors,[]);console.log('PASS live object Move Geo Snap: Face, Midpoint, Edge, Vertex, release/reacquire, fixed Reference unchanged, one Undo/Redo, Cancel, Geo Snap Off, a Pencil source-corner drag and exact native Save/Open.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
