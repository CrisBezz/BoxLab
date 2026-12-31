import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,deviceScaleFactor:1,acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS|GL_INVALID|TypeError/.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>globalThis.__boxlabUVSurfaceSeams&&globalThis.__boxlabObjectHistory&&globalThis.__boxlabExportAs);

 const auto=n=>page.locator('[data-autouv="'+n+'"]'),next=n=>page.locator('[data-uv-next="'+n+'"]'),msg=page.locator('[data-uv-next-status]');
 let downloads=0;page.on('download',()=>downloads++);
 await page.locator('#uvModeBtn').tap();
 const state=()=>page.evaluate(()=>{const o=__boxlabObjectManager.activeObject(),m=__boxlabBridgeState.mesh;return JSON.stringify({geometry:[m.vertices.map(v=>v.toArray()),m.faces],uv:o.glbPassthrough?.uvCorners??null});});
 const before=await state();await auto('preview').tap();
 await page.waitForFunction(()=>!document.querySelector('[data-autouv="apply"]').hidden&&document.querySelector('[data-uv-review="phase"]').textContent.includes('not applied'));
 await next('paint').tap();assert.match(await msg.textContent(),/Finish or cancel/);
 await next('export').tap();assert.match(await msg.textContent(),/Finish or cancel/);assert.equal(await state(),before);assert.equal(await page.locator('#fileMenu').evaluate(e=>e.open),false);
 await auto('apply').tap();const mapped=await state();assert.notEqual(mapped,before);
 await next('paint').tap();await page.waitForFunction(()=>__boxlabViewportPaint?.active===true);
 assert.equal(await state(),mapped);await page.locator('[data-paint="workflow-uv"]').tap();await page.waitForFunction(()=>__boxlabUVTools?.active===true);
 assert.equal(await state(),mapped);await next('paint').tap();await page.waitForFunction(()=>__boxlabViewportPaint?.active===true);
 await page.locator('[data-paint="workflow-export"]').tap();await page.waitForFunction(()=>document.querySelector('#fileMenu').open===true&&!__boxlabViewportPaint.active);
 await page.waitForFunction(()=>{const r=document.querySelector('#fileExportHeading').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;});
 assert.equal(downloads,0);assert.equal(await state(),mapped);
 await page.locator('#checkExportCompatibility').tap();await page.waitForFunction(()=>document.querySelector('#exportCompatibilityResult').textContent.includes('Checked snapshot only'),{},{timeout:60000});
 const report=await page.locator('#exportCompatibilityResult').textContent();assert.match(report,/NOM • Ready/);assert.match(report,/GLB • Verified/);assert.equal(downloads,0);assert.equal(await state(),mapped);
 assert.deepEqual(errors,[]);console.log('UV > Paint > UV > Paint > Export: private unwrap guarded, actual existing Paint and File owners, verified NOM/GLB, no project change or download.');
}finally{await browser?.close();server.close();}
