import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {EditableMesh} from '../src/mesh.js';
import {nomadMappedBakeFixture} from '../tests/helpers/nomad-mapped-bake-fixture.mjs';
import {encodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';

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
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('dialog',d=>d.accept());
 console.log('Opening BoxLab');
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());

 // Observe authoritative emitted tracer state (not DOM slider values alone).
 await page.evaluate(()=>{window.__heliosObservations=[];document.addEventListener('boxlab-helios-trace-state',e=>{if(e.detail.ready)window.__heliosObservations=[e.detail.state]});});
 await page.locator('#viewModes > summary').tap();
 await page.locator('#viewportRenderLooks [data-render="pathtrace"]').tap();
 if(await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
 await page.waitForFunction(()=>window.__heliosObservations?.length===1,{},{timeout:180000}).catch(async e=>{console.error('Helios diagnostics',await page.locator('#selectionStatus').textContent(),await page.locator('#boxlabPathTraceHud').textContent(),errors);throw e});
 console.log('Helios ready');
 const dock=page.locator('#boxlabHeliosDock');
 const last=()=>page.evaluate(()=>{const s=__heliosObservations[0];return {lights:s.lights,settings:s.settings,materials:s.materials.map(m=>({id:m.id,name:m.name,color:m.color,roughness:m.roughness,metalness:m.metalness})),camera:s.cameraFov}});
 const snapshot=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return {verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,history:__boxlabHistory.undoStack.length}});
 const original=await snapshot();
 // Save the exact native scene before changing render-only controls.
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const close=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 await menu();const projectDL=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();const project=await fs.readFile(await (await projectDL).path());await close();
 const loadSetup=async bytes=>{await dock.locator('.helios-render-file').setInputFiles({name:'setup.boxlab-render',mimeType:'application/json',buffer:bytes});};
 const materialState=()=>page.evaluate(()=>{const s=__heliosObservations[0],m=s.materials[0];return {color:m.color,roughness:m.roughness,texturePreset:m.texturePreset,metalness:m.metalness,hasCustomAlbedo:!!m.hasCustomAlbedo}});
 const cameraState=()=>page.evaluate(()=>{const s=__boxlabBridgeState,c=s.camera;return {position:c.position.toArray(),target:s.controls.target.toArray(),up:c.up.toArray(),fov:c.fov,zoom:c.zoom,orthographic:!!c.isOrthographicCamera};});
 const assertCamera=(a,b)=>{for(const k of ['position','target','up'])for(let i=0;i<3;i++)assert(Math.abs(a[k][i]-b[k][i])<1e-6,k);for(const k of ['fov','zoom','orthographic'])assert.equal(a[k],b[k]);};
 await dock.locator('[data-do="lighting-rig"][data-id="golden-hour"]').tap();
 await dock.locator('[data-tab="materials"]').tap();
 await dock.locator('[data-do="toggle-presets"]').tap();await dock.locator('[data-do="material-preset"]').filter({hasText:'Concrete'}).first().tap();
 await page.waitForFunction(()=>__heliosObservations[0].materials[0].texturePreset==='concrete');
 await dock.locator('[data-group="material"][data-key="roughness"]').fill('0.37');
 await dock.locator('[data-tab="camera"]').tap();await dock.locator('[data-do="camera"][data-id="top"]').tap();
 await dock.locator('[data-group="camera"][data-key="fov"]').fill('47');
 await page.waitForFunction(()=>__heliosObservations[0].cameraFov===47);
 const expectedCamera=await cameraState(),expectedMaterial=await materialState();
 await dock.locator('[data-tab="lights"]').tap();
 const pending=page.waitForEvent('download');await dock.getByRole('button',{name:'Save render setup',exact:true}).tap();
 const f=await pending;assert.equal(f.suggestedFilename(),'BoxLab-render.boxlab-render');const bytes=await fs.readFile(await f.path()),doc=JSON.parse(bytes);
 console.log('Native setup downloaded');
 assert.equal(doc.settings.environment,'golden');assert.equal(doc.camera.fov,47);assert.equal(doc.materials[0].texturePreset,'concrete');
 assert(!bytes.includes(Buffer.from('mapPreviews')));
 await dock.locator('[data-do="lighting-rig"][data-id="chiaroscuro"]').tap();
 await dock.locator('[data-tab="materials"]').tap();await dock.locator('[data-group="material"][data-key="roughness"]').fill('0.81');
 await dock.locator('[data-tab="camera"]').tap();await dock.locator('[data-do="camera"][data-id="side"]').tap();
 await dock.locator('[data-tab="lights"]').tap();await loadSetup(bytes);
 await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Render setup loaded'));
 assert.deepEqual(await materialState(),expectedMaterial);assertCamera(await cameraState(),expectedCamera);
 await page.waitForFunction(()=>__heliosObservations[0].samples>0);assert.deepEqual(await snapshot(),original);
 const bad=structuredClone(doc);bad.scene='ab'.repeat(32);await loadSetup(Buffer.from(JSON.stringify(bad)));
 await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Render setup refused'));
 assert.deepEqual(await materialState(),expectedMaterial);assertCamera(await cameraState(),expectedCamera);
 // Change view mode and reopen the native project, then restore matching setup.
 await page.evaluate(()=>__boxlabRenderModes.apply('studio'));
 await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'original.boxlab',mimeType:'application/octet-stream',buffer:project});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.includes('Opened .boxlab'));await close();
 await page.evaluate(()=>{__heliosObservations=[];__boxlabRenderModes.apply('pathtrace')});
 await page.waitForFunction(()=>__heliosObservations.length>0);
 await dock.locator('[data-tab="lights"]').tap();
 await loadSetup(bytes);await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Render setup loaded'));
 assert.deepEqual(await materialState(),expectedMaterial);assertCamera(await cameraState(),expectedCamera);
 assert.deepEqual((await snapshot()).verts,original.verts);assert.deepEqual((await snapshot()).faces,original.faces);
 await page.waitForFunction(()=>__heliosObservations[0].samples>0);assert.deepEqual(errors,[]);
 console.log('PASS actual GPU render setup: native project reopen, exact camera and supported materials, scene digest mismatch refusal and model/history preservation.');
 // Real imported five-map source proof, including exact packed scalar map previews.
 const sample=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/modifier-bake-1334.boxlab'),'utf8')),raw=sample.objects[0],mesh=new EditableMesh(raw.mesh.vertices,raw.mesh.faces,new Map(raw.mesh.creases),raw.mesh.faceGroups);
 const {object:source}=await nomadMappedBakeFixture(),payload={...source.glbPassthrough,uvTopologySignature:signature(mesh)};
 const uv=payload.uvCorners[0];payload.uvCorners=mesh.faces.map(face=>face.map((_,i)=>uv[i]));
 const imported=Buffer.from(JSON.stringify(encodeBoxlabScene({...sample,objects:[{...raw,name:'Imported PBR proof',mesh,glbPassthrough:payload,settings:{...raw.settings,subd:false,mirror:{x:false,y:false,z:false}}}]})));
 await page.evaluate(()=>__boxlabRenderModes.apply('studio'));
 await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'mapped.boxlab',mimeType:'application/octet-stream',buffer:imported});
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Imported PBR proof');await close();
 await page.evaluate(()=>{__heliosObservations=[];__boxlabRenderModes.apply('pathtrace')});
 await page.waitForFunction(()=>__heliosObservations.length>0&&__heliosObservations[0].materials[0].hasCustomAlbedo,{},{timeout:120000});
 const maps=()=>page.evaluate(()=>{const m=__heliosObservations[0].materials[0];return {previews:m.mapPreviews,flags:[m.hasCustomAlbedo,m.hasCustomNormal,m.hasCustomRoughness,m.hasCustomMetalness],texturePreset:m.texturePreset};});
 const nativeMaps=await maps();assert.deepEqual(nativeMaps.flags,[true,true,true,true]);
 const nativePayload=await page.evaluate(()=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough));
 await dock.locator('[data-tab="materials"]').tap();await dock.locator('[data-group="material"][data-key="roughness"]').fill('0.33');
 await page.waitForFunction(()=>__heliosObservations[0].materials[0].roughness===.33);
 await dock.locator('[data-tab="lights"]').tap();const mappedDL=page.waitForEvent('download');await dock.locator('[data-do="save-render-setup"]').tap();
 const mappedSetup=await fs.readFile(await (await mappedDL).path());
 await dock.locator('[data-tab="materials"]').tap();await dock.locator('[data-group="material"][data-key="roughness"]').fill('0.72');
 await dock.locator('[data-tab="lights"]').tap();await loadSetup(mappedSetup);
 await page.waitForFunction(()=>__heliosObservations[0].materials[0].roughness===.33);
 assert.deepEqual(await maps(),nativeMaps);assert.equal(await page.evaluate(()=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough)),nativePayload);
 const mismatched=JSON.parse(mappedSetup);mismatched.materials[0].texturePreset='concrete';await loadSetup(Buffer.from(JSON.stringify(mismatched)));
 await page.waitForFunction(()=>document.querySelector('[data-lighting-status]').textContent.startsWith('Render setup refused'));assert.deepEqual(await maps(),nativeMaps);
 assert.deepEqual(errors,[]);console.log('PASS actual imported GLB PBR source identities: four map previews and source payload byte-equal after material factor restore; imported preset reassignment refused.');

}finally{await browser?.close();await new Promise(r=>server.close(r));}
