import {readNomadProject} from '../src/nomad-export-core.js';
import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error'&&/shader|WebGLProgram/i.test(msg.text()))errors.push(msg.text());});page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='whole-mesh-refine-1339.boxlab',fixture=await page.request.get(origin+'/tests/fixtures/'+name);assert(fixture.ok());
 page.on('dialog',d=>d.accept());
 const open=async(name,buffer)=>{
  await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer});
  await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabBridgeState.mesh.vertices.length===225);
 };
 await open(name,await fixture.body());

 const base=await page.evaluate(()=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray())));
 await page.locator('#viewModes > summary').tap();await page.locator('button[data-view="front"]').tap();if(await page.locator('#viewModes').evaluate(x=>x.open))await page.locator('#viewModes > summary').tap();
 await page.locator('#vertexPaintBtn').tap();await page.waitForFunction(()=>__boxlabVertexPaint.active&&!__boxlabTotalGizmo.visible());
 const snap=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),b=__boxlabBridgeState.root.children.find(x=>x.userData.kind==='body');return {paint:o.vertexPaint??null,locked:o.locked,positions:JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray())),undo:__boxlabHistory.undoStack.length,visual:b.material.vertexColors,colors:b.geometry.attributes.color?.array.length??0};});
 const at=await page.evaluate(()=>{const {camera,mesh}=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect(),p=mesh.vertices[112].clone().project(camera);return {x:r.left+r.width*(p.x+1)/2,y:r.top+r.height*(1-p.y)/2};});
 const cdp=await page.context().newCDPSession(page),stroke=async(cancel=false)=>{const pen={button:'left',buttons:1,pointerType:'pen',force:1};await cdp.send('Input.dispatchMouseEvent',{...pen,type:'mousePressed',x:at.x,y:at.y,clickCount:1});await cdp.send('Input.dispatchMouseEvent',{...pen,type:'mouseMoved',x:at.x+20,y:at.y,clickCount:1});if(cancel)await page.keyboard.press('Escape');await cdp.send('Input.dispatchMouseEvent',{...pen,buttons:0,type:'mouseReleased',x:at.x+20,y:at.y,clickCount:1});};
 await page.waitForTimeout(250);const first=await snap();await stroke(true);assert.equal((await snap()).paint,null);assert.equal((await snap()).undo,first.undo);
 await stroke();const painted=await snap();assert(painted.paint);assert(painted.locked&&painted.visual);assert.equal(painted.positions,base);assert.equal(painted.undo,first.undo+1);assert(painted.paint.rgb.some(v=>v<255));assert(painted.paint.rgb.some(v=>v===255));
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>!__boxlabObjectManager.activeObject().vertexPaint);assert.equal((await snap()).locked,false);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>!!__boxlabObjectManager.activeObject().vertexPaint);assert.deepEqual((await snap()).paint,painted.paint);
 const cameraBefore=await page.evaluate(()=>__boxlabBridgeState.camera.position.toArray());
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:350,y:350,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:420,y:390,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForFunction(prev=>__boxlabBridgeState.camera.position.toArray().some((v,i)=>Math.abs(v-prev[i])>1e-3),cameraBefore);assert.deepEqual((await snap()).paint,painted.paint);
 await page.locator('#vertexPaintDone').tap();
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
 const beforeTransform=await snap();assert(beforeTransform.locked);
 await page.waitForFunction(()=>document.querySelector('#app').classList.contains('boxlab-vertex-paint-protected'));
 await exact('.tg-handle.tg-axis.tg-x','0.25');const translated=await snap();
 assert.deepEqual(translated.paint,painted.paint);assert.equal(translated.undo,beforeTransform.undo+1);assert(translated.visual);
 const xyz=JSON.parse(translated.positions),old=JSON.parse(beforeTransform.positions);assert(xyz.every((v,i)=>Math.abs(v[0]-old[i][0]-.25)<1e-8&&v[1]===old[i][1]&&v[2]===old[i][2]));
 await page.locator('#undoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,beforeTransform.positions);assert.deepEqual((await snap()).paint,painted.paint);
 await page.locator('#redoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,translated.positions);assert.deepEqual((await snap()).paint,painted.paint);
 await page.locator('#undoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,beforeTransform.positions);
 for(const [handle,value] of [['.tg-handle.tg-arc.tg-z','15'],['.tg-handle.tg-scale-node.tg-x','1.2']]){
  await exact(handle,value);const result=await snap();assert.notEqual(result.positions,beforeTransform.positions);assert.deepEqual(result.paint,painted.paint);
  await page.locator('#undoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,beforeTransform.positions);
 }
 console.log('Object exact Move/Scale/Rotate and Undo/Redo preserve paint');
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};const close=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};const download=async sel=>{await menu();const[dl]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);const bytes=await fs.readFile(await dl.path());await close();return bytes;};
 const saved=await download('#projectSaveBasicBtn');assert.deepEqual(JSON.parse(saved).objects[0].vertexPaint,painted.paint);await page.evaluate(()=>window.__previousPaintObject=__boxlabObjectManager.activeObject());await open('Vertex-painted.boxlab',saved);await page.waitForFunction(()=>__boxlabObjectManager.activeObject()!==window.__previousPaintObject);assert.deepEqual((await snap()).paint,painted.paint);assert((await snap()).visual);
 const nom=readNomadProject(await download('#exportShareBtn')),m=nom.json.meshes[0];assert.equal(m.colors.type,'u8rgbm');assert.equal(m.colors.count,225);assert.equal(m.colors.length,900);for(let i=0;i<225;i++){assert.deepEqual(Array.from(nom.bin.slice(m.colors.offset+i*4,m.colors.offset+i*4+3)),painted.paint.rgb.slice(i*3,i*3+3));assert.equal(nom.bin[m.colors.offset+i*4+3],255);}
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();const glb=await download('#exportAsBtn');
 const length=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+length).toString('utf8').trim()),prim=g.meshes[0].primitives[0],accessor=g.accessors[prim.attributes.COLOR_0];assert(accessor.count>0);assert.equal(accessor.type,'VEC3');const colorView=g.bufferViews[accessor.bufferView],positions=g.accessors[prim.attributes.POSITION],positionView=g.bufferViews[positions.bufferView],start=28+length,palette=new Map(JSON.parse(base).map((v,i)=>[v.map(Math.fround).join(','),painted.paint.rgb.slice(i*3,i*3+3).map(n=>n/255)]));for(let i=0;i<accessor.count;i++){const k=[0,1,2].map(c=>glb.readFloatLE(start+(positionView.byteOffset||0)+(positions.byteOffset||0)+i*(positionView.byteStride||12)+c*4)).join(',');const expected=palette.get(k);assert(expected);for(let c=0;c<3;c++)assert(Math.abs(glb.readFloatLE(start+(colorView.byteOffset||0)+(accessor.byteOffset||0)+i*(colorView.byteStride||12)+c*4)-expected[c])<1e-6);}assert.deepEqual(g.materials[prim.material].pbrMetallicRoughness.baseColorFactor??[1,1,1,1],[1,1,1,1]);

 await page.locator('#viewModes > summary').tap();await page.locator('button[data-view="front"]').tap();if(await page.locator('#viewModes').evaluate(x=>x.open))await page.locator('#viewModes > summary').tap();
 await page.locator('#vertexPaintBtn').tap();await page.waitForFunction(()=>__boxlabVertexPaint.active&&!__boxlabTotalGizmo.visible());
 const setScalar=async(k,value)=>{await page.locator('#vertexPaintChannel').selectOption(k);await page.locator('#vertexPaintScalar').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},value);};
 const materialAttributes=()=>page.evaluate(()=>{const b=__boxlabBridgeState.root.children.find(x=>x.userData.kind==='body');return {rough:Array.from(b.geometry.getAttribute('boxlabVertexRoughness')?.array||[]),metal:Array.from(b.geometry.getAttribute('boxlabVertexMetalness')?.array||[]),shader:b.material.customProgramCacheKey()};});
 await setScalar('roughness',100);await page.waitForTimeout(400);const beforePixels=await page.screenshot({clip:{x:350,y:300,width:270,height:230}});
 await page.locator('#vertexPaintFill').tap();const rFilled=await snap();assert.deepEqual(rFilled.paint.rgb,painted.paint.rgb);assert(rFilled.paint.roughness.every(x=>x===255));assert(rFilled.paint.metalness.every(x=>x===0));
 await page.waitForTimeout(600);const roughPixels=await page.screenshot({clip:{x:350,y:300,width:270,height:230}});assert(!roughPixels.equals(beforePixels),'PBR roughness visibly changes rendered pixels');
 await setScalar('metalness',100);await stroke(true);assert.deepEqual((await snap()).paint,rFilled.paint);
 await stroke();const metal=await snap();assert.deepEqual(metal.paint.rgb,painted.paint.rgb);assert.deepEqual(metal.paint.roughness,rFilled.paint.roughness);assert(metal.paint.metalness.some(x=>x>0)&&metal.paint.metalness.some(x=>x===0));assert.equal(metal.undo,rFilled.undo+1);
 const attrs=await materialAttributes();assert.equal(attrs.shader,'boxlab-native-vertex-material-v1');assert(attrs.metal.some(x=>x>0));assert(attrs.rough.every(x=>x===1));
 await page.waitForTimeout(600);const metalPixels=await page.screenshot({clip:{x:350,y:300,width:270,height:230}});assert(!metalPixels.equals(roughPixels),'PBR metalness visibly changes rendered surface');
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().vertexPaint.metalness.every(x=>x===0));assert.deepEqual((await snap()).paint,rFilled.paint);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.activeObject().vertexPaint.metalness.some(x=>x>0));assert.deepEqual((await snap()).paint,metal.paint);
 await page.locator('#vertexPaintDone').tap();
 await page.locator('#selectionModes [data-mode="vertex"]').tap();
 await page.waitForFunction(()=>__boxlabSelectionBridge.mode()==='vertex');await page.waitForTimeout(350);
 const vertexAt=await page.evaluate(()=>{const {camera,mesh}=__boxlabBridgeState,canvas=document.querySelector('#viewport'),r=canvas.getBoundingClientRect(),candidates=[];for(let i=0;i<mesh.vertices.length;i++){const p=mesh.vertices[i].clone().project(camera),x=r.left+r.width*(p.x+1)/2,y=r.top+r.height*(1-p.y)/2;if(document.elementFromPoint(x,y)!==canvas)continue;const hit=__boxlabVertexPickAssist.nearestVertexAt(x,y);if(hit?.i===i)candidates.push({x,y,d:Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)});}candidates.sort((a,b)=>a.d-b.d);if(!candidates.length)throw Error('No visible painted vertex');return{x:candidates[0].x,y:candidates[0].y};});
 assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,vertexAt),'viewport');
 for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await cdp.send('Input.dispatchMouseEvent',{type,...vertexAt,button:'left',buttons,clickCount:1,pointerType:'pen'});
 await page.waitForFunction(()=>__boxlabSelectionBridge.indices().length>0,null,{timeout:8000});
 const selected=await page.evaluate(()=>__boxlabSelectionBridge.indices());assert(selected.length===1);console.log('Pencil selected painted vertex',selected[0]);
 const beforeComponent=await snap();await page.evaluate(()=>__boxlabTransformUpgrade.applyExact('move','y',0.125));const deformed=await snap();
 const dp=JSON.parse(deformed.positions),bp=JSON.parse(beforeComponent.positions);assert(dp.every((v,i)=>Math.abs(v[1]-bp[i][1]-(i===selected[0]?.125:0))<1e-8&&v[0]===bp[i][0]&&v[2]===bp[i][2]));assert.deepEqual(deformed.paint,metal.paint);assert.equal(deformed.undo,beforeComponent.undo+1);
 // Attempt legacy and keyboard topology deletion: both must be refused without history.
 await page.keyboard.press('Delete');assert.deepEqual((await snap()).paint,metal.paint);assert.equal((await snap()).positions,deformed.positions);assert.equal((await snap()).undo,deformed.undo);
 await page.locator('#deleteVertexBtn').evaluate(el=>el.click());assert.equal((await snap()).positions,deformed.positions);assert.equal((await snap()).undo,deformed.undo);
 await page.locator('#undoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,beforeComponent.positions);assert.deepEqual((await snap()).paint,metal.paint);
 const beforeReject=await page.evaluate(()=>({undo:__boxlabHistory.undoStack.length,redo:__boxlabHistory.redoStack.length,faces:JSON.stringify(__boxlabBridgeState.mesh.faces)}));
 await page.evaluate(()=>{const mesh=__boxlabBridgeState.mesh;__boxlabHistory.push(mesh);mesh.faces.pop();document.querySelector('#cageToggle').dispatchEvent(new Event('change',{bubbles:true}));});
 assert.deepEqual(await page.evaluate(()=>({undo:__boxlabHistory.undoStack.length,redo:__boxlabHistory.redoStack.length,faces:JSON.stringify(__boxlabBridgeState.mesh.faces)})),beforeReject);
 assert.equal((await snap()).positions,beforeComponent.positions);assert.deepEqual((await snap()).paint,metal.paint);

 await page.locator('#redoBtn').tap();await page.waitForFunction(p=>JSON.stringify(__boxlabBridgeState.mesh.vertices.map(v=>v.toArray()))===p,deformed.positions);assert.deepEqual((await snap()).paint,metal.paint);
 for(const mode of ['edge','face']){
  await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
  await page.waitForFunction(m=>__boxlabSelectionBridge.mode()===m,mode);
  await page.evaluate(m=>__boxlabSelectionBridge.set(m,[10]),mode);
  await page.waitForTimeout(250);
  if(await hub.getAttribute('data-hub-state')!=='transform'){
   const p=await opener.evaluate(el=>{const r=el.getBoundingClientRect(),selected=__boxlabSelectionBridge.indices();for(let y=r.top+4;y<r.bottom-3;y+=3)for(let x=r.left+4;x<r.right-3;x+=3){if(!el.contains(document.elementFromPoint(x,y)))continue;const hit=__boxlabVertexPickAssist.nearestVertexAt(x,y);if(__boxlabSelectionBridge.mode()!=='vertex'||!hit||hit.d>12||selected.includes(hit.i))return{x,y};}return{x:r.x+r.width/2,y:r.y+r.height/2};});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await page.waitForFunction(()=>document.querySelector('#totalGizmo').dataset.hubState==='transform');
  await hub.locator('[data-gizmo-action="tools"]').tap();
  await page.waitForFunction(()=>document.querySelector('#totalGizmo').dataset.hubState==='tools');
  const sectors=hub.locator('.tg-tool-ring[data-ring-mode="'+mode+'"] .tg-tool-sector');
  assert(await sectors.evaluateAll(items=>items.every(e=>e.disabled)),mode+' radial must protect topology and brushes');
  await hub.locator('.tg-tool-ring[data-ring-mode="'+mode+'"] .tg-tool-center').tap();
  assert.equal((await snap()).undo,deformed.undo);assert.deepEqual((await snap()).paint,metal.paint);
 }
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const materialSaved=await download('#projectSaveBasicBtn');assert.deepEqual(JSON.parse(materialSaved).objects[0].vertexPaint,metal.paint);
 await page.evaluate(()=>window.__previousPaintObject=__boxlabObjectManager.activeObject());await open('Vertex-material.boxlab',materialSaved);await page.waitForFunction(()=>__boxlabObjectManager.activeObject()!==window.__previousPaintObject);assert.deepEqual((await snap()).paint,metal.paint);assert.deepEqual(await materialAttributes(),attrs);assert.equal((await snap()).positions,deformed.positions);
 const materialNom=await download('#exportShareBtn'),decoded=readNomadProject(materialNom),mm=decoded.json.meshes[0];
 for(const key of ['roughness','metalness']){assert.equal(mm[key].type,'u8');assert.equal(mm[key].count,225);assert.deepEqual(Array.from(decoded.bin.slice(mm[key].offset,mm[key].offset+mm[key].length)),metal.paint[key]);}
 if(process.env.VERTEX_MATERIAL_NOM){await fs.writeFile(process.env.VERTEX_MATERIAL_NOM,materialNom);await fs.writeFile(process.env.VERTEX_MATERIAL_NOM+'.json',JSON.stringify(metal.paint));}
 let unexpectedDownload=false;page.on('download',()=>{unexpectedDownload=true;});await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportAsBtn').tap();await page.waitForFunction(()=>document.body.innerText.includes('GLB cannot preserve per-vertex roughness/metalness'));assert.equal(unexpectedDownload,false);await close();
 await page.locator('#vertexPaintBtn').tap();await page.locator('#vertexPaintClear').tap();assert.equal((await snap()).paint,null);assert.equal((await snap()).locked,false);assert.deepEqual(errors,[]);

 console.log('Actual tablet Pencil object and vertex transforms with paint: protected deletion refusal and exact geometry Undo/Redo; live physically based shader visual proof, independent color/roughness/metalness, cancel/Undo/Redo, Save/Open, exact NOM u8 and GLB guard PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
