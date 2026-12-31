import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {encodeNomadColourPNG,encodeNomadScalarPNG,encodeImportedRGBAPNG} from '../src/nomad-scalar-png.js';
import {readNomadProject} from '../src/nomad-export-core.js';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const live=process.env.POLYHAVEN_LIVE==='1',real=process.env.POLYHAVEN_REAL_FIXTURE,assetId=process.env.POLYHAVEN_REAL_ID||'concrete_floor_01',assetName=assetId==='wood_cabinet_worn_long'?'Wood Cabinet Worn Long':'Concrete Floor 01';
 browser=await chromium.launch({headless:true,...(live&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}}:{}),...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('polyhaven'))requests.push(r.url());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(live?150000:45000);
 let failMap=false,alphaOpaque=false,files={};
 if(real){
  const assets=JSON.parse(await fs.readFile(path.join(real,'assets.json'))),manifest=JSON.parse(await fs.readFile(path.join(real,'files.json')));
  await page.route('https://api.polyhaven.com/assets?type=textures',r=>r.fulfill({json:assets,headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.route('https://api.polyhaven.com/files/'+assetId,r=>r.fulfill({json:manifest,headers:{'Access-Control-Allow-Origin':'*'}}));
  for(const k of ['Diffuse','Rough','nor_gl','Displacement','arm']){const data=await fs.readFile(path.join(real,k+'.png'));await page.route(manifest[k]['1k'].png.url,r=>r.fulfill({body:data,contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'}}));}
  if(assetId==='wood_cabinet_worn_long'){const recipe=await fs.readFile(path.join(real,'recipe.gltf'));await page.route(manifest.gltf['1k'].gltf.url,r=>r.fulfill({body:recipe,contentType:'model/gltf+json',headers:{'Access-Control-Allow-Origin':'*'}}));}
  const thumb=await fs.readFile(path.join(real,'thumb.png'));await page.route('https://cdn.polyhaven.com/**',r=>r.fulfill({body:thumb,contentType:'image/webp'}));
 }else if(!live){
  const rgba=new Uint8Array(16*16*4);for(let i=0;i<rgba.length;i+=4){rgba[i]=i%255;rgba[i+1]=120;rgba[i+2]=170;rgba[i+3]=255;}
  const color=await encodeNomadColourPNG(rgba,16,16),scalar=await encodeNomadScalarPNG(rgba,16,16,1);
  for(const [key,image] of Object.entries({Diffuse:color,nor_gl:color,Rough:scalar,Metal:scalar,Displacement:scalar,Opacity:scalar,Emission:color})){
   const url='https://dl.polyhaven.org/file/'+key+'.png';files[key]={'1k':{png:{url,size:image.length}},'2k':{png:{url,size:image.length}}};
   await page.route(url,r=>r.fulfill(failMap&&key==='Rough'?{status:503,body:'Unavailable',headers:{'Access-Control-Allow-Origin':'*'}}:{status:200,contentType:'image/png',body:Buffer.from(image),headers:{'Access-Control-Allow-Origin':'*'}}));
  }
  await page.route('https://api.polyhaven.com/assets?type=textures',r=>r.fulfill({json:{concrete_floor_01:{type:1,name:'Concrete Floor 01',category:'Concrete/Floor',tags:['stone'],thumbnail_url:'https://cdn.polyhaven.com/asset_img/thumbs/concrete_floor_01.png?width=256&height=256&v=abc'},wood:{type:1,name:'Wood',category:'Wood',thumbnail_url:'https://cdn.polyhaven.com/asset_img/thumbs/wood.png'}},headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.route('https://api.polyhaven.com/files/concrete_floor_01',r=>r.fulfill({json:files,headers:{'Access-Control-Allow-Origin':'*'}}));
  // A supplier may publish an RGB-only glTF recipe even though its lossless
  // PNG alternatives contain incidental alpha. Verify both proof branches in
  // the real app, not by disabling the ordinary validation gate.
  const alphaPixels=rgba.slice();alphaPixels[3]=203;const alpha=await encodeImportedRGBAPNG(alphaPixels,16,16,true);
  const alphaURL='https://dl.polyhaven.org/file/wood-alpha.png',jpegURL='https://dl.polyhaven.org/file/wood.jpg',recipeURL='https://dl.polyhaven.org/file/wood.gltf',uri='textures/wood.jpg';
  const recipe=JSON.stringify({asset:{version:'2.0'},materials:[{alphaMode:'OPAQUE',pbrMetallicRoughness:{baseColorTexture:{index:0}}}],textures:[{source:0}],images:[{uri}]});
  const jpg={url:jpegURL,size:123},wood={Diffuse:{'1k':{png:{url:alphaURL,size:alpha.length},jpg}},gltf:{'1k':{gltf:{url:recipeURL,size:recipe.length,include:{[uri]:jpg}}}}};
  await page.route('https://api.polyhaven.com/files/wood',r=>r.fulfill({json:wood,headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.route(alphaURL,r=>r.fulfill({body:Buffer.from(alpha),contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.route(recipeURL,r=>r.fulfill({body:alphaOpaque?recipe:recipe.replace('"OPAQUE"','"BLEND" '),contentType:'model/gltf+json',headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.route('https://cdn.polyhaven.com/**',r=>r.fulfill({body:Buffer.from(color),contentType:'image/png'}));
 }
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 await page.locator('[data-uv-advanced] > summary').tap();await page.locator('[data-uv-advanced] > details').filter({hasText:'Project by shape or plane'}).locator('summary').tap();await page.locator('#meshHealthUVBox').tap();
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const snap=()=>page.evaluate(async()=>{const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh,p=o.glbPassthrough;const images=p.images?await Promise.all(p.images.map(async im=>({size:im.data.length,sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',im.data)))}))):undefined;return {uv:{...p,...(images?{images}:{})},verts:m.vertices.map(v=>v.toArray()),faces:m.faces,undo:__boxlabHistory.undoStack.length};});
 const before=await snap(),dialog=page.locator('#boxlabMaterialSlots'),open=async()=>{await page.locator('[data-material-open]').tap();await dialog.waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('[data-material-apply]').disabled);};
 const select=async(id=assetId,name=assetName)=>{await dialog.locator('[data-material-library]').tap();await dialog.locator('[data-ph-search]').fill(name);await page.waitForFunction(id=>document.querySelector('[data-ph-asset="'+id+'"]')||!document.querySelector('[data-ph-retry]').hidden,id);if(await dialog.locator('[data-ph-asset="'+id+'"]').count()===0)throw Error(await dialog.locator('[data-ph-status]').innerText());await dialog.locator('[data-ph-asset="'+id+'"]').tap();await page.waitForFunction(()=>!document.querySelector('[data-ph-download]').disabled);};
 await open();await select();assert.equal(requests.filter(x=>x.startsWith('https://dl.')).length,0);
 await dialog.locator('[data-ph-download]').tap();
 await page.waitForFunction(()=>!document.querySelector('.ph-panel').hidden||!document.querySelector('[data-material-apply]').disabled);
 // Wait for the complete download or explicit error, not a partial slot update.
 await page.waitForFunction(()=>document.querySelector('.ph-panel').hidden||document.querySelector('[data-ph-retry]').hidden===false);
 if(!await dialog.locator('.ph-panel').isHidden())throw Error(await dialog.locator('[data-ph-status]').innerText());
 await page.waitForFunction(()=>!document.querySelector('[data-material-apply]').disabled);
 assert.deepEqual(await snap(),before,'download is a private full-set draft');
 for(const slot of live||real?['color','normal','roughness','metalness','displacement']:['color','normal','roughness','metalness','emissive','opacity','displacement'])assert.notEqual(await dialog.locator('[data-slot="'+slot+'"] small').innerText(),'No map');
 assert.equal(await dialog.locator('[data-slot="roughness"] input[type=range]').inputValue(),'1');
 if(assetId==='wood_cabinet_worn_long'){
  assert.equal(await dialog.locator('[data-slot="opacity"] small').innerText(),'No map');
  assert.equal(requests.filter(x=>x.endsWith('_1k.gltf')).length,1,'one official opaque recipe, only when needed');
 }
 if(!live&&!real){
  // A failed full download retains the existing material draft, not half a new set.
  failMap=true;await select();await dialog.locator('[data-ph-download]').tap();await page.waitForFunction(()=>document.querySelector('[data-ph-status]').textContent.includes('Previous material retained'));
  await dialog.locator('[data-ph-back]').tap();assert.match(await dialog.locator('[data-slot="color"] small').innerText(),/Diffuse/);assert.deepEqual(await snap(),before);
  failMap=false;await select('wood','Wood');await dialog.locator('[data-ph-download]').tap();
  await page.waitForFunction(()=>document.querySelector('[data-ph-status]').textContent.includes('Previous material retained'));
  assert.match(await dialog.locator('[data-ph-status]').innerText(),/opaque colour map/);
  await dialog.locator('[data-ph-back]').tap();assert.match(await dialog.locator('[data-slot="color"] small').innerText(),/Diffuse/);assert.deepEqual(await snap(),before);
  alphaOpaque=true;await select('wood','Wood');await dialog.locator('[data-ph-download]').tap();
  await page.waitForFunction(()=>document.querySelector('.ph-panel').hidden||!document.querySelector('[data-ph-retry]').hidden);
  if(!await dialog.locator('.ph-panel').isHidden())throw Error(await dialog.locator('[data-ph-status]').innerText());
  assert.match(await dialog.locator('[data-slot="color"] small').innerText(),/wood-alpha/);assert.equal(await dialog.locator('[data-slot="opacity"] small').innerText(),'No map');assert.deepEqual(await snap(),before);
  // Restore the normal seven-map draft for the original export round trip.
  await select();await dialog.locator('[data-ph-download]').tap();await page.waitForFunction(()=>document.querySelector('.ph-panel').hidden||!document.querySelector('[data-ph-retry]').hidden);
  if(!await dialog.locator('.ph-panel').isHidden())throw Error(await dialog.locator('[data-ph-status]').innerText());
  await page.waitForFunction(()=>!document.querySelector('[data-material-apply]').disabled);

 }
 await dialog.locator('[data-material-apply]').tap();await dialog.waitFor({state:'hidden'});const after=await snap();assert.equal(after.undo,before.undo+1);assert.deepEqual(after.verts,before.verts);assert.deepEqual(after.faces,before.faces);assert.deepEqual(after.uv.uvCorners,before.uv.uvCorners);assert(after.uv.nomadMaterial.textures.displacement);if(assetId==='wood_cabinet_worn_long')assert.equal(after.uv.nomadMaterial.material_type,'opaque');
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),before);await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),after);
 await page.locator('#meshHealthClose').tap();await page.locator('#fileMenu > summary').tap();
 const [saved]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const savedBytes=await fs.readFile(await saved.path());
 await page.context().setOffline(true);await page.locator('#projectOpenBasicInput').setInputFiles({name:'Material.boxlab',mimeType:'application/octet-stream',buffer:savedBytes});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await snap(),{...after,undo:0});
 if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 const [f]=await Promise.all([page.waitForEvent('download'),page.locator('#exportShareBtn').tap()]);const nom=readNomadProject(await fs.readFile(await f.path()));const mat=nom.json.materials[nom.json.meshes[0].material];assert.deepEqual(Object.keys(mat.textures).sort(),Object.keys(after.uv.nomadMaterial.textures).sort());
 assert.deepEqual(errors,[]);console.log((live?'LIVE':real?'Real downloaded asset':'Fixture')+' full Poly Haven download, private map slots, failure retention, one Apply/Undo/Redo and NOM export PASS',Object.keys(mat.textures),requests.filter(x=>x.startsWith('https://dl.')).length);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
