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

 const file=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/add-workshop-1351.boxlab'),'utf8'));
 const {objects,...meta}=file;
 async function openUnits(lengthUnit){
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Metric '+lengthUnit+'.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify({...meta,lengthUnit,objects}))});
  await page.waitForFunction(unit=>document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab')&&document.querySelector('#exportFileName')?.value==='Metric '+unit,lengthUnit);
 }
 const exact=name=>page.locator(`[data-add-exact="${name}"]`),slider=name=>page.locator(`[data-add-setting="${name}"]`),apply=page.locator('[data-add-action="apply"]'),panel=page.locator('#primitiveAddPanel');
 const typeExact=async(name,value)=>{const field=exact(name);await field.tap();assert(await field.evaluate(el=>document.activeElement===el));await field.fill(value);await field.press('Enter');};
 const current=()=>page.evaluate(()=>({span:['x','y','z'].map(k=>{const v=__boxlabObjectManager.activeObject().mesh.vertices.map(p=>p[k]);return Math.max(...v)-Math.min(...v);}),groups:__boxlabObjectManager.activeObject().mesh.faceGroups}));
 const near=(a,b)=>assert(a.every((n,i)=>Math.abs(n-b[i])<1e-10));
 await openUnits('mm');
 const before=await scene();await openAdd();await page.locator('[data-primitive="frame"]').tap();
 assert.equal(await exact('width').inputValue(),'1200');assert.equal(await slider('width').inputValue(),'1.2');
 assert.equal(await exact('width').getAttribute('aria-label'),'Width (mm) exact value');
 const preview=page.locator('[data-add-preview="mesh"]'),oldImage=await preview.evaluate(c=>c.toDataURL());
 await typeExact('width','1237.5');await typeExact('height','2137,5');await typeExact('depth','347.5');await typeExact('thickness','127.5');
 assert.equal(await slider('width').inputValue(),'1.2375');
 assert.match(await panel.getByRole('status').textContent(),/1237\.5 × 2137\.5 × 347\.5 mm/);
 assert.notEqual(await preview.evaluate(c=>c.toDataURL()),oldImage);assert.deepEqual(await scene(),before);
 await typeExact('width','399');assert(await apply.isDisabled());assert.match(await page.locator('[data-add-exact-feedback]').textContent(),/400 to 8000/);
 await typeExact('width','1237.5');await slider('infill').tap();await apply.tap();await panel.waitFor({state:'hidden'});
 near((await current()).span,[1.2375,2.1375,.3475]);assert.equal((await current()).groups.filter(g=>g==='Infill').length,2);
 assert.equal((await scene()).history,before.history+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await scene(),before);
 console.log('R6.1 native project millimetres, frame exact preview, bounds, infill, Apply and Undo PASS');
 await openUnits('cm');
 const beforeCm=await scene();await openAdd();await page.locator('[data-primitive="stairs"]').tap();await typeExact('run','235');await typeExact('rise','142');await typeExact('width','120');await typeExact('steps','7');
 assert.equal(await slider('steps').inputValue(),'7');assert.equal(await slider('run').inputValue(),'2.35');
 await apply.tap();await panel.waitFor({state:'hidden'});near((await current()).span,[1.2,1.42,2.35]);
 await page.locator('#undoBtn').tap();assert.deepEqual(await scene(),beforeCm);
 await openAdd();await page.locator('[data-primitive="arch"]').tap();await typeExact('span','200');await typeExact('depth','32');await typeExact('segments','14');assert.equal(await slider('segments').inputValue(),'14');
 await page.locator('[data-add-action="cancel"]').tap();assert.deepEqual(await scene(),beforeCm);
 if(await page.locator("#objectBrowserPanel").isVisible())await page.locator("#objectBrowserBtn").tap();
 const floor=page.locator('#floorToggleBtn');
 if(await floor.getAttribute('data-floor-state')==='plane')await floor.tap();
 else if(await floor.getAttribute('data-floor-state')==='off'){await floor.tap();await floor.tap();}
 assert.match(await floor.getAttribute('aria-label'),/minor 10 cm · major 100 cm/);
 await openUnits('m');assert.match(await floor.getAttribute('aria-label'),/minor 0\.1 m · major 1 m/);
 await openAdd();await page.locator('[data-primitive="cube"]').tap();await page.getByText('Proportions',{exact:true}).tap();await typeExact('size-x','137.5');
 assert.equal(await slider('size-x').inputValue(),'137.5');assert.match(await panel.getByRole('status').textContent(),/1\.375 × 1 × 1 m/);
 await page.locator('[data-add-action="cancel"]').tap();
 assert.deepEqual(errors,[]);console.log('R6.1 cm stairs, arch counts, metric grid guide readout, m dimensionless cube scale and physical preview PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
