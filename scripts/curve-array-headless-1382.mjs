import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.addInitScript(()=>sessionStorage.setItem("boxlab.compact-layout.v1","1"));
 await page.goto(origin,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 page.on('dialog',dialog=>dialog.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')).catch(async e=>{throw Error(await page.locator("#projectAuditResult").textContent(),{cause:e});});
  if(await page.evaluate(()=>__boxlabSelectionBridge.mode())!=='object')await page.locator('#selectionModes [data-mode="object"]').tap();
 };
 const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`expected ${b}, got ${a}`);
 const set=async(l,v)=>{await l.fill(String(v));await l.press('Enter');};
 const guideFixture=await page.request.get(origin+'/tests/fixtures/array-along-curve-1379.boxlab');assert(guideFixture.ok());
 const file=await guideFixture.body();await open('array-along-curve-1379.boxlab',file);
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Block · array source');
 const layout=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager;
  return {objects:m.objects.map(o=>({id:o.id,source:o.sourceId??null,xyz:o.mesh.vertices.map(v=>v.toArray().map(n=>Math.round(n*1e10)/1e10||0))})),undo:__boxlabHistory.undoStack.length};
 });
 const original=await layout();
 const launchArray=()=>page.evaluate(()=>__boxlabObjectRadialSession.launch('Array'));
 const guide=page.locator('#linearArrayGuide');
 async function chooseGuide(){
  assert(await launchArray());await guide.waitFor();
  await guide.selectOption('2');
  assert(await page.locator('#linearArraySpacing').isHidden());
  await page.locator('#linearArrayCountMore').tap();await page.locator('#linearArrayCountMore').tap();
  assert.match(await page.locator('#linearArrayAlongHint').textContent(),/between copies along the curve/);
 }
 await chooseGuide();
 const positions=await page.evaluate(()=>{
  const scene=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
  return scene.children.filter(o=>o.userData.arrayIndex&&!o.material.wireframe).map(o=>o.position.toArray());
 });
 assert.equal(positions.length,3);assert(positions[0][1]>positions.at(-1)[1]+.3,'preview visibly bends');
 const guideStep=page.locator('#linearArrayGuidePitch'),guideReverse=page.locator('#linearArrayReverseGuide');
 const guideFit=page.locator('#linearArrayFitGuide');
 const vertices=original.objects[1].xyz;
 const length=vertices.reduce((n,p,i)=>i?n+Math.hypot(...p.map((v,d)=>v-vertices[i-1][d])):0,0);
 const endX=()=>page.evaluate(()=>{
  const scene=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
  return scene.children.find(o=>o.userData.arrayEndpoint&&!o.material.wireframe).position.x;
 });
 assert(await guideFit.isDisabled());
 await guideReverse.tap();near(await endX(),-positions.at(-1)[0]);
 const step=length*.31;
 await set(guideStep,step);assert.equal(await page.locator('#linearArrayCount').inputValue(),'4');
 near(Number(await guideStep.inputValue()),step);
 assert.match(await page.locator('#linearArrayAlongHint').textContent(),/unused at end/);
 const fixedEnd=await endX();assert(fixedEnd> -positions.at(-1)[0]);
 await set(guideStep,length/30);near(Number(await guideStep.inputValue()),step);near(await endX(),fixedEnd);
 await guideFit.tap();near(await endX(),-positions.at(-1)[0]);
 await guideReverse.tap();near(await endX(),positions.at(-1)[0]);
 await set(guideStep,step);await page.locator('#linearArrayCountMore').tap();assert(await guideFit.isDisabled());
 near(Number(await guideStep.inputValue()),length/4);
 await page.locator('#linearArrayCountLess').tap();near(await endX(),positions.at(-1)[0]);
 assert.deepEqual(await layout(),original,'guide preview is private');
 await page.locator('#linearArrayCancelBtn').tap();assert.deepEqual(await layout(),original);
 await chooseGuide();
 const followCurve=page.locator('label:has(#linearArrayFollow)');
 await followCurve.tap();assert(await page.locator('#linearArrayFollow').isChecked());
 const oriented=await page.evaluate(()=>{
  const scene=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
  const fills=scene.children.filter(o=>o.userData.arrayIndex&&!o.material.wireframe);
  return fills.map(o=>{o.updateMatrix();return {angle:o.quaternion.angleTo(new o.quaternion.constructor()),xyz:__boxlabBridgeState.mesh.vertices.map(v=>v.clone().applyMatrix4(o.matrix).toArray())};});
 });
 assert(oriented.some(p=>p.angle>.2));
 for(const [i,obj] of oriented.entries()){
  for(let axis=0;axis<3;axis++){
   const mid=(Math.min(...obj.xyz.map(p=>p[axis]))+Math.max(...obj.xyz.map(p=>p[axis])))/2;
   const srcMid=(Math.min(...original.objects[0].xyz.map(p=>p[axis]))+Math.max(...original.objects[0].xyz.map(p=>p[axis])))/2;
   near(mid,srcMid+positions[i][axis]);
  }
 }
 await page.locator('#linearArrayApplyBtn').tap();const committed=await layout();
 assert.equal(committed.objects.length,5);assert.equal(committed.undo,original.undo+1);
 committed.objects[0].xyz.forEach((p,v)=>p.forEach((n,d)=>near(n,original.objects[0].xyz[v][d])));
 assert.deepEqual(committed.objects[1],original.objects[1]);
 for(const [i,copy] of committed.objects.slice(2).entries()){
  assert.equal(copy.source,null);
  copy.xyz.forEach((p,v)=>p.forEach((n,d)=>near(n,oriented[i].xyz[v][d])));
 }
 await page.locator('#undoBtn').tap();assert.deepEqual(await layout(),original);
 await page.locator('#redoBtn').tap();assert.deepEqual(await layout(),committed);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const pendingGuideDownload=page.waitForEvent('download').catch(()=>null);
 await page.locator('#projectSaveBasicBtn').tap();
 const audit=await page.locator('#projectAuditResult').textContent();
 assert.match(audit,/download requested/,audit);
 const guideDownload=await pendingGuideDownload;assert(guideDownload,audit);
 const guideSaved=await fs.readFile(await guideDownload.path());
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Array along Curve result.boxlab',guideSaved);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5&&__boxlabHistory.undoStack.length===0);
 assert.deepEqual(await layout(),{...committed,undo:0});
 console.log('Array along open Curve: reverse, exact step, fit-to-ends and orientation match editable copy preview and preserve source/guide, Cancel, Undo/Redo and Save/Open PASS');

 const loopFile=await page.request.get(origin+'/tests/fixtures/array-around-loop-1382.boxlab');assert(loopFile.ok());
 await open('array-around-loop-1382.boxlab',await loopFile.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Block · array source'&&__boxlabObjectManager.objects.length===2);
 const loopOriginal=await layout();
 await chooseGuide();
 assert.match(await page.locator('#linearArrayAlongHint').textContent(),/^Loop: 12 units.*3 between.*closing step 3/);
 const offsets=()=>page.evaluate(()=>__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview').children.filter(o=>o.userData.arrayIndex&&!o.material.wireframe).map(o=>o.position.toArray().map(n=>Math.round(n*1e8)/1e8||0)));
 assert.deepEqual(await offsets(),[[3,0,0],[4,2,0],[1,2,0]]);
 await guideReverse.tap();assert.deepEqual(await offsets(),[[1,2,0],[4,2,0],[3,0,0]]);
 await guideReverse.tap();
 await set(guideStep,5);assert.equal(await page.locator('#linearArrayCount').inputValue(),'3');
 assert.deepEqual(await offsets(),[[4,1,0],[0,2,0]]);
 assert.match(await page.locator('#linearArrayAlongHint').textContent(),/closing step 2/);
 assert.equal(await guideFit.textContent(),'Fit Count Around Loop');
 await guideFit.tap();
 assert.deepEqual(await offsets(),[[4,0,0],[2,2,0]]);
 await page.locator('#linearArrayCountMore').tap();
 await set(guideStep,3);assert.equal(await page.locator('#linearArrayCount').inputValue(),'4','exact divisors must not duplicate the start');
 assert.deepEqual(await offsets(),[[3,0,0],[4,2,0],[1,2,0]]);
 await followCurve.tap();
 await page.locator('#linearArrayApplyBtn').tap();const loopApplied=await layout();
 assert.equal(loopApplied.objects.length,5);assert.equal(loopApplied.undo,1);
 assert.deepEqual(loopApplied.objects.slice(0,2),loopOriginal.objects);
 await page.locator('#undoBtn').tap();assert.deepEqual(await layout(),loopOriginal);
 await page.locator('#redoBtn').tap();assert.deepEqual(await layout(),loopApplied);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const [loopDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const loopSaved=await fs.readFile(await loopDownload.path());
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Array around closed Curve result.boxlab',loopSaved);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5&&__boxlabHistory.undoStack.length===0);
 assert.deepEqual(await layout(),{...loopApplied,undo:0});
 console.log('Closed Curve Array: even lap, reverse, exact step and closing step, no seam duplicate, turning, Undo/Redo and Save/Open PASS');
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
