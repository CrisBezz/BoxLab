import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {parseNomadMeshes} from '../src/nomad-import-core.js';import {readNomadProject} from '../src/nomad-export-core.js';import {inspectPNG} from '../tests/helpers/png-inspect.mjs';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.setDefaultTimeout(25000);

 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const baseId=await page.evaluate(()=>__boxlabObjectManager.activeId);
 const importFile=async(name,buffer)=>{
  await openMenu();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
  await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});
 };
 const fixture=process.env.BOXLAB_SHADE_BAY_SPECIMEN||path.join(root,'tests/fixtures/shade-bay-handoff-1427.gltf');
 const specimen=await fs.readFile(fixture),source=JSON.parse(specimen);
 await importFile('BoxLab shade bay.gltf',specimen);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===9);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),baseId);
 const download=async button=>{
  await openMenu();
  const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);
  return fs.readFile(await f.path());
 };
 const resave=()=>download('#projectSaveBasicBtn');
 const restore=async (bytes,count=8)=>{
  await openMenu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Shade bay.boxlab',mimeType:'application/octet-stream',buffer:bytes});
  await page.locator('#projectAuditResult').filter({hasText:new RegExp('Opened .boxlab.*'+count+' objects')}).waitFor();
 };
 const scene=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager;m.saveActive();return m.objects.map(o=>[o.name,o.visible,o.mesh.vertices.map(v=>v.toArray()),o.mesh.faces]);
 });
 const original=await scene(),saved=await resave();
 if(process.env.BOXLAB_SHADE_BAY_STEP_LOG)console.log('Shade Bay: import and first save');
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await restore(saved);
 assert.deepEqual(await scene(),original,'fresh Open restores the whole project, not just one part');
 assert.deepEqual(await resave(),saved);
 if(process.env.BOXLAB_SHADE_BAY_STEP_LOG)console.log('Shade Bay: fresh Open and resave');
 const mode=async name=>{
  if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
  if(!await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
  await page.locator('#viewportRenderLooks [data-render="'+name+'"]').tap();
 };
 const waitStudio=()=>page.waitForFunction(()=>{
  const m=__boxlabObjectManager,seen={};__boxlabBridgeState.scene.traverse(b=>{
   const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;
   const name=id&&m.objects.find(o=>o.id===id)?.name.replaceAll('_',' '),o=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);
   if(!name||!o)return;
   if(name.endsWith('Perforated screen'))seen.cut=o.castShadow&&o.material.alphaTest===.5;
   if(name.endsWith('Aqua glazing pane'))seen.glass=o.material.transparent&&o.material.opacity===.42;
   if(name.endsWith('Packed soffit panel'))seen.trim=!!o.material.emissiveMap&&o.material.aoMap===o.material.roughnessMap;
   if(name.endsWith('Sage liner'))seen.liner=!!o.material.aoMap&&!o.material.roughnessMap;
  });return seen.cut&&seen.glass&&seen.trim&&seen.liner;
 });
 await mode('studio');await waitStudio();
 if(process.env.BOXLAB_SHADE_BAY_STEP_LOG)console.log('Shade Bay: Studio materials');
 await openMenu();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/kept imported GLB\/glTF finishes on 8 objects \(3 with texture maps\)/}).waitFor({state:'attached'});
 assert.equal(glb.toString('ascii',0,4),'glTF');
 const j=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+j).toString()),bin=glb.subarray(28+j);
 const normalize=name=>name.replaceAll('_',' ').toLowerCase();
 const find=(rows,name)=>rows.find(n=>normalize(n.name).endsWith(name));
 const mat=name=>g.materials[g.meshes[find(g.nodes,name).mesh].primitives[0].material];
 const mapBytes=info=>{
  const image=g.images[g.textures[info.index].source],v=g.bufferViews[image.bufferView];return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 };
 const sourceBytes=i=>Buffer.from(source.images[i].uri.split(',')[1],'base64');
 assert.equal(g.nodes.filter(n=>n.mesh!==undefined).length,8);
 const shield=mat('perforated screen'),glass=mat('aqua glazing pane'),soffit=mat('packed soffit panel'),liner=mat('sage liner');
 assert.equal(shield.alphaMode,'MASK');assert.equal(shield.alphaCutoff,.5);assert.deepEqual(mapBytes(shield.pbrMetallicRoughness.baseColorTexture),sourceBytes(0));
 assert.equal(glass.alphaMode,'BLEND');assert.equal(glass.pbrMetallicRoughness.baseColorFactor[3],.42);
 assert.deepEqual(mapBytes(soffit.occlusionTexture),sourceBytes(1));assert.deepEqual(mapBytes(soffit.pbrMetallicRoughness.metallicRoughnessTexture),sourceBytes(1));
 assert.deepEqual(mapBytes(soffit.emissiveTexture),sourceBytes(2));assert.deepEqual(mapBytes(liner.occlusionTexture),sourceBytes(3));
 assert.deepEqual(await resave(),saved,'GLB export and Studio display leave the complete project unchanged');

 if(process.env.BOXLAB_SHADE_BAY_STEP_LOG)console.log('Shade Bay: Base GLB');
 let blockedGLB=0;const countBlockedGLB=()=>blockedGLB++;page.on('download',countBlockedGLB);
 await openMenu();
 await page.locator('#exportGeometry [data-export-geometry="subd"]').tap();
 await page.locator('#exportAsBtn').tap();
 await page.locator('#exportDestinationNote').filter({hasText:/Perforated.*texture maps|Soffit.*texture maps|matching Base UVs.*texture maps/i}).waitFor({state:'attached'});
 assert.equal(blockedGLB,0);page.off('download',countBlockedGLB);await openMenu();
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 assert.deepEqual(await resave(),saved);

 let refused=0;const onDownload=()=>refused++;page.on('download',onDownload);
 await openMenu();await page.locator('#exportShareBtn').tap();
 await page.waitForFunction(()=>!document.querySelector('#exportShareBtn').disabled&&!document.querySelector('#exportDestinationNote').textContent.includes('building scene'));
 const refusal=await page.locator('#exportDestinationNote').textContent();
 assert.match(refusal,/Perforated.*transparency or cutout.*GLB/i);
 assert.equal(refused,0);page.off('download',onDownload);assert.deepEqual(await resave(),saved);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const screen=await page.evaluate(()=>__boxlabObjectManager.objects.find(o=>o.name.replaceAll('_',' ').endsWith('Perforated screen')).id);
 if(!await page.locator('#objectBrowserBtn').getAttribute('aria-expanded').then(v=>v==='true'))await page.locator('#objectBrowserBtn').tap();
 await page.locator(`.outliner-row[data-object-id="${screen}"] .outliner-visibility`).evaluate(button=>button.click());
 await page.waitForFunction(id=>__boxlabObjectManager.getObject(id).visible===false,screen);
 if(process.env.BOXLAB_SHADE_BAY_STEP_LOG)console.log('Shade Bay: NOM refusal and hidden screen');
 const hiddenSaved=await resave(),nomBytes=await download('#exportShareBtn'),nom=readNomadProject(nomBytes);
 assert.equal(nom.json.meshes.length,7);assert(!find(nom.json.meshes,'perforated screen'));
 const nmat=name=>nom.json.materials[find(nom.json.meshes,name).material];
 const nGlass=nmat('aqua glazing pane'),nSoffit=nmat('packed soffit panel'),nLiner=nmat('sage liner');
 assert.equal(nGlass.material_type,'blending');assert.ok(Math.abs(nGlass.opacity-.42)<1e-6);
 assert.deepEqual(nLiner.color,[.26,.48,.32]);assert.equal(nLiner.roughness,.68);assert.equal(nLiner.metalness,.12);
 assert(nSoffit.textures.roughness&&nSoffit.textures.metalness&&nSoffit.textures.emissive);
 assert(!nLiner.textures?.occlusion&&!nSoffit.textures.occlusion);
 const e=nom.json.images[nSoffit.textures.emissive.index];assert.deepEqual(nom.bin.subarray(e.offset,e.offset+e.length),sourceBytes(2));
 const note=await page.locator('#exportDestinationNote').textContent();
 assert.match(note,/AO\) maps not included for.*Packed.*Sage.*GLB/i);
 assert.deepEqual(await resave(),hiddenSaved,'NOM export is nonmutating; hidden screen stays editable');
 await restore(saved);assert.deepEqual(await scene(),original);
 // Reopen the actual first GLB download through File in a fresh session.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const newCube=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await openMenu();
 await page.locator('#keepImportScale').check();
 await importFile('Shade Bay returned.glb',glb);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===9);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),newCube);
 const returned=await scene();const bounds=rows=>[0,1,2].map(axis=>{
  const xyz=rows.flatMap(r=>r[2].map(v=>v[axis]));return Math.max(...xyz)-Math.min(...xyz);
 });
 const dim=bounds(returned);assert.equal(returned.length,8);
 const sourceDimensions=[0,1,2].map(axis=>{
  const extents=source.nodes.flatMap(node=>{
   const a=source.accessors[source.meshes[node.mesh].primitives[0].attributes.POSITION];
   return [a.min[axis],a.max[axis]].map(v=>v*(node.scale?.[axis]??1)+(node.translation?.[axis]??0));
  });return Math.max(...extents)-Math.min(...extents);
 });
 assert.ok(dim.every((n,axis)=>Math.abs(n-sourceDimensions[axis])<.0001),JSON.stringify({dim,sourceDimensions}));
 const midpoint=row=>row[2].reduce((sum,v)=>sum+v[0],0)/row[2].length;
 const postL=returned.find(r=>normalize(r[0]).endsWith('left post')),postR=returned.find(r=>normalize(r[0]).endsWith('right post'));
 assert.ok(Math.abs(midpoint(postR)-midpoint(postL)-3.88)<.0001);
 await mode('studio');await waitStudio();
 console.log('1430 Shade Bay GLB return PASS: mapped Evaluated export refused without a download, eight parts reopened with source dimensions and viewport materials.');
 // Native return: actual File import of seven-part NOM download.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const nomCube=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await importFile('Shade Bay returned.nom',nomBytes);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===8);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),nomCube);
 const nativeSaved=await resave();
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await restore(nativeSaved,7);
 await mode('studio');
 await page.waitForFunction(()=>{
  const m=__boxlabObjectManager,seen={};__boxlabBridgeState.scene.traverse(b=>{
   const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;
   const name=id&&m.objects.find(o=>o.id===id)?.name.replaceAll('_',' '),o=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);
   if(!name||!o)return;const material=o.material;
   if(name.endsWith('Aqua glazing pane'))seen.glass=material.transparent&&Math.abs(material.opacity-.42)<1e-6;
   if(name.endsWith('Sage liner'))seen.liner=material.color.toArray().every((v,i)=>Math.abs(v-[.26,.48,.32][i])<1e-6)&&material.roughness===.68&&material.metalness===.12;
   if(name.endsWith('Packed soffit panel'))seen.trim=!!material.emissiveMap&&!!material.roughnessMap&&!!material.metalnessMap;
  });return seen.glass&&seen.liner&&seen.trim;
 });
 await mode('clay');await mode('studio');
 assert.deepEqual(await resave(),nativeSaved,'native Studio/Clay and fresh project Open are nonmutating');
 const nomAgain=await download('#exportShareBtn');
 const parsedBefore=parseNomadMeshes(nomBytes).meshes,parsedAfter=parseNomadMeshes(nomAgain).meshes;
 assert.equal(parsedAfter.length,7);
 for(const before of parsedBefore){
  const after=parsedAfter.find(m=>m.name===before.name);assert(after,before.name);
  assert.deepEqual(after.mesh.faces,before.mesh.faces);assert.deepEqual(after.cornerUVs,before.cornerUVs);
  assert.equal(after.mesh.vertices.length,before.mesh.vertices.length);
  for(const [i,v] of before.mesh.vertices.entries())assert(v.distanceTo(after.mesh.vertices[i])<1e-5,before.name+' placement');
  const material=p=>({material:p.nomadMaterial,images:p.images.map(i=>({type:i.definition.type,data:Buffer.from(i.data)}))});
  assert.deepEqual(material(after.glbPassthrough),material(before.glbPassthrough),before.name+' native finish');
 }
 assert.deepEqual(await resave(),nativeSaved);
 console.log('1433 Shade Bay native return PASS: seven imported parts, tinted liner, glass opacity, separate roughness/metalness and JPEG emission, native Save/Open and NOM re-export retain placements, UVs and maps.');
 // Native -> GLB now preserves bounded texture maps and common import frame.
 await openMenu();await page.locator('#exportFormat [data-export-format="glb"]').tap();
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const nativeGLB=await download('#exportAsBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/kept Nomad finishes on 7 objects \(1 with texture maps\)/}).waitFor({state:'attached'});
 const len=nativeGLB.readUInt32LE(12),ng=JSON.parse(nativeGLB.subarray(20,20+len).toString()),nb=nativeGLB.subarray(28+len);
 const ngmat=name=>ng.materials[ng.meshes[find(ng.nodes,name).mesh].primitives[0].material];
 const nbytes=info=>{const img=ng.images[ng.textures[info.index].source],v=ng.bufferViews[img.bufferView];return nb.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
 const nm=ngmat('packed soffit panel'),np=nm.pbrMetallicRoughness;
 assert.deepEqual(nbytes(nm.emissiveTexture),sourceBytes(2));assert.deepEqual(nm.emissiveFactor,nSoffit.factorEmissive);
 const packed=inspectPNG(nbytes(np.metallicRoughnessTexture)),scalar=slot=>{const image=nom.json.images[nSoffit.textures[slot].index];return inspectPNG(nom.bin.subarray(image.offset,image.offset+image.length));};
 const r=scalar('roughness'),b=scalar('metalness');assert.equal(packed.width,r.width);assert.equal(packed.height,b.height);
 assert.equal(np.roughnessFactor,nSoffit.factorRoughness);assert.equal(np.metallicFactor,nSoffit.factorMetalness);
 for(let i=0;i<packed.rgba.length;i+=4)assert.deepEqual([...packed.rgba.subarray(i,i+4)],[255,r.rgba[i],b.rgba[i],255]);
 assert.equal(ngmat('aqua glazing pane').alphaMode,'BLEND');assert.deepEqual(ngmat('sage liner').pbrMetallicRoughness.baseColorFactor,[.26,.48,.32,1]);
 for(const src of parsedBefore){
  const n=find(ng.nodes,normalize(src.name)),a=ng.accessors[ng.meshes[n.mesh].primitives[0].attributes.POSITION];
  for(let axis=0;axis<3;axis++){
   const values=src.mesh.vertices.map(v=>v.getComponent(axis));
   assert.ok(Math.abs(a.min[axis]-Math.min(...values))<1e-5&&Math.abs(a.max[axis]-Math.max(...values))<1e-5,src.name+' source dimensions/placement');
  }
 }
 assert.deepEqual(await resave(),nativeSaved,'native GLB conversion is export-local');
 console.log('1438 Shade Bay native GLB PASS: original native assembly bounds, exact JPEG emission, exact roughness/metalness packed texels, glass and sage finish.');
 assert.deepEqual(errors,[]);
 console.log('1427 Shade Bay handoff PASS: eight-part Studio + Save/Open, exact GLB cutout/glass/AO/JPEG, named NOM refusal, seven-part NOM with retained tint and named AO omissions.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
