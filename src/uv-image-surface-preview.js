import {opaqueNomadColourPNG} from './nomad-scalar-png.js?v=0.36.18.1505';
import {paintMaterialEnvironments} from './paint-material-environment.js?v=0.36.18.925';
import {nomadColourSurfaceSource,nomadLitSurfaceSource,nomadPBRSurfaceSources} from './nomad-material-resource.js?v=0.36.18.1501';
import * as THREE from 'three';
import {inspectPaintImage} from './paint-image-source.js?v=0.36.18.1070';
import {importedUVImageChoices,embeddedUVImage,decodeUVImage,opaqueRGBPNG} from './uv-image-preview.js?v=0.36.18.1446';
// Keep native alpha policy at the surface boundary, outside shared UV/GLB decoding.
export async function decodeSurfaceImage(choice){
 const perf=globalThis.__boxlabPerformance,decodeStart=perf?.start();
 try{
 const data=choice.ignoreColourAlpha&&choice.mime==='image/png'?await opaqueNomadColourPNG(choice.data,choice.authoredPBR===true):choice.data;
 return await decodeUVImage(data===choice.data?choice:{...choice,data});
 }finally{perf?.stage?.('texture-decode',decodeStart);}
}
// Active Base inspection. Mixed materials require exact per-face import provenance.
// Names/facegroup labels are never interpreted as material assignments.
export function uvImageMaterialSource(payload){
 if(payload?.source!=='glb'||payload.version!==1||!Array.isArray(payload.materialIndices))return null;
 const used=new Set(payload.materialIndices);if(used.size!==1)return null;
 const id=[...used][0],material=Number.isInteger(id)&&id>=0?payload.materials?.[id]:null;if(!material)return null;
 const factor=material.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1];
 if(Object.keys(material.extensions||{}).length||(material.alphaMode??'OPAQUE')!=='OPAQUE'||!Array.isArray(factor)||factor.length!==4||factor.some(v=>!Number.isFinite(v)||v<0||v>1)||factor[3]!==1)return null;
 return {materialIndex:id,material,factor};
}
export function uvImageSurfaceSource(payload,imageOptions){
 if(payload?.source==='nomad')return imageOptions?.nativeOpacity===true?nomadLitSurfaceSource(payload):nomadColourSurfaceSource(payload);
 const source=uvImageMaterialSource(payload);if(!source)return null;
 const {materialIndex:id,material,factor}=source;
 const choice=importedUVImageChoices(payload,imageOptions).find(c=>c.materialIndex===id);
 if(!choice||Object.keys(material.pbrMetallicRoughness.baseColorTexture.extensions||{}).length)return null;
 const texture=payload.textures[material.pbrMetallicRoughness.baseColorTexture.index];
 const sampler=texture.sampler===undefined?{}:Number.isInteger(texture.sampler)&&texture.sampler>=0?payload.samplers?.[texture.sampler]:null;
 if(!sampler||![33071,33648,10497].includes(sampler.wrapS??10497)||![33071,33648,10497].includes(sampler.wrapT??10497)||![9728,9729].includes(sampler.magFilter??9729)||![9728,9729,9984,9985,9986,9987].includes(sampler.minFilter??9987))return null;
 return {choice,factor,sampler,doubleSided:material.doubleSided===true};
}
// Studio/Solid preview only. Export and imported paint use their existing
// independent material policies. Same UV0 provenance and sampler on every map.
function glbLitTexture(payload,info,{alpha=false,blend=false,auxiliary=false,maxBytes}={}){
 if(!info||Object.keys(info.extensions||{}).length)return null;
 const choice=embeddedUVImage(payload,info,{...(maxBytes?{maxBytes}:{})});if(!choice)return null;
 const texture=payload.textures[info.index];
 const sampler=texture.sampler===undefined?{}:Number.isInteger(texture.sampler)&&texture.sampler>=0?payload.samplers?.[texture.sampler]:null;
 if(!sampler||![33071,33648,10497].includes(sampler.wrapS??10497)||![33071,33648,10497].includes(sampler.wrapT??10497)||
    ![9728,9729].includes(sampler.magFilter??9729)||![9728,9729,9984,9985,9986,9987].includes(sampler.minFilter??9987))return null;
 if(choice.mime==='image/png'){
  const a=choice.data;if(a.length<33)return null;
  const v=new DataView(a.buffer,a.byteOffset,a.byteLength);
  if(v.getUint32(8)!==13||v.getUint32(12)!==0x49484452||
     [v.getUint32(16),v.getUint32(20)].some(n=>n<1||n>2048)||
     a[24]!==8||!(blend?(a[25]===6||opaqueRGBPNG(choice)):[2,6].includes(a[25]))||a[28]!==0)return null;
 }else if(alpha&&!blend)return null;
 else if(auxiliary||blend){
  // JPEG is opaque. Reuse the source image preflight (2 MiB / 1024 px)
  // before any browser decode, and sample image rows in glTF texture order.
  try{if(inspectPaintImage(choice.data).mime!=='image/jpeg')return null;}catch{return null;}
 }
 return {sampler,choice:{...choice,unpremultiplied:true,...(!alpha&&choice.mime==='image/png'?{ignoreColourAlpha:true}:{}),...((auxiliary||blend)&&choice.mime==='image/jpeg'?{ignoreOrientation:true}:{})}};
}
function glbLitSurfaceSource(payload){
 if(payload?.source!=='glb'||payload.version!==1||!Array.isArray(payload.materialIndices))return null;
 const ids=new Set(payload.materialIndices);if(ids.size!==1)return null;
 const [id]=ids,material=Number.isInteger(id)&&id>=0?payload.materials?.[id]:null;
 if(!material||Object.keys(material.extensions||{}).length||
    Object.keys(material).some(k=>!['name','pbrMetallicRoughness','alphaMode','alphaCutoff','doubleSided','normalTexture','occlusionTexture','emissiveTexture','emissiveFactor','extensions','extras'].includes(k))||
    payload.vertexColorCorners?.some(Boolean)||payload.faceMaterialIndices?.some(i=>i!==id))return null;
 const pbr=material.pbrMetallicRoughness||{},factor=pbr.baseColorFactor??[1,1,1,1],mode=material.alphaMode??'OPAQUE';
 const roughness=pbr.roughnessFactor??1,metalness=pbr.metallicFactor??1,unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
 const emissive=material.emissiveFactor??[0,0,0],normal=material.normalTexture?.scale??1;
 const cutoff=mode==='MASK'?(material.alphaCutoff??.5):0,ao=material.occlusionTexture?.strength??1;
 if(!['OPAQUE','BLEND','MASK'].includes(mode)||!Number.isFinite(cutoff)||cutoff<0||!unit(ao)||!Array.isArray(factor)||factor.length!==4||!factor.every(unit)||
    ![roughness,metalness].every(unit)||!Array.isArray(emissive)||emissive.length!==3||!emissive.every(unit)||
    !Number.isFinite(normal)||normal<0||normal>8||
    Object.keys(pbr).some(k=>!['baseColorFactor','baseColorTexture','roughnessFactor','metallicFactor','metallicRoughnessTexture','extras'].includes(k)))return null;
 const blend=mode==='BLEND',alpha=blend||cutoff>0,base={factor,roughness,metalness,blend,cutoff,ao,opacity:alpha?factor[3]:1,doubleSided:material.doubleSided===true};
 const info=pbr.baseColorTexture,colour=info===undefined?null:glbLitTexture(payload,info,{alpha,blend});
 if(info!==undefined&&!colour)return null;
 const maps={};
 for(const [slot,source] of [['normal',material.normalTexture],['packed',pbr.metallicRoughnessTexture],['occlusion',material.occlusionTexture],['emissive',material.emissiveTexture]]){
  if(source===undefined)continue;
  // The viewport triangulation does not restore custom authored tangents.
  if(slot==='normal'&&(payload.tangentCorners?.some(Boolean)||payload.originalTopology?.attributes?.some(a=>a?.TANGENT!==undefined)))return null;
  const map=glbLitTexture(payload,source,{auxiliary:true,maxBytes:4*1024*1024});if(!map)return null;
  maps[slot]={...map,choice:{...map.choice,...(slot!=='emissive'?{linear:true}:{}),previewSize:512}};
 }
 // Reuse one allocation only when both linear UV0 slots use the same bytes
 // and effective sampler. Separate samplers must remain independently editable by Three.
 const sameSampler=(a,b)=>Object.entries({wrapS:10497,wrapT:10497,magFilter:9729,minFilter:9987}).every(([k,d])=>(a[k]??d)===(b[k]??d));
 const sharedORM=!!(maps.occlusion&&maps.packed&&maps.occlusion.choice.data===maps.packed.choice.data&&sameSampler(maps.occlusion.sampler,maps.packed.sampler));
 if(sharedORM)delete maps.occlusion;
 const encoded=new Set([...(colour?[colour.choice.data]:[]),...Object.values(maps).map(m=>m.choice.data)]);
 if([...encoded].reduce((n,d)=>n+d.length,0)>8*1024*1024)return null;
 return {...base,...colour,maps,sharedORM,normal,emissive,solid:!colour&&!Object.keys(maps).length};
}
// Preserve four colour surfaces. Lightweight map-only surfaces share the same
// original worst-case totals: 15M decoded pixels, 80k UV corners and 32MiB sources.
// At most eight map-only surfaces, with no relaxation of per-surface decode limits.
const nativePreviews=new Map();
function nativeReservation(source,payload,maps){
 const choices=[...(source.choice?[source.choice]:[]),...Object.values(maps).map(s=>s.choice)],unique=new Set(choices.map(c=>c.data));
 const reservation={standalone:!!(source.standalone||source.solid),corners:source.solid?0:payload.uvCorners.reduce((n,f)=>n+(f?.length||0),0),pixels:choices.reduce((n,c)=>n+(c.previewSize===512?512:1024)**2,0),bytes:[...unique].reduce((n,d)=>n+d.length,0)};
 const held=[...nativePreviews.values()];
 if(held.filter(r=>r.standalone===reservation.standalone).length>=(reservation.standalone?8:4))return null;
 for(const [key,limit] of [['corners',80000],['pixels',15*1024*1024],['bytes',32*1024*1024]])if(held.reduce((n,r)=>n+r[key],reservation[key])>limit)return null;
 return reservation;
}
const wraps={33071:THREE.ClampToEdgeWrapping,33648:THREE.MirroredRepeatWrapping,10497:THREE.RepeatWrapping};
const filters={9728:THREE.NearestFilter,9729:THREE.LinearFilter,9984:THREE.NearestMipmapNearestFilter,9985:THREE.LinearMipmapNearestFilter,9986:THREE.NearestMipmapLinearFilter,9987:THREE.LinearMipmapLinearFilter};
export function createUVImageOverlay(body,mesh,payload,buildGeometry,hiddenMaterial,{decode=decodeSurfaceImage,lit=false,glbLit=false,cutoutShadows=false,allowNativeSolid=true,renderer=globalThis.__boxlabBridgeState?.renderer,environmentPool=paintMaterialEnvironments}={}){
 const perf=globalThis.__boxlabPerformance,displayStart=perf?.start();
 const native=payload?.source==='nomad';
 const glb=glbLit&&lit&&payload?.source==='glb';
 const single=glb?glbLitSurfaceSource(payload):uvImageSurfaceSource(payload,{nativeOpacity:lit}),multiple=!single;
 if((native||glb)&&!single||native&&single?.solid&&!allowNativeSolid)return null;
 if(!body?.geometry||typeof buildGeometry!=='function')return null;
 const ids=multiple?Array.isArray(payload?.faceMaterialIndices)?[...new Set(payload.faceMaterialIndices)]:[]:[single.choice?.materialIndex];
 if(!ids.length||ids.length>4)return null;
 const sources=multiple?ids.map(id=>uvImageSurfaceSource({...payload,materialIndices:[id]})):[single];
 if(sources.some(s=>!s)||sources.reduce((n,s)=>n+(s.choice?.data.byteLength||0),0)>(native&&payload.nomadMaterial?.name==='BoxLab PBR slots'?24:8)*1024*1024)return null;
 // Solid imports need no UVs; borrow existing geometry and its disposal
 // lifetime rather than allocating a separate triangulation.
 const borrowed=(glb||native)&&single.solid;
 const geometry=borrowed?body.geometry:buildGeometry(mesh,payload,multiple?{materials:true}:undefined);
 const disposeGeometry=()=>{if(!borrowed)geometry?.dispose();};
 if(!geometry?.getAttribute('position')?.count){disposeGeometry();return null;}
 const nativeMaps=native&&lit&&!single.unlit?nomadPBRSurfaceSources(payload,single):{};
 const bounded=native||glb,reservation=bounded?nativeReservation(single,payload,glb?single.maps:nativeMaps):null;
 if(bounded&&!reservation){disposeGeometry();return null;}
 const ordered=multiple?geometry.userData.boxlabFaceMaterials?.map(id=>sources[ids.indexOf(id)]):sources;
 if(!ordered?.length||ordered.some(s=>!s)){disposeGeometry();return null;}
 const materials=ordered.map(source=>lit&&!source.unlit?new THREE.MeshStandardMaterial({roughness:source.roughness??.78,metalness:source.metalness??0}):new THREE.MeshBasicMaterial());
 const overlay=new THREE.Mesh(geometry,multiple?materials:materials[0]);overlay.visible=false;if(lit){overlay.castShadow=body.castShadow;overlay.receiveShadow=body.receiveShadow;}
 if(bounded)nativePreviews.set(overlay,reservation);
 overlay.userData.boxlabRenderOverlay=true;overlay.userData.boxlabUVImagePreview=true;overlay.raycast=()=>{};
 const sourceGeometry=body.geometry,fallback=body.material;let disposed=false,environment=null,cutoutDepth=null;
 const images=[],textures=[],backfaces=new Map();const originalCastShadow=body.castShadow;
 function ignoreNativeColourAlpha(material){
  // Native use_color_opacity=false means the colour image is RGB-only. Install
  // this even without a separate opacity map; otherwise Three's default map
  // chunk multiplies diffuse alpha and turns transparent checker texels black.
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','diffuseColor.rgb *= sampledDiffuseColor.rgb;'));};
  material.customProgramCacheKey=()=> 'boxlab-native-opacity-1028';
 }
 function muteUnmaskedSurfaces(){
  overlay.castShadow=false;body.castShadow=false;
  body.userData.boxlabNativeOpacityOwner=overlay.uuid;
  for(const child of body.children)if(child.userData?.boxlabBackfaceCue&&!backfaces.has(child)){backfaces.set(child,child.visible);child.visible=false;}
 }
 function opacityMode(material,value){
  // Opted-in colour alpha keeps Three's original RGBA path.
  if(native&&!single.colourAlpha)ignoreNativeColourAlpha(material);
  material.opacity=value;material.transparent=true;material.depthWrite=false;muteUnmaskedSurfaces();
 }
 function makeTexture(image,source,colour){
  const texture=new THREE.Texture(image);textures.push(texture);texture.flipY=false;texture.colorSpace=colour?THREE.SRGBColorSpace:THREE.NoColorSpace;
  texture.wrapS=wraps[source.sampler.wrapS??10497];texture.wrapT=wraps[source.sampler.wrapT??10497];
  texture.magFilter=filters[source.sampler.magFilter??9729];texture.minFilter=filters[source.sampler.minFilter??9987];if(source.repeat)texture.repeat.fromArray(source.repeat);
  if(native){
   // Three's automatic matrix rotates BEFORE nonuniform scaling. Native NOM
   // rotates AFTER scaling, about UV zero; keep its exact per-map matrix.
   const [sx,sy]=source.repeat,[ox,oy]=source.offset,c=Math.cos(source.rotation),s=Math.sin(source.rotation);
   texture.offset.set(ox,oy);texture.rotation=source.rotation;texture.matrixAutoUpdate=false;
   texture.matrix.set(c*sx,s*sy,ox,-s*sx,c*sy,oy,0,0,1);
  }
  texture.needsUpdate=true;return texture;
 }
 function dispose(){
  if(disposed)return;disposed=true;nativePreviews.delete(overlay);sourceGeometry.removeEventListener('dispose',dispose);body.remove(overlay);
  if(body.material===hiddenMaterial)body.material=fallback;
  if(body.userData.boxlabNativeOpacityOwner===overlay.uuid){delete body.userData.boxlabNativeOpacityOwner;body.castShadow=originalCastShadow;}
  for(const [child,visible] of backfaces)child.visible=visible;backfaces.clear();
  environment?.release();environment=null;cutoutDepth?.dispose();cutoutDepth=null;disposeGeometry();materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());images.forEach(i=>i.close?.());images.length=textures.length=0;
 }
 overlay.userData.boxlabUVImageDispose=dispose;sourceGeometry.addEventListener('dispose',dispose);body.add(overlay);
 // Decode serially: a canceled request cannot start remaining material decodes.
 // The surface replaces Solid only after ALL material images are ready.
 Promise.resolve().then(async()=>{
  for(let index=0;index<ordered.length;index++){
   if(disposed)return;
   const source=ordered[index],material=materials[index];
   if(source.choice){
    const image=await decode(native&&lit&&source.opacityPreview&&!source.colourAlpha?{...source.choice,ignoreColourAlpha:true}:source.choice);
    if(disposed){image?.close?.();return;}
    if(!image){dispose();return;}
    images.push(image);material.map=makeTexture(image,source,true);
   }
   if(native&&lit&&!source.standalone&&source.opacityPreview&&!source.colourAlpha)ignoreNativeColourAlpha(material);
   material.color.fromArray(source.factor);material.side=source.doubleSided?THREE.DoubleSide:THREE.FrontSide;material.toneMapped=material.isMeshStandardMaterial===true;material.needsUpdate=true;
   if(native&&lit&&!source.standalone&&material.isMeshStandardMaterial&&source.opacityPreview&&(source.opacity<1||source.colourAlpha))opacityMode(material,source.opacity);
  }
  if(glb){
   const material=materials[0];
   material.emissive.fromArray(single.emissive);
   // Complete the supported GLB material before replacing the base silhouette.
   // Three reads G and B from one linear texture; no source-channel conversion.
   for(const [slot,source] of Object.entries(single.maps)){
    if(disposed)return;
    const image=await decode(source.choice);if(disposed){image?.close?.();return;}
    if(!image){dispose();return;}
    images.push(image);const texture=makeTexture(image,source,slot==='emissive');
    if(slot==='normal'){
     material.normalMap=texture;
     // Match GLTFLoader's derivative-tangent case (preview geometry has no tangents).
     material.normalScale.set(single.normal,-single.normal);
    }else if(slot==='packed'){
     material.roughnessMap=texture;material.metalnessMap=texture;
     if(single.sharedORM){material.aoMap=texture;material.aoMapIntensity=single.ao;}
     if(single.metalness>0){
      let scene=body;while(scene&&!scene.isScene)scene=scene.parent;
      if(!scene?.environment){try{environment??=environmentPool.acquire(renderer);material.envMap=environment?.texture||null;}catch{/* Direct-light fallback. */}}
     }
    }else if(slot==='occlusion'){material.aoMap=texture;material.aoMapIntensity=single.ao;}
    else material.emissiveMap=texture;
   }
   if(!disposed){
    if(single.blend)opacityMode(material,single.opacity);
    else if(single.cutoff>0){
     // Three multiplies texture and factor alpha before alphaTest. The
     // opaque depth-writing surface owns coverage, never the unmasked body.
     material.opacity=single.opacity;material.alphaTest=single.cutoff;muteUnmaskedSurfaces();
     if(cutoutShadows&&originalCastShadow&&single.opacity>=single.cutoff){
      overlay.castShadow=true;material.shadowSide=THREE.DoubleSide;
      if(material.map&&single.opacity!==1){
       // Three's packed depth shader samples map alpha, but (unlike
       // MeshStandardMaterial) doesn't apply opacity. Match the same sampler
       // and glTF factor in the shadow pass without another decoded image.
       cutoutDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:material.map,alphaTest:single.cutoff});
       cutoutDepth.onBeforeCompile=shader=>{
        shader.uniforms.boxlabCutoutFactor={value:single.opacity};
        shader.fragmentShader='uniform float boxlabCutoutFactor;\n'+shader.fragmentShader
         .replace('#include <alphatest_fragment>','diffuseColor.a *= boxlabCutoutFactor;\n#include <alphatest_fragment>');
       };
       cutoutDepth.customProgramCacheKey=()=> 'boxlab-cutout-depth-1423';
       overlay.customDepthMaterial=cutoutDepth;
      }
     }
    }
    material.needsUpdate=true;
   }
  }
  if(!disposed&&!single?.standalone){overlay.visible=true;body.material=hiddenMaterial;perf?.stage?.('texture-display',displayStart);}
  // Colour becomes visible first. Unsupported/failed auxiliaries keep it intact.
  // One serial decode/lifetime owner; cancellation cannot start another map.
  if(native&&lit&&materials[0].isMeshStandardMaterial){
   const material=materials[0],maps=nativeMaps;
   for(const [slot,source] of Object.entries(maps)){
    if(disposed)return;
    try{
     const image=await decode(source.choice);if(disposed){image?.close?.();return;}if(!image)continue;
     images.push(image);const texture=makeTexture(image,source,slot==='emissive');material[slot==='opacity'?'alphaMap':slot+'Map']=texture;
     if(slot==='normal')material.normalScale.set(source.factor,source.negY?-source.factor:source.factor);
     else if(slot==='opacity')opacityMode(material,source.factor*single.opacity);
     else if(slot==='emissive'){material.emissive.fromArray(source.factor);material.emissiveIntensity=source.strength;}
     else material[slot]=source.factor;
     if(slot==='metalness'&&source.factor>0){
      let scene=body;while(scene&&!scene.isScene)scene=scene.parent;
      if(!scene?.environment){try{environment??=environmentPool.acquire(renderer);material.envMap=environment?.texture||null;}catch{/* Direct-light fallback; retained source stays intact. */}}
     }
     material.needsUpdate=true;
     if(single.standalone&&!overlay.visible){
      if(single.opacity<1&&slot!=='opacity')opacityMode(material,single.opacity);
      overlay.visible=true;body.material=hiddenMaterial;perf?.stage?.('texture-display',displayStart);
     }
    }catch{/* Retained-only map; accepted colour remains visible. */}
   }
   if(single.standalone&&!overlay.visible)dispose();
  }
 }).catch(()=>dispose());
 return overlay;
}
