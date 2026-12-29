import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit',timeout:90000});
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.(),null,{timeout:90000});
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'}),field=page.getByRole('textbox',{name:'Exact transform value'}),palette=page.locator('#transformFloatInput');
 const cdp=await page.context().newCDPSession(page);
 const show=async()=>{if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();};
 const invoke=async (selector,gesture='drag')=>{
   await show();
   const hit=await hub.locator(selector).evaluate(el=>{
     const matrix=el.getScreenCTM();
     for(let j=2;j<38;j++){
       const p=el.getPointAtLength(j/40*el.getTotalLength());
       const {x,y}=new DOMPoint(p.x,p.y).matrixTransform(matrix);
       const node=document.elementFromPoint(x,y);
       if(node===el||node?.__visual===el)return [x,y];
     }
     throw Error('No live hit zone for '+el.outerHTML);
   });
   const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   const [x,y]=hit;
   if(gesture==='pen'){
     for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])
       await cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons,clickCount:1,pointerType:'pen'});
   }else{
     await touch('touchStart',[{x,y}]);
     if(gesture==='drag')await touch('touchMove',[{x:x+24,y:y-14}]);
     await touch(gesture==='cancel'?'touchCancel':'touchEnd',[]);
   }
   if(gesture!=='cancel')await field.waitFor({state:'visible'});
   if(gesture==='tap'||gesture==='pen')assert(await field.evaluate(el=>document.activeElement===el));

 };
 const snapshot=()=>page.evaluate(()=>({xyz:globalThis.__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),undo:globalThis.__boxlabHistory.undoStack.length}));
 const near=(a,b)=>assert(a.every((row,i)=>row.every((c,j)=>Math.abs(c-b[i][j])<1e-8)));
 for(const gesture of ['tap','drag'])for(const [tool,selector,value,expected] of [
   ['Move','.tg-handle.tg-axis.tg-x','(1+.5)*2-.5*2',2],
   ['Rotate','.tg-handle.tg-arc.tg-z','180/2',90],
   ['Scale','.tg-handle.tg-scale-node.tg-x','6/(2+1)',2],
 ]){
   const beforeHandle=await snapshot();
   await invoke(selector,gesture==='tap'&&tool==='Rotate'?'pen':gesture);
   const b=await snapshot();
   if(gesture==='tap'){
     assert.deepEqual(b,beforeHandle,tool+' tap changes neither geometry nor history');
     assert.match(await palette.locator('.tfi-label').textContent(),new RegExp('^'+tool+' [XZ]$'));
     assert.equal(await field.getAttribute('placeholder'),{Move:'Distance',Rotate:'Degrees',Scale:'Factor'}[tool]);
   }else assert.notDeepEqual(b,beforeHandle,tool+' drag still changes geometry');

   await field.fill('1/0');
   await palette.getByRole('button',{name:'Apply'}).tap();
   assert(await field.isVisible());assert.equal(await field.getAttribute('aria-invalid'),'true');
   assert.match(await page.locator('#selectionStatus').textContent(),/valid calculation/i);
   assert.deepEqual(await snapshot(),b);
   await field.fill(value);
   if(tool==='Rotate')await field.press('Enter');else await palette.getByRole('button',{name:'Apply'}).tap();
   await field.waitFor({state:'hidden'});
   const a=await snapshot();assert.equal(a.undo,b.undo+1,tool+' checkpoints only once');
   const c=[0,1,2].map(j=>b.xyz.reduce((n,p)=>n+p[j],0)/b.xyz.length);
   near(a.xyz,b.xyz.map(([x,y,z])=>tool==='Move'?[x+expected,y,z]:tool==='Scale'?[c[0]+(x-c[0])*expected,y,z]:[c[0]-(y-c[1]),c[1]+(x-c[0]),z]));
   await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),b);
 }
 const beforeCancel=await snapshot();
 await invoke('.tg-handle.tg-axis.tg-x','cancel');
 assert(await field.isHidden());assert.deepEqual(await snapshot(),beforeCancel);
 await invoke('.tg-handle.tg-axis.tg-x','tap');
 await field.press('Escape');assert(await field.isHidden());
 assert.deepEqual(await snapshot(),beforeCancel);
 await invoke('.tg-handle.tg-scale-node.tg-x','tap');
 const dimensions=palette.locator('.tfi-measure');
 assert.match(await dimensions.textContent(),/^Base · X .+Y .+Z /);
 const size=palette.getByRole('button',{name:'Set size'});
 assert(await size.isVisible());await size.tap();
 assert.equal(await size.getAttribute('aria-pressed'),'true');
 assert.equal(await field.getAttribute('placeholder'),'Model units');
 const prior=await snapshot();
 const spans=points=>[0,1,2].map(k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k])));
 await field.fill('0');await field.press('Enter');
 assert(await field.isVisible());assert.equal(await field.getAttribute('aria-invalid'),'true');assert.deepEqual(await snapshot(),prior);
 await field.fill('2*3');await field.press('Enter');
 await field.waitFor({state:'hidden'});
 const sized=await snapshot(),target=spans(sized.xyz),beforeSize=spans(prior.xyz);
 assert(Math.abs(target[0]-6)<1e-8,'world X must land at the typed dimension');
 assert(Math.abs(target[1]-beforeSize[1])<1e-8&&Math.abs(target[2]-beforeSize[2])<1e-8);
 assert.equal(sized.undo,prior.undo+1);
 await page.locator('#undoBtn').tap();
 assert.deepEqual(await snapshot(),prior);
 await page.locator('#selectionModes [data-mode="vertex"]').tap();
 await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='vertex');
 await page.evaluate(()=>__boxlabSelectionBridge.set('vertex',[0,2]));
 await page.waitForFunction(()=>{const hub=document.querySelector('#totalGizmo');return !hub.hidden&&hub.dataset.mode==='vertex'&&hub.dataset.hubState==='closed';});
 await show();
 const measureButton=hub.getByRole('button',{name:'Measure selection'});
 const beforeMeasure=await snapshot();
 await measureButton.tap();
 assert.match(await dimensions.textContent(),/Distance [0-9]/);
 assert(await size.isHidden());assert(await field.isHidden());
 assert.deepEqual(await snapshot(),beforeMeasure);
 await palette.getByRole('button',{name:'Done'}).tap();
 const priorVerts=await snapshot();
 await invoke('.tg-handle.tg-axis.tg-x','tap');
 assert.deepEqual(await snapshot(),priorVerts);
 await field.fill('0.25');await field.press('Enter');await field.waitFor({state:'hidden'});
 const shifted=await snapshot();
 near(shifted.xyz,priorVerts.xyz.map(([x,y,z],i)=>[x+([0,2].includes(i) ? .25 : 0),y,z]));
 assert.equal(shifted.undo,priorVerts.undo+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),priorVerts);
 await page.locator('#selectionModes [data-mode="edge"]').tap();
 await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='edge');
 await page.evaluate(()=>__boxlabSelectionBridge.set('edge',[0]));
 await page.waitForFunction(()=>{const hub=document.querySelector('#totalGizmo');return !hub.hidden&&hub.dataset.mode==='edge'&&hub.dataset.hubState==='closed';});
 await show();await measureButton.tap();
 assert.match(await dimensions.textContent(),/Edge [0-9]/);
 await palette.getByRole('button',{name:'Done'}).tap();
 console.log('Total Gizmo dimensions: base spans and two-vertex distance, exact world-axis Set size, invalid target and one Undo passed');

 // R6.1 physical length display is a project preference, not geometry or history.
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.waitForFunction(()=>{const hub=document.querySelector('#totalGizmo');return __boxlabSelectionBridge.mode()==='object'&&!hub.hidden&&hub.dataset.mode==='object'&&hub.dataset.hubState==='transform';});
 await invoke('.tg-handle.tg-axis.tg-x','tap');
 const units=palette.getByRole('combobox',{name:'Project length unit'});
 const modelBefore=await snapshot();
 await units.selectOption('mm');assert.deepEqual(await snapshot(),modelBefore);
 assert.equal(await field.getAttribute('placeholder'),'Distance (mm)');
 assert.match(await dimensions.textContent(),/· mm$/);
 await field.fill('125/2');await field.press('Enter');await field.waitFor({state:'hidden'});
 near((await snapshot()).xyz,modelBefore.xyz.map(([x,y,z])=>[x+.0625,y,z]));
 assert.equal((await snapshot()).undo,modelBefore.undo+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),modelBefore);
 await invoke('.tg-handle.tg-scale-node.tg-x','tap');
 assert.equal(await units.inputValue(),'mm','Undo must not reset units');
 await units.selectOption('cm');await size.tap();
 const beforePhysicalSize=await snapshot();await field.fill('300');await field.press('Enter');await field.waitFor({state:'hidden'});
 assert(Math.abs(spans((await snapshot()).xyz)[0]-3)<1e-8);
 assert.equal((await snapshot()).undo,beforePhysicalSize.undo+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),beforePhysicalSize);
 await invoke('.tg-handle.tg-scale-node.tg-x','tap');
 await units.selectOption('m');assert.equal(await field.getAttribute('placeholder'),'Factor');
 const beforeFactor=await snapshot();await field.fill('2');await field.press('Enter');await field.waitFor({state:'hidden'});
 assert(Math.abs(spans((await snapshot()).xyz)[0]-2*spans(beforeFactor.xyz)[0])<1e-8);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),beforeFactor);
 await invoke('.tg-handle.tg-arc.tg-z','pen');assert.equal(await field.getAttribute('placeholder'),'Degrees');
 await field.press('Escape');
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await menu();const [saved]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const text=await fs.readFile(await saved.path(),'utf8'),data=JSON.parse(text);assert.equal(data.lengthUnit,'m');
 await closeMenu();await invoke('.tg-handle.tg-axis.tg-x','tap');await units.selectOption('cm');await field.press('Escape');
 page.on('dialog',d=>d.accept());await menu();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Metric.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(text)});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab'));
 await closeMenu();await page.waitForFunction(()=>{const hub=document.querySelector('#totalGizmo');return __boxlabSelectionBridge.mode()==='object'&&!hub.hidden&&hub.dataset.mode==='object';});await invoke('.tg-handle.tg-axis.tg-x','tap');
 assert.equal(await units.inputValue(),'m');assert.equal(await field.getAttribute('placeholder'),'Distance (m)');near((await snapshot()).xyz,beforeFactor.xyz);
 await field.press('Escape');
 console.log('R6.1 actual browser mm/cm/m exact lengths, Set size, dimension display, factor/degrees, Undo and project reopen PASS');
 assert.deepEqual(errors,[]);
 console.log('Total Gizmo exact calculations: stationary Touch/Pencil and unchanged drags, object/component exact values, Cancel, and one Undo passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
