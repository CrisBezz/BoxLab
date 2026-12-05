import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1209';
import {validateNomadResource} from './nomad-material-resource.js?v=0.36.18.1033';
import {inspectPaintImage} from './paint-image-source.js?v=0.36.18.1070';
import {encodeNomadColourPNG} from './nomad-scalar-png.js?v=0.36.18.1035';
import {validateAutoUnwrapResult} from './auto-unwrap-core.js?v=0.36.18.1200';
import {migratePaintPixels} from './uv-paint-migration.js?v=0.36.18.1298';

const fail=reason=>{throw Error(reason);};
function target(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(!['glb','nomad'].includes(p?.source)||p.version!==1||typeof signature!=='function'||p.uvTopologySignature!==signature(mesh)||!Array.isArray(p.uvCorners))fail('Choose a matching imported UV mesh');
 if(object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean)||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)fail('Imported texture migration needs an independent Base mesh without BoxLab paint or modifiers');
 const report=inspectImportedUV(mesh,p,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length||mesh.faces.reduce((n,f)=>n+f.length,0)>20000)fail('Imported texture migration needs complete matching UVs under 20,000 corners');
 let image;
 if(p.source==='nomad'){
  validateNomadResource(p);
  const m=p.nomadMaterial,t=m?.textures?.color;
  if(Object.keys(m?.textures||{}).length!==1||p.images.length!==1||t?.index!==0||!['auto','uv'].includes(t.projection??'auto')||JSON.stringify(t.scale??[1,1])!=='[1,1]'||JSON.stringify(t.offset??[0,0])!=='[0,0]'||(t.rotation??0)!==0||m.use_color_opacity===true||m.use_color_opacity===1||(m.material_type??'opaque')!=='opaque'||(m.opacity??1)!==1||(m.factorOpacity??1)!==1)fail('NOM migration currently supports one opaque colour map without UV transform');
  image=p.images[0];if(image.definition?.type!=='image/png')fail('NOM colour map must be PNG');
 }else{
  const m=p.materials?.[0],info=m?.pbrMetallicRoughness?.baseColorTexture,t=p.textures?.[0];
  if(p.materials?.length!==1||p.materialIndices?.length!==1||p.materialIndices[0]!==0||p.images?.length!==1||p.textures?.length!==1||info?.index!==0||(info.texCoord??0)!==0||Object.keys(info.extensions||{}).length||t?.source!==0||Object.keys(t.extensions||{}).length||m.normalTexture||m.occlusionTexture||m.emissiveTexture||m.pbrMetallicRoughness?.metallicRoughnessTexture||m.alphaMode&&m.alphaMode!=='OPAQUE'||p.vertexColorCorners?.some(Array.isArray)||p.morphTargets?.some(Boolean)||(p.originalTopology?.attributes||[]).some(a=>Object.keys(a||{}).some(k=>!['POSITION','NORMAL','TEXCOORD_0'].includes(k))))fail('GLB migration currently supports one opaque base-colour map without other texture or vertex attributes');
  if(t.sampler!=null){const s=p.samplers?.[t.sampler];if(!s||Object.keys(s).some(k=>!['wrapS','wrapT','minFilter','magFilter','name'].includes(k)))fail('Unsupported GLB texture sampler');}
  image=p.images[0];if(image.definition?.mimeType!=='image/png')fail('GLB colour map must be PNG');
 }
 const bytes=image?.data;if(!(bytes instanceof Uint8Array))fail('Embedded colour image is unavailable');
 const info=inspectPaintImage(bytes);if(info.mime!=='image/png'||info.width!==info.height||info.width<16||info.width>1024||bytes.byteLength>2*1024*1024)fail('Embedded colour PNG must be square, 16–1024 pixels and at most 2 MiB');
 return {payload:p,image,size:info.width};
}
export function embeddedMigrationError(object,mesh,signature){try{target(object,mesh,signature);return null;}catch(e){return e.message;}}
const flipRows=(pixels,size)=>{const out=new Uint8Array(pixels.length),row=size*4;for(let y=0;y<size;y++)out.set(pixels.subarray(y*row,(y+1)*row),(size-y-1)*row);return out;};
export async function decodeEmbeddedColour(bytes,size){
 if(typeof createImageBitmap!=='function')fail('Image decoding is unavailable');
 const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'from-image'});
 let canvas;try{
  if(bitmap.width!==size||bitmap.height!==size)fail('Embedded image dimensions changed');
  canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document?.createElement('canvas');if(!canvas)fail('Image canvas is unavailable');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});if(!ctx)fail('Image canvas is unavailable');ctx.drawImage(bitmap,0,0);
  const pixels=new Uint8Array(ctx.getImageData(0,0,size,size).data);
  if(pixels.some((v,i)=>i%4===3&&v!==255))fail('Transparent embedded colour needs separate alpha migration');
  return pixels;
 }finally{bitmap.close?.();if(canvas)canvas.width=canvas.height=1;}
}
export async function commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input,isCurrent=()=>true,{decode=decodeEmbeddedColour,encode=encodeNomadColourPNG}={}){
 let t;try{t=target(object,mesh,owner?.topologySignature);}catch(e){return {ok:false,reason:e.message};}
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
 try{
  validateAutoUnwrapResult(input,candidate);validateAutoUnwrapResult(input,{uvCorners:t.payload.uvCorners});
  const decoded=await decode(t.image.data,t.size);
  if(!(decoded instanceof Uint8Array)||decoded.length!==t.size*t.size*4||decoded.some((v,i)=>i%4===3&&v!==255))fail('Embedded colour decode must be opaque RGBA');
  const oldUV=t.payload.uvCorners,nextUV=candidate.uvCorners;
  const moved=migratePaintPixels({width:t.size,height:t.size,pixels:flipRows(decoded,t.size)},oldUV,nextUV,input.triangles,4,255);
  const encoded=await encode(flipRows(moved,t.size),t.size,t.size);
  if(!(encoded instanceof Uint8Array)||encoded.length>8*1024*1024)fail('Migrated embedded PNG exceeds the image budget');
  if(!isCurrent()||object.glbPassthrough!==t.payload||t.payload.images[0]!==t.image||t.image.data!==t.payload.images[0].data)fail('Imported texture or preview changed; try again');
  const next={...t.payload,uvCorners:nextUV,images:[{...t.image,data:encoded}],...(t.payload.source==='glb'?{tangentCorners:null,tangentTopologySignature:null,tangentGeometrySignature:null}:{})};
  if(next.source==='nomad')validateNomadResource(next);
  const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))fail('Could not record imported texture migration');
  object.glbPassthrough=next;
  return {ok:true,changed:true,painted:true};
 }catch(e){return {ok:false,reason:e.message};}
}
