import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {EditableMesh} from '../src/mesh.js';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {defaultMaterialDraft,prepareMaterialSlot,buildMaterialSlotsPayload} from '../src/uv-material-slots.js';
import {encodeNomadHeight16PNG} from '../src/nomad-scalar-png.js';
import {encodeBoxlabScene} from '../src/boxlab-project-codec.js';
async function fixture(){
 const mesh=EditableMesh.cube(),draft=await defaultMaterialDraft();
 draft.maps.displacement=await prepareMaterialSlot('displacement',await encodeNomadHeight16PNG(Uint16Array.from({length:256},(_,i)=>i*257),16,16),'Generated height.png');
 draft.placement={repeat:2,rotation:.3,u:.1,v:-.1};
 const {payload,reason}=buildMaterialSlotsPayload(createNativeUVCandidate(mesh,'box'),draft);assert(payload,reason);
 mesh.extrudeFace(0,.2);
 const scene={objects:[{id:1,name:'Generated material rebind',kind:'editable',visible:true,mesh,settings:{},glbPassthrough:payload}],activeId:1};
 return Buffer.from(JSON.stringify(encodeBoxlabScene(scene)));
}
const bytes=process.env.UV_REBIND_TEST_FILE?await fs.readFile(process.env.UV_REBIND_TEST_FILE):await fixture();
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:1,acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS|GL_INVALID|TypeError/.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceSeams&&globalThis.__boxlabObjectHistory&&globalThis.__boxlabExportAs);

 page.on('dialog',d=>d.accept());
 await page.locator('#fileMenu > summary').tap();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Material rebind.boxlab',mimeType:'application/octet-stream',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#uvModeBtn').tap();
 const auto=n=>page.locator('[data-autouv="'+n+'"]');
 const state=()=>page.evaluate(async()=>{const m=__boxlabObjectManager,o=m.activeObject(),mesh=__boxlabBridgeState.mesh;return {geometry:JSON.stringify([mesh.vertices,mesh.faces,mesh.faceGroups]),uv:JSON.stringify(o.glbPassthrough.uvCorners),signature:o.glbPassthrough.uvTopologySignature,maps:await Promise.all(o.glbPassthrough.images.map(async i=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',i.data))))),material:JSON.stringify(o.glbPassthrough.nomadMaterial),paint:JSON.stringify([o.colourPaint,o.roughnessPaint,o.metalnessPaint,o.opacityPaint])};});
 const before=await state();
 await auto('preview').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="preview"]').disabled||!document.querySelector('[data-autouv="apply"]').hidden,{},{timeout:60000});
 assert(await auto('apply').isVisible());
 assert.deepEqual(await state(),before);
 assert.match(await auto('caption').textContent(),/Topology changed.*maps stay intact.*placement will change/);
 await auto('cancel').tap();assert.deepEqual(await state(),before);
 await auto('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,{},{timeout:60000});
 assert.match(await auto('apply').textContent(),/retain maps/);await auto('apply').tap();await page.waitForFunction(()=>document.querySelector('[data-autouv="caption"]').textContent.includes('original material maps retained'),{},{timeout:60000});
 const after=await state();assert.equal(after.geometry,before.geometry);assert.equal(after.material,before.material);assert.deepEqual(after.maps,before.maps);assert.notEqual(after.signature,before.signature);assert.equal(JSON.parse(after.uv).length,JSON.parse(after.geometry)[1].length);
 await page.locator('#meshHealthClose').tap();await page.locator('#undoBtn').tap();assert.deepEqual(await state(),before);await page.locator('#redoBtn').tap();assert.deepEqual(await state(),after);
 const out=await page.evaluate(async()=>{const m=__boxlabObjectManager;m.saveActive();const o=m.activeObject(),r=await __boxlabExportAs.buildNOM([o],false);return{uv:r.uvObjects,count:r.count};});assert.equal(out.uv,1);assert.equal(out.count,1);
 await page.locator('#fileMenu > summary').tap();
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const saved=await fs.readFile(await file.path());
 if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Rebound project.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await state(),after);
 assert.deepEqual(errors,[]);
 console.log('PASS stale canonical PBR UV rebind, Cancel, Undo/Redo, exact source maps/materials, native NOM export and Save/Open');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
