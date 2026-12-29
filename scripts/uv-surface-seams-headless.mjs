import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1194,height:834},hasTouch:true,isMobile:true,deviceScaleFactor:1,acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceSeams&&globalThis.__boxlabObjectHistory&&globalThis.__boxlabExportAs);
 await page.locator('#uvModeBtn').tap();
 const get=n=>page.locator(`[data-surface-seams="${n}"]`);
 await get('start').tap();assert(await page.evaluate(()=>__boxlabUVSurfaceSeams.active));
 const positionCamera=()=>page.evaluate(()=>{const s=__boxlabBridgeState,m=s.mesh,center=m.vertices[0].clone().set(0,0,0);s.controls.target.copy(center);s.camera.position.set(0,0,4.5);s.camera.lookAt(center);s.controls.update();});
 await positionCamera();
 const state=()=>page.evaluate(()=>{const m=__boxlabObjectManager,o=m.objects.find(o=>o.id===m.activeId),s=__boxlabBridgeState,mesh=s.mesh;return {geometry:JSON.stringify([mesh.vertices,mesh.faces,mesh.faceGroups]),uv:JSON.stringify(o.glbPassthrough??null),paint:JSON.stringify([o.colourPaint,o.roughnessPaint,o.metalnessPaint,o.opacityPaint]),marks:__boxlabUVTools.getMarkedEdges().map(([a,b])=>[a,b].sort((a,b)=>a-b).join(':')).sort(),camera:s.camera.position.toArray()};});
 const initial=await state();
 const project=async(a,b,t=.5)=>page.evaluate(([a,b,t])=>{const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();const p=s.mesh.vertices[a].clone().lerp(s.mesh.vertices[b],t),center=p.clone().set(0,0,p.z);p.lerp(center,.006);p.project(s.camera);return{x:r.left+(1+p.x)*r.width/2,y:r.top+(1-p.y)*r.height/2};},[a,b,t]);
 const cdp=await page.context().newCDPSession(page);
 const pen=(type,p)=>cdp.send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,x:p.x,y:p.y,clickCount:1});
 const paintEdge=async(a,b)=>{const p=await project(a,b,.2),q=await project(a,b,.8);await pen('mousePressed',p);assert(await page.evaluate(()=>__boxlabUVSurfaceSeams.dragging));await pen('mouseMoved',q);await pen('mouseReleased',q);};
 const before=await project(4,7,.2),end=await project(4,7,.8);
 await pen('mousePressed',before);assert(await page.evaluate(()=>__boxlabUVSurfaceSeams.dragging));
 await pen('mouseMoved',end);
 assert.deepEqual((await state()).marks,initial.marks,'draft cannot mutate shared markers before release');
 const draft=await page.evaluate(()=>__boxlabBridgeState.scene.children.find(o=>o.userData.boxlabFacegroupUVSeams&&o.material.color.getHex()===0x47d8ff)?.geometry.attributes.position.count);
 assert(draft>=2,'actual cyan draft overlay contains edge segments');
 await pen('mouseReleased',end);assert.deepEqual((await state()).marks,['4:7']);
 await paintEdge(7,6);assert.deepEqual((await state()).marks,['4:7','6:7']);
 let after=await state();for(const k of ['geometry','uv','paint','camera'])assert.equal(JSON.stringify(after[k]),JSON.stringify(initial[k]));
 await get('erase').tap();await paintEdge(4,7);assert.deepEqual((await state()).marks,['6:7']);
 await get('undo').tap();assert.deepEqual((await state()).marks,['4:7','6:7']);
 // Draw one continuous stroke down one edge, around a corner and along the next.
 await get('erase').tap();
 const l0=await project(4,7,.2),l1=await project(4,7,.98),l2=await project(7,6,.8);
 const cornerStroke=async()=>{await pen('mousePressed',l0);await pen('mouseMoved',l1);await pen('mouseMoved',l2);await pen('mouseReleased',l2);};
 await cornerStroke();assert.deepEqual((await state()).marks,[]);
 await get('mark').tap();await cornerStroke();assert.deepEqual((await state()).marks,['4:7','6:7']);
 // Blank Pencil contact neither navigates, changes marks, nor exits seam mode.
 const blank={x:145,y:250};await pen('mousePressed',blank);await pen('mouseReleased',blank);
 assert(await page.evaluate(()=>__boxlabUVSurfaceSeams.active));assert.deepEqual((await state()).marks,['4:7','6:7']);
 const c=await project(4,5,.4);await pen('mousePressed',c);assert(await page.evaluate(()=>__boxlabUVSurfaceSeams.dragging));assert(await page.evaluate(()=>__boxlabBridgeState.controls.enabled===false));
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await pen('mouseReleased',c);assert.deepEqual((await state()).marks,['4:7','6:7']);assert(await page.evaluate(()=>__boxlabBridgeState.controls.enabled));
 // Finger drag still navigates and never creates marks or transforms geometry.
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:600,y:420}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:655,y:440}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 after=await state();assert.notDeepEqual(after.camera,initial.camera);assert.equal(after.geometry,initial.geometry);assert.deepEqual(after.marks,['4:7','6:7']);
 await get('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,{},{timeout:60000});
 assert(!(await page.evaluate(()=>__boxlabUVSurfaceSeams.active)));
 assert.match(await page.locator('[data-autouv="status"]').textContent(),/2 marked seams in magenta/);
 assert.equal((await state()).uv,initial.uv);assert.equal((await state()).paint,initial.paint);
 await page.locator('[data-autouv="cancel"]').tap();assert.equal((await state()).uv,initial.uv);
 // Marked seam plan survives File download and reload independently of UV Apply.
 await page.locator('#meshHealthClose').tap();
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const save=async()=>{await menu();const pending=page.waitForEvent('download');await page.locator('#projectSaveBasicBtn').tap();return fs.readFile(await (await pending).path());};
 const saved=await save(),data=JSON.parse(saved);assert.equal(data.uvSeamGuides.length,1);
 assert.deepEqual(data.uvSeamGuides[0].edges.map(p=>p.slice().sort((a,b)=>a-b).join(':')).sort(),['4:7','6:7']);
 await page.reload();await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceSeams&&globalThis.__boxlabUVTools&&globalThis.__boxlabObjectManager);
 assert.deepEqual((await state()).marks,[]);
 page.on('dialog',d=>d.accept());await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Marked seams.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>__boxlabUVTools.getMarkedEdges().length===2);
 assert.deepEqual((await state()).marks,['4:7','6:7']);
 assert.deepEqual(await save(),saved,'exact guide project bytes after re-open');
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#uvModeBtn').tap();await get('start').tap();
 assert.match(await get('status').textContent(),/2 marked shared edges/);
 await get('clear').tap();assert.deepEqual((await state()).marks,[]);assert.equal((await state()).uv,initial.uv);
 await get('undo').tap();assert.deepEqual((await state()).marks,['4:7','6:7']);
 await get('preview').tap();await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden,{},{timeout:60000});
 await page.locator('[data-autouv="apply"]').tap();
 after=await state();assert.notEqual(after.uv,initial.uv);assert.equal(after.geometry,initial.geometry);assert.equal(after.paint,initial.paint);
 // The real unwrap Apply owns scene history; seam planning left it unchanged.
 await page.locator('#meshHealthClose').tap();await page.locator('#undoBtn').tap();assert.equal((await state()).uv,initial.uv);
 assert.deepEqual(errors,[]);console.log('PASS Save/Open with exact editable UV guides; Pencil two actual edges, visible draft, mark/erase/undo/cancel, finger orbit, real private unwrap preview/cancel and apply/scene Undo');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
