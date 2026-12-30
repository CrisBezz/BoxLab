// BoxLab's render-only portable lighting setup. Never serializes geometry,
// camera, imported materials, render maps or renderer implementation objects.
export const LIGHTING_FILE_LIMIT=16*1024;
const ids=['key','fill','rim','accent'];
const environments=['studio','golden','loft','cornell','obsidian'];
const numeric=(v,min,max,key)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid '+key);return v};
const flag=(v,key)=>{if(typeof v!=='boolean')throw Error('Invalid '+key);return v};
const choice=(v,choices,key)=>{if(!choices.includes(v))throw Error('Invalid '+key);return v};
const record=(v,label)=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid '+label);return v};
function lightFields(value){
 const v=record(value,'light');
 const color=v.color;if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid light colour');
 return {id:choice(v.id,ids,'light ID'),enabled:flag(v.enabled,'light Enabled'),useKelvin:flag(v.useKelvin,'Kelvin mode'),
  kelvin:numeric(v.kelvin,2000,9500,'Kelvin'),color,intensity:numeric(v.intensity,0,60,'intensity'),
  azimuth:numeric(v.azimuth,-180,180,'azimuth'),elevation:numeric(v.elevation,6,85,'elevation'),
  distance:numeric(v.distance,0.1,100,'distance'),radius:numeric(v.radius,.05,1.6,'radius')};
}
function settingsFields(value){
 const v=record(value,'trace settings');
 return {environment:choice(v.environment,environments,'environment'),envIntensity:numeric(v.envIntensity,0,2,'environment intensity'),
  exposure:numeric(v.exposure,.4,2.4,'exposure'),maxBounces:choice(v.maxBounces,[1,2,3,4,5,6],'bounce count'),
  maxSamples:choice(v.maxSamples,[32,64,128,256,512],'sample target'),denoiser:flag(v.denoiser,'denoiser'),clayMode:flag(v.clayMode,'clay render')};
}
function validated(lights,settings){
 if(!Array.isArray(lights)||lights.length!==ids.length)throw Error('Lighting setup requires four lights');
 const clean=lights.map(lightFields),seen=new Set(clean.map(l=>l.id));
 if(seen.size!==ids.length)throw Error('Duplicate light ID');
 return {lights:ids.map(id=>clean.find(l=>l.id===id)),settings:settingsFields(settings)};
}
export function lightingSetupText(state){
 return JSON.stringify({format:'boxlab-lighting',version:1,...validated(state.lights,state.settings)},null,2)+'\n';
}
export function parseLightingSetup(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).byteLength>LIGHTING_FILE_LIMIT)throw Error('Lighting setup is too large');
 let data;try{data=JSON.parse(text)}catch{throw Error('Invalid lighting setup file')}
 record(data,'lighting setup');
 if(data.format!=='boxlab-lighting'||data.version!==1)throw Error('Unsupported lighting setup file');
 return validated(data.lights,data.settings);
}
// Validate complete payload and current compatible IDs before either owner is
// called. Current role/name order and all unrelated settings remain intact.
export function lightingSetupPatch(state,setup){
 const parsed=validated(setup.lights,setup.settings);
 if(!Array.isArray(state.lights)||state.lights.length!==ids.length||new Set(state.lights.map(l=>l.id)).size!==ids.length||state.lights.some(l=>!ids.includes(l.id)))throw Error('Current trace has incompatible lights');
 return {lights:state.lights.map(l=>({...l,...parsed.lights.find(p=>p.id===l.id)})),settings:parsed.settings};
}

