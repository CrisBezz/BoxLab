import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const original=JSON.parse(await fs.readFile(path.join(root,'offline-manifest.json'),'utf8'));
const vA=original.version,vB=vA.replace(/\d+$/,n=>String(Number(n)+1));
const changed=new Map([
 ['index.html',Buffer.from((await fs.readFile(path.join(root,'index.html'),'utf8')).replaceAll(vA,vB))],
 ['version.json',Buffer.from(JSON.stringify({version:vB})+'\n')],
 ['src/fonts/helvetiker_regular.typeface.json',Buffer.concat([await fs.readFile(path.join(root,'src/fonts/helvetiker_regular.typeface.json')),Buffer.from('\n  ')])]
]);
// The synthetic B must mirror real release pin propagation, including the
// Face workflow's secondary release-version import. Otherwise B loads both
// old and new module URLs and races legacy footer writers unnecessarily.
for(const [file] of original.assets){
 if(!file.startsWith('src/')||!file.endsWith('.js'))continue;
 const text=await fs.readFile(path.join(root,file),'utf8');
 if(text.includes(vA))changed.set(file,Buffer.from(text.replaceAll(vA,vB)));
}
const next={...original,version:vB,assets:original.assets.map(([file,hash,size])=>changed.has(file)?[file,crypto.createHash('sha256').update(changed.get(file)).digest('hex'),changed.get(file).length]:[file,hash,size])};
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
let version=vA,fail=false,offline=false,denied=0,donorFetched=0;
const server=http.createServer(async(req,res)=>{
 try{
  if(offline){denied++;res.writeHead(503);res.end();return;}
  let u=new URL(req.url,'http://x'),file=decodeURIComponent(u.pathname.replace(/^\/BoxLab\//,''));
  if(file==='')file='index.html';
  if(file.startsWith('/')||file.split('/').includes('..'))throw Error('path');
  if(file==='src/templates/nomad-tube.nom')donorFetched++;
  if(fail&&version===vB&&file==='src/fonts/helvetiker_regular.typeface.json'&&u.searchParams.has('_boxlab_offline')){res.writeHead(503);res.end();return;}
  const bytes=file==='offline-manifest.json'?Buffer.from(JSON.stringify(version===vA?original:next)):version===vB&&changed.has(file)?changed.get(file):await fs.readFile(path.join(root,file));
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-certificate-errors']});
 const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true,ignoreHTTPSErrors:true});
 await context.addInitScript(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 const page=await context.newPage();page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Page',e.message)});page.on('requestfailed',r=>{if(!offline)console.error('Failed',r.url(),r.failure())});page.on('dialog',d=>d.accept());
 const cdn='https://cdn.jsdelivr.net/npm/three@0.179.1/';
 // Real SW fetch requests use the exact same pinned npm package bytes. Route
 // CDN requests here where browser network access is constrained; manifest
 // checksums were generated independently from the lockfile package.
 await context.route(cdn+'**',async route=>{
  if(offline){await route.abort();return;}
  const file=route.request().url().slice(cdn.length).split('?')[0];
  await route.fulfill({status:200,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await fs.readFile(path.join(root,'node_modules/three',file))});
 });
 const origin='http://127.0.0.1:'+server.address().port+'/BoxLab/';
 const boot=async()=>{await page.goto(offline?origin+'offline/':origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs&&document.querySelector('[data-offline-prepare]')).catch(async e=>{console.error('Boot state',page.url(),await page.title(),await page.locator('body').innerText().then(v=>v.slice(0,300)));throw e});};
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const close=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async sel=>{await menu();const[dl]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);const bytes=await fs.readFile(await dl.path());await close();return bytes;};
 const note=page.locator('[data-offline-note]');
 const prepare=async ok=>{await menu();await page.locator('[data-offline-prepare]').tap();await note.filter({hasText:ok?/Offline ready|New build downloaded/:/Download not completed/}).waitFor({timeout:240000});console.log('Preparation:',await note.textContent());};
 const opened=async v=>{await menu();await page.locator('[data-offline-open]').tap();console.log('Open requested',v);await page.waitForURL(u=>u.searchParams.get('offline-release')===v,{waitUntil:'commit'});await page.waitForLoadState('load');
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabReleaseVersion?.version===v&&document.querySelector('#appVersion')?.textContent==='v'+v&&document.title==='BoxLab v'+v,v);};
 await boot();console.log('Online editor boot PASS');
 await page.waitForFunction(()=>globalThis.__boxlabExportAs?.nomadTemplateReady);
 assert(donorFetched>0);
 offline=true;await context.setOffline(true);
 const nom=await download('#exportShareBtn');assert.equal(parseNomadMeshes(nom).meshes[0].mesh.faces.length,6);
 console.log('First NOM export from already-open editor with network disabled PASS');
 offline=false;await context.setOffline(false);
 await prepare(true);
 assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller),null);
 await opened(vA);console.log('Opened prepared online copy',page.url());
 offline=true;await context.setOffline(true);
 await boot();console.log('Cold offline boot',page.url());assert(new URL(page.url()).pathname.includes('/offline/')&&new URL(page.url()).searchParams.has('offline-release'));
 assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);
 // MM1: a truly cold procedural Worker must also resolve from the sealed
 // release, with network physically disabled, then produce a real native draft.
 await page.locator('#selectionModes [data-mode="object"]').tap();await page.locator('#uvModeBtn').tap();
 await page.locator('[data-material-open]').tap();await page.waitForFunction(()=>!document.querySelector('[data-material-apply]').disabled);
 await page.locator('[data-procedural-open]').tap();await page.waitForFunction(()=>document.querySelector('[data-proc-status]').textContent.startsWith('Preview ready'));
 await page.locator('[data-proc-use]').tap();await page.waitForFunction(()=>!document.querySelector('[data-material-apply]').disabled&&document.querySelector('[data-slot="color"] small').textContent.includes('1024×1024'));
 await page.locator('[data-material-cancel]').tap();await page.locator('#meshHealthClose').tap();
 assert.equal(await page.evaluate(()=>__boxlabObjectManager.activeObject().glbPassthrough.source),'boxlab');
 console.log('Cold offline procedural Worker, 1K material and Cancel PASS');
 // First lazy Text and UV worker after cold offline relaunch.
 await page.locator('#selectionModes [data-mode="object"]').tap();
 const cube=await download('#projectSaveBasicBtn');
 await page.locator('#outlinerAddBtn').evaluate(n=>n.click());
 await page.locator('[data-primitive="text"]').evaluate(n=>n.click());
 await page.waitForFunction(()=>{const a=document.querySelector('[data-add-action="apply"]');return a&&!a.disabled;});
 await page.locator('[data-add-action="apply"]').evaluate(n=>n.click());
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Text test restore.boxlab',mimeType:'application/octet-stream',buffer:cube});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.includes('Opened .boxlab')&&__boxlabObjectManager.objects.length===1);await close();
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('[data-autouv="preview"]').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden);
 await page.locator('[data-autouv="cancel"]').tap();
 await page.locator('#meshHealthClose').tap();
 const saved=await download('#projectSaveBasicBtn');
 await menu();await page.locator('#projectOpenBasicInput').setInputFiles({name:'Offline cube.boxlab',mimeType:'application/octet-stream',buffer:saved});
 await page.waitForFunction(()=>document.querySelector('#projectAuditResult').textContent.includes('Opened .boxlab'));await close();
 assert.equal(parseNomadMeshes(await download('#exportShareBtn')).meshes[0].mesh.faces.length,6);
 await menu();await page.locator('#exportFormat [data-export-format="glb"]').tap();await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 const glb=await download('#exportAsBtn');assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(8),glb.length);
 console.log('Prepared cold relaunch / font / real UV worker / Save Open / NOM GLB PASS');
 offline=false;await context.setOffline(false);version=vB;fail=true;
 await prepare(false);
 assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);
 offline=true;await context.setOffline(true);await boot();
 assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);
 assert.equal(parseNomadMeshes(await download('#exportShareBtn')).meshes[0].mesh.faces.length,6);
 console.log('Incomplete release B leaves release A working offline PASS');
 offline=false;await context.setOffline(false);fail=false;
 await prepare(true);assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);
 const other=await context.newPage();await other.goto(origin,{waitUntil:'domcontentloaded'});
 await other.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.());
 assert.equal(new URL(other.url()).searchParams.has('offline-release'),false);
 assert.equal(await other.locator('#appVersion').textContent(),'v'+vB,'online visit must receive the live shell while the prepared A remains active');
 const onlineFont=await other.evaluate(async()=>await (await fetch('./src/fonts/helvetiker_regular.typeface.json')).text());
 assert(onlineFont.endsWith('\n  '),'online visit must not mix release A lazy assets');

 await menu();await page.locator('[data-offline-open]').tap();await note.filter({hasText:/Close other BoxLab editor tabs/}).waitFor();
 assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);await other.close();
 console.log('Other open editor blocks release activation PASS');
 await opened(vB);assert.equal(await page.locator('#appVersion').textContent(),'v'+vB);
 offline=true;await context.setOffline(true);await boot();
 const newFont=await page.evaluate(async()=>await (await fetch('./src/fonts/helvetiker_regular.typeface.json')).text());
 assert(newFont.endsWith('\n  '));assert.equal(await page.locator('#appVersion').textContent(),'v'+vB);
 assert.deepEqual(errors,[]);
 console.log('Coherent explicit switch to B with matching lazy font PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
