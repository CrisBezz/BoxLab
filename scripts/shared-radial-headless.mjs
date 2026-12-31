import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const viewport of [{width:1366,height:900},{width:1024,height:768}]){
  const page=await browser.newPage({viewport,hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>globalThis.__boxlabSelectionBridge&&globalThis.__boxlabTotalGizmo&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabNativeNomad);
  const sample=await page.request.get('http://127.0.0.1:'+server.address().port+'/tests/fixtures/component-brush-1337.boxlab');assert(sample.ok());
  await page.locator('#projectOpenBasicInput').setInputFiles({name:'component-brush-1337.boxlab',mimeType:'application/octet-stream',buffer:await sample.body()});await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.startsWith('Opened .boxlab')&&__boxlabBridgeState.mesh.vertices.length===25);
  const hub=page.locator('#totalGizmo'),slots=new Map();
  for(const mode of ['vertex','edge','face','object']){
   console.log('checking',viewport.width,mode);
   await page.locator('#selectionModes [data-mode="'+mode+'"]').tap();
   await page.waitForFunction(mode=>__boxlabSelectionBridge.mode()===mode,mode);
   if(mode!=='object')await page.evaluate(mode=>__boxlabSelectionBridge.set(mode,[mode==='vertex'?12:5]),mode);
   else {await page.evaluate(()=>__boxlabObjectSelection.select([__boxlabObjectManager.activeId]));await page.waitForFunction(()=>document.querySelector('#totalGizmo').dataset.hubState==='transform');}
   await page.waitForFunction(()=>document.querySelector('#totalGizmo').style.display!=='none');
   if(await hub.getAttribute('data-hub-state')!=='transform')await hub.locator('.tg-activator').tap();
   await hub.locator('[data-gizmo-action="tools"]').tap();
   const ring=hub.locator('.tg-tool-ring[data-ring-mode="'+mode+'"]');await ring.waitFor({state:'visible'});
   const rows=await ring.evaluate(el=>{const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;return [...el.querySelectorAll('.tg-tool-sector')].map(b=>{const t=b.getBoundingClientRect();return {label:b.textContent.trim(),target:b.dataset.toolTarget,x:t.x+t.width/2-cx,y:t.y+t.height/2-cy,w:t.width,h:t.height};});});
   assert.equal(rows.length,({vertex:16,edge:25,face:25,object:16})[mode]);
   for(const r of rows){
    if(slots.has(r.label)){const old=slots.get(r.label);assert(Math.abs(r.x-old.x)<.1&&Math.abs(r.y-old.y)<.1,`${mode} ${r.label} differs from shared position`);}
    else slots.set(r.label,r);
    for(const q of rows)if(q!==r)assert(Math.abs(r.x-q.x)+.01>=(r.w+q.w)/2||Math.abs(r.y-q.y)+.01>=(r.h+q.h)/2,`${mode}: ${r.label} overlaps ${q.label}`);
   }
   if(mode==='edge'||mode==='object'){
    const before=await page.evaluate(()=>__boxlabObjectManager.objects.length);
    await ring.locator('[data-tool-target="#tubeNetworkBtn"]').tap();
    await page.waitForSelector('#nativeNomadControls',{state:'visible'});
    await page.waitForFunction(()=>!document.querySelector('#nativeNomadApply').disabled);
    assert.match(await page.locator('#nativeNomadHint').textContent(),mode==='edge'?/1 live tube/:/40 live tubes/);
    await page.locator('#nativeNomadCancel').tap();assert.equal(await page.evaluate(()=>__boxlabObjectManager.objects.length),before);
   }else await ring.locator('.tg-tool-center').tap();
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS shared radial coordinates and Tube launch/cancel at '+viewport.width+'x'+viewport.height);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
