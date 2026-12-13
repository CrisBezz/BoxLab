import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin,{waitUntil:'commit',timeout:90000});
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.(),null,{timeout:90000});
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const hub=page.locator('#totalGizmo'),opener=hub.getByRole('button',{name:'Activate transform gizmo'}),field=page.getByRole('textbox',{name:'Exact transform value'}),palette=page.locator('#transformFloatInput');
 const cdp=await page.context().newCDPSession(page);
 const show=async()=>{if(await hub.getAttribute('data-hub-state')!=='transform')await opener.tap();};
 const invoke=async selector=>{
   await show();
   const hit=await hub.locator(selector).evaluate(el=>{
     const matrix=el.getScreenCTM();
     for(let j=2;j<38;j++){
       const p=el.getPointAtLength(j/40*el.getTotalLength());
       const {x,y}=new DOMPoint(p.x,p.y).matrixTransform(matrix);
       const node=document.elementFromPoint(x,y);
       if(node===el||node?.__visual===el)return [x,y];
     }
     throw Error('No live hit zone for '+el.outerHTML);
   });
   const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   const [x,y]=hit;
   await touch('touchStart',[{x,y}]);
   await touch('touchMove',[{x:x+24,y:y-14}]);
   await touch('touchEnd',[]);
   await field.waitFor({state:'visible'});
 };
 const snapshot=()=>page.evaluate(()=>({xyz:globalThis.__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),undo:globalThis.__boxlabHistory.undoStack.length}));
 const near=(a,b)=>assert(a.every((row,i)=>row.every((c,j)=>Math.abs(c-b[i][j])<1e-8)));
 for(const [tool,selector,value,expected] of [
   ['Move','.tg-handle.tg-axis.tg-x','(1+.5)*2-.5*2',2],
   ['Rotate','.tg-handle.tg-arc.tg-z','180/2',90],
   ['Scale','.tg-handle.tg-scale-node.tg-x','6/(2+1)',2],
 ]){
   await invoke(selector);
   const b=await snapshot();
   await field.fill('1/0');
   await palette.getByRole('button',{name:'Apply'}).tap();
   assert(await field.isVisible());assert.equal(await field.getAttribute('aria-invalid'),'true');
   assert.match(await page.locator('#selectionStatus').textContent(),/valid calculation/i);
   assert.deepEqual(await snapshot(),b);
   await field.fill(value);
   if(tool==='Rotate')await field.press('Enter');else await palette.getByRole('button',{name:'Apply'}).tap();
   await field.waitFor({state:'hidden'});
   const a=await snapshot();assert.equal(a.undo,b.undo+1,tool+' checkpoints only once');
   const c=[0,1,2].map(j=>b.xyz.reduce((n,p)=>n+p[j],0)/b.xyz.length);
   near(a.xyz,b.xyz.map(([x,y,z])=>tool==='Move'?[x+expected,y,z]:tool==='Scale'?[c[0]+(x-c[0])*expected,y,z]:[c[0]-(y-c[1]),c[1]+(x-c[0]),z]));
   await page.locator('#undoBtn').tap();assert.deepEqual(await snapshot(),b);
 }
 assert.deepEqual(errors,[]);
 console.log('Total Gizmo exact calculations: touch Move/Rotate/Scale palette, Apply/Enter, invalid rebuild unchanged and one Undo passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
