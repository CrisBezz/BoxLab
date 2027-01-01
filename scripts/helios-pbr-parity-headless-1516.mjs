import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {encodeNomadColourPNG,encodeNomadScalarPNG,encodeNomadHeight16PNG} from '../src/nomad-scalar-png.js';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:800,height:600},hasTouch:true,isMobile:true});const errors=[],shaderErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS|WebGLProgram/.test(m.text()))shaderErrors.push(m.text());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(60000);
 console.log('Opening BoxLab');
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 await page.locator('[data-material-open]').tap();const dialog=page.locator('#boxlabMaterialSlots');await dialog.waitFor({state:'visible'});
 const ready=()=>page.waitForFunction(()=>document.querySelector('[data-material-status]').textContent.includes('Preview ready'));
 await ready();
 const rgba=(r,g,b)=>Uint8Array.from({length:16*16*4},(_,i)=>[r,g,b,255][i%4]);
 const color=await encodeNomadColourPNG(rgba(12,12,12),16,16),emissive=await encodeNomadColourPNG(rgba(255,0,0),16,16),opacity=await encodeNomadScalarPNG(rgba(255,255,255),16,16,1),rough=await encodeNomadScalarPNG(rgba(160,160,160),16,16,1),metal=await encodeNomadScalarPNG(rgba(100,100,100),16,16,1),normal=await encodeNomadColourPNG(rgba(128,128,255),16,16),height=await encodeNomadHeight16PNG(Uint16Array.from({length:256},(_,i)=>i%16>7?65535:0),16,16);
 const upload=async(slot,data)=>{await dialog.locator('[data-slot="'+slot+'"] input[type=file]').setInputFiles({name:slot+'.png',mimeType:'image/png',buffer:Buffer.from(data)});await ready();};
 for(const [slot,data] of Object.entries({color,normal,roughness:rough,metalness:metal,emissive,opacity,displacement:height}))await upload(slot,data);
 await dialog.getByRole('slider',{name:'Emissive strength',exact:true}).fill('0.65');await ready();
 console.log('All seven slots supplied through actual Materials UI, emission factor .65');
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return JSON.stringify({verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,p:o.glbPassthrough,undo:__boxlabHistory.undoStack.length},(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)});
 await page.locator('#meshHealthClose').tap();
 const original=await snap();
 // Actual live mode, all map previews and real BVH/triangle arrays observed.
 await page.evaluate(()=>{
  window.__obs=[];window.__gpu=[];
  document.addEventListener('boxlab-helios-trace-state',e=>{if(e.detail.ready)window.__obs=[e.detail.state]});
  const r=__boxlabBridgeState.renderer,render=r.render;
  r.render=function(...args){const u=args[0]?.children?.[0]?.material?.uniforms,t=this.getRenderTarget();const ret=render.apply(this,args);
    if(t&&u?.uTriPosTex&&u.uCustomEmissiveArray&&window.__gpu.length<5){
      const a=u.uCustomAlbedoArray.value.image.data,e=u.uCustomEmissiveArray.value.image.data,tri=u.uTriPosTex.value.image.data;
      window.__gpu.push({alpha:a[3],emit:[e[0],e[1],e[2]],uv:u.uMatF.value[0].toArray(),emission:u.uMatG.value[0].toArray(),positions:Array.from(tri.slice(0,12)),textureTriangles:u.uTriPosTex.value.image.height});
    }return ret;};
 });
 await page.locator('#viewModes > summary').tap();await page.locator('#viewportRenderLooks [data-render="pathtrace"]').tap();if(await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
 await page.waitForFunction(()=>window.__obs[0]?.samples>0&&window.__gpu.length>0,{},{timeout:180000}).catch(async e=>{console.error('Trace diagnostics',await page.locator('#boxlabPathTraceHud').textContent(),shaderErrors,errors);throw e});
 const obs=await page.evaluate(()=>__obs[0].materials[0]),gpu=await page.evaluate(()=>__gpu[0]);
 assert(obs.hasCustomAlbedo&&obs.hasCustomNormal&&obs.hasCustomRoughness&&obs.hasCustomMetalness&&obs.hasCustomEmissive&&obs.hasCustomOpacity);assert.equal(obs.displacementTriangles,12288);assert(Math.abs(obs.emissiveIntensity-.65)<1e-6,JSON.stringify(obs.emissiveIntensity));
 assert(Object.values(obs.mapPreviews).every(v=>typeof v==='string'&&v.startsWith('data:image/png')));assert.deepEqual(gpu.emit,[255,0,0]);assert.equal(gpu.alpha,255);assert.equal(gpu.uv[2],1);assert.equal(gpu.uv[3],1);assert(gpu.textureTriangles>1);
 console.log('Actual Helios + GPU data ready',gpu);
 const dock=page.locator('#boxlabHeliosDock');await dock.locator('[data-tab="materials"]').tap();assert.equal(await dock.locator('.helios-map-card').count(),7);assert.match(await dock.textContent(),/Height \/ displacement/);assert.match(await dock.textContent(),/12,288 render triangles/);
 await page.evaluate(()=>__boxlabRenderModes.apply('studio'));assert.equal(await snap(),original);console.log('Native project remains exact; starting independent GPU pixel comparisons');
 // Independent GPU capture (same real adapter, real BoxLab GLB transport) at 256²,
 // one deterministic sample per case. Imported emission/alpha and private
 // displacement alter real rendered pixels; zero-height and base are exact.
 const result=await page.evaluate(async blackOpacity=>{
  const THREE=await import('three');
  const shell=await (await fetch(location.href)).text(),modeURL=new URL(shell.match(/src\/pathtrace-mode\.js\?v=[\d.]+/)[0],location.href),modeSource=await (await fetch(modeURL)).text();
  const entry=await import(new URL(modeSource.match(/const HELIOS_BUNDLE='([^']+)'/)[1],modeURL).href);
  const slots=await import(new URL(modeSource.match(/from '(\.\/uv-material-slots\.js\?v=[\d.]+)'/)[1],modeURL).href);
  const object=__boxlabObjectManager.activeObject(),draft=slots.existingMaterialDraft(object.glbPassthrough),src=draft.maps.displacement;
  const {maps,values}=draft;delete maps.displacement;
  const base=slots.buildMaterialSlotsPayload(object.glbPassthrough,{maps,values}).payload;
  const {buffer}=await __boxlabExportAs.buildGLB([{...object,glbPassthrough:base}],false);
  const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(256,256);
  const capture=async (strength,compare=false)=>{
    const trace=await entry.createBoxLabHeliosTrace(renderer,buffer,strength===null?[]:[{id:String(object.id),data:src.data,strength,midpoint:.5}]);
    trace.updateSettings({maxSamples:1,maxBounces:4,denoiser:false,envIntensity:.35});
    const id=trace.getState().materials[0].id,cam=new THREE.PerspectiveCamera(42,1,.01,20);cam.position.set(0,.73,4);cam.lookAt(0,.73,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
    const image=async()=>{trace.beginOutput(256,256);trace.renderOutput(cam);const png=trace.captureOutput(),im=await createImageBitmap(await (await fetch(png)).blob()),c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const data=ctx.getImageData(0,0,256,256).data;let red=0,green=0,blue=0;for(let y=112;y<144;y++)for(let x=112;x<144;x++){const i=(y*256+x)*4;red+=data[i];green+=data[i+1];blue+=data[i+2];}return {png,red:red/1024,green:green/1024,blue:blue/1024};};
    try{
       const on=await image();if(!compare)return {on};trace.updateMaterial(id,{emissiveIntensity:0});const off=await image();
       trace.updateMaterial(id,{emissiveIntensity:1,surfaceOpacity:1});
       await trace.uploadMaterialMap(id,'opacity',new File([new Uint8Array(blackOpacity)],'Black opacity.png',{type:'image/png'}));
       const transparent=await image();
       return {on,off,transparent};
    }finally{trace.dispose();}
  };
  try{const base=await capture(null,true),zero=await capture(0),height=await capture(1);
   return {base:{red:base.on.red,green:base.on.green,blue:base.on.blue,off:base.off.red,transparent:base.transparent.red},zeroExact:base.on.png===zero.on.png,heightChanged:base.on.png!==height.on.png,alphaChanged:base.on.png!==base.transparent.png};
  }finally{renderer.dispose();}
 },Array.from(await encodeNomadScalarPNG(rgba(0,0,0),16,16,1)));
 assert(result.base.red>result.base.green+60&&result.base.red>result.base.blue+60,JSON.stringify(result));assert(result.base.red>result.base.off+60,JSON.stringify(result));assert(result.alphaChanged&&result.base.red>result.base.transparent+15,JSON.stringify(result));assert(result.zeroExact&&result.heightChanged,JSON.stringify(result));assert.equal(await snap(),original);assert.deepEqual(shaderErrors,[]);assert.deepEqual(errors,[]);
 console.log('PASS actual shader emission, alpha, displaced silhouette/geometry, zero-strength equal, source preserved',result);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
