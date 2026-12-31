import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1100,height:800},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabToolSession);

 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.waitForSelector('#surfaceDistributionLaunchBtn',{state:'attached'});
 const fixture=await page.evaluate(async()=>{
  const m=__boxlabObjectManager.activeObject().mesh;
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1497');
  const objects=[1,2].map((id,i)=>{const mesh=m.clone();for(const v of mesh.vertices){if(i)v.multiplyScalar(4);else v.multiplyScalar(.15);v.x+=i*6;}return {id,name:'Piece '+id,kind:'editable',visible:true,locked:false,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true},mesh};});
  return encodeBoxlabScene({activeId:1,selected:[1],multi:false,groups:{names:[],collapsed:[]},objects});
 });
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Surface.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(fixture))});await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const objects=()=>page.evaluate(()=>__boxlabObjectManager.objects.map(o=>({id:o.id,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,sourceId:o.sourceId||null,instance:o.instanceMatrix||null})));
 const before=await objects(),history=await page.evaluate(()=>__boxlabHistory.undoStack.length);
 const launch=async()=>{await page.locator('#surfaceDistributionLaunchBtn').evaluate(b=>b.click());await page.waitForSelector('#surfaceDistributionSession',{state:'visible'});};
 await launch();await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);
 assert.deepEqual(await objects(),before);assert.equal(await page.locator('#distributionStatus').textContent(),'6 placements · linked geometry · teal draft');
 await page.locator('#distributionMode').selectOption('edge');await page.waitForFunction(()=>document.querySelector('#distributionStatus').textContent.startsWith('12 placements'));
 await page.locator('#distributionCancel').tap();assert.deepEqual(await objects(),before);
 await launch();await page.locator('#distributionMode').selectOption('vertex');await page.waitForFunction(()=>document.querySelector('#distributionStatus').textContent.startsWith('8 placements'));
 await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===10);
 const after=await objects();assert.deepEqual(after.slice(0,2).map(o=>o.verts),before.map(o=>o.verts));assert.ok(after.slice(2).every(o=>o.sourceId===after[0].sourceId&&o.sourceId));assert.equal(await page.evaluate(()=>__boxlabHistory.undoStack.length),history+1);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);assert.deepEqual(await objects(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===10);assert.deepEqual(await objects(),after);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await menu();await page.locator('#componentLibraryName').fill('Greeble');if(!await page.locator('#componentGallery').evaluate(n=>n.open))await page.locator('#componentGallery > summary').tap();
 await page.locator('#componentGallerySave').tap();await page.waitForFunction(()=>document.querySelector('#componentGalleryStatus').textContent.startsWith('Saved Greeble'));
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await launch();await page.waitForFunction(()=>Array.from(document.querySelector('#distributionSource').options).some(o=>o.textContent.includes('Greeble')));
 await page.locator('#distributionSource').selectOption({label:'My component · Greeble'});
 await page.locator('#distributionLinked').uncheck();await page.waitForFunction(()=>document.querySelector('#distributionStatus').textContent.includes('independent copies'));
 await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===10);
 const independent=await objects();assert.deepEqual(independent.slice(0,2),before);assert.ok(independent.slice(2).every(o=>!o.sourceId));
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);assert.deepEqual(await objects(),before);
 assert.deepEqual(errors,[]);console.log('PASS distribution dock, face/edge/vertex preview, Cancel, linked placement, source retained, one Undo/Redo, real gallery source and independent copies');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
