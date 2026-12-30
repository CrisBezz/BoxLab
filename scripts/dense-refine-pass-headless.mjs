import {fixture} from '../tests/helpers/refine-dense-fixture.mjs';import {refineWholeMeshPass as baseline} from '../tests/fixtures/performance/refine-core-1489.js';
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());

 const original=fixture(48),sample=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/whole-mesh-refine-1339.boxlab'),'utf8'));
 Object.assign(sample.objects[0],{name:'Dense curved patch',mesh:{vertices:original.vertices.map(v=>v.toArray()),faces:original.faces,creases:[...original.creases],faceGroups:original.faceGroups,looseEdges:[],looseVertices:[]}});
 const bytes=Buffer.from(JSON.stringify(sample));
 page.on('dialog',d=>d.accept());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Dense refine practice.boxlab',mimeType:'application/octet-stream',buffer:bytes});
 await page.waitForFunction(n=>__boxlabBridgeState.mesh.vertices.length===n,original.vertices.length);
 if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
 if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
 const relax=page.locator('#wholeMeshRelax'),smooth=page.locator('#wholeMeshSmooth'),bake=page.locator('#bakeWholeMeshRefine');
 const state=()=>page.evaluate(()=>{const {root,mesh}=__boxlabBridgeState,body=root.children.find(o=>o.userData.kind==='body');return {base:mesh.vertices.map(v=>v.toArray()),verts:body.userData.boxlabRefinedDisplay?.vertices.map(v=>v.toArray())??null,faces:mesh.faces,u:__boxlabHistory.undoStack.length,relax:Number(document.querySelector('#wholeMeshRelax').value),smooth:Number(document.querySelector('#wholeMeshSmooth').value)};});
 const base=await state(),frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await relax.tap({position:{x:(await relax.boundingBox()).width*.75,y:5}});await frame();
 const a=await state();assert(a.relax>40&&a.relax<95);assert.deepEqual(a.verts,baseline(original,'relax',a.relax/100).vertices.map(v=>v.toArray()));assert.deepEqual(a.base,base.base);assert.equal(a.u,base.u);
 await smooth.tap({position:{x:(await smooth.boundingBox()).width*.65,y:5}});await frame();
 const b=await state();assert(b.smooth>40&&b.smooth<95);const expected=baseline(baseline(original,'relax',b.relax/100),'smooth',b.smooth/100);assert.deepEqual(b.verts,expected.vertices.map(v=>v.toArray()));assert.deepEqual(b.faces,base.faces);assert.equal(b.u,base.u);
 await bake.tap();await frame();const baked=await state();assert.deepEqual(baked.base,b.verts);assert.equal(baked.u,base.u+1);assert.deepEqual(baked.faces,base.faces);
 await page.locator('#undoBtn').tap();await frame();assert.deepEqual(await state(),b);
 await page.locator('#redoBtn').tap();await frame();assert.deepEqual(await state(),baked);
 assert.deepEqual(errors,[]);
 console.log('Dense actual touch Relax/Smooth 2304 faces, exact 1489 evaluated vertices, Bake Undo/Redo PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
