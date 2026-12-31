import {readNomadProject} from '../src/nomad-export-core.js';
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))errors.push(msg.text());});page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 page.on('dialog',d=>d.accept());
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject();return {paint:o.vertexPaint??null,positions:JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray())),undo:__boxlabHistory.undoStack.length};});
 await page.locator('#vertexPaintBtn').tap();await page.locator('#vertexPaintFill').tap();const painted=await snap();assert(painted.paint);await page.locator('#vertexPaintDone').tap();
 const cdp=await page.context().newCDPSession(page);
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'}),field=page.getByRole('textbox',{name:'Exact transform value'}),gizmoPalette=page.locator('#transformFloatInput');
 const invoke=async(selector)=>{
  if(await hub.getAttribute('data-hub-state')!=='transform'){
   const p=await opener.evaluate(el=>{const r=el.getBoundingClientRect(),selected=__boxlabSelectionBridge.indices();for(let y=r.top+4;y<r.bottom-3;y+=3)for(let x=r.left+4;x<r.right-3;x+=3){if(!el.contains(document.elementFromPoint(x,y)))continue;const hit=__boxlabVertexPickAssist.nearestVertexAt(x,y);if(__boxlabSelectionBridge.mode()!=='vertex'||!hit||hit.d>12||selected.includes(hit.i))return{x,y};}return{x:r.x+r.width/2,y:r.y+r.height/2};});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await page.waitForFunction(()=>document.querySelector('#totalGizmo').dataset.hubState==='transform');await page.waitForTimeout(200);
  const hit=await hub.locator(selector).evaluate(el=>{const matrix=el.getScreenCTM();for(let j=2;j<38;j++){const p=el.getPointAtLength(j/40*el.getTotalLength()),{x,y}=new DOMPoint(p.x,p.y).matrixTransform(matrix),node=document.elementFromPoint(x,y);if(node===el||node?.__visual===el)return{x,y};}throw Error('No live hit zone for '+el.outerHTML);});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[hit]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await field.waitFor({state:'visible'});
 };
 const exact=async(selector,value)=>{await invoke(selector);await field.fill(value);await gizmoPalette.getByRole('button',{name:'Apply'}).tap();await field.waitFor({state:'hidden'});};

 for(const mode of ['vertex','edge','face']){
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();await page.waitForFunction(m=>__boxlabSelectionBridge.mode()===m,mode);await page.waitForTimeout(300);
  await page.evaluate(m=>__boxlabSelectionBridge.set(m,[0]),mode);await page.waitForTimeout(250);
  console.log('selection',mode,await page.evaluate(()=>({i:__boxlabSelectionBridge.indices(),state:__boxlabTotalGizmo.hubState(),visible:__boxlabTotalGizmo.visible()})));
  const before=await snap();await exact('.tg-handle.tg-axis.tg-y','0.125');const after=await snap();assert.notEqual(before.positions,after.positions);assert.deepEqual(after.paint,painted.paint);console.log('exact touch component PASS',mode);
  await page.locator('#undoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,before.positions);
 }
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const originalId=await page.evaluate(()=>__boxlabObjectManager.activeId),copyBefore=await snap();
 await page.evaluate(()=>document.querySelector('#outlinerDuplicateBtn').click());
 await page.waitForFunction(id=>__boxlabObjectManager.activeId!==id,originalId);
 assert.equal(await page.evaluate(()=>__boxlabObjectManager.objects.length),2);
 assert.deepEqual((await snap()).paint,copyBefore.paint);
 const cloneId=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await exact('.tg-handle.tg-axis.tg-x','0.25');
 assert.notEqual((await snap()).positions,copyBefore.positions);assert.deepEqual((await snap()).paint,copyBefore.paint);
 assert.equal(await page.evaluate(id=>JSON.stringify(__boxlabObjectManager.objects.find(o=>o.id===id).mesh.vertices.map(v=>v.toArray())),originalId),copyBefore.positions);
 await page.evaluate(()=>document.querySelector('#outlinerDeleteBtn').click());
 await page.waitForFunction(id=>!__boxlabObjectManager.objects.some(o=>o.id===id),cloneId);
 assert.equal(await page.evaluate(()=>__boxlabObjectManager.objects.length),1);
 assert.deepEqual((await snap()).paint,copyBefore.paint);assert.equal((await snap()).positions,copyBefore.positions);
 console.log('Simple cube component touch and duplicate/delete PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
