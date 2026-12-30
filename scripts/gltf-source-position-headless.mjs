import fs from 'node:fs/promises';import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {parseNomadMeshes} from '../src/nomad-import-core.js';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const read=async()=>page.evaluate(()=>__boxlabObjectManager.objects.filter(o=>/pad/i.test(o.name)).map(o=>{
  const coords=['x','y','z'].map(k=>o.mesh.vertices.map(v=>v[k]));
  return {id:o.id,name:o.name,locked:o.locked,bounds:coords.map(list=>[Math.min(...list),Math.max(...list)])};
 }));
 const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
 const span=(objs,axis)=>Math.max(...objs.map(o=>o.bounds[axis][1]))-Math.min(...objs.map(o=>o.bounds[axis][0]));
 const keep=page.locator('#keepImportScale');
 const original=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/twin-pads-1369.gltf'),'utf8'));
 const prev=original.scenes[0].nodes;
 original.nodes.push({name:'World root',translation:[4,2,-3],rotation:[0,Math.sin(Math.PI/8),0,Math.cos(Math.PI/8)],children:prev});original.scenes[0].nodes=[original.nodes.length-1];
 const fixture=Buffer.from(JSON.stringify(original));
 globalThis.ProgressEvent??=class ProgressEvent{};
 const expected=new THREE.Box3().setFromObject((await new GLTFLoader().parseAsync(fixture.toString(),'')).scene,true);
 const compare=(objs,bounds=expected)=>{for(const [i,k] of ['x','y','z'].entries()){near(Math.min(...objs.map(o=>o.bounds[i][0])),bounds.min[k]);near(Math.max(...objs.map(o=>o.bounds[i][1])),bounds.max[k]);}};
 const choose=async(name,buffer)=>{
  await openMenu();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
  await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});
 };
 const note=page.locator('#nomImportResult'),position=page.locator('#keepImportPosition');
 await openMenu();assert(await position.isDisabled());assert(!await position.isChecked());
 // Real File request latches scale AND position before asynchronous read.
 await page.evaluate(()=>{const old=FileReader.prototype.readAsArrayBuffer;FileReader.prototype.readAsArrayBuffer=function(f,...args){if(f.name==='Slow pads.gltf'){globalThis.__releaseFile=()=>old.call(this,f,...args);}else old.call(this,f,...args);};});
 await page.locator('label:has(#keepImportScale)').tap();assert(!await position.isDisabled());
 await page.locator('label:has(#keepImportPosition)').tap();assert(await position.isChecked());
 await choose('Slow pads.gltf',fixture);await page.waitForFunction(()=>!!globalThis.__releaseFile);
 await openMenu();await page.locator('label:has(#keepImportScale)').tap();assert(await position.isDisabled());assert(!await position.isChecked());
 await page.evaluate(()=>__releaseFile());await note.filter({hasText:/GLTF imported.*2 objects/}).waitFor({timeout:20000});
 const kept=await read();assert.equal(kept.length,2);compare(kept);
 assert.match(await page.locator('#importSizeReport').textContent(),/scale and position kept/);
 // Ordinary kept-scale default is unchanged: same assembly size, centred.
 await page.locator('label:has(#keepImportScale)').tap();assert(!await position.isChecked());
 await choose('Centred pads.gltf',fixture);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.filter(o=>/pad/i.test(o.name)).length===4);
 const centred=(await read()).slice(2),size=expected.getSize(new THREE.Vector3());
 near(span(centred,0),size.x);near(span(centred,1),size.y);near(span(centred,2),size.z);
 for(let a=0;a<3;a++)near((Math.min(...centred.map(o=>o.bounds[a][0]))+Math.max(...centred.map(o=>o.bounds[a][1])))/2,0);
 await page.evaluate(ids=>__boxlabObjectManager.deleteObjects(__boxlabObjectManager.objects.filter(o=>!ids.includes(o.id)).map(o=>o.id)),kept.map(o=>o.id));
 // Native project round-trip and real Download export of both objects.
 const download=async selector=>{await openMenu();const [d]=await Promise.all([page.waitForEvent('download'),page.locator(selector).tap()]).catch(async e=>{throw new Error(selector+': '+await page.locator('#selectionStatus').textContent()+' '+await page.locator('#exportDestinationNote').textContent(),{cause:e})});return fs.readFile(await d.path());};
 const saved=await download('#projectSaveBasicBtn');
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Source frame.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));assert.deepEqual(await read(),kept);
 await openMenu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn');
 const actual=new THREE.Box3().setFromObject((await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')).scene,true);
 actual.min.toArray().concat(actual.max.toArray()).forEach((n,i)=>near(n,expected.min.toArray().concat(expected.max.toArray())[i]));
 const nom=await download('#exportShareBtn');
 const parsed=parseNomadMeshes(nom);
 const native=new THREE.Box3().setFromPoints(parsed.meshes.flatMap(o=>o.mesh.vertices));
 native.min.toArray().concat(native.max.toArray()).forEach((n,i)=>near(n,expected.min.toArray().concat(expected.max.toArray())[i]));
 assert.deepEqual(await download('#projectSaveBasicBtn'),saved);
 // Exported GLB returns as a locked reference with exactly this world frame.
 await openMenu();await page.locator('[data-import-kind="reference"]').tap();
 if(!await keep.isChecked())await page.locator('label:has(#keepImportScale)').tap();
 await page.locator('label:has(#keepImportPosition)').tap();await choose('Reference pads.glb',glb);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.filter(o=>/pad/i.test(o.name)).length===4);
 const refs=(await read()).slice(2);assert(refs.every(o=>o.locked));compare(refs);
 assert.deepEqual(errors,[]);console.log('Source position actual File import: nested glTF transform, latched delayed setting, default centred comparison, native Save/Open, GLB and NOM Download, locked reference GLB return PASS');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
