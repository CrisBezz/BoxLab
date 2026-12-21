import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1209';
import {validateNomadResource} from './nomad-material-resource.js?v=0.36.18.1033';
import {inspectPaintImage} from './paint-image-source.js?v=0.36.18.1070';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeImportedRGBAPNG,encodeNomadScalarPNG,decodeNomadHeightPNG} from './nomad-scalar-png.js?v=0.36.18.1450';
import {validateAutoUnwrapResult} from './auto-unwrap-core.js?v=0.36.18.1200';
import {migratePaintPixels} from './uv-paint-migration.js?v=0.36.18.1340';

const fail=reason=>{throw Error(reason);};
// JPEG is accepted only for colour/emission, with ordinary RGB coding and
// no EXIF orientation or embedded ICC profile. Migration decodes once and
// writes a PNG; the original compressed JPEG belongs to the Undo snapshot.
function ordinaryJPEG(data){
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 let frame=false;
 for(let at=2;at+4<=data.length;){
  if(data[at++]!==255)return false;while(data[at]===255)at++;
  const marker=data[at++];if(marker===0xda)return frame; if(marker===0xd9)return false;
  if(at+2>data.length)return false;const n=view.getUint16(at);
  if(n<2||at+n>data.length||marker===0xe1||marker===0xe2)return false;
  if([192,193,194].includes(marker)){
   if(frame||n<11||data[at+2]!==8||data[at+7]!==3)return false;
   frame=true;
  }
  at+=n;
 }
 return false;
}
function target(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(!['glb','nomad'].includes(p?.source)||p.version!==1||typeof signature!=='function'||p.uvTopologySignature!==signature(mesh)||!Array.isArray(p.uvCorners))fail('Choose a matching imported UV mesh');
 if(object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||(object.settings?.meshRelax>0||object.settings?.meshSmooth>0)||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean)||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)fail('Imported texture migration needs an independent Base mesh without BoxLab paint or modifiers');
 const report=inspectImportedUV(mesh,p,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length||mesh.faces.reduce((n,f)=>n+f.length,0)>20000)fail('Imported texture migration needs complete matching UVs under 20,000 corners');
 let indices=[],colourIndices=new Set(),dataIndices=new Set(),scalarIndices=new Set(),nonScalarIndices=new Set();
 if(p.source==='nomad'){
  validateNomadResource(p);
  const m=p.nomadMaterial,maps=m?.textures||{};
  if(!Object.keys(maps).length||Object.keys(maps).some(slot=>!['color','normal','roughness','metalness','emissive','opacity'].includes(slot))||!['opaque','blending'].includes(m.material_type??'opaque'))fail('NOM migration needs supported UV texture channels');
  for(const [slot,map] of Object.entries(maps)){
   if(!['auto','uv'].includes(map.projection??'auto')||JSON.stringify(map.scale??[1,1])!=='[1,1]'||JSON.stringify(map.offset??[0,0])!=='[0,0]'||(map.rotation??0)!==0)fail('NOM UV transforms need separate migration');
   indices.push(map.index);
   if(['color','emissive'].includes(slot))colourIndices.add(map.index);else dataIndices.add(map.index);
   if(['roughness','metalness','opacity'].includes(slot))scalarIndices.add(map.index);else nonScalarIndices.add(map.index);
  }
 }else{
  // GLB can retain unused exporter fallback materials. Check the mesh's
  // actual used slot, not the length of the file's material definition pool.
  const slot=p.materialIndices?.[0],m=p.materials?.[slot],pbr=m?.pbrMetallicRoughness||{};
  if(p.materialIndices?.length!==1||!Number.isSafeInteger(slot)||slot<0||!m||p.faceMaterialIndices?.some(id=>id!==slot)||!['OPAQUE','MASK','BLEND'].includes(m.alphaMode??'OPAQUE')||p.vertexColorCorners?.some(Array.isArray)||p.morphTargets?.some(Boolean)||(p.originalTopology?.attributes||[]).some(a=>Object.keys(a||{}).some(k=>!['POSITION','NORMAL','TEXCOORD_0'].includes(k))))fail('GLB migration needs one material and ordinary UV0 attributes');
  const infos=[pbr.baseColorTexture,pbr.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture].filter(Boolean);
  if(!infos.length)fail('GLB migration needs a mapped image');
  for(const info of infos){
   if(!Number.isSafeInteger(info.index)||!(info.index>=0&&info.index<p.textures?.length)||(info.texCoord??0)!==0||Object.keys(info.extensions||{}).length)fail('GLB UV transforms or alternate UV sets need separate migration');
   const texture=p.textures[info.index];if(!Number.isSafeInteger(texture?.source)||texture.source<0||texture.source>=p.images?.length||Object.keys(texture.extensions||{}).length)fail('Unsupported GLB texture source');
   if(texture.sampler!=null){const s=p.samplers?.[texture.sampler];if(!s||Object.keys(s).some(k=>!['wrapS','wrapT','minFilter','magFilter','name'].includes(k)))fail('Unsupported GLB texture sampler');}
   indices.push(texture.source);
   if(info===pbr.baseColorTexture||info===m.emissiveTexture)colourIndices.add(texture.source);else dataIndices.add(texture.source);
  }
 }
 indices=[...new Set(indices)];if(indices.length!==p.images?.length||indices.length>8)fail('Every imported image must belong to a supported UV channel (maximum eight)');
 const images=indices.map(index=>{
  const image=p.images[index],bytes=image?.data;
  if(!(bytes instanceof Uint8Array))fail('Embedded image is unavailable');
  const info=inspectPaintImage(bytes);
  const mime=p.source==='nomad'?image.definition?.type:image.definition?.mimeType;
  if(mime!==info.mime||info.width!==info.height||info.width<16||info.width>1024||bytes.byteLength>2*1024*1024)fail('Embedded maps must be matching square images, 16–1024 pixels and at most 2 MiB each');
  if(mime==='image/jpeg'){
   if(!colourIndices.has(index)||dataIndices.has(index)||!ordinaryJPEG(bytes))fail('JPEG migration requires ordinary RGB colour/emission maps without orientation or profile metadata');
  }else if(mime!=='image/png')fail('Embedded maps must be PNG or supported colour JPEG');
  // Keep actual native 8-bit grayscale scalar maps in the scalar format
  // required for the existing NOM → GLB material mapping.
  const scalar=p.source==='nomad'&&mime==='image/png'&&scalarIndices.has(index)&&!nonScalarIndices.has(index)&&bytes[24]===8&&bytes[25]===0&&bytes[28]===0;
  return {index,image,size:info.width,mime,scalar};
 });
 return {payload:p,images,colourIndices};
}
export function embeddedMigrationError(object,mesh,signature){try{target(object,mesh,signature);return null;}catch(e){return e.message;}}
const flipRows=(pixels,size)=>{const out=new Uint8Array(pixels.length),row=size*4;for(let y=0;y<size;y++)out.set(pixels.subarray(y*row,(y+1)*row),(size-y-1)*row);return out;};
export async function decodeEmbeddedColour(bytes,size,mime='image/png'){
 if(typeof createImageBitmap!=='function')fail('Image decoding is unavailable');
 const bitmap=await createImageBitmap(new Blob([bytes],{type:mime}),{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'from-image'});
 let canvas;try{
  if(bitmap.width!==size||bitmap.height!==size)fail('Embedded image dimensions changed');
  canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document?.createElement('canvas');if(!canvas)fail('Image canvas is unavailable');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});if(!ctx)fail('Image canvas is unavailable');ctx.drawImage(bitmap,0,0);
  const pixels=new Uint8Array(ctx.getImageData(0,0,size,size).data);
  return pixels;
 }finally{bitmap.close?.();if(canvas)canvas.width=canvas.height=1;}
}
export async function commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input,isCurrent=()=>true,{decode=decodeEmbeddedColour,encode=null}={}){
 let t;try{t=target(object,mesh,owner?.topologySignature);}catch(e){return {ok:false,reason:e.message};}
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
 try{
  validateAutoUnwrapResult(input,candidate);validateAutoUnwrapResult(input,{uvCorners:t.payload.uvCorners});
  const oldUV=t.payload.uvCorners,nextUV=candidate.uvCorners;
  const images=[...t.payload.images];let total=0,jpegCount=0,scalarCount=0;
  for(const {index,image,size,mime,scalar} of t.images){
   let decoded;
   if(scalar){
    const raw=await decodeNomadHeightPNG(image.data);
    if(raw.width!==size||raw.height!==size||raw.bitDepth!==8)fail('Native scalar map dimensions changed');
    decoded=new Uint8Array(size*size*4);
    for(let i=0;i<raw.samples.length;i++)decoded.set([raw.samples[i],raw.samples[i],raw.samples[i],255],i*4);
   }else decoded=await decode(image.data,size,mime);
   if(!(decoded instanceof Uint8Array)||decoded.length!==size*size*4)fail('Embedded image decode must be RGBA');
   const hasAlpha=decoded.some((v,i)=>i%4===3&&v!==255);
   const moved=migratePaintPixels({width:size,height:size,pixels:flipRows(decoded,size)},oldUV,nextUV,input.triangles,4,hasAlpha?0:255,{padding:2});
   const colour=t.colourIndices.has(index);
   if(mime==='image/jpeg'&&hasAlpha)fail('JPEG decoded with unexpected alpha');
   const encoded=await (encode||((pixels,w,h)=>scalar?encodeNomadScalarPNG(pixels,w,h,1):hasAlpha?encodeImportedRGBAPNG(pixels,w,h,colour):(colour?encodeNomadColourPNG:encodeNomadDataPNG)(pixels,w,h)))(flipRows(moved,size),size,size);
   if(!(encoded instanceof Uint8Array)||encoded.length>8*1024*1024)fail('Migrated embedded PNG exceeds the per-image budget');
   total+=encoded.length;if(total>24*1024*1024)fail('Migrated image pool exceeds 24 MB');
   const definition=mime==='image/jpeg'?{...image.definition,[t.payload.source==='nomad'?'type':'mimeType']:'image/png'}:image.definition;
   if(mime==='image/jpeg'){delete definition.uri;delete definition.bufferView;jpegCount++;}
   if(scalar)scalarCount++;
   images[index]={...image,definition,data:encoded};
  }
  if(!isCurrent()||object.glbPassthrough!==t.payload||t.images.some(({index,image})=>t.payload.images[index]!==image))fail('Imported texture or preview changed; try again');
  const next={...t.payload,uvCorners:nextUV,images,...(t.payload.source==='glb'?{tangentCorners:null,tangentTopologySignature:null,tangentGeometrySignature:null}:{})};
  if(next.source==='nomad')validateNomadResource(next);
  const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))fail('Could not record imported texture migration');
  object.glbPassthrough=next;
  return {ok:true,changed:true,painted:true,jpegCount,scalarCount};
 }catch(e){return {ok:false,reason:e.message};}
}
