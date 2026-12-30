// Author a private native material draft on an existing UV layout; never
// mutate texture-paint layers or reinterpret imported materials.
import * as THREE from 'three';
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.951';
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadScalarPNG} from './nomad-scalar-png.js?v=0.36.18.1450';
import {validateNomadResource,nomadColourSurfaceSource,nomadPBRSurfaceSources} from './nomad-material-resource.js?v=0.36.18.1433';
import {createUVImageOverlay} from './uv-image-surface-preview.js?v=0.36.18.1446';
export const MATERIAL_SLOTS=['color','normal','roughness','metalness','emissive'];
const labels={color:'Base colour',normal:'Normal',roughness:'Roughness',metalness:'Metalness',emissive:'Emissive'};
const scalar=slot=>slot==='roughness'||slot==='metalness',MAX=8*1024*1024;
const materialName='BoxLab PBR slots';
const texture=(index,name)=>({index,name,projection:'uv',offset:[0,0],rotation:0,scale:[1,1],wrapS:'repeat',wrapT:'repeat',minFilter:'auto',magFilter:'auto'});
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const clamp=(v,min=0,max=1)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):min;
export async function prepareMaterialSlot(slot,data,name='Map.png'){
 if(!MATERIAL_SLOTS.includes(slot)||!(data instanceof Uint8Array)||data.length<45||data.length>MAX)throw Error('Choose an 8-bit PNG map within 8 MiB.');
 let width,height;
 if(scalar(slot)&&data[25]===0){
  const decoded=await decodeNomadHeightPNG(data);({width,height}=decoded);
  if(decoded.bitDepth!==8||width<16||height<16||width>1024||height>1024)throw Error('Scalar maps need 16–1024px grayscale8 PNG.');
 }else{
  const decoded=await decodeNomadColourPixels(data);({width,height}=decoded);
  if(width<16||height<16||width>1024||height>1024)throw Error('Colour and data maps need 16–1024px RGB/RGBA8 PNG.');
  const pixels=decoded.rgba;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i+3]!==255)throw Error('This material is opaque; choose a map without alpha.');
   if(scalar(slot)&&(pixels[i]!==pixels[i+1]||pixels[i]!==pixels[i+2]))throw Error('Scalar maps must be grayscale, not packed RGB.');
  }
  if(scalar(slot))data=await encodeNomadScalarPNG(pixels,width,height,1);
 }
 return {name:String(name).slice(0,100)||'Map.png',data,width,height};
}
let white;
export async function defaultMaterialDraft(){
 white??=prepareMaterialSlot('color',await encodeNomadColourPNG(new Uint8Array(16*16*4).fill(255),16,16),'White.png');
 return {maps:{color:await white},values:{roughness:.5,metalness:0,normal:1,emissive:1}};
}
export function buildMaterialSlotsPayload(base,draft){
 const {maps,values}=draft;
 if(!maps.color)return {reason:'Base colour is required (white is available).'};
 const rough=maps.roughness,metal=maps.metalness;
 if(rough&&metal&&(rough.width!==metal.width||rough.height!==metal.height))return {reason:'Roughness and metalness maps must have equal dimensions for lossless GLB packing.'};
 const images=[],textures={};let bytes=0;
 for(const slot of MATERIAL_SLOTS){
  const map=maps[slot];if(!map)continue;
  bytes+=map.data.length;
  images.push({definition:{type:'image/png'},data:map.data});textures[slot]=texture(images.length-1,map.name);
 }
 if(bytes>MAX)return {reason:'Map images exceed the combined 8 MiB material budget.'};
 const roughness=clamp(values.roughness),metalness=clamp(values.metalness),normal=clamp(values.normal,0,2),emissive=clamp(values.emissive);
 const nominal={name:materialName,material_type:'opaque',factorColor:[1,1,1],opacity:1,factorOpacity:1,roughness,metalness,factorRoughness:roughness,factorMetalness:metalness,factorNormal:normal,normal_neg_y:false,factorEmissive:[emissive,emissive,emissive],factorEmissiveStrength:1,textures};
 const payload={version:1,source:'nomad',uvTopologySignature:base.uvTopologySignature,uvCorners:base.uvCorners,nomadMaterial:nominal,images};
 try{validateNomadResource(payload);}catch{return {reason:'Material source resources are invalid.'};}
 const color=nomadColourSurfaceSource(payload),valid=nomadPBRSurfaceSources(payload,color);
 if(!color||Object.keys(textures).some(slot=>slot!=='color'&&!valid[slot]))return {reason:'Material slots exceed supported native preview limits.'};
 return {payload};
}
// Only our exact, canonical opaque material representation is editable again.
// Imported maps (including transformed or alpha resources) remain read-only.
export function existingMaterialDraft(payload){
 if(payload?.source!=='nomad'||payload.nomadMaterial?.name!==materialName)return null;
 try{
  validateNomadResource(payload);
  if(payload.nomadImportFit||Object.keys(payload).some(k=>!['version','source','uvTopologySignature','uvCorners','nomadMaterial','images'].includes(k)))return null;
  const m=payload.nomadMaterial,maps={};
  for(const [slot,t] of Object.entries(m.textures||{})){
   if(!MATERIAL_SLOTS.includes(slot))return null;
   const data=payload.images[t.index].data,v=new DataView(data.buffer,data.byteOffset,data.byteLength);
   maps[slot]={name:t.name,data,width:v.getUint32(16),height:v.getUint32(20)};
  }
  const values={roughness:m.roughness,metalness:m.metalness,normal:m.factorNormal,emissive:m.factorEmissive[0]};
  const rebuilt=buildMaterialSlotsPayload(payload,{maps,values}).payload;
  if(!rebuilt||!same(m,rebuilt.nomadMaterial)||rebuilt.images.length!==payload.images.length||rebuilt.images.some((im,i)=>im.data!==payload.images[i].data||!same(im.definition,payload.images[i].definition)))return null;
  return {maps,values};
 }catch{return null;}
}
export function materialSlotsError(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(!object||!mesh||object.visible===false||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.materials||object.textures)return 'Choose an independent editable Base object.';
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||object.vertexPaint||object.paint)return 'Existing texture/vertex paint is protected. Use an unpainted native UV object.';
 const s=object.settings||{};
 if(s.subd||Object.values(s.mirror||{}).some(Boolean)||s.meshRelax>0||s.meshSmooth>0||s.solidify||mesh.looseEdges?.size||mesh.looseVertices?.size)return 'Bake or disable modifiers and finish loose geometry first.';
 if(!p||!(p.source==='boxlab'&&p.version===1&&Object.keys(p).every(k=>['version','source','uvTopologySignature','uvCorners'].includes(k)))&&!existingMaterialDraft(p))return 'Create native UVs first. Imported material maps remain protected.';
 const report=inspectImportedUV(mesh,p,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length||mesh.faces.reduce((n,f)=>n+f.length,0)>20000)return 'Complete native UVs (up to 20,000 corners) required.';
 return null;
}
export function applyMaterialSlots(object,mesh,signature,history,expected,draft){
 const reason=materialSlotsError(object,mesh,signature);
 if(reason)return {ok:false,reason};
 if(object!==expected.object||mesh!==expected.mesh||object.glbPassthrough!==expected.payload||signature(mesh)!==expected.signature)return {ok:false,reason:'Object or UVs changed; reopen the material setup.'};
 const next=buildMaterialSlotsPayload(expected.payload,draft);
 if(!next.payload)return {ok:false,reason:next.reason};
 const old=expected.payload;
 if(old.source==='nomad'&&same(old.nomadMaterial,next.payload.nomadMaterial)&&old.images.length===next.payload.images.length&&old.images.every((im,i)=>im.data===next.payload.images[i].data))return {ok:true,changed:false};
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready.'};
 const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record the material edit.'};
 object.glbPassthrough=next.payload;return {ok:true,changed:true};
}

