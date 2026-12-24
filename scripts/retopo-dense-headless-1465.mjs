import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
import {denseRetopoOBJ} from './dense-retopo-practice-1465.mjs';
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.setDefaultTimeout(60000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectHistory&&globalThis.__boxlabObjectManager);
 await page.evaluate(()=>document.querySelector('#importKind [data-import-kind="reference"]').click());
 const specimen=Buffer.from(denseRetopoOBJ());
 if(process.env.BOXLAB_DENSE_PRACTICE)assert.deepEqual(await fs.readFile(process.env.BOXLAB_DENSE_PRACTICE),specimen);
 await page.locator('#importMeshInput').setInputFiles({name:'Curved Reference Panel.obj',mimeType:'text/plain',buffer:specimen});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.some(o=>o.kind==='reference'));
 const source=()=>page.evaluate(()=>{const o=__boxlabObjectManager.objects.find(o=>o.kind==='reference');return {id:o.id,locked:o.locked,faces:o.mesh.faces.length,mesh:JSON.stringify([o.mesh.vertices.map(v=>v.toArray()),o.mesh.faces])};});
 const before=await source();assert.equal(before.faces,28800);assert(before.locked);
 await page.evaluate(()=>{document.querySelector('#selectionModes [data-mode="object"]').click();document.querySelector('#outlinerDeleteBtn').click();});
 assert.equal(await page.evaluate(()=>__boxlabObjectManager.objects.length),1);
 const points=await page.evaluate(async()=>{
  const THREE=await import('three'),s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),mesh=__boxlabObjectManager.objects.find(o=>o.kind==='reference').mesh;
  const geometry=mesh.triangulatedGeometry(),mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),body=new THREE.Mesh(geometry,mat),ray=new THREE.Raycaster();body.updateMatrixWorld(true);
  const result=[];
  for(const uv of [[-.30,-.25],[.30,-.25],[.30,.25],[-.30,.25]]){
   const p=new THREE.Vector3(...uv,0).project(s.camera),x=r.left+(p.x*.5+.5)*r.width,y=r.top+(-p.y*.5+.5)*r.height;
   ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height*2-1)),s.camera);
   const h=ray.intersectObject(body,false)[0];if(!h)throw Error('Missing independent reference pick');
   result.push({x,y,position:h.point.toArray()});
  }
  geometry.dispose();mat.dispose();return result;
 });
 const pen=async(type,p)=>page.evaluate(({type,p})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'pen',pointerId:41,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,pressure:type==='pointerup'?0:.5,clientX:p.x,clientY:p.y})),{type,p});
 const tap=async p=>{await pen('pointerdown',p);await pen('pointerup',p);};
 await page.locator('#retopoModeBtn').tap();await tap(points[0]);await page.waitForFunction(id=>__boxlabRetopo.referenceId===id,before.id);
 await page.locator('#retopoQuad').tap();
 for(const p of points)await tap(p);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 const patch=()=>page.evaluate(()=>({v:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),f:__boxlabBridgeState.mesh.faces}));
 const first=await patch();assert.equal(first.v.length,4);assert.equal(first.f.length,1);
 for(const p of points)assert(first.v.some(v=>Math.hypot(...v.map((x,i)=>x-p.position[i]))<1e-6),'Pencil quad vertex matches original Three raycast');
 assert.deepEqual(await source(),before);
 await page.locator('#undoBtn').tap();assert.equal(await page.evaluate(()=>__boxlabObjectManager.objects.length),1);
 await page.locator('#redoBtn').tap();assert.deepEqual(await patch(),first);assert.deepEqual(await source(),before);
 await page.locator('#retopoDone').tap();
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await page.locator('#fileMenu > summary').tap();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);const saved=await fs.readFile(await dl.path());
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabRetopo&&globalThis.__boxlabObjectManager);
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Dense retopo.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2&&document.querySelector('#projectAuditResult').textContent.includes('Opened .boxlab'));
 assert.deepEqual(await source(),before);assert.deepEqual(await patch(),first);assert.deepEqual(errors,[]);
 console.log('28,800 reference triangles: actual File import, Pencil quad vs independent ray, untouched source, exact Undo/Redo, File Save/Open PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
