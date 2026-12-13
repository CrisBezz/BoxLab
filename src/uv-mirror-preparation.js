import {applyMirror} from './mirror.js';
import {importedModifierUVPayload,importedModifierUVError} from './uv-imported-modifier-payload.js?v=0.36.18.1339';

// Stage the existing Mirror evaluation without touching the scene or history.
export function mirrorBaseUVError(object,mesh,signature){
 const axes=object?.settings?.mirror||{},count=['x','y','z'].filter(axis=>axes[axis]).length;
 if((object?.settings?.meshRelax>0||object?.settings?.meshSmooth>0))return 'Bake or zero Relax / Smooth before baking Mirror or Subdivision.';
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.settings?.subd||count<1||count>3||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers)return 'Apply Mirror for UV needs active Mirror axes on an unpainted Base mesh';
 const importedError=importedModifierUVError(object,mesh,signature);if(importedError)return importedError;
 const corners=mesh?.faces?.reduce((n,face)=>n+face.length,0)||0;
 if(!mesh?.vertices?.length||!corners||corners*2**count>20000)return 'Mirror Base mesh exceeds the UV preparation limit';
 return null;
}
export function mirrorBaseForUV(object,mesh,signature){
 const error=mirrorBaseUVError(object,mesh,signature);if(error)return {ok:false,reason:error};
 const axes=object.settings.mirror;
 try{
  const candidate=applyMirror(mesh,axes);
  if(!candidate?.faces?.length||candidate.faces.reduce((n,face)=>n+face.length,0)>20000||candidate.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return {ok:false,reason:'Mirror result exceeds the UV preparation limit'};
  const staged=importedModifierUVPayload(object,mesh,candidate,signature);
  return staged.ok?{ok:true,mesh:candidate,payload:staged.payload}:staged;
 }catch{return {ok:false,reason:'Mirror evaluation could not prepare a Base mesh'};}
}
