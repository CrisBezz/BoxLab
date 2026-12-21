// Read-only references to retained embedded images; default callers stay colour-only.
// UV workspace opts into map references, never lighting or stored image edits.
// Shared read-only embedded UV0 image resolver; callers own material/slot policy.
export function embeddedUVImage(payload,info,{maxBytes=8*1024*1024}={}){
 // Preview defaults stay bounded; native byte-copy export may use its 24 MB pool.
 if(!Number.isSafeInteger(maxBytes)||maxBytes<=0||maxBytes>24*1024*1024)return null;
 if(payload?.source!=='glb'||payload.version!==1||!info||!Number.isInteger(info.index)||info.index<0||(info.texCoord??0)!==0||info.extensions?.KHR_texture_transform)return null;
 const texture=payload.textures?.[info.index];if(!texture||Object.keys(texture.extensions||{}).length||!Number.isInteger(texture.source)||texture.source<0)return null;
 const stored=payload.images?.[texture.source],data=stored?.data;
 if(!(data instanceof Uint8Array)||!data.length||data.byteLength>maxBytes)return null;
 const png=[137,80,78,71,13,10,26,10].every((b,i)=>data[i]===b),jpeg=data[0]===255&&data[1]===216&&data[2]===255;
 const mime=png?'image/png':jpeg?'image/jpeg':null;
 if(!mime||stored.definition?.mimeType&&stored.definition.mimeType!==mime)return null;
 return {imageIndex:texture.source,data,mime};
}
// RGB8 PNG with no transparency chunk is an opaque image even under BLEND.
export function opaqueRGBPNG(choice){
 const a=choice?.data;if(choice?.mime!=='image/png'||!(a instanceof Uint8Array)||a.length<45||a[24]!==8||a[25]!==2||a[28]!==0)return false;
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(v.getUint32(8)!==13||v.getUint32(12)!==0x49484452||[v.getUint32(16),v.getUint32(20)].some(n=>n<1||n>2048))return false;
 let idat=false;
 for(let at=8;at+12<=a.length;){const n=v.getUint32(at),t=v.getUint32(at+4);if(n>a.length-at-12||[0x74524e53,0x6163544c,0x65584966].includes(t))return false;
  if(t===0x49444154)idat=true;
  if(t===0x49454e44)return idat&&n===0&&at+12===a.length;
  at+=n+12;
 }
 return false;
}
const mapLabels={color:'Colour',normal:'Normal',emissive:'Emissive',roughness:'Roughness (G)',metalness:'Metalness (B)',occlusion:'Occlusion (R)',alpha:'Texture Alpha',cutout:'Cutout Mask'};
function alphaReference(choice,slot,material){
 const a=choice.data,mode=material?.alphaMode;
 if(!['BLEND','MASK'].includes(mode)||(slot==='cutout'&&mode!=='MASK')||choice.mime!=='image/png'||a.length<33)return null;
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),width=v.getUint32(16),height=v.getUint32(20);
 // Read bounded source texels at their original size so resizing never changes the cutoff.
 if(v.getUint32(8)!==13||v.getUint32(12)!==0x49484452||width<1||height<1||width>1024||height>1024||a[24]!==8||a[25]!==6||a[28]!==0)return null;
 if(slot==='alpha')return {alphaSize:[width,height],referenceStatus:'Texture Alpha · raw A channel · black transparent, white opaque'};
 const factor=material.pbrMetallicRoughness?.baseColorFactor?.[3]??1,cutoff=material.alphaCutoff??.5;
 if(!Number.isFinite(factor)||factor<0||factor>1||!Number.isFinite(cutoff)||cutoff<0)return null;
 return {alphaSize:[width,height],cutout:{factor,cutoff},referenceStatus:`Cutout Mask · cutoff ${cutoff} · alpha factor ${factor} · source texels · white kept, black cut`};
}
export function importedUVImageChoices(payload,imageOptions,slots=['color']){
 if(payload?.source!=='glb'||payload.version!==1||!Array.isArray(payload.materialIndices))return [];
 const result=[],requested=Array.isArray(slots)?[...new Set(slots)].filter(slot=>Object.hasOwn(mapLabels,slot)):[];
 for(const materialIndex of new Set(payload.materialIndices)){
  if(!Number.isInteger(materialIndex)||materialIndex<0)continue;
  const material=payload.materials?.[materialIndex];
  for(const slot of requested){
   const channel=slot==='roughness'?1:slot==='metalness'?2:slot==='occlusion'?0:null,alpha=slot==='alpha'||slot==='cutout';
   const info=channel===1||channel===2?material?.pbrMetallicRoughness?.metallicRoughnessTexture:slot==='color'||alpha?material?.pbrMetallicRoughness?.baseColorTexture:material?.[slot+'Texture'];
   if(slot!=='color'&&Object.keys(info?.extensions||{}).length)continue;
   const choice=embeddedUVImage(payload,info,imageOptions);
   if(choice){
    const details=alpha?alphaReference(choice,slot,material):slot==='occlusion'?{referenceStatus:'Occlusion (R) · raw red channel · strength not applied'}:{};
    if(!details)continue;
    const label=String(material.name||`Material ${materialIndex+1}`);result.push({materialIndex,...choice,...details,...(channel!==null?{channel}:{}),...(requested.length===1&&slot==='color'?{}:{slot}),label:requested.length===1&&slot==='color'?label:label+' · '+mapLabels[slot]});}
  }
 }
 return result;
}
export async function decodeUVImage(choice){
 if(typeof globalThis.createImageBitmap!=='function')throw Error('Image preview is unavailable');
 const alpha=Array.isArray(choice.alphaSize),scalar=alpha||choice.channel===0||choice.channel===1||choice.channel===2,previewSize=choice.previewSize===512?512:1024;
 const [width,height]=alpha?choice.alphaSize:[previewSize,previewSize];
 const image=await globalThis.createImageBitmap(new Blob([choice.data],{type:choice.mime}),{resizeWidth:width,resizeHeight:height,resizeQuality:'high',imageOrientation:choice.ignoreOrientation?'none':'from-image',...(scalar||choice.linear?{colorSpaceConversion:'none',premultiplyAlpha:'none'}:choice.unpremultiplied?{premultiplyAlpha:'none'}:{})});
 if(!image.width||!image.height||image.width>previewSize||image.height>previewSize||(alpha&&(image.width!==width||image.height!==height))){image.close?.();throw Error('Image preview exceeds the display budget');}
 if(!scalar)return image;
 let canvas,ready=false;
 try{
  canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(image.width,image.height):globalThis.document?.createElement('canvas');
  if(!canvas)throw Error('Scalar image preview is unavailable');
  canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});if(!context)throw Error('Scalar image preview canvas is unavailable');
  context.drawImage(image,0,0);const pixels=context.getImageData(0,0,image.width,image.height);
  for(let i=0;i<pixels.data.length;i+=4){
   const a=pixels.data[i+3];
   if(!alpha&&a!==255)throw Error('Scalar image reference requires opaque packed pixels');
   if(choice.grayscale&&(pixels.data[i]!==pixels.data[i+1]||pixels.data[i]!==pixels.data[i+2]))throw Error('Native scalar preview requires a grayscale image');
   const value=alpha?(choice.cutout?(a/255*choice.cutout.factor>=choice.cutout.cutoff?255:0):a):pixels.data[i+choice.channel];
   pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
  }
  context.putImageData(pixels,0,0);
  // Keep one canvas image in the existing controller, rather than encode a PNG
  // or allocate a second bitmap. Late/canceled results use the same close hook.
  canvas.close=()=>{canvas.width=canvas.height=1;};ready=true;return canvas;
 }finally{image.close?.();if(canvas&&!ready)canvas.width=canvas.height=1;}
}
export function createUVImagePreview({changed=()=>{},decode=decodeUVImage,slots=['color'],resolveChoices=importedUVImageChoices}={}){
 const emptyStatus=slots.length===1&&slots[0]==='color'?'No compatible embedded colour image.':'No compatible embedded image reference.';
 let choices=[],index=0,enabled=false,image=null,generation=0,status=emptyStatus;
 const release=()=>{image?.close?.();image=null;};
 function load(){
  const token=++generation;release();const choice=choices[index];
  status=enabled&&choice?'Loading image…':choice?'':emptyStatus;changed();
  if(!enabled||!choice)return;
  Promise.resolve().then(()=>token===generation&&enabled?decode(choice):null).then(value=>{
   if(token!==generation||!enabled){value?.close?.();return;}
   image=value;status=choice.referenceStatus??(choice.slot&&choice.slot!=='color'?mapLabels[choice.slot]:'Base-colour')+' image reference · tile 0–1';changed();
  },()=>{if(token===generation&&enabled){status='Could not decode this image.';changed();}});
 }
 return {get view(){return {choices,index,enabled,image,status};},setPayload(payload){
  const previous=choices[index],next=resolveChoices(payload,undefined,slots);
  const found=next.findIndex(c=>c.materialIndex===previous?.materialIndex&&c.imageIndex===previous?.imageIndex&&c.slot===previous?.slot);
  choices=next;index=found>=0?found:0;
  const choice=choices[index];if(!choice)enabled=false;
  if(previous&&choice&&previous.data===choice.data&&previous.mime===choice.mime&&previous.slot===choice.slot&&previous.referenceStatus===choice.referenceStatus){changed();return;}
  load();
 },enable(value){if(enabled===!!value)return;enabled=!!value&&!!choices.length;load();},choose(value){
  if(!Number.isInteger(value)||value<0||value>=choices.length||value===index)return;index=value;load();
 },close(){enabled=false;choices=[];index=0;load();}};
}
