import {clearNativePaint} from './imported-uv-edit.js?v=0.36.18.1339';
import {importedModifierUVError} from './uv-imported-modifier-payload.js?v=0.36.18.1339';

const paintKeys=['colourPaint','roughnessPaint','metalnessPaint','opacityPaint'];
const meshUVs=mesh=>!!(mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers);
export function hasModifierUVResetData(object,mesh){
 return !!(meshUVs(mesh)||object?.glbPassthrough?.uvCorners?.some(Boolean)||object?.normalPaint||paintKeys.some(k=>object?.[k]));
}

// Validate the same texture-free imported payloads the Bake owner accepts.
// Never detach an imported material, image, attribute or vertex-paint binding.
export function planModifierUVReset(object,mesh,signature){
 const unavailable=reason=>({ok:false,reason});
 if(!hasModifierUVResetData(object,mesh))return unavailable('There are no UVs or paint to remove.');
 if(!object||!mesh||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)return unavailable('Select one unlocked, independent editable mesh.');
 if(meshUVs(mesh)||mesh.materialSlots||object.materials||object.textures||object.normalPaint)return unavailable('This mesh has UV, paint or material channels that cannot be safely removed here.');
 const p=object.glbPassthrough;
 if(!p||p.source==='boxlab'){
  if(p&&Object.keys(p).some(k=>!['version','source','uvTopologySignature','uvCorners'].includes(k)))return unavailable('This mesh has extra UV resources that cannot be safely removed here.');
  return {ok:true};
 }
 const plain={...object};for(const k of paintKeys)delete plain[k];
 const blocked=importedModifierUVError(plain,mesh,signature);
 if(blocked)return unavailable(blocked.replace(/^Auto Unwrap currently needs/,"Removal here needs"));
 const next={...p,uvCorners:mesh.faces.map(()=>null)};
 if(p.source==='glb'&&p.originalTopology?.attributes){
  next.originalTopology={...p.originalTopology,attributes:p.originalTopology.attributes.map(a=>{
   if(!a)return a;
   const clean={...a};delete clean.TEXCOORD_0;return clean;
  })};
 }
 if(importedModifierUVError({...plain,glbPassthrough:next},mesh,signature))return unavailable('Cannot verify the imported material after removing its UVs.');
 return {ok:true,payload:next};
}

export function clearModifierUVsAndPaint(object,mesh,signature,history){
 const plan=planModifierUVReset(object,mesh,signature);
 if(!plan.ok)return plan;
 if(!plan.payload)return clearNativePaint(object,mesh,history,true);
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready.'};
 const before=history.capture();
 if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record UV and paint removal.'};
 for(const k of paintKeys)delete object[k];
 object.glbPassthrough=plan.payload;
 return {ok:true,changed:true};
}
