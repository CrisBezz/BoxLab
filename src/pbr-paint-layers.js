import {compositePaintRaster} from './paint-blend-modes.js?v=0.36.18.1497';
// Author material channels on the existing UV paint stack. Original PBR source
// images are never replaced by painting; flatten only private export snapshots.
import {existingMaterialDraft,buildMaterialSlotsPayload} from './uv-material-slots.js?v=0.36.18.1507';
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadScalarPNG} from './nomad-scalar-png.js?v=0.36.18.1507';
import {captureColourResource} from './paint-resource.js?v=898';
import {padPaintPixels} from './paint-filter-domain.js?v=0.36.18.1502';
export const PBR_PAINT_SIZE=512;
export const PBR_PAINT_CHANNELS=['roughness','metalness','opacity'];
export function pbrPaintDraft(payload){
 const draft=existingMaterialDraft(payload);
 if(!draft||draft.placement)return null;
 // Authored PNGs already support arbitrary rectangular dimensions up to 1024.
 // Choose a square atlas at least as large as either source axis (never downsample).
 for(const slot of ['color',...PBR_PAINT_CHANNELS]){const m=draft.maps[slot];if(m&&![m.width,m.height].every(n=>Number.isInteger(n)&&n>=16&&n<=2048))return null;}
 return draft;
}
export function isPBRPaintObject(o){return !!pbrPaintDraft(o?.glbPassthrough)&&!o.roughnessPaint&&!o.metalnessPaint&&!o.opacityPaint&&(!o.colourPaint||o.colourPaint.layers?.pbr===true);}
export function materialLayerSettings(value){
 if(!value||Object.keys(value).length!==4||Object.keys(value).some(k=>!['colour',...PBR_PAINT_CHANNELS].includes(k))||typeof value.colour!=='boolean'||PBR_PAINT_CHANNELS.some(k=>value[k]!==null&&(!Number.isInteger(value[k])||value[k]<0||value[k]>255)))throw Error('Invalid PBR layer settings');
 return Object.freeze({...value});
}
export const defaultMaterialLayer=()=>materialLayerSettings({colour:true,roughness:null,metalness:null,opacity:null});
// Nearest source texel at the destination texel centre. This preserves the
// previous exact integer expansion and never discards a source texel.
function expand(pixels,width,height,size,channels){
 if(width===size&&height===size)return pixels.slice();
 const result=new Uint8Array(size*size*channels);
 const xs=Uint16Array.from({length:size},(_,x)=>Math.min(width-1,Math.floor((x+.5)*width/size)));
 for(let y=0;y<size;y++){const sy=Math.min(height-1,Math.floor((y+.5)*height/size))*width;for(let x=0;x<size;x++){const at=(sy+xs[x])*channels,out=(y*size+x)*channels;for(let c=0;c<channels;c++)result[out+c]=pixels[at+c];}}
 return result;
}
export function pbrPaintResolution(draft){return ['color',...PBR_PAINT_CHANNELS].some(slot=>Math.max(draft.maps[slot]?.width||0,draft.maps[slot]?.height||0)>512)?1024:512;}
export async function decodePBRPaintBase(payload,{auxiliary=true,outputSize=null}={}){
 const draft=pbrPaintDraft(payload);if(!draft)throw Error('Layered PBR paint needs authored 16–2048px maps. Original material retained.');
 const {maps,values}=draft,size=outputSize??pbrPaintResolution(draft),colour=await decodeNomadColourPixels(maps.color.data,true);
 if(colour.rgba.some((n,i)=>i%4===3&&n!==255))throw Error('PBR colour must be opaque; use the separate opacity map.');
 const result={draft,size,colour:expand(colour.rgba,colour.width,colour.height,size,4),scalars:{},aux:{}};
 for(const channel of PBR_PAINT_CHANNELS){const map=maps[channel],factor=values[channel]??1;let pixels;
  if(map){const decoded=await decodeNomadHeightPNG(map.data,true);if(decoded.bitDepth!==8)throw Error('Scalar maps must be 8-bit grayscale');pixels=expand(decoded.samples,decoded.width,decoded.height,size,1);for(let i=0;i<pixels.length;i++)pixels[i]=Math.round(pixels[i]*factor);}
  else pixels=new Uint8Array(size*size).fill(Math.round(factor*255));
  result.scalars[channel]=pixels;
 }
 if(auxiliary)for(const slot of ['normal','emissive'])if(maps[slot]){const image=await decodeNomadColourPixels(maps[slot].data,true);const down=Math.max(image.width,image.height)>1024;result.aux[slot]={width:down?1024:image.width,height:down?1024:image.height,pixels:down?expand(image.rgba,image.width,image.height,1024,4):image.rgba,factor:values[slot]};}
 return result;
}
// The actual layer's stroke alpha and editable mask form one shared coverage.
// Material fields use linear scalar interpolation, never the sRGB colour blend mode.
export function compositePBRScalars(base,stack){
 const out={};for(const channel of PBR_PAINT_CHANNELS)out[channel]=base.scalars[channel].slice();
 for(const layer of stack?.layers||[]){if(!layer.material||!layer.visible||!layer.opacity)continue;
  const active=PBR_PAINT_CHANNELS.filter(channel=>layer.material[channel]!==null);if(!active.length)continue;
  const layerSize=stack.base.width,same=layerSize===base.size;for(let i=0;i<base.size*base.size;i++){const src=same?i:Math.floor(Math.floor(i/base.size)*layerSize/base.size)*layerSize+Math.floor((i%base.size)*layerSize/base.size);const alpha=layer.pixels[src*4+3];if(!alpha)continue;let a=alpha/255*layer.opacity;const mask=layer.mask;if(mask?.enabled)a*= (mask.inverted?255-mask.pixels[src]:mask.pixels[src])/255;
   for(const channel of active){const pixels=out[channel];pixels[i]=Math.round(pixels[i]*(1-a)+layer.material[channel]*a);}
  }
 }
 return out;
}
export function verifyPBRPaintBase(resource,base,binding){
 if(resource&&(resource.width!==base.size||resource.height!==base.size||resource.binding!==binding||!resource.layers||resource.layers.base.pixels.some((n,i)=>n!==base.colour[i])))throw Error('PBR paint Base no longer matches its original material; restore the matching project.');
}
export function initialPBRColour(base,binding){return captureColourResource({width:base.size,height:base.size,pixels:base.colour,binding});}
export async function bakePBRPaintPayload(payload,resource,base,{geometry=null,forceScalarMaps=false}={}){
 const {draft}=base,large=['color',...PBR_PAINT_CHANNELS].some(slot=>Math.max(draft.maps[slot]?.width||0,draft.maps[slot]?.height||0)>1024);
 // A 1024 editing preview is NOT the 2K export base. Decode the original
 // full-size images again and apply the retained lower-resolution overlays
 // directly to them; untouched texels keep their original detail.
 const full=large?await decodePBRPaintBase(payload,{auxiliary:false,outputSize:2048}):base,size=full.size,values={...draft.values},maps={...draft.maps};
 const colour=large?compositePaintRaster(full.colour,resource.layers.layers,size,size,resource.width,resource.height):resource.pixels.slice(),scalar=compositePBRScalars(full,resource.layers);
 if(geometry)padPaintPixels(colour,size,geometry,4,colour,colour,large);
 maps.color={name:'Baked base colour.png',width:size,height:size,data:await encodeNomadColourPNG(colour,size,size,large)};
 for(const channel of PBR_PAINT_CHANNELS){
  // Keep unused constant factors as factors; if a source texture or varying
  // overlay exists, bake the effective linear value into a normalized PNG.
  const pixels=scalar[channel];if(!forceScalarMaps&&!maps[channel]&&pixels.every(n=>n===pixels[0])){values[channel]=pixels[0]/255;continue;}
  if(!forceScalarMaps&&channel==='opacity'&&pixels.every(n=>n===255)){delete maps.opacity;values.opacity=1;continue;}
  const rgba=new Uint8Array(size*size*4);for(let i=0;i<pixels.length;i++){rgba[i*4+1]=pixels[i];rgba[i*4+3]=255;}if(geometry)padPaintPixels(rgba,size,geometry,4,rgba,rgba,large);
  maps[channel]={name:'Baked '+channel+'.png',width:size,height:size,data:await encodeNomadScalarPNG(rgba,size,size,1)};values[channel]=1;
 }
 const result=buildMaterialSlotsPayload(payload,{maps,values});if(!result.payload)throw Error('PBR layer bake: '+result.reason);
 return result.payload;
}

