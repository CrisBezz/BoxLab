import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(e.text()))errors.push(e.text());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceIslands&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.locator('#uvModeBtn').tap();
 const fixture=await page.request.get(origin+'/tests/fixtures/uv-relax-1345.boxlab');assert(fixture.ok());
 const project=await fixture.json(),o=project.objects[0],payload=o.glbResource.payload;
 const selectedFaces=[0,1,3,4],otherFaces=[2,5];
 payload.uvCorners=payload.uvCorners.map((f,i)=>selectedFaces.includes(i)?f.map(([u,v])=>[u*.7,v]):o.mesh.faces[i].map(vi=>{const [x,y]=o.mesh.vertices[vi];return [.78+(x-.5)*.15,.15+(y+1)*.35];}));
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'UV Relax grid.boxlab',mimeType:'application/octet-stream',buffer:Buffer.from(JSON.stringify(project))});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabObjectManager.activeObject()?.name==='UV Relax grid');
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.evaluate(()=>__boxlabUVTools.open());
 const cdp=await page.context().newCDPSession(page);
 const pen=async(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.55});
 const state=()=>page.evaluate(()=>({uv:__boxlabObjectManager.activeObject().glbPassthrough.uvCorners,positions:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces}));
 const before=await state();
 // Mark a complete two-edge cut inside the left island via the actual direct surface tool.
 await page.locator('[data-surface-seams="start"]').tap();
 await page.evaluate(()=>{const s=__boxlabBridgeState;s.controls.target.set(0,0,0);s.camera.position.set(0,0,6);s.camera.lookAt(0,0,0);s.controls.update();});
 const projectEdge=(a,b,t)=>page.evaluate(([a,b,t])=>{const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),v=s.mesh.vertices[a].clone().lerp(s.mesh.vertices[b],t).project(s.camera);return{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};},[a,b,t]);
 for(const [a,b] of [[1,5],[5,9]]){const p=await projectEdge(a,b,.2),q=await projectEdge(a,b,.8);await pen('mousePressed',p.x,p.y);await pen('mouseMoved',q.x,q.y);await pen('mouseReleased',q.x,q.y);}
 assert.equal(await page.evaluate(()=>__boxlabUVTools.getMarkedEdges().length),2);
 // Hold until the real debounced whole-mesh candidate is ready. Done must
 // preserve it for Apply, but explicit island editing must discard it.
 await page.locator('[data-autouv="apply"]').waitFor({state:"visible"});
 await page.locator('[data-surface-seams="done"]').tap();
 assert(await page.locator('[data-autouv="apply"]').isVisible(),"unapplied global candidate remains after Done");
 assert.deepEqual(await state(),before);
 await page.locator('#meshHealthUVSurfaceIslands').tap();await page.waitForFunction(()=>__boxlabUVSurfaceIslands.active);
 assert(await page.locator('[data-autouv="apply"]').isHidden(),'whole-mesh candidate discarded on entering local edits');
 assert.equal(await page.evaluate(()=>__boxlabUVTools.getMarkedEdges().length),2,'guides preserved');
 assert.deepEqual(await state(),before,'no hidden UV commit');
 const pos=()=>page.evaluate(async()=>{const T=await import('three'),{scene,camera}=__boxlabBridgeState,mesh=scene.getObjectByName('BoxLab UV surface islands'),c=document.querySelector('#viewport'),r=c.getBoundingClientRect(),p=mesh.geometry.attributes.position,ray=new T.Raycaster(),v=new T.Vector3();mesh.updateMatrixWorld();for(let t=0;t<p.count/3;t++){if(![0,1,3,4].includes(mesh.geometry.userData.boxlabTriangleFaces[t]))continue;v.set(0,0,0);for(let i=0;i<3;i++)v.add(new T.Vector3().fromBufferAttribute(p,t*3+i));v.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld).project(camera);const x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;if(x<r.left+30||x>r.right-90||y<r.top+30||y>r.bottom-80||document.elementFromPoint(x,y)!==c)continue;ray.setFromCamera(new T.Vector2(v.x,v.y),camera);const hits=ray.intersectObject(mesh,false);if(hits[0]?.faceIndex===t)return {x,y,face:mesh.geometry.userData.boxlabTriangleFaces[t]};}return null;});
 let point=await pos();assert(point,'visible unoccluded surface triangle');
 await pen('mousePressed',point.x,point.y);await pen('mouseReleased',point.x,point.y);
 await page.waitForFunction(()=>__boxlabUVSurfaceIslands.selectedIsland!==null);
 const selected=await page.evaluate(()=>__boxlabUVSurfaceIslands.selectedIsland);
 const affected=await page.evaluate(async id=>{const {inspectImportedUV}=await import('./src/imported-uv-inspection.js');const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh;return inspectImportedUV(m,o.glbPassthrough,__boxlabExportAs.topologySignature).faceIslands.flatMap((i,fi)=>i===id?[fi]:[]);},selected);
 assert.deepEqual(affected,selectedFaces);
 const visiblePixels=await page.evaluate(()=>{const {renderer,scene,camera}=__boxlabBridgeState,mesh=scene.getObjectByName('BoxLab UV surface islands'),gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;const sample=()=>{renderer.render(scene,camera);const x=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,x);return x;};const a=sample();mesh.visible=false;try{const b=sample();let delta=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>25)delta++;return delta;}finally{mesh.visible=true;}});
 assert(visiblePixels>200,'actual shaded island overlay visible');
 const button=id=>page.locator('[data-island="'+id+'"]');
 const grid=()=>page.evaluate(()=>Array.from(__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface islands').geometry.attributes.uv.array));
 const baseline=await grid();
 const seams=()=>page.evaluate(()=>Array.from(__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface seams').geometry.attributes.position.array));
 const oldSeams=await seams();
 await button('refine').tap();assert(await button('refine-panel').isVisible());await page.waitForFunction(()=>!document.querySelector('[data-island="refine-apply"]').disabled,{},{timeout:60000});
 assert.match(await button('refine-status').textContent(),/2 marked seam/);
 const preview=await grid();assert.notDeepEqual(preview,baseline);const newSeams=await seams();assert(newSeams.length>oldSeams.length);
 assert.deepEqual(await state(),before);
 await button('refine-original').tap();assert.deepEqual(await grid(),baseline);assert.deepEqual(await seams(),oldSeams);
 await button('refine-original').tap();assert.deepEqual(await grid(),preview);assert.deepEqual(await seams(),newSeams);
 await button('refine-cancel').tap();assert.deepEqual(await grid(),baseline);assert.deepEqual(await state(),before);
 await button('refine').tap();await page.waitForFunction(()=>!document.querySelector('[data-island="refine-apply"]').disabled,{},{timeout:60000});await button('refine-apply').tap();
 const after=await state();assert.notDeepEqual(after.uv,before.uv);assert.deepEqual(after.positions,before.positions);assert.deepEqual(after.faces,before.faces);
 for(const i of otherFaces)assert.deepEqual(after.uv[i],before.uv[i],'neighbor not changed');
 assert.notDeepEqual(after.uv[0][1],after.uv[1][0],'drawn seam split');
 assert.notDeepEqual(after.uv[3][2],after.uv[4][3],'second drawn seam split');
 assert.deepEqual(await grid(),preview,'committed checker equals preview');
 await button('done').tap();await page.locator('#undoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(before.uv));assert.deepEqual(await state(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(after.uv));assert.deepEqual(await state(),after);
 assert.deepEqual(errors,[]);console.log('PASS Surface UV Re-unwrap: actual Pencil cut marks, real worker split, private checker and seam overlay Original comparison, Cancel, Apply, exact neighbor UV and geometry, Undo/Redo.');
}finally{await browser?.close();server.close();}
