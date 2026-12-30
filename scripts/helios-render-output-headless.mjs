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
 const page=await browser.newPage({viewport:{width:800,height:600},hasTouch:true,isMobile:true,acceptDownloads:true});
 page.setDefaultTimeout(45000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 console.log('Opening BoxLab');
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());

 // Observe authoritative emitted tracer state (not DOM slider values alone).
 await page.evaluate(()=>{window.__heliosObservations=[];document.addEventListener('boxlab-helios-trace-state',e=>{if(e.detail.ready)window.__heliosObservations=[e.detail.state]});});
 await page.locator('#viewModes > summary').tap();
 await page.locator('#viewportRenderLooks [data-render="pathtrace"]').tap();
 if(await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
 await page.waitForFunction(()=>window.__heliosObservations?.length===1,{},{timeout:120000});
 console.log('Helios ready');
 const dock=page.locator('#boxlabHeliosDock');
 const last=()=>page.evaluate(()=>{const s=__heliosObservations[0];return {lights:s.lights,settings:s.settings,materials:s.materials.map(m=>({id:m.id,name:m.name,color:m.color,roughness:m.roughness,metalness:m.metalness})),camera:s.cameraFov}});
 const snapshot=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return {verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,history:__boxlabHistory.undoStack.length}});
 const original=await snapshot();
 await dock.locator('[data-tab="raytracer"]').tap();
 await dock.locator('[data-group="settings"][data-key="maxSamples"]').selectOption('32');
 await page.waitForFunction(()=>__heliosObservations[0].settings.maxSamples===32);
 const bounce=dock.locator('[data-group="settings"][data-key="maxBounces"]');await bounce.fill('1');await page.waitForFunction(()=>__heliosObservations[0].settings.maxBounces===1);
 await page.waitForFunction(()=>{const [w,h]=__heliosObservations[0].resolution,wrap=document.querySelector('#viewportWrap');return w===wrap.clientWidth&&h===wrap.clientHeight;});
 const settingsBefore=await last(),viewportBefore=await page.evaluate(()=>__heliosObservations[0].resolution);
 const cameraBefore=await page.evaluate(()=>{const c=__boxlabBridgeState.camera;return {matrix:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),aspect:c.aspect}});
 // Observe real render target calls while retaining the original WebGL renderer.
 await page.evaluate(()=>{
  window.__outputNotices=[];document.addEventListener('boxlab-helios-output-notice',e=>__outputNotices.push(e.detail));
  const r=__boxlabBridgeState.renderer,originalRender=r.render;
  window.__outputDraws={};window.__outputAspects=[];
  r.render=function(...args){const target=this.getRenderTarget();if(target){const key=[target.width,target.height,target.texture.type].join('x');__outputDraws[key]=(__outputDraws[key]||0)+1;const aspect=args[0]?.children?.[0]?.material?.uniforms?.uAspect?.value;if(target.width===384&&target.height===256&&aspect!==undefined)__outputAspects.push(aspect);}return originalRender.apply(this,args)};
 });
 const sizes=dock.locator('[data-output-size]'),render=dock.locator('[data-do="sized-output"]');
 await sizes.selectOption('512x512');
 await render.tap();console.log('512 output started');
 try{await dock.locator('[data-do="cancel-sized-output"]').tap({timeout:20000});}catch(e){console.log('Cancel diagnostics',await page.evaluate(()=>({notices:__outputNotices,draws:__outputDraws})));throw e;}
 await page.waitForFunction(()=>document.querySelector('[data-output-status]').textContent==='Render output cancelled.');
 assert.equal(await dock.locator('[data-do="save-sized-output"]').isDisabled(),true);
 await page.waitForFunction(expected=>__heliosObservations[0].resolution.every((value,i)=>value===expected[i]),viewportBefore);
 assert.deepEqual(await page.evaluate(()=>__heliosObservations[0].resolution),viewportBefore);
 console.log('Cancelled and restored');
 await sizes.selectOption('384x256');
 await render.tap();
 console.log('384x256 output started');
 await page.waitForFunction(()=>__outputNotices.length>0&&!__outputNotices[__outputNotices.length-1].running,{},{timeout:180000});
 const notice=await page.evaluate(()=>__outputNotices[__outputNotices.length-1]);assert(notice.available&&notice.text.includes('Tap Save PNG'),JSON.stringify(notice));
 const pending=page.waitForEvent('download');
 await dock.locator('[data-do="save-sized-output"]').tap();
 const file=await pending;assert.match(file.suggestedFilename(),/^BoxLab-raytrace-384x256-.*\.png$/);
 const png=await fs.readFile(await file.path());
 assert.equal(png.readUInt32BE(16),384);assert.equal(png.readUInt32BE(20),256);
 const pixels=await page.evaluate(async bytes=>{
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
  const p=ctx.getImageData(0,0,canvas.width,canvas.height).data;let min=255,max=0,opaque=0;
  for(let i=0;i<p.length;i+=4){min=Math.min(min,p[i]);max=Math.max(max,p[i]);if(p[i+3]===255)opaque++;}
  return {min,max,opaque};
 },Array.from(png));
 assert(pixels.max-pixels.min>20,JSON.stringify(pixels));assert.equal(pixels.opaque,384*256);
 const draws=await page.evaluate(()=>__outputDraws);assert(Object.entries(draws).filter(([k])=>k.startsWith('384x256x')).reduce((n,[k,v])=>n+v,0)>=33,JSON.stringify(draws));
 await page.waitForFunction(expected=>__heliosObservations[0].resolution.every((value,i)=>value===expected[i]),viewportBefore);
 assert.deepEqual(await page.evaluate(()=>__heliosObservations[0].resolution),viewportBefore);
 const aspects=await page.evaluate(()=>__outputAspects);assert.equal(aspects.length,32);assert(aspects.every(v=>v===1.5),JSON.stringify(aspects));
 assert.deepEqual(await last(),settingsBefore);
 assert.deepEqual(await snapshot(),original);
 assert.deepEqual(await page.evaluate(()=>{const c=__boxlabBridgeState.camera;return {matrix:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),aspect:c.aspect}}),cameraBefore);
 assert.deepEqual(errors,[]);console.log('PASS sized Helios render using real WebGL targets: 384×256 PNG, 32 samples plus display, opaque varying pixels, cancel/no download, viewport/camera/material/model/history exact.',draws,pixels);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
