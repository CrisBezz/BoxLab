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
 const showHub=async()=>{if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();};
 const panel=page.locator('#gizmoFalloffPanel'),toggle=hub.getByRole('button',{name:'Vertex Falloff'});
 await showHub();await toggle.tap();await panel.waitFor();
 const enable=panel.getByRole('checkbox',{name:'Use Falloff'});
 assert(!(await enable.isChecked()));
 await enable.tap();
 const radius=panel.getByRole('spinbutton',{name:'Radius'});
 await radius.fill('1.45');await radius.press('Tab');
 assert.match(await panel.locator('.gf-count').textContent(),/[1-4] neighbouring/);
 assert(await page.evaluate(()=>!!globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')));
 assert.deepEqual(await snap(),before);
 await panel.getByRole('button',{name:'Done'}).tap();await panel.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>!!globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Gizmo Falloff Preview')),false);
 const cdp=await page.context().newCDPSession(page);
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
 assert.deepEqual(errors,[]);
 console.log('Downloaded project and touch Gizmo Falloff: preview, Move, dragged and exact Scale/Rotate, cancel, history, and opt-out PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
