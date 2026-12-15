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
 let dismissUnique=false;page.on("dialog",dialog=>dismissUnique&&dialog.message().includes("unique?")?dialog.dismiss():dialog.accept());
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
 dismissUnique=true;await unique.tap();assert.deepEqual(await links(),linked);
 dismissUnique=false;await unique.tap();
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
 assert.deepEqual(errors,[]);
 console.log('Compact and tablet Brushes icons render; Modifiers launches existing Array, Curve and Boolean editors, with cancel, Convert/Undo, and guarded Bake. Linked Make Unique preserves placement and peer links; Cancel and Undo pass.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
