import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:process.env.BOXLAB_NARROW_PEEK?{width:440,height:740}:process.env.BOXLAB_SPLIT_VIEW?{width:630,height:700}:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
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
 if(process.env.BOXLAB_NARROW_PEEK)await page.evaluate(()=>document.documentElement.classList.add('boxlab-left-handed'));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Block · array source');
 const layout=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager;
  return {objects:m.objects.map(o=>({id:o.id,source:o.sourceId??null,xyz:o.mesh.vertices.map(v=>v.toArray().map(n=>Math.round(n*1e10)/1e10||0))})),undo:__boxlabHistory.undoStack.length};
 });
 const outline=()=>page.evaluate(()=>{
  const records=[];
  __boxlabBridgeState.scene.traverseVisible(o=>{
   if(o.userData?.kind!=='boxlab-curve-outline')return;
   records.push({id:o.userData.objectId,active:o.userData.active,segments:o.geometry.getAttribute('instanceStart').count,weight:o.material.linewidth,depthTest:o.material.depthTest});
  });
  return records;
 });
 const display=async expectations=>{
  await page.waitForFunction(expected=>{
   const active=[];
   __boxlabBridgeState.scene.traverseVisible(o=>{if(o.userData?.kind==='boxlab-curve-outline')active.push(o.userData.active);});
   return expected===null?active.length===0:active.length===1&&active[0]===expected;
  },expectations?.active??null,{timeout:5000});
  const records=await outline();assert.deepEqual(records,expectations?[expectations]:[]);
 };
 const rasterGuide=active=>page.evaluate(active=>{
  const {renderer,scene,camera}=__boxlabBridgeState,points=__boxlabObjectManager.getObject(2).mesh.vertices;
  renderer.render(scene,camera);
  const source=renderer.domElement,probe=document.createElement('canvas');
  probe.width=source.width;probe.height=source.height;
  const ctx=probe.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
  for(let i=1;i<points.length;i++){
   const p=points[i-1].clone().lerp(points[i],.5).project(camera);
   if(Math.abs(p.x)>.98||Math.abs(p.y)>.98)continue;
   const at=ctx.getImageData(Math.round((p.x*.5+.5)*probe.width)-3,Math.round((.5-p.y*.5)*probe.height)-3,7,7).data;
   for(let j=0;j<at.length;j+=4){
    const [r,g,b]=[at[j],at[j+1],at[j+2]];
    if(active?r>210&&g>150&&g<237&&b<170:b>175&&g>145&&r<150)return true;
   }
  }
  return false;
 },active);
 await display({id:2,active:false,segments:16,weight:2.6,depthTest:true});
 assert(await rasterGuide(false),'inactive curve paints cyan pixels in the viewport');
 await page.locator('#objectBrowserBtn').tap();
 const curveRow=page.locator('#outlinerList [data-object-id="2"]');
 const blockRow=page.locator('#outlinerList [data-object-id="1"]');
 await curveRow.locator('.outliner-name').tap();
 await page.waitForFunction(()=>__boxlabObjectManager.activeId===2);
 await display({id:2,active:true,segments:16,weight:3.6,depthTest:false});
 assert(await rasterGuide(true),'selected curve paints gold pixels in the viewport');
 await page.locator('#cageToggle').evaluate(el=>{el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}));});
 await display({id:2,active:true,segments:16,weight:3.6,depthTest:false});
 await curveRow.locator('.outliner-visibility').evaluate(button=>button.click());
 await page.waitForFunction(()=>__boxlabObjectManager.getObject(2).visible===false);
 await display(null);
 await curveRow.locator('.outliner-visibility').evaluate(button=>button.click());
 await page.waitForFunction(()=>__boxlabObjectManager.getObject(2).visible===true);
 await display({id:2,active:true,segments:16,weight:3.6,depthTest:false});
 await page.locator('#cageToggle').evaluate(el=>{el.checked=true;el.dispatchEvent(new Event('change',{bubbles:true}));});
 await blockRow.locator('.outliner-name').tap();
 await display({id:2,active:false,segments:16,weight:2.6,depthTest:true});
 const objectDock=await page.locator('#objectBrowserPanel').boundingBox();
 const assertSideDock=async()=>{
   const host=page.locator('#boxlabToolSessionHost[data-modifier-dock="true"]');
   const r=await host.boundingBox();assert(r,'modifier uses the shared side dock');
   assert.equal(r.width,objectDock.width);assert.equal(r.x,objectDock.x);assert.equal(r.y,objectDock.y);
   const geometry=await host.evaluate(el=>{
     const v=document.querySelector('#viewportWrap').getBoundingClientRect();
     const c=document.elementFromPoint(v.left+v.width/2,v.top+v.height/2);
     return {overflow:el.scrollWidth>el.clientWidth+1,centreClear:!el.contains(c)};
   });
   assert.equal(geometry.overflow,false);if(!process.env.BOXLAB_NARROW_PEEK)assert.equal(geometry.centreClear,true);
 };
 await page.locator('#objectBrowserBtn').tap();
 console.log('Open Curve displays while inactive or selected, independent of cage, and follows object visibility PASS');
 const original=await layout();
 const launchArray=()=>page.evaluate(()=>__boxlabObjectRadialSession.launch('Array'));
 const guide=page.locator('#linearArrayGuide');
 async function chooseGuide(){
  assert(await launchArray());await guide.waitFor();
  await assertSideDock();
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
 if(process.env.BOXLAB_DOCK_ONLY||process.env.BOXLAB_SPLIT_VIEW||process.env.BOXLAB_NARROW_PEEK){
  const host=page.locator('#boxlabToolSessionHost');
  const footer=page.locator('#linearArrayApplyBtn');
  await page.locator('#linearArrayGuideAppearance > summary').tap();
  const slider=page.locator('#linearArrayGuideSize');
  await slider.scrollIntoViewIfNeeded();
  const r=await slider.boundingBox();assert(r.width>=48,'compact touch slider retains a usable track');
  const makeHiddenPreviewPoint=()=>page.evaluate(()=>{
    const {camera,scene,renderer}=__boxlabBridgeState;
    document.activeElement?.blur();
    const viewport=renderer.domElement.getBoundingClientRect();
    const dock=document.querySelector('#boxlabToolSessionHost').getBoundingClientRect();
    const obj=scene.getObjectByName('BoxLab Linear Array Endpoint Preview').children.find(o=>o.userData.arrayIndex&&!o.material.wireframe);
    const p=obj.position.clone().project(camera),u=(dock.x+dock.width*.5-viewport.x)/viewport.width,v=(dock.y+dock.height*.55-viewport.y)/viewport.height;
    // Shift projection only for the test: put a real preview copy behind the expanded dock.
    camera.setViewOffset(viewport.width,viewport.height,((p.x+1)*.5-u)*viewport.width,((1-p.y)*.5-v)*viewport.height,viewport.width,viewport.height);
  });
  const readPreview=()=>page.evaluate(()=>{
    const {camera,controls,scene,renderer}=__boxlabBridgeState;
    const rect=renderer.domElement.getBoundingClientRect(),group=scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
    const obj=group.children.find(o=>o.userData.arrayIndex&&!o.material.wireframe),p=obj.position.clone().project(camera);
    const x=rect.x+(p.x+1)*.5*rect.width,y=rect.y+(1-p.y)*.5*rect.height;
    const covered=document.querySelector('#boxlabToolSessionHost').contains(document.elementFromPoint(x,y));
    return {covered,scale:obj.scale.toArray(),xyz:camera.position.toArray(),target:controls.target.toArray(),view:{...camera.view}};
  });
  const touchSession=await page.context().newCDPSession(page);
  const touch=async(type,f)=>touchSession.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:r.x+f*r.width,y:r.y+r.height/2}]});
  const startValue=await slider.inputValue(),beforeDrag=await readPreview();
  await touch('touchStart',.43);
  for(const f of [.52,.62,.78])await touch('touchMove',f);
  await page.waitForFunction(v=>document.querySelector('#linearArrayGuideSize').value!==v,startValue,{timeout:3000});
  assert.notDeepEqual((await readPreview()).scale,beforeDrag.scale,'preview changes before lift');
  await touch('touchEnd');
  const adjusted=await slider.inputValue();
  await makeHiddenPreviewPoint();
  const prior=await readPreview();assert(prior.covered,'expanded dock covers the projected off-centre copy');
  const hide=host.getByRole('button',{name:'Hide controls'});
  await hide.tap();assert(await slider.isHidden());
  const during=await readPreview();assert.deepEqual(during,{...prior,covered:false});
  assert.deepEqual(await layout(),original,'peek does not write history or geometry');
  await host.getByRole('button',{name:'Show controls'}).tap();
  assert.equal(await slider.inputValue(),adjusted);assert.deepEqual(await readPreview(),prior);
  assert.equal(await footer.isVisible(),true);
  const hit=await footer.evaluate(el=>{
    const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  assert(hit,'Apply remains reachable while controls scroll');
  await page.locator('#linearArrayCancelBtn').tap();assert.deepEqual(await layout(),original);
  assert.equal(await host.getAttribute('data-modifier-dock'),null);
  assert.deepEqual(errors,[]);console.log('Modifier Peek: matched Objects dock, continuous touch preview, revealed off-centre copy, unchanged camera/draft, sticky Apply and Cancel PASS');
 }else{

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
 await display({id:2,active:false,segments:4,weight:2.6,depthTest:true});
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
 // The new editor must work on the 3D viewport, not in the drawing pad.
 await open('array-along-curve-1379.boxlab',file);
 const showCurveModifiers=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(el=>el.open))await page.locator('#modifiersDrawer > summary').tap();
 };
 if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
 await curveRow.locator('.outliner-name').tap();
 await showCurveModifiers();
 const editCurve=page.getByRole('button',{name:'Edit Curve',exact:true});
 const panel=page.locator('#curveProfilePanel'),handles=page.locator('#curveWorldHandles');
 const action=name=>panel.locator('[data-curve-action="'+name+'"]');
 const curveState=()=>page.evaluate(()=>({curve:__boxlabObjectManager.getObject(2).curveProfile,mesh:__boxlabObjectManager.getObject(2).mesh.vertices.map(v=>v.toArray()),undo:__boxlabHistory.undoStack.length}));
 const originalCurve=await curveState();
 await editCurve.tap();await handles.waitFor();
 await assertSideDock();
 assert(await page.locator('#totalGizmo').isHidden(),'object gizmo cannot cover curve handles');
 assert.equal(await page.locator('#curveProfilePad').count(),0);
 const preview=()=>page.evaluate(()=>{
  const view=__boxlabBridgeState.scene.getObjectByName('BoxLab Curve edit preview');
  return [...view.geometry.getAttribute('instanceStart').data.array];
 });
 const start=await preview();
 near(start[0],originalCurve.mesh[0][0]);near(start[1],originalCurve.mesh[0][1]);
 const hit=handles.locator('[data-curve-world-point="1"] .curve-hit');
 const centre=async()=>{
  await hit.waitFor();
  await hit.evaluate(el=>{if(!el.parentElement.hasAttribute('transform'))throw Error('Unprojected curve handle');});
  const b=await hit.boundingBox();assert(b&&b.width>=32&&b.height>=32);
  return {x:b.x+b.width/2,y:b.y+b.height/2};
 };
 const input=await page.context().newCDPSession(page);
 const coords=await centre();
 assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.classList.contains('curve-hit'),coords),'curve handle is the actual viewport hit target');
 const touch=(type,x,y)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
 const pen=(type,x,y)=>input.send('Input.dispatchMouseEvent',{type,x,y,pointerType:'pen',button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:1,force:type==='mouseReleased'?0:.5});
 await touch('touchStart',coords.x,coords.y);
 await touch('touchMove',coords.x+38,coords.y-35);
 await page.waitForFunction(()=>document.querySelector('#curveWorldHandles [data-dragging]')&&document.querySelector('#curveProfilePanel [data-curve-action="apply"]').disabled);
 assert.notDeepEqual(await preview(),start,'touch shows the reshape before lift');
 assert.deepEqual(await curveState(),originalCurve,'the live viewport edit does not write the scene');
 await touch('touchEnd');
 const moved=await centre();assert(Math.hypot(moved.x-coords.x,moved.y-coords.y)>30);
 await action('undo').tap();assert.deepEqual(await preview(),start);
 const cancelled=await centre();
 await touch('touchStart',cancelled.x,cancelled.y);
 await touch('touchMove',cancelled.x+25,cancelled.y-20);
 await touch('touchCancel');
 await page.waitForFunction(()=>!document.querySelector('#curveWorldHandles [data-dragging]'));
 assert.deepEqual(await preview(),start,'pointer cancellation restores the private curve');
 await action('cancel').tap();await handles.waitFor({state:'detached'});
 assert.deepEqual(await curveState(),originalCurve);
 await display({id:2,active:true,segments:16,weight:3.6,depthTest:false});
 await showCurveModifiers();
 await editCurve.tap();await handles.waitFor();
 const angle=await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());
 // Orbit empty viewport while the editing session stays open.
 await touch('touchStart',850,620);
 for(let i=1;i<=5;i++)await touch('touchMove',850+i*22,620+i*5);
 await touch('touchEnd');
 await page.waitForFunction(angle=>__boxlabBridgeState.camera.position.toArray().some((v,i)=>Math.abs(v-angle[i])>.001),angle);
 const pt=await centre();
 await pen('mousePressed',pt.x,pt.y);
 await pen('mouseMoved',pt.x+26,pt.y-51);
 await pen('mouseReleased',pt.x+26,pt.y-51);
 await action('apply').tap();await handles.waitFor({state:'detached'});
 const changed=await curveState();
 assert.equal(changed.undo,originalCurve.undo+1);
 assert(changed.curve.spatial);
 assert(changed.mesh.some(p=>Math.abs(p[2]-originalCurve.mesh[0][2])>.01),'Pencil moves the curve out of its original plane');
 for(const axis of [0,1,2]){
  near(changed.mesh[0][axis],originalCurve.mesh[0][axis]);near(changed.mesh.at(-1)[axis],originalCurve.mesh.at(-1)[axis]);
 }
 await page.locator('#undoBtn').tap();assert.deepEqual(await curveState(),originalCurve);
 await page.locator('#redoBtn').tap();assert.deepEqual(await curveState(),changed);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const [editedDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Spatial Curve result.boxlab',await fs.readFile(await editedDownload.path()));
 assert.deepEqual(await curveState(),{...changed,undo:0});
 assert(await page.evaluate(()=>__boxlabCurveProfile.eligible()),'reopened curve remains editable');
 console.log('Viewport Curve: touch/Pencil, live private preview, orbit for depth, Cancel and stroke cancellation, Apply, Undo/Redo, Save/Open PASS');

 // A guide with depth must enable Turn With Curve, not flatten or move it.
 const spatialFixture=await page.request.get(origin+'/tests/fixtures/array-along-3d-1385.boxlab');assert(spatialFixture.ok());
 await open('array-along-3d-1385.boxlab',await spatialFixture.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeId===1&&__boxlabObjectManager.getObject(2)?.name==='Open Curve · 3D guide');
 const spatialOriginal=await layout();
 await chooseGuide();
 const readTurns=()=>page.evaluate(()=>{
  const scene=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
  const vs=__boxlabObjectManager.getObject(2).mesh.vertices;
  const p=vs.map(v=>v.clone());
  return scene.children.filter(o=>o.userData.arrayIndex&&!o.material.wireframe).map(o=>{
   o.updateMatrix();return {q:o.quaternion.toArray(),heading:p[1].clone().sub(p[0]).normalize().applyQuaternion(o.quaternion).toArray(),xyz:__boxlabBridgeState.mesh.vertices.map(v=>v.clone().applyMatrix4(o.matrix).toArray())};
  });
 });
 assert((await readTurns()).every(x=>x.q[3]===1));
 assert(await page.locator('#linearArrayFollow').isEnabled(),'nonplanar guide enables turning');
 await followCurve.tap();
 const oriented3D=await readTurns();
 assert(oriented3D.some(x=>Math.abs(x.q[0])>.05||Math.abs(x.q[1])>.05),'out-of-plane rotation');
 const path3D=spatialOriginal.objects[1].xyz;
 const spans=path3D.slice(1).map((p,i)=>Math.hypot(...p.map((x,d)=>x-path3D[i][d])));
 const guideLength=spans.reduce((a,b)=>a+b,0);
 oriented3D.forEach((entry,i)=>{
  let distance=(i+1)*guideLength/3,segment=0;
  while(segment<spans.length-1&&distance>spans[segment])distance-=spans[segment++];
  const want=path3D[segment+1].map((x,d)=>(x-path3D[segment][d])/spans[segment]);
  entry.heading.forEach((x,d)=>near(x,want[d]));
 });
 await guideReverse.tap();assert(await page.locator('#linearArrayFollow').isChecked());
 assert.notDeepEqual(await readTurns(),oriented3D);
 await guideReverse.tap();assert.deepEqual(await readTurns(),oriented3D);
 assert.deepEqual(await layout(),spatialOriginal);
 await page.locator('#linearArrayApplyBtn').tap();
 const spatialApplied=await layout();
 assert.equal(spatialApplied.undo,spatialOriginal.undo+1);
 assert.deepEqual(spatialApplied.objects.slice(0,2),spatialOriginal.objects);
 for(const [i,item] of spatialApplied.objects.slice(2).entries()){
  item.xyz.forEach((p,v)=>p.forEach((x,d)=>near(x,oriented3D[i].xyz[v][d])));
 }
 await page.locator('#undoBtn').tap();assert.deepEqual(await layout(),spatialOriginal);
 await page.locator('#redoBtn').tap();assert.deepEqual(await layout(),spatialApplied);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const [spatialDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Spatial Curve Array.boxlab',await fs.readFile(await spatialDownload.path()));
 assert.deepEqual(await layout(),{...spatialApplied,undo:0});
 console.log('3D Curve Array: independent copies, tangent orientation, reverse, preview/apply parity, Undo/Redo, Save/Open PASS');

 // The same guide can now use the native linked-instance pool on request.
 const fixture3D=await spatialFixture.body();
 await open('array-along-3d-1385.boxlab',fixture3D);
 await page.evaluate(()=>{const m=__boxlabObjectManager,o=m.getObject(1);o.origin={...o.mesh.vertices[2]};});
 const initialLink=await layout();
 const link=page.locator('#linearArrayLinkGuide'),linkToggle=page.locator('label:has(#linearArrayLinkGuide)');
 const chooseLinked=async()=>{
  await chooseGuide();assert(!await link.isChecked(),'linked output is opt-in');
  await followCurve.tap();await linkToggle.tap();
  assert(await link.isChecked());
  await guideReverse.tap();assert(await link.isChecked());await guideReverse.tap();
 };
 await chooseLinked();await page.locator('#linearArrayCancelBtn').tap();assert.deepEqual(await layout(),initialLink);
 await chooseLinked();
 const linkedPreview=await readTurns();
 await page.locator('#linearArrayApplyBtn').tap();
 const linked=await layout(),sourceId=linked.objects[0].source;
 assert(await page.evaluate(()=>{
  const m=__boxlabObjectManager;
  return m.objects.filter(o=>o.sourceId).every(o=>o.mesh.vertices[2].distanceTo(o.origin)<1e-7);
 }),'custom source origin follows each instance placement');
 assert.match(sourceId,/^source-/,'original shares the native source');
 assert.equal(linked.undo,initialLink.undo+1);
 assert.deepEqual(linked.objects[1],initialLink.objects[1],'guide stays independent');
 linked.objects.slice(2).forEach((o,i)=>{
  assert.equal(o.source,sourceId);o.xyz.forEach((pt,j)=>pt.forEach((x,d)=>near(x,linkedPreview[i].xyz[j][d])));
 });
 await page.locator('#undoBtn').tap();assert.deepEqual(await layout(),initialLink);
 await page.locator('#redoBtn').tap();assert.deepEqual(await layout(),linked);
 const nativeRoundtrip=async name=>{
  if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
  if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
  await open(name,await fs.readFile(await download.path()));
 };
 // Activate and save a rotated peer to exercise recovered placement before export.
 const firstLinkedCopy=linked.objects[2].id;
 await page.evaluate(id=>{const m=__boxlabObjectManager;m.activate(id);m.saveActive();m.activate(1);},firstLinkedCopy);
 await nativeRoundtrip('Linked Curve Array.boxlab');
 assert.deepEqual(await layout(),{...linked,undo:0});
 await page.locator('#selectionModes [data-mode="vertex"]').tap();
 assert.equal(await page.evaluate(()=>__boxlabSelectionBridge.mode()),'vertex');
 const editPeers=await page.evaluate(()=>{
  const m=__boxlabObjectManager,live=__boxlabBridgeState.mesh;
  const before=m.objects.map(o=>o.mesh.vertices[0].clone());
  live.vertices[0].addScalar(.13);m.saveActive();
  const current=m.objects;
  return {changed:current.map((o,i)=>o.mesh.vertices[0].distanceTo(before[i])),
   matrices:current.filter(o=>o.sourceId).map(o=>[o.instanceMatrix[3],o.instanceMatrix[7],o.instanceMatrix[11],o.instanceMatrix[15]]),
   poolValid:m.validateBasicProjectLinks(current)};
 });
 assert(editPeers.poolValid);
 assert.deepEqual(editPeers.matrices,Array.from({length:4},()=>[0,0,0,1]));
 assert(editPeers.changed[0]>.1&&editPeers.changed.slice(2).every(n=>n>.1),'one component edit propagates to every instance');
 assert.equal(editPeers.changed[1],0,'the guide never changes');
 const editedLinked=await layout();
 await nativeRoundtrip('Edited Linked Curve Array.boxlab');
 assert.deepEqual(await layout(),{...editedLinked,undo:0});
 // Make Unique remains the native way to detach just one peer.
 const detached=await page.evaluate(id=>{
  const m=__boxlabObjectManager;m.activate(id);
  const before=m.getObject(id).mesh.vertices.map(v=>v.toArray());
  const ok=m.makeUnique(),after=m.getObject(id);
  return {ok,keptPlacement:after.mesh.vertices.every((v,i)=>v.toArray().every((n,d)=>Math.abs(n-before[i][d])<1e-8)),
   detached:!after.sourceId,remaining:m.objects.filter(o=>o.sourceId).length};
 },firstLinkedCopy);
 assert.deepEqual(detached,{ok:true,keptPlacement:true,detached:true,remaining:3});
 console.log('Linked Curve Array: opt-in, cancel, rotated instances, one Undo/Redo, shared edit and Save/Open, Make Unique PASS');

 // Five direct Curve authoring controls share the same private candidate.
 await open('array-along-curve-1379.boxlab',file);
 if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
 await curveRow.locator('.outliner-name').tap();
 await showCurveModifiers();
 await editCurve.tap();await handles.waitFor();
 const untouched=await curveState(),knotCount=()=>handles.locator('[data-curve-world-point]').count();
 assert(await action('insert').isDisabled());assert(await action('remove').isDisabled());
 const originCount=await knotCount();
 await page.evaluate(()=>{
  const {camera,controls}=__boxlabBridgeState;
  camera.position.set(0,0,11);controls.target.set(0,0,0);controls.update();camera.updateMatrixWorld(true);
 });
 await action('ghost').tap();
 const ghostState=()=>page.evaluate(()=>{
  const g=__boxlabBridgeState.scene.getObjectByName('BoxLab Curve original ghost');
  return g?{visible:g.visible,dashed:g.material.dashed,segments:g.geometry.getAttribute('instanceStart').count,
   xyz:[...g.geometry.getAttribute('instanceStart').data.array]}:null;
 });
 const baselineGhost=await ghostState();assert(baselineGhost?.visible&&baselineGhost.dashed&&baselineGhost.segments===16);
 assert.equal(await action('ghost').getAttribute('aria-pressed'),'true');
 await hit.tap();assert.equal(await handles.locator('[data-selected]').getAttribute('data-curve-world-point'),'1');
 assert(!await action('insert').isDisabled()&&!await action('remove').isDisabled());
 assert.deepEqual(await curveState(),untouched,'tap to select cannot change the saved curve');
 await action('drag-plane').selectOption('xy');
 const xyStart=await preview(),xyPos=await centre();
 await pen('mousePressed',xyPos.x,xyPos.y);
 await pen('mouseMoved',xyPos.x+32,xyPos.y-26);
 await pen('mouseReleased',xyPos.x+32,xyPos.y-26);
 const xyMoved=await preview();assert.notDeepEqual(xyMoved,xyStart);
 for(let i=2;i<xyMoved.length;i+=3)near(xyMoved[i],xyStart[i]);
 assert.deepEqual(await ghostState(),baselineGhost,'ghost never reflects the edited result');
 await action('insert').tap();
 assert.equal(await knotCount(),originCount+1);
 assert.equal(await handles.locator('[data-selected]').getAttribute('data-curve-world-point'),'2');
 await action('remove').tap();assert.equal(await knotCount(),originCount);assert.deepEqual(await preview(),xyMoved);
 await action('undo').tap();assert.equal(await knotCount(),originCount+1);
 await action('ghost').tap();assert(!(await ghostState()).visible);
 await action('apply').tap();await handles.waitFor({state:'detached'});
 assert.equal(await ghostState(),null,'ghost is removed with the editor');
 const five=await curveState();
 assert.equal(five.undo,untouched.undo+1);assert.equal(five.curve.points.length,originCount+1);
 assert(five.curve.points.every(p=>Math.abs(p.z)<1e-8));
 await page.locator('#undoBtn').tap();assert.deepEqual(await curveState(),untouched);
 await page.locator('#redoBtn').tap();assert.deepEqual(await curveState(),five);
 await nativeRoundtrip('Curve authoring bundle.boxlab');
 assert.deepEqual(await curveState(),{...five,undo:0});
 console.log('Five-part Curve editor: tap-select, add/remove, world plane drag, original ghost, Undo and Save/Open PASS');

 // The 3D layout can ramp size/roll without moving a single placement.
 await open('array-along-3d-1385.boxlab',fixture3D);
 const shapeOriginal=await layout();
 await chooseGuide();
 const stylePanel=page.locator('#linearArrayGuideAppearance'),
  size=page.locator('#linearArrayGuideSize'),sizeExact=page.locator('#linearArrayGuideSizeExact'),
  twist=page.locator('#linearArrayGuideTwist'),twistExact=page.locator('#linearArrayGuideTwistExact'),
  resetShape=page.locator('#linearArrayResetAppearance');
 await stylePanel.locator('summary').tap();
 assert(await twist.isDisabled());assert(await resetShape.isDisabled());
 await followCurve.tap();assert(await twist.isEnabled());
 const readPose=()=>page.evaluate(()=>{
  const group=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview'),mesh=__boxlabBridgeState.mesh;
  const type=mesh.vertices[0].constructor,anchor=new type();
  for(const axis of ['x','y','z']){const vv=mesh.vertices.map(v=>v[axis]);anchor[axis]=(Math.min(...vv)+Math.max(...vv))/2;}
  const points=group.getObjectByName('BoxLab Array copy centres');
  return {points:points?[...points.geometry.getAttribute('position').array]:null,
   copies:group.children.filter(o=>o.userData.arrayIndex&&!o.material.wireframe).map(o=>{
    o.updateMatrix();return {scale:o.scale.x,q:o.quaternion.toArray(),
     centre:anchor.clone().applyMatrix4(o.matrix).toArray(),
     xyz:mesh.vertices.map(v=>v.clone().applyMatrix4(o.matrix).toArray())};
   })};
 });
 const basePose=await readPose();assert.equal(basePose.points,null);
 await page.locator('label:has(#linearArrayGuideCentres)').tap();
 const marked=await readPose();assert.equal(marked.points.length,12);
 marked.copies.forEach((p,i)=>p.centre.forEach((v,d)=>near(v,marked.points[(i+1)*3+d])));
 await size.fill('140');assert.equal(await sizeExact.inputValue(),'140');
 await set(sizeExact,150);assert.equal(await size.inputValue(),'150');
 await set(twistExact,90);assert.equal(await twist.inputValue(),'90');
 await set(twistExact,181);assert.equal(await twistExact.inputValue(),'90');
 const shaped=await readPose();
 assert.deepEqual(shaped.copies.map(c=>c.scale),[1+1/6,1+1/3,1.5]);
 shaped.copies.forEach((p,i)=>p.centre.forEach((v,d)=>near(v,basePose.copies[i].centre[d])));
 assert.notDeepEqual(shaped.copies.map(c=>c.q),basePose.copies.map(c=>c.q));
 await resetShape.tap();
 assert.equal(await sizeExact.inputValue(),'100');assert.equal(await twistExact.inputValue(),'0');
 assert.deepEqual((await readPose()).copies,basePose.copies);assert.deepEqual((await readPose()).points,marked.points);
 await set(sizeExact,150);await set(twistExact,90);await linkToggle.tap();
 await page.locator('#linearArrayApplyBtn').tap();
 const shapeApplied=await layout();
 const shapeId=shapeApplied.objects[0].source;assert.match(shapeId,/^source-/);
 assert.equal(shapeApplied.undo,shapeOriginal.undo+1);
 shapeApplied.objects.slice(2).forEach((obj,i)=>{
  assert.equal(obj.source,shapeId);
  obj.xyz.forEach((p,j)=>p.forEach((v,d)=>near(v,shaped.copies[i].xyz[j][d])));
 });
 await page.locator('#undoBtn').tap();assert.deepEqual(await layout(),shapeOriginal);
 await page.locator('#redoBtn').tap();assert.deepEqual(await layout(),shapeApplied);
 await nativeRoundtrip('Shaped linked Curve Array.boxlab');
 assert.deepEqual(await layout(),{...shapeApplied,undo:0});
 await open('array-around-loop-1382.boxlab',await loopFile.body());
 await chooseGuide();await stylePanel.locator('summary').tap();
 assert(await sizeExact.isHidden()&&await twistExact.isHidden(),'loop never has a discontinuous size or twist ramp');
 await page.locator('label:has(#linearArrayGuideCentres)').tap();
 assert.equal((await readPose()).points.length,12);
 await page.locator('#linearArrayCancelBtn').tap();
 console.log('Curve Array appearance: live size, twist, exact validation, centres and Reset; linked Apply/Undo/Save and closed-loop guard PASS');
 assert.deepEqual(errors,[]);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
