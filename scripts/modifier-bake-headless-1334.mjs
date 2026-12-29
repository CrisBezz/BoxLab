import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const sampleName='modifier-bake-1334.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+sampleName);assert(sample.ok());
 let confirmReset=false,resetDialogs=0,mirrorDialogs=0;
 page.on('dialog',d=>{
  if(d.message().startsWith('Keep native UVs when baking Mirror?')){mirrorDialogs++;return d.dismiss();}
  if(d.message().startsWith('Remove all UVs and paint')){
   resetDialogs++;return confirmReset?d.accept():d.dismiss();
  }
  return d.accept();
 });
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab'));
 };
 await open(sampleName,await sample.body());
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='object');
 const bake=page.locator('#bakeModifiersBtn');
 const showModifiers=async()=>{
  if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
  await bake.waitFor({state:'visible'});
 };
 await showModifiers();
 const mirror=page.locator('label:has(input[data-mirror-axis="x"])'),subd=page.locator('label:has(#subdToggle)');
 const snap=()=>page.evaluate(()=>{
  const controls=globalThis.__boxlabObjectManager,s=__boxlabBridgeState,m=s.mesh;
  const body=s.root.children.find(o=>o.userData.kind==='body');
  return {faces:m.faces,verts:m.vertices.map(v=>v.toArray()),groups:m.faceGroups,
   display:Array.from(body.geometry.getAttribute('position').array),
   mirror:document.querySelector('[data-mirror-axis="x"]').checked,subd:document.querySelector('#subdToggle').checked,
   undo:__boxlabHistory.undoStack.length,active:controls.activeId};
 });
 assert(await bake.isVisible());assert(await bake.isDisabled());
 const base=await snap();assert.equal(base.faces.length,5);
 for(const [label,mirrorOn,subdOn,expected] of [['Bake Mirror',true,false,10],['Bake Subdivision',false,true,20],['Bake SubD + Mirror',true,true,40]]){
  if(mirrorOn)await mirror.tap();
  if(subdOn)await subd.tap();
  assert.equal(await bake.textContent(),label);assert.equal(await bake.isEnabled(),true);
  const preview=await snap();assert.equal(preview.faces.length,5);assert.equal(preview.mirror,mirrorOn);assert.equal(preview.subd,subdOn);
  assert(preview.display.length>base.display.length);
  await bake.tap();
  const baked=await snap();
  assert.equal(baked.faces.length,expected);assert.equal(baked.mirror,false);assert.equal(baked.subd,false);
  assert.equal(baked.active,base.active);assert.equal(baked.undo,preview.undo+1);
  assert.deepEqual(baked.display,preview.display,'Bake must materialize the same evaluated preview');
  assert(baked.groups.includes('Bake proof'));assert(await bake.isDisabled());
  await page.locator('#undoBtn').tap();
  assert.deepEqual(await snap(),preview,'one Undo restores the editable cage and the modifier combination');
  await page.locator('#redoBtn').tap();
  assert.deepEqual(await snap(),baked);
  if(expected!==40){
   await page.locator('#undoBtn').tap();
   await showModifiers();
   if(mirrorOn)await mirror.tap();
   if(subdOn)await subd.tap();
   assert.equal((await snap()).faces.length,5);
  }
 }
 const final=await snap();
 const saved=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js?v=0.36.18.1229');
  return encodeBoxlabScene(__boxlabObjectHistory.capture());
 });
 await open('Baked-as-editable.boxlab',Buffer.from(JSON.stringify(saved)));
 assert.deepEqual(await snap(),{...final,undo:0});
 // Reproduce the reported state from a real linked project: both switches
 // set, but one of the ordinary component modes is still active.
 for(const mode of ['face','edge','vertex']){
  const componentFile=JSON.parse(await sample.text());
  const object=componentFile.objects[0];
  object.name='Both active in '+mode;object.settings.mirror.x=true;object.settings.subd=true;
  await open('Existing-stack-'+mode+'.boxlab',Buffer.from(JSON.stringify(componentFile)));
  await page.waitForFunction(name=>__boxlabObjectManager.activeObject()?.name===name,object.name);
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  await page.waitForFunction(mode=>__boxlabSelectionBridge.mode()===mode,mode);
  await page.evaluate(mode=>__boxlabSelectionBridge.set(mode,[0]),mode);
  assert.deepEqual(await page.evaluate(()=>__boxlabSelectionBridge.indices()),[0]);
  // The non-Focus drawer exposes Modifiers without switching to Object.
  if(await page.locator('#focusViewBtn').getAttribute('aria-pressed')==='true')await page.locator('#focusViewBtn').tap();
  if(!await page.locator('#modifiersDrawer').evaluate(x=>x.open))await page.locator('#modifiersDrawer > summary').tap();
  await bake.waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>__boxlabSelectionBridge.mode()),mode);
  await page.waitForFunction(()=>document.querySelector('#bakeModifiersBtn').getAttribute('aria-disabled')==='false');
  assert.equal(await bake.textContent(),'Bake SubD + Mirror');
  const preview=await snap();assert.equal(preview.faces.length,5);
  await bake.tap();const baked=await snap();
  assert.equal(baked.faces.length,40);
  assert.deepEqual(baked.display,preview.display);
  assert.equal(baked.undo,preview.undo+1);
  assert.equal(await page.evaluate(()=>__boxlabSelectionBridge.mode()),mode);
  assert.deepEqual(await page.evaluate(()=>__boxlabSelectionBridge.indices()),[]);
  await page.locator('#undoBtn').tap();
  assert.deepEqual(await snap(),preview);
 }
 // Reopen a marked-crease variant with Mirror active: native Mirror drops crease
 // metadata, so the shortcut must refuse instead of silently stripping it.
 await page.locator('#selectionModes [data-mode="object"]').tap();
 if(await page.locator('#focusViewBtn').getAttribute('aria-pressed')==='false')await page.locator('#focusViewBtn').tap();
 const protectedFile=JSON.parse(await sample.text());
 protectedFile.objects[0].name='Mirror crease refusal sample';
 protectedFile.objects[0].settings.mirror.x=true;
 const face=protectedFile.objects[0].mesh.faces[0],a=Math.min(face[0],face[1]),b=Math.max(face[0],face[1]);
 protectedFile.objects[0].mesh.creases=[[`${a}:${b}`,1]];
 await open('Mirror-crease-guard.boxlab',Buffer.from(JSON.stringify(protectedFile)));
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Mirror crease refusal sample'&&__boxlabBridgeState.mesh.creases.size===1);
 await showModifiers();
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersBtn').getAttribute('aria-disabled')==='true');
 assert.match(await page.locator('#bakeModifiersHint').textContent(),/cannot retain marked creases/);
 const blocked=await snap(),point=await bake.boundingBox();assert(point);
 await page.touchscreen.tap(point.x+point.width/2,point.y+point.height/2);
 assert.deepEqual(await snap(),blocked);
 assert.match(await page.locator('#selectionStatus').textContent(),/cannot retain marked creases/);
 const paintedName='modifier-bake-painted-1336.boxlab',painted=await page.request.get(origin+'/tests/fixtures/'+paintedName);assert(painted.ok());
 await open(paintedName,await painted.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Painted half-box');
 await showModifiers();
 const remove=page.locator('#bakeRemoveUVPaintBtn');
 const resources=()=>page.evaluate(()=>{
  const o=__boxlabObjectManager.activeObject();
  return {uv:o.glbPassthrough?.uvCorners??null,pixel:o.colourPaint?.pixels?.[0]??null};
 });
 // Native project with resources still exposes Remove before a modifier is on.
 await mirror.tap();await subd.tap();
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersHint').textContent.includes('Turn on Mirror'));
 assert(await remove.isVisible());assert(await remove.isEnabled());
 await mirror.tap();await subd.tap();
 const original=await snap(),originalData=await resources();
 assert.equal(originalData.pixel,218);assert(originalData.uv?.length);
 // Valid native paint can now be retained on shared projected UVs. Cancel
 // that bake explicitly, then continue testing the separate destructive reset.
 assert(await bake.isEnabled());assert(await remove.isEnabled());
 const beforeMirrorDialogs=mirrorDialogs;await bake.tap();assert.equal(mirrorDialogs,beforeMirrorDialogs+1);
 assert.deepEqual(await resources(),originalData);assert.deepEqual(await snap(),original);assert.equal(resetDialogs,0);
 await remove.tap();
 assert.equal(resetDialogs,1);assert.deepEqual(await resources(),originalData);assert.deepEqual(await snap(),original);
 confirmReset=true;
 await remove.tap();
 const cleared=await snap();
 assert.equal(cleared.undo,original.undo+1);
 assert.deepEqual(cleared,{...original,undo:original.undo+1},'geometry and switches stay intact');
 assert.deepEqual(await resources(),{uv:null,pixel:null});
 assert(await bake.isEnabled());assert(await remove.isHidden());
 await bake.tap();
 assert.equal((await snap()).faces.length,40);
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),cleared);
 assert.deepEqual(await resources(),{uv:null,pixel:null});
 await page.locator('#undoBtn').tap();assert.deepEqual(await snap(),original);
 assert.deepEqual(await resources(),originalData);

 // This project reproduced the missing control on .1347: the UVs have GLB provenance.
 const importedName='modifier-bake-imported-1348.boxlab',imported=await page.request.get(origin+'/tests/fixtures/'+importedName,{maxRetries:2});assert(imported.ok());
 await open(importedName,await imported.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Imported UV half-box');
 await showModifiers();
 const payload=()=>page.evaluate(()=>__boxlabObjectManager.activeObject()?.glbPassthrough);
 await page.waitForFunction(()=>document.querySelector('#bakeModifiersHint').textContent.includes('protect this object’s UVs'));
 const originalImport=await payload(),importedPreview=await snap();
 assert.equal(originalImport.source,'glb');assert(originalImport.uvCorners.some(Boolean));
 assert(await bake.isDisabled());assert(await remove.isEnabled());
 const importedDialogs=resetDialogs;confirmReset=false;
 await remove.tap();assert.equal(resetDialogs,importedDialogs+1);assert.deepEqual(await payload(),originalImport);
 confirmReset=true;await remove.tap();assert(await bake.isEnabled());assert(await remove.isHidden());
 const clearedImport=await payload();
 assert(clearedImport.uvCorners.every(v=>v===null));assert.deepEqual(clearedImport.materials,originalImport.materials);
 assert.deepEqual((await snap()).verts,importedPreview.verts);
 await bake.tap();assert.equal((await snap()).faces.length,40);assert.deepEqual((await payload()).materials,originalImport.materials);
 await page.locator('#undoBtn').tap();assert.deepEqual(await payload(),clearedImport);
 await page.locator('#undoBtn').tap();assert.deepEqual(await payload(),originalImport);
 assert.deepEqual(await snap(),importedPreview);
 const cubeName='flat-subdivide-1338.boxlab',cube=await page.request.get(origin+'/tests/fixtures/'+cubeName);assert(cube.ok());
 await open(cubeName,await cube.body());
 await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name.startsWith('Sharp cube'));
 await showModifiers();
 const beforeCube=await snap();
 const edgePreviews=()=>page.evaluate(()=>{
  const entries=[];__boxlabBridgeState.scene.traverse(body=>{
   const lines=body.children.find(o=>o.userData.kind==='boxlab-keep-shape-edges');
   if(!lines)return;
   const points=Array.from(lines.geometry.getAttribute('instanceStart').data.array),hits=[];
   lines.raycast(null,hits);
   entries.push({kind:body.userData.kind,id:body.userData.objectId,startEnd:points,
     depthTest:lines.material.depthTest,depthWrite:lines.material.depthWrite,hits:hits.length});
  });return entries;
 });
 const keep=page.locator('label:has(#subdFlatToggle)');
 assert.deepEqual(await edgePreviews(),[]);
 await subd.tap();const rounded=await snap();assert.notDeepEqual(rounded.display,beforeCube.display);
 assert.deepEqual(await edgePreviews(),[],'rounded SubD stays unchanged');
 await keep.tap();const flat=await snap();assert.notDeepEqual(flat.display,rounded.display);
 const [activePreview]=await edgePreviews();
 assert.equal(activePreview.kind,'body');assert(activePreview.depthTest&&!activePreview.depthWrite);assert.equal(activePreview.hits,0);
 const points=activePreview.startEnd;
 assert.equal(points.length/6,48);
 for(let i=0;i<points.length;i+=6){
  const a=points.slice(i,i+3),b=points.slice(i+3,i+6);
  assert.equal(a.filter((v,k)=>v!==b[k]).length,1,'no triangle fan diagonals');
 }
 const cage=page.locator('label:has(#cageToggle)');
 await cage.tap();assert.deepEqual(await edgePreviews(),[activePreview],'evaluated edges are independent of Show Cage');
 const visiblePixels=await page.evaluate(()=>{
  const {renderer,scene,camera,root}=__boxlabBridgeState,gl=renderer.getContext();
  const lines=root.children.find(o=>o.userData.kind==='body').children.find(o=>o.userData.kind==='boxlab-keep-shape-edges');
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const screenshot=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;};
  const withLines=screenshot();lines.visible=false;
  try{const withoutLines=screenshot();let difference=0;for(let i=0;i<withLines.length;i+=4){if(Math.abs(withLines[i]-withoutLines[i])>14)difference++;}return difference;}
  finally{lines.visible=true;}
 });
 assert(visiblePixels>30,'Keep Shape lines visibly change the rendered canvas');
 await cage.tap();

 const corners=new Set(beforeCube.verts.map(v=>v.join(',')));
 for(let i=0;i<flat.display.length;i+=9){
  const tri=[0,3,6].map(j=>flat.display.slice(i+j,i+j+3));
  assert([0,1,2].some(axis=>tri.every(v=>v[axis]===tri[0][axis])&&[axis===0?0:-.5,axis===0?1:.5].includes(tri[0][axis])),'all flat children stay on the box sides');
 }
 const scene=await page.evaluate(async()=>{
  const {encodeBoxlabScene}=await import('./src/boxlab-project-codec.js');
  const d=encodeBoxlabScene(__boxlabObjectHistory.capture());d.objects[0].name='Reopened Keep Shape cube';return d;
 });
 assert(scene.objects[0].settings.subdFlat);
 await open('Reopened-flat.boxlab',Buffer.from(JSON.stringify(scene)));await page.waitForFunction(()=>__boxlabObjectManager.activeObject()?.name==='Reopened Keep Shape cube');
 await showModifiers();assert(await page.locator('#subdFlatToggle').isChecked());assert.deepEqual((await snap()).display,flat.display);
 await bake.tap();const bakedCube=await snap();
 assert.deepEqual(await edgePreviews(),[],'Bake drops the preview, not the editable mesh');
 assert.equal(bakedCube.faces.length,24);assert.deepEqual(bakedCube.display,flat.display);
 assert(bakedCube.verts.slice(0,8).every(v=>corners.has(v.join(','))));
 await page.locator('#undoBtn').tap();assert(await page.locator('#subdFlatToggle').isChecked());assert.deepEqual((await snap()).display,flat.display);
 const afterUndoEdges=await edgePreviews();assert.deepEqual(afterUndoEdges,[activePreview]);
 const other=structuredClone(scene.objects[0]);other.id=2;other.name='Other cube beside the Keep Shape preview';other.settings.subd=false;
 other.mesh.vertices.forEach(v=>{v[0]+=2;});
 scene.objects.push(other);scene.activeId=2;scene.selected=[2];
 await open('Inactive-Keep-Shape.boxlab',Buffer.from(JSON.stringify(scene)));
 await page.waitForFunction(name=>__boxlabObjectManager.activeObject()?.name===name,other.name);
 const inactive=await edgePreviews();
 assert.deepEqual(inactive,[{...activePreview,kind:'boxlab-inactive-body',id:1}]);
 console.log('Keep Shape: visible evaluated quad edges without fan diagonals, Show Cage independence, inactive object, preview-only Bake and Undo PASS');
 console.log('Keep Shape: touch toggle, sharp cube, native reopen, exact Bake parity and Undo PASS');
 assert.deepEqual(errors,[]);
 console.log('Public Modifiers button: Mirror, Subdivision, combined parity in Object/Face/Edge/Vertex, stale selection clearing, one Undo/Redo, native reopen, explains refusal, confirms native and supported imported UV removal separately from Bake PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
