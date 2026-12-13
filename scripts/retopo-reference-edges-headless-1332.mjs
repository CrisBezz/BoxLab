import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-reference-edges-1332.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer:await sample.body()});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabRetopo.active);
 await page.evaluate(()=>new Promise(resolve=>{
  let last='',stable=0;
  const frame=()=>{
   const camera=__boxlabBridgeState.camera;
   const token=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements].map(v=>v.toFixed(5)).join(',');
   stable=token===last?stable+1:0;last=token;
   if(stable>=5)resolve();else requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
 }));
 const render=await page.evaluate(()=>{
  const s=__boxlabBridgeState,r=document.querySelector('#viewport').getBoundingClientRect();
  const body=s.root.children.find(o=>o.userData.kind==='body');
  const lines=s.scene.getObjectByName('Retopo reference feature edges');
  const zAt=x=>.9+(x<0?.325:-.375)*x,v=s.mesh.vertices[0].clone();
  const points=[[0,-.97,.9],[-1,-.97,zAt(-1)],[-1.5,-.75,zAt(-1.5)],[-1.73,-.56,.26],
   [-.33,0,zAt(-.33)],[-.34,-.29,zAt(-.34)]];
  const xy=points.map(p=>{v.fromArray(p).project(s.camera);return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];});
  return {xy,sourceOwner:lines?.parent?.userData?.objectId,specialOnPatch:body.children.some(o=>o.name==='Retopo reference feature edges'),
   patchTint:body.material.color.getHex(),patchNormals:body.geometry.hasAttribute('retopoPatchNormal')};
 });
 assert.equal(render.sourceOwner,1);
 assert.equal(render.specialOnPatch,false);assert.equal(render.patchTint,0xf3b34a);assert.equal(render.patchNormals,false);
 const image=(await page.screenshot({scale:'css'})).toString('base64');
 const pixels=await page.evaluate(async({image,xy})=>{
  const shot=new Image();shot.src='data:image/png;base64,'+image;await shot.decode();
  const canvas=document.createElement('canvas');canvas.width=shot.width;canvas.height=shot.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(shot,0,0);
  return xy.map(([x,y])=>{
   const {data}=ctx.getImageData(Math.round(x)-2,Math.round(y)-2,5,5),out=[];
   for(let i=0;i<data.length;i+=4)out.push([data[i],data[i+1],data[i+2]]);
   return out;
  });
 },{image,xy:render.xy});
 const slate=some=>some.some(([r,g,b])=>r<122&&g<132&&b<145&&b>=r);
 assert(slate(pixels[0]),'the exposed fold on the grey reference should draw a feature line');
 assert(!slate(pixels[1]),'the coplanar reference grid must stay hidden');
 assert(!slate(pixels[2]),'the native reference quad fan must not draw a diagonal');
 assert(!slate(pixels[3]),'the hidden reference rim must not show through the front panel');
 assert(slate(pixels[4]),'the amber patch keeps its existing coplanar quad guide');
 assert(pixels[5].every(([r,g,b])=>r>190&&r>g+24&&g>b+40),'the patch keeps its existing unlit amber fill');
 const snap=()=>page.evaluate(()=>JSON.stringify(__boxlabObjectManager.objects.map(o=>[o.id,o.retopoReferenceId,o.mesh.vertices,o.mesh.faces])));
 const before=await snap();
 await page.locator('#retopoDone').tap();
 await page.waitForFunction(()=>!__boxlabRetopo.active&&!__boxlabBridgeState.scene.getObjectByName('Retopo reference feature edges'));
 assert.equal(await snap(),before);
 await page.locator('#retopoModeBtn').tap();
 await page.waitForFunction(()=>__boxlabRetopo.active&&__boxlabBridgeState.scene.getObjectByName('Retopo reference feature edges'));
 assert.equal(await snap(),before);assert.deepEqual(errors,[]);
 console.log('Native Open and rendered pixels: reference fold only, flat edges and hidden rim suppressed, original amber patch grid, Done and re-enter PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
