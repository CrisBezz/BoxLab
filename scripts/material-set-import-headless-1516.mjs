import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {decodeMaterialFile,decodeMaterialBackup} from '../src/my-materials.js';import {prepareMaterialSlot} from '../src/uv-material-slots.js';import {collectMaterialSet,prepareMaterialSet} from '../src/material-set-import.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadHeight16PNG,encodeImportedRGBAPNG,decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
import {readNomadProject} from '../src/nomad-export-core.js';import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,page;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('dialog',d=>d.accept());page.setDefaultTimeout(50000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 const snap=()=>page.evaluate(async()=>{const o=__boxlabObjectManager.activeObject(),s=__boxlabBridgeState,p=o.glbPassthrough,images=[];for(const im of p?.images||[])images.push({length:im.data.length,sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',im.data))).join(',')});return {source:p?.source,material:p?.nomadMaterial,images,corners:p?.uvCorners,verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots'),q=s=>dialog.locator(s);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Preview ready'));
 const open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await ready();};
 const get=async sel=>{const [f]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);return fs.readFile(await f.path());};
 const openFile=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const input=(name,data)=>({name,mimeType:name.endsWith('.png')?'image/png':name.endsWith('.zip')?'application/zip':'application/octet-stream',buffer:Buffer.from(data)});
 // Genuine baked 2K files with all seven slots: alpha split, packed ORM and
 // DirectX normal conversion, optional exact height.
 const size=2048,pixels=new Uint8Array(size*size*4),normal=new Uint8Array(pixels.length),alpha=new Uint8Array(pixels.length),height=new Uint16Array(size*size);
 for(let i=0;i<height.length;i++){const x=i%size,y=Math.floor(i/size),c=((x>>7)^(y>>7))&1;pixels.set(c?[212,82,55,255]:[46,105,220,255],i*4);normal.set([128,c?90:166,247,255],i*4);alpha.set([c?212:46,c?82:105,c?55:220,c?255:110],i*4);height[i]=c?21845:43691;}
 const packed=await encodeNomadDataPNG(pixels,size,size,true),base=await encodeImportedRGBAPNG(alpha,size,size,true,true),norm=await encodeNomadDataPNG(normal,size,size,true),em=await encodeNomadColourPNG(pixels,size,size,true),h=await encodeNomadHeight16PNG(height,size,size);
 const files=[input('Brick_albedo.png',base),input('Brick_orm.png',packed),input('Brick_normal.png',norm),input('Brick_emission.png',em),input('Brick_height.png',h)];
 await open();await q('[data-texture-set-open]').tap();await q('[data-set-files]').setInputFiles(files);await page.waitForFunction(()=>document.querySelectorAll('[data-set-role]').length===5);
 assert(await q('[data-set-use]').isDisabled());assert.match(await q('[data-set-status]').textContent(),/OpenGL or DirectX/);
 await q('[data-set-role="Brick_albedo.png"]').selectOption('color-alpha');await q('[data-set-role="Brick_normal.png"]').selectOption('normal-dx');
 assert(!await q('[data-set-use]').isDisabled());assert.match(await q('[data-set-use]').textContent(),/7 maps/);
 // Cancelled review leaves original draft and model.
 await q('[data-set-back]').tap();await ready();assert.deepEqual(await snap(),before);assert.match(await q('[data-slot="color"] small').textContent(),/White/);
 await q('[data-texture-set-open]').tap();await q('[data-set-files]').setInputFiles(files);await page.waitForFunction(()=>document.querySelectorAll('[data-set-role]').length===5);
 await q('[data-set-role="Brick_albedo.png"]').selectOption('color-alpha');await q('[data-set-role="Brick_normal.png"]').selectOption('normal-dx');await q('[data-set-name]').fill('MM import brick');
 await q('[data-set-use]').tap();await ready();
 for(const slot of ['color','normal','roughness','metalness','emissive','opacity','displacement'])assert.match(await q('[data-slot="'+slot+'"] small').textContent(),/2048×2048/);
 assert.deepEqual(await snap(),before);
 // Failed unsupported graph import and duplicate assignment leave entire set.
 await q('[data-texture-set-open]').tap();await q('[data-set-files]').setInputFiles(input('wood.ptex',Buffer.from('{}')));
 await page.waitForFunction(()=>document.querySelector('[data-set-status]').textContent.includes('ptex'));
 await q('[data-set-back]').tap();await ready();assert.match(await q('[data-slot="normal"] small').textContent(),/2048×2048/);
 await q('[data-my-materials]').tap();const matFile=await get('[data-mm-file]'),decoded=await decodeMaterialFile(new Blob([matFile]),prepareMaterialSlot);
 assert.equal(decoded.name,'MM import brick');assert.equal(Object.keys(decoded.draft.maps).length,7);
 const n=(await decodeNomadColourPixels(decoded.draft.maps.normal.data,true)).rgba;
 assert.deepEqual([...n.slice(0,4)],[128,89,247,255]);
 const a=(await decodeNomadHeightPNG(decoded.draft.maps.opacity.data,true)).samples;assert.equal(a[0],110);
 const r=(await decodeNomadHeightPNG(decoded.draft.maps.roughness.data,true)).samples;assert.equal(r[0],105);
 const m=(await decodeNomadHeightPNG(decoded.draft.maps.metalness.data,true)).samples;assert.equal(m[0],220);
 assert.deepEqual(decoded.draft.maps.displacement.data,h);
 await q('[data-mm-back]').tap();await ready();
 // Direct map ZIP saves the seven validated draft maps without touching history.
 const savedZip=await get('#boxlabMaterialSlots [data-material-zip]');
 const reviewed=await collectMaterialSet([Object.assign(new Blob([savedZip]),{name:'Brick.zip'})]);
 const round=await prepareMaterialSet(reviewed.rows,prepareMaterialSlot,{manifest:reviewed.manifest});
 assert.deepEqual(round.values,decoded.draft.values);
 for(const k of Object.keys(decoded.draft.maps))assert.deepEqual(round.maps[k].data,decoded.draft.maps[k].data,k);
 assert.deepEqual(await snap(),before);
 // Explicitly forbid a portable archive that would silently lose placement.
 await q('.pbr-placement > summary').tap();
 const repeat=q('[data-placement-exact="repeat"]');await repeat.fill('2');await repeat.press('Enter');
 assert(await q('[data-material-zip]').isDisabled());assert.match(await q('[data-material-zip]').textContent(),/Bake placement/);
 await q('[data-placement-reset]').tap();await ready();
 assert(!await q('[data-material-zip]').isDisabled());assert.deepEqual(await snap(),before);
 await q('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});const applied=await snap();assert.equal(applied.undo,before.undo+1);assert.deepEqual(applied.corners,before.corners);assert.deepEqual(applied.verts,before.verts);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough.source==='boxlab');assert.deepEqual(await snap(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough.source==='nomad');assert.deepEqual(await snap(),applied);
 await page.locator('[data-uv-next="export"]').tap();await openFile();const nom=readNomadProject(await get('#exportShareBtn')),mat=nom.json.materials[nom.json.meshes[0].material];assert.deepEqual(Object.keys(mat.textures).sort(),['color','displacement','emissive','metalness','normal','opacity','roughness']);
 for(const slot of Object.keys(mat.textures)){const im=nom.json.images[mat.textures[slot].index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),decoded.draft.maps[slot].data);}
 // Existing BoxLab baked ZIP round-trip: source factors retained, map bytes
 // exact, no public network required. Generate fixture using the real packer.
 const zip=await page.evaluate(async()=>{const {packPBRMapSet}=await import('./src/pbr-paint-layers.js');const payload=__boxlabObjectManager.activeObject().glbPassthrough;return Array.from(new Uint8Array(await packPBRMapSet(payload).arrayBuffer()));});
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();await page.locator('#uvModeBtn').tap();await open();await q('[data-texture-set-open]').tap();await q('[data-set-files]').setInputFiles(input('Baked material.zip',zip));
 await page.waitForFunction(()=>document.querySelector('[data-set-notes]').textContent.includes('factors retained'));
 await q('[data-set-use]').tap();await ready();assert.deepEqual(await snap(),applied);assert.match(await q('[data-slot="displacement"] small').textContent(),/2048×2048/);
 // Clear Height for compatible GLB export. Normal, opacity and emission remain.
 await q('[data-slot="displacement"] [data-clear]').tap();await ready();await q('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 await page.locator('[data-uv-next="export"]').tap();await openFile();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await get('#exportAsBtn'),g=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength)),gm=g.json.materials[g.json.meshes[0].primitives[0].material];
 assert(gm.pbrMetallicRoughness.baseColorTexture&&gm.normalTexture&&gm.pbrMetallicRoughness.metallicRoughnessTexture&&gm.emissiveTexture);assert.equal(gm.alphaMode,'BLEND');
 await openFile();const saved=await get('#projectSaveBasicBtn');const persisted=await snap();
 await page.reload();await page.waitForFunction(()=>__boxlabUVTools&&__boxlabObjectManager?.activeObject?.());await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});await page.locator('#projectOpenBasicInput').setInputFiles(input('Bulk import.boxlab',saved));await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),{...persisted,undo:0});
 assert.deepEqual(errors,[]);console.log('MM3 PASS: touch file picker and explicit role review, cancel, real 2K seven-map set, alpha and ORM splitting, DirectX normal inversion, portable material, actual NOM bytes, Undo/Redo, BoxLab ZIP round-trip, GLB alpha/emission and Save/Open; external network blocked.');
}catch(e){if(page){console.error('UI',await page.locator('#boxlabMaterialSlots').innerText().catch(()=>''));console.error('Status',await page.locator('#selectionStatus').textContent().catch(()=>''));}throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
