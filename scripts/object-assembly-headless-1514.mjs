import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const root=path.resolve(new URL('..',import.meta.url).pathname),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');let bytes=await fs.readFile(file);if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(75000);

 const origin='http://127.0.0.1:'+server.address().port;await page.goto(origin);await page.waitForFunction(()=>globalThis.__boxlabObjectManager?.activeObject?.()&&globalThis.__boxlabSurfaceDistribution&&globalThis.__boxlabTotalGizmo);

 await page.locator('#selectionModes [data-mode="object"]').tap();
 const show=async()=>{if(!await page.locator('#objectBrowserPanel').isVisible())await page.locator('#objectBrowserBtn').tap();if(!await page.locator('#objectsDrawer').evaluate(n=>n.open))await page.locator('#objectsDrawer > summary').tap();};
 const add=async type=>{await show();await page.locator('#outlinerAddBtn').tap();await page.locator('#primitiveAddPanel').waitFor({state:'visible'});await page.locator('[data-primitive="'+type+'"]').tap();await page.locator('[data-add-action="apply"]').tap();await page.locator('#primitiveAddPanel').waitFor({state:'hidden'});};
 const snapshot=()=>page.evaluate(()=>{const h=__boxlabObjectHistory.capture();return {active:h.activeId,selected:h.selected,objects:h.objects.map(o=>({id:o.id,name:o.name,verts:o.mesh.vertices.map(v=>v.toArray()),faces:o.mesh.faces,uv:o.glbPassthrough,groups:o.mesh.faceGroups,recipe:o.architectureRecipe,sourceId:o.sourceId||null})),undo:__boxlabHistory.undoStack.length};});
 await add('wedge');
 const original=await snapshot();assert.equal(original.objects.length,2);assert.equal(original.objects[1].recipe.type,'wedge');assert(original.objects[0].uv);assert(!original.objects[1].uv);
 const launch=async()=>{await page.waitForFunction(()=>!document.querySelector('#totalGizmo').hidden);await page.locator('#totalGizmo [data-gizmo-action="tools"]').tap();await page.locator('#totalGizmo [data-tool-target="#surfaceDistributionLaunchBtn"]').tap();await page.locator('#surfaceDistributionSession').waitFor({state:'visible'});};
 const ready=async()=>{await page.waitForFunction(()=>!document.querySelector('#distributionApply').disabled);};
 await launch();
 console.log('Wedge preview',await page.locator('#distributionStatus').textContent());
 await ready();assert(!await page.locator('#distributionLinked').isChecked());assert(await page.locator('#distributionLinked').isDisabled());
 assert.equal(await page.locator('#distributionTarget').inputValue(),String(original.objects[0].id));
 await page.locator('#distributionCount').fill('3');await page.locator('#distributionSize').fill('25');await ready();
 await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5);
 const placed=await snapshot();assert.deepEqual(placed.objects.slice(0,2),original.objects);assert(placed.objects.slice(2).every(o=>!o.sourceId&&!o.recipe&&o.verts.length===original.objects[1].verts.length));
 assert.equal(placed.undo,1);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 assert.deepEqual((await snapshot()).objects,original.objects);
 // Reverse source and target from the same real Add+ scene.
 await launch();await page.locator('#distributionSource').selectOption('scene:'+original.objects[0].id);await ready();assert.equal(await page.locator('#distributionTarget').inputValue(),String(original.objects[1].id));
 await page.locator('#distributionCount').fill('2');await ready();await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);
 const reversed=await snapshot();assert.deepEqual(reversed.objects.slice(0,2),original.objects);assert(reversed.objects.slice(2).every(o=>JSON.stringify(o.uv)===JSON.stringify(original.objects[0].uv)));
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 // Mixed native UV Cube and unmapped Wedge: actual outliner Multi + Join.
 await show();if(!await page.locator('#outlinerMultiSelectBtn').evaluate(n=>n.getAttribute('aria-pressed')==='true'))await page.locator('#outlinerMultiSelectBtn').tap();
 const selected=await snapshot();for(const o of original.objects)if(!selected.selected.includes(o.id))await page.locator('#outlinerList [data-object-id="'+o.id+'"] .outliner-name').tap();
 await page.waitForFunction(()=>__boxlabObjectSelection.ids.size===2);
 const before=await snapshot();let dialogs=0,confirmJoin=false;page.on('dialog',async d=>{dialogs++;assert.match(d.message(),/Join the meshes without UVs/);if(confirmJoin)await d.accept();else await d.dismiss();});
 await page.locator('#outlinerJoinBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===1);
 const joined=await snapshot();assert.equal(dialogs,0);assert.equal(joined.objects[0].faces.length,original.objects.reduce((n,o)=>n+o.faces.length,0));assert.equal(joined.objects[0].uv.uvCorners.length,joined.objects[0].faces.length);assert(!joined.objects[0].recipe);
 assert.equal(joined.undo,before.undo+1);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);assert.deepEqual((await snapshot()).objects,original.objects);
 await page.locator('#redoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===1);assert.deepEqual((await snapshot()).objects,joined.objects);
 // A stale native UV payload (as after modelling) still allows new copies
 // without valid UVs; original metadata remains untouched.
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await page.evaluate(id=>{const o=__boxlabObjectManager.objects.find(o=>o.id===id);o.glbPassthrough={...o.glbPassthrough,uvTopologySignature:'stale fixture'};__boxlabObjectManager.activate(id);__boxlabObjectSelection.single(id);},original.objects[0].id);
 const stale=await snapshot();await launch();await ready();assert.match(await page.locator('#distributionCopyHelp').textContent(),/New copies have no UVs/);
 await page.locator('#distributionCount').fill('2');await ready();await page.locator('#distributionApply').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);
 const staleCopies=await snapshot();assert.deepEqual(staleCopies.objects.slice(0,2),stale.objects);assert(staleCopies.objects.slice(2).every(o=>!o.uv&&!o.sourceId));
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);
 await show();if(!await page.locator('#outlinerMultiSelectBtn').evaluate(n=>n.getAttribute('aria-pressed')==='true'))await page.locator('#outlinerMultiSelectBtn').tap();
 const chosen=await snapshot();for(const o of original.objects)if(!chosen.selected.includes(o.id))await page.locator('#outlinerList [data-object-id="'+o.id+'"] .outliner-name').tap();
 await page.waitForFunction(()=>__boxlabObjectSelection.ids.size===2);
 const staleBefore=await snapshot();await page.locator('#outlinerJoinBtn').tap();assert.equal(dialogs,1);assert.deepEqual(await snapshot(),staleBefore);
 confirmJoin=true;await page.locator('#outlinerJoinBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===1);assert.equal(dialogs,2);assert(!(await snapshot()).objects[0].uv);
 await page.locator('#undoBtn').tap();await page.waitForFunction(()=>__boxlabObjectManager.objects.length===2);assert.deepEqual((await snapshot()).objects,staleBefore.objects);
 assert.deepEqual(errors,[]);console.log('PASS actual Add+ Wedge → Cube, Cube → Wedge, independent copies with original parameters/UVs intact, mixed UV Join and Undo/Redo.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
