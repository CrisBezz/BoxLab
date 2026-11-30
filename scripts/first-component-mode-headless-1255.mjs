import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabVertexPickAssist);
 const point=async(kind)=>page.evaluate(kind=>{
  const s=globalThis.__boxlabBridgeState,m=s.mesh,r=document.querySelector('#viewport').getBoundingClientRect();
  const project=v=>{const p=v.clone().project(s.camera);return{x:r.left+(p.x*.5+.5)*r.width,y:r.top+(-p.y*.5+.5)*r.height};};
  const candidates=kind==='vertex'?m.vertices.map(project):kind==='edge'?m.edges().map(e=>project(m.vertices[e.a].clone().add(m.vertices[e.b]).multiplyScalar(.5))):m.faces.map((_,i)=>project(m.faceCenter(i)));
  for(const p of candidates){const e={clientX:p.x,clientY:p.y};if(kind==='vertex'&&globalThis.__boxlabVertexPickAssist.nearestVertexAt(p.x,p.y)?.d<=1)return p;if(kind==='edge'&&!globalThis.__boxlabVertexPickAssist.nearestVertexAt(p.x,p.y)&&globalThis.__boxlabSelectionBridge.pick('edge',e))return p;if(kind==='face'&&!globalThis.__boxlabVertexPickAssist.nearestVertexAt(p.x,p.y)&&!globalThis.__boxlabSelectionBridge.pick('edge',e)&&globalThis.__boxlabSelectionBridge.pick('face',e))return p;}
 },kind);
 for(const kind of ['vertex','edge','face']){
  await page.evaluate(()=>{document.querySelector('#selectionModes [data-mode="face"]').click();globalThis.__boxlabSelectionBridge.set('face',[]);});
  const p=await point(kind);assert(p,'visible '+kind+' candidate');await page.mouse.move(p.x,p.y);assert(await page.locator('#firstComponentHover').innerHTML(),'mouse hover preview');await page.evaluate(()=>globalThis.__boxlabFirstComponentSelection.clear());await page.locator('#viewport').dispatchEvent('pointermove',{pointerType:'pen',pointerId:77,isPrimary:true,buttons:0,pressure:0,clientX:p.x,clientY:p.y});assert(await page.locator('#firstComponentHover').innerHTML(),'zero-pressure Pencil hover preview');assert.equal(await page.evaluate(()=>globalThis.__boxlabSelectionBridge.mode()),'face','hover does not switch mode');assert.equal(await page.evaluate(()=>globalThis.__boxlabSelectionBridge.indices().length),0,'hover does not select');await page.mouse.click(p.x,p.y);await page.waitForTimeout(80);
  const result=await page.evaluate(()=>({mode:globalThis.__boxlabSelectionBridge.mode(),ids:globalThis.__boxlabSelectionBridge.indices(),lit:document.querySelector('#selectionModes button.active')?.dataset.mode}));
  console.log(kind,result);assert.equal(result.mode,kind);assert.equal(result.lit,kind);assert(result.ids.length);
 }
 assert.deepEqual(errors,[]);console.log('First component mode real browser PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
