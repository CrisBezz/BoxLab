import {makeNativeRefinePractice} from "./whole-mesh-native-practice.mjs";
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 page.on('dialog',d=>d.accept());await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const open=async buffer=>{await page.locator('#projectOpenBasicInput').setInputFiles({name:'Native UV refinement.boxlab',mimeType:'application/octet-stream',buffer});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabBridgeState.mesh.vertices.length===225);};
 const fixture=await makeNativeRefinePractice();await open(Buffer.from(JSON.stringify(fixture)));
 const show=async()=>{if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();};
 const mode=page.locator('#selectionModes [data-mode="object"]');if(!(await mode.evaluate(n=>n.classList.contains('active'))))await mode.tap();
 await show();
 const smooth=page.locator('#wholeMeshSmooth'),relax=page.locator('#wholeMeshRelax');
 assert(await smooth.isEnabled());assert(await relax.isEnabled());
 const waitPaint=()=>page.waitForFunction(()=>{const b=__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body');const s=__boxlabObjectManager.activeObject().settings;if((s.meshRelax||0)!==Number(document.querySelector('#wholeMeshRelax').value)||(s.meshSmooth||0)!==Number(document.querySelector('#wholeMeshSmooth').value))return false;return b?.children.some(c=>c.userData.boxlabColourPaintDispose&&c.visible&&c.material?.map&&c.material?.roughnessMap&&c.material?.metalnessMap&&c.material?.alphaMap);});
 const snapshot=()=>page.evaluate(()=>{const m=__boxlabBridgeState.mesh,o=__boxlabObjectManager.activeObject(),b=__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body'),paint=b.children.find(c=>c.userData.boxlabColourPaintDispose&&c.visible),display=b.userData.boxlabRefinedDisplay||m;const g=__boxlabExportAs.buildUVPreviewGeometry(display,o.glbPassthrough,{faceIndices:true});const positions=Array.from(paint.geometry.attributes.position.array),uv=Array.from(paint.geometry.attributes.uv.array),correct=positions.every((x,i)=>x===g.attributes.position.array[i])&&uv.every((x,i)=>x===g.attributes.uv.array[i]);g.dispose();return {base:m.vertices.map(v=>v.toArray()),verts:display.vertices.map(v=>v.toArray()),faces:m.faces,uv:o.glbPassthrough.uvCorners,bindings:[o.colourPaint.binding,o.roughnessPaint.binding,o.metalnessPaint.binding,o.opacityPaint.binding],settings:o.settings,positions,correct};});
 await waitPaint();const base=await snapshot();assert(base.correct);
 // Real touch interactions and subsequent render, not an injected solver.
 await smooth.tap({position:{x:(await smooth.boundingBox()).width*.80,y:5}});await relax.tap({position:{x:(await relax.boundingBox()).width*.60,y:5}});await waitPaint();
 await page.waitForFunction(()=>__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body')?.userData.boxlabRefinedDisplay);
 const live=await snapshot();assert(live.correct);assert.deepEqual(live.base,base.base);assert.notDeepEqual(live.verts,base.verts);assert.deepEqual(live.uv,base.uv);assert.deepEqual(live.bindings,base.bindings);assert.notDeepEqual(live.positions,base.positions);
 // Simulate a scene-state observer between native checkbox input and change.
 // Before the guard ran in change, the checked DOM state could be saved by
 // an input/click observer while rendering still used the previous modifier.
 await page.evaluate(()=>window.addEventListener('input',e=>{
   if(e.target.matches('#subdToggle,#subdSeparateAxes,[data-mirror-axis]'))void __boxlabObjectManager.objects;
 },true));
 // Refusal of a topology-changing preview must not lose the whole-mesh amount.
 await page.locator('label:has(#subdToggle)').tap();assert.equal(await page.locator('#subdToggle').isChecked(),false);await waitPaint();assert.deepEqual(await snapshot(),live);
 const mirror=page.locator('label:has([data-mirror-axis="x"])');
 await mirror.tap();assert.equal(await page.locator('[data-mirror-axis="x"]').isChecked(),false);await waitPaint();assert.deepEqual(await snapshot(),live);
 await page.locator('label:has(#subdSeparateAxes)').tap();assert.equal(await page.locator('#subdSeparateAxes').isChecked(),false);await waitPaint();assert.deepEqual(await snapshot(),live);
 // Keyboard activation must also refuse before the transient input is published.
 await page.locator('#subdToggle').focus();await page.keyboard.press('Space');assert.equal(await page.locator('#subdToggle').isChecked(),false);await waitPaint();assert.deepEqual(await snapshot(),live);
 // Paint entry is refused before placing the interactive surface on the Base.
 await page.evaluate(()=>__boxlabViewportPaint.open());assert.match(await page.locator('#selectionStatus').textContent(),/Bake or reset Relax \/ Smooth/);
 assert.deepEqual(await snapshot(),live);
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async button=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);const b=await fs.readFile(await f.path());await closeMenu();return b;};
 const savedLive=JSON.parse(await download('#projectSaveBasicBtn'));
 assert.deepEqual(savedLive.objects[0].mesh.vertices,base.base);
 assert.deepEqual(savedLive.colourPaintPool,fixture.colourPaintPool);assert.deepEqual(savedLive.roughnessPaintPool,fixture.roughnessPaintPool);assert.deepEqual(savedLive.opacityPaintPool,fixture.opacityPaintPool);assert.deepEqual(savedLive.metalnessPaintPool,fixture.metalnessPaintPool);
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();const glbLive=await download('#exportAsBtn');assert.equal(glbLive.readUInt32LE(0),0x46546c67);const nomLive=await download('#exportShareBtn');
 await show();await page.locator('#bakeWholeMeshRefine').tap();await waitPaint();const baked=await snapshot();assert(baked.correct);assert.deepEqual(baked.base,live.verts);assert.deepEqual(baked.positions,live.positions);assert.deepEqual(baked.uv,live.uv);assert.deepEqual(baked.bindings,live.bindings);assert.equal(baked.settings.meshSmooth,undefined);assert.equal(baked.settings.meshRelax,undefined);
 const glbBaked=await download('#exportAsBtn');assert.deepEqual(glbLive,glbBaked);const nomBaked=await download('#exportShareBtn');assert.deepEqual(nomLive,nomBaked);
 const saved=await download('#projectSaveBasicBtn'),parsed=JSON.parse(saved);
 assert.deepEqual(parsed.colourPaintPool,savedLive.colourPaintPool);assert.deepEqual(parsed.roughnessPaintPool,savedLive.roughnessPaintPool);assert.deepEqual(parsed.metalnessPaintPool,savedLive.metalnessPaintPool);assert.deepEqual(parsed.opacityPaintPool,savedLive.opacityPaintPool);assert.deepEqual(parsed.objects[0].glbResource,savedLive.objects[0].glbResource);
 await page.locator('#undoBtn').tap();await waitPaint();assert.deepEqual(await snapshot(),live);
 await page.locator('#redoBtn').tap();await waitPaint();assert.deepEqual(await snapshot(),baked);
 await open(saved);await waitPaint();assert.deepEqual(await snapshot(),baked);
 assert.deepEqual(errors,[]);
 console.log('Native Whole Mesh refinement PASS: actual layered colour/roughness/metalness/opacity, live correct UV surface, toggle and paint guards, byte-identical GLB/NOM, native Save/Open exact maps, one Undo/Redo.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
