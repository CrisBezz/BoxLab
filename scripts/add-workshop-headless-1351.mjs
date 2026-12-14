import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabHistory);
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const scene=()=>page.evaluate(()=>({count:__boxlabObjectManager.objects.length,history:__boxlabHistory.undoStack.length,active:__boxlabObjectManager.activeId,name:__boxlabObjectManager.activeObject()?.name}));
 const openAdd=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  await page.locator('#outlinerAddBtn').tap();
  await page.locator('#primitiveAddPanel').waitFor({state:'visible'});
 };
 const original=await scene();await openAdd();
 const cards=page.locator('#primitiveAddPanel [data-primitive] canvas');
 assert.equal(await cards.count(),7);
 assert(await cards.evaluateAll(nodes=>new Set(nodes.map(n=>n.toDataURL())).size===7));
 assert.deepEqual(await scene(),original);
 await page.locator('[data-primitive="sphere"]').tap();
 const preview=page.locator('[data-add-preview="mesh"]'),img=await preview.evaluate(c=>c.toDataURL());
 const cdp=await page.context().newCDPSession(page),box=await preview.boundingBox();
 for(const [type,x,y,buttons] of [['mousePressed',.42,.38,1],['mouseMoved',.66,.57,1],['mouseReleased',.66,.57,0]]){
  await cdp.send('Input.dispatchMouseEvent',{type,x:box.x+box.width*x,y:box.y+box.height*y,button:type==='mouseMoved'?'none':'left',buttons,pointerType:'pen',clickCount:1});
 }
 assert.notEqual(await preview.evaluate(c=>c.toDataURL()),img);
 await page.getByText('Proportions',{exact:true}).tap();
 const slider=page.locator('[data-add-setting="size-y"]');await slider.scrollIntoViewIfNeeded();const r=await slider.boundingBox();
 await page.touchscreen.tap(r.x+r.width*.82,r.y+r.height/2);
 const scale=Number(await slider.inputValue())/100;assert(scale>1.5);
 assert.match(await page.locator('#primitiveAddPanel [role="status"]').textContent(),new RegExp('× '+scale+' ×'));
 const shape=await preview.evaluate(c=>c.toDataURL());assert.notEqual(shape,img);assert.deepEqual(await scene(),original);
 await page.locator('[data-add-action="apply"]').tap();
 const applied=await scene();assert.equal(applied.count,original.count+1);assert.equal(applied.history,original.history+1);
 const size=await page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),y=o.mesh.vertices.map(v=>v.y);return {height:Math.max(...y)-Math.min(...y),ready:o.glbPassthrough?.uvCorners?.length===o.mesh.faces.length};});
 assert(Math.abs(size.height-scale)<1e-8);assert(size.ready);
 await page.locator('#undoBtn').tap();assert.deepEqual(await scene(),original);
 await openAdd();await page.getByText('Workshop starters',{exact:true}).tap();
 assert.equal(await page.locator('[data-add-recipe] canvas:visible').count(),6);
 await page.locator('[data-add-recipe="collar"]').tap();
 assert.equal(await page.locator('[data-add-setting="x"]').inputValue(),'24');
 assert.equal(await page.locator('[data-add-setting="size-y"]').inputValue(),'35');
 await page.locator('[data-add-action="apply"]').tap();assert.equal((await scene()).name,'Collar');
 await page.locator('#undoBtn').tap();assert.deepEqual(await scene(),original);
 const file=await page.request.get(origin+'/tests/fixtures/add-workshop-1351.boxlab',{maxRetries:2});assert(file.ok());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'BoxLab Workshop.boxlab',mimeType:'application/octet-stream',buffer:await file.body()});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.objects.length===6);
 assert.equal((await scene()).name,'Column');assert.deepEqual(errors,[]);
 console.log('Add Workshop: real gallery, Pencil orbit, touch proportions, preview privacy, named preset Apply, Undo and practice Open passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
