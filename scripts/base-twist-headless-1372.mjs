import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1100,height:800},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabToolSession);
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const launcher=page.locator('#baseTwistLaunch');
 const show=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(e=>e.open))await page.locator('#modifiersDrawer > summary').tap();
  await launcher.scrollIntoViewIfNeeded();
 };
 const read=async()=>page.evaluate(()=>{
  const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh;
  return {id:o.id,verts:m.vertices.map(v=>v.toArray()),faces:m.faces,uv:o.glbPassthrough?.uvCorners||null,undo:__boxlabHistory.undoStack.length,ghost:!!__boxlabBridgeState.scene.getObjectByName('BoxLab twist preview')};
 });
 const near=(x,y)=>assert(Math.abs(x-y)<1e-8,`${x} != ${y}`);
 const open=async()=>{await show();await launcher.tap();await page.locator('#baseTwistApply').waitFor();};
 const before=await read();
 await open();
 assert.deepEqual(await read(),{...before,ghost:true});
 await page.locator('#baseTwistCancel').tap();
 assert.deepEqual(await read(),before);
 await open();
 const slider=page.locator('#baseTwistAngle'),r=await slider.boundingBox();
 await page.touchscreen.tap(r.x+.8*r.width,r.y+r.height/2);
 await page.locator('#baseTwistFeedback').filter({hasText:'add evenly spaced loop cuts'}).waitFor();
 assert(await page.locator('#baseTwistApply').isDisabled());
 assert.deepEqual(await read(),before);
 await page.touchscreen.tap(r.x+.60*r.width,r.y+r.height/2);
 const touched=Number(await slider.inputValue());assert(touched>0&&touched<=30);
 await page.locator('#baseTaperFixRow').tap();
 assert(await page.locator('#baseTaperFixHigh').isChecked());
 const cdp=await page.context().newCDPSession(page);
 for(const [type,t,buttons] of [['mousePressed',.55,1],['mouseMoved',.37,1],['mouseReleased',.37,0]])
  await cdp.send('Input.dispatchMouseEvent',{type,x:r.x+t*r.width,y:r.y+r.height/2,button:type==='mouseMoved'?'none':'left',buttons,pointerType:'pen',clickCount:1,force:.5});
 const amount=Number(await slider.inputValue());
 assert(amount<0&&amount>=-30,`Pencil slider did not reverse the twist: ${amount}`);
 assert.deepEqual(await read(),{...before,ghost:true});
 await page.locator('#baseTwistApply').tap();
 assert.equal(await page.locator('#baseTwistSession').isVisible(),false);
 const after=await read(),low=Math.min(...before.verts.map(v=>v[1])),high=Math.max(...before.verts.map(v=>v[1]));
 assert.deepEqual(after,{...before,verts:after.verts,undo:before.undo+1});
 for(let i=0;i<after.verts.length;i++){
  const [x,y,z]=before.verts[i],v=after.verts[i];
  const theta=amount*Math.PI/180*(high-y)/(high-low);
  near(v[0],x*Math.cos(theta)+z*Math.sin(theta));near(v[1],y);near(v[2],z*Math.cos(theta)-x*Math.sin(theta));
 }
 await page.locator('#undoBtn').tap();assert.deepEqual(await read(),before);
 await page.locator('#redoBtn').tap();assert.deepEqual(await read(),after);
 if(!await page.locator('#fileMenu').evaluate(e=>e.open))await page.locator('#fileMenu > summary').tap();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
 const saved=await fs.readFile(await download.path());
 await page.locator('#projectOpenBasicInput').setInputFiles({name:'Twisted cube.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 assert.deepEqual(await read(),{...after,undo:0});
 // Exercise a factory-created, unpainted UV mesh through the same preview and commit.
 if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
 await page.locator('#outlinerAddBtn').tap();await page.locator('[data-primitive="cube"]').tap();
 await page.locator('[data-add-action="apply"]').tap();
 const uv=await read();assert.ok(uv.uv);
 await open();await page.locator('#baseTaperAxis').selectOption('x');
 await page.locator('#baseTwistApply').tap();
 const deformed=await read();assert.notDeepEqual(deformed.verts,uv.verts);
 assert.deepEqual(deformed.uv,uv.uv);
 await page.locator('#undoBtn').tap();assert.deepEqual(await read(),uv);
 await show();await page.locator('label:has(#subdToggle)').first().tap();
 assert.equal(await launcher.isDisabled(),true);
 assert.match(await page.locator('#baseShearNote').textContent(),/live modifiers/);
 assert.deepEqual(errors,[]);
 console.log('Twist: coarse-span refusal, touch positive and Pencil negative, fixed high end, alternate axis, private preview, Cancel, exact Apply/Undo/Redo, Save/Open, native UVs and SubD refusal passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
