import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
import {fixture} from '../tests/helpers/refine-dense-fixture.mjs';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const origin='http://127.0.0.1:'+server.address().port;
 const original=fixture(48),sample=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/whole-mesh-refine-1339.boxlab'),'utf8'));
 Object.assign(sample.objects[0],{name:'Dense curved edge panel',mesh:{vertices:original.vertices.map(v=>v.toArray()),faces:original.faces,creases:[...original.creases],faceGroups:original.faceGroups,looseEdges:[],looseVertices:[]}});
 const bytes=Buffer.from(JSON.stringify(sample));
 // Optional local performance comparison; the exact frozen 1499 component and
 // center functions are substituted solely in the comparator page. Normal
 // regression uses the actual candidate shell and unchanged native event owners.
 let baselineSource=null;
 if(process.argv.includes('--compare')){
  const source=await fs.readFile(path.join(root,'src/total-gizmo.js'),'utf8'),baseline=await fs.readFile(path.join(root,'tests/fixtures/performance/gizmo-component-1499.js'),'utf8');
  const a=source.indexOf('// One presentation-only record.'),b=source.indexOf('function selectionKey(',a);
  baselineSource=source.slice(0,a)+baseline.slice(0,baseline.indexOf('function centerOf('))+source.slice(b);
  const c=baselineSource.indexOf('function centerOf('),d=baselineSource.indexOf('function screenPoint(',c);
  baselineSource=baselineSource.slice(0,c)+baseline.slice(baseline.indexOf('function centerOf('))+baselineSource.slice(d);
  baselineSource=baselineSource.replace("let frameComponentIndices=mesh&&mode!=='object'?componentVertexIndices(mesh,mode):null;\n  if(!frameComponentIndices)gizmoEdgeSelectionMemo=null;\n  const hasSelection=mesh&&selectionAvailable(mesh,mode,frameComponentIndices);","const hasSelection=mesh&&selectionAvailable(mesh,mode);").replace('frameComponentIndices=null; // a session transition may synchronously change selection','').replace(';frameComponentIndices=null;}',';}').replace('centerOf(mesh,mode,frameComponentIndices)','centerOf(mesh,mode)').replace('gizmoEdgeSelectionMemo=null;root.hidden=true;hideFloatInput();return;','root.hidden=true;hideFloatInput();return;');
  assert(!baselineSource.includes('gizmoEdgeSelectionMemo'));
 }
 for(const prior of baselineSource?[true,false]:[false]){
  const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];
  if(prior)await page.route('**/src/total-gizmo.js?*',route=>route.fulfill({status:200,contentType:'text/javascript',body:baselineSource}));
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});page.on('dialog',d=>d.accept());page.setDefaultTimeout(90000);
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabPerformance);
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Dense Edge Frame.boxlab',mimeType:'application/octet-stream',buffer:bytes});
  await page.waitForFunction(n=>__boxlabBridgeState.mesh.faces.length===n,original.faces.length);
  await page.locator('#selectionModes [data-mode="edge"]').tap();await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='edge');
  const cdp=await page.context().newCDPSession(page),hub=page.locator('#totalGizmo'),field=page.getByRole('textbox',{name:'Exact transform value'});
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const snapshot=()=>page.evaluate(()=>({v:__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()),f:__boxlabBridgeState.mesh.faces,ids:__boxlabSelectionBridge.indices(),undo:__boxlabHistory.undoStack.length}));
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const projected=await page.evaluate(()=>{
   const s=__boxlabBridgeState,m=s.mesh,r=document.querySelector('#viewport').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   s.camera.updateMatrixWorld(true);
   const points=m.edges().map((e,i)=>{const p=m.vertices[e.a].clone().add(m.vertices[e.b]).multiplyScalar(.5).project(s.camera);const x=r.left+(p.x*.5+.5)*r.width,y=r.top+(-p.y*.5+.5)*r.height;return{x,y,i,d:Math.hypot(x-cx,y-cy)};}).sort((a,b)=>a.d-b.d);
   for(const p of points){if(document.elementFromPoint(p.x,p.y)!==document.querySelector('#viewport'))continue;const hit=__boxlabSelectionBridge.pick('edge',{clientX:p.x,clientY:p.y});if(hit)return {...p,hit:hit.index};}
  });assert(projected);
  for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await cdp.send('Input.dispatchMouseEvent',{type,x:projected.x,y:projected.y,button:'left',buttons,clickCount:1,pointerType:'pen'});
  await page.waitForFunction(()=>__boxlabSelectionBridge.indices().length===1);
  const base=await snapshot();assert.equal(base.ids[0],projected.hit);
  const getAnchor=()=>page.evaluate(()=>{
   const s=__boxlabBridgeState,m=s.mesh,ids=__boxlabSelectionBridge.indices(),edges=m.edges(),vertices=[...new Set(ids.flatMap(i=>[edges[i].a,edges[i].b]))],center=m.vertices[vertices[0]].clone().set(0,0,0);
   vertices.forEach(i=>center.add(m.vertices[i]));center.multiplyScalar(1/vertices.length);
   s.camera.updateMatrixWorld(true);const p=center.project(s.camera),c=document.querySelector('#viewport').getBoundingClientRect(),w=document.querySelector('#viewportWrap').getBoundingClientRect(),h=document.querySelector('#totalGizmo');
   return {actual:[parseFloat(h.style.left),parseFloat(h.style.top)],expected:[c.left-w.left+(p.x*.5+.5)*c.width,c.top-w.top+(-p.y*.5+.5)*c.height],visible:!h.hidden};
  });
  const assertAnchor=async()=>{await frame();const a=await getAnchor();assert(a.visible);assert(a.actual.every((v,i)=>Math.abs(v-a.expected[i])<.1),JSON.stringify(a));};
  await assertAnchor();
  await page.evaluate(()=>__boxlabPerformance.setEnabled(true));await page.waitForFunction(()=>__boxlabPerformance.snapshot().callbacks.gizmo?.samples>=25);
  const timing=await page.evaluate(()=>{const t=__boxlabPerformance.snapshot().callbacks.gizmo;__boxlabPerformance.setEnabled(false);return t;});
  console.log(JSON.stringify({runtime:prior?'frozen1499':'actual',faces:base.f.length,gizmoCallback:timing}));
  if(prior){await page.close();continue;}
  const cameraBefore=await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());
  const orbit=await page.evaluate(()=>{const el=document.querySelector('#viewport'),r=el.getBoundingClientRect();for(let y=r.top+120;y<r.bottom-120;y+=50)for(let x=r.right-150;x>r.left+100;x-=50){if(document.elementFromPoint(x,y)===el&&!__boxlabSelectionBridge.pick('object',{clientX:x,clientY:y}))return{x,y};}return null;});assert(orbit);
  // Queue contact/moves/end promptly. Waiting for each CDP acknowledgement on
  // software-rendered dense scenes can turn the test input into a long hold.
  await Promise.all([touch('touchStart',[orbit]),touch('touchMove',[{x:orbit.x-35,y:orbit.y+45}]),touch('touchMove',[{x:orbit.x-70,y:orbit.y+65}]),touch('touchEnd',[])]);
  await page.waitForFunction(prev=>__boxlabBridgeState.camera.position.toArray().some((v,i)=>Math.abs(v-prev[i])>.001),cameraBefore);
  const orbited=await snapshot();assert.deepEqual(orbited.ids,base.ids);assert.equal(orbited.undo,base.undo);assert.deepEqual(orbited.v,base.v);assert.deepEqual(orbited.f,base.f);await assertAnchor();console.log('Dense finger orbit retains exact selection and live anchor');
  await hub.getByRole('button',{name:'Activate transform gizmo'}).tap();await page.waitForFunction(()=>document.querySelector('#totalGizmo').dataset.hubState==='transform');
  const hit=await hub.locator('.tg-handle.tg-axis.tg-x').evaluate(el=>{const matrix=el.getScreenCTM();for(let j=2;j<38;j++){const p=el.getPointAtLength(j/40*el.getTotalLength()),{x,y}=new DOMPoint(p.x,p.y).matrixTransform(matrix),node=document.elementFromPoint(x,y);if(node===el||node?.__visual===el)return{x,y};}throw Error('No exact-axis hit');});
  await touch('touchStart',[hit]);await touch('touchEnd',[]);await field.waitFor({state:'visible'});await field.fill('0.125');await field.press('Enter');await field.waitFor({state:'hidden'});
  const moved=await snapshot(),selectedVertices=await page.evaluate(()=>{const e=__boxlabBridgeState.mesh.edges()[__boxlabSelectionBridge.indices()[0]];return[e.a,e.b];});
  assert.deepEqual(moved.f,base.f);assert.deepEqual(moved.ids,base.ids);assert.equal(moved.undo,base.undo+1);
  moved.v.forEach((v,i)=>v.forEach((x,j)=>assert(Math.abs(x-base.v[i][j]-(j===0&&selectedVertices.includes(i)?.125:0))<1e-8)));
  await assertAnchor();console.log('Dense exact axis move retains anchor and changes only selected endpoints');
  await page.locator('#undoBtn').tap();await page.waitForFunction(b=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===b,JSON.stringify(base.v));
  assert.deepEqual((await snapshot()).f,base.f);
  await page.locator('#redoBtn').tap();await page.waitForFunction(b=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===b,JSON.stringify(moved.v));
  assert.deepEqual((await snapshot()).f,base.f);
  // Existing mesh-history owner may clear the post-undo edge selection; exercise
  // fresh selection to prove the new mesh's ordered topology is used.
  await page.evaluate(ids=>__boxlabSelectionBridge.set('edge',ids),base.ids);await assertAnchor();
  assert.deepEqual(errors,[]);console.log('Dense 2,304-quad File open, real Pencil edge tap, exact live anchor after finger orbit and move, one Undo / Redo PASS');await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
