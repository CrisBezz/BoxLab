import {paintBudget} from './paint-budget.js?v=0.36.18.936';
// Layer/compositor foundation only: not a scene resource or a second history owner.
// Straight RGBA8 sRGB byte-space source-over matches the accepted paint raster.
import {captureColourResource} from './paint-resource.js?v=898';
import {blendPaintRGB,isPaintBlendMode} from './paint-blend-modes.js?v=0.36.18.903';
import {capturePaintImageLayer,paintImageLayerBytes} from './paint-image-layer.js?v=0.36.18.908';
import {materialLayerSettings} from './pbr-paint-layers.js?v=0.36.18.1496';
const MAX_LAYERS=4,MAX_SIZE=1024;
const baseFields=['version','channel','width','height','colorSpace','rowOrder','binding','pixels'];
function exact(value,fields){if(!value||typeof value!=='object'||Object.keys(value).some(k=>!fields.includes(k))||fields.some(k=>!Object.hasOwn(value,k)))throw Error('Unsupported paint layer fields');}
function copyBase(value){
 exact(value,baseFields);const base=captureColourResource(value);
 if(baseFields.slice(0,-1).some(k=>value[k]!==base[k])||base.width>MAX_SIZE||base.height>MAX_SIZE||(base.width>512||base.height>512)&&(base.width!==1024||base.height!==1024))throw Error('Unsupported layer base');return base;
}
function copyMask(value,length){
 if(value===null)return null;
 exact(value,['enabled','inverted','pixels']);
 if(typeof value.enabled!=='boolean'||typeof value.inverted!=='boolean'||!(value.pixels instanceof Uint8Array)||value.pixels.length!==length/4)throw Error('Invalid paint layer mask');
 return Object.freeze({...value,pixels:value.pixels.slice()});
}
function copyLayer(value,length,version){
 exact(value,version===1?['id','name','visible','opacity','pixels']:['id','name','visible','opacity','pixels','blendMode','mask',...(version===3?['image']:[]),...(Object.hasOwn(value,'material')?['material']:[])]);
 if(typeof value.id!=='string'||!/^[a-zA-Z0-9_-]{1,32}$/.test(value.id)||typeof value.name!=='string'||!value.name.trim()||value.name.length>64||typeof value.visible!=='boolean'||!Number.isFinite(value.opacity)||value.opacity<0||value.opacity>1||!(value.pixels instanceof Uint8Array)||value.pixels.length!==length)throw Error('Invalid paint layer');
 if(version>=2&&!isPaintBlendMode(value.blendMode))throw Error('Unsupported paint blend mode');
 return Object.freeze({...value,pixels:value.pixels.slice(),...(Object.hasOwn(value,'material')?{material:materialLayerSettings(value.material)}:{}),...(version>=2?{mask:copyMask(value.mask,length)}:{}),...(version===3?{image:value.image===null?null:capturePaintImageLayer(value.image)}:{})});
}
// No flattened cache is trusted or stored; every capture owns all input bytes.
export function capturePaintLayerStack(value){
 exact(value,['version','base','layers',...(Object.hasOwn(value,'pbr')?['pbr']:[])]);if(Object.hasOwn(value,'pbr')&&(value.pbr!==true||value.version<2||![512,1024].includes(value.base?.width)||value.base?.height!==value.base?.width))throw Error('Invalid PBR paint stack');if(![1,2,3].includes(value.version)||!Array.isArray(value.layers)||value.layers.length>=MAX_LAYERS)throw Error('Paint stack supports one base and up to three overlays');
 const budget=paintBudget(value.version===3,value.base?.width===1024&&value.base?.height===1024);if(paintLayerStackBytes(value)>budget.unique)throw Error('Colour paint pool exceeds '+budget.uniqueMiB+' MiB');
 const base=copyBase(value.base),ids=new Set(),layers=Array.from(value.layers,v=>{const l=copyLayer(v,base.pixels.length,value.version);if(l.material&&!value.pbr)throw Error('Material settings require a PBR paint stack');if(ids.has(l.id))throw Error('Duplicate paint layer ID');ids.add(l.id);return l;});
 return Object.freeze({version:value.version,base,layers:Object.freeze(layers),...(value.pbr?{pbr:true}:{})});
}
export function createPaintLayerStack(base,{pbr=false}={}){return capturePaintLayerStack({version:2,base,layers:[],...(pbr?{pbr:true}:{})});}
export function upgradePaintLayerStack(stack){const s=capturePaintLayerStack(stack);return s.version>=2?s:capturePaintLayerStack({...s,version:2,layers:s.layers.map(l=>({...l,blendMode:'normal',mask:null}))});}
export function appendPaintLayer(stack,{id,name='Paint layer',visible=true,opacity=1,pixels,blendMode='normal',mask=null,material}={}){
 const snapshot=upgradePaintLayerStack(stack);
 return capturePaintLayerStack({...snapshot,layers:[...snapshot.layers,{id,name,visible,opacity,blendMode,mask,...(snapshot.version===3?{image:null}:{}),...(material?{material}:{}),pixels:pixels??new Uint8Array(snapshot.base.pixels.length)}]});
}
// Replacement of an overlay is explicit. Callers checkpoint their existing history
// before assigning the result; failed edits never mutate committed stack buffers.
export function replacePaintLayer(stack,id,patch){
 const snapshot=upgradePaintLayerStack(stack),index=snapshot.layers.findIndex(l=>l.id===id);
 if(index<0)throw Error('Unknown paint layer');
 if(!patch||Object.keys(patch).some(k=>!['name','visible','opacity','pixels','blendMode','mask','material'].includes(k)))throw Error('Unsupported paint layer edit');
 if(snapshot.layers[index].image&&Object.hasOwn(patch,'pixels'))throw Error('Replace image recipe and surface preview together');
 const layers=[...snapshot.layers];layers[index]={...layers[index],...patch};return capturePaintLayerStack({...snapshot,layers});
}
export function flattenPaintLayerStack(stack){
 const snapshot=capturePaintLayerStack(stack),pixels=snapshot.base.pixels;
 // Bottom to top; round once per composited channel/layer, matching raster bytes.
 for(const layer of snapshot.layers){
  if(!layer.visible||!layer.opacity||layer.material?.colour===false)continue;
  for(let i=0;i<pixels.length;i+=4){
   const mask=layer.mask,coverage=mask?.enabled?(mask.inverted?255-mask.pixels[i/4]:mask.pixels[i/4])/255:1;
   const a=layer.pixels[i+3]/255*layer.opacity*coverage;if(!a)continue;
   const mode=layer.blendMode||'normal';
   // Preserve exact902 Normal arithmetic; other modes operate on normalized RGB.
   const rgb=mode==='normal'?null:blendPaintRGB(mode,[pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255],[layer.pixels[i]/255,layer.pixels[i+1]/255,layer.pixels[i+2]/255]);
   for(let k=0;k<3;k++)pixels[i+k]=Math.round(pixels[i+k]*(1-a)+(rgb?rgb[k]*255:layer.pixels[i+k])*a);
  }
 }
 return captureColourResource({...snapshot.base,pixels});
}

