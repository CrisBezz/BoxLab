// Native NOM provenance. Encoded resources share the existing read-only history/
// project pool; no fabricated GLB materials or second image transport.
const LIMIT=24*1024*1024;
const fail=()=>{throw Error('Invalid or oversized native NOM material resources');};
function plain(value){
 const text=JSON.stringify(value,(_k,v)=>{if(typeof v==='number'&&!Number.isFinite(v)||ArrayBuffer.isView(v)||v instanceof ArrayBuffer)fail();return v;});
 if(!text||text.length>1024*1024)fail();return JSON.parse(text);
}
export function validateNomadResource(p){
 if(p?.version!==1||p.source!=='nomad'||Object.keys(p).some(k=>!['version','source','uvTopologySignature','uvCorners','nomadMaterial','images','nomadImportFit'].includes(k))||typeof p.uvTopologySignature!=='string'||!p.uvTopologySignature||!Array.isArray(p.uvCorners)||!p.uvCorners.length||p.uvCorners.some(f=>f!==null&&(!Array.isArray(f)||f.length<3||f.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)))))fail();
 if(!p.nomadMaterial||typeof p.nomadMaterial!=='object'||Array.isArray(p.nomadMaterial)||!Array.isArray(p.images)||p.images.length>256)fail();
 plain(p.nomadMaterial);let total=0;
 for(const image of p.images){if(!image||!(image.data instanceof Uint8Array)||!image.data.length||!image.definition||typeof image.definition!=='object'||Array.isArray(image.definition))fail();plain(image.definition);total+=image.data.length;if(total>LIMIT)fail();}
 if(p.nomadImportFit){const f=p.nomadImportFit;if(!Number.isFinite(f.scale)||f.scale<=0||!Array.isArray(f.center)||f.center.length!==3||!f.center.every(Number.isFinite))fail();}
 const textures=p.nomadMaterial.textures;
 if(textures!=null&&(typeof textures!=='object'||Array.isArray(textures)))fail();
 for(const map of Object.values(textures||{}))if(!map||typeof map!=='object'||Array.isArray(map)||!Number.isSafeInteger(map.index)||map.index<0||map.index>=p.images.length)fail();
 return p;
}
export function retainNomadMaterial(file,index){
 if(index==null||!file.json.materials)return null;
 const source=file.json.materials[index];if(!Number.isInteger(index)||index<0||!source)fail();
 if(typeof source!=='object'||Array.isArray(source)||source.textures!=null&&(typeof source.textures!=='object'||Array.isArray(source.textures)))fail();
 const material=plain(source),images=[],indices=new Map();
 for(const map of Object.values(material.textures||{})){
  if(!map||!Number.isInteger(map.index)||map.index<0)fail();const old=map.index;
  if(!indices.has(old)){if(images.length>=256)fail();indices.set(old,images.length);images.push(file.image(old));}
  map.index=indices.get(old);
 }
 return {nomadMaterial:material,images};
}
export function nomadMaterialMaps(payload){
 if(payload?.source!=='nomad')return null;
 validateNomadResource(payload);
 const maps={};for(const [slot,map] of Object.entries(payload.nomadMaterial.textures||{})){
  const image=payload.images[map.index];maps[slot]={name:map.name,choice:{data:image.data,mime:image.definition.type},nativeTexture:map};
 }
 return {nativeMaterial:payload.nomadMaterial,maps};
}
// Native Auto selects UV when UVs exist (Nomad manual/material#projection).
// UV convention verified against stephomi/nomad-link set_mapping_transform:
// top-left origin, radians, scale then clockwise rotation then offset.
function nomadTextureSource(payload,slot,{opacity=false}={}){
 if(payload?.source!=='nomad')return null;
 const m=payload.nomadMaterial,t=m?.textures?.[slot],image=payload.images?.[t?.index],data=image?.data;
 if(!m||!t||!(data instanceof Uint8Array)||!data.length||data.length>(m.name==='BoxLab PBR slots'?16:8)*1024*1024||!['auto','uv'].includes(t.projection??'auto')||(!opacity&&((m.material_type??'opaque')!=='opaque'||(m.opacity??1)!==1||(m.factorOpacity??1)!==1))||m.flip_culling===true)return null;
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v),jpeg=data[0]===255&&data[1]===216&&data[2]===255;
 const mime=png?'image/png':jpeg?'image/jpeg':null;if(!mime||image.definition.type!==mime)return null;
 const scale=t.scale??[1,1],offset=t.offset??[0,0],rotation=t.rotation??0;
 if(!Array.isArray(scale)||scale.length!==2||!scale.every(v=>Number.isFinite(v)&&v!==0&&Number.isFinite(Math.fround(v)))||!Array.isArray(offset)||offset.length!==2||!offset.every(v=>Number.isFinite(v)&&Number.isFinite(Math.fround(v)))||!Number.isFinite(rotation))return null;
 const wraps={repeat:10497,mirror:33648,none:33071},filter={auto:9987,nearest:9728,linear:9729,mipmap:9987};
 const wrapS=wraps[t.wrapS??'repeat'],wrapT=wraps[t.wrapT??'repeat'],minFilter=filter[t.minFilter??'auto'];
 if(!wrapS||!wrapT||!minFilter||!['auto','nearest','linear'].includes(t.magFilter??'auto'))return null;
 return {choice:{imageIndex:t.index,data,mime,...(m.name==='BoxLab PBR slots'?{authoredPBR:true}:{})},sampler:{wrapS,wrapT,minFilter,magFilter:t.magFilter==='nearest'?9728:9729},repeat:[...scale],offset:[...offset],rotation};
}
export function nomadColourSurfaceSource(payload,{opacity=false}={}){
 const source=nomadTextureSource(payload,'color',{opacity});if(!source)return null;
 const m=payload.nomadMaterial;
 // Native colour alpha is explicit. Unknown flag values retain the previous
 // opaque inspection policy rather than enabling transparency by truthiness.
 if(opacity&&![undefined,false,0,true,1].includes(m.use_color_opacity))return nomadColourSurfaceSource(payload);
 if(opacity){
  const type=m.material_type??'opaque',value=m.opacity??1,factor=m.factorOpacity??1;
  if(!['opaque','blending'].includes(type)||!Number.isFinite(value)||value<0||value>1||type==='opaque'&&value!==1||!Number.isFinite(factor)||factor<0||factor>1)return null;
 }
 const factor=m.factorColor??[1,1,1];if(!Array.isArray(factor)||factor.length!==3||!factor.every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
 const roughness=m.roughness??.25,metalness=m.metalness??0;
 if(![roughness,metalness].every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
 return {...source,...(opacity?{opacityPreview:true,colourAlpha:m.use_color_opacity===true||m.use_color_opacity===1,opacity:(m.material_type==='blending'?m.opacity??1:1),choice:{...source.choice,unpremultiplied:true}}:{}),factor:[...factor,1],roughness,metalness,doubleSided:m.two_sided===1,unlit:m.always_unlit===true};
}

// Lit data-map materials can use the native constant colour. Never invent a
// fallback when an actual colour binding exists but is unsupported or invalid.
export function nomadLitSurfaceSource(payload){
 const colour=nomadColourSurfaceSource(payload,{opacity:true});if(colour)return colour;
 const m=payload?.nomadMaterial;if(payload?.source!=='nomad'||!m||Object.hasOwn(m.textures||{},'color')||m.always_unlit===true||m.flip_culling===true)return null;
 const type=m.material_type??'opaque',opacity=m.opacity??1,opacityFactor=m.factorOpacity??1,factor=m.color??[1,1,1],roughness=m.roughness??.25,metalness=m.metalness??0;
 if(!['opaque','blending'].includes(type)||![undefined,false,0,true,1].includes(m.use_color_opacity)||!Number.isFinite(opacity)||opacity<0||opacity>1||type==='opaque'&&opacity!==1||!Number.isFinite(opacityFactor)||opacityFactor<0||opacityFactor>1||!Array.isArray(factor)||factor.length!==3||!factor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||![roughness,metalness].every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null;
 const source={standalone:true,choice:null,factor:[...factor,1],roughness,metalness,opacityPreview:true,colourAlpha:false,opacity,doubleSided:m.two_sided===1,unlit:false};
 // A plain native finish is independent of UVs; do not mistake an
 // unsupported mapped material for a texture-free solid.
 if(Object.keys(m.textures||{}).length===0&&Array.isArray(payload.images)&&payload.images.length===0&&
    Array.isArray(m.color)&&opacityFactor===1&&(m.reflectance??.5)===.5&&
    m.absorption_enable!==true&&[-1,0,1,undefined].includes(m.two_sided))return {...source,standalone:false,solid:true};
 return Object.keys(nomadPBRSurfaceSources(payload,source)).length?source:null;
}

// Separate native data maps, never glTF G/B packed textures. Grayscale validation
// makes scalar sampling unambiguous; original encoded bytes remain untouched.
export function nomadPBRSurfaceSources(payload,colour=nomadColourSurfaceSource(payload)){
 if(!colour||colour.unlit)return {};
 const maps={},seen=new Set(colour.choice?[colour.choice.data]:[]);let bytes=colour.choice?.data.length??0;
 for(const slot of ['normal','roughness','metalness','emissive','opacity']){
  if(slot==='opacity'&&!colour.opacityPreview)continue;
  const source=nomadTextureSource(payload,slot,{opacity:colour.opacityPreview});if(!source)continue;
  if(slot==='emissive'){
   const factor=payload.nomadMaterial.factorEmissive??[1,1,1],strength=payload.nomadMaterial.factorEmissiveStrength??1;
   if(!Array.isArray(factor)||factor.length!==3||!factor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||!Number.isFinite(strength)||strength<0||!Number.isFinite(Math.fround(strength))||factor.some(v=>!Number.isFinite(Math.fround(v*strength))))continue;
   const extra=seen.has(source.choice.data)?0:source.choice.data.length;if(bytes+extra>(payload.nomadMaterial.name==='BoxLab PBR slots'?24:8)*1024*1024)continue;
   bytes+=extra;seen.add(source.choice.data);maps[slot]={...source,factor:[...factor],strength};continue;
  }
  const factor=payload.nomadMaterial[{normal:'factorNormal',roughness:'factorRoughness',metalness:'factorMetalness',opacity:'factorOpacity'}[slot]]??1;
  if(!Number.isFinite(factor)||!Number.isFinite(Math.fround(factor))||factor<0||slot!=='normal'&&factor>1)continue;
  const extra=seen.has(source.choice.data)?0:source.choice.data.length;if(bytes+extra>(payload.nomadMaterial.name==='BoxLab PBR slots'?24:8)*1024*1024)continue;
  bytes+=extra;seen.add(source.choice.data);
  maps[slot]={...source,factor,negY:(payload.nomadMaterial.normal_neg_y??payload.nomadMaterial.flip_y)===true,choice:{...source.choice,linear:true,...(slot==='normal'?{}:{channel:0,grayscale:true,previewSize:512})}};
 }
 return maps;
}

// Exact untextured default from the checked-in Nomad donor. Do not infer
// compatibility by name or absence of textures: transparent/custom finishes,
// source image resources and unknown fields must retain their original owner.
const DEFAULT_VERTEX_BASE={"absorption_enable":false,"flip_culling":false,"translucency_factor":1,"translucency":true,"color":[1,1,1],"shadow_color":[0,0,0],"metalness":0,"subsurface_depth":-1,"subsurface_color":[1,0.20000000298023224,0.10000000149011612],"factorEmissiveStrength":1,"material_type":"opaque","refraction_ior":1.3300000429153442,"factorOcclusion":1,"opacity":1,"factorDisplacement":1,"factorNormal":1,"smooth_shading":-1,"factorColor":[1,1,1],"refraction_interior_roughness":0,"factorMetalness":1,"refraction_surface_roughness":0,"version":1,"cast_shadow":-1,"absorption_color":[0.3799999952316284,0.16300000250339508,0.08399999886751175],"normal_neg_y":false,"reflectance":0.5,"absorption_factor":0.5,"backface_colored":-1,"always_unlit":false,"absorption_albedo":false,"use_color_opacity":1,"factorOpacity":1,"pre_refract":-1,"two_sided":-1,"roughness":0.25,"receive_shadow":-1,"wireframe_visible":-1,"factorEmissive":[1,1,1],"factorRoughness":1};
const canonicalVertexBase=x=>Array.isArray(x)?x.map(canonicalVertexBase):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonicalVertexBase(x[k])])):x;
const DEFAULT_VERTEX_KEY=JSON.stringify(canonicalVertexBase(DEFAULT_VERTEX_BASE));
export function isNomadVertexBase(payload){
 if(payload?.source!=='nomad'||payload.images?.length||!payload.nomadMaterial)return false;
 try{validateNomadResource(payload);return JSON.stringify(canonicalVertexBase(payload.nomadMaterial))===DEFAULT_VERTEX_KEY;}catch{return false;}
}
