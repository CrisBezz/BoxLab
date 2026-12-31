// Native UV bake: the atlas itself never moves. Rebind the immutable paint
// resources to exact evaluated face corners, with no raster resampling.
import {paintTargetKey,paintTargetDigest} from './paint-target.js?v=0.36.18.1498';
import {capturePaintResource,captureLayeredColourResource} from './paint-layer-resource.js?v=0.36.18.1497';
import {captureColourResource} from './paint-resource.js?v=898';
import {captureRoughnessResource,copyRoughnessResource} from './roughness-resource.js?v=0.36.18.1497';
import {captureMetalnessResource,copyMetalnessResource} from './metalness-resource.js?v=0.36.18.1497';
import {captureOpacityResource,copyOpacityResource} from './opacity-resource.js?v=0.36.18.1497';
export const paintFields=['colourPaint','roughnessPaint','metalnessPaint','opacityPaint'];
export const hasNativeModifierPaint=object=>paintFields.some(field=>!!object?.[field]);
export const basePaintObject=object=>({...object,settings:{...object.settings,subd:false,mirror:{}}});
const copies=[null,copyRoughnessResource,copyMetalnessResource,copyOpacityResource],
 captures=[null,captureRoughnessResource,captureMetalnessResource,captureOpacityResource];
export async function stageNativeModifierPaint(object,mesh,result,owner){
 const previous=object.glbPassthrough,resources=paintFields.map(f=>object[f]);
 try{
  const oldKey=paintTargetKey(basePaintObject(object),mesh,owner);
  const next=basePaintObject({...object,mesh:result.mesh,glbPassthrough:result.payload});
  const [oldBinding,binding]=await Promise.all([paintTargetDigest(oldKey),paintTargetDigest(paintTargetKey(next,result.mesh,owner))]);
  const replacements=Object.fromEntries(paintFields.flatMap((field,i)=>{
   const resource=resources[i];if(!resource)return [];
   if(resource.binding!==oldBinding)throw Error('Stored paint binding does not match Base UVs. Undo the incompatible change first.');
   let value;
   if(i===0){
    const verified=capturePaintResource(resource);
    if(verified.version===1)value=captureColourResource({...verified,binding});
    else value=captureLayeredColourResource({...verified.layers,base:captureColourResource({...verified.layers.base,binding})});
   }else{
    const verified=copies[i](resource);
    value=captures[i]({width:verified.width,height:verified.height,pixels:verified.pixels,binding});
   }
   return [[field,value]];
  }));
  if(object.glbPassthrough!==previous||paintFields.some((f,i)=>object[f]!==resources[i])||paintTargetKey(basePaintObject(object),mesh,owner)!==oldKey)throw Error('UVs or paint changed during Bake.');
  return {ok:true,replacements};
 }catch(error){return {ok:false,reason:error.message};}
}
