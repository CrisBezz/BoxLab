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
 ['live.html',Buffer.from((await fs.readFile(path.join(root,'live.html'),'utf8')).replaceAll(vA,vB))],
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
let version=vA,fail=false,offline=false,denied=0,donorFetched=0,workerB=0,entryB=0;
const legacyPwa=await fs.readFile(path.join(root,'tests/fixtures/pwa-install-1491.js'));
const oldManifest={...original,assets:original.assets.map(([f,h,n])=>f==='src/pwa-install.js'?[f,crypto.createHash('sha256').update(legacyPwa).digest('hex'),legacyPwa.length]:[f,h,n])};
const legacy=await fs.readFile(path.join(root,'tests/fixtures/offline-sw-1488.js'));
const server=http.createServer(async(req,res)=>{
 try{
  if(offline){denied++;res.writeHead(503);res.end();return;}
  let u=new URL(req.url,'http://x'),file=decodeURIComponent(u.pathname.replace(/^\/BoxLab\//,''));
  if(file==='')file='index.html';
  if(file.startsWith('/')||file.split('/').includes('..'))throw Error('path');
  if(file==='src/templates/nomad-tube.nom')donorFetched++;
  if(version===vB&&!u.searchParams.has('_boxlab_offline')){if(file==='src/auto-unwrap-worker.js')workerB++;if(file==='live-uv-worker.js')entryB++;}
  if(fail&&version===vB&&file==='src/fonts/helvetiker_regular.typeface.json'&&u.searchParams.has('_boxlab_offline')){res.writeHead(503);res.end();return;}
  const bytes=file==='offline-sw.js'?legacy:file==='offline-manifest.json'?Buffer.from(JSON.stringify(version===vA?oldManifest:next)):version===vA&&file==='src/pwa-install.js'?legacyPwa:version===vB&&changed.has(file)?changed.get(file):await fs.readFile(path.join(root,file));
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
 const boot=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs&&document.querySelector('[data-offline-prepare]')).catch(async e=>{console.error('Boot state',page.url(),await page.title(),await page.locator('body').innerText().then(v=>v.slice(0,300)));throw e});};
 const menu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const close=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const download=async sel=>{await menu();const[dl]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);const bytes=await fs.readFile(await dl.path());await close();return bytes;};
 const note=page.locator('[data-offline-note]');
 const prepare=async ok=>{await menu();await page.locator('[data-offline-prepare]').tap();await note.filter({hasText:ok?/Offline ready|New build downloaded/:/Download not completed/}).waitFor({timeout:240000});console.log('Preparation:',await note.textContent());};
 const opened=async v=>{await menu();await page.locator('[data-offline-open]').tap();console.log('Open requested',v);await page.waitForURL(u=>u.searchParams.get('offline-release')===v,{waitUntil:'commit'});await page.waitForLoadState('load');
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabReleaseVersion?.version===v&&document.querySelector('#appVersion')?.textContent==='v'+v&&document.title==='BoxLab v'+v,v);};

 await boot(); await prepare(true); await opened(vA);
 assert(await page.evaluate(()=>!!navigator.serviceWorker.controller));
 version=vB;
 // Reproduce the old Open live online button: index.html plus a cache nonce
 // is redirected right back to the prepared A by the real old worker.
 await page.goto(origin+'index.html?build='+vB+'&_reload=legacy-trap',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.(),vA);
 assert.equal(new URL(page.url()).searchParams.get('offline-release'),vA);
 console.log('Legacy 1488 worker reproduced: old index.html online path stays pinned to A');
 await menu();await page.locator('[data-offline-live]').tap();
 await page.waitForURL(u=>u.pathname.endsWith('/live.html'),{waitUntil:'commit'});
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabReleaseVersion?.version===v&&document.querySelector('#appVersion')?.textContent==='v'+v,vB);
 assert.equal(new URL(page.url()).searchParams.has('offline-release'),false);
 assert(await page.evaluate(()=>!!navigator.serviceWorker.controller),'Legacy worker remains installed');
 const font=await page.evaluate(async()=>await(await fetch('./src/fonts/helvetiker_regular.typeface.json')).text());
 assert(font.endsWith('\n  '),'new online resource must be B, not cached A');
 console.log('Legacy worker still installed, online B shell and lazy font exact');
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('[data-autouv="preview"]').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden);
 assert(entryB>0,'online-only worker network entry');assert(workerB>0,'actual worker code served online, not old cached asset');
 await page.locator('[data-autouv="cancel"]').tap();await page.locator('#meshHealthClose').tap();
 assert.equal(parseNomadMeshes(await download('#exportShareBtn')).meshes[0].mesh.faces.length,6);
 console.log('Actual new live.html button bypassed legacy worker A; exact B shell, font, UV worker and NOM export PASS');
 const project=await download('#projectSaveBasicBtn');
 const draftBytes=[...project];
 await page.evaluate(async bytes=>{const {openRecoveryStore}=await import('./src/project-recovery.js');await openRecoveryStore(indexedDB).write({id:'migration-draft-test',revision:1,name:'Saved migration test',updated:Date.now(),blob:new Blob([new Uint8Array(bytes)])},0);},draftBytes);
 const originalKeys=await page.evaluate(()=>caches.keys());
 const other=await context.newPage();other.setDefaultTimeout(60000);await other.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await other.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.());
 await menu();await page.locator('[data-offline-migrate]').tap();
 await note.filter({hasText:/Close other BoxLab editor tabs/}).waitFor();
 assert(await page.evaluate(async()=>!!await navigator.serviceWorker.getRegistration(location.origin+'/BoxLab/')));
 await other.close();
 await page.locator('[data-offline-migrate]').tap();
 await page.waitForURL(origin,{waitUntil:'commit'});
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabReleaseVersion?.version===v,vB);
 assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),false);
 assert.equal(await page.evaluate(async()=>!!await navigator.serviceWorker.getRegistration(location.origin+'/BoxLab/')),false);
 assert.equal(await page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration(location.origin+'/BoxLab/offline/'))?.active),true);
 assert.deepEqual((await page.evaluate(()=>caches.keys())).sort(),originalKeys.sort());
 const retainedDraft=await page.evaluate(async()=>{const {openRecoveryStore}=await import('./src/project-recovery.js');const d=(await openRecoveryStore(indexedDB).list()).find(d=>d.id==='migration-draft-test');return [...new Uint8Array(await d.blob.arrayBuffer())];});assert.deepEqual(retainedDraft,draftBytes);
 console.log('Legacy migration retires only old scope, cache names unchanged, public root exact B');
 await opened(vA);
 assert(new URL(page.url()).pathname.endsWith('/offline/index.html'));
 offline=true;await context.setOffline(true);await page.goto(origin+'offline/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.(),vA);
 assert.equal(await page.locator('#appVersion').textContent(),'v'+vA);
 await page.locator('#selectionModes [data-mode="object"]').tap();
 await page.evaluate(()=>__boxlabUVTools.open());
 await page.locator('[data-autouv="preview"]').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden);
 await page.locator('[data-autouv="cancel"]').tap();await page.locator('#meshHealthClose').tap();
 assert.equal(parseNomadMeshes(await download('#exportShareBtn')).meshes[0].mesh.faces.length,6);
 offline=false;await context.setOffline(false);
 const fresh=await context.newPage();fresh.setDefaultTimeout(60000);await fresh.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await fresh.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabObjectManager?.activeObject?.(),vB);
 assert.equal(await fresh.evaluate(()=>!!navigator.serviceWorker.controller),false);
 assert.deepEqual(errors,[]);
 console.log('Retained A offline cold boot, lazy UV and real NOM pass; public B remains independent');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
