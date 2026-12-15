import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='whole-mesh-refine-1339.boxlab',fixture=await page.request.get(origin+'/tests/fixtures/'+name);assert(fixture.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabBridgeState.mesh.vertices.length===225);
 };
 await open(name,await fixture.body());
 const show=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
 };
 await show();
 const relax=page.locator('#wholeMeshRelax'),smooth=page.locator('#wholeMeshSmooth'),bake=page.locator('#bakeWholeMeshRefine');
 const state=()=>page.evaluate(()=>{
  const {root,mesh}=__boxlabBridgeState,body=root.children.find(o=>o.userData.kind==='body');
  const display=Array.from(body.geometry.attributes.position.array),base=mesh.vertices.map(v=>v.toArray());
  const previewEdges=body.children.filter(o=>o.userData.kind==='boxlab-refinement-preview-edges');
  const lines=previewEdges[0],hits=[];
  lines?.raycast(null,hits);
  const edges=lines?{points:Array.from(lines.geometry.getAttribute('instanceStart').data.array),depthTest:lines.material.depthTest,
   depthWrite:lines.material.depthWrite,pickHits:hits.length,overlays:previewEdges.length}:null;
  return {display,base,edges,verts:body.userData.boxlabRefinedDisplay?.vertices.map(v=>v.toArray())??null,faces:mesh.faces,
   u:__boxlabHistory.undoStack.length,relax:Number(document.querySelector('#wholeMeshRelax').value),smooth:Number(document.querySelector('#wholeMeshSmooth').value)};
 });
 const set=(loc,value)=>loc.evaluate((slider,value)=>{slider.value=String(value);slider.dispatchEvent(new Event('input',{bubbles:true}));},value);
 const afterFrame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const base=await state();
 await relax.tap({position:{x:(await relax.boundingBox()).width*.75,y:5}});await afterFrame();
 const first=await state();
 assert(first.relax>40&&first.relax<95,'touch changed the slider');assert(first.verts.filter((v,i)=>v.some((x,a)=>x!==base.base[i][a])).length>128);
 assert.deepEqual(first.base,base.base);assert.equal(first.u,base.u);
 assert.equal(base.edges,null);
 assert(first.edges?.depthTest&&!first.edges.depthWrite);assert.equal(first.edges?.pickHits,0);
 assert.equal(first.edges?.overlays,1);assert.equal(first.edges?.points.length,420*6);
 const edgeKeys=(positions,indexed)=>positions.map(pair=>pair.map(i=>indexed[i].map(Math.fround).join(',')).sort().join('|'));
 const sides=first.faces.flatMap(face=>face.map((a,i)=>[a,face[(i+1)%face.length]]));
 const actual=new Set();for(let i=0;i<first.edges.points.length;i+=6){
  actual.add([first.edges.points.slice(i,i+3).join(','),first.edges.points.slice(i+3,i+6).join(',')].sort().join('|'));
 }
 assert.deepEqual(actual,new Set(edgeKeys(sides,first.verts)),'lines use evaluated polygon edges only, never the source cage or GPU triangulation');
 const cage=page.locator('label:has(#cageToggle)');await cage.tap();assert.deepEqual((await state()).edges,first.edges);
 const visiblePixels=await page.evaluate(()=>{
  const {renderer,scene,camera,root}=__boxlabBridgeState,gl=renderer.getContext();
  const lines=root.children.find(o=>o.userData.kind==='body').children.find(o=>o.userData.kind==='boxlab-refinement-preview-edges');
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const screenshot=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;};
  const withLines=screenshot();lines.visible=false;
  try{const withoutLines=screenshot();let difference=0;for(let i=0;i<withLines.length;i+=4){if(Math.abs(withLines[i]-withoutLines[i])>14)difference++;}return difference;}
  finally{lines.visible=true;}
 });
 assert(visiblePixels>30,'evaluated edges are visible on the canvas with Show Cage off');
 await cage.tap();
 const amountButton=name=>page.getByRole('button',{name,exact:true});
 await amountButton('Add one Relax pass').tap();await afterFrame();
 let stepped=await state();assert.equal(stepped.relax,first.relax+100);assert.equal(stepped.smooth,0);
 assert.deepEqual(stepped.base,base.base);assert.equal(stepped.u,base.u);
 assert.notDeepEqual(stepped.verts,first.verts);
 await amountButton('Remove one Relax pass').tap();await afterFrame();assert.deepEqual(await state(),first);
 await amountButton('Add one Smooth pass').tap();await afterFrame();
 assert.equal((await state()).smooth,100);
 await amountButton('Reset Relax').tap();await afterFrame();
 assert.equal((await state()).relax,0);assert.equal((await state()).smooth,100);
 await amountButton('Reset Smooth').tap();await afterFrame();assert.deepEqual(await state(),base);
 await set(relax,first.relax);await afterFrame();assert.deepEqual(await state(),first);
 await set(smooth,80);await afterFrame();
 let preview=await state();
 assert(preview.verts[112][2]<first.verts[112][2]);assert.deepEqual(preview.base,base.base);
 assert.notDeepEqual(preview.edges.points,first.edges.points,'edges follow live Smooth');
 // Relative scrub starts from the existing amount, not where contact began.
 // Test both input devices, multiple strokes, backing off, and cancellation.
 const cdp=await page.context().newCDPSession(page);
 const scrub=async(input,{back=false,pen=false,cancel=false}={})=>{
  await input.scrollIntoViewIfNeeded();
  const b=await input.boundingBox(),y=b.y+b.height/2,x=b.x+b.width*.15,last=b.x+b.width*.89;
  const start=back?last:x,end=back?x:last;
  if(pen){
   const button={button:'left',buttons:1,pointerType:'pen',force:.5};
   await cdp.send('Input.dispatchMouseEvent',{...button,type:'mousePressed',x:start,y,clickCount:1});
   await cdp.send('Input.dispatchMouseEvent',{...button,type:'mouseMoved',x:end,y});
   await cdp.send('Input.dispatchMouseEvent',{...button,buttons:0,type:'mouseReleased',x:end,y,clickCount:1});
  }else{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:end,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
  }
  await afterFrame();
 };
 await scrub(relax);const moreRelax=await state();
 assert(moreRelax.relax>100);assert.notDeepEqual(moreRelax.verts,preview.verts);
 await scrub(smooth,{pen:true});const moreBoth=await state();
 assert(moreBoth.smooth>100);assert.notDeepEqual(moreBoth.verts,moreRelax.verts);
 await scrub(smooth,{pen:true});
 const evenMore=await state();assert(evenMore.smooth>200);
 await scrub(smooth,{back:true});const reduced=await state();
 assert.equal(reduced.smooth,moreBoth.smooth,'finger drag decreases the Pencil-set amount without jumping');
 assert.deepEqual(reduced,moreBoth);
 await scrub(relax,{cancel:true});assert.deepEqual(await state(),moreBoth);
 preview=moreBoth;
 assert.deepEqual(preview.base,base.base);assert.equal(preview.u,base.u);
 const save=async()=>{
  if(!await page.locator('#projectSaveBasicBtn').isVisible())await page.locator('#fileMenu > summary').tap();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);
  const bytes=await fs.readFile(await download.path());
  if(await page.locator('#fileMenu').evaluate(node=>node.open))await page.locator('#fileMenu > summary').tap();
  return bytes;
 };
 const saved=await save(),d=JSON.parse(saved);assert.equal(d.objects[0].settings.meshSmooth,preview.smooth);assert.equal(d.objects[0].settings.meshRelax,preview.relax);assert.deepEqual(d.objects[0].mesh.vertices,base.base);
 d.objects[0].name='Reopened live refinement';
 await open('Refine saved.boxlab',Buffer.from(JSON.stringify(d)));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().name==='Reopened live refinement');await show();
 assert.deepEqual(await state(),preview);
 // Before Bake, the evaluated SubD result must match the result after baking
 // just the two whole-mesh modifiers. The separate SubD switch stays on.
 await page.locator('label:has(#subdToggle)').tap();await afterFrame();
 const withSubD=await state();assert(withSubD.display.length>preview.display.length);
 assert.equal(await page.locator('#modifierStackStages').textContent(),`Relax ${preview.relax}% → Smooth ${preview.smooth}% → Subdivision L1`);
 assert(withSubD.edges?.points.length>preview.edges.points.length,'lines follow evaluated SubD with refinement active');
 await bake.tap();
 const baked=await state();assert.equal(baked.u,preview.u+1);assert.equal(baked.relax,0);assert.equal(baked.smooth,0);
 assert.deepEqual(baked.base,preview.verts);assert.deepEqual(baked.faces,base.faces);
 assert.deepEqual(baked.display,withSubD.display);assert(await page.locator('#subdToggle').isChecked());
 assert.equal(baked.edges,null,'Bake removes only the temporary refinement lines');
 await page.locator('#undoBtn').tap();assert.deepEqual(await state(),withSubD);
 await page.locator('#redoBtn').tap();assert.deepEqual(await state(),baked);
 const after=JSON.parse(await save());assert.deepEqual(after.objects[0].mesh.vertices,baked.base);
 assert(!after.objects[0].settings.meshRelax&&!after.objects[0].settings.meshSmooth);
 const second=structuredClone(d.objects[0]);second.id=2;second.name='Next object with a live refinement neighbour';
 second.settings={mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true};second.mesh.vertices.forEach(v=>{v[0]+=3;});
 d.objects.push(second);d.activeId=2;d.selected=[2];
 await open('Inactive-Refine.boxlab',Buffer.from(JSON.stringify(d)));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject().name==='Next object with a live refinement neighbour');
 assert.equal((await state()).edges,null);
 const inactive=await page.evaluate(()=>{
  const layer=__boxlabBridgeState.scene.children.find(o=>o.userData.boxlabInactiveLayer);
  const body=layer.children.find(o=>o.userData.objectId===1);
  return Array.from(body.children.find(o=>o.userData.kind==='boxlab-refinement-preview-edges').geometry.getAttribute('instanceStart').data.array);
 });
 assert.deepEqual(inactive,preview.edges.points,'inactive modifier edges match the previously active evaluated mesh');
 console.log('Whole Mesh edges: live touch slider, exact native polygon edges, pixels with Show Cage off, zero/Bake removal, Undo and inactive display PASS');
 assert.deepEqual(errors,[]);
 console.log('Whole Mesh Relax/Smooth: loaded 225-vertex project, live 100%+ Touch/Pencil passes, exact zero/restore, native Save/Open, combined SubD preview/Bake parity, one Undo/Redo PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
