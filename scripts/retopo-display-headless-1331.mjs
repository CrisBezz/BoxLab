import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1366,height:900},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.());
 const name='retopo-surface-move-1328.boxlab',sample=await page.request.get(origin+'/tests/fixtures/'+name);assert(sample.ok());
 page.on('dialog',d=>d.accept());
 await page.locator('#projectOpenBasicInput').setInputFiles({name,mimeType:'application/octet-stream',buffer:await sample.body()});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabRetopo.active);
 const display=await page.evaluate(()=>{
  const s=__boxlabBridgeState,el=document.querySelector('#viewport'),r=el.getBoundingClientRect();
  const body=s.root.children.find(o=>o.userData.kind==='body');
  const project=v=>{
   const p=v.clone().project(s.camera);
   return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2];
  };
  const mid=(a,b)=>project(s.mesh.vertices[a].clone().lerp(s.mesh.vertices[b],.42));
  const sample=[
   mid(1,4), // steep inter-quad edge
   mid(3,4), // coplanar inter-quad edge
   mid(0,3), // boundary
   mid(0,4), // GPU triangle diagonal
   project(s.mesh.vertices[4].clone().lerp(s.mesh.vertices[0],.45).lerp(s.mesh.vertices[3],.25)),
   project(s.mesh.vertices[4].clone().lerp(s.mesh.vertices[2],.45).lerp(s.mesh.vertices[5],.25))
  ];
  return {sample,normals:body.geometry.getAttribute('retopoPatchNormal')?.count};
 });
 assert.equal(display.normals,24);
 const image=(await page.screenshot({scale:'css'})).toString('base64');
 const samples=await page.evaluate(async({image,points})=>{
  const screenshot=new Image();screenshot.src='data:image/png;base64,'+image;await screenshot.decode();
  const canvas=document.createElement('canvas');canvas.width=screenshot.width;canvas.height=screenshot.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(screenshot,0,0);
  return points.map(([x,y])=>{
   const {data}=ctx.getImageData(Math.round(x)-2,Math.round(y)-2,5,5),out=[];
   for(let i=0;i<data.length;i+=4)out.push([data[i],data[i+1],data[i+2]]);
   return out;
  });
 },{image,points:display.sample});
 const hasDark=sample=>sample.some(([r,g,b])=>r<90&&g<90&&b<100);
 const amber=sample=>sample.every(([r,g,b])=>r>160&&r>g+24&&g>b+30);
 assert(hasDark(samples[0]),'the fold line must be visible in the rendered pixels');
 assert(amber(samples[1]),'flat inner edge does not draw over the amber fill');
 assert(hasDark(samples[2]),'visible perimeter must retain its outline');
 assert(amber(samples[3]),'GPU fan diagonal does not show');
 assert(amber(samples[4])&&amber(samples[5]),'each face retains its amber tint');
 assert(Math.abs(samples[4][12][0]-samples[5][12][0])>=4,'light distinguishes the two face orientations');
 const before=await page.evaluate(()=>JSON.stringify(__boxlabBridgeState.mesh));
 await page.locator('#retopoDone').tap();
 await page.waitForFunction(()=>!__boxlabRetopo.active&&
  !__boxlabBridgeState.root.children.find(o=>o.userData.kind==='body').userData.boxlabRetopoCleanup);
 assert.equal(await page.evaluate(()=>JSON.stringify(__boxlabBridgeState.mesh)),before);
 assert.deepEqual(errors,[]);
 console.log('Native Open: visible fold above 25° and perimeter, suppressed flat edge and triangle diagonal, shaded colour and Done cleanup PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
