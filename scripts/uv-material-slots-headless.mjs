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
 await page.locator('[data-uv-advanced] > summary').tap();const projection=page.locator('[data-uv-advanced] > details').filter({hasText:'Project by shape or plane'});await projection.locator('summary').tap();await page.locator('#meshHealthUVBox').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),s=__boxlabBridgeState;return {uv:JSON.parse(JSON.stringify(o.glbPassthrough,(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)),verts:s.mesh.vertices.map(v=>v.toArray()),faces:s.mesh.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots'),ready=()=>page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Preview ready'));
 const open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await ready();};
 // The side dock mirrors the Object Browser's shared responsive variables.
 const assertDock=async()=>{
  const modeLabel=await page.locator('#uvModeBtn').evaluate(n=>{const t=n.querySelector('.mode-label'),r=t.getBoundingClientRect(),b=n.getBoundingClientRect();return {label:t.textContent,inside:r.left>=b.left&&r.right<=b.right};});assert.deepEqual(modeLabel,{label:'Materials',inside:true});
  const layout=await page.evaluate(()=>{
   const d=document.querySelector('#boxlabMaterialSlots'),w=document.querySelector('#viewportWrap');
   const probe=document.createElement('div');probe.className='boxlab-object-side-dock';probe.style.visibility='hidden';w.append(probe);
   const r=d.getBoundingClientRect(),v=w.getBoundingClientRect(),expected=probe.getBoundingClientRect();probe.remove();
   const hit=e=>{const a=e.getBoundingClientRect();return e.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));};
   return {x:r.x,center:v.x+v.width/2,right:r.right,top:r.top,bottom:r.bottom,width:r.width,expectedX:expected.x,expectedWidth:expected.width,expectedTop:expected.top,maxBottom:v.bottom-16,
    tucked:getComputedStyle(document.querySelector('#boxlabToolSessionHost')).visibility,backdrop:getComputedStyle(d,'::backdrop').backgroundColor,
    rows:[...d.querySelectorAll('.pbr-row')].map(e=>({slot:e.dataset.slot,slider:e.querySelector('input[type=range]')?.ariaLabel??null,file:!!e.querySelector('input[type=file]'),clipped:e.scrollWidth>e.clientWidth+1})),
    controls:['[data-material-cancel]','[data-material-apply]'].map(q=>hit(d.querySelector(q)))};
  });
  assert(Math.abs(layout.width-layout.expectedWidth)<1&&Math.abs(layout.x-layout.expectedX)<1&&Math.abs(layout.top-layout.expectedTop)<1,JSON.stringify(layout));
  assert(layout.x>layout.center&&layout.bottom<=layout.maxBottom+1,JSON.stringify(layout));
  assert.equal(layout.tucked,'hidden');assert.equal(layout.backdrop,'rgba(0, 0, 0, 0)');
  assert(layout.controls.every(Boolean),JSON.stringify(layout));
  assert.deepEqual(layout.rows.map(r=>[r.slot,r.slider]),[['color',null],['normal','Normal strength'],['roughness','Roughness'],['metalness','Metalness'],['emissive','Emissive strength'],['opacity','Opacity'],['displacement','Displacement strength']]);assert(layout.rows.every(r=>r.file&&!r.clipped),JSON.stringify(layout));
 };
 const upload=async slot=>{await dialog.locator('[data-slot="'+slot+'"] input[type="file"]').setInputFiles({name:slot+'.png',mimeType:'image/png',buffer:Buffer.from(slotData[slot])});await page.waitForFunction(slot=>document.querySelector('[data-slot="'+slot+'"] small')?.textContent.startsWith(slot+'.png'),slot);await ready();};
 await open();await assertDock();
 // Rotate into the existing landscape gate: the private modal must still
 // be cancellable, then Continue compact view restores the model viewport.
 await page.setViewportSize({width:834,height:1194});await page.locator('#portraitNotice').waitFor({state:'visible'});
 await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),before);
 await page.locator('#continueCompactView').tap();await page.waitForFunction(()=>document.documentElement.classList.contains('boxlab-compact-ui'));
 await open();await assertDock();
 await page.setViewportSize({width:700,height:1024});await page.waitForFunction(()=>document.querySelector('#boxlabMaterialSlots').getBoundingClientRect().width<=280);await assertDock();
 await page.setViewportSize({width:1024,height:768});await page.waitForFunction(()=>!document.documentElement.classList.contains('boxlab-compact-ui')&&document.querySelector('#boxlabMaterialSlots').getBoundingClientRect().width===340);await assertDock();
 if(process.env.PBR_LAYOUT_SCREENSHOT)await page.screenshot({path:process.env.PBR_LAYOUT_SCREENSHOT});
 const white=await dialog.locator('canvas').screenshot();await upload('color');assert.notDeepEqual(await dialog.locator('canvas').screenshot(),white,'real lit sphere changes after colour load');
 const preview=dialog.locator('canvas'),lit=await preview.screenshot();const box=await preview.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.8,box.y+box.height*.65,{steps:5});await page.mouse.up();
 assert.notDeepEqual(await preview.screenshot(),lit,'lit sphere still drags in compact dock');
 const rough=dialog.locator('[data-slot=roughness] input[type=range]');await rough.fill('0.85');await ready();
 assert.equal(await dialog.locator('[data-slot=roughness] output').textContent(),'0.85');await rough.fill('0.5');await ready();
 assert.deepEqual(await snap(),before);await dialog.locator('[data-material-cancel]').tap();assert.deepEqual(await snap(),before);assert.equal(await page.locator('#boxlabToolSessionHost').evaluate(e=>getComputedStyle(e).visibility),'visible');
 await open();let beforeScalars;for(const slot of Object.keys(slotData)){if(slot==='roughness')beforeScalars=await dialog.locator('canvas').screenshot();await upload(slot);if(slot==='metalness')assert.notDeepEqual(await dialog.locator('canvas').screenshot(),beforeScalars,'real lit sphere reflects scalar maps');}
 assert.deepEqual(await snap(),before,'all five slots are a private draft');
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});const after=await snap();assert.equal(after.undo,before.undo+1);assert.deepEqual(after.verts,before.verts);assert.deepEqual(after.faces,before.faces);assert.deepEqual(after.uv.uvCorners,before.uv.uvCorners);
 assert.deepEqual(Object.keys(after.uv.nomadMaterial.textures),['color','normal','roughness','metalness','emissive']);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),before);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),after);
 // Re-open the applied material and edit its scalar and map slots. Slow
 // browser image decode only; PNG preflight and native payload are real.
 await page.evaluate(()=>{const original=window.createImageBitmap;window.__originalPBRBitmap=original;window.createImageBitmap=(...args)=>new Promise(r=>setTimeout(r,4000)).then(()=>original(...args));});
 await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Maps validated'));
 await dialog.locator('[data-slot=roughness] input[type=range]').fill('0.8');
 assert(!await dialog.locator('[data-material-apply]').isDisabled(),'Apply is immediately available even during slow sphere decode');
 assert.deepEqual(await snap(),after,'slow sphere leaves source untouched');
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 await page.evaluate(()=>{window.createImageBitmap=window.__originalPBRBitmap;delete window.__originalPBRBitmap;});
 const scalarEdited=await snap();assert.equal(scalarEdited.undo,after.undo+1);assert.equal(scalarEdited.uv.nomadMaterial.factorRoughness,.8);
 assert.deepEqual(scalarEdited.uv.images,after.uv.images);assert.deepEqual(scalarEdited.uv.uvCorners,before.uv.uvCorners);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),after);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),scalarEdited);
 await open();
 const live=dialog.locator('canvas'),roughBefore=await live.screenshot();
 const roughness=dialog.locator('[data-slot=roughness] input[type=range]');
 for(const value of ['0.15','0.95','0.25']){await roughness.fill(value);assert(!await dialog.locator('[data-material-apply]').isDisabled(),'ready scalar edits must not disable Apply');}
 assert.notDeepEqual(await live.screenshot(),roughBefore,'ready slider values update the sphere without re-decoding');
 assert.equal(await dialog.locator('[data-slot=roughness] output').textContent(),'0.25');assert.deepEqual(await snap(),scalarEdited);
 await dialog.locator('[data-slot=normal] input[type=file]').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('invalid data')});
 await page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('#boxlabMaterialSlots [data-material-status]').textContent.includes('Previous map retained'));
 assert((await dialog.locator('[data-slot=normal] small').textContent()).startsWith('normal.png'));
 await dialog.locator('[data-slot=normal] input[type=file]').setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:Buffer.from(slotData.normal)});
 await page.waitForFunction(()=>!document.querySelector('#boxlabMaterialSlots [data-material-apply]').disabled&&document.querySelector('[data-slot=normal] small').textContent.startsWith('replacement.png'));
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});
 const replacementEdited=await snap();assert.equal(replacementEdited.undo,scalarEdited.undo+1);assert.equal(replacementEdited.uv.nomadMaterial.factorRoughness,.25);assert.equal(replacementEdited.uv.nomadMaterial.textures.normal.name,'replacement.png');
 assert.deepEqual(replacementEdited.uv.uvCorners,before.uv.uvCorners);assert.deepEqual(replacementEdited.verts,before.verts);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),scalarEdited);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),replacementEdited);await page.locator('#undoBtn').tap();await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),after);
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
 assert.deepEqual(errors,[]);console.log('PBR material slots: right dock equals Objects width, portrait gate + compact/landscape, local sliders, validated Apply during slow preview, reopen/edit and invalid replacement recovery, draggable lit sphere, five map private draft, Cancel/Apply one history, Undo/Redo, re-open, Save/Open, exact NOM and lossless GLB maps PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
