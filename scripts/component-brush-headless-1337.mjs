import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='component-brush-1337.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&
    __boxlabBridgeState.mesh.vertices.length===25);
 };
 await open(name,await sample.body());
 const snap=()=>page.evaluate(()=>{
  const mesh=__boxlabBridgeState.mesh;return {verts:mesh.vertices.map(v=>v.toArray()),faces:mesh.faces,steps:__boxlabHistory.undoStack.length};
 });
 const at=async index=>page.evaluate(i=>{
  const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=s.mesh.vertices[i].clone().project(s.camera);
  return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};
 },index);
 const pen=(type,p,pointerType='pen')=>page.evaluate(({type,p,pointerType})=>document.querySelector('#viewport').dispatchEvent(new PointerEvent(type,{
  bubbles:true,cancelable:true,pointerType,pointerId:42,isPrimary:true,button:0,
  buttons:type==='pointerup'?0:1,pressure:type==='pointerup'?0:.85,clientX:p.x,clientY:p.y
 })),{type,p,pointerType});
 const finger=await page.context().newCDPSession(page);
 const base=await snap();assert.equal(base.verts[12][2],.22);
 for(const [mode,tool] of [['vertex','Relax'],['edge','Smooth'],['face','Smooth']]){
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  await page.waitForFunction(mode=>__boxlabSelectionBridge.mode()===mode,mode);
  await page.evaluate(mode=>__boxlabSelectionBridge.set(mode,[mode==='vertex'?12:5]),mode);
  await page.locator("#totalGizmo .tg-activator").tap();
  await page.locator('[data-gizmo-action="tools"]').tap();
  await page.locator('[data-ring-mode="'+mode+'"] [data-tool-target="#componentBrushesBtn"]').tap();
  await page.locator('#component'+tool+'Brush').tap();
  await page.waitForFunction(()=>__boxlabVertexTweak.active);
  const p=await at(12),q={x:p.x+5,y:p.y+3};
  await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
  await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.deepEqual(await snap(),base,'finger contact never edits');
  await pen('pointerdown',p);assert.notDeepEqual((await snap()).verts,base.verts,mode+' Pencil previews');
  assert.equal((await snap()).steps,base.steps);
  await pen('pointercancel',p);assert.deepEqual(await snap(),base);
  await pen('pointerdown',p);await page.waitForTimeout(40);await pen('pointermove',q);await pen('pointerup',q);
  const out=await snap();assert.equal(out.steps,base.steps+1);assert.deepEqual(out.faces,base.faces);
  assert(out.verts[12][0]<base.verts[12][0]);
  if(tool==='Smooth')assert(out.verts[12][2]<base.verts[12][2]-.015);
  for(const id of [0,4,20,24])assert.deepEqual(out.verts[id],base.verts[id]);
  await page.locator('#vertexTweakBtn').tap();
  await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),base);
  await page.locator('#redoBtn').tap();assert.deepEqual(await snap(),out);
  if(mode!=='face')await page.locator('#undoBtn').tap();
 }
 const final=await snap();
 const saved=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  const scene=encodeBoxlabScene(__boxlabObjectHistory.capture());scene.objects[0].name='Refined brush result';return scene;
 });
 await open('Saved-component-brush.boxlab',Buffer.from(JSON.stringify(saved)));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Refined brush result');
 assert.deepEqual(await snap(),{...final,steps:0});assert.deepEqual(errors,[]);
 const openBrushes=async(mode,ids)=>{
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  await page.evaluate(({mode,ids})=>__boxlabSelectionBridge.set(mode,ids),{mode,ids});
  await page.locator("#totalGizmo .tg-activator").tap();
  await page.locator('[data-gizmo-action="tools"]').tap();
  await page.locator('[data-ring-mode="'+mode+'"] [data-tool-target="#componentBrushesBtn"]').tap();
 };
 const pin=async(mode,ids,count)=>{
  await openBrushes(mode,ids);
  await page.locator('#componentPinSelected').tap();
  assert.equal(await page.locator('#componentPinCount').textContent(),count+' pinned vertices');
  await page.locator('#componentBrushClose').tap();
 };
 const edge=await page.evaluate(()=>__boxlabBridgeState.mesh.edges().findIndex(e=>[e.a,e.b].includes(12)&&[e.a,e.b].includes(13)));
 const face=await page.evaluate(()=>__boxlabBridgeState.mesh.faces.findIndex(f=>f.includes(12)&&f.includes(13)));
 await pin('vertex',[12],1);await pin('edge',[edge],2);await pin('face',[face],4);
 await openBrushes('face',[face]);
 await page.locator('#componentSmoothBrush').tap();
 const beforePins=await snap(),pinned=beforePins.faces[face],p=await at(12);
 await pen('pointerdown',p);await pen('pointerup',p);
 const afterPins=await snap();
 assert(pinned.every(i=>JSON.stringify(afterPins.verts[i])===JSON.stringify(beforePins.verts[i])),'pinned face corners are exact');
 assert.notDeepEqual(afterPins.verts,beforePins.verts,'neighbouring vertices can still move');
 await page.locator('#vertexTweakBtn').tap();
 await openBrushes('face',[face]);await page.locator('#componentClearPins').tap();
 assert.equal(await page.locator('#componentPinCount').textContent(),'No pins');
 await page.locator('#componentSmoothBrush').tap();
 await pen('pointerdown',p);await pen('pointerup',p);
 assert.notDeepEqual((await snap()).verts[12],afterPins.verts[12],'cleared centre can move again');
 assert.deepEqual(errors,[]);
 console.log('Radial Brushes and additive Vertex/Edge/Face pins; neighbours move, Clear Pins restores movement PASS');
 console.log('Native Open: Pencil Relax/Smooth in Vertex, Edge and Face; touch navigation, Cancel, one Undo/Redo and native reopen PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
