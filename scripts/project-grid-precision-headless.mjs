import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit',timeout:90000});
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.(),null,{timeout:90000});
 await page.locator('#selectionModes [data-mode="object"]').tap();

 const field=page.locator('[data-grid-step]'),units=page.locator('[data-grid-unit]'),snap=page.locator('[data-grid-snap]');
 const view=page.locator('#viewModes > summary');
 const floor=page.locator('#floorToggleBtn');
 await view.tap();await page.locator('#projectGridControls').waitFor({state:'visible'});
 await units.selectOption('mm');assert.equal(await field.inputValue(),'100');
 await field.fill('125');await field.press('Enter');
 assert.equal(await page.evaluate(()=>globalThis.__boxlabProjectGrid.get().step),.125);
 assert.equal(await snap.isChecked(),false);await snap.tap();assert.equal(await snap.isChecked(),true);
 await view.tap();
 if(await floor.getAttribute('data-floor-state')==='plane')await floor.tap();
 else if(await floor.getAttribute('data-floor-state')==='off'){await floor.tap();await floor.tap();}
 await page.waitForFunction(()=>{let grid;__boxlabBridgeState.scene.traverse(o=>{if(o.type==='GridHelper')grid=o;});return grid?.visible&&grid.geometry.userData.minor===.125;});
 assert.match(await floor.getAttribute('aria-label'),/minor 125 mm · major 1250 mm/);
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'});
 const cdp=await page.context().newCDPSession(page);
 const exact=page.getByRole('textbox',{name:'Exact transform value'});
 const snapshot=()=>page.evaluate(()=>({xyz:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),undo:__boxlabHistory.undoStack.length}));
 const show=async()=>{const mode=await page.evaluate(()=>__boxlabSelectionBridge.mode());
  await page.waitForFunction(m=>{const g=document.querySelector('#totalGizmo');return g&&!g.hidden&&g.dataset.mode===m;},mode);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();
  await page.waitForFunction(m=>{const g=document.querySelector('#totalGizmo');return g&&!g.hidden&&g.dataset.mode===m&&g.dataset.hubState==='transform';},mode);
 };
 const invoke=async(drag,expectExact=true)=>{
  await show();
  const [x,y]=await hub.locator('.tg-handle.tg-axis.tg-x').evaluate(el=>{
   const matrix=el.getScreenCTM();
   for(let j=2;j<38;j++){const p=el.getPointAtLength(j/40*el.getTotalLength());const {x,y}=new DOMPoint(p.x,p.y).matrixTransform(matrix);const n=document.elementFromPoint(x,y);if(n===el||n?.__visual===el)return[x,y];}
   throw Error('No X handle hit zone');
  });
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',[{x,y}]);if(drag)await touch('touchMove',[{x:x+70,y:y-30}]);await touch('touchEnd',[]);
  if(expectExact)await exact.waitFor({state:'visible'});
 };
 // Both snap modes may be armed; explicit increment mode takes priority on
 // an axis handle, not on free/plane moves.
 await page.evaluate(()=>{document.querySelector('#inferenceSnapToggle').checked=true;});
 const before=await snapshot();await invoke(true);
 const moved=await snapshot(),delta=moved.xyz[0][0]-before.xyz[0][0];
 assert(Math.abs(delta)>.01);assert(Math.abs(delta/.125-Math.round(delta/.125))<1e-8);
 for(let i=0;i<before.xyz.length;i++){assert(Math.abs(moved.xyz[i][0]-before.xyz[i][0]-delta)<1e-8);assert.equal(moved.xyz[i][1],before.xyz[i][1]);assert.equal(moved.xyz[i][2],before.xyz[i][2]);}
 await exact.press('Escape');await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),before);
 await invoke(false);await exact.fill('17');await page.locator('#transformFloatInput').getByRole('button',{name:'Apply'}).tap();
 const entered=await snapshot();assert(Math.abs(entered.xyz[0][0]-before.xyz[0][0]-.017)<1e-8,'exact move bypasses increment');
 await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),before);
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await menu();const pending=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();const saved=JSON.parse(await fs.readFile(await (await pending).path()));
 assert.deepEqual(saved.gridPrecision,{step:.125,snap:true});assert.equal(saved.lengthUnit,'mm');
 page.on('dialog',d=>d.accept());
 const open=async(data,name)=>{await page.locator('#projectOpenBasicInput').setInputFiles({name:name+'.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(data))});await page.waitForFunction(name=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&document.querySelector('#exportFileName').value===name,name);};
 const {gridPrecision,lengthUnit,...legacy}=saved;
 await open(legacy,'Legacy grid');assert.deepEqual(await page.evaluate(()=>__boxlabProjectGrid.get()),{step:.1,snap:false});
 await open(saved,'Physical grid');assert.deepEqual(await page.evaluate(()=>__boxlabProjectGrid.get()),{step:.125,snap:true});
 // Component axis movement retains original component selection/history and
 // exact increment; select a visible vertex through the existing bridge.
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#selectionModes [data-mode="vertex"]').tap();
 await page.evaluate(()=>__boxlabSelectionBridge.set?.('vertex',[4]));
 await page.waitForFunction(()=>__boxlabSelectionBridge.indices().includes(4));
 const component=await snapshot();await invoke(true,false);const edited=await snapshot();
 const dx=edited.xyz[4][0]-component.xyz[4][0];
 assert(Math.abs(dx)>.01);assert(Math.abs(dx/.125-Math.round(dx/.125))<1e-8);
 for(let i=0;i<component.xyz.length;i++)if(i!==4)assert.deepEqual(edited.xyz[i],component.xyz[i]);
 if(await exact.isVisible())await exact.press('Escape');await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),component);
 assert.deepEqual(errors,[]);console.log('Grid precision View UI, actual visible geometry, touch increment axis Move, exact bypass, Undo and native project Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
