import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabSweepPath?.add&&globalThis.__boxlabHistory&&globalThis.__boxlabObjectManager?.activeObject?.());
 const cdp=await page.context().newCDPSession(page);
 const pen=async(x,y)=>{
  for(const type of ['mousePressed','mouseReleased'])await cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,pointerType:'pen'});
 };
 const state=()=>page.evaluate(()=>({ids:__boxlabObjectManager.objects.map(o=>o.id),vertices:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),faces:__boxlabBridgeState.mesh.faces,undo:__boxlabHistory.undoStack.length}));
 const original=await state();
 const open=async()=>{
  await page.evaluate(()=>document.querySelector("#outlinerAddBtn").click());await page.locator('[data-special-object="sweep-path"]').tap();
  await page.locator('#sweepProfileRect').tap();await page.locator('#sweepStagePath').tap();
  await page.locator('#sweepDrawPath').tap();
  const [x,y]=await page.evaluate(()=>{
   const canvas=document.querySelector('#viewport'),rect=canvas.getBoundingClientRect();
   for(const u of [.69,.62,.75,.55])for(const v of [.56,.64,.72,.48]){
    const x=rect.left+rect.width*u,y=rect.top+rect.height*v;
    if(document.elementFromPoint(x,y)===canvas)return [x,y];
   }
   throw Error('No unobscured canvas point for the Pencil path');
  });
  await pen(x,y);await page.locator('#sweepStageFinish').tap();
  await page.waitForFunction(()=>document.querySelector('#sweepFinishHint').textContent.includes('2 rings'));
 };
 const change=async(id,f,kind='touch')=>{
  const r=await page.locator('#'+id).boundingBox();
  await (kind==='pen'?pen(r.x+r.width*f,r.y+r.height/2):page.touchscreen.tap(r.x+r.width*f,r.y+r.height/2));
  return Number(await page.locator('#'+id).inputValue());
 };
 await open();
 const plane=await state();
 const size=await change('sweepEndSize',.18,'pen'),sections=await change('sweepSections',.55);
 assert(size>=45&&size<=65);assert(sections>=4&&sections<=6);
 await page.waitForFunction(n=>document.querySelector('#sweepFinishHint').textContent.includes(`${n+1} rings`),sections);
 assert.deepEqual(await state(),plane,'Preview is private and creates no additional history');
 assert(await page.evaluate(()=>__boxlabBridgeState.scene.getObjectByName('BoxLab Sweep Construction').children.some(o=>o.isLineSegments)));
 await page.locator('#sweepCancelBtn').tap();await page.waitForFunction(()=>!__boxlabSweepPath.active);
 assert.deepEqual(await state(),original,'Cancel restores the starting scene and history');
 // Existing selection launch should skip Finish yet still pick a real cube rail.
 await page.locator('#selectionModes [data-mode="face"]').tap();
 const rail=await page.evaluate(()=>{
  const mesh=__boxlabBridgeState.mesh,cam=__boxlabBridgeState.camera,rect=document.querySelector('#viewport').getBoundingClientRect();
  let chosen=null;
  for(const e of mesh.edges()){
   const p=mesh.vertices[e.a].clone().lerp(mesh.vertices[e.b],.5).project(cam);
   const x=rect.left+(p.x*.5+.5)*rect.width,y=rect.top+(-p.y*.5+.5)*rect.height;
   if(x>rect.left+rect.width*.35&&x<rect.left+rect.width*.76&&y>rect.top+rect.height*.42&&y<rect.top+rect.height*.82){chosen=[x,y];break;}
  }
  __boxlabSelectionBridge.set('face',[0]);
  if(!__boxlabSweepPath.launchSelection())throw Error('selected face did not launch Sweep');
  return chosen;
 });
 assert(rail);
 await page.waitForFunction(()=>document.querySelector('#sweepFollowEdges').getAttribute('aria-pressed')==='true');
 assert(await page.locator('#sweepStageFinish').isHidden());assert(await page.locator('#sweepApplyBtn').isHidden());
 await pen(...rail);
 await page.locator('#sweepApplyBtn').waitFor({state:'visible',timeout:10000});
 assert(await page.locator('#sweepEndSize').isEnabled());
 assert.equal(await page.locator('#sweepStagePath').evaluate(e=>e.classList.contains('active')),true);
 await page.locator('#sweepApplyBtn').tap();
 assert.equal((await state()).faces.length,6);
 await open();assert.equal(await page.locator('#sweepEndSize').inputValue(),'100');assert.equal(await page.locator('#sweepSections').inputValue(),'1');
 const construction=await state(),endSize=await change('sweepEndSize',.18),n=await change('sweepSections',.55);
 await page.locator('#sweepApplyBtn').tap();const result=await state();
 assert.equal(result.vertices.length,4*(n+1));assert.equal(result.faces.length,4*n+2);assert.equal(result.undo,construction.undo+1);
 const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 assert(Math.abs(length(result.vertices.at(-4),result.vertices.at(-3))/length(result.vertices[0],result.vertices[1])-endSize/100)<1e-8);
 await page.locator('#undoBtn').tap();assert.deepEqual((await state()).vertices,construction.vertices);
 await page.locator('#redoBtn').tap();assert.deepEqual(await state(),result);
 assert.deepEqual(errors,[]);
 console.log('Sweep Finish and fast selected-face route: native rail pick, inline Apply, Pencil/touch sliders, quad preview, Cancel and Undo/Redo passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
