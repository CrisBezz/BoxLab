// Actual File menu and native exporter. Mock only OS file-sharing choice;
// Chromium cannot certify Nomad is installed or shown on a real iPad.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {makeUVTilePractice} from './uv-tile-practice-1461.mjs';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
const root=path.resolve(new URL('..',import.meta.url).pathname),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error('path');
 if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
 let bytes=await fs.readFile(file);
 if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,acceptDownloads:true});
 await context.addInitScript(()=>{
  const state=globalThis.__shareMock={mode:'accept',active:true,calls:[]};
  Object.defineProperty(navigator,'userActivation',{value:{get isActive(){return state.active;}},configurable:true});
  Object.defineProperty(navigator,'canShare',{value:({files})=>state.mode==='unsupported'?false:state.mode==='generic'?files[0].type==='application/octet-stream':true,configurable:true});
  Object.defineProperty(navigator,'share',{value:async({files})=>{
   const file=files[0];if(!state.active)throw new DOMException('Expired','NotAllowedError');
   const bytes=Array.from(new Uint8Array(await file.arrayBuffer()));state.calls.push({name:file.name,type:file.type,bytes});
   if(state.mode==='cancel')throw new DOMException('Cancelled','AbortError');
   if(state.mode==='deny')throw new DOMException('Denied','NotAllowedError');
  },configurable:true});
 });
 const page=await context.newPage(),errors=[],downloads=[];
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.on('download',d=>downloads.push(d));
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabExportAs?.nomadTemplateReady&&document.querySelector('#openInNomadBtn'));
 const open=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const button=page.locator('#openInNomadBtn'),note=page.locator('#exportDestinationNote');
 const tap=async()=>{await open();await button.tap();await page.waitForFunction(()=>!document.querySelector('#openInNomadBtn').disabled);};
 const call=async()=>page.evaluate(()=>__shareMock.calls.at(-1));
 const count=async()=>page.evaluate(()=>__shareMock.calls.length);
 const mock=async(mode,active=true)=>page.evaluate(([mode,active])=>Object.assign(__shareMock,{mode,active}),[mode,active]);
 const download=async sel=>{await open();const [file]=await Promise.all([page.waitForEvent('download'),page.locator(sel).tap()]);return {name:file.suggestedFilename(),bytes:await fs.readFile(await file.path())};};
 const base=await download('#exportShareBtn');assert.match(base.name,/\.nom$/);
 await tap();assert.equal(await count(),1);let shared=await call();assert.equal(shared.name,base.name);assert.equal(shared.type,'application/x-nomad-sculpt');assert.deepEqual(Buffer.from(shared.bytes),base.bytes);assert.equal(parseNomadMeshes(Uint8Array.from(shared.bytes)).meshes[0].mesh.faces.length,6);assert.match(await note.textContent(),/choose Nomad/i);
 assert.equal(downloads.length,1,'successful share must not also download');
 await mock('cancel');await tap();assert.equal(downloads.length,1);assert.match(await note.textContent(),/cancelled/);
 await mock('unsupported');const unsupported=await download('#openInNomadBtn');assert.deepEqual(unsupported.bytes,base.bytes);assert.match(await note.textContent(),/download/i);
 await mock('generic');await tap();shared=await call();assert.equal(shared.type,'application/octet-stream');assert.deepEqual(Buffer.from(shared.bytes),base.bytes);
 // Delay/expired activation: the next trusted tap reuses the exact prepared
 // bytes. No automatic second share, no downloads or changed mesh.
 await mock('accept',false);const n=await count(),d=downloads.length;await tap();assert.equal(await count(),n);assert.equal(downloads.length,d);assert.equal(await button.textContent(),'Share prepared NOM');
 await mock('accept');await tap();assert.equal(await count(),n+1);assert.deepEqual(Buffer.from((await call()).bytes),base.bytes);assert.equal(await button.textContent(),'Open in Nomad');
 await mock('deny');await tap();assert.equal(await button.textContent(),'Share prepared NOM');const denied=await download('#openInNomadBtn');assert.deepEqual(denied.bytes,base.bytes);
 // Changing a file name cancels the prepared receipt, next action rebuilds.
 await mock('accept',false);await tap();assert.equal(await button.textContent(),'Share prepared NOM');await page.locator('#exportFileName').fill('Fresh snapshot');assert.equal(await button.textContent(),'Open in Nomad');await mock('accept');await tap();assert.equal((await call()).name,'Fresh snapshot.nom');
 // Real imported native texture payload through legacy and direct routes.
 const old=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await open();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 await chooser.setFiles({name:'Repeat Brick.nom',mimeType:'application/octet-stream',buffer:(await makeUVTilePractice()).nom});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),old);
 const material=await download('#exportShareBtn');const before=parseNomadMeshes(material.bytes).meshes[0].glbPassthrough;assert(before.images.length>=2);
 await mock('accept');await context.setOffline(true);await tap();shared=await call();assert.deepEqual(Buffer.from(shared.bytes),material.bytes);assert.equal(parseNomadMeshes(Uint8Array.from(shared.bytes)).meshes[0].glbPassthrough.images.length,before.images.length);
 assert.deepEqual(errors,[]);
 console.log('Nomad handoff PASS: actual cube/texture bytes equal legacy download, direct share, cancel, generic MIME, fresh tap, refusal fallback, rename invalidates, offline share');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
