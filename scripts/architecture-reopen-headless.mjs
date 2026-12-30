import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];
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
 await openAdd();await page.locator('[data-primitive="frame"]').tap();await typeExact('width','1237.5');await typeExact('height','2137.5');await slider('infill').tap();await apply.tap();
 const snapshot=()=>page.evaluate(()=>{const m=__boxlabObjectManager,o=m.activeObject();m.saveActive();return {id:o.id,count:m.objects.length,name:o.name,params:o.architectureRecipe?.params,mesh:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,groups:o.mesh.faceGroups,history:__boxlabHistory.undoStack.length}});
 const old=await snapshot();assert.equal(old.params.width,1.2375);assert.equal(old.params.infill,true);
 const reopen=async()=>{await openAdd();await page.locator('[data-special-object="edit-architecture"]').tap();await panel.waitFor({state:'visible'});};
 await reopen();assert.equal(await exact('width').inputValue(),'1237.5');assert(await slider('infill').isChecked());await typeExact('width','1525');
 assert.deepEqual(await snapshot(),old);await page.locator('[data-add-action="cancel"]').tap();assert.deepEqual(await snapshot(),old);
 await reopen();await typeExact('width','1525');await slider('infill').tap();await apply.tap();await panel.waitFor({state:'hidden'});
 const edited=await snapshot();assert.equal(edited.id,old.id);assert.equal(edited.name,old.name);assert.equal(edited.count,old.count);assert.equal(edited.params.width,1.525);assert.equal(edited.params.infill,false);assert.equal(edited.history,old.history+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),old);
 await page.locator('#redoBtn').tap();assert.deepEqual(await snapshot(),edited);
 // Native File Save/Open: actual download, not fabricated metadata.
 if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const pending=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();const savedFile=await pending;
 const bytes=await fs.readFile(await savedFile.path());const parsed=JSON.parse(bytes);assert.deepEqual(parsed.objects.find(o=>o.id===edited.id).architectureRecipe.params,edited.params);
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Architecture.boxlab',mimeType:'application/octet-stream',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab')&&document.querySelector('#exportFileName')?.value==='Architecture');
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await reopen();assert.equal(await exact('width').inputValue(),'1525');await page.locator('[data-add-action="cancel"]').tap();
 // A real live modifier blocks destructive rebuilding rather than losing it.
 await page.evaluate(()=>{const n=document.querySelector('#subdToggle');n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));});
 await openAdd();assert(await page.locator('[data-special-object="edit-architecture"]').isDisabled());await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log('Architecture parameter reopen: actual Add, metric exact values, private Cancel, in-place Apply, one Undo/Redo, actual File Save/Open and live modifier refusal PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
