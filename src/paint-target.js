import {isPBRPaintObject,decodePBRPaintBase,verifyPBRPaintBase,compositePBRScalars} from './pbr-paint-layers.js?v=0.36.18.1515';
import {importedPaintColourSource} from './imported-paint-colour.js?v=0.36.18.1507';
import {copyOpacityResource} from './opacity-resource.js?v=0.36.18.1501';
import * as THREE from 'three';
import {paintMaterialEnvironments} from './paint-material-environment.js?v=0.36.18.925';
import {encodeBoxlabScene} from './boxlab-project-codec.js?v=0.36.18.1515';
import {copyMetalnessResource} from './metalness-resource.js?v=0.36.18.1501';
import {copyRoughnessResource} from './roughness-resource.js?v=0.36.18.1501';
import {paintDigest} from './paint-resource.js?v=898';
import {importedPaintEligible} from './project-paint-resources.js?v=0.36.18.1515';
import {padPaintPixels} from './paint-filter-domain.js?v=0.36.18.1502';
const encoder=new TextEncoder(),hidden=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
const PAINT_EDGE_PADDING=4;
const METAL_ONLY_PAINT_ENV_INTENSITY=.55;
const COMBINED_PAINT_ENV_INTENSITY=.35;
// Reuse original codec/UV topology validation. Positions may move/deform with unchanged UVs.
export function paintTargetKey(object,mesh=object?.mesh,owner=globalThis.__boxlabExportAs){
 const s=object?.settings||{},p=object?.glbPassthrough;
 const imported=p?.source==='glb'||p?.source==='nomad';
 if(p?.nomadMaterial?.name==='BoxLab PBR slots'&&Object.values(p.nomadMaterial.textures||{}).some(t=>t.rotation!==0||t.scale?.some(v=>v!==1)||t.offset?.some(v=>v!==0)))throw Error('Bake material placement in UV → Material slots before layered Paint.');
 if(!object||object.vertexPaint||object.kind==='reference'||object.sourceId||object.arrayRecipe||object.booleanRecipe||object.curveProfile||s.subd||Object.values(s.mirror||{}).some(Boolean)||(!imported&&p?.source!=='boxlab')||p.version!==1||p.uvTopologySignature!==owner?.topologySignature(mesh)||imported&&!importedPaintEligible({...object,mesh})||!mesh?.faces?.length||mesh.faces.reduce((n,f)=>n+f.length,0)>20000)throw Error(p?.nomadMaterial?.name==='BoxLab PBR slots'?'PBR Paint requires an independent Base mesh, valid 0–1 UVs, and authored PNG maps up to 2048px. Bake modifiers first and keep the original material.':'Paint requires an independent native UV object or an imported single-material UV mesh with no embedded images or one opaque 512/1024 square colour texture (PNG/JPEG, at most 2 MiB); authored PBR slots support rectangular maps up to 2048px; imported UVs must fit the 0–1 tile (20,000 corners maximum)');
 const encoded=encodeBoxlabScene({objects:[{mesh,glbPassthrough:p,kind:'editable',settings:{}}]}).objects[0];
 return JSON.stringify({uv:encoded.glbResource});
}
export const paintTargetDigest=key=>paintDigest(encoder.encode(key));
export function paintTexture(pixels,size){const t=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
// One surface/lifetime owner for committed display and temporary stroke preview.
export function createPaintSurface(body,geometry,texture,{renderer=globalThis.__boxlabBridgeState?.renderer,environmentPool=paintMaterialEnvironments,padding=PAINT_EDGE_PADDING,materialFactors=null,pbr=null}={}){
 const fallback=body.material,source=body.geometry,material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:materialFactors?.doubleSided===true?THREE.DoubleSide:THREE.FrontSide}),surface=new THREE.Mesh(geometry,material);let disposed=false,lit=null,colourMap=null,colourSource=null,roughnessMap=null,metalnessMap=null,opacityMap=null,environment=null;const auxTextures=[];
 surface.userData.boxlabRenderOverlay=true;surface.raycast=()=>{};
 // Textures belong to this surface, never the shared committed resources.
 // Roughness G and metalness B are linear data; colour keeps the accepted sRGB map.
 function validateScalar(resource,rgba,label){if(resource){const {width,height,pixels}=resource;if(![width,height].every(v=>Number.isInteger(v)&&v>=16&&v<=(pbr?1024:512))||!(pixels instanceof Uint8Array)||pixels.length!==width*height*(rgba?4:1))throw Error('Invalid material '+label+' preview');}}
 function padded(pixels,size,output){if(!padding||!renderer||size<16)return pixels;try{return padPaintPixels(pixels,size,geometry,padding,output);}catch{return pixels;}}
 function scalarTexture(texture,resource,rgba,channel){
  const {width,height,pixels}=resource;
  if(!texture||texture.image.width!==width||texture.image.height!==height){texture?.dispose();texture=new THREE.DataTexture(new Uint8Array(width*height*4),width,height,THREE.RGBAFormat);texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=THREE.LinearFilter;}
  const data=texture.image.data;for(let i=0;i<width*height;i++){data[i*4]=255;data[i*4+1]=0;data[i*4+2]=0;data[i*4+channel]=pixels[i*(rgba?4:1)];data[i*4+3]=255;}texture.needsUpdate=true;return texture;
 }
 function showMaterial(colour,roughness,rgba=false,metalness=null,metalnessRGBA=false,opacity=null){
  if(disposed)return;
  const colourSize=colour?Math.sqrt(colour.length/4):0;
  if(colour&&(!(colour instanceof Uint8Array)||![512,1024].includes(colourSize)))throw Error('Invalid material colour preview');
  validateScalar(opacity?.resource,opacity?.rgba,'opacity');
  validateScalar(roughness,rgba,'roughness');validateScalar(metalness,metalnessRGBA,'metalness');
  if(!lit){lit=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:THREE.FrontSide});
   if(pbr)for(const [slot,aux] of Object.entries(pbr.aux)){const t=new THREE.DataTexture(aux.pixels,aux.width,aux.height,THREE.RGBAFormat);t.colorSpace=slot==='emissive'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;auxTextures.push(t);lit[slot+'Map']=t;if(slot==='normal')lit.normalScale.set(aux.factor,aux.factor);}
  }
  if(colour){if(!colourMap||colourMap.image.width!==colourSize){colourMap?.dispose();const mapPixels=colour.slice();padded(colour,colourSize,mapPixels);colourMap=paintTexture(mapPixels,colourSize);colourSource=colour;}else if(!padding){colourMap.image.data.set(colour);colourMap.needsUpdate=true;colourSource=colour;}else if(colourSource!==colour){padded(colour,colourSize,colourMap.image.data);colourMap.needsUpdate=true;colourSource=colour;}}
  if(opacity?.resource)opacityMap=scalarTexture(opacityMap,opacity.resource,opacity.rgba,1);
  if(roughness)roughnessMap=scalarTexture(roughnessMap,roughness,rgba,1);
  if(metalness)metalnessMap=scalarTexture(metalnessMap,metalness,metalnessRGBA,2);
  let scene=body;while(scene&&!scene.isScene)scene=scene.parent;
  if(metalness&&!scene?.environment){environment??=environmentPool.acquire(renderer);}
  else if(environment){environment.release();environment=null;}
  const nextEnvironment=environment?.texture||null;
  if(lit.envMap!==nextEnvironment){lit.envMap=nextEnvironment;lit.needsUpdate=true;}
  const nextColour=colour?colourMap:null,nextRoughness=roughness?roughnessMap:null,nextMetalness=metalness?metalnessMap:null;
  // Scalar-only paint must sit on the original Studio albedo. White is only the
  // base when the painted colour map replaces that albedo; otherwise restoring
  // a Metalness map on white makes the surface appear brighter/darker than the
  // same unpainted Studio material after Paint closes.
  if(nextColour)lit.color.set(0xffffff);else if(fallback?.color?.isColor)lit.color.copy(fallback.color);
  lit.roughness=nextRoughness?1:(Number.isFinite(materialFactors?.roughness)?materialFactors.roughness:Number.isFinite(fallback?.roughness)?fallback.roughness:1);
  lit.metalness=nextMetalness?1:(Number.isFinite(materialFactors?.metalness)?materialFactors.metalness:Number.isFinite(fallback?.metalness)?fallback.metalness:0);
  if(pbr?.aux.emissive)lit.emissive.setRGB(pbr.aux.emissive.factor,pbr.aux.emissive.factor,pbr.aux.emissive.factor);else if(fallback?.emissive?.isColor)lit.emissive.copy(fallback.emissive);
  if(pbr?.aux.emissive)lit.emissiveIntensity=1;else if(Number.isFinite(fallback?.emissiveIntensity))lit.emissiveIntensity=fallback.emissiveIntensity;
  if(Number.isFinite(fallback?.envMapIntensity)){
   const cap=nextColour?COMBINED_PAINT_ENV_INTENSITY:METAL_ONLY_PAINT_ENV_INTENSITY;
   lit.envMapIntensity=pbr?1:nextMetalness?Math.min(fallback.envMapIntensity,cap):fallback.envMapIntensity;
  }
  if(lit.map!==nextColour||lit.roughnessMap!==nextRoughness||lit.metalnessMap!==nextMetalness)lit.needsUpdate=true;
  const alphaMap=opacity?.resource?opacityMap:null;
  if(lit.alphaMap!==alphaMap){lit.alphaMap=alphaMap;lit.transparent=!!alphaMap;lit.depthWrite=!alphaMap;lit.needsUpdate=true;}
  const materialSide=alphaMap||materialFactors?.doubleSided===true?THREE.DoubleSide:THREE.FrontSide;
  if(lit.side!==materialSide){lit.side=materialSide;lit.needsUpdate=true;}
  if(pbr)for(const t of [nextColour,nextRoughness,nextMetalness,alphaMap])if(t){if(t.wrapS!==THREE.RepeatWrapping){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;}}
  lit.map=nextColour;lit.roughnessMap=nextRoughness;lit.metalnessMap=nextMetalness;surface.material=lit;surface.castShadow=body.castShadow;surface.receiveShadow=body.receiveShadow;
 }
 function dispose(){if(disposed)return;disposed=true;source.removeEventListener('dispose',dispose);body.remove(surface);if(body.material===hidden)body.material=fallback;geometry.dispose();material.dispose();texture.dispose();lit?.dispose();colourMap?.dispose();roughnessMap?.dispose();metalnessMap?.dispose();opacityMap?.dispose();for(const t of auxTextures)t.dispose();environment?.release();environment=null;}
 surface.userData.boxlabColourPaintDispose=dispose;source.addEventListener('dispose',dispose);body.add(surface);
 return {surface,showMaterial,replaceChannelTexture(next){texture.dispose();texture=next;material.map=next;material.needsUpdate=true;},showChannel(){if(!disposed)surface.material=material;},show(){if(!disposed){surface.visible=true;for(const child of [...body.children])child.userData?.boxlabUVImageDispose?.();body.material=hidden;for(const child of [...body.children])if(child.userData?.boxlabBackfaceCue){body.remove(child);child.material?.dispose?.();}}},dispose,get disposed(){return disposed;}};
}
export function createCommittedPaintSurface(body,object,mesh,owner=globalThis.__boxlabExportAs,evaluated=null){
 const resource=object?.colourPaint,roughness=object?.roughnessPaint,metalness=object?.metalnessPaint,opacity=object?.opacityPaint;if(!resource&&!roughness&&!metalness&&!opacity)return null;
 if(resource&&(![512,1024].includes(resource.width)||resource.height!==resource.width))return null;
 const bindingObject=()=>evaluated?{...object,settings:{...object.settings,subd:false,mirror:{}}}:object;
 const sourcePayload=object.glbPassthrough;
 if(isPBRPaintObject(object)&&resource?.layers?.pbr){
  let key,geometry;try{key=paintTargetKey(object,mesh,owner);geometry=owner.buildUVPreviewGeometry(mesh,sourcePayload,{faceIndices:true});if(!geometry)return null;}catch{return null;}
  const pbr={aux:{}};const display=createPaintSurface(body,geometry,paintTexture(resource.pixels,resource.width),{pbr});display.surface.visible=false;
  display.ready=Promise.all([paintTargetDigest(key),decodePBRPaintBase(sourcePayload)]).then(([binding,decoded])=>{
   if(display.disposed)return;
   if(object.colourPaint!==resource||object.glbPassthrough!==sourcePayload||paintTargetKey(object,mesh,owner)!==key){display.dispose();return;}
   verifyPBRPaintBase(resource,decoded,binding);Object.assign(pbr,decoded);
   const pixels=compositePBRScalars(pbr,resource.layers),wrap=c=>({width:pbr.size,height:pbr.size,pixels:pixels[c]});
   display.showMaterial(resource.pixels,wrap('roughness'),false,wrap('metalness'),false,pixels.opacity.some(v=>v!==255)?{resource:wrap('opacity'),rgba:false}:null);display.show();
  }).catch(()=>display.dispose());return display;
 }
 let key,geometry,scalar,metal,alpha;try{key=paintTargetKey(bindingObject(),mesh,owner);if(roughness)scalar=copyRoughnessResource(roughness);if(metalness)metal=copyMetalnessResource(metalness);if(opacity)alpha=copyOpacityResource(opacity);geometry=owner.buildUVPreviewGeometry(evaluated?.mesh||mesh,evaluated?.payload||object.glbPassthrough,{faceIndices:true});if(!geometry)return null;}catch{return null;}
 const display=createPaintSurface(body,geometry,paintTexture(resource?.pixels||new Uint8Array([255,255,255,255]),resource?resource.width:1),{materialFactors:importedPaintColourSource(object.glbPassthrough)});display.surface.visible=false;
 display.ready=paintTargetDigest(key).then(binding=>{
  if(display.disposed)return;
  if(object.colourPaint!==resource||object.roughnessPaint!==roughness||object.metalnessPaint!==metalness||object.opacityPaint!==opacity||object.glbPassthrough!==sourcePayload||paintTargetKey(bindingObject(),mesh,owner)!==key){display.dispose();return;}
  const colourValid=resource?.binding===binding,roughnessValid=scalar?.binding===binding,metalnessValid=metal?.binding===binding,opacityValid=alpha?.binding===binding;
  // Do not show a stale channel with a valid neighbour. Scalar-only uses white.
  if(evaluated&&((resource&&!colourValid)||(roughness&&!roughnessValid)||(metalness&&!metalnessValid)||(opacity&&!opacityValid))||resource&&!colourValid||!colourValid&&!roughnessValid&&!metalnessValid&&!opacityValid){display.dispose();return;}
  // Committed colour is albedo, including image/AO composites. Use the same
  // scene-lit material even without scalar maps; Channel stays an editing view.
  display.showMaterial(colourValid?resource.pixels:null,roughnessValid?scalar:null,false,metalnessValid?metal:null,false,opacityValid?{resource:alpha,rgba:false}:null);
  display.show();
 }).catch(()=>display.dispose());return display;
}
