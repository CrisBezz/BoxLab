import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {makeUVTilePractice} from './uv-tile-practice-1461.mjs';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
import {inspectPNG} from '../tests/helpers/png-inspect.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const at=(x,y,w)=>4*(y*w+x);
// Independent surface sample check, based on face corner interpolation and
// top-first PNG rows. No calls to BoxLab's migration or wrapping implementation.
function validateSamples(before,after){
 let total=0;
 for(const slot of Object.keys(before.bindings)){
  const binding=before.bindings[slot],input=inspectPNG(Uint8Array.from(before.images[binding.index].data)),output=inspectPNG(Uint8Array.from(after.images[after.bindings[slot].index].data)),{width:w,height:h}=input;
  assert.deepEqual([output.width,output.height],[w,h]);
  const wrap=(q,mode)=>mode===10497?q-Math.floor(q):mode===33648?1-Math.abs(((q%2)+2)%2-1):Math.max(0,Math.min(1,q));
  const texel=(q,size,mode)=>Math.min(size-1,Math.floor(wrap(q,mode)*size));
  let count=0;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let f=0;f<after.uv.length;f++)for(let i=1;i<after.uv[f].length-1;i++){
   const corners=[0,i,i+1],dst=corners.map(k=>after.uv[f][k]),src=corners.map(k=>before.uv[f][k]),area=cross(...dst);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const pt=[(x+.5)/w,(y+.5)/h],b=cross(dst[0],pt,dst[2])/area,c=cross(dst[0],dst[1],pt)/area,a=1-b-c;
    if(Math.min(a,b,c)<.015)continue;
    const u=a*src[0][0]+b*src[1][0]+c*src[2][0],v=a*src[0][1]+b*src[1][1]+c*src[2][1],wx=wrap(u,binding.wrap[0])*w,wy=wrap(v,binding.wrap[1])*h;
    // Ignore exact sample boundaries, as UV float quantization may choose either neighbour.
    if((wx>0&&wx<w&&Math.abs(wx-Math.round(wx))<1e-5)||(wy>0&&wy<h&&Math.abs(wy-Math.round(wy))<1e-5))continue;
    const from=at(texel(u,w,binding.wrap[0]),texel(v,h,binding.wrap[1]),w),to=at(x,y,w);
    assert.deepEqual(output.rgba.subarray(to,to+4),input.rgba.subarray(from,from+4),slot+' top-first source sample on face '+f+' at '+x+','+y);
    count++;
   }
  }
  assert(count>100,slot+' insufficient tested interior samples');total+=count;
 }
 return total;
}
try{
 const generated=await makeUVTilePractice(process.argv.includes("--large")?5:1);
 const specimen=process.env.BOXLAB_TILE_ZIP_EXTRACT?{nom:await fs.readFile(path.join(process.env.BOXLAB_TILE_ZIP_EXTRACT,'Repeat Brick.nom')),gltf:await fs.readFile(path.join(process.env.BOXLAB_TILE_ZIP_EXTRACT,'Mirror Clamp Brick.gltf'))}:generated;
 assert.deepEqual(specimen,generated);
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.setDefaultTimeout(40000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());
 const origin='http://127.0.0.1:'+server.address().port;
 const boot=async()=>{await page.goto(origin,{waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs&&document.querySelector('#uvModeBtn'));await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});return page.evaluate(()=>__boxlabObjectManager.activeId);};
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const importFile=async(name,buffer,base)=>{await menu();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),base);await closeMenu();};
 const download=async button=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);const b=await fs.readFile(await f.path());await closeMenu();return b;};
 const exportGLB=async()=>{await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();return download('#exportAsBtn');};
 const state=()=>page.evaluate(()=>{
  const o=__boxlabObjectManager.activeObject(),p=o.glbPassthrough,m=__boxlabBridgeState.mesh,bindings={};
  if(p.source==='nomad'){const code={repeat:10497,mirror:33648,none:33071};for(const [k,v] of Object.entries(p.nomadMaterial.textures))bindings[k]={index:v.index,wrap:[code[v.wrapS??'repeat'],code[v.wrapT??'repeat']]};}
  else{const mat=p.materials[p.materialIndices[0]],b=mat.pbrMetallicRoughness;for(const [k,v] of [['color',b.baseColorTexture],['roughness',b.metallicRoughnessTexture]]){const t=p.textures[v.index],s=p.samplers?.[t.sampler]??{};bindings[k]={index:t.source,wrap:[s.wrapS??10497,s.wrapT??10497]};}}
  return {mesh:JSON.stringify([m.vertices,m.faces]),uv:p.uvCorners,images:p.images.map(i=>({definition:i.definition,data:Array.from(i.data)})),material:p.nomadMaterial??p.materials,bindings};
 });
 const view=()=>page.waitForFunction(()=>{let visible=false;__boxlabBridgeState.scene.traverse(o=>{if(o.userData.kind==='body'&&o.children.some(c=>c.userData.boxlabUVImagePreview&&c.visible&&c.material?.map&&c.material.map.flipY===false&&c.material.roughnessMap))visible=true;});return visible;});
 const migrate=async()=>{
  await view();const before=await state();assert(before.uv.flat(2).some(v=>v<0||v>1));
  await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
  const control=n=>page.locator('[data-autouv="'+n+'"]');
  await control('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,null,{timeout:45000}).catch(async e=>{console.error(await control('status').textContent());throw e;});
  assert.deepEqual(await state(),before);await control('cancel').tap();assert.deepEqual(await state(),before);
  await control('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,null,{timeout:45000});
  await control('apply').tap();await page.waitForFunction(()=>document.querySelector('[data-autouv="status"]').textContent.includes('tiled source baked at original map size')).catch(async e=>{console.error(await control('status').textContent());throw e;});
  const after=await state();assert.equal(before.mesh,after.mesh);assert.deepEqual(before.material,after.material);assert.deepEqual(before.bindings,after.bindings);assert(after.uv.flat(2).every(v=>v>=0&&v<=1));assert.notDeepEqual(after.uv,before.uv);
  const n=validateSamples(before,after);console.log('Independent top-first nearest texels checked:',n);
  await page.locator('#undoBtn').tap();assert.deepEqual(await state(),before);
  await page.locator('#redoBtn').tap();assert.deepEqual(await state(),after);await page.locator('#meshHealthClose').tap();await view();
  const saved=await download('#projectSaveBasicBtn');await boot();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Tiled brick migrated.boxlab',mimeType:'application/octet-stream',buffer:saved});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await state(),after);
  return after;
 };
 await importFile('Repeat Brick.nom',specimen.nom,await boot());
 const native=await migrate(),nativeDownload=await download('#exportShareBtn'),p=parseNomadMeshes(nativeDownload).meshes[0].glbPassthrough;
 assert.deepEqual(Array.from(p.images[p.nomadMaterial.textures.color.index].data),native.images[native.bindings.color.index].data);
 const nativeGLB=await exportGLB();
 await importFile('Baked Repeat Brick.glb',nativeGLB,await boot());const reopened=await state();assert(reopened.uv.flat(2).every(n=>n>=0&&n<=1));await view();const ret=await download('#exportShareBtn'),returned=parseNomadMeshes(ret).meshes[0].glbPassthrough;
 assert.deepEqual(Array.from(returned.images[returned.nomadMaterial.textures.color.index].data),native.images[native.bindings.color.index].data);
 if(process.env.BOXLAB_TILE_RETURN_NOM)await fs.writeFile(process.env.BOXLAB_TILE_RETURN_NOM,ret);
 console.log('Native Repeat File→UV→GLB→NOM passed');
 await importFile('Mirror Clamp Brick.gltf',specimen.gltf,await boot());
 const gltf=await migrate(),glb=await exportGLB(),j=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+j)),bin=glb.subarray(28+j);
 const mat=g.materials[g.meshes[0].primitives[0].material].pbrMetallicRoughness;
 for(const [slot,info] of [['color',mat.baseColorTexture],['roughness',mat.metallicRoughnessTexture]]){
  const t=g.textures[info.index],s=g.samplers[t.sampler],img=g.images[t.source],v=g.bufferViews[img.bufferView],bytes=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
  assert.deepEqual([s.wrapS,s.wrapT],gltf.bindings[slot].wrap);assert.deepEqual(Array.from(bytes),gltf.images[gltf.bindings[slot].index].data);
 }
 // Non-default samplers are still not silently changed to NOM defaults.
 await menu();await page.locator('#exportShareBtn').tap();await page.locator('#exportDestinationNote').filter({hasText:/repeat|sampler|sampling/}).waitFor({state:'attached'});await closeMenu();assert.deepEqual(await state(),gltf);
 assert.deepEqual(errors,[]);console.log('1461 top-first tiled Repeat/Mirror/Clamp and shared-source UV File round trips PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