export function installUVMaterialSlots({details,context,history,onApplied}) {
 const section=document.createElement('section');section.className='uv-menu-group';section.dataset.materialSlots='true';
 section.innerHTML='<strong>Material setup</strong><button type="button" data-material-open>Material slots · PBR</button><small data-material-note></small>';
 details.prepend(section);
 const launch=section.querySelector('[data-material-open]'),note=section.querySelector('[data-material-note]');
 const dialog=document.createElement('dialog');dialog.id='boxlabMaterialSlots';
 dialog.innerHTML='<div class="pbr-heading"><strong>Material slots · PBR</strong><button type="button" data-material-cancel>Cancel</button></div><div class="pbr-preview"><canvas width="240" height="240" data-material-preview aria-label="Lit material sphere preview"></canvas><small>Drag the sphere to inspect</small></div><div class="pbr-maps"></div><div class="pbr-sliders"></div><p class="pbr-caption">Opaque PNG maps · UV · all faces. Existing paint and imported maps are protected. AO and opacity remain separate workflows.</p><div role="status" data-material-status class="pbr-status"></div><button type="button" data-material-apply disabled>Apply to whole UV</button>';
 document.body.append(dialog);
 const style=document.createElement('style');
 style.textContent='#boxlabMaterialSlots{color:#f1f4f8;background:#252c37;border:1px solid #566478;border-radius:14px;width:min(430px,92vw);max-height:88dvh;box-sizing:border-box;padding:13px;overflow:auto;z-index:10000;box-shadow:0 16px 58px #0009;font:14px system-ui}#boxlabMaterialSlots::backdrop{background:#101621a6}#boxlabMaterialSlots button{min-height:38px;color:inherit;background:#384759;border:1px solid #6c7d91;border-radius:8px;padding:5px 10px;font:inherit}#boxlabMaterialSlots button:disabled{opacity:.45}#boxlabMaterialSlots .pbr-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:-13px;background:#252c37;padding:7px 0;z-index:1}.pbr-preview{display:grid;justify-items:center;background:#1b222e;border-radius:10px;padding:6px;margin:8px 0}.pbr-preview canvas{width:180px;height:180px;touch-action:none;border-radius:90px}.pbr-preview small,.pbr-caption{color:#bac5d2;font-size:12px}.pbr-maps{display:grid;gap:5px}#boxlabMaterialSlots .pbr-row{display:grid;grid-template-columns:38px 1fr auto auto;align-items:center;gap:6px;background:#202632;border-radius:8px;padding:4px}.pbr-row img,.pbr-empty{width:36px;height:36px;border-radius:6px;background:#364150;object-fit:cover}.pbr-row small{display:block;color:#abb6c4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px}.pbr-sliders{display:grid;gap:6px;margin-top:10px}.pbr-sliders label{display:grid;grid-template-columns:90px 1fr 40px;align-items:center;gap:6px}.pbr-sliders input{width:100%;min-height:32px}.pbr-status{color:#c7dffa;min-height:20px;font-size:12px;margin:3px 0 8px}#boxlabMaterialSlots [data-material-apply]{width:100%;background:#265e83;position:sticky;bottom:0}';
 document.head.append(style);
 const select=q=>dialog.querySelector(q),status=select('[data-material-status]'),apply=select('[data-material-apply]');let canvas=select('[data-material-preview]');
 const controlRows={},sliders={};let session=null,draft=null,renderer=null,scene=null,camera=null,body=null,overlay=null,hidden=null,frame=0,delay=0,token=0,ready=false,loading=false,drag=null,urls=[],notice='';
 for(const slot of MATERIAL_SLOTS){
  const row=document.createElement('div');row.className='pbr-row';row.dataset.slot=slot;
  row.innerHTML='<span class="pbr-empty"></span><div><strong></strong><small></small></div><button type="button" data-load>Load</button><button type="button" data-clear>'+ (slot==='color'?'White':'Clear')+'</button><input type="file" accept="image/png,.png" hidden>';
  row.querySelector('strong').textContent=labels[slot];
  const file=row.querySelector('input');row.querySelector('[data-load]').onclick=()=>file.click();
  file.addEventListener('change',async()=>{
   const f=file.files?.[0],identity=session;file.value='';if(!f||!session)return;
   const generation=++token;stopPreview();loading=true;ready=false;apply.disabled=true;status.textContent='Validating '+labels[slot]+'…';
   try{
    if(f.size>MAX)throw Error('Map exceeds 8 MiB.');
    const prepared=await prepareMaterialSlot(slot,new Uint8Array(await f.arrayBuffer()),f.name);
    if(session!==identity||generation!==token)return;
    const candidate={...draft,maps:{...draft.maps,[slot]:prepared}},check=buildMaterialSlotsPayload(session.payload,candidate);
    if(!check.payload)throw Error(check.reason);
    draft=candidate;notice='';loading=false;refreshRows();if(slot==='metalness'&&draft.values.metalness===0){draft.values={...draft.values,metalness:1};refreshSliders();}
    schedule();
   }catch(e){if(session===identity&&generation===token){loading=false;notice=e.message;refreshRows();schedule();status.textContent=e.message;}}
  });
  row.querySelector('[data-clear]').onclick=async()=>{
   const identity=session;if(!identity)return;
   const generation=++token;stopPreview();ready=false;loading=true;apply.disabled=true;
   const maps={...draft.maps};if(slot==='color')maps.color=(await defaultMaterialDraft()).maps.color;else delete maps[slot];
   if(session!==identity||generation!==token)return;draft={...draft,maps};notice='';loading=false;refreshRows();schedule();
  };
  controlRows[slot]=row;select('.pbr-maps').append(row);
 }
 for(const [key,label] of [['roughness','Roughness'],['metalness','Metalness'],['normal','Normal strength'],['emissive','Emissive strength']]){
  const el=document.createElement('label');el.innerHTML='<span></span><input type="range" min="0" max="'+(key==='normal'?2:1)+'" step=".05"><output></output>';el.querySelector('span').textContent=label;
  const input=el.querySelector('input');input.setAttribute('aria-label',label);input.addEventListener('input',()=>{if(!session)return;draft={...draft,values:{...draft.values,[key]:Number(input.value)}};refreshSliders();if(!loading)schedule();});
  sliders[key]={input,output:el.querySelector('output')};select('.pbr-sliders').append(el);
 }
 function refreshSliders(){for(const [key,el] of Object.entries(sliders)){el.input.value=draft.values[key];el.output.value=Number(draft.values[key]).toFixed(2);}}
 function refreshRows(){
  urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
  for(const [slot,row] of Object.entries(controlRows)){
   const map=draft.maps[slot],thumb=document.createElement(map?'img':'span');
   if(map){thumb.alt='';const url=URL.createObjectURL(new Blob([map.data],{type:'image/png'}));urls.push(url);thumb.src=url;}
   else thumb.className='pbr-empty';
   row.firstElementChild.replaceWith(thumb);row.querySelector('small').textContent=map?map.name+' · '+map.width+'×'+map.height:'No map';
   row.querySelector('[data-clear]').disabled=!map;
   row.querySelector('[data-load]').textContent=map?'Replace':'Load';
  }
 }
 function stopPreview(){if(delay){clearTimeout(delay);delay=0;}if(frame){cancelAnimationFrame(frame);frame=0;}overlay?.userData.boxlabUVImageDispose?.();overlay=null;ready=false;apply.disabled=true;}
 function redraw(){if(renderer&&scene&&camera)renderer.render(scene,camera);}
 function schedule(){stopPreview();if(!session||loading)return;status.textContent='Previewing material…';delay=setTimeout(preview,100);}
 function preview(){
  delay=0;if(!session)return;const result=buildMaterialSlotsPayload(session.payload,draft);
  if(!result.payload){status.textContent=result.reason;return;}
  if(!renderer){try{
   renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setSize(240,240,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x1b222e);
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(37,1,.1,20);camera.position.z=3.5;
   const g=new THREE.SphereGeometry(1,48,32),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
   hidden=new THREE.MeshBasicMaterial({visible:false});
   body=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x8c9aad,roughness:.6}));body.rotation.y=.45;scene.add(body,new THREE.HemisphereLight(0xffffff,0x5b6677,1.8));
   const key=new THREE.DirectionalLight(0xfff2df,3);key.position.set(3,4,5);const rim=new THREE.DirectionalLight(0xabcfff,1.8);rim.position.set(-4,1,-2);scene.add(key,rim);
  }catch(e){status.textContent='Material preview unavailable: '+e.message;return;}}
  overlay=createUVImageOverlay(body,null,result.payload,()=>body.geometry.clone(),hidden,{lit:true,renderer});
  if(!overlay){status.textContent='Material preview memory limit; close other mapped previews.';redraw();return;}
  const start=performance.now(),slots=Object.keys(result.payload.nomadMaterial.textures),current=overlay;
  function loop(){
   frame=0;if(!session||overlay!==current)return;redraw();
   if(current.visible&&slots.every(slot=>!!current.material[slot==='color'?'map':slot+'Map'])){
    status.textContent=(notice?notice+' Previous map retained. ':'')+'Preview ready · Apply places these maps on the entire UV layout.';ready=true;apply.disabled=false;return;
   }
   if(performance.now()-start>12000){status.textContent='Not all maps could be previewed; review map files.';return;}
   frame=requestAnimationFrame(loop);
  }
  frame=requestAnimationFrame(loop);
 }
 function close(){
  ++token;stopPreview();session=null;draft=null;loading=false;drag=null;urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
  if(renderer){body?.geometry.dispose();body?.material.dispose();hidden?.dispose();renderer.dispose();renderer.forceContextLoss();renderer=null;scene=null;camera=null;body=null;hidden=null;const fresh=canvas.cloneNode();canvas.replaceWith(fresh);canvas=fresh;bindCanvas();}
  if(dialog.open)dialog.close();
 }
 async function open(){
  const current=context(),reason=current?materialSlotsError(current.object,current.mesh,current.signature):'Open UV tools first.';
  if(reason){note.textContent=reason;return;}
  notice='';session={...current,payload:current.object.glbPassthrough,signatureValue:current.signature(current.mesh)};
  const identity=session;dialog.showModal();status.textContent='Preparing material…';
  const existing=existingMaterialDraft(session.payload);draft=existing||await defaultMaterialDraft();
  if(session!==identity)return;refreshRows();refreshSliders();schedule();
 }
 launch.onclick=open;select('[data-material-cancel]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 apply.addEventListener('click',()=>{
  if(!session||!ready||loading)return;
  const current=context();
  if(!current){status.textContent='Object changed; reopen material setup.';return;}
  const expected={object:session.object,mesh:session.mesh,payload:session.payload,signature:session.signatureValue};
  const result=applyMaterialSlots(current.object,current.mesh,current.signature,history(),expected,draft);
  if(!result.ok){status.textContent=result.reason;return;}
  close();onApplied(result);
 });
 function bindCanvas(){canvas.addEventListener('pointerdown',e=>{if(!body)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||!body)return;body.rotation.y+=(e.clientX-drag.x)*.014;body.rotation.x=Math.max(-1,Math.min(1,body.rotation.x+(e.clientY-drag.y)*.014));drag.x=e.clientX;drag.y=e.clientY;redraw();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);}
 bindCanvas();
 return {close,refresh(){const current=context(),reason=current?materialSlotsError(current.object,current.mesh,current.signature):'Open UV tools first.';launch.disabled=!!reason;note.textContent=reason||'Preview and apply an opaque PBR material to the whole UV.';if(session&&(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload))close();}};
}
