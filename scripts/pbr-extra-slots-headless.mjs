import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {nomadPBRFixture} from '../tests/helpers/nomad-pbr-fixture.mjs';
import {decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
import {readNomadProject} from '../src/nomad-export-core.js';import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {objects}=await nomadPBRFixture(),p=objects[1].glbPassthrough,slotData={color:p.images[0].data,opacity:p.images[3].data,displacement:p.images[2].data};
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(45000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 await page.locator('[data-uv-advanced] > summary').tap();const projection=page.locator('[data-uv-advanced] > details').filter({hasText:'Project by shape or plane'});await projection.locator('summary').tap();await page.locator('#meshHealthUVBox').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),s=__boxlabBridgeState;return {uv:JSON.parse(JSON.stringify(o.glbPassthrough,(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)),verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots'),ready=()=>page.waitForFunction(()=>document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Preview ready'));
 const open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await ready();};
 const upload=async slot=>{await dialog.locator('[data-slot="'+slot+'"] input[type=file]').setInputFiles({name:slot+'.png',mimeType:'image/png',buffer:Buffer.from(slotData[slot])});await page.waitForFunction(slot=>document.querySelector('[data-slot="'+slot+'"] small')?.textContent.startsWith(slot+'.png'),slot);await ready();};
 await open();await upload('color');const opaque=await dialog.locator('canvas').screenshot();await upload('opacity');assert.notDeepEqual(await dialog.locator('canvas').screenshot(),opaque,'true alpha alters sphere pixels');
 assert.deepEqual(await snap(),before);await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),before);
 await open();await upload('color');await upload('opacity');
 const opacity=dialog.locator('[data-slot="opacity"] input[type=range]').first();await opacity.evaluate(e=>{e.value='0.55';e.dispatchEvent(new Event('input',{bubbles:true}));});
 assert.equal(await dialog.locator('[data-material-apply]').isEnabled(),true);
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});const transparent=await snap();
 assert.equal(transparent.undo,before.undo+1);assert.equal(transparent.uv.nomadMaterial.material_type,'blending');assert.deepEqual(transparent.verts,before.verts);assert.deepEqual(transparent.faces,before.faces);assert.deepEqual(transparent.uv.uvCorners,before.uv.uvCorners);
 await page.locator('#meshHealthClose').tap();
 await page.waitForFunction(()=>{const b=__boxlabBridgeState.root.children.find(c=>c.userData.kind==='body'),m=b?.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible)?.material;return m?.alphaMap&&m.transparent&&m.opacity<.7;});
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async selector=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(selector).tap()]);const out=await fs.readFile(await f.path());await closeMenu();return out;};
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn'),{json}=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength)),m=json.materials[json.meshes[0].primitives[0].material],view=json.bufferViews[json.images[json.textures[m.pbrMetallicRoughness.baseColorTexture.index].source].bufferView],start=28+glb.readUInt32LE(12);
 assert.equal(m.alphaMode,'BLEND');assert(Math.abs(m.pbrMetallicRoughness.baseColorFactor[3]-.55)<1e-6);
 const rgba=await decodeNomadColourPixels(glb.subarray(start+(view.byteOffset||0),start+(view.byteOffset||0)+view.byteLength)),a=await decodeNomadHeightPNG(slotData.opacity);assert.deepEqual(Uint8Array.from({length:a.samples.length},(_,i)=>rgba.rgba[i*4+3]),a.samples);
 // Add height to the same authoring draft: a native map, not geometry displacement.
 await page.locator('#uvModeBtn').tap();await open();await upload('displacement');
 const amount=dialog.locator('[data-slot="displacement"] input[type=range]').first();
 await amount.evaluate(e=>{e.value='0.25';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 const height=await snap();assert.deepEqual(height.verts,before.verts);assert.deepEqual(height.faces,before.faces);assert.deepEqual(height.uv.uvCorners,before.uv.uvCorners);assert.equal(height.uv.nomadMaterial.factorDisplacement,.25);assert.equal(height.undo,transparent.undo+1);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),transparent);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),height);
 await open();await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),height);await page.locator('#meshHealthClose').tap();
 const saved=await download('#projectSaveBasicBtn');await page.locator('#projectOpenBasicInput').setInputFiles({name:'Height and opacity.boxlab',mimeType:'application/octet-stream',buffer:saved});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),{...height,undo:0});
 const nom=readNomadProject(await download('#exportShareBtn')),mat=nom.json.materials[nom.json.meshes[0].material];
 assert.equal(mat.material_type,'blending');assert.equal(mat.factorDisplacement,.25);
 for(const slot of Object.keys(slotData)){const im=nom.json.images[mat.textures[slot].index];assert.deepEqual(Buffer.from(nom.bin.subarray(im.offset,im.offset+im.length)),Buffer.from(slotData[slot]));}
 let unexpected=false;page.on('download',()=>unexpected=true);await menu();await page.locator('#exportAsBtn').tap();await page.waitForFunction(()=>document.body.innerText.includes('native material cannot be preserved in GLB'));assert.equal(unexpected,false);
 assert.deepEqual(errors,[]);console.log('PBR opacity/height: actual alpha preview/factor, precise GLB alpha, height retained in native NOM, geometry unchanged, private apply/cancel, history and reopen PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
