import {applyMirror} from './mirror.js';

// Stage the existing Mirror evaluation without touching the scene or history.
export function mirrorBaseUVError(object,mesh){
 const axes=object?.settings?.mirror||{},count=['x','y','z'].filter(axis=>axes[axis]).length;
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.settings?.subd||count!==1||object.glbPassthrough||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers)return 'Apply Mirror for UV needs one Mirror axis on an unpainted native Base mesh';
 if(!mesh?.vertices?.length||!mesh?.faces?.length||mesh.faces.reduce((n,face)=>n+face.length,0)>10000)return 'Mirror Base mesh exceeds the UV preparation limit';
 return null;
}
export function mirrorBaseForUV(object,mesh){
 const error=mirrorBaseUVError(object,mesh);if(error)return {ok:false,reason:error};
 const axes=object.settings.mirror;
 try{
  const candidate=applyMirror(mesh,axes);
  if(!candidate?.faces?.length||candidate.faces.reduce((n,face)=>n+face.length,0)>20000||candidate.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return {ok:false,reason:'Mirror result exceeds the UV preparation limit'};
  return {ok:true,mesh:candidate};
 }catch{return {ok:false,reason:'Mirror evaluation could not prepare a Base mesh'};}
}
