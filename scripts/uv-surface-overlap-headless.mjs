import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(e.text()))errors.push(e.text());});page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceIslands&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.locator('#uvModeBtn').tap();
 // Actual default cube and existing Box UV creation action.
 await page.locator('[data-uv-advanced] > summary').tap();const projection=page.locator('[data-uv-advanced] > details').filter({hasText:'Project by shape or plane'});await projection.locator('summary').tap();await page.locator('#meshHealthUVBox').tap();
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().glbPassthrough?.uvCorners?.length===6);
 const state=()=>page.evaluate(()=>({uv:__boxlabObjectManager.activeObject().glbPassthrough.uvCorners,positions:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces}));
 const before=await state();await page.locator('#meshHealthUVSurfaceIslands').tap();await page.waitForFunction(()=>__boxlabUVSurfaceIslands.active);
 const pos=()=>page.evaluate(async()=>{const T=await import('three'),{scene,camera}=__boxlabBridgeState,mesh=scene.getObjectByName('BoxLab UV surface islands'),c=document.querySelector('#viewport'),r=c.getBoundingClientRect(),p=mesh.geometry.attributes.position,ray=new T.Raycaster(),v=new T.Vector3();mesh.updateMatrixWorld();for(let t=0;t<p.count/3;t++){v.set(0,0,0);for(let i=0;i<3;i++)v.add(new T.Vector3().fromBufferAttribute(p,t*3+i));v.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld).project(camera);const x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;if(x<r.left+30||x>r.right-90||y<r.top+30||y>r.bottom-80||document.elementFromPoint(x,y)!==c)continue;ray.setFromCamera(new T.Vector2(v.x,v.y),camera);const hits=ray.intersectObject(mesh,false);if(hits[0]?.faceIndex===t)return {x,y,face:mesh.geometry.userData.boxlabTriangleFaces[t]};}return null;});
 let point=await pos();assert(point,'visible unoccluded surface triangle');
 const cdp=await page.context().newCDPSession(page);
 const pen=async(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.55});
 await pen('mousePressed',point.x,point.y);await pen('mouseReleased',point.x,point.y);
 await page.waitForFunction(()=>__boxlabUVSurfaceIslands.selectedIsland!==null);
 const selected=await page.evaluate(()=>__boxlabUVSurfaceIslands.selectedIsland);
 const affected=await page.evaluate(async id=>{const {inspectImportedUV}=await import('./src/imported-uv-inspection.js');const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh;return inspectImportedUV(m,o.glbPassthrough,__boxlabExportAs.topologySignature).faceIslands.flatMap((i,fi)=>i===id?[fi]:[]);},selected);
 const visiblePixels=await page.evaluate(()=>{const {renderer,scene,camera}=__boxlabBridgeState,mesh=scene.getObjectByName('BoxLab UV surface islands'),gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;const sample=()=>{renderer.render(scene,camera);const x=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,x);return x;};const a=sample();mesh.visible=false;try{const b=sample();let delta=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>25)delta++;return delta;}finally{mesh.visible=true;}});
 assert(visiblePixels>200,'actual shaded island overlay visible');

 const status=page.locator('[data-island="status"]');
 await page.locator('[data-island="overlap"]').tap();
 assert.match(await status.textContent(),/No positive-area overlap/);
 const red=()=>page.evaluate(async()=>{const T=await import('three'),g=__boxlabBridgeState.scene.getObjectByName('BoxLab UV surface islands').geometry,a=g.attributes.chartColor,c=new T.Color('#ff3448');return [...new Set(g.userData.boxlabTriangleFaces.filter((_,i)=>Math.abs(a.getX(i*3)-c.r)<1e-6&&Math.abs(a.getY(i*3)-c.g)<1e-6&&Math.abs(a.getZ(i*3)-c.b)<1e-6))].sort((a,b)=>a-b);});
 assert.deepEqual(await red(),[]);
 const centre=f=>[0,1].map(k=>f.reduce((v,p)=>v+p[k],0)/f.length),a=centre(before.uv[point.face]);
 const rect=await page.locator('#viewport').boundingBox(),span=Math.min(rect.width,rect.height);
 const options=before.uv.map((f,i)=>({i,c:centre(f)})).filter(({i})=>!affected.includes(i)).map(({i,c})=>({i,x:point.x+(c[0]-a[0])*span,y:point.y-(c[1]-a[1])*span})).filter(({x,y})=>x>rect.x+10&&x<rect.x+rect.width-10&&y>rect.y+10&&y<rect.y+rect.height-10);
 const target=options[0];assert(target,'reachable other island in tablet viewport');
 await page.locator('[data-island="move"]').tap();
 await pen('mousePressed',point.x,point.y);await pen('mouseMoved',target.x,target.y);
 const draft=await red();assert(draft.includes(point.face)&&draft.includes(target.i),'live positive-area overlapping faces highlighted');assert.match(await status.textContent(),/Draft · [1-9][0-9]* overlapping faces \(red\)/);
 assert.deepEqual(await state(),before,'live overlap diagnostic is private');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await pen('mouseReleased',target.x,target.y);
 assert.deepEqual(await red(),[]);assert.deepEqual(await state(),before,'cancelled move restored overlay and UVs');
 await pen('mousePressed',point.x,point.y);await pen('mouseMoved',target.x,target.y);await pen('mouseReleased',target.x,target.y);
 const after=await state();assert.notDeepEqual(after.uv,before.uv);assert.deepEqual(after.faces,before.faces);assert.deepEqual(after.positions,before.positions);assert.deepEqual(after.uv.flatMap((f,i)=>JSON.stringify(f)!==JSON.stringify(before.uv[i])?[i]:[]),affected);
 assert.deepEqual(await red(),draft);assert.match(await status.textContent(),/overlapping faces \(red\)/);
 await page.locator('[data-island="overlap"]').tap();assert.deepEqual(await red(),[]);assert.deepEqual(await state(),after);await page.locator('[data-island="overlap"]').tap();assert.deepEqual(await red(),draft);
 await page.locator('[data-island="done"]').tap();
 await page.locator('#undoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(before.uv));assert.deepEqual(await state(),before);
 await page.locator('#redoBtn').tap();await page.waitForFunction(old=>JSON.stringify(__boxlabObjectManager.activeObject().glbPassthrough.uvCorners)===old,JSON.stringify(after.uv));assert.deepEqual(await state(),after);
 assert.deepEqual(errors,[]);console.log('PASS tablet Pencil overlap preview, '+draft.length+' red polygon faces, private drag/cancel, selected chart only, toggle without history, exact undo/redo.');
}finally{await browser?.close();server.close();}
