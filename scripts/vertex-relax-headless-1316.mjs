import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 await page.evaluate(()=>document.querySelector('#selectionModes button[data-mode="vertex"]').click());
 await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge.mode()==='vertex');
 const selected=[0,5,10];
 await page.evaluate(ids=>{
  const m=globalThis.__boxlabBridgeState.mesh,Vector=m.vertices[0].constructor;
  m.vertices=Array.from({length:16},(_,i)=>new Vector((i%4)-1.5,Math.floor(i/4)-1.5,0));
  m.vertices[5].x+=.32;m.vertices[5].y-=.18;m.vertices[10].x-=.20;m.vertices[10].y+=.16;
  m.faces=Array.from({length:9},(_,i)=>{const a=i%3+4*Math.floor(i/3);return[a,a+1,a+5,a+4];});
  m.creases=new Map();m.faceGroups=m.faces.map(()=>null);
  if(!globalThis.__boxlabSelectionBridge.set('vertex',ids))throw Error('Vertex mode not active');
  document.querySelector('#cageToggle').dispatchEvent(new Event('change',{bubbles:true}));
 },selected);
 const snap=()=>page.evaluate(()=>{const m=globalThis.__boxlabBridgeState.mesh;return {xyz:m.vertices.map(v=>v.toArray()),faces:m.faces,ids:globalThis.__boxlabSelectionBridge.indices(),undo:globalThis.__boxlabHistory.undoStack.length};});
 const before=await snap();assert.deepEqual(before.ids,selected);
 const relax=page.locator('#totalGizmo [data-tool-target="#vertexRelaxBtn"]');
 const open=()=>page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));globalThis.__boxlabTotalGizmo.setHubState('tools');});
 const panel=page.locator('#vertexToolViewportSession[data-tool="Relax"]');
 const strength=panel.getByRole('slider',{name:'Relax Strength'});
 const apply=panel.getByRole('button',{name:'Apply Relax'});
 const ghost=()=>page.evaluate(()=>{
  const group=globalThis.__boxlabBridgeState.scene.getObjectByName('BoxLab Vertex Relax Preview');
  if(!group)return null;
  return Array.from(group.children[0].geometry.getAttribute('position').array);
 });
 async function setStrength(n){
  await strength.fill(String(n));
  await panel.locator('.vts-strength-out').getByText(n+'%',{exact:true}).waitFor();
 }
 await open();await relax.tap();await strength.waitFor();
 assert.equal(await strength.inputValue(),'50');
 const half=await ghost();assert(half?.length,'default strength shows blue geometry');
 assert.deepEqual(await snap(),before,'starting preview cannot mutate source');
 const rangeBox=await strength.boundingBox();
 await strength.tap({position:{x:rangeBox.width*.78,y:rangeBox.height/2}});
 const touched=Number(await strength.inputValue());assert(touched>50,'touch sets a higher slider value');
 await panel.locator('.vts-strength-out').getByText(touched+'%',{exact:true}).waitFor();
 assert.notDeepEqual(await ghost(),half);assert.deepEqual(await snap(),before);
 await setStrength(100);const full=await ghost();assert(full?.length);assert.notDeepEqual(full,half);
 await setStrength(0);assert.equal(await ghost(),null);assert(await apply.isDisabled());
 await setStrength(50);assert.deepEqual(await ghost(),half,'scrubbing returns to the exact preview');
 await panel.getByRole('button',{name:'Cancel'}).tap();await panel.waitFor({state:'hidden'});
 assert.equal(await ghost(),null);assert.deepEqual(await snap(),before);
 await open();await relax.tap();await apply.tap();await panel.waitFor({state:'hidden'});
 const after=await snap();assert.equal(await ghost(),null);
 assert.notDeepEqual(after.xyz,before.xyz);assert.deepEqual(after.faces,before.faces);
 assert.deepEqual(after.ids,selected);assert.equal(after.undo,before.undo+1);
 assert.deepEqual(after.xyz.flatMap((p,i)=>p.some((x,k)=>x!==before.xyz[i][k])?[i]:[]),[5,10]);
 for(const i of [5,10])assert(half.some((_,k)=>k%3===0&&after.xyz[i].every((v,j)=>Math.abs(v-half[k+j])<1e-6)),'preview and committed vertices agree');
 await page.locator('#undoBtn').tap();assert.deepEqual((await snap()).xyz,before.xyz);
 await page.locator('#redoBtn').tap();assert.deepEqual((await snap()).xyz,after.xyz);
 await page.evaluate(()=>globalThis.__boxlabSelectionBridge.set('vertex',[0]));
 await open();await relax.tap();await strength.waitFor();const rim=await snap();
 assert(await apply.isDisabled());assert.equal(await ghost(),null);assert.deepEqual(await snap(),rim);
 await panel.getByRole('button',{name:'Cancel'}).tap();
 await page.evaluate(()=>globalThis.__boxlabSelectionBridge.set('vertex',[5]));
 await open();await relax.tap();await strength.waitFor();
 await page.evaluate(()=>globalThis.__boxlabSelectionBridge.set('vertex',[10]));
 await panel.waitFor({state:'hidden'});assert.equal(await ghost(),null);
 assert.deepEqual((await snap()).xyz,after.xyz);
 assert.deepEqual(errors,[]);
 console.log('Vertex Relax strength, non-destructive preview, 0%, Cancel, Apply/Undo/Redo and stale selection: PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
