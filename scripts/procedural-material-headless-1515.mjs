import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {decodeMaterialFile,decodeMaterialBackup} from '../src/my-materials.js';import {prepareMaterialSlot} from '../src/uv-material-slots.js';
import {decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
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
 console.log('Boot ready');await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();console.log('UV tools');
 const snap=()=>page.evaluate(async()=>{const o=__boxlabObjectManager.activeObject(),s=__boxlabBridgeState,p=o.glbPassthrough,images=[];for(const im of p?.images||[])images.push({length:im.data.length,sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',im.data))).join(',')});return {source:p?.source,material:p?.nomadMaterial,images,corners:p?.uvCorners,verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots');
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Preview ready'));
 const open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await ready();};
 const procReady=()=>page.waitForFunction(()=>document.querySelector('[data-proc-status]').textContent.startsWith('Preview ready')&&!document.querySelector('[data-proc-use]').disabled);
 const imageHash=()=>page.evaluate(()=>{const im=__boxlabBridgeState.scene.getObjectByName('BoxLab private material placement')?.material.map?.image;if(!im||!im.width||!im.height)return null;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');if(im.data){ctx.putImageData(new ImageData(new Uint8ClampedArray(im.data),im.width,im.height),0,0);}else ctx.drawImage(im,0,0);return c.toDataURL();});
 const view=async()=>{await page.waitForFunction(()=>__boxlabBridgeState.scene.getObjectByName('BoxLab private material placement')?.material.map?.image?.width>32&&document.querySelector('[data-material-status]').textContent.includes('Preview ready'));return imageHash();};
 await open();console.log('PBR ready');await dialog.locator('[data-procedural-open]').tap();await procReady();console.log('Procedural gallery ready');if(process.env.MM_SCREENSHOT_DIR)await page.screenshot({path:process.env.MM_SCREENSHOT_DIR+'/gallery.png'});
 assert.equal(await dialog.locator('[data-proc-preset]').count(),10);
 assert(await page.evaluate(()=>[...document.querySelectorAll('[data-proc-grid] img')].every(n=>n.complete&&n.naturalWidth===64)));
 await dialog.locator('[data-proc-preset="wood"]').tap();await procReady();const wood=await view();assert(wood);console.log('Wood live');if(process.env.MM_SCREENSHOT_DIR)await page.screenshot({path:process.env.MM_SCREENSHOT_DIR+'/wood.png'});
 // Actual previews and quick slider changes; source does not change.
 await dialog.locator('[data-proc-parameter="scale"]').fill('12');await dialog.locator('[data-proc-parameter="scale"]').fill('7');await procReady();const changed=await view();assert.notEqual(changed,wood);console.log('Rapid slider preview passed');assert.deepEqual(await snap(),before);
 assert(await dialog.locator('[data-material-apply]').isHidden());
 await dialog.locator('[data-proc-back]').tap();await ready();assert.deepEqual(await snap(),before);console.log('Cancelled draft');
 // Choose real brick, change controls, bake and save reusable recipe and maps.
 await dialog.locator('[data-procedural-open]').tap();await dialog.locator('[data-proc-preset="brick"]').tap();
 await dialog.locator('[data-proc-parameter="scale"]').fill('6');await dialog.locator('[data-proc-seed]').fill('123');await dialog.locator('[data-proc-seed]').press('Tab');await procReady();
 await dialog.locator('[data-proc-use]').tap();await ready();
 console.log('1K baked maps ready');assert.equal(await dialog.locator('[data-procedural-open]').textContent(),'Edit procedural recipe');
 for(const slot of ['color','normal','roughness','metalness'])assert.match(await dialog.locator('[data-slot="'+slot+'"] small').textContent(),/1024×1024/);
 assert.deepEqual(await snap(),before);
 await dialog.locator('[data-my-materials]').tap();await dialog.locator('[data-mm-name]').fill('Procedural brick');
 await dialog.locator('[data-mm-save]').tap();await page.waitForFunction(()=>document.querySelector('[data-mm-status]').textContent.includes('Saved in My Materials'));
 const get=async sel=>{const [f]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);return fs.readFile(await f.path());};
 const file=await get('[data-mm-file]'),decoded=await decodeMaterialFile(new Blob([file]),prepareMaterialSlot);
 assert.equal(decoded.draft.procedural.recipe.seed,123);assert.equal(decoded.draft.procedural.recipe.scale,6);assert.equal(decoded.draft.procedural.resolution,1024);
 assert.equal(decoded.draft.procedural.recipe.preset,'brick');assert.equal(Object.keys(decoded.draft.maps).length,4);
 const backup=await get('[data-mm-backup]');assert.deepEqual((await decodeMaterialBackup(new Blob([backup]),prepareMaterialSlot))[0].entry.draft.procedural,decoded.draft.procedural);
 await dialog.locator('[data-mm-back]').tap();await ready();await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 console.log('Recipe file and backup saved, 1K applied');const applied=await snap();assert.equal(applied.undo,before.undo+1);assert.deepEqual(applied.corners,before.corners);assert.deepEqual(applied.verts,before.verts);
 assert.equal(applied.source,'nomad');assert.deepEqual(Object.keys(applied.material.textures).sort(),['color','metalness','normal','roughness']);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough.source==='boxlab');assert.deepEqual(await snap(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough.source==='nomad');assert.deepEqual(await snap(),applied);
 // Actual export pipeline. The user wants a baked UV map set in Nomad.
 await page.locator('[data-uv-next="export"]').tap();
 const openFile=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await openFile();const nom=readNomadProject(await get('#exportShareBtn')),mat=nom.json.materials[nom.json.meshes[0].material];assert(mat.textures.color&&mat.textures.normal&&mat.textures.roughness&&mat.textures.metalness);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();await openFile();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();const glb=await get('#exportAsBtn');const g=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));const gm=g.json.materials[g.json.meshes[0].primitives[0].material];assert(gm?.pbrMetallicRoughness.baseColorTexture);assert(gm?.normalTexture);assert(gm?.pbrMetallicRoughness.metallicRoughnessTexture);
 // Native save reopens baked material independently of site data.
 await openFile();const saved=await get('#projectSaveBasicBtn');await page.reload();await page.waitForFunction(()=>__boxlabUVTools&&__boxlabObjectManager?.activeObject?.());await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});await page.locator('#projectOpenBasicInput').setInputFiles({name:'Procedural.boxlab',mimeType:'application/octet-stream',buffer:saved});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),{...applied,undo:0});
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();await page.locator('#uvModeBtn').tap();await open();
 // Restore individual recipe, reopen generator and make a genuine 2K height set.
 await dialog.locator('[data-my-materials]').tap();await dialog.locator('[data-mm-input]').setInputFiles({name:'Procedural.boxlab-material',mimeType:'application/octet-stream',buffer:file});await ready();await dialog.locator('[data-procedural-open]').tap();await procReady();
 assert.equal(await dialog.locator('[data-proc-parameter="scale"]').inputValue(),'6');assert.equal(await dialog.locator('[data-proc-seed]').inputValue(),'123');
 await dialog.locator('[data-proc-parameter="scale"]').fill('8');await dialog.locator('[data-proc-height]').tap();await dialog.locator('[data-proc-resolution]').selectOption('2048');await procReady();
 await dialog.locator('[data-proc-use]').tap();await ready();
 for(const slot of ['color','normal','roughness','metalness','displacement'])assert.match(await dialog.locator('[data-slot="'+slot+'"] small').textContent(),/2048×2048/);
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 console.log('2K with height applied');const detailed=await snap();assert(detailed.material.textures.displacement);assert.deepEqual(detailed.corners,applied.corners);
 await page.locator('[data-uv-next="export"]').tap();await openFile();const nom2=readNomadProject(await get('#exportShareBtn')),m2=nom2.json.materials[nom2.json.meshes[0].material];assert(m2.textures.displacement&&m2.textures.normal);
 assert.deepEqual(errors,[]);console.log('Procedural MM1/MM2 PASS: actual 10 preset cards, live 256px model preview and rapid controls, cancel, 1K full maps, recipe file/backup, native Apply/Undo/Redo, NOM/GLB/save reopen, recipe edit, 2K with height and NOM export.');
}catch(e){if(page){console.error('UI',await page.locator('#boxlabMaterialSlots').innerText().catch(()=>''));console.error('Status',await page.locator('#selectionStatus').textContent().catch(()=>''));console.error('Preview diagnostic',await page.evaluate(()=>{const m=__boxlabBridgeState?.scene?.getObjectByName('BoxLab private material placement'),im=m?.material?.map?.image;return {status:document.querySelector('[data-material-status]')?.textContent,visible:m?.visible,width:im?.width,height:im?.height};}).catch(()=>null));if(process.env.MM_SCREENSHOT_DIR)await page.screenshot({path:process.env.MM_SCREENSHOT_DIR+'/failure.png'}).catch(()=>{});}throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
