import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {parseNomadMeshes} from '../src/nomad-import-core.js';import {readNomadProject} from '../src/nomad-export-core.js';import {inspectPNG} from '../tests/helpers/png-inspect.mjs';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 let acceptOpen=true;
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>acceptOpen?d.accept():d.dismiss());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const baseId=await page.evaluate(()=>__boxlabObjectManager.activeId);
 const importFile=async(name,buffer)=>{
  await openMenu();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
  await chooser.setFiles({name,mimeType:'application/octet-stream',buffer});
 };
 const snapshot=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager;m.saveActive();const o=m.activeObject();
  return {name:o.name,faces:o.mesh.faces,vertices:o.mesh.vertices.map(v=>v.toArray()),uv:o.glbPassthrough?.uvCorners??null,layers:o.colourPaint?.layers?.layers?.map(l=>l.name)??[]};
 });
 await importFile('Equipment housing.obj',await fs.readFile(path.join(root,'tests/fixtures/equipment-housing.obj')));
 await page.waitForFunction(id=>__boxlabObjectManager.activeId!==id,baseId);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),baseId);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const original=await snapshot();
 await page.locator('#objectBrowserBtn').tap();
 if(!await page.locator('#modifiersDrawer').evaluate(n=>n.open))await page.locator('#modifiersDrawer > summary').tap();
 await page.locator('#baseInflateLaunch').tap();
 await page.locator('#baseInflateApply').tap();
 const modeled=await snapshot();
 assert.notDeepEqual(modeled.vertices,original.vertices);
 assert.deepEqual(modeled.faces,original.faces);
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('[data-autouv="preview"]').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden);
 await page.locator('[data-autouv="apply"]').tap();
 assert((await snapshot()).uv.every((corners,i)=>corners.length===modeled.faces[i].length));
 await page.locator('#meshHealthClose').tap();
 await page.evaluate(()=>__boxlabViewportPaint.open());
 await page.waitForFunction(()=>__boxlabViewportPaint.active);
 await page.locator('[data-paint="add-layer"]').tap();
 await page.evaluate(()=>__boxlabViewportPaint.showTools());
 await page.locator('[data-paint="tool-fill"]').tap();
 await page.locator('[data-paint="fill-scope"]').selectOption('object');
 const point=await page.evaluate(()=>{
  const c=document.querySelector('#viewport').getBoundingClientRect();
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const clientX=c.x+c.width/2+i*25,clientY=c.y+c.height/2+j*25;
   if(document.elementFromPoint(clientX,clientY)?.id==='viewport'&&__boxlabViewportPaint.hit({clientX,clientY}))return [clientX,clientY];
  }
 });
 assert(point,'paintable housing visible outside the UI');
 const cdp=await page.context().newCDPSession(page);
 for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])
  await cdp.send('Input.dispatchMouseEvent',{type,x:point[0],y:point[1],button:'left',buttons,pointerType:'pen',clickCount:1,force:.5});
 await page.locator('[data-paint="done"]').tap();
 const painted=await snapshot();assert.equal(painted.layers.length,1);assert.deepEqual(painted.vertices,modeled.vertices);
 const download=async button=>{
  await openMenu();
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);
  assert.match(file.suggestedFilename(),button==='#projectSaveBasicBtn'?/\.boxlab$/:button==='#exportAsBtn'?/\.glb$/:/\.nom$/);
  return fs.readFile(await file.path());
 };
 const saved=await download('#projectSaveBasicBtn');
 const audit=page.locator('#projectAuditResult');
 const open=async(buffer,expected)=>{
  await openMenu();
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Equipment housing.boxlab',mimeType:'application/octet-stream',buffer});
  await audit.filter({hasText:expected}).waitFor().catch(async cause=>{throw new Error(await audit.textContent(),{cause});});
  assert.equal(await audit.evaluate(output=>output.closest('section')?.id),'fileProjectActions','File feedback is beside Open and Save');
 };
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.());
 const fresh=await snapshot();assert.notDeepEqual(fresh,painted);
 await open(Buffer.from('{broken'),/Open refused/);assert.deepEqual(await snapshot(),fresh);
 acceptOpen=false;await open(saved,/Open cancelled/);assert.deepEqual(await snapshot(),fresh);
 acceptOpen=true;await open(saved,/Opened .boxlab/);assert.deepEqual(await snapshot(),painted);
 assert.deepEqual(await download('#projectSaveBasicBtn'),saved,'native scene and editable paint data survive byte-for-byte');
 const nom=await download('#exportShareBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/1 with UVs.*1 with colour textures/}).waitFor();
 const decoded=parseNomadMeshes(nom).meshes;
 assert.equal(decoded.length,1);
 const [part]=decoded;
 assert.equal(part.mesh.faces.length,painted.faces.length);
 assert.equal(part.mesh.vertices.length,painted.vertices.length);
 assert.deepEqual(part.mesh.faces,painted.faces);
 part.mesh.vertices.forEach((v,i)=>v.toArray().forEach((x,k)=>assert(Math.abs(x-painted.vertices[i][k])<1e-6)));
 part.cornerUVs.forEach((face,i)=>face.forEach((uv,j)=>uv.forEach((x,k)=>assert(Math.abs(x-painted.uv[i][j][k])<1e-6))));
 const {json,bin}=readNomadProject(nom);
 const material=json.materials[json.meshes[0].material];
 const colour=json.images[material.textures.color.index];
 const rgba=inspectPNG(bin.subarray(colour.offset,colour.offset+colour.length)).rgba;
 assert(rgba.some((value,i)=>i%4===0&&value===227&&rgba[i+1]===75&&rgba[i+2]===55),'NOM contains applied red paint, not just a map placeholder');
 assert.deepEqual(await snapshot(),painted,'export does not mutate the editable project');
 const expectedId=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await importFile('Equipment housing.nom',nom);
 await page.waitForFunction(id=>__boxlabObjectManager.activeId!==id,expectedId);
 const reimported=await snapshot();assert.equal(reimported.faces.length,painted.faces.length);assert(reimported.uv.every(Boolean));
 // Add a pair of plain BoxLab feet to the actual re-imported painted NOM.
 // Their viewport placement must survive one scene-wide inverse on re-export.
 const assembly=await page.evaluate(async id=>{
  const m=__boxlabObjectManager;
  m.deleteObjects([id]);
  const housing=m.activeObject(),fit=housing.glbPassthrough.nomadImportFit;
  const floor=Math.min(...housing.mesh.vertices.map(v=>v.y));
  const {EditableMesh}=await import('./src/mesh.js');
  for(const [label,x] of [['Left mount',-.56],['Right mount',.56]]){
   const mesh=EditableMesh.cube(1);
   mesh.vertices.forEach(v=>{v.x=v.x*.33+x;v.y=v.y*.17+floor-.085;v.z*=.75;});
   m.addMesh(mesh,label,{enterObjectMode:true});
  }
  m.saveActive();
  return {fit,parts:m.objects.map(o=>({name:o.name,faces:o.mesh.faces,vertices:o.mesh.vertices.map(v=>v.toArray())}))};
 },expectedId);
 assert(assembly.fit&&Math.abs(assembly.fit.scale-1)>.001,'fixture has a genuinely non-identity import fit');
 assert(assembly.parts.some(o=>o.name==='Left mount')&&assembly.parts.some(o=>o.name==='Right mount'));
 const project=await download('#projectSaveBasicBtn');
 acceptOpen=true;await open(project,/Opened .boxlab.*3 objects/);
 assert.deepEqual(await download('#projectSaveBasicBtn'),project,'mixed-source assembly saves and reopens exactly');
 const assemblyNOM=await download('#exportShareBtn');
 const assembled=parseNomadMeshes(assemblyNOM).meshes;
 assert.equal(assembled.length,3);
 assembled.forEach((part,i)=>{
  assert.equal(part.name,assembly.parts[i].name);
  assert.deepEqual(part.mesh.faces,assembly.parts[i].faces);
  part.mesh.vertices.forEach((v,j)=>v.toArray().forEach((x,k)=>{
   assert(Math.abs(x-(assembly.parts[i].vertices[j][k]/assembly.fit.scale+assembly.fit.center[k]))<1e-6,part.name+' retains the shared placement');
  }));
 });
 assert.deepEqual(assembled[0].glbPassthrough.images[0].data,bin.subarray(colour.offset,colour.offset+colour.length),'housing colour map stays byte-identical');
 await page.locator('#exportDestinationNote').filter({hasText:/3 objects.*1 with UVs.*1 with colour textures/}).waitFor();
 if(process.env.BOXLAB_ASSEMBLY_OUTPUT)await fs.writeFile(process.env.BOXLAB_ASSEMBLY_OUTPUT,project);
 // Deliver the source fixture as a real GLB: the current importer retains
 // material provenance from the GLB container, not standalone glTF JSON.
 const solidFixture=JSON.parse(await fs.readFile(path.join(root,'tests/fixtures/nomad-solid-parts-1394.gltf'),'utf8'));
 solidFixture.nodes.push({name:'Solid assembly',children:[1,0]});
 solidFixture.scenes[0].nodes=[2];
 const solidBin=Buffer.from(solidFixture.buffers[0].uri.split(',')[1],'base64');
 delete solidFixture.buffers[0].uri;
 const raw=JSON.stringify(solidFixture),solidJson=Buffer.from(raw+' '.repeat((4-raw.length%4)%4));
 const solidHeader=Buffer.alloc(20),binHeader=Buffer.alloc(8);
 [0x46546c67,2,28+solidJson.length+solidBin.length,solidJson.length,0x4e4f534a].forEach((n,i)=>solidHeader.writeUInt32LE(n,4*i));
 binHeader.writeUInt32LE(solidBin.length,0);binHeader.writeUInt32LE(0x004e4942,4);
 await importFile('Solid hardware.glb',Buffer.concat([solidHeader,solidJson,binHeader,solidBin]));
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5);
 const arrangePracticeParts=async(suffix,z)=>page.evaluate(({suffix,z})=>{
  const manager=__boxlabObjectManager;manager.saveActive();
  for(const object of manager.objects.filter(o=>suffix.some(end=>o.name.toLowerCase().endsWith(end)))){
   manager.activate(object.id);
   const mesh=object.mesh.clone();mesh.vertices.forEach(v=>v.z+=z);
   if(!manager.replaceActiveMesh(mesh))throw Error('Could not position '+object.name);
  }
 },{suffix,z});
 await arrangePracticeParts(['green_bracket','blue_cap'],1.18);
 const fivePartProject=await download('#projectSaveBasicBtn');
 await open(fivePartProject,/Opened .boxlab.*5 objects/);
 assert.deepEqual(await download('#projectSaveBasicBtn'),fivePartProject,'mixed mapped, plain and solid parts survive Save/Open');
 const all=readNomadProject(await download('#exportShareBtn'));
 assert.equal(all.json.meshes.length,5);
 const findMaterial=name=>{
  const label=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'');
  const m=all.json.meshes.find(m=>label(m.name).endsWith(label(name)));
  assert(m,'missing '+name+' among '+all.json.meshes.map(m=>m.name).join(', '));
  return all.json.materials[m.material];
 };
 for(const [name,rgb,roughness,metalness] of [['Green bracket',[.08,.65,.17],.62,.08],['Blue cap',[.06,.18,.82],.28,.55]]){
  const m=findMaterial(name);
  assert.deepEqual(m.color,rgb);assert.equal(m.roughness,roughness);assert.equal(m.metalness,metalness);
  assert.deepEqual(m.textures,{});
 }
 const image=all.json.images[findMaterial(assembly.parts[0].name).textures.color.index];
 assert.deepEqual(all.bin.subarray(image.offset,image.offset+image.length),bin.subarray(colour.offset,colour.offset+colour.length));
 if(process.env.BOXLAB_SOLID_ASSEMBLY_OUTPUT)await fs.writeFile(process.env.BOXLAB_SOLID_ASSEMBLY_OUTPUT,fivePartProject);
 const insertsFile=await fs.readFile(path.join(root,'tests/fixtures/nomad-mapped-inserts-1397.gltf'));
 const inserts=JSON.parse(insertsFile);
 await importFile('Mapped inserts.gltf',insertsFile);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===7);
 await arrangePracticeParts(['amber_insert','purple_insert'],-1.18);
 const sevenPartProject=await download('#projectSaveBasicBtn');
 await open(sevenPartProject,/Opened .boxlab.*7 objects/);
 assert.deepEqual(await download('#projectSaveBasicBtn'),sevenPartProject,'all three independent mapped parts survive Save/Open');
 const sevenBytes=await download('#exportShareBtn');
 const seven=readNomadProject(sevenBytes);
 assert.equal(seven.json.meshes.length,7);
 const contents=(mesh,parsed)=>{
  const slot=parsed.json.materials[mesh.material].textures.color;
  const stored=parsed.json.images[slot.index];
  return {name:slot.name,index:slot.index,data:parsed.bin.subarray(stored.offset,stored.offset+stored.length)};
 };
 const amber=contents(seven.json.meshes.find(m=>/Amber[_ ]insert$/i.test(m.name)),seven);
 const purple=contents(seven.json.meshes.find(m=>/Purple[_ ]insert$/i.test(m.name)),seven);
 assert.notEqual(amber.index,purple.index);assert.notEqual(amber.name,purple.name);
 assert.deepEqual(Buffer.from(amber.data),Buffer.from(inserts.images[0].uri.split(',')[1],'base64'));
 const embeddedView=inserts.bufferViews[inserts.images[1].bufferView],embedded=Buffer.from(inserts.buffers[embeddedView.buffer].uri.split(',')[1],'base64');
 assert.deepEqual(Buffer.from(purple.data),embedded.subarray(embeddedView.byteOffset,embeddedView.byteOffset+embeddedView.byteLength));
 assert.deepEqual(contents(seven.json.meshes[0],seven).data,bin.subarray(colour.offset,colour.offset+colour.length));
 await page.locator('#exportDestinationNote').filter({hasText:/7 objects.*3 with UVs.*3 with colour textures/}).waitFor();
 if(process.env.BOXLAB_MAPPED_ASSEMBLY_OUTPUT)await fs.writeFile(process.env.BOXLAB_MAPPED_ASSEMBLY_OUTPUT,sevenPartProject);
 if(process.env.BOXLAB_NOMAD_EXPORT_OUTPUT)await fs.writeFile(process.env.BOXLAB_NOMAD_EXPORT_OUTPUT,sevenBytes);
 await importFile('Two finishes.gltf',await fs.readFile(path.join(root,'tests/fixtures/mixed-default-finish-1398.gltf')));
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===8);
 const beforeMixed=await download('#projectSaveBasicBtn');
 const warned=readNomadProject(await download('#exportShareBtn'));
 await page.locator('#exportDestinationNote').filter({hasText:/Two finishes: exported with one default finish; use GLB to keep mixed finishes/}).waitFor({timeout:10000});
 assert.equal(warned.json.meshes.length,8);
 assert.deepEqual(contents(warned.json.meshes[0],warned).data,bin.subarray(colour.offset,colour.offset+colour.length));
 assert.deepEqual(await download('#projectSaveBasicBtn'),beforeMixed,'warning-only export leaves the project exact');
 const notice=page.locator('#nomImportResult');
 const layered=await fs.readFile(path.join(root,'tests/fixtures/nomad-layer-notice-1400.nom'));
 await importFile('Layer proof.nom',layered);
 await openMenu();
 await notice.filter({hasText:/NOM imported.*saved shape imported.*Nomad layer paint and masks were not imported/}).waitFor({timeout:10000});
 assert.equal(await notice.evaluate(n=>n.closest('section')?.id),'fileImportSection');
 const relief=await snapshot();
 assert.equal(relief.name,'Layer proof');assert.equal(relief.faces.length,4);
 assert.equal(Math.max(...relief.vertices.map(v=>v[1]))-Math.min(...relief.vertices.map(v=>v[1])),.5);
 await importFile('Broken.nom',Buffer.from('not a NOM'));
 await openMenu();
 await notice.filter({hasText:/Import failed/}).waitFor({timeout:10000});
 assert(!/saved shape/.test(await notice.textContent()));
 assert.deepEqual(await snapshot(),relief,'failed NOM import keeps the current shape');

 // Return to the native painted housing and add a second channel with the real Pencil gesture.
 await open(saved,/Opened .boxlab.*1 object/);
 if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
 await page.evaluate(()=>__boxlabViewportPaint.open());
 await page.waitForFunction(()=>__boxlabViewportPaint.active);
 await page.locator('[data-paint="channel"]').selectOption('opacity',{force:true});
 await page.evaluate(()=>__boxlabViewportPaint.showTools());
 await page.locator('[data-paint="tool-fill"]').tap();
 await page.locator('[data-paint="fill-scope"]').selectOption('face');
 await page.locator('[data-paint="opacity-value"]').evaluate(n=>{n.value='112';n.dispatchEvent(new Event('input',{bubbles:true}));});
 const windowPoint=await page.evaluate(()=>{
  const c=document.querySelector('#viewport').getBoundingClientRect();
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const clientX=c.x+c.width/2+i*30,clientY=c.y+c.height/2+j*30;
   if(document.elementFromPoint(clientX,clientY)?.id==='viewport'&&__boxlabViewportPaint.hit({clientX,clientY}))return [clientX,clientY];
  }
 });
 assert(windowPoint,'opacity paint target visible');
 for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])
  await cdp.send('Input.dispatchMouseEvent',{type,x:windowPoint[0],y:windowPoint[1],button:'left',buttons,pointerType:'pen',clickCount:1,force:.5});
 await page.locator('[data-paint="done"]').tap();
 const windowProject=await download('#projectSaveBasicBtn');
 await open(windowProject,/Opened .boxlab.*1 object/);
 assert.deepEqual(await download('#projectSaveBasicBtn'),windowProject,'authored transparency stays editable in the .boxlab');
 const windowBytes=await download('#exportShareBtn'),windowNOM=readNomadProject(windowBytes);
 await page.locator('#exportDestinationNote').filter({hasText:/1 with colour textures.*1 with opacity maps/}).waitFor();
 const windowMaterial=windowNOM.json.materials[windowNOM.json.meshes[0].material];
 assert.equal(windowMaterial.material_type,'blending');
 assert.notEqual(windowMaterial.textures.color.index,windowMaterial.textures.opacity.index);
 const windowMap=windowNOM.json.images[windowMaterial.textures.opacity.index];
 const windowPNG=inspectPNG(windowNOM.bin.subarray(windowMap.offset,windowMap.offset+windowMap.length));
 const mapValues=new Set(windowPNG.rgba.filter((_,i)=>i%4===0));
 assert(mapValues.has(112)&&mapValues.has(255),'Pencil-filled face is translucent and other surfaces stay opaque');
 const roundWindow=parseNomadMeshes(windowBytes).meshes[0];
 assert.equal(roundWindow.glbPassthrough.nomadMaterial.material_type,'blending');
 assert.deepEqual(await download('#projectSaveBasicBtn'),windowProject,'NOM export did not modify authored paint');
 if(process.env.BOXLAB_OPACITY_PROJECT_OUTPUT)await fs.writeFile(process.env.BOXLAB_OPACITY_PROJECT_OUTPUT,windowProject);
 if(process.env.BOXLAB_OPACITY_NOM_OUTPUT)await fs.writeFile(process.env.BOXLAB_OPACITY_NOM_OUTPUT,windowBytes);
 {
 // Real freshly painted 1024 colour and 512 opacity maps: NOM -> GLB -> NOM.
 const originalColour=windowNOM.json.images[windowMaterial.textures.color.index],paintRGB=inspectPNG(windowNOM.bin.subarray(originalColour.offset,originalColour.offset+originalColour.length));
 assert.deepEqual([paintRGB.width,paintRGB.height,windowPNG.width,windowPNG.height],[1024,1024,512,512]);
 await page.reload({waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const starterWindow=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await importFile('Painted window.nom',windowBytes);await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),starterWindow);
 const nativeWindowSaved=await download('#projectSaveBasicBtn');
 await openMenu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const paintedGLB=await download('#exportAsBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/opacity resampled to colour resolution on 1 object \(source retained\)/}).waitFor({state:"attached"});
 assert.deepEqual(await download('#projectSaveBasicBtn'),nativeWindowSaved,'resampled export preserves original NOM project');
 const jsonLen=paintedGLB.readUInt32LE(12),g=JSON.parse(paintedGLB.subarray(20,20+jsonLen).toString()),gbin=paintedGLB.subarray(28+jsonLen),gm=g.materials[g.meshes[0].primitives[0].material],gi=g.images[g.textures[gm.pbrMetallicRoughness.baseColorTexture.index].source],gv=g.bufferViews[gi.bufferView],packed=gbin.subarray(gv.byteOffset??0,(gv.byteOffset??0)+gv.byteLength),combined=inspectPNG(packed);
 assert.equal(gm.alphaMode,'BLEND');assert.deepEqual([combined.width,combined.height],[1024,1024]);
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
  const i=4*(y*1024+x),sx=(x+.5)/2-.5,sy=(y+.5)/2-.5,ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
  const alpha=(x,y)=>windowPNG.rgba[4*((y+512)%512*512+(x+512)%512)];
  const expected=Math.round((alpha(ix,iy)*(1-fx)+alpha(ix+1,iy)*fx)*(1-fy)+(alpha(ix,iy+1)*(1-fx)+alpha(ix+1,iy+1)*fx)*fy);
  if(combined.rgba[i]!==paintRGB.rgba[i]||combined.rgba[i+1]!==paintRGB.rgba[i+1]||combined.rgba[i+2]!==paintRGB.rgba[i+2]||combined.rgba[i+3]!==expected)throw Error('Painted return pixel mismatch at '+x+','+y);
 }
 await page.reload({waitUntil:'commit'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 const returnStarter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await openMenu();await page.locator('#keepImportScale').check();
 await importFile('Painted window.glb',paintedGLB);await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),returnStarter);
 const returnedWindow=await download('#exportShareBtn'),returned=readNomadProject(returnedWindow),rm=returned.json.materials[returned.json.meshes[0].material],ri=returned.json.images[rm.textures.color.index];
 assert.equal(rm.material_type,'blending');assert.equal(rm.use_color_opacity,1);assert.deepEqual(Buffer.from(returned.bin.subarray(ri.offset,ri.offset+ri.length)),Buffer.from(packed));
 if(process.env.BOXLAB_PAINT_RETURN_NOM_OUTPUT)await fs.writeFile(process.env.BOXLAB_PAINT_RETURN_NOM_OUTPUT,returnedWindow);
 if(process.env.BOXLAB_PAINT_RETURN_GLB_OUTPUT)await fs.writeFile(process.env.BOXLAB_PAINT_RETURN_GLB_OUTPUT,paintedGLB);
 console.log('1450 painted opacity round trip PASS: actual Pencil paint, 1024 colour unchanged, 512 repeat alpha resampled, GLB and native return.');
 }


 // Recreate the device's one-round import/export check with a texture-free pane
 // in front of a contrasting opaque part. This is glTF runtime import, not seed data.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 const starter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await importFile('Glass study.gltf',await fs.readFile(path.join(root,'tests/fixtures/glass-pane-1402.gltf')));
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),starter);
 const glassProject=await download('#projectSaveBasicBtn');
 await open(glassProject,/Opened .boxlab.*2 objects/);
 const glassBytes=await download('#exportShareBtn'),glassNOM=readNomadProject(glassBytes);
 if(process.env.BOXLAB_GLASS_NOM_OUTPUT)await fs.writeFile(process.env.BOXLAB_GLASS_NOM_OUTPUT,glassBytes);
 await page.locator('#exportDestinationNote').filter({hasText:/1 with uniform transparency/}).waitFor({timeout:10000});
 const glass=parseNomadMeshes(glassNOM.bytes).meshes;
 assert.equal(glass.length,2);
 const pane=glass.find(p=>/Aqua[_ ]pane$/i.test(p.name)),marker=glass.find(p=>/Amber[_ ]marker$/i.test(p.name));
 assert(pane&&marker,'expected a separate pane and opaque backdrop');
 const paneMat=pane.glbPassthrough.nomadMaterial,markerMat=marker.glbPassthrough.nomadMaterial;
 assert.deepEqual([paneMat.material_type,paneMat.opacity,paneMat.two_sided],['blending',.42,1]);
 assert.deepEqual(paneMat.color,[.08,.65,.88]);assert.deepEqual(paneMat.textures,{});
 assert.deepEqual([markerMat.material_type,markerMat.opacity],['opaque',1]);assert.deepEqual(markerMat.color,[.9,.42,.04]);
 assert.equal(glassNOM.json.images?.length??0,0);
 assert.deepEqual(await download('#projectSaveBasicBtn'),glassProject,'glass export leaves the BoxLab project untouched');
 // One device practice scene exercises both contrasting stripe opacity and
 // its native NOM re-import/re-export, after an actual project Save/Open.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 const patternedStarter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 const patternFixture=await fs.readFile(path.join(root,'tests/fixtures/patterned-pane-1404.gltf'));
 const patternSource=JSON.parse(patternFixture);
 await importFile('Patterned glass.gltf',patternFixture);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),patternedStarter);
 const patternProject=await download('#projectSaveBasicBtn');
 await open(patternProject,/Opened .boxlab.*2 objects/);
 await openMenu();
 let refusedDownloads=0;const countRefusal=()=>refusedDownloads++;
 page.on('download',countRefusal);
 await page.locator('#exportGeometry [data-export-geometry="subd"]').tap();
 await page.locator('#exportShareBtn').tap();
 await page.locator('#exportDestinationNote').filter({hasText:/NOMAD export failed.*Patterned.*UVs no longer match/}).waitFor();
 assert.equal(refusedDownloads,0,'Evaluated refuses instead of downloading an opaque fallback');
 page.off('download',countRefusal);
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const patternBytes=await download('#exportShareBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/1 with colour texture transparency/}).waitFor();
 const assertPattern=bytes=>{
  const project=readNomadProject(bytes);
  assert.equal(project.json.meshes.length,2);
  const panel=project.json.meshes.find(m=>/Patterned[_ ]pane$/i.test(m.name));
  assert(panel?.faces_uv?.count>0,'pane needs its own UVs');
  const material=project.json.materials[panel.material],colour=contents(panel,project);
  assert.equal(project.json.images.length,1);
  assert.deepEqual([material.material_type,material.opacity,material.use_color_opacity,material.two_sided],['blending',.75,1,1]);
  assert.deepEqual(material.factorColor,[.82,.95,1]);
  assert.deepEqual(Buffer.from(colour.data),Buffer.from(patternSource.images[0].uri.split(',')[1],'base64'));
  assert.deepEqual([...new Set(inspectPNG(colour.data).rgba.filter((_,i)=>i%4===3))],[255,120,0,200]);
 };
 assertPattern(patternBytes);
 assert.deepEqual(await download('#projectSaveBasicBtn'),patternProject,'textured transparency leaves the editable source exact');
 if(process.env.BOXLAB_PATTERN_NOM_OUTPUT)await fs.writeFile(process.env.BOXLAB_PATTERN_NOM_OUTPUT,patternBytes);
 // Open in a fresh scene as a user would; importing beside the originals
 // correctly gives their names numerical suffixes in the object manager.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs);
 const nativeStarter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await importFile('Patterned round trip.nom',patternBytes);
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),nativeStarter);
 const nativePatternProject=await download('#projectSaveBasicBtn');
 await open(nativePatternProject,/Opened .boxlab.*2 objects/);
 assertPattern(await download('#exportShareBtn'));
 await page.locator('#exportDestinationNote').filter({hasText:/1 with colour texture transparency/}).waitFor();
 assert.deepEqual(await download('#projectSaveBasicBtn'),nativePatternProject,'native re-export leaves the project exact');
 // Export the re-opened native project using the regular File GLB button.
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await openMenu();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();
 await page.locator('#exportGeometry [data-export-geometry="subd"]').tap();
 await page.locator('#exportAsBtn').tap();
 await page.locator('#exportDestinationNote').filter({hasText:/Export failed.*GLB needs matching Base UVs/}).waitFor({state:'attached'});
 await openMenu();
 assert(await page.locator('#exportDestinationNote').isVisible());
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const patternGLB=await download('#exportAsBtn');
 await page.locator('#exportDestinationNote').filter({hasText:/kept Nomad finishes on 2 objects/}).waitFor({state:'attached'});
 await openMenu();
 assert(await page.locator('#exportDestinationNote').isVisible());
 const jsonSize=patternGLB.readUInt32LE(12),jsonGLB=JSON.parse(patternGLB.subarray(20,20+jsonSize).toString()),binGLB=patternGLB.subarray(28+jsonSize);
 const paneNode=jsonGLB.nodes.find(n=>/Patterned[_ ]pane$/i.test(n.name)),amberNode=jsonGLB.nodes.find(n=>/Amber[_ ]marker$/i.test(n.name));
 const paneMesh=jsonGLB.meshes[paneNode.mesh],amberMesh=jsonGLB.meshes[amberNode.mesh];
 const glbMaterial=(mesh)=>jsonGLB.materials[mesh.primitives[0].material];
 const pngGLB=jsonGLB.images[jsonGLB.textures[glbMaterial(paneMesh).pbrMetallicRoughness.baseColorTexture.index].source];
 const imageView=jsonGLB.bufferViews[pngGLB.bufferView];
 assert.ok(paneMesh.primitives.every(p=>Number.isInteger(p.attributes.TEXCOORD_0)));
 assert.deepEqual(glbMaterial(paneMesh).pbrMetallicRoughness.baseColorFactor,[.82,.95,1,.75]);
 assert.equal(glbMaterial(paneMesh).alphaMode,'BLEND');
 assert.equal(glbMaterial(paneMesh).doubleSided,true);
 assert.equal(pngGLB.mimeType,'image/png');
 assert.deepEqual(binGLB.subarray(imageView.byteOffset,imageView.byteOffset+imageView.byteLength),Buffer.from(patternSource.images[0].uri.split(',')[1],'base64'));
 assert.deepEqual(glbMaterial(amberMesh).pbrMetallicRoughness.baseColorFactor,[.9,.42,.04,1]);
 assert.equal(glbMaterial(amberMesh).alphaMode,'OPAQUE');
 assert.deepEqual(await download('#projectSaveBasicBtn'),nativePatternProject,'GLB export did not change the source');
 // Import BoxLab's GLB, then use File NOMAD again. Its group metadata is not a material.
 const resetScene=async()=>{
  await page.reload({waitUntil:'commit'});
  await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
  await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
  return page.evaluate(()=>__boxlabObjectManager.activeId);
 };
 const importPair=async(name,bytes)=>{
  const starter=await resetScene();
  await importFile(name,bytes);
  await page.waitForFunction(()=>__boxlabObjectManager.objects.length===3);
  await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),starter);
 };
 await importPair('01 - Striped return.glb',patternGLB);
 const returnProject=await download('#projectSaveBasicBtn');
 await open(returnProject,/Opened .boxlab.*2 objects/);
 const returned=await download('#exportShareBtn');
 assertPattern(returned);
 const returnedNOM=readNomadProject(returned);
 const returnedMarker=returnedNOM.json.meshes.find(m=>/Amber[_ ]marker$/i.test(m.name));
 assert.deepEqual(returnedNOM.json.materials[returnedMarker.material].color,[.9,.42,.04]);
 assert.deepEqual(await download('#projectSaveBasicBtn'),returnProject);

 // Same PNG intentionally used as opaque, so even its alpha-zero band must stay opaque.
 const opaqueSource=structuredClone(patternSource),opaque=opaqueSource.materials[0];
 opaque.alphaMode='OPAQUE';opaque.doubleSided=false;opaque.pbrMetallicRoughness.baseColorFactor[3]=1;
 await importPair('Opaque colour source.gltf',Buffer.from(JSON.stringify(opaqueSource)));
 const opaqueNom=await download('#exportShareBtn');
 await importPair('02 - Solid colour pane.nom',opaqueNom);
 await openMenu();
 await page.locator('#exportFormat [data-export-format="glb"]').tap();
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const opaqueGLB=await download('#exportAsBtn');
 const opaqueSize=opaqueGLB.readUInt32LE(12),opaqueJson=JSON.parse(opaqueGLB.subarray(20,20+opaqueSize).toString()),opaqueBin=opaqueGLB.subarray(28+opaqueSize);
 const on=opaqueJson.nodes.find(n=>/Patterned[_ ]pane$/i.test(n.name));
 const om=opaqueJson.materials[opaqueJson.meshes[on.mesh].primitives[0].material];
 const ov=opaqueJson.bufferViews[opaqueJson.images[opaqueJson.textures[om.pbrMetallicRoughness.baseColorTexture.index].source].bufferView];
 assert.equal(om.alphaMode,'OPAQUE');
 assert.deepEqual(om.pbrMetallicRoughness.baseColorFactor,[.82,.95,1,1]);
 assert.deepEqual(opaqueBin.subarray(ov.byteOffset,ov.byteOffset+ov.byteLength),Buffer.from(patternSource.images[0].uri.split(',')[1],'base64'));

 const cutoutSource=structuredClone(patternSource);
 const cm=cutoutSource.materials[0];
 cm.alphaMode='MASK';cm.alphaCutoff=.5;
 delete cm.pbrMetallicRoughness.baseColorTexture;
 const cutout=Buffer.from(JSON.stringify(cutoutSource));
 await importPair('03 - Cutout guard.gltf',cutout);
 const cutoutSaved=await download('#projectSaveBasicBtn');
 await openMenu();
 let cutoutDownloads=0;const countCutout=()=>cutoutDownloads++;
 page.on('download',countCutout);
 await page.locator('#exportShareBtn').tap();
 await page.locator('#exportDestinationNote').filter({hasText:/Patterned.*transparency or cutout.*GLB/}).waitFor({state:'attached'});
 await openMenu();assert(await page.locator('#exportDestinationNote').isVisible());
 assert.equal(cutoutDownloads,0);page.off('download',countCutout);
 assert.deepEqual(await download('#projectSaveBasicBtn'),cutoutSaved);
 if(process.env.BOXLAB_ROUNDTRIP_SAMPLE_DIR){
  const sample=process.env.BOXLAB_ROUNDTRIP_SAMPLE_DIR;
  await fs.mkdir(sample,{recursive:true});
  for(const [name,bytes] of [['01 - Striped return.glb',patternGLB],['02 - Solid colour pane.nom',opaqueNom],['03 - Cutout guard.gltf',cutout]])
   await fs.writeFile(path.join(sample,name),bytes);
 }
 console.log('1406–1408 File bundle: BoxLab striped GLB returns to NOM with exact RGBA, UVs and solid amber; opaque native PNG stays opaque in GLB; unsupported MASK refuses by name without a download or project edit.');
 assert.deepEqual(errors,[]);
 console.log('Equipment housing: File OBJ import, Inflate, Auto UV, Pencil layered paint, malformed Open refusal, reload/Open, byte-identical resave, painted NOM download and NOM reimport PASS. Three-part mixed-source assembly retains placement, polygons and the colour map after Save/Open and re-export. Nested GLB solids stay separate. In a seven-part File round trip, two same-name but distinct embedded glTF PNGs and the housing paint stay byte-identical. Mixed solids warn by name and leave the project unchanged. Layered NOM keeps its saved shape and reports omitted paint beside Import. Pencil opacity survives Save/Open and File NOM as an independent grayscale map. The uniform glTF pane stays at 42% opacity alongside the opaque marker. The striped PNG keeps RGBA bytes and opacity through File and a native NOM re-import. File GLB preserves the striped PNG and opaque amber material from native NOM, and refuses SubD without matching UVs.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