// Full render setup is specific to a byte-identical traced GLB, not ordinal
// material IDs alone. Source textures stay in the scene/export owner; no map
// bytes, custom upload files, geometry, history or cached renderer objects.
export const RENDER_SETUP_FILE_LIMIT=64*1024;
const presetIds=['none','brushed-metal','carbon-weave','vulcanite','guilloche','concrete','cedar-wood','travertine','limestone','brick','terrazzo','ceramic-tile','plaster','corten-steel'];
const mapKeys=['hasCustomAlbedo','hasCustomNormal','hasCustomRoughness','hasCustomMetalness'];
function vector(v,key){if(!Array.isArray(v)||v.length!==3)throw Error('Invalid '+key);return v.map(n=>numeric(n,-1e8,1e8,key));}
function cameraFields(value){
 const v=record(value,'camera'),position=vector(v.position,'camera position'),target=vector(v.target,'camera target'),up=vector(v.up,'camera up');
 const offset=position.map((p,i)=>p-target[i]),distance=Math.hypot(...offset),upLength=Math.hypot(...up);
 if(distance<1e-5||distance>1e8||Math.abs(upLength-1)>1e-4||Math.abs(offset.reduce((s,n,i)=>s+n*up[i],0)/distance)>.99999999)throw Error('Invalid camera framing');
 return {position,target,up,fov:numeric(v.fov,1,179,'lens'),zoom:numeric(v.zoom,1e-5,1e5,'camera zoom'),orthographic:flag(v.orthographic,'camera projection'),height:numeric(v.height,1e-5,1e8,'orthographic height')};
}
function materialFields(value,fromState=false){
 const v=record(value,'render material');
 if(typeof v.id!=='string'||!/^imported_mat_(?:[1-9]|1[0-9]|20)$/.test(v.id)||typeof v.name!=='string'||v.name.length>24)throw Error('Invalid material identity');
 if(typeof v.color!=='string'||!/^#[0-9a-f]{6}$/i.test(v.color))throw Error('Invalid material colour');
 const maps=fromState?Object.fromEntries(mapKeys.map(k=>[k,!!v[k]])):record(v.maps,'source maps');
 const checkedMaps=Object.fromEntries(mapKeys.map(k=>[k,flag(maps[k],k)]));
 const read=(key,lo,hi,fallback)=>numeric(fromState?(v[key]??fallback):v[key],lo,hi,key);
 return {id:v.id,name:v.name,maps:checkedMaps,color:v.color,
  roughness:read('roughness',.02,1),metalness:read('metalness',0,1),transmission:read('transmission',0,1),ior:read('ior',1.1,2.2),
  clearcoat:read('clearcoat',0,1),emissiveIntensity:read('emissiveIntensity',0,4),emissiveOpacity:read('emissiveOpacity',.05,1,1),surfaceOpacity:read('surfaceOpacity',0,1,1),
  texturePreset:choice(v.texturePreset,presetIds,'texture preset'),uvScale:read('uvScale',.1,12),uvScaleX:read('uvScaleX',.1,12,v.uvScale),uvScaleY:read('uvScaleY',.1,12,v.uvScale),
  uvOffsetX:read('uvOffsetX',-1,1,0),uvOffsetY:read('uvOffsetY',-1,1,0),uvRotation:read('uvRotation',-180,180,0),normalStrength:read('normalStrength',0,4)};
}
function materialRows(rows,fromState=false){
 if(!Array.isArray(rows)||rows.length<1||rows.length>20)throw Error('Invalid material list');
 const clean=rows.map(v=>materialFields(v,fromState));
 if(new Set(clean.map(v=>v.id)).size!==clean.length)throw Error('Duplicate material ID');
 return clean;
}
const fingerprint=v=>{if(typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v))throw Error('Cannot verify current traced scene');return v;};
export function renderSetupText(state,camera,sceneFingerprint){
 return JSON.stringify({format:'boxlab-render-setup',version:1,scene:fingerprint(sceneFingerprint),...validated(state.lights,state.settings),camera:cameraFields(camera),materials:materialRows(state.materials,true)},null,2)+'\n';
}
export function parseRenderSetup(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).byteLength>RENDER_SETUP_FILE_LIMIT)throw Error('Render setup is too large');
 let data;try{data=JSON.parse(text)}catch{throw Error('Invalid render setup file');}
 record(data,'render setup');
 if(data.format!=='boxlab-render-setup'||data.version!==1)throw Error('Unsupported render setup file');
 return {scene:fingerprint(data.scene),...validated(data.lights,data.settings),camera:cameraFields(data.camera),materials:materialRows(data.materials)};
}
export function renderSetupPatch(state,setup,sceneFingerprint){
 if(fingerprint(sceneFingerprint)!==fingerprint(setup.scene))throw Error('This setup belongs to a different traced scene. Open the matching BoxLab project first.');
 const lights=lightingSetupPatch(state,setup),camera=cameraFields(setup.camera),current=materialRows(state.materials,true),saved=materialRows(setup.materials);
 if(current.length!==saved.length)throw Error('Material slots changed');
 const materials=current.map(m=>{
  const s=saved.find(v=>v.id===m.id);
  if(!s||s.name!==m.name||mapKeys.some(k=>m.maps[k]!==s.maps[k]))throw Error('Material or source maps changed');
  const {id,name,maps,...patch}=s;
  if(mapKeys.some(k=>maps[k])){
   if(patch.texturePreset!==m.texturePreset)throw Error('Imported texture preset cannot be replaced');
   delete patch.texturePreset; // preserve exact map layer/cache identity
  }
  return {id,patch};
 });
 return {...lights,camera,materials};
}
