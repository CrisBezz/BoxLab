import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {makeUVMigrationPractice} from './uv-migration-practice-1453.mjs';
import {makeUVRectPractice} from './uv-rect-practice-1456.mjs';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
import {inspectPNG} from '../tests/helpers/png-inspect.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const rect=process.argv.includes('--rect'),generated=Buffer.from(await (rect?makeUVRectPractice():makeUVMigrationPractice())),specimen=process.env.BOXLAB_UV_PRACTICE?await fs.readFile(process.env.BOXLAB_UV_PRACTICE):generated;
 assert.deepEqual(specimen,generated);
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.setDefaultTimeout(30000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());
 const origin='http://127.0.0.1:'+server.address().port;
 const boot=async()=>{await page.goto(origin,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs&&globalThis.__boxlabUVTools);await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});return page.evaluate(()=>__boxlabObjectManager.activeId);};
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const importFile=async(name,buffer,base)=>{await menu();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),base);await closeMenu();};
 const download=async button=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);const b=await fs.readFile(await f.path());await closeMenu();return b;};
 const exportGLB=async()=>{await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();return download('#exportAsBtn');};
 const state=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),p=o.glbPassthrough,m=__boxlabBridgeState.mesh;return {mesh:JSON.stringify([m.vertices,m.faces]),uv:p.uvCorners,images:p.images.map(i=>({definition:i.definition,data:Array.from(i.data)})),material:p.nomadMaterial??p.materials,bindings:p.source==='nomad'?Object.fromEntries(Object.entries(p.nomadMaterial.textures).map(([k,v])=>[k,v.index])):Object.fromEntries([['color',p.materials[p.materialIndices[0]].pbrMetallicRoughness.baseColorTexture],['roughness',p.materials[p.materialIndices[0]].pbrMetallicRoughness.metallicRoughnessTexture],['emissive',p.materials[p.materialIndices[0]].emissiveTexture]].filter(([,v])=>v).map(([k,v])=>[k,p.textures[v.index].source]))};});
 const migrate=async({native})=>{
  const before=await state();assert.equal(before.images[before.bindings[rect?'emissive':'color']].definition[native?'type':'mimeType'],'image/jpeg');
  await page.locator('#selectionModes [data-mode="object"]').tap();if(rect)await page.locator('#uvModeBtn').tap();else await page.evaluate(()=>__boxlabUVTools.open());
  const control=n=>page.locator('[data-autouv="'+n+'"]');
  await control('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,null,{timeout:45000}).catch(async e=>{console.error(await control('status').textContent(),await page.evaluate(()=>{const p=__boxlabObjectManager.activeObject().glbPassthrough;return {materialIndices:p.materialIndices,materials:p.materials,attrs:p.originalTopology?.attributes,vertexColorCorners:p.vertexColorCorners?.length,morphTargets:p.morphTargets};}));throw e;});
  assert.deepEqual(await state(),before);await control('cancel').tap();assert.deepEqual(await state(),before);
  await control('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,null,{timeout:45000});
  await control('apply').tap();await page.waitForFunction(()=>document.querySelector('[data-autouv="status"]').textContent.includes('JPEG map converted to PNG'));
  if(native)assert.match(await control('status').textContent(),/1 grayscale map retained/);
  const after=await state();assert.equal(after.mesh,before.mesh);assert.notDeepEqual(after.uv,before.uv);assert.deepEqual(after.material,before.material);
  const img=k=>inspectPNG(Uint8Array.from(after.images[after.bindings[k]].data));
  if(rect){
   assert.match(await control('status').textContent(),/3 rectangular maps kept at source size/);assert.match(await control('status').textContent(),/straight RGBA samples retained/);
   const colour=img('color'),rough=img('roughness'),emissive=img('emissive');
   assert.deepEqual([colour.width,colour.height,colour.colorType],[96,48,6]);assert.deepEqual([rough.width,rough.height,rough.colorType],[48,24,native?0:2]);assert.deepEqual([emissive.width,emissive.height,emissive.colorType],[64,32,2]);
   const source=inspectPNG(Uint8Array.from(before.images[before.bindings.color].data));
   const values=new Set();for(let i=0;i<source.rgba.length;i+=4)values.add(source.rgba.subarray(i,i+4).join(','));
   let hidden=0,semi=0,opaque=0;
   for(let i=0;i<colour.rgba.length;i+=4){const sample=colour.rgba.subarray(i,i+4);if(sample.every(v=>v===0))continue;assert(values.has(sample.join(',')),'Migrated texel retained actual straight source RGBA');if(sample[3]===0)hidden++;else if(sample[3]===255)opaque++;else semi++;}
   assert(hidden>10&&semi>10&&opaque>10,'All three alpha classes survive, including real colour beneath zero alpha');
  }else{
   assert.equal(after.images[0].definition[native?'type':'mimeType'],'image/png');const rgb=img('color');assert.equal(rgb.colorType,2);assert(new Set(rgb.rgba.filter((_,i)=>i%4===0)).size>8,'migrated JPEG retains real colour variation');
   assert.equal(img('roughness').colorType,native?0:2);
  }
  await page.locator('#undoBtn').tap();assert.deepEqual(await state(),before);
  await page.locator('#redoBtn').tap();assert.deepEqual(await state(),after);
  await page.locator('#meshHealthClose').tap();
  await page.waitForFunction(rect=>{const m=__boxlabObjectManager,scene=__boxlabBridgeState.scene;let visible=false;scene.traverse(o=>{if(o.userData.kind==='body'&&o.children.some(c=>c.userData.boxlabUVImagePreview&&c.visible&&c.material?.map&&c.material?.roughnessMap&&(!rect||(c.material.transparent&&c.material.emissiveMap))))visible=true;});return visible&&m.activeObject();},rect);
  const saved=await download('#projectSaveBasicBtn');await boot();
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Migrated glow tile.boxlab',mimeType:'application/octet-stream',buffer:saved});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  assert.deepEqual(await state(),after);
  return after;
 };
 await importFile(rect?'Stained Glass.nom':'Glow tile.nom',specimen,await boot());
 const originalGLB=await exportGLB();
 const native=await migrate({native:true});console.log('Native migration passed');
 const migratedGLB=await exportGLB(),json=JSON.parse(migratedGLB.subarray(20,20+migratedGLB.readUInt32LE(12)).toString());
 assert(json.images.every(i=>i.mimeType==='image/png'));
 const migratedNOM=await download('#exportShareBtn'),p=parseNomadMeshes(migratedNOM).meshes[0].glbPassthrough;
 assert.equal(p.images[0].definition.type,'image/png');assert.deepEqual(Array.from(p.images[p.nomadMaterial.textures.roughness.index].data),native.images[native.bindings.roughness].data);
 await importFile('Glow tile.glb',originalGLB,await boot());
 const glb=await migrate({native:false});
 const finalNOM=await download('#exportShareBtn'),ret=parseNomadMeshes(finalNOM).meshes[0].glbPassthrough;
 assert.deepEqual(Array.from(ret.images[ret.nomadMaterial.textures.color.index].data),glb.images[glb.bindings.color].data);
 if(rect){
  assert.deepEqual(Array.from(ret.images[ret.nomadMaterial.textures.emissive.index].data),glb.images[glb.bindings.emissive].data);
  const r=inspectPNG(ret.images[ret.nomadMaterial.textures.roughness.index].data),packed=inspectPNG(Uint8Array.from(glb.images[glb.bindings.roughness].data));
  assert.deepEqual([r.width,r.height,r.colorType],[48,24,0]);
  for(let i=0;i<r.rgba.length;i+=4)assert.equal(r.rgba[i],packed.rgba[i+1],'NOM roughness retains packed G samples');
  if(process.env.BOXLAB_RECT_RETURN_NOM)await fs.writeFile(process.env.BOXLAB_RECT_RETURN_NOM,finalNOM);
 }
 assert.deepEqual(errors,[]);console.log(rect?'1456 rectangular PNG/JPEG, straight alpha, actual NOM/GLB UV migration and re-export PASS':'1453 actual File NOM and GLB JPEG UV migration, Cancel, Undo/Redo, Save/Open and re-export PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
