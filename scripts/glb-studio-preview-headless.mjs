import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer(async(req,res)=>{
 try{
  let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));
  if(file!==root&&!file.startsWith(root+path.sep))throw Error();
  if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
  let bytes=await fs.readFile(file);
  if(file===path.join(root,'index.html'))bytes=Buffer.from(bytes.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','/node_modules/three/'));
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 page.setDefaultTimeout(45000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());
 const starter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 const fileMenu=async()=>{if(!await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();};
 const mode=async name=>{
  if(await page.locator('#fileMenu').evaluate(n=>n.open))await page.locator('#fileMenu > summary').tap();
  if(!await page.locator('#viewModes').evaluate(n=>n.open))await page.locator('#viewModes > summary').tap();
  await page.locator('#viewportRenderLooks [data-render="'+name+'"]').tap();
 };
 const read=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,sc=__boxlabBridgeState.scene,out={};
  sc.traverse(b=>{
   const kind=b.userData.kind;if(!['body','boxlab-inactive-body'].includes(kind))return;
   const o=m.objects.find(x=>x.id===(kind==='body'?m.activeId:b.userData.objectId));if(!o)return;
   const child=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);if(!child)return;
   const mat=child.material;
   out[o.name.replaceAll('_',' ').match(/(?:Uniform glass|Stripe glass|Opaque PNG|Amber back \d\d)$/i)?.[0]??o.name]={
    opacity:mat.opacity,transparent:mat.transparent,depthWrite:mat.depthWrite,hasMap:!!mat.map,
    castShadow:b.castShadow,cue:b.children.some(c=>c.userData.boxlabBackfaceCue&&c.visible),
    tint:mat.color.toArray()
   };
  });return out;
 });
 const waitSurfaces=async()=>{for(let i=0;i<100;i++){const r=await read();if(Object.keys(r).length===6)return r;await page.waitForTimeout(100);}
  assert.fail('Expected six visible surface overlays: '+JSON.stringify(await read()));
 };
 await fileMenu();
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 const specimen=process.env.BOXLAB_STUDIO_SPECIMEN||path.join(root,'tests/fixtures/studio-panes-1411.gltf');
 await chooser.setFiles({name:'BoxLab Studio panes.gltf',mimeType:'model/gltf+json',buffer:await fs.readFile(specimen)});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===7);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),starter);
 const save=async()=>{
  await fileMenu();const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#projectSaveBasicBtn').tap()]);return fs.readFile(await file.path());
 };
 await mode('studio');
 const studio=await waitSurfaces();
 assert.ok(studio['Uniform glass'],JSON.stringify(studio));
 assert.deepEqual(studio['Uniform glass'],{opacity:.42,transparent:true,depthWrite:false,hasMap:false,castShadow:false,cue:false,tint:[.18,.78,.9]});
 assert.deepEqual(studio['Stripe glass'],{opacity:.75,transparent:true,depthWrite:false,hasMap:true,castShadow:false,cue:false,tint:[.82,.95,1]});
 assert.equal(studio['Opaque PNG'].transparent,false);assert.equal(studio['Opaque PNG'].opacity,1);assert(studio['Opaque PNG'].hasMap);
 for(const name of ['Amber back 01','Amber back 02','Amber back 03'])assert.deepEqual(studio[name].tint,[.9,.42,.04]);
 const before=await save();
 await mode('clay');assert.deepEqual(await read(),{});
 await mode('solid');const solid=await waitSurfaces();
 assert.equal(solid['Stripe glass'].opacity,.75);assert.equal(solid['Uniform glass'].opacity,.42);assert.equal(solid['Opaque PNG'].transparent,false);
 assert.deepEqual(await save(),before,'view changes cannot update the saved project');
 // A second real File import exercises all three PBR maps without a colour bitmap.
 for(const jpeg of [false,true]){
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());
 const newStarter=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await fileMenu();
 const [pbrChooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 const panels=jpeg?(process.env.BOXLAB_JPEG_SPECIMEN||path.join(root,'tests/fixtures/studio-jpeg-finish-panels-1426.gltf')):(process.env.BOXLAB_PBR_SPECIMEN||path.join(root,'tests/fixtures/studio-finish-panels-1414.gltf'));
 await pbrChooser.setFiles({name:'BoxLab finish panels.gltf',mimeType:'model/gltf+json',buffer:await fs.readFile(panels)});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),newStarter);
 await mode('studio');
 const pbrView=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,r={};__boxlabBridgeState.scene.traverse(b=>{
   const k=b.userData.kind;if(!['body','boxlab-inactive-body'].includes(k))return;
   const o=m.objects.find(x=>x.id===(k==='body'?m.activeId:b.userData.objectId));
   const name=o?.name.replaceAll('_',' ').match(/(?:Ribbed panel|Metal bands|Glow lines)$/i)?.[0];
   const mat=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible)?.material;
   if(!name||!mat)return;
   r[name]={normal:mat.normalMap?.colorSpace??null,scale:mat.normalScale.toArray(),roughness:mat.roughness,metalness:mat.metalness,
    packed:!!mat.roughnessMap&&mat.roughnessMap===mat.metalnessMap,linear:mat.roughnessMap?.colorSpace??null,
    ao:!!mat.aoMap&&mat.aoMap===mat.roughnessMap,occlusionStrength:mat.aoMapIntensity,emission:mat.emissiveMap?.colorSpace??null,emissive:mat.emissive.toArray(),reflection:!!mat.envMap,colour:!!mat.map};
  });return r;
 });
 let pbr;
 for(let i=0;i<130;i++){pbr=await pbrView();if(Object.keys(pbr).length===3)break;await page.waitForTimeout(100);}
 assert.equal(Object.keys(pbr).length,3,JSON.stringify(pbr));
 assert.equal(pbr['Ribbed panel'].normal,'');assert.deepEqual(pbr['Ribbed panel'].scale,[.85,-.85]);
 assert.deepEqual([pbr['Metal bands'].packed,pbr['Metal bands'].linear,pbr['Metal bands'].roughness,pbr['Metal bands'].metalness],[true,'',.95,.95]);
 assert.deepEqual([pbr['Metal bands'].ao,pbr['Metal bands'].occlusionStrength],jpeg?[true,.8]:[false,1]);
 assert.equal(pbr['Glow lines'].emission,'srgb');assert.deepEqual(pbr['Glow lines'].emissive,[1,.58,.22]);
 assert(Object.values(pbr).every(panel=>!panel.colour),'data-only fixtures must not require a colour bitmap');
 const savedPanels=await save();
 await mode('clay');assert.deepEqual(await pbrView(),{});
 await mode('studio');
 for(let i=0;i<130;i++){if(Object.keys(await pbrView()).length===3)break;await page.waitForTimeout(100);}
 assert.deepEqual(await pbrView(),pbr);
 assert.deepEqual(await save(),savedPanels,'show/hide of PBR must not change stored scene');
 if(jpeg)console.log('1426 Studio JPEG maps PASS: derivative normal, shared linear ORM, sRGB emission, Clay cleanup and exact project save.');
 else console.log('1414 Studio PBR PASS: derivative normal scale, one linear G/B texture, sRGB emissive map and factor, Clay cleanup, exact project save.');
 }

 // Third File fixture: binary perforations, standalone AO, and the shared RGB variant.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());
 const originalCube=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await fileMenu();
 const [finishChooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 const finishes=process.env.BOXLAB_ORM_SPECIMEN||path.join(root,'tests/fixtures/studio-grille-and-finishes-1417.gltf');
 await finishChooser.setFiles({name:'BoxLab grille and finishes.gltf',mimeType:'model/gltf+json',buffer:await fs.readFile(finishes)});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===5);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),originalCube);
 await mode('studio');
 const finishesView=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,r={};__boxlabBridgeState.scene.traverse(b=>{
   const k=b.userData.kind;if(!['body','boxlab-inactive-body'].includes(k))return;
   const o=m.objects.find(x=>x.id===(k==='body'?m.activeId:b.userData.objectId));
   const name=o?.name.replaceAll('_',' ').match(/(?:Cutout grille|Recessed grid|Packed finish|Amber behind grille)$/i)?.[0];
   const child=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible),mat=child?.material;
   if(!name||!mat)return;
   r[name]={cutoff:mat.alphaTest,opacity:mat.opacity,blend:mat.transparent,depth:mat.depthWrite,
    colour:mat.map?.colorSpace??null,ao:mat.aoMap?.colorSpace??null,strength:mat.aoMapIntensity,
    packed:!!mat.aoMap&&mat.aoMap===mat.roughnessMap&&mat.aoMap===mat.metalnessMap,
    cue:b.children.some(c=>c.userData.boxlabBackfaceCue&&c.visible),shadow:child.castShadow||b.castShadow};
  });return r;
 });
 const waitFinishes=async()=>{for(let i=0;i<130;i++){const r=await finishesView();if(Object.keys(r).length===4)return r;await page.waitForTimeout(100);}
  assert.fail('Expected four ready finishes: '+JSON.stringify(await finishesView()));
 };
 const finishStudio=await waitFinishes();
 assert.deepEqual(finishStudio['Cutout grille'],{cutoff:.42,opacity:.8,blend:false,depth:true,colour:'srgb',ao:null,strength:1,packed:false,cue:false,shadow:true});
 assert.deepEqual([finishStudio['Recessed grid'].ao,finishStudio['Recessed grid'].strength,finishStudio['Recessed grid'].packed],['',1,false]);
 assert.deepEqual([finishStudio['Packed finish'].ao,finishStudio['Packed finish'].strength,finishStudio['Packed finish'].packed],['',.9,true]);
 // Render the actual imported surfaces to a test framebuffer with a fixed
 // frontal view, ambient lighting and known amber backing. Don't infer holes
 // from material properties alone (black pixels could also be a broken alpha path).
 const pixels=await page.evaluate(async()=>{
  const T=await import('three'),{scene,renderer}=__boxlabBridgeState,m=__boxlabObjectManager,imported={};
  scene.traverse(b=>{
   const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;
   const name=id&&m.objects.find(o=>o.id===id)?.name.replaceAll('_',' ').match(/(?:Cutout grille|Recessed grid)$/i)?.[0];
   const child=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);
   if(name&&child)imported[name]=child;
  });
  const testScene=new T.Scene();testScene.add(new T.AmbientLight(0xffffff,3));
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=3;
  const backing=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0xff4800}));backing.position.z=-.3;testScene.add(backing);
  const size=64,target=new T.WebGLRenderTarget(size,size),previous=renderer.getRenderTarget(),results={};
  function render(geometry,material){
   const b=new T.Mesh(geometry,material);testScene.add(b);
   const a=new Uint8Array(size*size*4);renderer.setRenderTarget(target);renderer.render(testScene,camera);
   renderer.readRenderTargetPixels(target,0,0,size,size,a);testScene.remove(b);return a;
  }
  try{
   for(const [name,source] of Object.entries(imported)){
    const geometry=source.geometry.clone(),material=source.material.clone();geometry.computeBoundingBox();
    const bounds=geometry.boundingBox.clone(),centre=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3());
    geometry.translate(-centre.x,-centre.y,-centre.z);geometry.scale(2/extent.x,2/extent.y,1);
    const collected=render(geometry,material);
    if(name==='Cutout grille'){
     const byHalf=[{amber:0,blue:0},{amber:0,blue:0}];
     for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++){
      const j=4*(y*size+x),[r,g,b]=collected.subarray(j,j+3),h=byHalf[Number(x>=size/2)];
      if(r>140&&g<120&&b<20)h.amber++;
      if(b>r*1.2&&b>75)h.blue++;
     }
     results.grille=byHalf;
    }else{
     material.aoMapIntensity=0;const noAO=render(geometry,material);
     let dark=0,unchanged=0;
     for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++){
      const j=4*(y*size+x),delta=noAO[j]-collected[j];if(delta>16)dark++;if(Math.abs(delta)<=2)unchanged++;
     }
     results.ao={dark,unchanged};
    }
    material.dispose();geometry.dispose();
   }
  }finally{renderer.setRenderTarget(previous);target.dispose();backing.material.dispose();backing.geometry.dispose();}
  return results;
 });
 assert(pixels.grille.every(h=>h.amber>150&&h.blue>120),JSON.stringify(pixels));
 assert(pixels.ao.dark>200&&pixels.ao.unchanged>600,JSON.stringify(pixels));
 const savedFinishes=await save();
 await mode('clay');assert.deepEqual(await finishesView(),{});
 await mode('solid');const finishSolid=await waitFinishes();
 for(const name of Object.keys(finishStudio)){
  const {shadow:studioShadow,...studioFields}=finishStudio[name],{shadow:solidShadow,...solidFields}=finishSolid[name];
  assert.deepEqual(solidFields,studioFields);
  if(name==='Cutout grille')assert(!solidShadow&&studioShadow);
 }
 assert.equal(await page.evaluate(()=>__boxlabBridgeState.renderer.shadowMap.enabled),false);
 assert.deepEqual(await save(),savedFinishes,'cutout and ORM previews must not change saved project data');
 console.log('1417 Studio/Solid cutout and ORM PASS: binary openings and AO darkening rendered, packed RGB shares the texture, Clay cleanup and exact Save.',JSON.stringify(pixels));
 // Follow the same imported sample into the actual UV workspace.
 const uv=sel=>page.locator('#boxlabUVWorkspace '+sel);
 const activate=async name=>page.evaluate(name=>{
  const m=__boxlabObjectManager,row=m.objects.find(o=>o.name.replaceAll('_',' ').endsWith(name));
  if(!row)throw Error('Missing '+name);m.activate(row.id);
 },name);
 // Record the actual reference passed to the UV editor's canvas; do not
 // sample a separate decoder in parallel or compare anti-aliased UV outlines.
 await page.evaluate(()=>{
  const ctx=document.querySelector('#meshHealthUVPreview').getContext('2d'),draw=ctx.drawImage;
  ctx.drawImage=function(image,...args){
   if(image.getContext){
    const c=image.getContext('2d');
    window.__uvReferencePixels=[[1,1],[8,8],[40,8],[3,40],[48,40]].map(([x,y])=>c.getImageData(Math.floor(x*image.width/64),Math.floor(y*image.height/64),1,1).data[0]);
   }
   return draw.call(this,image,...args);
  };
 });
 const enterUV=async name=>{
  await activate(name);
  await page.locator('#uvModeBtn').tap();await page.locator('#meshHealthUVOpen').tap();
  const before=await auditState();
  await uv('[data-uv="image"]').tap();return before;
 };
 const inspect=async (label,status)=>{
  const chooser=uv('[data-uv="image-source"]');
  const value=await chooser.locator('option').evaluateAll((q,label)=>q.find(o=>o.textContent.endsWith(label))?.value,label);
  assert.notEqual(value,undefined,'missing exact image channel '+label);
  await page.evaluate(()=>window.__uvReferencePixels=null);
  const already=await chooser.inputValue()===value;
  if(!already)await chooser.selectOption(value);
  await page.waitForFunction(({status,already})=>{
   return document.querySelector('#boxlabUVWorkspace .uv-image-status')?.textContent.startsWith(status)&&(already||window.__uvReferencePixels);
  },{status,already});
  return page.evaluate(()=>window.__uvReferencePixels);
 };
 const exitUV=async()=>{await uv('[data-uv="done"]').tap();if(await page.locator('#uvModeBtn').getAttribute('aria-pressed')==='true')await page.locator('#uvModeBtn').tap();};
 const auditState=()=>page.evaluate(()=>({
  uv:__boxlabObjectManager.objects.filter(o=>o.glbPassthrough?.uvCorners).map(o=>JSON.stringify(o.glbPassthrough.uvCorners)),
  history:__boxlabHistory.undoStack.length
 }));
 const beforeGrille=await enterUV('Cutout grille');
 assert.deepEqual((await inspect('Texture Alpha','Texture Alpha')).slice(0,3),[235,0,125]);
 assert.deepEqual((await inspect('Cutout Mask','Cutout Mask')).slice(0,3),[255,0,0]);
 assert.deepEqual(await auditState(),beforeGrille,'alpha/mask references cannot change UVs or history');
 await exitUV();
 const beforePacked=await enterUV('Packed finish');
 assert.deepEqual((await inspect('Occlusion (R)','Occlusion (R)')).slice(0,3),[25,255,255]);
 assert.deepEqual((await inspect('Roughness (G)','Roughness (G)')).slice(0,3),[43,43,219]);
 assert.deepEqual((await inspect('Metalness (B)','Metalness (B)')).slice(0,3),[232,232,30]);
 assert.deepEqual(await auditState(),beforePacked,'packed references cannot change UVs or history');
 await exitUV();
 console.log('1420 UV material inspection PASS: raw alpha and exact cutout pixels, explicit red AO plus green/blue packed channels, unchanged UVs and history.');
 // Real File import of the three-part iPad specimen and a directional
 // framebuffer check on its actual material/depth pass. Compare the wrong
 // RGBADepthPacking default as a control: it ignores the scalar factor.
 await page.reload({waitUntil:'commit'});
 await page.waitForFunction(()=>globalThis.__boxlabRenderModes?.apply&&globalThis.__boxlabObjectManager?.activeObject?.());
 const oldCube=await page.evaluate(()=>__boxlabObjectManager.activeId);
 await fileMenu();
 const [canopyChooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('#importMeshBtn').tap()]);
 const canopyPath=process.env.BOXLAB_SHADOW_SPECIMEN||path.join(root,'tests/fixtures/studio-shadow-canopies-1423.gltf');
 await canopyChooser.setFiles({name:'BoxLab shadow canopies.gltf',mimeType:'model/gltf+json',buffer:await fs.readFile(canopyPath)});
 await page.waitForFunction(()=>__boxlabObjectManager.objects.length===4);
 await page.evaluate(id=>__boxlabObjectManager.deleteObjects([id]),oldCube);
 await mode('studio');
 const canopyState=()=>page.evaluate(()=>{
  const m=__boxlabObjectManager,sc=__boxlabBridgeState.scene;let out=null;
  sc.traverse(b=>{
   const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;
   if(!id||!m.objects.find(x=>x.id===id)?.name.replaceAll('_',' ').endsWith('Perforated canopy'))return;
   const c=b.children.find(x=>x.userData.boxlabUVImagePreview&&x.visible);
   out={bodyShadow:b.castShadow,previewShadow:c?.castShadow??null,depth:!!c?.customDepthMaterial,shared:!!c?.customDepthMaterial&&c.customDepthMaterial.map===c.material.map};
  });return out;
 });
 const waitCanopy=async()=>{for(let i=0;i<130;i++){const state=await canopyState();if(state?.previewShadow!==null&&state)return state;await page.waitForTimeout(100);}
  assert.fail('No canopy overlay: '+JSON.stringify(await canopyState()));
 };
 assert.deepEqual(await waitCanopy(),{bodyShadow:false,previewShadow:true,depth:true,shared:true});
 const shadowPixels=await page.evaluate(async()=>{
  const T=await import('three'),m=__boxlabObjectManager,{scene,renderer}=__boxlabBridgeState;let source;
  scene.traverse(b=>{
   const id=b.userData.kind==='body'?m.activeId:b.userData.kind==='boxlab-inactive-body'?b.userData.objectId:null;
   if(id&&m.objects.find(x=>x.id===id)?.name.replaceAll('_',' ').endsWith('Perforated canopy'))
    source=b.children.find(c=>c.userData.boxlabUVImagePreview&&c.visible);
  });
  const work=new T.Scene();work.add(new T.AmbientLight(0xffffff,.25));
  const light=new T.DirectionalLight(0xffffff,3);light.position.set(0,0,4);light.castShadow=true;light.shadow.mapSize.set(256,256);
  const c=light.shadow.camera;c.left=c.bottom=-1.1;c.right=c.top=1.1;c.near=.1;c.far=8;c.updateProjectionMatrix();
  light.shadow.bias=-.0002;work.add(light,light.target);
  const geo=new T.PlaneGeometry(2,2),view=new T.OrthographicCamera(-1,1,1,-1,.1,8);
  view.position.z=3;
  const ground=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xcccccc,roughness:1}));ground.receiveShadow=true;work.add(ground);
  const surfaceMaterial=source.material.clone();
  surfaceMaterial.colorWrite=false;surfaceMaterial.depthWrite=false;
  const caster=new T.Mesh(geo,surfaceMaterial);caster.position.z=.45;work.add(caster);
  const sz=128,rt=new T.WebGLRenderTarget(sz,sz),prev=renderer.getRenderTarget(),type=renderer.shadowMap.type;
  function probe(cast,depth){
   caster.castShadow=cast;caster.customDepthMaterial=depth;light.shadow.needsUpdate=true;
   renderer.setRenderTarget(rt);renderer.render(work,view);
   const bytes=new Uint8Array(sz*sz*4);renderer.readRenderTargetPixels(rt,0,0,sz,sz,bytes);return bytes;
  }
  try{
   renderer.shadowMap.type=T.BasicShadowMap;
   const none=probe(false,undefined),right=probe(true,source.customDepthMaterial),wrong=probe(true,undefined);
   const halves=[{dark:0,wrong:0},{dark:0,wrong:0}];
   for(let y=4;y<sz-4;y++)for(let x=4;x<sz-4;x++){
    const i=4*(y*sz+x),h=halves[Number(x>=sz/2)];
    if(none[i]-right[i]>35)h.dark++;
    if(none[i]-wrong[i]>35)h.wrong++;
   }
   return halves;
  }finally{
   renderer.setRenderTarget(prev);renderer.shadowMap.type=type;rt.dispose();
   light.shadow.dispose();ground.material.dispose();surfaceMaterial.dispose();geo.dispose();
  }
 });
 assert(shadowPixels.every(p=>p.dark>1200&&p.dark<5500),JSON.stringify(shadowPixels));
 assert(shadowPixels.some(p=>p.wrong-p.dark>1600),'negative control should cast an extra gray half: '+JSON.stringify(shadowPixels));
 assert(shadowPixels.some(p=>Math.abs(p.wrong-p.dark)<120),JSON.stringify(shadowPixels));
 const canopySaved=await save();
 await mode('solid');assert.deepEqual(await waitCanopy(),{bodyShadow:false,previewShadow:false,depth:false,shared:false});
 await mode('clay');assert.equal((await canopyState()).previewShadow,null);
 await mode('studio');assert.deepEqual(await waitCanopy(),{bodyShadow:false,previewShadow:true,depth:true,shared:true});
 assert.deepEqual(await save(),canopySaved,'shadow display cannot alter the saved project');
 console.log('1423 Studio cutout shadow PASS: real directional shadows, factor-free negative control, same UV texture, Solid/Clay cleanup, exact Save.',JSON.stringify(shadowPixels));
 assert.deepEqual(errors,[]);
 console.log('Studio/Solid GLB finishes PASS: three pane styles and three tinted back blocks render on active/inactive bodies. Clay clears overlays, and Save stays byte-identical.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
