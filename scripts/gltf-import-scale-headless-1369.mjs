import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const read=async()=>page.evaluate(()=>__boxlabObjectManager.objects.filter(o=>/pad/i.test(o.name)).map(o=>{
  const coords=['x','y','z'].map(k=>o.mesh.vertices.map(v=>v[k]));
  return {id:o.id,name:o.name,locked:o.locked,bounds:coords.map(list=>[Math.min(...list),Math.max(...list)])};
 }));
 const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
 const span=(objs,axis)=>Math.max(...objs.map(o=>o.bounds[axis][1]))-Math.min(...objs.map(o=>o.bounds[axis][0]));
 const keep=page.locator('#keepImportScale');
 const fixture=await fs.readFile(path.join(root,'tests/fixtures/twin-pads-1369.gltf'));
 const importFile=async(name,buffer,count)=>{
  await openMenu();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
  const previous=(await read()).length;
  await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(expected=>__boxlabObjectManager.objects.filter(o=>/pad/i.test(o.name)).length===expected,previous+count,{timeout:10000}).catch(async error=>{
   const details=await page.evaluate(()=>({status:document.querySelector('#selectionStatus')?.textContent,objects:__boxlabObjectManager.objects.map(o=>o.name)}));
   throw new Error(name+': '+JSON.stringify(details),{cause:error});
  });
  return (await read()).slice(previous);
 };
 await openMenu();
 assert.equal(await keep.isChecked(),false);
 const [cancel]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 await cancel.setFiles([]);assert.deepEqual(await read(),[]);
 const fitted=await importFile('Twin pads.gltf',fixture,2);
 near(span(fitted,0),2);
 await openMenu();
 assert.match(await page.locator('#importSizeReport').textContent(),/120 × 8 × 80 mm.*fit to scene/);
 await page.locator('label:has(#keepImportScale)').tap();
 const kept=await importFile('Twin pads.gltf',fixture,2);
 near(span(kept,0),.12);near(span(kept,1),.008);near(span(kept,2),.08);
 await openMenu();
 assert.match(await page.locator('#importSizeReport').textContent(),/0.12 × 0.008 × 0.08 units \(scale kept\)/);
 const glb=await page.evaluate(async ids=>{
  const result=await __boxlabExportAs.buildGLB(__boxlabObjectManager.objects.filter(o=>ids.includes(o.id)),false);
  return Array.from(new Uint8Array(result.buffer));
 },kept.map(o=>o.id));
 await page.locator('[data-import-kind="reference"]').tap();
 const refs=await importFile('Twin pads.glb',Buffer.from(glb),2);
 assert(refs.every(o=>o.locked));assert.notEqual(refs[0].id,refs[1].id);
 for(const axis of [0,1,2]){
  near(span(refs,axis),span(kept,axis));
  for(let i=0;i<2;i++)for(const end of [0,1])near(refs[i].bounds[axis][end],kept[i].bounds[axis][end]);
 }
 const original=await read();
 await openMenu();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const saved=await fs.readFile(await download.path());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Twin pads.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 assert.deepEqual(await read(),original);
 await openMenu();await page.locator('[data-import-kind="editable"]').tap();
 const finishes=await fs.readFile(path.join(root,'tests/fixtures/mixed-default-finish-1398.gltf'));
 const mixed=await importFile('Mixed pads.gltf',finishes,1);
 const ids=await page.evaluate(id=>__boxlabObjectManager.objects.find(o=>o.id===id).glbPassthrough.faceMaterialIndices,mixed[0].id);
 assert.deepEqual([...new Set(ids)],[0,1]);
 assert.deepEqual(errors,[]);
 console.log('GLTF/GLB import scale: touch toggle, cancel, default fit, source dimensions, editable assembly, GLB reimport as locked references, Save/Open, and editable mixed default/explicit material import passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
