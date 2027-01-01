// Author a private native material draft on an existing UV layout; never
// mutate texture-paint layers or reinterpret imported materials.
import * as THREE from 'three';
import {packPBRMapSet} from './pbr-paint-layers.js?v=0.36.18.1516';
import {materialZoneTargets,bakeMaterialZone} from './material-zone-core.js?v=0.36.18.1510';
import {materialPlacement,placed,mapPlacement,placementFromTexture,updatePlacementTexture,bakeMaterialPlacement} from './material-placement.js?v=0.36.18.1507';
import {installMaterialSetImport} from './material-set-import-ui.js?v=0.36.18.1516';
import {installProceduralMaterials} from './procedural-material-ui.js?v=0.36.18.1515';
import {installSmartMaterials} from './smart-material-ui.js?v=0.36.18.1516';
import {smartMaterialReason} from './smart-material-core.js?v=0.36.18.1516';
import {installMyMaterials} from './my-materials.js?v=0.36.18.1515';
import {installPolyHavenMaterialLibrary} from './polyhaven-material-library.js?v=0.36.18.1507';
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadScalarPNG} from './nomad-scalar-png.js?v=0.36.18.1507';
import {validateNomadResource,nomadLitSurfaceSource,nomadPBRSurfaceSources} from './nomad-material-resource.js?v=0.36.18.1501';
import {createUVImageOverlay,decodeSurfaceImage} from './uv-image-surface-preview.js?v=0.36.18.1507';
import {paintMaterialEnvironments} from './paint-material-environment.js?v=0.36.18.925';
export const MATERIAL_SLOTS=['color','normal','roughness','metalness','emissive','opacity','displacement'];
const labels={color:'Base colour',normal:'Normal',roughness:'Roughness',metalness:'Metalness',emissive:'Emissive',opacity:'Opacity',displacement:'Height · NOM displacement'};
const scalar=slot=>['roughness','metalness','opacity','displacement'].includes(slot),MAX=16*1024*1024,TOTAL=24*1024*1024;
const materialName='BoxLab PBR slots';
const texture=(index,name,placement)=>({index,name,projection:'uv',...mapPlacement(placement),wrapS:'repeat',wrapT:'repeat',minFilter:'auto',magFilter:'auto'});
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const clamp=(v,min=0,max=1)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):min;
export async function prepareMaterialSlot(slot,data,name='Map.png'){
 if(!MATERIAL_SLOTS.includes(slot)||!(data instanceof Uint8Array)||data.length<45||data.length>MAX)throw Error('Choose a PNG map within 16 MiB.');
 let width,height;
 if(scalar(slot)&&data[25]===0){
  const decoded=await decodeNomadHeightPNG(data,true);({width,height}=decoded);
  if(!((decoded.bitDepth===8)||(slot==='displacement'&&decoded.bitDepth===16))||width<16||height<16||width>2048||height>2048)throw Error(slot==='displacement'?'Height maps need 16–2048px grayscale8/16 PNG.':'Scalar maps need 16–2048px grayscale8 PNG.');
 }else{
  const decoded=await decodeNomadColourPixels(data,true);({width,height}=decoded);
  if(width<16||height<16||width>2048||height>2048)throw Error('Colour and data maps need 16–2048px RGB/RGBA8 PNG.');
  const pixels=decoded.rgba;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i+3]!==255)throw Error('Use opaque PNG pixels; author transparency with the separate Opacity slot.');
   if(scalar(slot)&&(pixels[i]!==pixels[i+1]||pixels[i]!==pixels[i+2]))throw Error('Scalar maps must be grayscale, not packed RGB.');
  }
  if(scalar(slot))data=await encodeNomadScalarPNG(pixels,width,height,1);
 }
 return {name:String(name).slice(0,100)||'Map.png',data,width,height};
}
let white;
export async function defaultMaterialDraft(){
 white??=prepareMaterialSlot('color',await encodeNomadColourPNG(new Uint8Array(16*16*4).fill(255),16,16),'White.png');
 return {maps:{color:await white},values:{roughness:.5,metalness:0,normal:1,emissive:1,opacity:1,displacement:.1,displacementMid:.5}};
}
export function buildMaterialSlotsPayload(base,draft){
 const {maps,values}=draft;let placement;try{placement=materialPlacement(draft.placement);}catch(e){return {reason:e.message};}
 if(base.nomadImportFit&&(!Number.isFinite(base.nomadImportFit.scale)||base.nomadImportFit.scale<=0||!Array.isArray(base.nomadImportFit.center)||base.nomadImportFit.center.length!==3||!base.nomadImportFit.center.every(Number.isFinite)))return {reason:'Native source placement is invalid.'};
 if(!maps.color)return {reason:'Base colour is required (white is available).'};
 const rough=maps.roughness,metal=maps.metalness;
 if(rough&&metal&&(rough.width!==metal.width||rough.height!==metal.height))return {reason:'Roughness and metalness maps must have equal dimensions for lossless GLB packing.'};
 const images=[],textures={};let bytes=0;
 for(const slot of MATERIAL_SLOTS){
  const map=maps[slot];if(!map)continue;
  if(map.data.length>MAX)return {reason:'Individual PNG map exceeds 16 MiB.'};bytes+=map.data.length;
  images.push({definition:{type:'image/png'},data:map.data});textures[slot]=texture(images.length-1,map.name,placement);
 }
 if(bytes>TOTAL)return {reason:'Map images exceed the combined 24 MiB material budget.'};
 const roughness=clamp(values.roughness),metalness=clamp(values.metalness),normal=clamp(values.normal,0,2),emissive=clamp(values.emissive);
 const opacity=clamp(values.opacity??1),blend=!!maps.opacity||opacity<1;
 const nominal={name:materialName,material_type:blend?'blending':'opaque',factorColor:[1,1,1],opacity:maps.opacity?1:opacity,factorOpacity:maps.opacity?opacity:1,...(blend?{use_color_opacity:0}:{}),roughness,metalness,factorRoughness:roughness,factorMetalness:metalness,factorNormal:normal,normal_neg_y:false,factorEmissive:[emissive,emissive,emissive],factorEmissiveStrength:1,textures};
 // Displacement has an exact native NOM representation but no editable mesh
 // or production viewport equivalent. Keep its bytes and native settings only.
 if(maps.displacement){nominal.factorDisplacement=clamp(values.displacement??.1);nominal.displacementMid=clamp(values.displacementMid??.5);nominal.displacementWorld=false;}
 const payload={version:1,source:'nomad',uvTopologySignature:base.uvTopologySignature,uvCorners:base.uvCorners,nomadMaterial:nominal,images,...(base.nomadImportFit?{nomadImportFit:{scale:base.nomadImportFit.scale,center:[...base.nomadImportFit.center]}}:{})};
 try{validateNomadResource(payload);}catch{return {reason:'Material source resources are invalid.'};}
 const color=nomadLitSurfaceSource(payload),valid=nomadPBRSurfaceSources(payload,color);
 if(!color||Object.keys(textures).some(slot=>!['color','displacement'].includes(slot)&&!valid[slot]))return {reason:'Material slots exceed supported native preview limits.'};
 return {payload};
}
// Only our exact, canonical authored material representation is editable again.
// Imported maps (including transformed or alpha resources) remain read-only.
export function existingMaterialDraft(payload){
 if(payload?.source!=='nomad'||payload.nomadMaterial?.name!==materialName)return null;
 try{
  validateNomadResource(payload);
  if(Object.keys(payload).some(k=>!['version','source','uvTopologySignature','uvCorners','nomadMaterial','images','nomadImportFit'].includes(k)))return null;
  const m=payload.nomadMaterial,maps={},seen=new Set();
  for(const [slot,t] of Object.entries(m.textures||{})){
   if(!MATERIAL_SLOTS.includes(slot))return null;
   const resource=payload.images[t.index],data=resource.data,def=resource.definition;
   if(def.type!=='image/png'||Object.keys(def).some(k=>!['type','offset','length'].includes(k))||(def.length!=null&&def.length!==data.length)||(def.offset!=null&&(!Number.isSafeInteger(def.offset)||def.offset<0))||data.length<45||!([137,80,78,71,13,10,26,10].every((b,i)=>data[i]===b)))return null;
   seen.add(t.index);const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
   maps[slot]={name:t.name,data,width:v.getUint32(16),height:v.getUint32(20)};
  }
  const values={roughness:m.roughness,metalness:m.metalness,normal:m.factorNormal,emissive:m.factorEmissive[0],opacity:maps.opacity?m.factorOpacity:m.opacity,displacement:m.factorDisplacement??.1,displacementMid:m.displacementMid??.5};
  const placement=placementFromTexture(m.textures.color);if(!placement)return null;
  const rebuilt=buildMaterialSlotsPayload(payload,{maps,values,placement}).payload;
  // File → NOM legitimately deduplicates identical image bytes and adds
  // binary offsets/lengths to the descriptors. Compare the exact per-slot
  // canonical material and image identity, not transport index numbering.
  const semantic=material=>({...material,textures:Object.fromEntries(Object.entries(material.textures||{}).map(([slot,{index,...map}])=>[slot,map]))});
  if(!rebuilt||seen.size!==payload.images.length||!same(semantic(m),semantic(rebuilt.nomadMaterial))||Object.entries(m.textures).some(([slot,t])=>rebuilt.images[rebuilt.nomadMaterial.textures[slot].index].data!==payload.images[t.index].data))return null;

  return {maps,values,...(placed(placement)?{placement}:{})};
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
 const old=expected.payload,prior=existingMaterialDraft(old);
 if(prior&&same(prior.values,draft.values)&&same(materialPlacement(prior.placement),materialPlacement(draft.placement))&&Object.keys(prior.maps).length===Object.keys(draft.maps).length&&Object.entries(prior.maps).every(([slot,map])=>draft.maps[slot]?.data===map.data&&draft.maps[slot]?.name===map.name))return {ok:true,changed:false};
 if(old.source==='nomad'&&same(old.nomadMaterial,next.payload.nomadMaterial)&&old.images.length===next.payload.images.length&&old.images.every((im,i)=>im.data===next.payload.images[i].data))return {ok:true,changed:false};
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready.'};
 const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record the material edit.'};
 object.glbPassthrough=next.payload;return {ok:true,changed:true};
}

export function installUVMaterialSlots({details,context,history,onApplied,setModelReview=()=>()=>{},blocked=()=>null,pickOnModel=()=>{}}) {
 const section=document.createElement('section');section.className='uv-menu-group';section.dataset.materialSlots='true';
 section.innerHTML='<strong>Material setup</strong><button type="button" data-material-open>Material slots · PBR</button><small data-material-note></small>';
 const zonePanel=document.createElement('section');zonePanel.className='uv-menu-group';zonePanel.dataset.materialZones='true';zonePanel.innerHTML='<div class="pbr-zone-controls"><label for="pbrZoneTarget">Material zones</label><select id="pbrZoneTarget" data-zone-target aria-label="Material zone target"></select><button type="button" data-zone-open disabled>Material zone…</button><button type="button" data-zone-pick hidden>Pick on model</button><small data-zone-note></small></div>';
 details.prepend(section);section.after(zonePanel);
 const launch=section.querySelector('[data-material-open]'),note=section.querySelector('[data-material-note]'),zoneSelect=zonePanel.querySelector('[data-zone-target]'),zoneLaunch=zonePanel.querySelector('[data-zone-open]'),zoneNote=zonePanel.querySelector('[data-zone-note]'),zonePick=zonePanel.querySelector('[data-zone-pick]');
 let zoneChoices=[],zoneListKey='',zoneListMesh=null,zoneListPayload=null;
 const dialog=document.createElement('dialog');dialog.id='boxlabMaterialSlots';dialog.setAttribute('aria-labelledby','pbrMaterialHeading');
 dialog.innerHTML='<div class="pbr-heading"><strong id="pbrMaterialHeading">Material slots · PBR</strong><button type="button" data-material-cancel autofocus>Cancel</button></div><p class="pbr-zone-intro" data-zone-intro hidden></p><div class="pbr-sources" role="group" aria-label="Material sources"><button type="button" data-material-library>Poly Haven</button><button type="button" data-my-materials>My Materials</button><button type="button" data-procedural-open>Create Material · procedural</button><button type="button" data-texture-set-open>Import texture set</button></div><div class="pbr-preview"><canvas width="240" height="240" data-material-preview aria-label="Lit material sphere preview"></canvas><small>Drag sphere to inspect · model preview is live</small></div><details class="pbr-placement"><summary>Material placement</summary><div data-pbr-placement-controls></div><small data-placement-error role="status"></small><div class="pbr-placement-actions"><button type="button" data-placement-reset>Reset placement</button><button type="button" data-placement-bake>Bake placement</button></div><small>Tap a value to type precisely, or drag the slider. Repeat, rotate and offset all maps together. Live placement is editable in NOM; bake at current source resolution before layered Paint or GLB.</small></details><div class="pbr-maps"></div><p class="pbr-caption">PNG maps up to 2048px · whole UV · 24 MiB set. Separate opacity. Height renders in Helios and is retained for NOM (no modelling viewport displacement). AO remains separate.</p><div class="pbr-actions"><button type="button" data-zone-preview hidden>Preview zone</button><button type="button" data-zone-edit hidden>Edit replacement</button><div role="status" data-material-status class="pbr-status"></div><button type="button" data-material-retry hidden>Retry sphere preview</button><button type="button" data-material-zip disabled>Save map set · ZIP</button><button type="button" data-material-apply disabled>Apply to whole UV</button></div>';
 const viewport=document.querySelector('#viewportWrap');document.body.append(dialog);
 // The existing modal is a body-level top-layer element, so it remains
 // cancellable even if BoxLab's opt-in compact/portrait gate hides #app.
 // Inherit the authoritative dock tokens from the viewport on each open/resize.
 function syncDockTokens(){
  const css=getComputedStyle(viewport);
  for(const name of ['--object-dock-width','--object-dock-edge','--object-dock-bg','--object-dock-accent'])dialog.style.setProperty(name,css.getPropertyValue(name));
 }
 window.addEventListener('resize',()=>{if(dialog.open)syncDockTokens();});
 const style=document.createElement('style');
 // Keep the private modal transaction, but dock it to the same viewport edge
 // and width as Objects. The transparent backdrop preserves the model and the
 // UV source panel is temporarily tucked away, not closed or re-created.
 style.textContent=`
 #boxlabMaterialSlots{
  position:fixed;top:calc(var(--boxlab-topbar-h,60px) + 8px);right:var(--object-dock-edge);left:auto;bottom:auto;
  width:var(--object-dock-width);max-width:calc(100vw - 16px);
  max-height:calc(100dvh - var(--boxlab-topbar-h,60px) - 24px);margin:0;transform:none;
  color:#eef1f7;background:var(--object-dock-bg);border:1px solid #ffffff30;border-radius:12px;
  box-sizing:border-box;padding:8px;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
  touch-action:pan-y;pointer-events:auto;box-shadow:0 10px 28px #0006;font:12px/1.35 system-ui;
 }
 html.boxlab-left-handed #boxlabMaterialSlots{right:auto;left:max(8px,env(safe-area-inset-left))}
 #boxlabMaterialSlots::backdrop{background:transparent}
 body:has(>#boxlabMaterialSlots[open]) #boxlabToolSessionHost:has(#meshHealthSession){visibility:hidden}
 #boxlabMaterialSlots [hidden]{display:none!important}
 #boxlabMaterialSlots button{min-height:36px;min-width:0;font-size:12px;padding:4px 7px;border-radius:8px}
 #boxlabMaterialSlots .pbr-heading{display:flex;align-items:center;justify-content:space-between;gap:4px;position:sticky;top:-8px;background:var(--object-dock-bg);padding:4px 0;z-index:2;font-size:13px}
 #boxlabMaterialSlots .pbr-preview{display:grid;justify-items:center;background:#1b222e;border-radius:8px;padding:4px;margin:4px 0}
 #boxlabMaterialSlots .pbr-preview canvas{width:112px;height:112px;touch-action:none;border-radius:56px}
 #boxlabMaterialSlots .pbr-preview small,#boxlabMaterialSlots .pbr-caption{color:#bac4d4;font-size:11px;line-height:1.3}
 #boxlabMaterialSlots .pbr-caption{margin:5px 0;overflow-wrap:anywhere}
 #boxlabMaterialSlots .pbr-sources{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin:4px 0}
 #boxlabMaterialSlots .pbr-sources button{width:100%;min-height:40px;margin:0!important;line-height:1.2;white-space:normal}
 #boxlabMaterialSlots .pbr-sources [data-smart-open]{grid-column:1/-1}
 #boxlabMaterialSlots:is(.pbr-library-open,.pbr-my-materials-open,.pbr-procedural-open,.pbr-texture-set-open,.pbr-smart-open,.pbr-zone-review) .pbr-sources{display:none!important}
 #boxlabMaterialSlots .pbr-maps{display:grid;gap:4px}
 #boxlabMaterialSlots .pbr-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto auto;align-items:center;gap:2px 4px;background:#ffffff07;border:1px solid #ffffff16;border-radius:8px;padding:4px;min-width:0}
 #boxlabMaterialSlots .pbr-row img,#boxlabMaterialSlots .pbr-empty{width:34px;height:34px;border-radius:6px;background:#364150;object-fit:cover}
 #boxlabMaterialSlots .pbr-row strong{display:block;font-size:12px;white-space:normal;overflow-wrap:anywhere}
 #boxlabMaterialSlots .pbr-row small{display:block;color:#bac4d4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}
 #boxlabMaterialSlots .pbr-row button{padding-inline:5px;font-size:11px}
 #boxlabMaterialSlots .pbr-row label{grid-column:2/-1;display:grid;grid-template-columns:minmax(0,1fr) 31px;align-items:center;gap:4px;min-width:0}
 #boxlabMaterialSlots .pbr-row label.pbr-height-value{grid-template-columns:50px minmax(0,1fr) 31px}#boxlabMaterialSlots .pbr-row label.pbr-height-value span{font-size:11px;color:#bac4d4}#boxlabMaterialSlots .pbr-row label input{width:100%;min-width:0;min-height:28px;margin:0;accent-color:var(--object-dock-accent);touch-action:none}
 #boxlabMaterialSlots .pbr-row output{text-align:right;font-size:11px;color:#bac4d4;font-variant-numeric:tabular-nums}
 #boxlabMaterialSlots .pbr-status{color:#c7dffa;font-size:11px;line-height:1.3;min-height:15px;overflow-wrap:anywhere;margin:2px 0 4px}
 #boxlabMaterialSlots .pbr-actions{position:sticky;bottom:-8px;padding:4px 0;background:var(--object-dock-bg);border-top:1px solid #ffffff20;z-index:1}
 #boxlabMaterialSlots [data-my-materials]{width:100%;margin:2px 0 4px}
 #boxlabMaterialSlots .pbr-placement{padding:4px;background:#ffffff07;border-radius:8px;margin:4px 0}
 #boxlabMaterialSlots .pbr-placement summary{font-weight:650;padding:5px;cursor:pointer}
 #boxlabMaterialSlots .pbr-placement .pbr-placement-row{display:grid;grid-template-columns:54px minmax(0,1fr) 66px;align-items:center;gap:3px;min-height:36px}
 #boxlabMaterialSlots .pbr-placement input[type=range]{width:100%;min-width:0;touch-action:none;accent-color:var(--object-dock-accent)}
 #boxlabMaterialSlots .pbr-placement input[data-placement-exact]{width:100%;min-width:0;box-sizing:border-box;min-height:34px;padding:4px;text-align:right;font-size:16px;font-variant-numeric:tabular-nums;touch-action:manipulation}
 #boxlabMaterialSlots [data-placement-exact][aria-invalid=true]{border-color:#f99}
 #boxlabMaterialSlots [data-placement-error]{color:#ffb9ae;display:block;overflow-wrap:anywhere}
 #boxlabMaterialSlots [data-placement-error]:empty{display:none}
 #boxlabMaterialSlots .pbr-placement-actions{display:flex;gap:4px}
 #boxlabMaterialSlots .pbr-placement-actions button{flex:1}
 #boxlabMaterialSlots [data-material-library]{width:100%;background:#265e83;margin:4px 0}
 #boxlabMaterialSlots.pbr-library-open :is([data-material-library],[data-my-materials],.pbr-preview,.pbr-placement,.pbr-maps,.pbr-caption,.pbr-actions){display:none}
 #boxlabMaterialSlots.pbr-my-materials-open :is([data-material-library],[data-my-materials],.pbr-preview,.pbr-placement,.pbr-maps,.pbr-caption,.pbr-actions){display:none}
 #boxlabMaterialSlots .ph-credit{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:4px 0}
 #boxlabMaterialSlots .ph-credit a{color:#b9d8fa;font-size:11px}
 #boxlabMaterialSlots .ph-panel input,#boxlabMaterialSlots .ph-panel select{box-sizing:border-box;width:100%;min-height:36px;color:#eef1f7;background:#222b38;border:1px solid #ffffff30;border-radius:6px;margin:3px 0;padding:5px;font:inherit}
 #boxlabMaterialSlots [data-ph-height-label]{display:flex;align-items:center;gap:5px;font-size:11px}
 #boxlabMaterialSlots input[data-ph-height]{width:20px;min-height:20px;flex:none;accent-color:var(--object-dock-accent)}
 #boxlabMaterialSlots .ph-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin:4px 0}
 #boxlabMaterialSlots .ph-grid button{display:grid;align-content:start;gap:3px;padding:3px;overflow:hidden;text-align:left}
 #boxlabMaterialSlots .ph-grid img{width:100%;aspect-ratio:1;object-fit:cover;background:#26313e;border-radius:4px}
 #boxlabMaterialSlots .ph-grid span{display:block;overflow-wrap:anywhere;font-size:11px}
 #boxlabMaterialSlots .ph-pages{display:flex;justify-content:space-between;align-items:center;gap:3px}
 #boxlabMaterialSlots [data-ph-detail]{display:grid;gap:6px}
 #boxlabMaterialSlots [data-ph-large]{width:100%;aspect-ratio:1;object-fit:contain;background:#222b38;border-radius:6px}
 #boxlabMaterialSlots [data-ph-download]{background:#265e83;width:100%}
 #boxlabMaterialSlots [data-ph-status]{color:#c7dffa;overflow-wrap:anywhere;margin-top:4px}
 #boxlabMaterialSlots [data-material-zip]{width:100%;margin-top:3px}
 #boxlabMaterialSlots [data-material-apply],#boxlabMaterialSlots [data-zone-preview],#boxlabMaterialSlots [data-zone-edit]{width:100%;background:#265e83;margin-top:3px}
 #boxlabMaterialSlots .pbr-zone-intro{font-size:11px;color:#c7dffa;margin:4px 0}
 #boxlabMaterialSlots.pbr-zone-review :is([data-material-library],[data-my-materials],.pbr-placement,.pbr-maps,.pbr-caption){display:none}
 #boxlabMaterialSlots.pbr-library-open .pbr-zone-intro,#boxlabMaterialSlots.pbr-my-materials-open .pbr-zone-intro{display:none}
 [data-material-zones] .pbr-zone-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px}
 [data-material-zones] .pbr-zone-controls label{grid-column:1/-1;font-size:12px;font-weight:650}
 [data-material-zones] [data-zone-note]{grid-column:1/-1;line-height:1.35}
 [data-material-zones] .pbr-zone-controls select{width:100%;min-height:36px;min-width:0;box-sizing:border-box;padding:4px;color:#eef1f7;background:#222b38;border:1px solid #ffffff30;border-radius:6px}
 [data-material-zones] .pbr-zone-controls:has(select:disabled) :is(select,button){display:none}
 [data-material-zones] [data-zone-open]{min-height:36px;font-weight:650;padding-inline:7px}
 [data-material-zones] [data-zone-pick]{grid-column:1/-1;min-height:36px;font-weight:650}
 @media(max-width:740px){#boxlabMaterialSlots .pbr-row{grid-template-columns:30px minmax(0,1fr) auto auto;gap:2px 3px}#boxlabMaterialSlots .pbr-row img,#boxlabMaterialSlots .pbr-empty{width:30px;height:30px}#boxlabMaterialSlots .pbr-row button{padding-inline:4px}}
 `;
 document.head.append(style);
 const select=q=>dialog.querySelector(q),status=select('[data-material-status]'),apply=select('[data-material-apply]'),zip=select('[data-material-zip]'),retry=select('[data-material-retry]');let canvas=select('[data-material-preview]');
 const controlRows={},sliders={};let session=null,draft=null,renderer=null,scene=null,camera=null,body=null,overlay=null,hidden=null,frame=0,delay=0,token=0,ready=false,loading=false,drag=null,urls=[],notice='',factorEnvironment=null,modelMesh=null,modelSource=null,modelEnvironment=null,restoreReview=null,materialLabel='My Material',zonePrepared=false,zoneOriginal=null,zoneHighlight=null;
 const zonePreview=select('[data-zone-preview]'),zoneEdit=select('[data-zone-edit]'),zoneIntro=select('[data-zone-intro]');
 function updateZoneControls(){
  const active=!!session?.zone;
  zoneIntro.hidden=!active;zonePreview.hidden=!active||zonePrepared;zoneEdit.hidden=!active||!zonePrepared;
  zonePreview.disabled=loading||!!placementErrors.size;zoneEdit.disabled=loading;
  dialog.classList.toggle('pbr-zone-review',active&&(zonePrepared||loading&&!!zoneOriginal));
  apply.textContent=active?'Bake material zone':'Apply to whole UV';
  zoneIntro.textContent=active?(zonePrepared?'Combined atlas preview · UVs and model topology are unchanged. Apply bakes the selected zone into the native material.':session.zone.label+' · '+session.zone.faces.length+' faces. Choose the replacement material, then Preview zone. Other islands retain their sampled finish. Save original and reusable materials in My Materials before baking.'):'';
 }
 function stopZoneHighlight(){if(zoneHighlight){zoneHighlight.removeFromParent();zoneHighlight.geometry.dispose();zoneHighlight.material.dispose();zoneHighlight=null;}}
 function showZoneHighlight(){
  stopZoneHighlight();if(!session?.zone||zonePrepared||!session.scene||!session.body||!session.owner)return;
  const geometry=session.owner.buildUVPreviewGeometry(session.mesh,session.payload,{faceIndices:true});if(!geometry)return;
  try{
   const position=geometry.attributes.position,index=geometry.index,faces=geometry.userData.boxlabTriangleFaces,ids=new Set(session.zone.faces),count=index?.count??position.count,coords=[];
   if(faces?.length!==count/3)return;
   for(let i=0;i<count;i+=3)if(ids.has(faces[i/3]))for(let j=0;j<3;j++){const id=index?index.getX(i+j):i+j;coords.push(position.getX(id),position.getY(id),position.getZ(id));}
   if(!coords.length)return;
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
   const m=new THREE.MeshBasicMaterial({color:0xffbb4d,transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
   zoneHighlight=new THREE.Mesh(g,m);zoneHighlight.name='BoxLab material zone highlight';zoneHighlight.userData.boxlabRenderOverlay=true;zoneHighlight.raycast=()=>{};zoneHighlight.matrixAutoUpdate=false;session.body.updateWorldMatrix(true,false);zoneHighlight.matrix.copy(session.body.matrixWorld);zoneHighlight.renderOrder=151;session.scene.add(zoneHighlight);
  }finally{geometry.dispose();}
 }
 function currentZoneSession(identity,generation){
  const c=context();
  return session===identity&&token===generation&&c?.object===identity.object&&c.mesh===identity.mesh&&c.object.glbPassthrough===identity.payload&&c.signature(c.mesh)===identity.signatureValue;
 }
 zonePreview.onclick=async()=>{
  if(!session?.zone||!draft||zonePrepared||loading||placementErrors.size)return;
  const identity=session,generation=++token;zoneOriginal=draft;loading=true;stopPreview();syncApply();updateZoneControls();status.textContent='Preparing zone atlas…';
  try{
   const next=await bakeMaterialZone({mesh:identity.mesh,payload:identity.payload,owner:identity.owner,target:identity.zone,base:identity.baseDraft,replacement:zoneOriginal,prepare:prepareMaterialSlot,current:()=>currentZoneSession(identity,generation),progress:(slot,size)=>{status.textContent='Baking '+size+'px zone · '+labels[slot]+'…';}});
   if(!currentZoneSession(identity,generation))return;
   const check=buildMaterialSlotsPayload(identity.payload,next.draft);if(!check.payload)throw Error(check.reason);
   draft=next.draft;zonePrepared=true;notice='';stopZoneHighlight();refreshRows();
  }catch(e){if(session===identity&&token===generation){draft=zoneOriginal;zonePrepared=false;zoneOriginal=null;notice=e.message;}}
  finally{if(session===identity&&token===generation){loading=false;refreshSliders();updateZoneControls();schedule();}}
 };
 zoneEdit.onclick=()=>{if(!session?.zone||!zonePrepared||!zoneOriginal||loading)return;draft=zoneOriginal;zoneOriginal=null;zonePrepared=false;notice='';clearPlacementErrors();refreshRows();refreshSliders();updateZoneControls();schedule();showZoneHighlight();};
 for(const slot of MATERIAL_SLOTS){
  const row=document.createElement('div');row.className='pbr-row';row.dataset.slot=slot;
  row.innerHTML='<span class="pbr-empty"></span><div><strong></strong><small></small></div><button type="button" data-load>Load</button><button type="button" data-clear>'+ (slot==='color'?'White':'Clear')+'</button><input type="file" accept="image/png,.png" hidden>';
  row.querySelector('strong').textContent=labels[slot];
  const file=row.querySelector('input');row.querySelector('[data-load]').onclick=()=>file.click();
  file.addEventListener('change',async()=>{
   const f=file.files?.[0],identity=session;file.value='';if(!f||!session||!draft)return;
   const generation=++token;loading=true;syncApply();status.textContent='Validating '+labels[slot]+'…';
   try{
    if(f.size>MAX)throw Error('Map exceeds 16 MiB.');
    const prepared=await prepareMaterialSlot(slot,new Uint8Array(await f.arrayBuffer()),f.name);
    if(session!==identity||generation!==token)return;
    const candidate={...draft,maps:{...draft.maps,[slot]:prepared}};delete candidate.procedural;const check=buildMaterialSlotsPayload(session.payload,candidate);
    if(!check.payload)throw Error(check.reason);
    draft=candidate;notice='';loading=false;refreshRows();if(slot==='metalness'&&draft.values.metalness===0){draft.values={...draft.values,metalness:1};refreshSliders();}
    schedule();
   }catch(e){if(session===identity&&generation===token){loading=false;notice=e.message;refreshRows();syncApply();status.textContent=notice+' Previous map retained.';if(ready&&overlay){updatePreviewValues();markReady();}else if(!frame&&!delay)schedule();}}
  });
  row.querySelector('[data-clear]').onclick=async()=>{
   const identity=session;if(!identity||!draft)return;
   const generation=++token;stopPreview();ready=false;loading=true;apply.disabled=true;
   const maps={...draft.maps};if(slot==='color')maps.color=(await defaultMaterialDraft()).maps.color;else delete maps[slot];
   if(session!==identity||generation!==token)return;draft={...draft,maps};delete draft.procedural;notice='';loading=false;refreshRows();schedule();
  };
  controlRows[slot]=row;select('.pbr-maps').append(row);
 }
 for(const [key,label] of [['roughness','Roughness'],['metalness','Metalness'],['normal','Normal strength'],['emissive','Emissive strength'],['opacity','Opacity'],['displacement','Displacement strength'],['displacementMid','Displacement midpoint']]){
  const el=document.createElement('label');el.className='pbr-slot-value';el.title=label;const height=key==='displacement'||key==='displacementMid';if(height)el.classList.add('pbr-height-value');el.innerHTML=(height?'<span>'+(key==='displacement'?'Strength':'Midpoint')+'</span>':'')+'<input type="range" min="0" max="'+(key==='normal'?2:1)+'" step=".05"><output></output>';
  const input=el.querySelector('input');input.setAttribute('aria-label',label);input.addEventListener('input',()=>{if(!session||!draft)return;const beforeOpaque=(draft.values.opacity??1)===1&&!draft.maps.opacity;draft={...draft,values:{...draft.values,[key]:Number(input.value)}};refreshSliders();syncApply();const afterOpaque=(draft.values.opacity??1)===1&&!draft.maps.opacity;if(key==='opacity'&&beforeOpaque!==afterOpaque&&!loading){schedule();return;}if(ready&&overlay){updatePreviewValues();markReady();}else if(!loading&&!frame&&!delay)schedule();});
  sliders[key]={input,output:el.querySelector('output')};controlRows[key==='displacementMid'?'displacement':key].append(el);
 }
 const placementInputs={},placementErrors=new Map(),placementError=select('[data-placement-error]');
 const shownPlacement=(p,key)=>key==='rotation'?p[key]*180/Math.PI:p[key];
 const displayPlacement=n=>String(Number(n.toFixed(4)));
 function placementErrorFor(key,message=''){
  if(message)placementErrors.set(key,message);else placementErrors.delete(key);
  placementInputs[key].exact.setAttribute('aria-invalid',String(!!message));
  placementError.textContent=placementErrors.values().next().value??'';
 }
 function clearPlacementErrors(){for(const key of Object.keys(placementInputs))placementErrorFor(key);}
 function changePlacement(key,value){
  if(!session||!draft||loading)return;
  const p=materialPlacement(draft.placement);p[key]=key==='rotation'?value*Math.PI/180:value;
  materialPlacement(p);draft={...draft,placement:p};placementErrorFor(key);refreshPlacement();
  if(ready&&overlay){updatePreviewValues();markReady();}else if(!frame&&!delay)schedule();
  syncApply();
 }
 for(const [key,label,min,max,step] of [['repeat','Repeat',.25,16,.25],['rotation','Rotate °',-180,180,1],['u','Offset U',-1,1,.01],['v','Offset V',-1,1,.01]]){
  const el=document.createElement('div');el.className='pbr-placement-row';el.innerHTML='<span></span><input type="range"><input type="text" data-placement-exact>';el.firstElementChild.textContent=label;
  const input=el.querySelector('[type=range]'),exact=el.querySelector('[data-placement-exact]'),name=key==='rotation'?'Rotate':label;
  input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label','Material '+name);
  exact.dataset.placementExact=key;exact.inputMode=min<0?'text':'decimal';exact.enterKeyHint='done';exact.autocomplete='off';exact.spellcheck=false;exact.maxLength=12;exact.title='Tap to type an exact value';exact.setAttribute('aria-label','Material '+name+' exact value');
  placementInputs[key]={input,exact,step};select('[data-pbr-placement-controls]').append(el);
  function settle(){
   if(!session||!draft||loading)return false;
   const raw=exact.value.trim().replace(',','.'),value=Number(raw);
   if(!/^[+-]?(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(raw)||!Number.isFinite(value)||value<min||value>max){
    placementErrorFor(key,name+': enter '+min+' to '+max+' (up to 4 decimal places).');refreshPlacement();syncApply();return false;
   }
   if(displayPlacement(shownPlacement(materialPlacement(draft.placement),key))!==displayPlacement(value)||placementErrors.has(key))changePlacement(key,value);
   else{placementErrorFor(key);refreshPlacement();syncApply();}
   return true;
  }
  exact.addEventListener('focus',()=>exact.select());
  exact.addEventListener('blur',settle);
  exact.addEventListener('keydown',event=>{
   if(event.key==='Enter'){event.preventDefault();event.stopPropagation();if(settle())exact.blur();}
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();placementErrorFor(key);refreshPlacement();syncApply();exact.blur();}
  });
  input.oninput=()=>{if(!draft||loading)return;let value=Number(input.value);if(input.step==='any'){value=Number((min+Math.round((value-min)/step)*step).toFixed(8));input.step=String(step);}changePlacement(key,value);};
 }
 const bake=select('[data-placement-bake]');select('[data-placement-reset]').onclick=()=>{if(!draft||loading)return;clearPlacementErrors();draft={...draft,placement:materialPlacement()};refreshPlacement();if(ready&&overlay){updatePreviewValues();markReady();}else schedule();};
 bake.onclick=async()=>{if(!draft||!session||loading||placementErrors.size||!placed(draft.placement))return;const prior=draft,identity=session,generation=++token;loading=true;stopPreview();refreshPlacement();syncApply();try{const next=await bakeMaterialPlacement(prior,prepareMaterialSlot,{current:()=>session===identity&&token===generation,uvCorners:identity.payload.uvCorners,progress:slot=>{status.textContent='Baking material placement · '+labels[slot]+'…';}});if(session!==identity||token!==generation)return;const check=buildMaterialSlotsPayload(session.payload,next);if(!check.payload)throw Error(check.reason);draft=next;delete draft.procedural;notice='';refreshRows();}catch(e){if(session===identity&&token===generation)notice=e.message;}finally{if(session===identity&&token===generation){loading=false;refreshSliders();schedule();}}};
 function refreshPlacement(){if(!draft)return;const p=materialPlacement(draft.placement);for(const [k,{input,exact,step}] of Object.entries(placementInputs)){const n=shownPlacement(p,k),lo=Number(input.min),aligned=Math.abs((n-lo)/step-Math.round((n-lo)/step))<1e-8;input.step=aligned?String(step):'any';input.value=n;input.disabled=exact.disabled=loading;if(!placementErrors.has(k))exact.value=displayPlacement(n);input.setAttribute('aria-valuetext',displayPlacement(n)+(k==='rotation'?' degrees':''));}bake.disabled=loading||!!placementErrors.size||!placed(p);}
 function refreshSliders(){refreshPlacement();for(const [key,el] of Object.entries(sliders)){el.input.value=draft.values[key];el.output.value=Number(draft.values[key]).toFixed(2);}}
 function refreshRows(){
  select('[data-procedural-open]').textContent=draft.procedural?'Edit procedural recipe':'Create Material · procedural';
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
 function stopModelPreview(){if(modelMesh){modelMesh.removeFromParent();modelMesh.geometry.dispose();modelMesh.material.dispose();modelMesh=null;}modelEnvironment?.release();modelEnvironment=null;if(modelSource){modelSource.body.visible=modelSource.visible;modelSource=null;}}
 function showModelPreview(){if(session?.zone&&!zonePrepared)return;if(!session?.scene||!session.body?.geometry||!session.owner?.buildUVPreviewGeometry||!overlay?.material)return;stopModelPreview();const payload=buildMaterialSlotsPayload(session.payload,draft).payload;if(!payload)return;const geometry=session.owner.buildUVPreviewGeometry(session.mesh,payload);if(!geometry)return;const material=overlay.material.clone();material.onBeforeCompile=overlay.material.onBeforeCompile;material.customProgramCacheKey=overlay.material.customProgramCacheKey;material.envMap=null;
  if(draft.values.metalness>0&&!session.scene.environment){try{modelEnvironment=paintMaterialEnvironments.acquire(globalThis.__boxlabBridgeState?.renderer);if(modelEnvironment)material.envMap=modelEnvironment.texture;}catch{/* direct light fallback */}}
  modelMesh=new THREE.Mesh(geometry,material);modelMesh.name='BoxLab private material placement';modelMesh.userData.boxlabRenderOverlay=true;modelMesh.raycast=()=>{};session.body.updateWorldMatrix(true,false);modelMesh.matrixAutoUpdate=false;modelMesh.matrix.copy(session.body.matrixWorld);modelMesh.castShadow=session.body.castShadow;modelMesh.receiveShadow=session.body.receiveShadow;session.scene.add(modelMesh);modelSource={body:session.body,visible:session.body.visible};session.body.visible=false;}
 function stopPreview(){stopModelPreview();if(delay){clearTimeout(delay);delay=0;}if(frame){clearTimeout(frame);frame=0;}overlay?.userData.boxlabUVImageDispose?.();overlay=null;factorEnvironment?.release();factorEnvironment=null;ready=false;apply.disabled=true;retry.hidden=true;}
 // Slider drags never invalidate the decoded-map preview: update its own
 // material and retain all images/textures. A pending decode takes the latest
 // draft factors on completion instead of repeatedly restarting.
 function updatePreviewValues(){
  const m=overlay?.material;if(!m||!draft)return;
  const {roughness,metalness,normal,emissive,opacity=1}=draft.values;
  for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','alphaMap'])updatePlacementTexture(m[key],draft.placement);
  m.roughness=roughness;m.metalness=metalness;if(m.transparent)m.opacity=opacity;
  if(m.normalMap)m.normalScale.set(normal,normal);
  if(m.emissiveMap)m.emissive.setRGB(emissive,emissive,emissive);
  if(m.metalnessMap&&metalness>0&&!m.envMap){
   try{factorEnvironment??=paintMaterialEnvironments.acquire(renderer);if(factorEnvironment){m.envMap=factorEnvironment.texture;m.needsUpdate=true;}}catch{/* Direct-light fallback like the existing preview owner. */}
  }
  if(modelMesh){const mm=modelMesh.material;mm.roughness=roughness;mm.metalness=metalness;if(mm.transparent)mm.opacity=opacity;if(mm.normalMap)mm.normalScale.copy(m.normalScale);if(mm.emissiveMap)mm.emissive.copy(m.emissive);
    if(metalness>0&&!mm.envMap&&!session.scene.environment){try{modelEnvironment??=paintMaterialEnvironments.acquire(globalThis.__boxlabBridgeState?.renderer);if(modelEnvironment){mm.envMap=modelEnvironment.texture;mm.needsUpdate=true;}}catch{}}
  }
  redraw();
 }
 // Apply is owned by the validated native payload, not GPU work. The
 // author may choose to apply already-decoded/validated maps while the
 // optional lit sphere is still rendering on a slower device.
 function syncApply(){
  apply.disabled=zip.disabled=true;zip.textContent='Save map set · ZIP';updateZoneControls();
  if(!session||!draft||loading||placementErrors.size)return null;
  const current=context();
  if(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload||current.signature(current.mesh)!==session.signatureValue){
   status.textContent='Object or UVs changed; reopen material setup.';return null;
  }
  const check=buildMaterialSlotsPayload(session.payload,draft);
  if(!check.payload){status.textContent=check.reason;return null;}
  apply.disabled=procedural.active||smart.active||textureSet.active||!!session.zone&&(!zonePrepared||!ready||!modelMesh);
  // The shared ZIP format contains map bytes + factors, not live placement.
  // Refuse until placement is baked and any per-zone replacement is combined.
  zip.disabled=apply.disabled||placed(draft.placement);
  zip.textContent=placed(draft.placement)?'Bake placement before ZIP':'Save map set · ZIP';
  return check.payload;
 }
 function markReady(){
  if(session?.zone&&zonePrepared&&!modelMesh){previewFailure('Combined model preview unavailable.');return;}
  ready=true;retry.hidden=true;
  if(syncApply())status.textContent=(notice?notice+' Previous map retained. ':'')+(session?.zone?(zonePrepared?'Zone preview ready · Bake material zone commits the combined atlas.':'Replacement material ready · Preview zone to see the combined atlas.'):'Preview ready · Apply places these maps on the entire UV layout.')+(draft.maps.displacement?' Height renders in Helios and is retained for NOM; clear Height for GLB.':'')+(placed(draft.placement)?' Bake placement before Paint, map ZIP or GLB.':'');
 }
 function previewFailure(reason){
  ready=false;retry.hidden=false;
  if(syncApply())status.textContent=(notice?notice+' Previous map retained. ':'')+reason+(session?.zone?(zonePrepared?' Retry preview before baking the material zone.':' Preview zone once the replacement maps are ready.'):' Validated maps can still be applied.');
 }
 zip.onclick=()=>{
  const payload=syncApply();
  if(!payload||zip.disabled)return;
  try{
   const blob=packPBRMapSet(payload),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=(String(materialLabel||'BoxLab material').replace(/[^a-z0-9 _.-]/gi,'_').replace(/\.+$/,'')||'BoxLab material')+'-maps.zip';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   status.textContent='Map set ZIP download requested · check Files. Draft and model unchanged.';
  }catch(e){status.textContent='Map set ZIP: '+e.message;}
 };
 retry.onclick=()=>{if(session&&!loading)schedule();};
 function redraw(){if(renderer&&scene&&camera)renderer.render(scene,camera);}
 function schedule(){stopPreview();if(!syncApply())return;status.textContent=(notice?notice+' Previous map retained. ':'')+'Maps validated · sphere preview updating…';delay=setTimeout(preview,100);}
 function preview(){
  delay=0;if(!session)return;const result=buildMaterialSlotsPayload(session.payload,draft);
  if(!result.payload){previewFailure(result.reason);return;}
  if(!renderer){try{
   renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setSize(240,240,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x1b222e);
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(37,1,.1,20);camera.position.z=3.5;
   const g=new THREE.SphereGeometry(1,48,32),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
   hidden=new THREE.MeshBasicMaterial({visible:false});
   body=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x8c9aad,roughness:.6}));body.rotation.y=.45;scene.add(body,new THREE.HemisphereLight(0xffffff,0x5b6677,1.8));
   const key=new THREE.DirectionalLight(0xfff2df,3);key.position.set(3,4,5);const rim=new THREE.DirectionalLight(0xabcfff,1.8);rim.position.set(-4,1,-2);scene.add(key,rim);
  }catch(e){previewFailure('Material preview unavailable: '+e.message);return;}}
  let failed=false;
  const decode=async choice=>{
   try{const image=await decodeSurfaceImage(choice);if(!image)failed=true;return image;}
   catch(e){failed=true;throw e;}
  };
  overlay=createUVImageOverlay(body,null,result.payload,()=>body.geometry.clone(),hidden,{lit:true,renderer,decode});
  if(!overlay){previewFailure('Material preview memory limit; close other mapped previews or retry.');redraw();return;}
  const start=performance.now(),slots=Object.keys(result.payload.nomadMaterial.textures).filter(slot=>slot!=='displacement'),current=overlay;
  let shown=-1;
  function loop(){
   frame=0;if(!session||overlay!==current)return;
   const count=slots.filter(slot=>!!current.material[slot==='color'?'map':slot==='opacity'?'alphaMap':slot+'Map']).length;
   if(current.visible&&count!==shown){shown=count;redraw();}
   if(current.visible&&count===slots.length){updatePreviewValues();showModelPreview();markReady();return;}
   if(failed||current.parent!==body){previewFailure('A map could not be displayed. Review the map files or retry the sphere preview.');return;}
   if(performance.now()-start>60000){previewFailure('Sphere preview is taking too long. Retry preview or choose smaller maps.');return;}
   if(!loading)status.textContent=(notice?notice+' Previous map retained. ':'')+'Maps validated · sphere updating '+count+' / '+slots.length+'…';
   // A sparse progress poll avoids competing with image decode for every
   // animation frame; slow iPad decodes may legitimately take over 12 seconds.
   frame=setTimeout(loop,80);
  }
  frame=setTimeout(loop,0);
 }
 function close(){
  ++token;stopPreview();stopZoneHighlight();session=null;draft=null;zonePrepared=false;zoneOriginal=null;updateZoneControls();clearPlacementErrors();library.close();myMaterials.close();procedural.close(false);textureSet.close();smart.close(false);restoreReview?.();restoreReview=null;loading=false;drag=null;urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
  if(renderer){body?.geometry.dispose();body?.material.dispose();hidden?.dispose();renderer.dispose();renderer.forceContextLoss();renderer=null;scene=null;camera=null;body=null;hidden=null;const fresh=canvas.cloneNode();canvas.replaceWith(fresh);canvas=fresh;bindCanvas();}
  if(dialog.open)dialog.close();
 }
 async function open(zone=null){
  const current=context(),reason=blocked()||(current?materialSlotsError(current.object,current.mesh,current.signature):'Open Materials first.');
  if(reason){note.textContent=reason;return;}
  notice='';zonePrepared=false;zoneOriginal=null;materialLabel=current.object.name||'My Material';restoreReview=setModelReview();session={...current,payload:current.object.glbPassthrough,signatureValue:current.signature(current.mesh),zone,baseDraft:zone?existingMaterialDraft(current.object.glbPassthrough):null};
  if(zone&&!session.baseDraft){close();zoneNote.textContent='Apply a whole-UV base PBR material first.';return;}
  const identity=session;syncDockTokens();dialog.showModal();status.textContent='Preparing material…';
  const existing=existingMaterialDraft(session.payload);draft=zone?await defaultMaterialDraft():existing||await defaultMaterialDraft();
  if(session!==identity)return;refreshRows();refreshSliders();updateZoneControls();schedule();showZoneHighlight();
 }
 const textureSet=installMaterialSetImport({dialog,prepare:prepareMaterialSlot,
  onOpen(){++token;loading=true;stopPreview();syncApply();},
  onSet(set,name){
   if(!session||!draft)throw Error('Object changed; reopen material setup.');
   const current=context();
   if(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload||current.signature(current.mesh)!==session.signatureValue)throw Error('Object or UVs changed; reopen material setup.');
   const check=buildMaterialSlotsPayload(session.payload,set);
   if(!check.payload)throw Error(check.reason);
   clearPlacementErrors();draft=set;materialLabel=name;notice='';refreshRows();refreshSliders();
  },
  onClose(){loading=false;if(session&&draft){refreshRows();refreshSliders();schedule();}}
 });
 select('[data-texture-set-open]').onclick=()=>{if(session&&draft&&!loading&&!placementErrors.size&&!zonePrepared)textureSet.open();};
 const library=installPolyHavenMaterialLibrary({dialog,prepare:prepareMaterialSlot,
  onOpen(){++token;loading=true;stopPreview();},
  onSet(set,name){
   if(!session||!draft)throw Error('Object changed; reopen material setup.');
   const current=context();
   if(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload||current.signature(current.mesh)!==session.signatureValue)throw Error('Object or UVs changed; reopen material setup.');
   const check=buildMaterialSlotsPayload(session.payload,set);
   if(!check.payload)throw Error(check.reason);
   clearPlacementErrors();draft=set;materialLabel=name;notice='';refreshRows();refreshSliders();
  },
  onClose(){loading=false;if(session&&draft)schedule();}
 });
 const myMaterials=installMyMaterials({dialog,prepare:prepareMaterialSlot,getDraft:()=>draft&&session?{name:materialLabel,draft}:null,
  thumbnail:()=>{try{redraw();const thumb=document.createElement('canvas');thumb.width=thumb.height=96;thumb.getContext('2d').drawImage(canvas,0,0,96,96);return thumb.toDataURL('image/png');}catch{return '';}},
  onLoad(record){if(!session||!draft)throw Error('Material setup closed.');const check=buildMaterialSlotsPayload(session.payload,record.draft);if(!check.payload)throw Error(check.reason);clearPlacementErrors();draft=record.draft;materialLabel=record.name;notice='';refreshRows();refreshSliders();},
  onOpen(){++token;loading=true;stopPreview();},onClose(){loading=false;if(session&&draft)schedule();}
 });
 let proceduralOriginal=null;
 function proceduralDraft(maps,metadata=null){
  if(!session||!proceduralOriginal)throw Error('Material setup closed.');
  const current=context();
  if(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload||current.signature(current.mesh)!==session.signatureValue)throw Error('Object or UVs changed; reopen material setup.');
  const old=proceduralOriginal.draft,editing=!!old.procedural;
  const values=editing?{...old.values}:{roughness:1,metalness:1,normal:1,emissive:1,opacity:1,displacement:.1,displacementMid:.5};
  const next={maps,values,...(editing&&old.placement?{placement:old.placement}:{}),...(metadata?{procedural:metadata}:{})};
  const check=buildMaterialSlotsPayload(session.payload,next);if(!check.payload)throw Error(check.reason);
  return next;
 }
 const procedural=installProceduralMaterials({dialog,prepare:prepareMaterialSlot,
  onOpen(){proceduralOriginal={draft,label:materialLabel};++token;loading=true;syncApply();},
  onBusy(){loading=true;syncApply();},
  onPreview(maps,label){draft=proceduralDraft(maps);materialLabel=label;loading=false;notice='';schedule();},
  onUse(maps,metadata,label){draft=proceduralDraft(maps,metadata);materialLabel=proceduralOriginal.draft.procedural?proceduralOriginal.label:label;clearPlacementErrors();notice='';},
  onClose(accepted){const original=proceduralOriginal;proceduralOriginal=null;loading=false;if(!session||!original)return;if(!accepted){draft=original.draft;materialLabel=original.label;}refreshRows();refreshSliders();schedule();}
 });
 // Smart Wear operates on an existing whole-UV private material draft.
 // The same validated payload/apply owner is used, so Cancel never writes history.
 let smartOriginal=null;
 function smartDraft(next){
  const current=context();
  if(!session||!smartOriginal||!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload||current.signature(current.mesh)!==session.signatureValue||current.mesh.vertices.length!==smartOriginal.positions.length/3||current.mesh.vertices.some((v,i)=>v.x!==smartOriginal.positions[i*3]||v.y!==smartOriginal.positions[i*3+1]||v.z!==smartOriginal.positions[i*3+2]))throw Error('Object geometry or UVs changed; reopen material setup.');
  const check=buildMaterialSlotsPayload(session.payload,next);if(!check.payload)throw Error(check.reason);return next;
 }
 const smart=installSmartMaterials({dialog,prepare:prepareMaterialSlot,
  onOpen(){
   if(!session||!draft||loading||placementErrors.size)return null;
   if(session.zone)throw Error('Smart Wear needs the whole UV material. Bake the zone first.');
   const reason=smartMaterialReason(draft);if(reason)throw Error(reason);
   smartOriginal={draft,label:materialLabel,positions:Float64Array.from(session.mesh.vertices.flatMap(v=>[v.x,v.y,v.z]))};++token;loading=true;syncApply();
   return {mesh:session.mesh,payload:session.payload,owner:session.owner,base:draft};
  },
  onBusy(){loading=true;syncApply();},
  onPreview(next,label){draft=smartDraft(next);materialLabel=label;loading=false;notice='';schedule();},
  onUse(next,label){draft=smartDraft(next);materialLabel=label;clearPlacementErrors();notice='';},
  onClose(accepted){const previous=smartOriginal;smartOriginal=null;loading=false;if(!session||!previous)return;if(!accepted){draft=previous.draft;materialLabel=previous.label;}refreshRows();refreshSliders();schedule();},
  onError(reason){status.textContent=reason;}
 });
 select('[data-procedural-open]').onclick=()=>{if(session&&draft&&!loading&&!placementErrors.size&&!zonePrepared)procedural.open(draft.procedural||null);};
 select('[data-my-materials]').onclick=()=>{if(session&&draft&&!loading&&!placementErrors.size)myMaterials.open();};
 select('[data-material-library]').onclick=()=>{if(session&&draft&&!loading&&!placementErrors.size)library.open();};
 zonePick.onclick=()=>{if(!zonePick.hidden&&!zonePick.disabled)pickOnModel();};
 launch.onclick=()=>open();zoneLaunch.onclick=()=>{const chosen=zoneChoices[Number(zoneSelect.value)];if(chosen)open(chosen);};select('[data-material-cancel]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 apply.addEventListener('click',()=>{
  if(!session||loading||procedural.active||smart.active||textureSet.active||session.zone&&(!zonePrepared||!ready||!modelMesh)||!syncApply())return;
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
 function refreshZoneTargets(current,reason){
  const selected=current?.selectedFaces||[],key=JSON.stringify([reason,selected,current?.mesh?.faceGroups||[]]);
  if(zoneListPayload===current?.object.glbPassthrough&&zoneListMesh===current?.mesh&&zoneListKey===key)return;
  const selectionChanged=zoneListKey!==key;zoneListPayload=current?.object.glbPassthrough;zoneListMesh=current?.mesh;zoneListKey=key;
  const before=zoneChoices[Number(zoneSelect.value)];zoneChoices=[];
  let message=reason;
  if(!message&&!existingMaterialDraft(current.object.glbPassthrough))message='Apply a whole-UV base PBR material first.';
  if(!message){const result=materialZoneTargets(current.mesh,current.object.glbPassthrough,current.signature,{selectedFaces:selected});zoneChoices=result.targets;const partial=selected.length>0&&!zoneChoices.some(t=>t.kind==='selection');message=result.reason||(partial?(selected.length===current.mesh.faces.length?'All faces selected · use the whole PBR material.':'Selected faces cut through an island · separate with UV seams or select complete islands. Choose another separated zone.') : !zoneChoices.length?'No separate UV islands available.':result.limited?'Large atlas · choose a named Facegroup or select complete islands before entering UV for additional zones.':'Choose an island or Facegroup; Preview zone before baking.');}
  zoneSelect.replaceChildren();
  if(!zoneChoices.length){const o=document.createElement('option');o.textContent='No material zone';o.value='';zoneSelect.append(o);}
  else zoneChoices.forEach((target,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=target.label+' ('+target.faces.length+')';if(selectionChanged&&zoneChoices.some(t=>t.kind==='selection')?target.kind==='selection':before?.kind===target.kind&&before.id===target.id)o.selected=true;zoneSelect.append(o);});
  zoneNote.textContent=message;zonePick.hidden=zonePick.disabled=zoneSelect.disabled=zoneLaunch.disabled=!zoneChoices.length;
 }
 function zoneForFaces(faces){
  const current=context();
  if(!current||blocked()||materialSlotsError(current.object,current.mesh,current.signature)||!existingMaterialDraft(current.object.glbPassthrough))return null;
  return materialZoneTargets(current.mesh,current.object.glbPassthrough,current.signature,{selectedFaces:faces}).targets.find(t=>t.kind==='selection')||null;
 }
 return {close,zoneForFaces,openZone:zone=>open(zone),refresh(){const current=context(),reason=blocked()||(current?materialSlotsError(current.object,current.mesh,current.signature):'Open Materials first.');launch.disabled=!!reason;note.textContent=reason||'Full maps · Poly Haven · My Materials';refreshZoneTargets(current,reason);if(session&&(!current||current.object!==session.object||current.mesh!==session.mesh||current.object.glbPassthrough!==session.payload))close();}};
}
