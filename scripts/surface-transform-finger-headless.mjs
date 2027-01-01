import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);

 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSurfaceTransform&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabTotalGizmo);
 await page.evaluate(()=>{
  const s=__boxlabBridgeState,m=__boxlabObjectManager,C=s.mesh.constructor;
  const source=C.cube(1.5),target=C.cube(1.5);source.vertices.forEach(v=>v.x-=1.6);target.vertices.forEach(v=>{v.x+=1.6;v.z-=.5;});
  const settings={mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true};
  if(!m.replaceBasicProjectScene([{id:1,name:'Moving',mesh:source,visible:true,settings},{id:2,name:'Target',mesh:target,visible:true,settings}],1))throw Error('Scene fixture failed');
  s.controls.target.set(0,0,0);s.camera.position.set(0,0,7.5);s.camera.lookAt(0,0,0);s.controls.update();s.camera.updateMatrixWorld(true);__boxlabObjectSelection.single(1);
 });
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.waitForFunction(()=>{let g=document.querySelector('#totalGizmo');return !g.hidden&&g.dataset.mode==='object'&&g.dataset.hubState==='transform';});
 const snapshot=()=>page.evaluate(()=>({source:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),target:__boxlabObjectManager.getObject(2).mesh.vertices.map(v=>v.toArray()),active:__boxlabObjectManager.activeId,undo:__boxlabHistory.undoStack.length}));
 const original=await snapshot();
 await page.locator('#totalGizmo [data-gizmo-action="tools"]').tap();
 await page.locator('#totalGizmo [data-tool-target="#surfaceTransformBtn"]').tap();
 await page.waitForFunction(()=>__boxlabSurfaceTransform.active);
 const panel=page.locator('#surfaceTransformSession'),hint=panel.locator('#surfaceTransformHint');
 assert.match(await hint.textContent(),/selected object/);
 const worldScreen=p=>page.evaluate(v=>{const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),q=s.mesh.vertices[0].clone().fromArray(v).project(s.camera);return [r.left+(q.x+1)*r.width/2,r.top+(1-q.y)*r.height/2];},p);
 const cdp=await page.context().newCDPSession(page);
 const pen=(type,p,buttons)=>cdp.send('Input.dispatchMouseEvent',{type,x:p[0],y:p[1],pointerType:'pen',button:type==='mouseMoved'?'none':'left',buttons,clickCount:1});
 const pencilTap=async p=>{await pen('mousePressed',p,1);await pen('mouseReleased',p,0);};
 const tap=async p=>{assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='viewport',p),'tap reaches viewport');await page.touchscreen.tap(...p);};
 const stateMode=()=>page.evaluate(()=>__boxlabSurfaceTransform.mode);
 const source=await worldScreen([-1.6,0,.75]),target=await worldScreen([1.6,0,.25]);
 // Finger taps before placement neither select faces nor change mode/object.
 await tap(source);assert.match(await hint.textContent(),/selected object/);assert.deepEqual(await snapshot(),original);
 await pencilTap(source);await page.waitForFunction(()=>document.querySelector('#surfaceTransformHint').textContent.includes('target face'));
 await tap(target);assert.match(await hint.textContent(),/target face/);assert.deepEqual(await snapshot(),original);
 await pencilTap(target);await page.waitForFunction(()=>!!__boxlabSurfaceTransform.target);const placed=await snapshot();assert.notDeepEqual(placed.source,original.source);assert.deepEqual(placed.target,original.target);
 assert.equal(await stateMode(),'move');assert.match(await hint.textContent(),/finger tap cycles/);
 // Tap on scene and background, while target remains editable but fixed.
 const background=[520,590];
 for(const [mode,p] of [['rotate',target],['scale',background],['move',target]]){
  await tap(p);await page.waitForFunction(m=>__boxlabSurfaceTransform.mode===m,mode);assert.deepEqual(await snapshot(),placed);
 }
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 const view=()=>page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());const initialView=await view();
 await touch('touchStart',[[520,590,1]]);await touch('touchMove',[[575,550,1]]);await touch('touchEnd',[]);assert.equal(await stateMode(),'move');assert.notDeepEqual(await view(),initialView,'one-finger orbit remains live');assert.deepEqual(await snapshot(),placed);
 await touch('touchStart',[[460,570,1],[580,570,2]]);await touch('touchMove',[[440,560,1],[600,580,2]]);await touch('touchEnd',[]);assert.equal(await stateMode(),'move');assert.deepEqual(await snapshot(),placed);
 // Existing Pencil tap remains an alias; Pencil drag changes geometry, not mode.
 await pencilTap(background);assert.equal(await stateMode(),'rotate');
 await pencilTap(background);assert.equal(await stateMode(),'scale');
 await pen('mousePressed',background,1);await pen('mouseMoved',[background[0]+45,background[1]-15],1);await pen('mouseReleased',[background[0]+45,background[1]-15],0);
 assert.equal(await stateMode(),'scale');const preview=await snapshot();assert.notDeepEqual(preview.source,placed.source);assert.deepEqual(preview.target,original.target);assert.equal(preview.undo,original.undo);
 await panel.locator('#surfaceTransformApply').tap();await page.waitForFunction(()=>!__boxlabSurfaceTransform.active);assert.equal((await snapshot()).undo,original.undo+1);
 await page.locator('#undoBtn').tap();await page.waitForFunction(expected=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===JSON.stringify(expected),original.source,{timeout:10000});assert.deepEqual((await snapshot()).source,original.source);assert.deepEqual((await snapshot()).target,original.target);
 assert.deepEqual(errors,[]);console.log('PASS Object radial Surface Transform: source/target Pencil, finger Move→Rotate→Scale→Move, orbit/pinch no cycle, Pencil alias/drag, fixed target, native Apply and Undo.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
