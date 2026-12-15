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
 const pen=async p=>{
  await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',buttons:1,clickCount:1,pointerType:'pen',force:.5});
  await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',buttons:0,clickCount:1,pointerType:'pen'});
 };
 assert.equal(await paint.getAttribute('aria-pressed'),'true');
 await pen(a);
 await page.waitForFunction(({a,hidden})=>__boxlabBridgeState.mesh.faceGroups[a.face]==='Group 1'&&__boxlabBridgeState.mesh.faceGroups[hidden]==='Group 1',{a,hidden},{timeout:5000}).catch(async e=>{
  const d=await page.evaluate(()=>({status:document.querySelector('#selectionStatus').textContent,groups:__boxlabBridgeState.mesh.faceGroups,brush:__boxlabFacegroupStroke.group,mode:__boxlabSelectionBridge.mode()}));
  throw Error(JSON.stringify({a,hidden,d}),{cause:e});
 });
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
 assert.deepEqual(errors,[]);
 console.log('Facegroup Select: actual Pencil-painted group, touch/Pencil whole-group selection, ungrouped no-op, drag-to-orbit, and no mesh edits passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
