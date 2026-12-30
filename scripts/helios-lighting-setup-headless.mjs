import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{
 try{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));
  if(file!==root&&!file.startsWith(root+path.sep))throw Error();
  if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
  let bytes=await fs.readFile(file);
  if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true});
 page.setDefaultTimeout(45000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());

 // Observe authoritative emitted tracer state (not DOM slider values alone).
 await page.evaluate(()=>{window.__heliosObservations=[];document.addEventListener('boxlab-helios-trace-state',e=>{if(e.detail.ready)window.__heliosObservations=[e.detail.state]});});
 await page.locator('#viewModes > summary').tap();
 await page.locator('#viewportRenderLooks [data-render="pathtrace"]').tap();
 if(await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
 await page.waitForFunction(()=>window.__heliosObservations?.length===1,{},{timeout:120000});
 const dock=page.locator('#boxlabHeliosDock');
 const last=()=>page.evaluate(()=>{const s=__heliosObservations[0];return {lights:s.lights,settings:s.settings,materials:s.materials.map(m=>({id:m.id,name:m.name,color:m.color,roughness:m.roughness,metalness:m.metalness})),camera:s.cameraFov}});
 const snapshot=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return {verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,history:__boxlabHistory.undoStack.length}});
 const original=await snapshot();
 const rig=dock.locator('[data-do="lighting-rig"][data-id="golden-hour"]');await rig.tap();
 await page.waitForFunction(()=>__heliosObservations[0].settings.environment==='golden');
 const golden=await last();
 const pending=page.waitForEvent('download');await dock.getByRole('button',{name:'Save lighting',exact:true}).tap();
 const f=await pending;assert.equal(f.suggestedFilename(),'BoxLab-lighting.boxlab-lighting');const bytes=await fs.readFile(await f.path()),doc=JSON.parse(bytes);
 assert.equal(doc.settings.environment,'golden');assert.equal(doc.lights.length,4);assert(!doc.materials&&!doc.camera);
 await dock.locator('[data-do="lighting-rig"][data-id="chiaroscuro"]').tap();
 await page.waitForFunction(()=>__heliosObservations[0].settings.environment==='obsidian');
 const base=await last();
 await dock.locator('.helios-lighting-file').setInputFiles({name:f.suggestedFilename(),mimeType:'application/json',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Lighting loaded'));
 const restored=await last();assert.deepEqual(restored,golden);assert.deepEqual(await snapshot(),original);
 doc.settings.maxSamples=30000;
 await dock.locator('.helios-lighting-file').setInputFiles({name:'bad.boxlab-lighting',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
 await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Lighting refused'));
 assert.deepEqual(await last(),restored);assert.deepEqual(await snapshot(),original);
 assert.deepEqual(errors,[]);console.log('PASS actual Helios trace lighting rig, portable File download/open, exact render state/model preservation and malformed refusal.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
