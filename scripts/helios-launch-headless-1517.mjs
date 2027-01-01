import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true}),page=await context.newPage();
 page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const address='http://127.0.0.1:'+server.address().port+'/',destination='https://crisbezz.github.io/HeliosStudio/';
 // The standalone deployment is checked independently. Intercept its exact URL
 // here to verify real new-tab navigation without an external dependency in CI.
 let launchCount=0;await context.route(destination,route=>{launchCount++;return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Helios Studio test destination</title>'})});
 await page.goto(address,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabExportAs&&globalThis.__boxlabObjectManager?.activeObject?.());
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return JSON.stringify({id:o.id,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,uv:o.glbPassthrough,groups:o.mesh.faceGroups,selection:[__boxlabSelectionBridge.mode(),__boxlabSelectionBridge.indices()],history:__boxlabHistory.undoStack.length},(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)});
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});__boxlabSelectionBridge.set('face',[0],0);});
 const initial=await snap(),view=page.locator('#viewModes > summary'),link=page.locator('#heliosStandaloneLink');
 const openView=async()=>{if(!(await page.locator('#viewModes').evaluate(n=>n.open)))await view.tap();await link.waitFor({state:'visible'});};
 await openView();
 if(process.env.BOXLAB_VIEW_SCREENSHOT)await page.screenshot({path:process.env.BOXLAB_VIEW_SCREENSHOT});
 assert.equal(await link.getAttribute('href'),destination);assert.equal(await link.getAttribute('target'),'_blank');assert.match(await link.getAttribute('rel'),/noopener/);
 const launch=async(action)=>{const opened=context.waitForEvent('page');await action();const tab=await opened;await tab.waitForURL(destination);await tab.waitForLoadState('domcontentloaded');assert.equal(await tab.evaluate(()=>window.opener),null);assert.equal(page.url(),address);assert.equal(await snap(),initial);await tab.close();await page.bringToFront();};
 await launch(()=>link.tap());console.log('Finger launch opens one independent tab');
 await openView();await link.scrollIntoViewIfNeeded();const box=await link.boundingBox(),cdp=await context.newCDPSession(page);
 await launch(async()=>{const x=box.x+box.width/2,y=box.y+box.height/2;await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1,pointerType:'pen'});await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1,pointerType:'pen'});});
 await openView();await launch(()=>link.press('Enter'));assert.equal(launchCount,3);console.log('Pencil and keyboard launch independently; modelling state exact');
 // Reuse existing GLB UI; selection of GLB must not silently trigger a download.
 await openView();await page.locator('#heliosExportOptionsBtn').tap();console.log('Export shortcut tapped');
 await page.waitForFunction(()=>document.querySelector('#fileMenu').open&&__boxlabExportAs.format==='glb'&&!document.querySelector('#viewModes').open);
 assert.equal(await snap(),initial);console.log('GLB options open');
 const download=page.waitForEvent('download');await page.locator('#exportAsBtn').tap();const file=await download;assert.match(file.suggestedFilename(),/\.glb$/i);const bytes=await fs.readFile(await file.path());assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(await snap(),initial);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 console.log('Existing GLB export produces actual valid binary, no project edits');
 await openView();await page.locator('#viewportRenderLooks [data-render="pathtrace"]').tap();if(await page.locator('#viewModes').evaluate(n=>n.open))await view.tap();
 const dock=page.locator('#boxlabHeliosDock'),studio=dock.locator('[data-do="return-studio"]');
 await page.waitForFunction(()=>document.querySelector('.helios-status')?.textContent==='Helios ready',{},{timeout:120000});
 await dock.locator('[data-tab="materials"]').tap();
 const scroll=dock.locator('.helios-panel-body');await scroll.evaluate(n=>n.scrollTop=n.scrollHeight);
 assert((await scroll.evaluate(n=>n.scrollTop))>0,'material panel scrolls');
 await dock.locator('[data-tab="lights"]').tap();assert.equal(await scroll.evaluate(n=>n.scrollTop),0);
 await dock.locator('[data-tab="materials"]').tap();assert.equal(await scroll.evaluate(n=>n.scrollTop),0);
 await dock.locator('.helios-dock-toggle').tap();assert(await dock.evaluate(n=>n.classList.contains('is-collapsed')));
 assert(await studio.isVisible());if(process.env.BOXLAB_DOCK_SCREENSHOT)await page.screenshot({path:process.env.BOXLAB_DOCK_SCREENSHOT});await studio.tap();
 await page.waitForFunction(()=>document.querySelector('#viewportRenderLooks [data-render="studio"]').classList.contains('active')&&!__boxlabHeliosTraceActive&&document.querySelector('#boxlabHeliosDock').hidden);
 assert.equal(await snap(),initial);assert.deepEqual(errors,[]);
 console.log('PASS actual Helios start, scroll reset, collapsed Studio return, original model/history preserved');
 // Compact split view: both new controls fit inside the View dock.
 await page.setViewportSize({width:700,height:520});await openView();await link.scrollIntoViewIfNeeded();
 const dimensions=await page.evaluate(()=>[...document.querySelectorAll('.viewport-launch-row > *')].map(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height}}));
 assert(dimensions.every(r=>r.left>=0&&r.right<=700&&r.height>=40),JSON.stringify(dimensions));
 console.log('PASS compact 700px view controls',dimensions);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
