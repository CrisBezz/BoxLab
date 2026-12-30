import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:Number(process.env.BOXLAB_CLONE_VIEW_WIDTH||1366),height:Number(process.env.BOXLAB_CLONE_VIEW_HEIGHT||900)},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(e.text()))errors.push(e.text());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceIslands&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.locator('#uvModeBtn').tap();
 const fixture=await page.request.get(origin+'/tests/fixtures/uv-relax-1345.boxlab');assert(fixture.ok());
 const project=await fixture.json(),o=project.objects[0],payload=o.glbResource.payload;
 const faces=[[0,1,4,3],[1,2,5,4],[8,11,10,7],[7,10,9,6],[12,13,14]];
 const vertices=[[-2,-.5,0],[-1.2,-.5,0],[-.4,-.5,0],[-2,.5,0],[-1.2,.5,0],[-.4,.5,0],[.4,-.5,0],[1.2,-.5,0],[2,-.5,0],[.4,.5,0],[1.2,.5,0],[2,.5,0],[-.2,-1.2,0],[.2,-1.2,0],[.2,-.9,0]];
 const uv=[[.05,.05],[.18,.05],[.34,.05],[.05,.35],[.18,.35],[.34,.35],[.45,.45],[.60,.45],[.84,.45],[.45,.85],[.60,.85],[.84,.85],[.88,.05],[.98,.05],[.98,.2]];
 Object.assign(o.mesh,{vertices,faces,faceGroups:faces.map(()=>null)});payload.uvCorners=faces.map(f=>f.map(v=>uv[v]));payload.uvTopologySignature=faces.map(f=>f.join(',')+'@').join('|');
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'UV Relax grid.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(project))});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name==='UV Relax grid');
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.evaluate(()=>__boxlabUVTools.open());
 await page.evaluate(()=>{const s=__boxlabBridgeState;s.controls.target.set(0,0,0);s.camera.position.set(0,0,7);s.camera.lookAt(0,0,0);s.controls.update();});
 const state=()=>page.evaluate(()=>({uv:__boxlabObjectManager.activeObject().glbPassthrough.uvCorners,positions:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces}));
 const before=await state();await page.locator('#meshHealthUVSurfaceIslands').tap();await page.waitForFunction(()=>__boxlabUVSurfaceIslands.active);
 const cdp=await page.context().newCDPSession(page);
 const pen=async(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.55});
 const point=(face,corner=null)=>page.evaluate(([fi,j])=>{const {scene,mesh,camera}=__boxlabBridgeState,o=scene.getObjectByName('BoxLab UV surface islands'),c=document.querySelector('#viewport'),r=c.getBoundingClientRect(),f=mesh.faces[fi],centre=mesh.vertices[f[0]].clone().set(0,0,0);for(const vi of f)centre.add(mesh.vertices[vi]);centre.divideScalar(f.length);const v=j===null?centre:mesh.vertices[f[j]].clone().lerp(centre,.09);v.applyMatrix4(o.matrixWorld).project(camera);const x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;return {x,y,visible:document.elementFromPoint(x,y)===c};},[face,corner]);
 const tap=async(face,corner)=>{const p=await point(face,corner);assert(p.visible);await pen('mousePressed',p.x,p.y);await pen('mouseReleased',p.x,p.y);};
 await tap(0);await page.waitForFunction(()=>__boxlabUVSurfaceIslands.selectedIsland===0);
 const button=id=>page.locator('[data-island="'+id+'"]');
 const grid=()=>page.evaluate(()=>Array.from(__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface islands').geometry.attributes.uv.array));
 const baseline=await grid();

 const lockColor=()=>page.evaluate(async()=>{const T=await import('three'),g=__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface islands').geometry,a=g.attributes.chartColor,c=new T.Color('#328278');return [...new Set(g.userData.boxlabTriangleFaces.filter((_,i)=>Math.abs(a.getX(i*3)-c.r)<1e-6&&Math.abs(a.getY(i*3)-c.g)<1e-6&&Math.abs(a.getZ(i*3)-c.b)<1e-6))].sort((a,b)=>a-b);});
 await tap(3);await button('lock').tap();assert.deepEqual(await lockColor(),[2,3]);assert.equal(await button('lock').getAttribute('aria-pressed'),'true');assert.match(await button('status').textContent(),/this Surface islands session only/);
 for(const id of ['move','scale','rotate','relax','tweak','refine','cut','stitch'])assert(await button(id).isDisabled(),id);
 assert.deepEqual(await state(),before);
 await tap(0);assert(!(await button('move').isDisabled()));assert(await button('cut').isDisabled());assert.deepEqual(await lockColor(),[2,3]);
 await button('clone').tap();await tap(0,0);await tap(3,3);assert.match(await button('clone-status').textContent(),/locked/);assert(await button('clone-apply').isDisabled());assert.deepEqual(await grid(),baseline);assert.deepEqual(await state(),before);await button('clone-cancel').tap();
 await tap(3);await button('lock').tap();assert.deepEqual(await lockColor(),[]);assert(!(await button('cut').isDisabled()));
 // A locked source may be read as a Clone reference, but its corners must remain exact.
 await tap(0);await button('lock').tap();assert.deepEqual(await lockColor(),[0,1]);
 await button('clone').tap();await tap(0,0);await tap(3,3);assert.match(await button('clone-status').textContent(),/Matched 2 face/);assert.deepEqual(await state(),before);await button('clone-apply').tap();const after=await state();
 for(const i of [0,1,4])assert.deepEqual(after.uv[i],before.uv[i]);assert.notDeepEqual(after.uv[2],before.uv[2]);assert.deepEqual(after.positions,before.positions);assert.deepEqual(after.faces,before.faces);
 assert.deepEqual(await lockColor(),[0,1]);assert(await button('cut').isDisabled());
 await button('done').tap();await page.locator('#undoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(before.uv));assert.deepEqual(await state(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(after.uv));assert.deepEqual(await state(),after);
 await page.locator('#meshHealthUVSurfaceIslands').tap();await page.waitForFunction(()=>__boxlabUVSurfaceIslands.active);assert.deepEqual(await lockColor(),[]);assert(!(await button('cut').isDisabled()));await button('done').tap();
 assert.deepEqual(errors,[]);console.log('PASS tablet Pencil chart lock: protected local transforms and whole-atlas repack; locked target refused; locked Clone source and unrelated corners exact; lock survives authorized edit, clears on close/reopen; Undo/Redo exact.');
}finally{await browser?.close();server.close();}
