import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:Number(process.env.BOXLAB_CLONE_VIEW_WIDTH||1366),height:Number(process.env.BOXLAB_CLONE_VIEW_HEIGHT||900)},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(e.text()))errors.push(e.text());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceIslands&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.locator('#uvModeBtn').tap();
 const fixture=await page.request.get(origin+'/tests/fixtures/uv-surface-curved-multi-stitch.boxlab');assert(fixture.ok());const project=await fixture.json();
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'UV Relax grid.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(project))});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name==='UV Relax grid');
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.evaluate(()=>__boxlabUVTools.open());
 await page.evaluate(()=>{const s=__boxlabBridgeState;s.controls.target.set(0,.5,0);s.camera.position.set(0,.5,7);s.camera.lookAt(0,.5,0);s.controls.update();});
 const state=()=>page.evaluate(()=>({uv:__boxlabObjectManager.activeObject().glbPassthrough.uvCorners,positions:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces}));
 const before=await state();await page.locator('#meshHealthUVSurfaceIslands').tap();await page.waitForFunction(()=>__boxlabUVSurfaceIslands.active);
 const cdp=await page.context().newCDPSession(page);
 const pen=async(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.55});
 const tapEdge=async(a=1,b=2)=>{const p=await page.evaluate(([a,b])=>{const {scene,mesh,camera}=__boxlabBridgeState,o=scene.getObjectByName('BoxLab UV surface islands'),c=document.querySelector('#viewport'),r=c.getBoundingClientRect(),v=mesh.vertices[a].clone().lerp(mesh.vertices[b],.5);v.x-=.005;v.applyMatrix4(o.matrixWorld).project(camera);const x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;return {x,y,visible:document.elementFromPoint(x,y)===c};},[a,b]);assert(p.visible);await pen('mousePressed',p.x,p.y);await pen('mouseReleased',p.x,p.y);};
 const button=id=>page.locator('[data-island="'+id+'"]');
 const grid=()=>page.evaluate(()=>Array.from(__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface islands').geometry.attributes.uv.array));
 const baseline=await grid();

 await button('stitch').tap();await tapEdge();assert.match(await button('edge-status').textContent(),/coplanar flat/);assert(await button('edge-apply').isDisabled());assert.deepEqual(await state(),before);
 await button('edge-cancel').tap();await button('curved-stitch').tap();await tapEdge();
 await page.waitForFunction(()=>document.querySelector('[data-island=\"edge-status\"]').textContent.includes('complete interface'));assert(await button('edge-apply').isDisabled());assert.deepEqual(await state(),before);await tapEdge(2,7);
 await page.waitForFunction(()=>document.querySelector('[data-island="edge-status"]').textContent.startsWith('Curved Stitch preview'),{},{timeout:60000});
 const status=await button('edge-status').textContent();assert.match(status,/3 → 2 islands.*stretch 1.00× → 1.00×/);
 const preview=await grid();assert.notDeepEqual(preview,baseline);assert.deepEqual(await state(),before);
 await button('edge-original').tap();assert.deepEqual(await grid(),baseline);
 await button('edge-original').tap();assert.deepEqual(await grid(),preview);
 await button('edge-cancel').tap();assert.deepEqual(await state(),before);assert.deepEqual(await grid(),baseline);
 await button('curved-stitch').tap();await tapEdge();await tapEdge(2,7);await page.waitForFunction(()=>document.querySelector('[data-island="edge-status"]').textContent.startsWith('Curved Stitch preview'),{},{timeout:60000});await button('edge-apply').tap();
 const joined=await state();assert.deepEqual(joined.uv[0][1],joined.uv[1][0]);assert.deepEqual(joined.uv[0][2],joined.uv[1][3]);assert.deepEqual(joined.uv[2][1],joined.uv[3][0]);assert.deepEqual(joined.uv[2][2],joined.uv[3][3]);assert.deepEqual(joined.uv[4],before.uv[4]);assert.deepEqual(joined.positions,before.positions);assert.deepEqual(joined.faces,before.faces);assert.deepEqual(await grid(),preview);
 await button('done').tap();await page.locator('#undoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(before.uv));assert.deepEqual(await state(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(joined.uv));assert.deepEqual(await state(),joined);
 assert.deepEqual(errors,[]);console.log('PASS Curved Stitch: actual Pencil two-edge 60-degree hinge; partial refused then full seam, original flat refusal, real worker private checker review, exact unrelated chart, Cancel/Apply/Undo/Redo.');
}finally{await browser?.close();server.close();}
