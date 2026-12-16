import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const file=await page.request.get(origin+'/tests/fixtures/vertex-relax-1315.boxlab');assert(file.ok());
 page.once('dialog',d=>d.accept());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'vertex-relax-1315.boxlab',mimeType:'application/octet-stream',buffer:await file.body()});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 await page.evaluate(()=>{document.querySelector('#selectionModes button[data-mode="vertex"]').click();document.querySelector('#inferenceSnapToggle').checked=false;});
 const xy=await page.evaluate(()=>{
  const s=globalThis.__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=s.mesh.vertices[4].clone().project(s.camera);
  return [r.left+r.width*(p.x+1)/2,r.top+r.height*(1-p.y)/2];
 });
 await page.touchscreen.tap(...xy);
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge.indices().includes(4));
 const snap=()=>page.evaluate(()=>{const m=globalThis.__boxlabBridgeState.mesh,h=globalThis.__boxlabHistory;
  return {xyz:m.vertices.map(v=>v.toArray()),faces:m.faces,ids:globalThis.__boxlabSelectionBridge.indices(),undo:h.undoStack.length,redo:h.redoStack.length};});
 const before=await snap();assert.deepEqual(before.ids,[4]);
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'});
 const showHub=async()=>{
  const mode=await page.evaluate(()=>__boxlabSelectionBridge.mode());
  // Selection/mode events settle before the gizmo's next animation frame.
  // Do not treat a transform flag retained from the prior component as ready.
  await page.waitForFunction(m=>{
   const g=document.querySelector('#totalGizmo');
   return g&&!g.hidden&&g.dataset.mode===m;
  },mode);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();
  await page.waitForFunction(m=>{
   const g=document.querySelector('#totalGizmo');
   return g&&!g.hidden&&g.dataset.mode===m&&g.dataset.hubState==='transform';
  },mode);
 };
 const panel=page.locator('#gizmoFalloffPanel'),toggle=hub.getByRole('button',{name:'Vertex Falloff'});
 await showHub();await toggle.tap();await panel.waitFor();
 const enable=panel.getByRole('checkbox',{name:'Use Falloff'});
 assert(!(await enable.isChecked()));
 await enable.tap();
 const reach=panel.getByRole('slider',{name:'Falloff reach'});
 assert.equal(await panel.getByRole('spinbutton').count(),0,'slider only; no numeric field');
 await reach.fill('0');
 await page.waitForFunction(()=>document.querySelector('.gf-count').textContent==='No neighbours in range');
 const size=()=>page.evaluate(()=>globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')?.geometry.getAttribute('position').count);
 assert.equal(await size(),1);
 const cdp=await page.context().newCDPSession(page);
 const box=await reach.boundingBox(),y=box.y+box.height/2;
 const stroke=(type,fraction)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:fraction===undefined?[]:[{x:box.x+box.width*fraction,y}]});
 await stroke('touchStart',.045);
 await stroke('touchMove',.6);
 await stroke('touchMove',.87);
 await page.waitForFunction(()=>globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')?.geometry.getAttribute('position').count>1);
 assert(Number(await reach.inputValue())>75,'touch drag widens the range while still pressed');
 assert.deepEqual(await snap(),before,'live slider never edits geometry or history');
 await stroke('touchEnd');
 await reach.fill('75');
 await page.waitForFunction(()=>/neighbouring/.test(document.querySelector('.gf-count').textContent));
 assert((await size())>1);
 await panel.getByRole('button',{name:'Done'}).tap();await panel.waitFor({state:'hidden'});
 assert.equal(await size(),undefined,'Done clears preview but keeps falloff');
 const drag=async(handle,dx,dy,end='touchEnd')=>{
  await showHub();
  const p=await hub.locator('.tg-handle'+handle).evaluate(el=>{
   const b=el.getBoundingClientRect();
   for(const [x,y] of [[.5,.5],[.8,.5],[.5,.8],[.2,.5],[.5,.2],[.75,.75],[.25,.25],[.75,.25],[.25,.75],[.97,.5],[.5,.97]]){
    const px=b.x+x*b.width,py=b.y+y*b.height;
    const hit=document.elementFromPoint(px,py);
    if(hit===el||hit?.classList.contains('tg-hit')&&hit.dataset.tool===el.dataset.tool&&hit.dataset.constraint===el.dataset.constraint&&hit.dataset.kind===el.dataset.kind)return [px,py];
   }
   throw Error('Handle not reachable: '+el.outerHTML);
  });
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',[{x:p[0],y:p[1]}]);
  for(let i=1;i<=3;i++)await send('touchMove',[{x:p[0]+dx*i/3,y:p[1]+dy*i/3}]);
  await send(end,[]);
 };
 const undo=async()=>{await page.locator('#undoBtn').tap();assert.deepEqual((await snap()).xyz,before.xyz);};
 assert(await page.evaluate(()=>globalThis.__boxlabGizmoFalloff.enabled()));
 await drag('.tg-center',35,-13,'touchCancel');assert.deepEqual(await snap(),before,'cancellation does not add an undo checkpoint');
 await drag('.tg-center',35,-13);
 const moved=await snap(),diff=(a,b,i)=>Math.hypot(...a.xyz[i].map((v,j)=>v-b.xyz[i][j]));
 const changed=moved.xyz.flatMap((p,i)=>diff(moved,before,i)>1e-8?[i]:[]);
 assert(changed.length>1&&changed.includes(4));
 assert(changed.filter(i=>i!==4).every(i=>diff(moved,before,i)<diff(moved,before,4)));
 assert.deepEqual(moved.faces,before.faces);assert.deepEqual(moved.ids,[4]);assert.equal(moved.undo,before.undo+1);
 await undo();
 await page.locator('#redoBtn').tap();assert.deepEqual((await snap()).xyz,moved.xyz);await undo();
 await drag('.tg-scale-node.tg-x',34,8);
 assert(diff(await snap(),before,5)>0);await undo();
 await drag('.tg-screen-ring',30,24);
 assert(diff(await snap(),before,5)>0);await undo();
 assert(await page.evaluate(()=>globalThis.__boxlabTransformUpgrade.applyExact('scale','x',1.3)));
 assert(diff(await snap(),before,5)>0);await undo();
 assert(await page.evaluate(()=>globalThis.__boxlabTransformUpgrade.applyExact('rotate','z',40)));
 assert(diff(await snap(),before,5)>0);await undo();
 await showHub();await toggle.tap();await panel.waitFor();await enable.tap();await panel.getByRole('button',{name:'Done'}).tap();
 await drag('.tg-center',35,-13);
 assert.deepEqual((await snap()).xyz.flatMap((_,i,a)=>diff({xyz:a},before,i)>1e-8?[i]:[]),[4]);
 await undo();
 for(const [mode,vertices] of [['edge',[1,4]],['face',[0,1,4,3]]]){
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  const pick=await page.evaluate(({mode,vertices})=>{
   const s=globalThis.__boxlabBridgeState,m=s.mesh,r=document.querySelector('#viewport').getBoundingClientRect();
   const p=m.vertices[vertices[0]].clone().set(0,0,0);
   for(const i of vertices)p.add(m.vertices[i]);
   p.multiplyScalar(1/vertices.length).project(s.camera);
   const id=mode==='edge'?m.edges().findIndex(e=>vertices.includes(e.a)&&vertices.includes(e.b)):0;
   return {id,xy:[r.left+r.width*(p.x+1)/2,r.top+r.height*(1-p.y)/2]};
  },{mode,vertices});
  assert(pick.id>=0);
  await page.touchscreen.tap(...pick.xy);
  await page.waitForFunction(id=>globalThis.__boxlabSelectionBridge.indices().includes(id),pick.id);
  const base=await snap();
  assert.deepEqual(base.ids,[pick.id]);
  const componentToggle=hub.getByRole('button',{name:mode==='edge'?'Edge Falloff':'Face Falloff'});
  await showHub();await componentToggle.tap();await panel.waitFor();
  assert(!(await enable.isChecked()),mode+' opts in independently');
  assert(await panel.getByText('For Move only.').isVisible());
  await enable.tap();
  await reach.fill('0');
  await page.waitForFunction(n=>globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')?.geometry.getAttribute('position').count===n,vertices.length);
  const b=await reach.boundingBox();
  const scrub=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:f===undefined?[]:[{x:b.x+b.width*f,y:b.y+b.height/2}]});
  await scrub('touchStart',.045);
  await scrub('touchMove',.80);
  await scrub('touchMove',.87);
  await page.waitForFunction(n=>globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')?.geometry.getAttribute('position').count>n,vertices.length);
  assert.deepEqual(await snap(),base,mode+' touch preview is preview only');
  await scrub('touchEnd');
  const expected=await page.evaluate(()=>{
   const api=globalThis.__boxlabTransformUpgrade,bridge=globalThis.__boxlabSelectionBridge,mesh=globalThis.__boxlabBridgeState.mesh,falloff=globalThis.__boxlabGizmoFalloff;
   const seeds=api.selectionVertices(mesh,bridge.mode(),bridge.indices());
   return [...falloff.weights(mesh,seeds,'move')];
  });
  assert.equal(await size(),expected.length);
  await panel.getByRole('button',{name:'Done'}).tap();
  await drag('.tg-center',35,-13,'touchCancel');
  assert.deepEqual(await snap(),base);
  await drag('.tg-center',35,-13);
  const moved=await snap(),distance=diff(moved,base,vertices[0]);
  assert(distance>0);
  for(const [i,w] of expected)assert(Math.abs(diff(moved,base,i)-distance*w)<1e-8,mode+' drag follows the preview weights');
  const neighbours=moved.xyz.map((_,i)=>i).filter(i=>!vertices.includes(i));
  assert(neighbours.some(i=>diff(moved,base,i)>1e-8));
  assert(neighbours.every(i=>diff(moved,base,i)<distance));
  assert(vertices.every(i=>Math.abs(diff(moved,base,i)-distance)<1e-8));
  assert.deepEqual(moved.faces,base.faces);assert.deepEqual(moved.ids,base.ids);
  assert.equal(moved.undo,base.undo+1);
  await page.locator('#undoBtn').tap();assert.deepEqual((await snap()).xyz,base.xyz);
  await page.locator('#redoBtn').tap();assert.deepEqual((await snap()).xyz,moved.xyz);
  await page.locator('#undoBtn').tap();
  assert(await page.evaluate(()=>globalThis.__boxlabTransformUpgrade.applyExact('move','z',.4)));
  const exact=await snap();
  for(const [i,w] of expected)assert(Math.abs(exact.xyz[i][2]-base.xyz[i][2]-.4*w)<1e-8);
  await page.locator('#undoBtn').tap();
  for(const tool of ['scale','rotate']){
   assert(await page.evaluate(tool=>globalThis.__boxlabTransformUpgrade.applyExact(tool,'x',tool==='rotate'?40:1.3),tool));
   const hard=await snap();
   assert(vertices.some(i=>diff(hard,base,i)>1e-8));
   assert(neighbours.every(i=>diff(hard,base,i)===0),mode+' '+tool+' leaves neighbouring vertices alone');
   await page.locator('#undoBtn').tap();
  }
 }
 assert.deepEqual(errors,[]);
 console.log('Downloaded project and touch Gizmo Falloff: live touch reach slider, Move, dragged and exact Scale/Rotate, cancel, history, and opt-out; Edge and Face live preview, full-strength seeds, weighted Move, hard Rotate/Scale and history PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
