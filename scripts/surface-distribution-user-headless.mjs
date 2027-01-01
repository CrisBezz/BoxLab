import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);

 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabSurfaceDistribution&&globalThis.__boxlabTotalGizmo);
 await page.evaluate(()=>{
  const s=__boxlabBridgeState,m=__boxlabObjectManager,C=s.mesh.constructor;const a=m.activeId;
  const source=s.mesh;source.vertices.forEach(v=>v.x-=1.6);m.saveActive();
  const target=C.cube(2);target.vertices.forEach(v=>v.x+=.65);m.addMesh(target,'Target');
  const target2=C.cube(1.5);target2.vertices.forEach(v=>{v.x+=.65;v.y-=2.2;});m.addMesh(target2,'Second target');
  m.activate(a);__boxlabObjectSelection.single(a);
  s.controls.target.set(0,0,0);s.camera.position.set(0,0,8);s.camera.lookAt(0,0,0);s.controls.update();s.camera.updateMatrixWorld(true);
 });
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const launch=async()=>{await page.waitForFunction(()=>!document.querySelector('#totalGizmo').hidden);await page.locator('#totalGizmo [data-gizmo-action="tools"]').tap();await page.locator('#totalGizmo [data-tool-target="#surfaceDistributionLaunchBtn"]').tap();await page.locator('#surfaceDistributionSession').waitFor({state:'visible'});};
 const state=()=>page.evaluate(()=>({active:__boxlabObjectManager.activeId,count:__boxlabObjectManager.objects.length,selected:[...__boxlabObjectSelection.ids],objects:__boxlabObjectManager.objects.map(o=>({id:o.id,name:o.name,kind:o.kind,uv:o.glbPassthrough?.uvCorners,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,sourceId:o.sourceId||null})),undo:__boxlabHistory.undoStack.length}));
 const original=await state();

 await launch();await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 const panel=page.locator('#surfaceDistributionSession'),source=page.locator('#distributionSource'),target=page.locator('#distributionTarget'),linked=page.locator('#distributionLinked');
 assert.equal(original.objects[0].kind,undefined,'actual fresh default cube has implicit editable kind');
 assert.equal(original.objects[0].uv.length,6,'actual default native UV source');
 assert(!await linked.isChecked());assert(await linked.isDisabled());assert.match(await page.locator('#distributionCopyHelp').textContent(),/UVs retained/);
 assert.equal(await target.inputValue(),'2');assert.deepEqual(await state(),original);
 assert.equal(await target.locator('option[value="1"]').count(),0);
 const worldScreen=async p=>page.evaluate(v=>{const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),q=s.mesh.vertices[0].clone().fromArray(v).project(s.camera);return [r.left+(q.x+1)*r.width/2,r.top+(1-q.y)*r.height/2];},p);
 const point=await worldScreen([.65,-2.2,.75]);assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='viewport',point),'finger target exposed');
 await page.touchscreen.tap(...point);await page.waitForFunction(()=>document.querySelector('#distributionTarget').value==='3'&&!document.querySelector('#distributionApply').disabled);
 assert.deepEqual(await state(),original);assert(await panel.isVisible());
 // A tap on the source does not silently re-use it as the target.
 const own=await worldScreen([-1.6,0,.5]);assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='viewport',own));
 await page.touchscreen.tap(...own);await page.waitForFunction(()=>document.querySelector('#distributionTarget').value===''&&document.querySelector('#distributionApply').disabled);
 assert.match(await page.locator('#distributionStatus').textContent(),/different target/);assert.deepEqual(await state(),original);
 const cdp=await page.context().newCDPSession(page),pencil=await worldScreen([.65,0,1]);
 assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='viewport',pencil));
 for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await cdp.send('Input.dispatchMouseEvent',{type,x:pencil[0],y:pencil[1],pointerType:'pen',button:'left',buttons,clickCount:1});
 await page.waitForFunction(()=>document.querySelector('#distributionTarget').value==='2'&&!document.querySelector('#distributionApply').disabled);assert.deepEqual(await state(),original);
 // Selecting a non-active scene source must not close the tool or activate it.
 await source.selectOption('scene:2');await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 assert.equal(await target.locator('option[value="2"]').count(),0);assert(await linked.isChecked());assert(!await linked.isDisabled());assert.deepEqual(await state(),original);
 await target.selectOption('3');await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 await source.selectOption('scene');await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 assert.equal(await target.inputValue(),'3');assert(!await linked.isChecked());assert(await linked.isDisabled());
 await page.locator('#distributionCount').fill('3');await page.waitForFunction(()=>document.querySelector('#distributionStatus').textContent.startsWith('3 placements'));
 await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===6);
 const after=await state();for(let i=0;i<3;i++){assert.deepEqual(after.objects[i].verts,original.objects[i].verts);assert.deepEqual(after.objects[i].uv,original.objects[i].uv);}
 for(const o of after.objects.slice(3)){assert.equal(o.sourceId,null);assert.deepEqual(o.uv,original.objects[0].uv);}
 assert.equal(after.undo,original.undo+1);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 const restored=await state();for(let i=0;i<3;i++){assert.deepEqual(restored.objects[i].verts,original.objects[i].verts);assert.deepEqual(restored.objects[i].uv,original.objects[i].uv);}
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===6);
 assert.deepEqual((await state()).objects.map(o=>o.verts),after.objects.map(o=>o.verts));
 // Apply a different non-active plain scene source, not the opening Cube.
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 await launch();await source.selectOption('scene:2');await target.selectOption('3');
 await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 assert(await linked.isChecked());await page.locator('#distributionCount').fill('2');
 await page.waitForFunction(()=>document.querySelector('#distributionStatus').textContent.startsWith('2 placements'));
 const linkedBefore=await state();await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5);
 const linkedAfter=await state();assert.ok(linkedAfter.objects[1].sourceId);
 assert.ok(linkedAfter.objects.slice(3).every(o=>o.sourceId===linkedAfter.objects[1].sourceId));
 assert.equal(linkedAfter.objects[0].sourceId,null);assert.deepEqual(linkedAfter.objects[2].verts,linkedBefore.objects[2].verts);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 assert.deepEqual((await state()).objects.map(o=>o.verts),linkedBefore.objects.map(o=>o.verts));
 assert.deepEqual(errors,[]);console.log('PASS default native UV source, auto independent copy choice, dropdown scene sources, live finger/Pencil target picking, same-source exclusion, Apply, exact UV retention, non-active linked source and Undo/Redo.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
