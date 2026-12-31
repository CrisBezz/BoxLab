import {applyMirror,applyMirrorWithCornerUVs} from './mirror.js';
import {importedModifierUVPayload,importedModifierUVError} from './uv-imported-modifier-payload.js?v=0.36.18.1502';

import {nativeModifierUVError,nativeModifierUVPayload} from './uv-native-modifier-payload.js?v=0.36.18.1502';

// Stage the existing Mirror evaluation without touching the scene or history.
export function mirrorBaseUVError(object,mesh,signature,options){
 const axes=object?.settings?.mirror||{},count=['x','y','z'].filter(axis=>axes[axis]).length;
 if((object?.settings?.meshRelax>0||object?.settings?.meshSmooth>0))return 'Bake or zero Relax / Smooth before baking Mirror or Subdivision.';
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.settings?.subd||count<1||count>3||(!(options?.retainNativePaint&&object.glbPassthrough?.source==='boxlab')&&(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint))||object.normalPaint||object.paint||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers)return 'Apply Mirror for UV needs active Mirror axes on an unpainted Base mesh';
 const native=object.glbPassthrough?.source==='boxlab';
 if(native&&(mesh?.looseEdges?.size||mesh?.looseVertices?.size))return 'Finish or remove loose points and edges before baking.';
 const resourceError=native?nativeModifierUVError(object,mesh,signature,options):importedModifierUVError(object,mesh,signature);if(resourceError)return resourceError;
 const corners=mesh?.faces?.reduce((n,face)=>n+face.length,0)||0;
 if(!mesh?.vertices?.length||!corners||corners*2**count>20000)return 'Mirror Base mesh exceeds the UV preparation limit';
 return null;
}
export function mirrorBaseForUV(object,mesh,signature,options){
 const error=mirrorBaseUVError(object,mesh,signature,options);if(error)return {ok:false,reason:error};
 const axes=object.settings.mirror;
 try{
  const uvs=object.glbPassthrough?.source==='boxlab'?object.glbPassthrough.uvCorners:null;
  const evaluated=uvs?applyMirrorWithCornerUVs(mesh,axes,uvs):{mesh:applyMirror(mesh,axes)};
  const candidate=evaluated.mesh;
  if(!candidate?.faces?.length||candidate.faces.reduce((n,face)=>n+face.length,0)>20000||candidate.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return {ok:false,reason:'Mirror result exceeds the UV preparation limit'};
  const staged=uvs?nativeModifierUVPayload(candidate,evaluated.cornerUVs,signature):importedModifierUVPayload(object,mesh,candidate,signature);
  return staged.ok?{ok:true,mesh:candidate,payload:staged.payload}:staged;
 }catch(error){return {ok:false,reason:object.glbPassthrough?.source==='boxlab'?error.message:'Mirror evaluation could not prepare a Base mesh'};}
}
