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
  assert.match(file.suggestedFilename(),button==='#projectSaveBasicBtn'?/\.boxlab$/:/\.nom$/);
  return fs.readFile(await file.path());
 };
 const saved=await download('#projectSaveBasicBtn');
 const audit=page.locator('#projectAuditResult');
 const open=async(buffer,expected)=>{
  await openMenu();
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'Equipment housing.boxlab',mimeType:'application/octet-stream',buffer});
  await audit.filter({hasText:expected}).waitFor();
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
 assert.deepEqual(errors,[]);
 console.log('Equipment housing: File OBJ import, Inflate, Auto UV, Pencil layered paint, malformed Open refusal, reload/Open, byte-identical resave, painted NOM download and NOM reimport PASS.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
