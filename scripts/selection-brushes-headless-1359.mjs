import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabFacegroupDock&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.locator('#selectionModes [data-mode="face"]').tap();
 await page.locator('#viewModes > summary').tap();
 await page.locator('#viewportRenderLooks [data-render="facegroups"]').tap();
 if(!await page.locator('#facegroupOpenPaint').isVisible())await page.locator('#viewModes > summary').tap();
 await page.locator('#facegroupOpenPaint').tap();
 const pickButton=page.locator('#facegroupSelectGroup'),paint=page.locator('#facegroupStrokeToggle');
 await pickButton.waitFor({state:'visible'});
 const getHits=()=>page.evaluate(()=>{
  const c=document.getElementById('viewport'),r=c.getBoundingClientRect(),hits=new Map();
  for(let x=r.left+r.width*.25;x<r.right-r.width*.25;x+=9)for(let y=r.top+r.height*.22;y<r.bottom-r.height*.22;y+=9){
   if(document.elementFromPoint(x,y)!==c)continue;
   const face=__boxlabSelectionBridge.pickHits('face',{clientX:x,clientY:y},{through:false,firstOnly:true})[0]?.index;
   if(Number.isInteger(face)&&!hits.has(face))hits.set(face,{x,y,face});
   if(hits.size>=3)return [...hits.values()];
  }
  return [...hits.values()];
 });
 const hits=await getHits();assert(hits.length>=2);
 const a=hits[0],b=hits[1],hidden=[0,1,2,3,4,5].find(i=>!hits.some(h=>h.face===i));assert(Number.isInteger(hidden));
 // Seed one group face behind the visible cube; the Pencil paints the visible member.
 await page.evaluate(({hidden})=>{__boxlabBridgeState.mesh.faceGroups[hidden]='Group 1';},{hidden});
 const cdp=await page.context().newCDPSession(page);
 const penEvent=(type,p)=>cdp.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:type==='mouseReleased'?0:.5});
 const pen=async p=>{await penEvent('mousePressed',p);await penEvent('mouseReleased',p);};
 const renderColour=async face=>page.evaluate(index=>{
  const s=__boxlabBridgeState,mesh=s.mesh;
  let body;s.scene.traverse(o=>{if(o.userData?.kind==='body')body=o;});
  const start=mesh.faces.slice(0,index).reduce((n,f)=>n+3*(f.length-2),0);
  const attr=body.geometry.getAttribute('color');
  return [attr.getX(start),attr.getY(start),attr.getZ(start)];
 },face);
 const expectColour=(face,colour,equal)=>page.waitForFunction(({face,colour,equal})=>{
  const s=__boxlabBridgeState;
  let body;s.scene.traverse(o=>{if(o.userData?.kind==='body')body=o;});
  const i=s.mesh.faces.slice(0,face).reduce((n,f)=>n+3*(f.length-2),0),attr=body?.geometry.getAttribute('color');
  return attr&&([attr.getX(i),attr.getY(i),attr.getZ(i)].every((v,k)=>v===colour[k]))===equal;
 },{face,colour,equal},{timeout:5000});
 const checkpoints=()=>page.evaluate(()=>globalThis.facegroupTestCheckpoints);
 await page.evaluate(()=>{const h=__boxlabObjectHistory,checkpoint=h.checkpointSnapshot;
  globalThis.facegroupTestCheckpoints=0;
  h.checkpointSnapshot=function(...args){globalThis.facegroupTestCheckpoints++;return checkpoint.apply(this,args);};
 });
 assert.equal(await paint.getAttribute('aria-pressed'),'true');
 const before=await renderColour(a.face);
 await penEvent('mousePressed',a);
 await expectColour(a.face,before,false);
 assert.notDeepEqual(await renderColour(a.face),before);
 assert.equal(await page.evaluate(a=>__boxlabBridgeState.mesh.faceGroups[a.face],a),null);
 assert.equal(await checkpoints(),0);
 await penEvent('mouseReleased',a);
 assert.equal(await page.evaluate(a=>__boxlabBridgeState.mesh.faceGroups[a.face],a),'Group 1');
 assert.equal(await checkpoints(),1);
 await page.locator('#facegroupEraseToggle').tap();
 const painted=await renderColour(a.face);
 await penEvent('mousePressed',a);
 await expectColour(a.face,painted,false);
 assert.equal(await page.evaluate(a=>__boxlabBridgeState.mesh.faceGroups[a.face],a),'Group 1');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await penEvent('mouseReleased',a);
 await expectColour(a.face,painted,true);
 assert.equal(await checkpoints(),1);
 await page.evaluate(()=>{const h=__boxlabObjectHistory,checkpoint=h.checkpointSnapshot;
  globalThis.facegroupTestCheckpoints=0;
  h.checkpointSnapshot=function(...args){globalThis.facegroupTestCheckpoints++;return checkpoint.apply(this,args);};
 });
 const state=()=>page.evaluate(()=>({vertices:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),groups:__boxlabBridgeState.mesh.faceGroups.slice(),sceneUndo:globalThis.facegroupTestCheckpoints,meshUndo:__boxlabHistory.undoStack.length,ids:[...__boxlabSelectionBridge.indices()]}));
 const initial=await state();
 await pickButton.tap();assert.equal(await pickButton.getAttribute('aria-pressed'),'true');
 assert.equal(await paint.getAttribute('aria-pressed'),'false');
 await page.touchscreen.tap(b.x,b.y);
 assert.deepEqual(await state(),initial);assert.equal(await pickButton.getAttribute('aria-pressed'),'true');
 await page.touchscreen.tap(a.x,a.y);
 const after=await state(),target=[a.face,hidden].sort((x,y)=>x-y);
 assert.deepEqual({...after,ids:initial.ids},initial);
 assert.deepEqual(after.ids.slice().sort((x,y)=>x-y),target);
 assert.equal(await pickButton.getAttribute('aria-pressed'),'false');
 // The button can be re-armed for Pencil and the ordinary selection still reaches the Gizmo.
 await pickButton.tap();await pen(a);
 assert.deepEqual((await state()).ids.slice().sort((x,y)=>x-y),target);
 await page.waitForFunction(()=>!document.getElementById('totalGizmo').hidden);
 await pickButton.tap();
 const stableSelection=await state(),cameraBefore=await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());
 const point=(await getHits())[0];
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+28,y:point.y+12}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+50,y:point.y+24}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForFunction(before=>__boxlabBridgeState.camera.position.toArray().some((v,i)=>Math.abs(v-before[i])>1e-4),cameraBefore);
 assert.equal(await pickButton.getAttribute('aria-pressed'),'true');assert.deepEqual(await state(),stableSelection);
 await pickButton.tap();
 await page.evaluate(()=>__boxlabFacegroupStroke.stop());
 await page.locator('#facegroupPaintDock .facegroup-dock-header button').tap();
 const findPoints=type=>page.evaluate(type=>{
  const c=document.getElementById('viewport'),r=c.getBoundingClientRect(),points=new Map();
  for(let x=r.left+r.width*.23;x<r.right-r.width*.23;x+=5)for(let y=r.top+r.height*.2;y<r.bottom-r.height*.2;y+=5){
   if(document.elementFromPoint(x,y)!==c)continue;
   const index=type==='vertex'?__boxlabVertexPickAssist.nearestVertexAt(x,y)?.i:__boxlabSelectionBridge.pickHits(type,{clientX:x,clientY:y},{through:false,firstOnly:true})[0]?.index;
   if(Number.isInteger(index)&&!points.has(index))points.set(index,{x,y,index});
  }
  return [...points.values()];
 },type);
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y}]:[]});
 const selected=()=>page.evaluate(()=>[...__boxlabSelectionBridge.indices()]);
 for(const type of ['face','edge','vertex']){
  await page.locator(`#selectionModes [data-mode="${type}"]`).tap();
  await page.evaluate(type=>__boxlabSelectionBridge.set(type,[]),type);
  const points=await findPoints(type);assert(points.length>=3,`${type}: need 3 pick targets`);
  const first=points[0];
  await page.touchscreen.tap(first.x,first.y);
  assert.deepEqual(await selected(),[first.index],`${type}: first contact selects normally`);
  const targets=(await findPoints(type)).filter(p=>p.index!==first.index),second=targets[0],third=targets[1];
  assert(second&&third);
  const snapshot=await state();
  const camera=await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());
  const isPen=type==='edge';
  if(isPen)await penEvent('mousePressed',second);else await touch('touchStart',second);
  await page.waitForFunction(type=>__boxlabPaintSelectDebug.active()?.type===type,type,{timeout:2500}).catch(async e=>{
   throw Error(type+JSON.stringify(await page.evaluate(()=>({status:document.querySelector('#selectionStatus').textContent,selected:__boxlabSelectionBridge.indices(),mode:__boxlabSelectionBridge.mode(),controls:__boxlabBridgeState.controls.enabled,arming:__boxlabTransformArming?.active?.()}))),{cause:e});
  });
  if(isPen)await penEvent('mouseMoved',third);else await touch('touchMove',third);
  await page.waitForFunction(i=>__boxlabSelectionBridge.indices().includes(i),third.index,{timeout:2500});
  if(isPen)await penEvent('mouseReleased',third);else await touch('touchEnd');
  const afterStroke=await state();assert(afterStroke.ids.includes(first.index)&&afterStroke.ids.includes(second.index)&&afterStroke.ids.includes(third.index));
  assert.deepEqual({...afterStroke,ids:snapshot.ids},snapshot);
  assert.deepEqual(await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray()),camera);
  assert.equal(await page.evaluate(()=>__boxlabBridgeState.controls.enabled),true);
 }
 await page.locator('#selectionModes [data-mode="face"]').tap();
 await page.evaluate(()=>__boxlabSelectionBridge.set('face',[]));
 const [one,two,three]=await findPoints('face');
 await page.touchscreen.tap(one.x,one.y);
 await touch('touchStart',two);await page.waitForFunction(()=>__boxlabPaintSelectDebug.active()?.type==='face');
 await touch('touchMove',three);
 await page.waitForFunction(i=>__boxlabSelectionBridge.indices().includes(i),three.index);
 await touch('touchCancel');
 // CDP may acknowledge touchCancel before the application processes pointercancel.
 // Wait for the real gesture owner to finish, then require the exact rollback.
 await page.waitForFunction(()=>!__boxlabPaintSelectDebug.active());
 assert.deepEqual(await selected(),[one.index]);
 assert.deepEqual(errors,[]);
 console.log('Live Facegroup colour, Erase rollback, whole-group tap, and touch/Pencil hold-to-paint in all three modes passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
