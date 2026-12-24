import fs from 'node:fs/promises';import {makeChristmasLantern} from './christmas-lantern-1466.mjs';import {readNomadProject} from '../src/nomad-export-core.js';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabImportMesh&&globalThis.__boxlabExportAs);
 const openMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const closeMenu=async()=>{if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const source=await makeChristmasLantern(),cube=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;Object.defineProperty(navigator,'share',{value:undefined,configurable:true});});
 await openMenu();const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 await picker.setFiles({name:'Christmas Lantern.gltf',mimeType:'application/octet-stream',buffer:source});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===20);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),cube);
 const download=async button=>{await openMenu();const [f]=await Promise.all([page.waitForEvent('download'),page.locator(button).tap()]);return fs.readFile(await f.path());};
 const before=await download('#projectSaveBasicBtn');
 const check=async()=>{
  await openMenu();await page.locator('#checkExportCompatibility').tap();
  await page.waitForFunction(()=>!document.querySelector('#checkExportCompatibility').disabled&&document.querySelector('#exportCompatibilityResult').textContent.includes('Checked snapshot only'));
  return page.locator('#exportCompatibilityResult').textContent();
 };
 let downloads=0,listener=()=>downloads++;page.on('download',listener);
 let report=await check();console.log(report);
 assert.match(report,/NOM • Cannot export: .*Perforated.*cutout/i);assert.match(report,/GLB • Verified • 19 object/);assert.equal(downloads,0);
 page.off('download',listener);assert.deepEqual(await download('#projectSaveBasicBtn'),before);
 // Changed geometry invalidates the previous check; actual mapped evaluated
 // export still refuses. Base check should then report again.
 await openMenu();await page.locator('#exportGeometry [data-export-geometry="subd"]').tap();
 assert(await page.locator('#exportCompatibilityResult').isHidden());
 report=await check();assert.match(report,/GLB • Cannot export.*(UV|texture)/i);
 await page.locator('#exportGeometry [data-export-geometry="base"]').tap();
 await closeMenu();
 const screen=await page.evaluate(()=>__boxlabObjectManager.objects.find(o=>o.name.replaceAll('_',' ').includes('Perforated festive screen')).id);
 if(!await page.locator('#objectBrowserBtn').getAttribute('aria-expanded').then(v=>v==='true'))await page.locator('#objectBrowserBtn').tap();
 await page.locator('.outliner-row[data-object-id="'+screen+'"] .outliner-visibility').evaluate(button=>button.click());
 await page.waitForFunction(id=>__boxlabObjectManager.getObject(id).visible===false,screen);
 const hidden=await download('#projectSaveBasicBtn');
 downloads=0;page.on('download',listener);report=await check();console.log(report);
 assert.match(report,/NOM • Ready with warnings • 18 object/);assert.match(report,/Glowing[_ ]core.*AO omitted/);assert.match(report,/GLB • Verified • 18 object/);assert.equal(downloads,0);page.off('download',listener);
 assert.deepEqual(await download('#projectSaveBasicBtn'),hidden);
 const native=readNomadProject(await download('#exportShareBtn'));assert.equal(native.json.meshes.length,18);
 const bytes=await download('#exportAsBtn');assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.deepEqual(await download('#projectSaveBasicBtn'),hidden);
 assert.deepEqual(errors,[]);
 if(process.env.BOXLAB_LANTERN_OUTPUT)await fs.writeFile(process.env.BOXLAB_LANTERN_OUTPUT,source);
 console.log('Christmas Lantern actual File import, check both export formats, cutout refusal, AO warnings, hide screen, actual GLB/NOM and byte-exact Save PASS');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
