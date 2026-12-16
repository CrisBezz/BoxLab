import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.addInitScript(()=>sessionStorage.setItem("boxlab.compact-layout.v1","1"));
 await page.goto(origin,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const modal=page.locator('#componentBrushMenu'),gizmo=page.locator('#totalGizmo');
 for(const compact of [false,true]){
  if(compact){
   await page.setViewportSize({width:390,height:844});
   await page.waitForFunction(()=>document.documentElement.classList.contains('boxlab-compact-ui'));
  }
  await page.locator('#selectionModes [data-mode="edge"]').tap();
  await page.evaluate(()=>__boxlabSelectionBridge.set('edge',[0]));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.evaluate(()=>__boxlabTotalGizmo.setHubState('tools'));
  const brush=gizmo.locator('[data-ring-mode="edge"] .tg-brush-sector');
  await brush.waitFor({timeout:6000});
  for(const type of ['edge','vertex','face']){
   const css=await gizmo.locator(`[data-ring-mode="${type}"] .tg-brush-sector`).evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
   assert.match(css,/^url\("data:image\/svg\+xml,/,`${type}: brush pseudo-element must have the shared graphic`);
  }
  await brush.tap();await modal.waitFor();
  assert(await modal.locator('#componentSmoothBrush').isVisible());
  assert(await modal.locator('#componentRelaxBrush').isVisible());
  await modal.locator('#componentBrushClose').tap();
 }
 await page.setViewportSize({width:1366,height:900});
 let dismissConfirm=false;page.on("dialog",dialog=>dismissConfirm?dialog.dismiss():dialog.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')).catch(async e=>{throw Error(await page.locator("#projectAuditResult").textContent(),{cause:e});});
  if(await page.evaluate(()=>__boxlabSelectionBridge.mode())!=='object')await page.locator('#selectionModes [data-mode="object"]').tap();
 };
 const sample=await page.request.get(origin+'/tests/fixtures/modifier-sources-1360.boxlab');assert(sample.ok());
 await open('modifier-sources-1360.boxlab',await sample.body());

 const edit=page.locator('#modifierEditSourceBtn'),card=page.locator('#modifierSourceCard'),bake=page.locator('#bakeModifiersBtn');
 const showModifiers=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
  await bake.waitFor({state:'visible'});
 };
 const snap=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,o=m.activeObject();
  return {id:o.id,xyz:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces,
   array:o.arrayRecipe||null,curve:o.curveProfile||null,boolean:o.booleanRecipe||null,undo:__boxlabHistory.undoStack.length};
 });
 const baseline=await snap();assert.equal(baseline.array.count,3);
 await showModifiers();await page.getByRole('button',{name:'Edit Array',exact:true}).waitFor();
 assert.equal(await page.locator('#modifierStackStages').textContent(),'Live Array');
 await edit.tap();await page.locator('#linearArraySession').waitFor();
 assert(await page.locator('#linearArraySourceBtn').isVisible());
 assert(await page.locator('#linearArrayConvertBtn').isVisible());
 await page.locator('#linearArrayCancelBtn').tap();assert.deepEqual(await snap(),baseline);
 await showModifiers();await edit.tap();
 const spacing=page.locator('#linearArraySpacing'),span=page.locator('#linearArraySpan');
 const keep=page.locator('#linearArrayKeepSpacing'),more=page.locator('#linearArrayCountMore'),less=page.locator('#linearArrayCountLess');
 const setSpacing=async value=>{await spacing.fill(String(value));await spacing.press('Enter');};
 const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`expected ${b}, got ${a}`);
 const readSpan=async()=>Number(await span.inputValue());
 assert.equal(await keep.isChecked(),false);
 await page.locator('[data-array-move="x"]').tap();
 await setSpacing(3.25);near(await readSpan(),6.5);
 await more.tap();near(await readSpan(),6.5);near(Number(await spacing.inputValue()),6.5/3);
 await page.locator('label:has(#linearArrayKeepSpacing)').tap();assert(await keep.isChecked());
 await setSpacing(3.25);await more.tap();near(await readSpan(),13);
 await less.tap();near(await readSpan(),9.75);
 const range=page.locator('#linearArrayCount');
 await range.scrollIntoViewIfNeeded();
 const r=await range.boundingBox(),cdp=await page.context().newCDPSession(page),target=r.x+.4*r.width;
 for(const type of ['mousePressed','mouseReleased'])await cdp.send('Input.dispatchMouseEvent',{type,x:target,y:r.y+r.height/2,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,pointerType:'pen',force:.5});
 assert.equal(await range.inputValue(),'6');near(await readSpan(),16.25);near(Number(await spacing.inputValue()),3.25);
 await setSpacing(-1);near(await readSpan(),16.25);near(Number(await spacing.inputValue()),3.25);
 const set=async(locator,value)=>{await locator.fill(String(value));await locator.press('Enter');};
 const xForm=page.locator('[data-array-value="x"]');
 const reverse=page.locator('#linearArrayReverseBtn'),reset=page.locator('#linearArrayResetEndBtn');
 const endpointX=()=>page.evaluate(()=>__boxlabLinearArray.endpoint.x);
 await set(span,12.5);near(await endpointX(),12.5);near(Number(await spacing.inputValue()),2.5);
 await set(span,0);near(await readSpan(),12.5);near(await endpointX(),12.5);
 await reverse.tap();near(await endpointX(),-12.5);near(await readSpan(),12.5);
 await reverse.tap();near(await endpointX(),12.5);
 await reverse.tap();
 await page.locator('[data-array-transform="rotate"]').tap();await xForm.fill('60');await xForm.blur();
 await page.locator('[data-array-transform="scale"]').tap();await xForm.fill('1.5');await xForm.blur();
 await page.locator('[data-array-transform="rotate"]').tap();near(Number(await xForm.inputValue()),60);
 await page.locator('[data-array-transform="scale"]').tap();near(Number(await xForm.inputValue()),1.5);
 assert(!(await reset.isDisabled()));
 const signature=()=>page.evaluate(()=>{
  const p=__boxlabBridgeState.scene.getObjectByName('BoxLab Linear Array Endpoint Preview');
  return p.children.find(x=>x.userData.arrayEndpoint).matrix.elements.slice();
 });
 assert(await page.locator('#linearArrayGap').isDisabled());
 const transformed=await signature();
 await reset.tap();assert(await reset.isDisabled());assert.notDeepEqual(await signature(),transformed);
 near(Number(await xForm.inputValue()),1);near(await endpointX(),-12.5);
 await page.locator('[data-array-transform="rotate"]').tap();near(Number(await xForm.inputValue()),0);
 const gap=page.locator('#linearArrayGap'),zeroGap=page.locator('#linearArrayZeroGap');
 assert(!(await gap.isDisabled()));
 const width=await page.evaluate(()=>{
  const recipe=__boxlabObjectManager.activeObject().arrayRecipe;
  const points=recipe.source.vertices;
  return Math.max(...points.map(p=>p[0]))-Math.min(...points.map(p=>p[0]));
 });
 await zeroGap.tap();near(Number(await gap.inputValue()),0);near(await endpointX(),-5*width);
 await set(gap,.35);near(Number(await spacing.inputValue()),width+.35);near(await endpointX(),-5*(width+.35));
 await set(gap,-width-1);near(Number(await gap.inputValue()),.35);near(await endpointX(),-5*(width+.35));
 assert.deepEqual(await snap(),baseline,'spacing controls do not edit the live object before Apply');
 await page.locator('#linearArrayApplyBtn').tap();
 const spaced=await snap();
 assert.equal(spaced.array.count,6);
 near(spaced.array.endpoint[0],-5*(width+.35));
 assert.deepEqual(spaced.array.rotation,[0,0,0]);assert.deepEqual(spaced.array.scale,[1,1,1]);
 assert.equal(spaced.undo,baseline.undo+1);
 await showModifiers();await edit.tap();
 near(Number(await spacing.inputValue()),width+.35);near(Number(await gap.inputValue()),.35);near(await endpointX(),-5*(width+.35));assert.equal(await keep.isChecked(),false);
 await page.locator('#linearArrayCancelBtn').tap();assert.deepEqual(await snap(),spaced);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),baseline);
 console.log('Array spacing, fixed END, keep spacing, touch ±1, Pencil Count, exact span, reverse, reset END, exact gap, zero gap, invalid input, native reopen and one Undo PASS');

 await showModifiers();await edit.tap();await page.locator('#linearArrayConvertBtn').tap();
 const baked=await snap();assert.deepEqual({...baked,xyz:baseline.xyz,array:baseline.array,undo:baseline.undo},baseline);assert.equal(baked.array,null);
 assert(baked.xyz.length===baseline.xyz.length&&baked.xyz.every((v,i)=>v.every((x,j)=>Math.abs(x-baseline.xyz[i][j])<1e-9)));
 assert.equal(baked.undo,baseline.undo+1);
 await showModifiers();await card.waitFor({state:'hidden'});
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),baseline);
 const activate=async id=>page.evaluate(id=>__boxlabObjectManager.activate(id),id);
 await showModifiers();
 await activate(2);const curve=await snap();assert(curve.curve);
 // Activation/selection cleanup can dispatch deferred drawer changes. The
 // open Modifiers tab must stay available without another tap to reopen it.
 const curveShortcut=page.getByRole('button',{name:'Edit Curve',exact:true});
 await curveShortcut.waitFor();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert(await curveShortcut.isVisible(),'Object activation must keep the open Modifiers tab');
 await page.getByRole('button',{name:'Edit Curve',exact:true}).waitFor();
 await edit.tap();assert.equal(await page.locator('#curveProfilePanel .boxlab-tool-session-title').textContent(),'Edit Curve');
 await page.locator('#curveProfilePanel [data-curve-action="cancel"]').tap();
 assert.deepEqual(await snap(),curve);

 // Exercise a real solved Boolean with present sources, then the same result
 // with its cutter locked. The latter must never launch a new Boolean.
 const project=await page.evaluate(async()=>{
  const {EditableMesh}=await import('./src/mesh.js'),{encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  const a=EditableMesh.cube(1),b=EditableMesh.cube(.65);b.vertices.forEach(v=>v.addScalar(.24));
  const r=__boxlabBooleanPrototype.buildResult(a,b,'difference');if(!r.ok)throw Error(r.reason);
  const settings={subd:false,mirror:{x:false,y:false,z:false},subdLevel:1,cage:true};
  const aa={id:11,name:'Boolean Base',mesh:a,settings,visible:false},bb={id:12,name:'Boolean Cutter',mesh:b,settings,visible:false};
  const result={id:13,name:'Boolean Cut',mesh:r.mesh,settings};
  __boxlabEditableBoolean.record(result,{kind:'objects',active:aa,other:bb},'difference');
  return encodeBoxlabScene({activeId:13,selected:[13],objects:[aa,bb,result],groups:{names:[],collapsed:[]}});
 });
 await open('Boolean-practice.boxlab',Buffer.from(JSON.stringify(project)));
 const beforeBool=await snap();assert(beforeBool.boolean);
 await showModifiers();await page.getByRole('button',{name:'Edit Boolean',exact:true}).waitFor();
 await edit.tap();await page.locator('#editableBooleanPanel').waitFor();
 assert.equal(await page.evaluate(()=>__boxlabObjectManager.activeId),11);
 await page.locator('#editableBooleanCancel').tap();
 assert.deepEqual(await snap(),beforeBool);
 await page.evaluate(()=>{const m=__boxlabObjectManager,o=m.objects.find(o=>o.id===12);o.locked=true;});
 await showModifiers();await page.waitForFunction(()=>document.querySelector('#modifierEditSourceBtn').disabled);
 assert.match(await page.locator('#modifierSourceHint').textContent(),/sources must be present, independent, unlocked/);
 await page.locator('label:has(input[data-mirror-axis="x"])').tap();
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersHint').textContent.includes('Boolean still'));
 assert(await bake.isDisabled());assert.equal((await snap()).boolean.aId,11);
 assert(await page.locator('#modifierBooleanConvert').isDisabled());

 // Verify both conversion routes with the same downloadable practice project.
 const booleanFile='boolean-to-mesh-1368.boxlab';
 const booleanFixture=await page.request.get(origin+'/tests/fixtures/'+booleanFile);assert(booleanFixture.ok());
 await open(booleanFile,await booleanFixture.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Notched block');
 await showModifiers();
 const freeze=page.locator('#modifierBooleanConvert'),reveal=page.locator('#modifierBooleanReveal');
 await freeze.waitFor();
 assert.match(await page.locator('#modifierBooleanSources').textContent(),/Base block \(hidden\).*Notch cutter \(hidden\)/);
 const readBoolean=()=>page.evaluate(()=>{
  const s=__boxlabObjectHistory.capture();
  return {active:s.activeId,undo:__boxlabHistory.undoStack.length,objects:s.objects.map(o=>({
    id:o.id,mesh:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,visible:o.visible,settings:o.settings,recipe:o.booleanRecipe}))};
 });
 await page.locator('label:has(#subdToggle)').tap();const liveBoolean=await readBoolean();
 assert(liveBoolean.objects[2].settings.subd);assert(await bake.isDisabled());
 dismissConfirm=true;await freeze.tap();assert.deepEqual(await readBoolean(),liveBoolean);
 dismissConfirm=false;await freeze.tap();const frozen=await readBoolean();
 const expected=structuredClone(liveBoolean);expected.undo++;expected.objects[2].recipe=null;
 assert.deepEqual(frozen,expected);assert(!await bake.isDisabled());
 await bake.tap();assert((await readBoolean()).objects[2].faces.length>frozen.objects[2].faces.length);
 await page.locator('#undoBtn').tap();assert.deepEqual(await readBoolean(),frozen);
 await page.locator('#undoBtn').tap();assert.deepEqual(await readBoolean(),liveBoolean);
 await reveal.tap();const revealed=await readBoolean();
 expected.objects[0].visible=expected.objects[1].visible=true;
 assert.deepEqual(revealed,expected);
 await page.locator('#undoBtn').tap();assert.deepEqual(await readBoolean(),liveBoolean);
 await page.locator('#redoBtn').tap();assert.deepEqual(await readBoolean(),revealed);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const [boolDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const boolSaved=await fs.readFile(await boolDownload.path());
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Converted Boolean.boxlab',boolSaved);
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Notched block'&&__boxlabHistory.undoStack.length===0);
 assert.deepEqual(await readBoolean(),{...revealed,undo:0});
 // Start a clean scene and exercise the native linked transaction without
 // relying on the live Array or Boolean result as a linked source.
 const grid=await page.request.get(origin+'/tests/fixtures/whole-mesh-refine-1339.boxlab');assert(grid.ok());
 await open('plain-grid.boxlab',await grid.body());
 await page.waitForFunction(()=>__boxlabBridgeState.mesh.vertices.length===225&&!__boxlabObjectManager.activeObject().booleanRecipe);
 const links=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager;
  return {id:m.activeId,links:m.objects.map(o=>[o.id,o.sourceId??null]),geometry:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),history:__boxlabHistory.undoStack.length};
 });
 assert(await page.evaluate(()=>!!__boxlabObjectManager.linkedDuplicate()));
 assert(await page.evaluate(()=>!!__boxlabObjectManager.linkedDuplicate()));
 const linked=await links();assert.equal(linked.links.length,3);assert(linked.links.every(([,s])=>s&&s===linked.links[0][1]));
 await showModifiers();
 const unique=page.locator('#modifierMakeUnique');
 dismissConfirm=true;await unique.tap();assert.deepEqual(await links(),linked);
 dismissConfirm=false;await unique.tap();
 const independent=await links();assert.equal(independent.history,linked.history+1);
 // The native evaluator reapplies the existing instance matrix; allow only
 // the same roundoff tolerance as the converted Array check earlier.
 const samePlacement=(a,b)=>assert(a.length===b.length&&a.every((v,i)=>v.every((x,j)=>Math.abs(x-b[i][j])<1e-9)));
 samePlacement(independent.geometry,linked.geometry);
 assert.deepEqual(independent.links,linked.links.map(([id,key])=>[id,id===linked.id?null:key]));
 assert(!await unique.isVisible());
 await page.locator('#undoBtn').tap();const restoredLinks=await links();
 samePlacement(restoredLinks.geometry,linked.geometry);
 assert.deepEqual({...restoredLinks,geometry:linked.geometry},linked);
 await unique.waitFor();
 const balloonFile='balloon-to-mesh-1367.boxlab';
 const balloonFixture=await page.request.get(origin+'/tests/fixtures/'+balloonFile);assert(balloonFixture.ok());
 await open(balloonFile,await balloonFixture.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.curveProfile?.output==='balloon');
 const balloonState=()=>page.evaluate(()=>{
  const s=__boxlabObjectHistory.capture();
  return {active:s.activeId,selected:s.selected,undo:__boxlabHistory.undoStack.length,
   objects:s.objects.map(o=>({id:o.id,visible:o.visible,profile:o.curveProfile,settings:o.settings,
     vertices:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,faceGroups:o.mesh.faceGroups,creases:[...o.mesh.creases]}))};
 });
 await showModifiers();
 const convert=page.locator('#modifierBalloonConvert'),copy=page.locator('#modifierBalloonCopy');
 await convert.waitFor();
 const initialBalloon=await balloonState();
 await page.locator('label:has(#subdToggle)').tap();
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersHint').textContent.includes('Convert the Balloon'));
 assert(await bake.isDisabled());
 const liveBalloon=await balloonState();assert(liveBalloon.objects[0].settings.subd);
 dismissConfirm=true;await convert.tap();assert.deepEqual(await balloonState(),liveBalloon);
 dismissConfirm=false;await convert.tap();
 const converted=await balloonState();
 assert.equal(converted.undo,liveBalloon.undo+1);
 assert.deepEqual(converted.objects,[{...liveBalloon.objects[0],profile:null},liveBalloon.objects[1]]);
 assert(await page.locator('#subdToggle').isChecked());assert(!await bake.isDisabled());
 await bake.tap();assert((await balloonState()).objects[0].faces.length>converted.objects[0].faces.length);
 await page.locator('#undoBtn').tap();assert.deepEqual(await balloonState(),converted);
 await page.locator('#undoBtn').tap();assert.deepEqual(await balloonState(),liveBalloon);
 await page.locator('#redoBtn').tap();assert.deepEqual(await balloonState(),converted);
 await page.locator('#undoBtn').tap();assert.deepEqual(await balloonState(),liveBalloon);
 await showModifiers();
 await copy.tap();const kept=await balloonState(),source=kept.objects[0],meshCopy=kept.objects.at(-1);
 assert.equal(kept.undo,liveBalloon.undo+1);assert.equal(kept.active,meshCopy.id);assert.deepEqual(kept.selected,[meshCopy.id]);
 assert.deepEqual(source,{...liveBalloon.objects[0],visible:false});
 assert.deepEqual(meshCopy,{...liveBalloon.objects[0],profile:null,id:meshCopy.id});
 await page.locator('#undoBtn').tap();assert.deepEqual(await balloonState(),liveBalloon);
 await page.locator('#redoBtn').tap();assert.deepEqual(await balloonState(),kept);
 if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const saved=await fs.readFile(await download.path());
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await open('Balloon mesh copy.boxlab',saved);
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Leaf Balloon Mesh'&&__boxlabHistory.undoStack.length===0);
 assert.deepEqual(await balloonState(),{...kept,undo:0});
 await showModifiers();
 await page.evaluate(()=>__boxlabObjectManager.activate(2));
 assert(!await convert.isVisible());
 assert.equal(await page.locator('#modifierSourceTitle').textContent(),'Curve Profile');
 await page.evaluate(()=>{const m=__boxlabObjectManager;m.getObject(1).visible=true;m.activate(1);__boxlabObjectSelection.select([1,2]);});
 await page.waitForFunction(()=>document.querySelector('#modifierBalloonConvert').disabled);
 assert.match(await page.locator('#modifierBalloonHint').textContent(),/select just one/);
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
 assert.deepEqual(errors,[]);
 assert(initialBalloon.objects[0].profile);
 console.log('Compact and tablet Brushes icons render; Modifiers launches existing Array, Curve and Boolean editors, with cancel, Convert/Undo, and guarded Bake. Linked Make Unique preserves placement and peer links; Cancel and Undo pass.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
