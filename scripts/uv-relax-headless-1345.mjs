import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('Page:',e.message);});
 page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(60000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 const fixture=await page.request.get(origin+'/tests/fixtures/uv-relax-1345.boxlab');assert(fixture.ok());
 const open=async buffer=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'UV Relax grid.boxlab',mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name==='UV Relax grid',null,{timeout:9000}).catch(async e=>{console.error(await page.evaluate(()=>[document.querySelector('#projectAuditResult').textContent,__boxlabObjectManager.activeObject()?.name]));throw e;});
 };
 await open(await fixture.body());
 const state=()=>page.evaluate(()=>({uv:__boxlabObjectManager.activeObject().glbPassthrough.uvCorners,positions:__boxlabBridgeState.mesh.vertices.map(p=>p.toArray()),history:__boxlabHistory.undoStack.length}));
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('#meshHealthUVOpen').tap();
 const get=id=>page.locator(`#boxlabUVWorkspace [data-uv="${id}"]`);
 const canvas=page.locator('#meshHealthUVPreview');
 const point=async(u,v)=>{
  const b=await canvas.boundingBox(),view=await page.evaluate(()=>__boxlabUVWorkspace.view);
  const s=Math.max(1,Math.min(b.width,b.height)-48)*view.zoom;
  return [b.x+b.width/2+(u-.5)*s+view.panX,b.y+b.height/2-(v-.5)*s+view.panY];
 };
 await page.touchscreen.tap(...await point(.5,.45));
 await get('relax').tap();assert(await get('relax-panel').isVisible());
 const before=await state();
 const preview=await canvas.evaluate(c=>c.toDataURL());
 await get('relax-original').tap();
 assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),preview,'Show original must change the fitted drawing');
 await page.touchscreen.tap(...await point(.44,.64));
 assert.match(await get('relax-message').textContent(),/1 pinned/);
 await get('relax-original').tap();
 const strength=get('relax-strength'),box=await strength.boundingBox();await page.touchscreen.tap(box.x+box.width-8,box.y+box.height/2);
 assert(Number(await strength.inputValue())>=85);
 assert.deepEqual(await state(),before);
 await get('relax-cancel').tap();assert.deepEqual(await state(),before);
 await get('relax').tap();
 await get('relax-original').tap();await page.touchscreen.tap(...await point(.44,.64));await get('relax-original').tap();
 await get('relax-apply').tap();
 const after=await state(),faces=JSON.parse(await fixture.text()).objects[0].mesh.faces;
 assert.equal(after.history,before.history+1);assert.deepEqual(after.positions,before.positions);
 let moved=0;
 faces.forEach((face,i)=>face.forEach((v,j)=>{
  if(v===6){assert.notDeepEqual(after.uv[i][j],before.uv[i][j]);moved++;}
  else assert.deepEqual(after.uv[i][j],before.uv[i][j]);
 }));assert(moved>0);
 await get('undo').tap();assert.deepEqual(await state(),before);
 await get('redo').tap();assert.deepEqual(await state(),after);
 await get('done').tap();
 await page.locator('#fileMenu summary').first().tap();
 const download=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();
 const saved=await fs.readFile(await (await download).path());
 assert.deepEqual(JSON.parse(saved).objects[0].glbResource.payload.uvCorners,after.uv);
 await open(saved);assert.deepEqual((await state()).uv,after.uv);
 assert.deepEqual(errors,[]);
 console.log('UV Relax: actual download/Open, touch pin and strength, Cancel, Apply, one Undo/Redo, native Save/Open passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