// PNGs already carry compressed data. A small standard STORE ZIP avoids
// another large compression buffer on iPad; file names are fixed ASCII slots.
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function crc32(bytes){let value=0xffffffff;for(const n of bytes)value=crcTable[(value^n)&255]^(value>>>8);return (value^0xffffffff)>>>0;}
export function packPBRMapSet(payload){
 const draft=existingMaterialDraft(payload);if(!draft)throw Error('Invalid baked PBR material');
 const encoder=new TextEncoder(),names={color:'Base-colour.png',normal:'Normal-OpenGL.png',roughness:'Roughness.png',metalness:'Metalness.png',emissive:'Emissive.png',opacity:'Opacity.png',displacement:'Height.png'};
 const metadata={version:1,description:'BoxLab baked UV material. RGB colour/emissive are sRGB; other maps are linear. Normal is OpenGL +Y. Height is displacement data, not baked geometry.',factors:draft.values,maps:Object.fromEntries(Object.keys(draft.maps).map(slot=>[slot,names[slot]]))};
 const files=[...Object.entries(draft.maps).map(([slot,m])=>[names[slot],m.data]),['Material.json',encoder.encode(JSON.stringify(metadata,null,2))]];
 const locals=[],central=[];let offset=0,centralLength=0;
 for(const [name,data] of files){const nameBytes=encoder.encode(name),crc=crc32(data),local=new Uint8Array(30+nameBytes.length),c=new Uint8Array(46+nameBytes.length),lv=new DataView(local.buffer),cv=new DataView(c.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(12,0x21,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,nameBytes.length,true);local.set(nameBytes,30);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,nameBytes.length,true);cv.setUint32(42,offset,true);c.set(nameBytes,46);
  locals.push(local,data);central.push(c);offset+=local.length+data.length;centralLength+=c.length;
 }
 const e=new Uint8Array(22),ev=new DataView(e.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralLength,true);ev.setUint32(16,offset,true);
 return new Blob([...locals,...central,e],{type:'application/zip'});
}
