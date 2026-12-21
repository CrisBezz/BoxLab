import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';import {makeNomadReturnPanels} from './nomad-return-panels-1438.mjs';import {parseNomadMeshes} from '../src/nomad-import-core.js';import {inspectPNG} from '../tests/helpers/png-inspect.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const opacity=process.argv.includes('--opacity'),closed=process.argv.includes('--closed');
 const generated=await makeNomadReturnPanels({opacity,closed}),specimen=process.env.BOXLAB_RETURN_PANELS?await fs.readFile(process.env.BOXLAB_RETURN_PANELS):Buffer.from(generated);
 assert.deepEqual(specimen,Buffer.from(generated),'delivered native specimen matches generator');
 const native=parseNomadMeshes(specimen).meshes;
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.setDefaultTimeout(35000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const boot=async()=>{await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});return page.evaluate(()=>__boxlabObjectManager.activeId);};
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const importFile=async(name,buffer,base,scale=false)=>{await openMenu();if(scale)await page.locator('#keepImportScale').check();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});await page.waitForFunction(()=>__boxlabObjectManager.objects.length===6);await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),base);};
 const mode=async name=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();if(!await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();await page.locator('#viewportRenderLooks [data-render="'+name+'"]').tap();};
 const checkStudio=(returned=false)=>page.waitForFunction(({opacity,returned,closed})=>{const m=__boxlabObjectManager,seen={};__boxlabBridgeState.scene.traverse(b=>{const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;const name=id&&m.objects.find(o=>o.id===id)?.name,o=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);if(!name||!o)return;const mat=o.material,key=name.split(' • ').at(-1);if(opacity){
 if(key.startsWith('01')||key.startsWith('02'))seen[key.slice(0,2)]=!!mat.map&&mat.transparent&&Math.abs(mat.opacity-.7)<1e-6;
 if(key.startsWith('03'))seen['03']=!!(returned?mat.map:mat.alphaMap)&&mat.transparent&&Math.abs(mat.opacity-.56)<1e-6;
 if(key.startsWith('04'))seen['04']=!!mat.map&&(returned||!!mat.alphaMap)&&mat.transparent&&Math.abs(mat.opacity-.63)<1e-6&&(!closed||!!mat.normalMap&&!!mat.emissiveMap&&!!mat.roughnessMap&&!!mat.metalnessMap);
 if(key.startsWith('05'))seen['05']=!mat.transparent&&Math.abs(mat.color.r-.9)<1e-6;
 return;
 }if(key.startsWith('01'))seen.colour=!!mat.map;if(key.startsWith('02'))seen.normal=!!mat.normalMap&&Math.abs(mat.normalScale.x-.85)<1e-6;if(key.startsWith('03'))seen.scalar=!!mat.roughnessMap&&!!mat.metalnessMap;if(key.startsWith('04'))seen.emissive=!!mat.emissiveMap;if(key.startsWith('05'))seen.glass=mat.transparent&&Math.abs(mat.opacity-.42)<1e-6;});return opacity?['01','02','03','04','05'].every(k=>seen[k]):seen.colour&&seen.normal&&seen.scalar&&seen.emissive&&seen.glass;},{opacity,returned,closed});
 const download=async button=>{await openMenu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);return fs.readFile(await f.path());};
 await importFile('BoxLab NOM Return Panels.nom',specimen,await boot());await mode('studio');await checkStudio();
 const saved=await download('#projectSaveBasicBtn');await openMenu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn');await page.locator('#exportDestinationNote').filter({hasText:/kept Nomad finishes on 5 objects \(4 with texture maps\)/}).waitFor({state:'attached'});
 assert.deepEqual(await download('#projectSaveBasicBtn'),saved,'native export did not touch project');
 const j=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+j).toString()),bin=glb.subarray(28+j);
 const bytes=i=>{const img=g.images[g.textures[i.index].source],v=g.bufferViews[img.bufferView];return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
 const mat=i=>g.materials[g.meshes[g.nodes.find(n=>n.name?.startsWith(i)).mesh].primitives[0].material];
 if(opacity){
  const p=i=>native[i].glbPassthrough,source=(i,slot)=>p(i).images[p(i).nomadMaterial.textures[slot].index].data;
  const material=i=>mat(i),base=i=>material(i).pbrMetallicRoughness;
  assert.deepEqual(bytes(base('01').baseColorTexture),Buffer.from(source(0,'color')));
  for(const [idx,num] of [[1,'02'],[2,'03'],[3,'04']]){
   const out=inspectPNG(bytes(base(num).baseColorTexture)),colour=idx===2?null:inspectPNG(source(idx,'color')),alpha=idx===1?null:inspectPNG(source(idx,'opacity'));
   assert.equal(material(num).alphaMode,'BLEND');
   for(let i=0;i<out.rgba.length;i+=4)assert.deepEqual([...out.rgba.subarray(i,i+4)],[...(colour?colour.rgba.subarray(i,i+3):[255,255,255]),alpha?alpha.rgba[i]:255]);
  }
 }else{
 for(const [idx,slot,info] of [[0,'color',mat('01').pbrMetallicRoughness.baseColorTexture],[1,'normal',mat('02').normalTexture],[3,'emissive',mat('04').emissiveTexture]]){
  const p=native[idx].glbPassthrough,original=p.images[p.nomadMaterial.textures[slot].index];assert.deepEqual(bytes(info),Buffer.from(original.data));
 }
 const p=native[2].glbPassthrough,packed=inspectPNG(bytes(mat('03').pbrMetallicRoughness.metallicRoughnessTexture));const r=inspectPNG(p.images[p.nomadMaterial.textures.roughness.index].data),b=inspectPNG(p.images[p.nomadMaterial.textures.metalness.index].data);
 for(let i=0;i<packed.rgba.length;i+=4)assert.deepEqual([...packed.rgba.subarray(i,i+4)],[255,r.rgba[i],b.rgba[i],255]);
 }
 await importFile('NOM return panels.glb',glb,await boot(),true);await mode('studio');
 try{await checkStudio(true);}catch(error){
  console.log(await page.evaluate(()=>{const m=__boxlabObjectManager,out=[];__boxlabBridgeState.scene.traverse(b=>{const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;const o=m.objects.find(o=>o.id===id),q=b.children.find(c=>c.userData.boxlabUVImagePreview);if(o)out.push({name:o.name,source:o.glbPassthrough?.source,materials:o.glbPassthrough?.materials,uv:o.glbPassthrough?.uvCorners?.length,overlay:q&&{visible:q.visible,colour:!!q.material.map,normal:!!q.material.normalMap,normalScale:q.material.normalScale?.x,rough:!!q.material.roughnessMap,metal:!!q.material.metalnessMap,emissive:!!q.material.emissiveMap,opacity:q.material.opacity,transparent:q.material.transparent}});});return out;}));throw error;
 }
 const bounds=await page.evaluate(()=>{const m=__boxlabObjectManager;m.saveActive();const v=m.objects.flatMap(o=>o.mesh.vertices.map(v=>v.toArray()));return [0,1,2].map(i=>Math.max(...v.map(p=>p[i]))-Math.min(...v.map(p=>p[i])));});
 assert.ok(bounds.every((v,i)=>Math.abs(v-(opacity?[7.2,1.4,.35]:[7.2,1.4,.12])[i])<1e-5),JSON.stringify(bounds));
 if(closed){
  const source=await download('#projectSaveBasicBtn'),nom=await download('#exportShareBtn');
  assert.deepEqual(await download('#projectSaveBasicBtn'),source,'second native export changes no project bytes');
  if(process.env.BOXLAB_GLASS_RETURN_NOM_OUTPUT)await fs.writeFile(process.env.BOXLAB_GLASS_RETURN_NOM_OUTPUT,nom);
  const parts=parseNomadMeshes(nom).meshes;assert.equal(parts.length,5);
  for(const [idx,number] of [[0,'01'],[1,'02'],[2,'03'],[3,'04']]){
   const o=parts.find(o=>o.name.includes(number+'_'));assert(o,JSON.stringify(parts.map(o=>o.name)));
   const p=o.glbPassthrough,m=p.nomadMaterial,original=mat(number),base=original.pbrMetallicRoughness;
   assert.equal(m.material_type,'blending');assert.ok(Math.abs(m.opacity-base.baseColorFactor[3])<1e-6);
   assert.equal(m.use_color_opacity,idx===0||idx===1?0:1);
   assert.deepEqual(Buffer.from(p.images[m.textures.color.index].data),bytes(base.baseColorTexture));
   if(idx===3){
    assert.deepEqual(Buffer.from(p.images[m.textures.normal.index].data),bytes(original.normalTexture));
    assert.deepEqual(Buffer.from(p.images[m.textures.emissive.index].data),bytes(original.emissiveTexture));
    const packed=inspectPNG(bytes(base.metallicRoughnessTexture)),r=inspectPNG(p.images[m.textures.roughness.index].data),b=inspectPNG(p.images[m.textures.metalness.index].data);
    for(let i=0;i<packed.rgba.length;i+=4){assert.equal(r.rgba[i],packed.rgba[i+1]);assert.equal(b.rgba[i],packed.rgba[i+2]);}
    assert.equal(m.factorNormal,.6);assert.deepEqual(m.factorEmissive,[.1,.2,.3]);assert.equal(m.factorRoughness,.65);assert.equal(m.factorMetalness,.35);
   }
  }
  await importFile('Glass return to NOM.nom',nom,await boot());await mode('studio');await checkStudio(true);
  console.log('1446 glass closed-loop PASS: NOM -> GLB -> NOM, uniform JPEG/RGB, alpha, normal, emissive and G/B.');
 }
 assert.deepEqual(errors,[]);console.log(opacity?'1441 NOM glass panels PASS: actual File import/export, exact JPEG and RGB/alpha, independent factors, GLB Studio return, intact project.':'1438 NOM return panels PASS: five actual File imports, byte-preserved colour/normal/emission, exact G/B packed quarters, translucent glass, GLB return and source scale.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
