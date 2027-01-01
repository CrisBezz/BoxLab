import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';import {readNomadProject} from '../src/nomad-export-core.js';import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(60000);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});__boxlabBridgeState.mesh.faceGroups=__boxlabBridgeState.mesh.faces.map((_,i)=>i===0?'Panel':'Body');__boxlabObjectManager.saveActive();});
 await page.locator('#uvModeBtn').tap();await page.locator('[data-autouv="use-groups"]').check();await page.locator('[data-autouv="preview"]').tap();await page.locator('[data-autouv="apply"]').waitFor({state:'visible'});await page.locator('[data-autouv="apply"]').tap();
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const dlg=page.locator('#boxlabMaterialSlots'),ready=()=>page.waitForFunction(()=>document.querySelector('[data-material-status]').textContent.includes('Preview ready')||document.querySelector('[data-material-status]').textContent.includes('Replacement material ready'));
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh;return {uv:JSON.parse(JSON.stringify(o.glbPassthrough,(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)),vertices:m.vertices.map(v=>v.toArray()),faces:m.faces,groups:m.faceGroups};});
 const uniform=(r,g,b)=>{const a=new Uint8Array(16*16*4);for(let i=0;i<256;i++)a.set([r,g,b,255],i*4);return a;};
 const red=await encodeNomadColourPNG(uniform(160,80,40),16,16),blue=await encodeNomadColourPNG(uniform(40,80,220),16,16),rough=await encodeNomadScalarPNG(uniform(240,240,240),16,16,1);
 const normal=await encodeNomadDataPNG(uniform(191,128,238),16,16,true);
 const exact=async(key,value)=>{if(!await dlg.locator('.pbr-placement').evaluate(n=>n.open))await dlg.locator('.pbr-placement summary').tap();const f=dlg.locator('[data-placement-exact="'+key+'"]');await f.tap();await f.fill(value);await f.press('Enter');await ready();};
 const upload=async(slot,data)=>{await dlg.locator('[data-slot="'+slot+'"] input[type=file]').setInputFiles({name:slot+'.png',mimeType:'image/png',buffer:Buffer.from(data)});await ready();};
 // The whole-UV Material Slots entry and familiar preview remain unchanged.
 await page.locator('[data-material-open]').tap();await ready();await upload('color',red);await upload('normal',normal);await exact('repeat','2');await exact('rotation','90');await dlg.locator('[data-material-apply]').tap();await dlg.waitFor({state:'hidden'});
 const base=await snap();assert(base.uv.nomadMaterial.textures.color);assert.equal(base.uv.nomadMaterial.textures.normal.rotation,Math.PI/2);
 const target=page.locator('[data-zone-target]');
 assert(await target.locator('option').count()>=4);await target.selectOption({label:'Facegroup · Panel (1)'});
 const enterZone=async()=>{await page.locator('[data-zone-open]').tap();await dlg.waitFor({state:'visible'});await ready();assert(await dlg.locator('[data-material-apply]').isDisabled());assert(await page.evaluate(()=>!!__boxlabBridgeState.scene.getObjectByName('BoxLab material zone highlight')));};
 await enterZone();await upload('color',blue);await upload('roughness',rough);await upload('normal',normal);await exact('rotation','-90');
 await dlg.locator('[data-zone-preview]').tap();
 await page.waitForFunction(()=>document.querySelector('[data-material-status]').textContent.includes('Zone preview ready')).catch(async e=>{console.error(await dlg.locator('[data-material-status]').textContent());throw e;});
 assert(await dlg.locator('[data-material-apply]').isEnabled());assert(await dlg.locator('[data-zone-edit]').isVisible());assert(await page.evaluate(()=>!!__boxlabBridgeState.scene.getObjectByName('BoxLab private material placement')));assert.deepEqual(await snap(),base);
 if(process.env.MATERIAL_ZONE_SCREENSHOT)await page.screenshot({path:process.env.MATERIAL_ZONE_SCREENSHOT});
 // Reopen replacement state without any destructive action; cancel discards.
 await dlg.locator('[data-zone-edit]').tap();await ready();assert(await dlg.locator('[data-material-apply]').isDisabled());assert.deepEqual(await snap(),base);
 await dlg.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),base);assert(await page.evaluate(()=>!__boxlabBridgeState.scene.getObjectByName('BoxLab material zone highlight')));
 // UV mode captures the preceding selected faces through the real selection
 // bridge. A fragment of a connected chart is not a valid material target.
 await page.locator('#meshHealthClose').tap();await page.locator('#selectionModes button[data-mode="face"]').tap();
 await page.evaluate(()=>__boxlabSelectionBridge.set('face',[1]));await page.locator('#uvModeBtn').tap();
 assert.equal(await target.locator('option').filter({hasText:'Selected faces'}).count(),0);assert.match(await page.locator('[data-zone-note]').textContent(),/Selected faces cut through an island/);
 await page.locator('#meshHealthClose').tap();await page.evaluate(()=>__boxlabSelectionBridge.set('face',[0]));await page.locator('#uvModeBtn').tap();
 assert.deepEqual(await page.evaluate(()=>__boxlabUVMode.selectedFacesFor(__boxlabObjectManager.activeObject(),__boxlabBridgeState.mesh)),[0]);
 assert.equal(await target.locator('option:checked').textContent(),'Selected faces (1)');
 await enterZone();await upload('color',blue);await upload('roughness',rough);await upload('normal',normal);await exact('rotation','-90');
 await dlg.locator('[data-zone-preview]').tap();await page.waitForFunction(()=>document.querySelector('[data-material-status]').textContent.includes('Zone preview ready'));await dlg.locator('[data-material-apply]').tap();await dlg.waitFor({state:'hidden'});
 const after=await snap();assert.deepEqual(after.uv.uvCorners,base.uv.uvCorners);assert.deepEqual(after.vertices,base.vertices);assert.deepEqual(after.faces,base.faces);assert.deepEqual(after.groups,base.groups);
 const bytes=slot=>new Uint8Array(after.uv.images[after.uv.nomadMaterial.textures[slot].index].data),{width,rgba}=await decodeNomadColourPixels(bytes('color'),true),scalar=(await decodeNomadHeightPNG(bytes('roughness'),true)).samples;
 const centre=f=>{const uv=after.uv.uvCorners[f],u=uv.reduce((s,p)=>s+p[0],0)/uv.length,v=uv.reduce((s,p)=>s+p[1],0)/uv.length;return Math.floor(v*width)*width+Math.floor(u*width);};
 const a=centre(0),b=centre(1);assert.deepEqual([...rgba.subarray(a*4,a*4+4)],[40,80,220,255]);assert.deepEqual([...rgba.subarray(b*4,b*4+4)],[160,80,40,255]);assert.equal(scalar[a],120);assert.equal(scalar[b],128);
 const nrm=(await decodeNomadColourPixels(bytes('normal'),true)).rgba;
 assert.deepEqual([...nrm.subarray(a*4,a*4+4)],[128,64,238,255]);assert.deepEqual([...nrm.subarray(b*4,b*4+4)],[127,191,238,255]);assert.equal(after.uv.nomadMaterial.textures.normal.rotation,0);
 await page.locator('#meshHealthClose').tap();await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),base);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),after);
 const dl=async sel=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);return fs.readFile(await f.path());};
 const nom=readNomadProject(await dl('#exportShareBtn'));const mat=nom.json.materials[nom.json.meshes[0].material];assert.deepEqual(Object.keys(mat.textures).sort(),['color','normal','roughness']);for(const [slot,t] of Object.entries(mat.textures)){const im=nom.json.images[t.index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),bytes(slot));}
 if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();const glb=await dl('#exportAsBtn');assert.equal(glb.readUInt32LE(0),0x46546c67);const {json}=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength)),finish=json.materials[json.meshes[0].primitives[0].material];assert(finish.pbrMetallicRoughness.baseColorTexture);assert(finish.pbrMetallicRoughness.metallicRoughnessTexture);assert(finish.normalTexture);
 const file=await dl('#projectSaveBasicBtn');await page.reload();await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());await page.locator('#projectOpenBasicInput').setInputFiles({name:'Zone.boxlab',mimeType:'application/octet-stream',buffer:file});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),after);
 assert.deepEqual(errors,[]);console.log('PASS Auto Unwrap Facegroup and captured Selected faces zones, partial chart refusal, highlighted selection, private exact PBR atlas, edit/cancel, Apply/Undo/Redo, NOM/GLB exports and Save/Open.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