// Charge retained sources AND decoded caches, never just the visible preview.
export function paintLayerStackBytes(value){
 if(!(value?.base?.pixels instanceof Uint8Array)||!Array.isArray(value.layers)||value.layers.length>3)throw Error('Invalid paint stack buffers');
 let total=value.base.pixels.byteLength;
 for(const l of value.layers){if(!(l?.pixels instanceof Uint8Array))throw Error('Invalid paint layer pixels');total+=l.pixels.byteLength;if(l.mask){if(!(l.mask.pixels instanceof Uint8Array))throw Error('Invalid paint layer mask');total+=l.mask.pixels.byteLength;}if(l.image)total+=paintImageLayerBytes(l.image);}
 return total;
}
export function appendImagePaintLayer(stack,{image,pixels,...options}={}){
 if(!(pixels instanceof Uint8Array)||!image)throw Error('Image layer requires a recipe and surface preview');
 const old=upgradePaintLayerStack(stack),upgraded={...old,version:3,layers:old.layers.map(l=>({...l,image:l.image??null}))};
 const next=appendPaintLayer(upgraded,{...options,pixels}),layers=[...next.layers];layers[layers.length-1]={...layers.at(-1),image};
 return capturePaintLayerStack({...next,layers});
}
export function replaceImagePaintLayer(stack,id,{image,pixels}={}){
 const snapshot=upgradePaintLayerStack(stack),index=snapshot.layers.findIndex(l=>l.id===id);
 if(index<0||!snapshot.layers[index].image||!image||!(pixels instanceof Uint8Array))throw Error('Image replacement requires recipe and surface preview');
 const layers=[...snapshot.layers];layers[index]={...layers[index],image,pixels};return capturePaintLayerStack({...snapshot,layers});
}

// Explicitly keep the committed surface pixels as a regular editable paint layer.
// The caller owns history: Undo can restore the retained image recipe/source.
export function rasterizeImagePaintLayer(stack,id){
 const snapshot=upgradePaintLayerStack(stack),index=snapshot.layers.findIndex(l=>l.id===id);
 if(index<0||!snapshot.layers[index].image)throw Error('Select an image layer to convert');
 const layers=[...snapshot.layers];layers[index]={...layers[index],image:null};
 return capturePaintLayerStack({...snapshot,layers});
}

// Enlargement preserves every old texel/settings/source; fresh strokes/projections
// use the new grid. Retained wrapped pixels cannot be reconstructed from a flat recipe.
export function enlargePaintLayerStack(stack){
 const s=capturePaintLayerStack(stack);
 if(s.base.width!==512||s.base.height!==512)throw Error('Only 512 × 512 colour maps can be increased to 1024');
 const enlarge=(pixels,channels)=>{const out=new Uint8Array(1024*1024*channels);for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const at=(y*1024+x)*channels,old=((y>>1)*512+(x>>1))*channels;for(let k=0;k<channels;k++)out[at+k]=pixels[old+k];}return out;};
 return capturePaintLayerStack({...s,base:{...s.base,width:1024,height:1024,pixels:enlarge(s.base.pixels,4)},layers:s.layers.map(l=>({...l,pixels:enlarge(l.pixels,4),...(l.mask?{mask:{...l.mask,pixels:enlarge(l.mask.pixels,1)}}:{})}))});
}

// Bake the selected prefix into opaque Base using the ORIGINAL compositor. Blend
// modes depend on their backdrop; baking the prefix preserves exact rounded bytes.
// null selects all overlays. Hidden prefix layers are discarded; upper layers survive.
export function mergePaintLayersToBase(stack,id=null){
 const snapshot=capturePaintLayerStack(stack),index=id===null?snapshot.layers.length-1:snapshot.layers.findIndex(l=>l.id===id);
 if(index<0)throw Error('Select a colour layer above Base to merge');
 const base=flattenPaintLayerStack({...snapshot,layers:snapshot.layers.slice(0,index+1)});
 return capturePaintLayerStack({...snapshot,base,layers:snapshot.layers.slice(index+1)});
}
