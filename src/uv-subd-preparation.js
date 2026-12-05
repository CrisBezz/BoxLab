import {subdivide} from './subdivision.js';
import {applyMirror} from './mirror.js';

// Evaluate the native SubD owner privately before the scene history transaction.
export function subdBaseUVError(object,mesh){
 const settings=object?.settings||{},level=Number(settings.subdLevel||1),axes=['x','y','z'].filter(axis=>settings.mirror?.[axis]).length;
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||!settings.subd||axes>1||object.glbPassthrough||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers)return 'Apply SubD for UV needs an unpainted native Base mesh with at most one Mirror axis and no existing UVs';
 const corners=mesh?.faces?.reduce((n,face)=>n+face.length,0)||0;
 if(!mesh?.vertices?.length||!corners||!Number.isInteger(level)||level<1||level>4||corners*4**level*(axes?2:1)>20000)return 'SubD result exceeds the UV preparation limit';
 return null;
}
export function subdBaseForUV(object,mesh){
 const error=subdBaseUVError(object,mesh);if(error)return {ok:false,reason:error};
 try{
  const candidate=applyMirror(subdivide(mesh,Number(object.settings.subdLevel||1)),object.settings.mirror||{});
  if(!candidate?.faces?.length||candidate.faces.reduce((n,face)=>n+face.length,0)>20000||candidate.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return {ok:false,reason:'SubD result exceeds the UV preparation limit'};
  return {ok:true,mesh:candidate};
 }catch{return {ok:false,reason:'SubD evaluation could not prepare a Base mesh'};}
}
