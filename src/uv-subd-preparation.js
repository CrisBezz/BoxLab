import {subdivide,subdivideWithCornerUVs,directionalSubdCheck,directionalSubdLevels} from './subdivision.js?v=0.36.18.1340';
import {applyMirror,applyMirrorWithCornerUVs} from './mirror.js';
import {importedModifierUVPayload,importedModifierUVError,importedColourSubdError,importedColourSubdPayload} from './uv-imported-modifier-payload.js?v=0.36.18.1488';

import {nativeModifierUVError,nativeModifierUVPayload} from './uv-native-modifier-payload.js?v=0.36.18.1469';

// Evaluate the native SubD owner privately before the scene history transaction.
export function subdBaseUVError(object,mesh,signature,options){
 const settings=object?.settings||{},level=Number(settings.subdLevel||1),axes=['x','y','z'].filter(axis=>settings.mirror?.[axis]).length;
 if((object?.settings?.meshRelax>0||object?.settings?.meshSmooth>0))return 'Bake or zero Relax / Smooth before baking Mirror or Subdivision.';
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||!settings.subd||axes>3||(!(options?.retainNativePaint&&object.glbPassthrough?.source==='boxlab')&&(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint))||object.normalPaint||object.paint||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers)return 'Apply SubD for UV needs an unpainted Base mesh with supported Mirror axes and no existing mesh UV channels';
 const native=object.glbPassthrough?.source==='boxlab',importedColour=options?.retainImportedColour&&object.glbPassthrough?.source==='nomad';
 if(native&&(mesh?.looseEdges?.size||mesh?.looseVertices?.size))return 'Finish or remove loose points and edges before baking.';
 const resourceError=native?nativeModifierUVError(object,mesh,signature,options):importedColour?importedColourSubdError(object,mesh,signature):importedModifierUVError(object,mesh,signature);if(resourceError)return resourceError;
 const levels=settings.subdFlat?directionalSubdLevels(settings.subdAxes):null;
 if(levels){
   if(!levels.some(Boolean))return 'Raise at least one axis above 0 to bake separate axes.';
   const {error,corners}=directionalSubdCheck(mesh,levels,2**axes);
   if(error)return error;
   if(corners===mesh.faces.length*4)return 'These quads have no edges running along the selected axes.';
   return null;
 }
 const corners=mesh?.faces?.reduce((n,face)=>n+face.length,0)||0;
 if(!mesh?.vertices?.length||!corners||!Number.isInteger(level)||level<1||level>4||corners*4**level*2**axes>20000)return 'SubD result exceeds the UV preparation limit';
 return null;
}
export function subdBaseForUV(object,mesh,signature,options){
 const error=subdBaseUVError(object,mesh,signature,options);if(error)return {ok:false,reason:error};
 try{
  const {subdLevel,subdFlat,subdAxes}=object.settings,level=Number(subdLevel||1),flat=!!subdFlat,axes=object.settings.mirror||{};
  const importedColour=options?.retainImportedColour&&object.glbPassthrough?.source==='nomad';
  const uvs=object.glbPassthrough?.source==='boxlab'||importedColour?object.glbPassthrough.uvCorners:null;
  const split=uvs?subdivideWithCornerUVs(mesh,uvs,level,flat,subdAxes):null;
  const evaluated=split?applyMirrorWithCornerUVs(split.mesh,axes,split.cornerUVs):{mesh:applyMirror(subdivide(mesh,level,flat,subdAxes),axes)};
  const candidate=evaluated.mesh;
  if(!candidate?.faces?.length||candidate.faces.reduce((n,face)=>n+face.length,0)>20000||candidate.vertices.some(v=>![v.x,v.y,v.z].every(Number.isFinite)))return {ok:false,reason:'SubD result exceeds the UV preparation limit'};
  const staged=importedColour?importedColourSubdPayload(object,candidate,evaluated.cornerUVs,signature):uvs?nativeModifierUVPayload(candidate,evaluated.cornerUVs,signature):importedModifierUVPayload(object,mesh,candidate,signature);
  return staged.ok?{ok:true,mesh:candidate,payload:staged.payload}:staged;
 }catch(error){return {ok:false,reason:object.glbPassthrough?.source==='boxlab'?error.message:'SubD evaluation could not prepare a Base mesh'};}
}
