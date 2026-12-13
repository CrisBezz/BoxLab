import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='whole-mesh-refine-1339.boxlab',fixture=await page.request.get(origin+'/tests/fixtures/'+name);assert(fixture.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabBridgeState.mesh.vertices.length===225);
 };
 await open(name,await fixture.body());
 const show=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
 };
 await show();
 const relax=page.locator('#wholeMeshRelax'),smooth=page.locator('#wholeMeshSmooth'),bake=page.locator('#bakeWholeMeshRefine');
 const state=()=>page.evaluate(()=>{
  const {root,mesh}=__boxlabBridgeState,body=root.children.find(o=>o.userData.kind==='body');
  const display=Array.from(body.geometry.attributes.position.array),base=mesh.vertices.map(v=>v.toArray());
  return {display,base,verts:body.userData.boxlabRefinedDisplay?.vertices.map(v=>v.toArray())??null,faces:mesh.faces,
   u:__boxlabHistory.undoStack.length,relax:Number(document.querySelector('#wholeMeshRelax').value),smooth:Number(document.querySelector('#wholeMeshSmooth').value)};
 });
 const set=(loc,value)=>loc.evaluate((slider,value)=>{slider.value=String(value);slider.dispatchEvent(new Event('input',{bubbles:true}));},value);
 const afterFrame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const base=await state();
 await relax.tap({position:{x:(await relax.boundingBox()).width*.75,y:5}});await afterFrame();
 const first=await state();
 assert(first.relax>40&&first.relax<95,'touch changed the slider');assert(first.verts.filter((v,i)=>v.some((x,a)=>x!==base.base[i][a])).length>128);
 assert.deepEqual(first.base,base.base);assert.equal(first.u,base.u);
 await set(relax,0);await afterFrame();assert.deepEqual(await state(),base);
 await set(relax,first.relax);await afterFrame();assert.deepEqual(await state(),first);
 await set(smooth,80);await afterFrame();
 let preview=await state();
 assert(preview.verts[112][2]<first.verts[112][2]);assert.deepEqual(preview.base,base.base);
 const save=async()=>{
  if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
  const bytes=await fs.readFile(await download.path());
  if(await page.locator('#fileMenu').evaluate(node=>node.open))await page.locator('#fileMenu > summary').tap();
  return bytes;
 };
 const saved=await save(),d=JSON.parse(saved);assert.equal(d.objects[0].settings.meshSmooth,80);assert.deepEqual(d.objects[0].mesh.vertices,base.base);
 d.objects[0].name='Reopened live refinement';
 await open('Refine saved.boxlab',Buffer.from(JSON.stringify(d)));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().name==='Reopened live refinement');await show();
 assert.deepEqual(await state(),preview);
 // Before Bake, the evaluated SubD result must match the result after baking
 // just the two whole-mesh modifiers. The separate SubD switch stays on.
 await page.locator('label:has(#subdToggle)').tap();await afterFrame();
 const withSubD=await state();assert(withSubD.display.length>preview.display.length);
 await bake.tap();
 const baked=await state();assert.equal(baked.u,preview.u+1);assert.equal(baked.relax,0);assert.equal(baked.smooth,0);
 assert.deepEqual(baked.base,preview.verts);assert.deepEqual(baked.faces,base.faces);
 assert.deepEqual(baked.display,withSubD.display);assert(await page.locator('#subdToggle').isChecked());
 await page.locator('#undoBtn').tap();assert.deepEqual(await state(),withSubD);
 await page.locator('#redoBtn').tap();assert.deepEqual(await state(),baked);
 const after=JSON.parse(await save());assert.deepEqual(after.objects[0].mesh.vertices,baked.base);
 assert(!after.objects[0].settings.meshRelax&&!after.objects[0].settings.meshSmooth);
 assert.deepEqual(errors,[]);
 console.log('Whole Mesh Relax/Smooth: loaded 225-vertex project, touch live preview beyond 128 vertices, exact zero/restore, native Save/Open, combined SubD preview/Bake parity, one Undo/Redo PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
