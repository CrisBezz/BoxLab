import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {nomadPBRFixture} from '../tests/helpers/nomad-pbr-fixture.mjs';
import {decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
import {readNomadProject} from '../src/nomad-export-core.js';import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {objects}=await nomadPBRFixture(),p=objects[1].glbPassthrough,slotData=Object.fromEntries(['color','normal','roughness','metalness'].map(slot=>[slot,p.images[p.nomadMaterial.textures[slot].index].data]));slotData.emissive=slotData.color;
 if(process.env.PBR_PRACTICE_DIR){
  for(const [slot,name] of Object.entries({color:'01 Base Color.png',roughness:'02 Roughness.png',metalness:'03 Metalness.png',normal:'04 Normal (OpenGL +Y).png',emissive:'06 Emissive.png'}))slotData[slot]=new Uint8Array(await fs.readFile(path.join(process.env.PBR_PRACTICE_DIR,name)));
 }

 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 const projection=page.locator('#meshHealthUVDetails details').filter({hasText:'Project by shape or plane'});await projection.locator('summary').tap();await page.locator('#meshHealthUVBox').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),s=__boxlabBridgeState;return {uv:JSON.parse(JSON.stringify(o.glbPassthrough,(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)),verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots'),ready=()=>page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled);
 const open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await ready();};
 const upload=async slot=>{await dialog.locator('[data-slot="'+slot+'"] input').setInputFiles({name:slot+'.png',mimeType:'image/png',buffer:Buffer.from(slotData[slot])});await page.waitForFunction(slot=>document.querySelector('[data-slot="'+slot+'"] small')?.textContent.startsWith(slot+'.png'),slot);await ready();};
 await open();const white=await dialog.locator('canvas').screenshot();await upload('color');assert.notDeepEqual(await dialog.locator('canvas').screenshot(),white,'real lit sphere changes after colour load');
 assert.deepEqual(await snap(),before);await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),before);
 await open();let beforeScalars;for(const slot of Object.keys(slotData)){if(slot==='roughness')beforeScalars=await dialog.locator('canvas').screenshot();await upload(slot);if(slot==='metalness')assert.notDeepEqual(await dialog.locator('canvas').screenshot(),beforeScalars,'real lit sphere reflects scalar maps');}
 assert.deepEqual(await snap(),before,'all five slots are a private draft');
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});const after=await snap();assert.equal(after.undo,before.undo+1);assert.deepEqual(after.verts,before.verts);assert.deepEqual(after.faces,before.faces);assert.deepEqual(after.uv.uvCorners,before.uv.uvCorners);
 assert.deepEqual(Object.keys(after.uv.nomadMaterial.textures),['color','normal','roughness','metalness','emissive']);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),before);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),after);
 await open();await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),after);
 await page.locator('#meshHealthClose').tap();
 await page.waitForFunction(()=>{const s=__boxlabBridgeState,body=s.root.children.find(c=>c.userData.kind==='body'),m=body?.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible)?.material;return m?.map&&m.normalMap&&m.roughnessMap&&m.metalnessMap&&m.emissiveMap&&m.roughness===.5&&m.metalness===1&&m.normalScale.x===1;});

 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async selector=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(selector).tap()]);const out=await fs.readFile(await f.path());await closeMenu();return out;};
 const saved=await download('#projectSaveBasicBtn');await page.locator('#projectOpenBasicInput').setInputFiles({name:'PBR slots.boxlab',mimeType:'application/octet-stream',buffer:saved});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),{...after,undo:0});
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();const glb=await download('#exportAsBtn'),{json}=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));
 const g=json.meshes[0].primitives[0],m=json.materials[g.material],binOffset=20+glb.readUInt32LE(12)+8;assert(Number.isInteger(g.attributes.TEXCOORD_0));assert.equal(m.pbrMetallicRoughness.roughnessFactor,.5);assert.equal(m.pbrMetallicRoughness.metallicFactor,1);assert.equal(m.normalTexture.scale,1);assert.deepEqual(m.emissiveFactor,[1,1,1]);
 const image=tex=>{const view=json.bufferViews[json.images[json.textures[tex.index].source].bufferView];return glb.subarray(binOffset+(view.byteOffset||0),binOffset+(view.byteOffset||0)+view.byteLength)};
 for(const [slot,tex] of [['color',m.pbrMetallicRoughness.baseColorTexture],['normal',m.normalTexture],['emissive',m.emissiveTexture]])assert.deepEqual(image(tex),Buffer.from(slotData[slot]));
 const packed=await decodeNomadColourPixels(image(m.pbrMetallicRoughness.metallicRoughnessTexture)),r=await decodeNomadHeightPNG(slotData.roughness),m0=await decodeNomadHeightPNG(slotData.metalness);
 for(let i=0;i<r.samples.length;i++){assert.equal(packed.rgba[i*4+1],r.samples[i]);assert.equal(packed.rgba[i*4+2],m0.samples[i]);}
 const nom=readNomadProject(await download('#exportShareBtn')),mat=nom.json.materials[nom.json.meshes[0].material];
 for(const slot of Object.keys(slotData)){const im=nom.json.images[mat.textures[slot].index];assert.deepEqual(Buffer.from(nom.bin.subarray(im.offset,im.offset+im.length)),Buffer.from(slotData[slot]));}
 assert.deepEqual(errors,[]);console.log('PBR material slots: real 1024×768 lit sphere changed, five map private draft, Cancel/Apply one history, Undo/Redo, re-open, Save/Open, exact NOM and lossless GLB maps PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
