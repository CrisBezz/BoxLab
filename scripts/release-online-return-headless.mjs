import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const A=JSON.parse(await fs.readFile(path.join(root,'version.json'),'utf8')).version,B=A.replace(/\d+$/,n=>String(Number(n)+1));
let latest=A;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{
 let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error('path');if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
 let bytes=await fs.readFile(file);
 if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));
 if(latest!==A&&!file.includes('/node_modules/')&&/\.(html|js|json)$/.test(file))bytes=Buffer.from(bytes.toString().replaceAll(A,latest));
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const origin='http://127.0.0.1:'+server.address().port;
 const boot=async(page,version)=>{await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(v=>__boxlabObjectManager?.activeObject?.()&&__boxlabReleaseVersion?.version===v&&__boxlabProjectRecovery&&!__boxlabProjectRecovery.blocksReload(),version);};
 const check=async(page,v)=>{await page.waitForFunction(v=>globalThis.__boxlabLoadedShellVersion===v&&globalThis.__boxlabReleaseVersion?.version===v&&document.querySelector('#appVersion')?.textContent==='v'+v&&document.title==='BoxLab v'+v&&globalThis.__boxlabObjectManager?.activeObject?.(),v);};
 const clean=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),p=await clean.newPage();await boot(p,A);const start=p.url();
 latest=B;
 // Exercise the actual pageshow/visibility owner, not an artificial relabel.
 await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));
 await check(p,B);assert.notEqual(p.url(),start);assert.equal(new URL(p.url()).searchParams.get('build'),B);
 await clean.close();
 latest=A;
 const loaded=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),q=await loaded.newPage();q.on('dialog',d=>d.accept());q.on('pageerror',e=>console.log('page error',e.message));await boot(q,A);
 const sample=await fs.readFile(path.join(root,'tests/fixtures/retopo-transition-practice.boxlab'));
 await q.locator('#projectOpenBasicInput').setInputFiles({name:'Working model.boxlab',mimeType:'application/octet-stream',buffer:sample});
 await q.waitForFunction(()=>__boxlabProjectRecovery.blocksReload()&&document.querySelector('#projectAuditResult')?.textContent.startsWith('Opened .boxlab')).catch(async e=>{console.log(await q.evaluate(()=>({status:document.querySelector('#projectAuditResult')?.textContent,recovery:__boxlabProjectRecovery?.status,blocked:__boxlabProjectRecovery?.blocksReload()})));throw e;});
 const snapshot=()=>q.evaluate(()=>JSON.stringify(__boxlabObjectManager.objects.map(o=>({id:o.id,name:o.name,mesh:o.mesh}))));
 const before=await snapshot(),old=q.url();
 latest=B;await q.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));await q.waitForFunction(v=>__boxlabReleaseVersion.latest===v,B);await q.waitForTimeout(750);
 assert.equal(q.url(),old);await check(q,A);assert.equal(await snapshot(),before);
 await loaded.close();
 console.log('Clean online tab return navigates to the actual new shell; opened project remains exact while newer version is detected PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
