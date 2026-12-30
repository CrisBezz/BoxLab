import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {EditableMesh} from '../src/mesh.js';
import {nomadMappedBakeFixture} from '../tests/helpers/nomad-mapped-bake-fixture.mjs';
import {decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
import {encodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';

const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const sample=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/modifier-bake-1334.boxlab'),'utf8')),raw=sample.objects[0],mesh=new EditableMesh(raw.mesh.vertices,raw.mesh.faces,new Map(raw.mesh.creases),raw.mesh.faceGroups);
 const {object:source}=await nomadMappedBakeFixture(),objects=[source];
 const payload={...objects[0].glbPassthrough,uvTopologySignature:signature(mesh)};
 const base=objects[0].glbPassthrough.uvCorners[0];
 payload.uvCorners=mesh.faces.map(f=>f.map((_,i)=>base[i]));
 const object={...raw,name:'Imported NOM colour panel',mesh,glbPassthrough:payload};
 const bytes=Buffer.from(JSON.stringify(encodeBoxlabScene({...sample,objects:[object]})));
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
 page.setDefaultTimeout(30000);let allowMirror=false,confirmations=0;
 page.on('dialog',dialog=>{if(dialog.message().startsWith('Keep native UVs when baking Mirror?')){confirmations++;return allowMirror?dialog.accept():dialog.dismiss();}return dialog.accept();});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const open=async buffer=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Imported NOM colour panel.boxlab',mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
  await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Imported NOM colour panel');
 };
 const bake=page.locator('#bakeModifiersBtn');
 const showModifiers=async()=>{
  await page.locator('#selectionModes [data-mode="object"]').tap();
  await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='object');
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
  await bake.waitFor({state:'visible'});
 };
 const mirror=page.locator('label:has(input[data-mirror-axis="x"])'),subd=page.locator('label:has(#subdToggle)');
 const snap=()=>page.evaluate(()=>{
  const s=__boxlabBridgeState,m=s.mesh,o=__boxlabObjectManager.activeObject(),body=s.root.children.find(x=>x.userData.kind==='body');
  return {faces:m.faces,vertices:m.vertices.map(v=>v.toArray()),groups:m.faceGroups,uv:{...o.glbPassthrough,images:o.glbPassthrough.images.map(i=>({...i,data:Array.from(i.data)}))},display:Array.from(body.geometry.getAttribute('position').array),mirror:document.querySelector('[data-mirror-axis="x"]').checked,subd:document.querySelector('#subdToggle').checked,undo:__boxlabHistory.undoStack.length};
 });
 const plain=p=>({...p,images:p.images.map(i=>({...i,data:Array.from(i.data)}))});
 let final;
 for(const [mirrorOn,subdOn,faces] of [[false,true,20]]){
  await open(bytes);await showModifiers();
  if(mirrorOn)await mirror.tap();
  if(subdOn)await subd.tap();
  await page.waitForFunction(()=>document.querySelector('#bakeModifiersBtn').getAttribute('aria-disabled')==='false');
  const preview=await snap();assert.deepEqual(preview.uv,plain(payload));
  if(mirrorOn){
   allowMirror=false;const count=confirmations;await bake.tap();
   assert.equal(confirmations,count+1);assert.deepEqual(await snap(),preview);
   allowMirror=true;
  }
  const opts={retainImportedColour:true};
  const staged={...object,settings:{...object.settings,subd:subdOn,mirror:{x:mirrorOn},subdLevel:1}};
  const expected=(subdOn?subdBaseForUV:mirrorBaseForUV)(staged,mesh,signature,opts);assert(expected.ok,expected.reason);
  await bake.tap();const baked=await snap();
  assert.equal(baked.faces.length,faces);assert.equal(baked.subd,false);assert.equal(baked.mirror,false);assert.equal(baked.undo,preview.undo+1);
  assert.deepEqual(baked.display,preview.display);assert.deepEqual(baked.uv,plain(expected.payload));
  await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),preview);
  await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),baked);
  final=baked;
 }
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async selector=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(selector).tap()]);const out=await fs.readFile(await f.path());await closeMenu();return out;};
 const saved=await download('#projectSaveBasicBtn');await open(saved);
 assert.deepEqual(await snap(),{...final,undo:0});
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn'),{json}=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));
 assert(Number.isInteger(json.meshes[0].primitives[0].attributes.TEXCOORD_0));
 const gp=json.meshes[0].primitives[0],material=json.materials[gp.material],glbJsonSize=glb.readUInt32LE(12),binOffset=20+glbJsonSize+8;
 const glbImage=tex=>{const gi=json.textures[tex.index].source,view=json.bufferViews[json.images[gi].bufferView];return glb.subarray(binOffset+(view.byteOffset||0),binOffset+(view.byteOffset||0)+view.byteLength);};
 for(const [slot,tex] of [['color',material.pbrMetallicRoughness.baseColorTexture],['normal',material.normalTexture],['emissive',material.emissiveTexture]])assert.deepEqual(glbImage(tex),Buffer.from(payload.images[payload.nomadMaterial.textures[slot].index].data));
 const packed=await decodeNomadColourPixels(glbImage(material.pbrMetallicRoughness.metallicRoughnessTexture));
 const rough=await decodeNomadHeightPNG(payload.images[2].data),metal=await decodeNomadHeightPNG(payload.images[3].data);
 assert.equal(packed.width,rough.width);assert.equal(packed.height,rough.height);
 for(let i=0;i<rough.samples.length;i++){assert.equal(packed.rgba[i*4+1],rough.samples[i]);assert.equal(packed.rgba[i*4+2],metal.samples[i]);}
 assert.equal(material.normalTexture.scale,.7);assert.deepEqual(material.emissiveFactor,[.2,.4,.6]);assert.equal(material.pbrMetallicRoughness.roughnessFactor,.9);
 const nom=await download('#exportShareBtn'),parsed=readNomadProject(nom),m=parsed.json.meshes[0];
 const field=key=>new DataView(parsed.bin.buffer,parsed.bin.byteOffset+m[key].offset,m[key].length),ids=field('faces_uv'),uv=field('uvs');
 final.uv.uvCorners.forEach((face,fi)=>face.forEach((p,i)=>{const ui=ids.getInt32(fi*16+i*4,true);p.forEach((v,k)=>assert.equal(uv.getFloat32(ui*8+k*4,true),Math.fround(v)));}));
 for(const slot of Object.keys(payload.nomadMaterial.textures)){
 const image=parsed.json.images[parsed.json.materials[m.material].textures[slot].index];
 assert.deepEqual(Buffer.from(parsed.bin.subarray(image.offset,image.offset+image.length)),Buffer.from(payload.images[payload.nomadMaterial.textures[slot].index].data));
 }
 assert.deepEqual(errors,[]);
 console.log('Imported NOM five-map SubD preview/bake, exact source images and lossless packed scalar GLB, Undo/Redo, actual File Save/Open and GLB/NOM export PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
