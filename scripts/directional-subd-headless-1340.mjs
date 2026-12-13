import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(60000);page.on('pageerror',e=>{errors.push(e.message);console.error('Page:',e.message);});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:"commit",timeout:90000});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.(),null,{timeout:90000});
 await page.locator("#projectOpenBasicInput").waitFor({state:"attached",timeout:90000});
 const filename='flat-subdivide-1338.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+filename);assert(sample.ok());
 const open=async(name,buffer,label)=>{await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});await page.waitForFunction(label=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name===label,label).catch(async e=>{console.error(await page.evaluate(()=>[document.querySelector('#projectAuditResult').textContent,__boxlabObjectManager.activeObject()?.name]));throw e;});};
 const fixture=JSON.parse(await sample.text()),label=fixture.objects[0].name;
 await open(filename,await sample.body(),label);
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const showMods=async()=>{
   if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
   if(!await page.locator('#modifiersDrawer').evaluate(e=>e.open))await page.locator('#modifiersDrawer > summary').tap();
 };
 await showMods();
 const state=()=>page.evaluate(()=>{
  const {mesh,root}=__boxlabBridgeState,body=root.children.find(o=>o.userData.kind==='body');
  const lines=body.children.find(o=>o.userData.kind==='boxlab-keep-shape-edges');
  return {verts:mesh.vertices.map(v=>v.toArray()),faces:mesh.faces,display:Array.from(body.geometry.getAttribute('position').array),lines:lines?.geometry.getAttribute('instanceStart').count??0,levels:__boxlabObjectManager.objects.find(o=>o.id===__boxlabObjectManager.activeId).settings.subdAxes??null,undo:__boxlabHistory.undoStack.length};
 });
 const base=await state();
 assert.equal(base.faces.length,6);assert.equal(base.lines,0);
 const subd=page.locator('#subdToggle'),keep=page.locator('#subdFlatToggle'),separate=page.locator('label:has(#subdSeparateAxes)');
 assert(!await subd.isChecked());assert(!await keep.isChecked());
 assert(await separate.isVisible(),'Separate axes must be directly reachable before turning on preview or Keep Shape');
 await separate.tap();
 assert(await subd.isChecked());assert(await keep.isChecked());
 assert.equal((await state()).lines,48);
 assert.match(await page.locator('#subdAxisHint').textContent(),/24 preview quads/);
 await page.locator('label:has(#subdToggle)').tap();
 assert.equal((await state()).lines,0);assert.match(await page.locator('#subdAxisHint').textContent(),/preview is off/i);
 await page.locator('label:has(#subdToggle)').tap();
 assert.equal((await state()).lines,48);
 assert(await page.locator('#subdLevel').isHidden());
 for(const [axis,value] of [['x',2],['y',0]]){
   const loc=page.locator('[data-subd-axis="'+axis+'"]');await loc.scrollIntoViewIfNeeded();const box=await loc.boundingBox();
   assert(box);await page.touchscreen.tap(box.x+(value===0?6:box.width/2),box.y+box.height/2);
   assert.equal(await loc.inputValue(),String(value));
 }
 const split=await state();
 assert.deepEqual(split.levels,[2,0,1]);
 assert.deepEqual(split.faces,base.faces);assert.deepEqual(split.verts,base.verts);assert.equal(split.undo,base.undo);
 assert.equal(split.display.length/(9*2),28);assert.equal(split.lines,56);
 assert.match(await page.locator('#subdAxisHint').textContent(),/28 preview quads/);
 const obj=await page.evaluate(async()=>{
   const {resolveExportMesh}=await import('./src/scene-obj-export-core.js');
   return resolveExportMesh(__boxlabObjectManager.objects[0],true).triangulatedGeometry().getAttribute('position').array.length;
 });
 assert.equal(obj,split.display.length);
 // File → Save must carry per-object directional levels, not merely the current UI.
 await page.locator('#fileMenu summary').first().tap();
 const download=page.waitForEvent('download');
 await page.locator('#projectSaveBasicBtn').tap();
 const saved=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 assert.deepEqual(saved.objects[0].settings.subdAxes,[2,0,1]);
 saved.objects[0].name='Reopened directional cube';
 await open('Direction settings.boxlab',Buffer.from(JSON.stringify(saved)),saved.objects[0].name);
 await showMods();
 assert.deepEqual(await state(),{...split,undo:0});
 await page.locator('#bakeModifiersBtn').tap();
 const baked=await state();
 assert.equal(baked.faces.length,28);assert.equal(baked.lines,0);assert.deepEqual(baked.display,split.display);assert.equal(baked.undo,1);
 await page.locator('#undoBtn').tap();
 assert.deepEqual(await state(),{...split,undo:0});
 const invalid=structuredClone(saved);invalid.objects[0].name='Twisted unsupported cube';invalid.objects[0].mesh.vertices[0][1]+=.2;
 await open('Unsupported directional cube.boxlab',Buffer.from(JSON.stringify(invalid)),invalid.objects[0].name);
 await showMods();
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersHint').textContent.includes('need planar quads'));
 assert(await page.locator('#bakeModifiersBtn').isDisabled());
 assert.match(await page.locator('#subdAxisHint').textContent(),/need planar quads.*No cuts applied/i);
 assert.equal((await state()).display.length,base.display.length);
 assert.deepEqual(errors,[]);
 console.log('Directional Keep Shape: touch sliders, 28 quads and 56 visible mesh edges, export geometry, native Save/Open, exact Bake and one Undo, invalid quad refusal PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
