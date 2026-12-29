import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {paintTargetKey,paintTargetDigest} from '../src/paint-target.js';
import {captureColourResource} from '../src/paint-resource.js';
import {createPaintLayerStack,appendPaintLayer} from '../src/paint-layer-stack.js';
import {captureLayeredColourResource} from '../src/paint-layer-resource.js';
import {captureRoughnessResource} from '../src/roughness-resource.js';
import {captureMetalnessResource} from '../src/metalness-resource.js';
import {captureOpacityResource} from '../src/opacity-resource.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {decodeGLB} from '../tests/helpers/glb-owner-runtime.mjs';

const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const scene=decodeBoxlabScene(JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/native-uv-bake-r5.boxlab'),'utf8')),(...args)=>new EditableMesh(...args)),object=scene.objects[0],mesh=object.mesh;
 object.name='Native painted panel';
 const size=512,binding=await paintTargetDigest(paintTargetKey(object,mesh,{topologySignature:signature})),pixels=new Uint8Array(size*size*4),overlay=pixels.slice();
 for(let i=0;i<size*size;i++){pixels.set([i%256,(i>>4)%256,60,255],i*4);overlay.set([220,92,42,128],i*4);}
 const base=captureColourResource({width:size,height:size,binding,pixels}),stack=appendPaintLayer(createPaintLayerStack(base),{id:'layer',name:'Detail',opacity:.75,pixels:overlay});
 object.colourPaint=captureLayeredColourResource(stack);
 const scalar=(n)=>({width:size,height:size,binding,pixels:new Uint8Array(size*size).fill(n)});
 object.roughnessPaint=captureRoughnessResource(scalar(156));object.metalnessPaint=captureMetalnessResource(scalar(24));object.opacityPaint=captureOpacityResource(scalar(230));
 const original=encodeBoxlabScene(scene),fixture=Buffer.from(JSON.stringify(original));
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.setDefaultTimeout(30000);
 let accept=false;
 page.on('dialog',d=>d.message().startsWith('Keep native UVs when baking Mirror?')&&!accept?d.dismiss():d.accept());
 console.log('browser launched');await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const open=async buffer=>{await page.locator('#projectOpenBasicInput').setInputFiles({name:'Native painted panel.boxlab',mimeType:'application/octet-stream',buffer});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name==='Native painted panel');};
 const bake=page.locator('#bakeModifiersBtn'),mirror=page.locator('label:has(input[data-mirror-axis="x"])'),subd=page.locator('label:has(#subdToggle)');
 const show=async()=>{if(await page.evaluate(()=>__boxlabSelectionBridge.mode())!=='object')await page.locator('#selectionModes [data-mode="object"]').tap();if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();if(!await page.locator('#modifiersDrawer').evaluate(n=>n.open))await page.locator('#modifiersDrawer > summary').tap();};
 const waitPaint=()=>page.waitForFunction(()=>{const b=__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body');return b?.children.some(c=>c.userData.boxlabColourPaintDispose&&c.visible&&c.material?.map&&c.material?.roughnessMap&&c.material?.metalnessMap&&c.material?.alphaMap);});
 const snap=()=>page.evaluate(()=>{const b=__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body'),o=__boxlabObjectManager.activeObject(),p=b.children.find(c=>c.userData.boxlabColourPaintDispose&&c.visible);return {faces:o.mesh.faces,vertices:o.mesh.vertices.map(v=>v.toArray()),uv:o.glbPassthrough,settings:o.settings,binding:['colourPaint','roughnessPaint','metalnessPaint','opacityPaint'].map(k=>o[k].binding),positions:Array.from(p.geometry.attributes.position.array),coords:Array.from(p.geometry.attributes.uv.array),undo:__boxlabHistory.undoStack.length};});
 let final;
 for(const [mirrorOn,subdOn,faces] of [[true,false,10],[false,true,20],[true,true,40]]){
  console.log('opening',mirrorOn,subdOn);await open(fixture);await show();await waitPaint();console.log('base ready');
  if(mirrorOn)await mirror.tap();if(subdOn)await subd.tap();
  await waitPaint();console.log('live ready');const live=await snap();assert(live.positions.length>mesh.faces.length*18);
  assert.deepEqual(live.binding,[binding,binding,binding,binding]);
  if(mirrorOn){accept=false;await bake.tap();await waitPaint();assert.deepEqual(await snap(),live);accept=true;}
  console.log('baking');await bake.tap();await page.waitForFunction(()=>document.querySelector('#selectionStatus').textContent.includes('native UVs retained with paint'));
  await waitPaint();console.log('baked ready');const baked=await snap();assert.equal(baked.faces.length,faces);assert.equal(baked.undo,live.undo+1);assert.deepEqual(baked.positions,live.positions);assert.deepEqual(baked.coords,live.coords);assert.notEqual(baked.binding[0],binding);assert(baked.binding.every(b=>b===baked.binding[0]));
  await page.locator('#undoBtn').tap();await waitPaint();assert.deepEqual(await snap(),live);
  await page.locator('#redoBtn').tap();await waitPaint();assert.deepEqual(await snap(),baked);
  final=baked;
 }
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async button=>{await menu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);const b=await fs.readFile(await f.path());if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();return b;};
 const saved=await download('#projectSaveBasicBtn'),savedScene=JSON.parse(saved);
 // Binding is the ONLY resource change, including editable layer stack.
 for(const field of ['colourPaintPool','roughnessPaintPool','metalnessPaintPool','opacityPaintPool']){
  const expected=JSON.parse(JSON.stringify(original[field]).replaceAll(binding,final.binding[0]));assert.deepEqual(savedScene[field],expected);
 }
 await open(saved);await waitPaint();assert.deepEqual(await snap(),{...final,undo:0});
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn'),decoded=decodeGLB(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength));
 assert(decoded.json.materials.some(m=>m.pbrMetallicRoughness?.baseColorTexture&&m.pbrMetallicRoughness?.metallicRoughnessTexture&&m.alphaMode==='BLEND'));assert(decoded.json.meshes[0].primitives[0].attributes.TEXCOORD_0!=null);
 const nom=readNomadProject(await download('#exportShareBtn'));assert.equal(nom.json.meshes.length,1);assert(nom.json.meshes[0].faces_uv);assert.deepEqual(errors,[]);
 console.log('Native painted Mirror, SubD, combined exact preview and atlas, binding-only change, Undo/Redo, Save/Open and actual GLB/NOM PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
