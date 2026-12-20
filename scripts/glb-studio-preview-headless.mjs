import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{
 try{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));
  if(file!==root&&!file.startsWith(root+path.sep))throw Error();
  if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
  let bytes=await fs.readFile(file);
  if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 page.setDefaultTimeout(45000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());
 const starter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 const fileMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const mode=async name=>{
  if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
  if(!await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
  await page.locator('#viewportRenderLooks [data-render="'+name+'"]').tap();
 };
 const read=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,sc=__boxlabBridgeState.scene,out={};
  sc.traverse(b=>{
   const kind=b.userData.kind;if(!['body','boxlab-inactive-body'].includes(kind))return;
   const o=m.objects.find(x=>x.id===(kind==='body'?m.activeId:b.userData.objectId));if(!o)return;
   const child=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);if(!child)return;
   const mat=child.material;
   out[o.name.replaceAll('_',' ').match(/(?:Uniform glass|Stripe glass|Opaque PNG|Amber back \d\d)$/i)?.[0]??o.name]={
    opacity:mat.opacity,transparent:mat.transparent,depthWrite:mat.depthWrite,hasMap:!!mat.map,
    castShadow:b.castShadow,cue:b.children.some(c=>c.userData.boxlabBackfaceCue&&c.visible),
    tint:mat.color.toArray()
   };
  });return out;
 });
 const waitSurfaces=async()=>{for(let i=0;i<100;i++){const r=await read();if(Object.keys(r).length===6)return r;await page.waitForTimeout(100);}
  assert.fail('Expected six visible surface overlays: '+JSON.stringify(await read()));
 };
 await fileMenu();
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 const specimen=process.env.BOXLAB_STUDIO_SPECIMEN||path.join(root,'tests/fixtures/studio-panes-1411.gltf');
 await chooser.setFiles({name:'BoxLab Studio panes.gltf',mimeType:'model/gltf+json',buffer:await fs.readFile(specimen)});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===7);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),starter);
 const save=async()=>{
  await fileMenu();const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);return fs.readFile(await file.path());
 };
 await mode('studio');
 const studio=await waitSurfaces();
 assert.ok(studio['Uniform glass'],JSON.stringify(studio));
 assert.deepEqual(studio['Uniform glass'],{opacity:.42,transparent:true,depthWrite:false,hasMap:false,castShadow:false,cue:false,tint:[.18,.78,.9]});
 assert.deepEqual(studio['Stripe glass'],{opacity:.75,transparent:true,depthWrite:false,hasMap:true,castShadow:false,cue:false,tint:[.82,.95,1]});
 assert.equal(studio['Opaque PNG'].transparent,false);assert.equal(studio['Opaque PNG'].opacity,1);assert(studio['Opaque PNG'].hasMap);
 for(const name of ['Amber back 01','Amber back 02','Amber back 03'])assert.deepEqual(studio[name].tint,[.9,.42,.04]);
 const before=await save();
 await mode('clay');assert.deepEqual(await read(),{});
 await mode('solid');const solid=await waitSurfaces();
 assert.equal(solid['Stripe glass'].opacity,.75);assert.equal(solid['Uniform glass'].opacity,.42);assert.equal(solid['Opaque PNG'].transparent,false);
 assert.deepEqual(await save(),before,'view changes cannot update the saved project');
 assert.deepEqual(errors,[]);
 console.log('Studio/Solid GLB finishes PASS: three pane styles and three tinted back blocks render on active/inactive bodies. Clay clears overlays, and Save stays byte-identical.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
