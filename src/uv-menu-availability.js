// Explain the existing UV creation gates without changing which actions are enabled.
export function uvIslandAvailability(object,nativeReady,hasPaint,autoUnwrapError){
 if(nativeReady)return hasPaint?'Atlas disabled while paint exists. Clear paint first; projection remains available.':null;
 if(object&&autoUnwrapError===null&&['glb','nomad'].includes(object.glbPassthrough?.source))return 'Imported Base mesh: use Auto Unwrap, Guided Unwrap or Seam Unwrap below to make UV islands.';
 if(!object)return 'Select an object to make UV islands.';
 if(object.locked)return 'Unlock this object to make UV islands.';
 if(object.kind==='reference')return 'Reference objects cannot create UV islands.';
 if(object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||(object.settings?.meshRelax>0||object.settings?.meshSmooth>0)||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean))return 'Use an independent Base mesh to make UV islands.';
 if(object.glbPassthrough&&object.glbPassthrough.source!=='boxlab'||object.materials||object.textures)return 'This imported layout can be inspected in UV Editor; island creation needs a BoxLab Base mesh.';
 return 'Island creation needs an editable Base mesh and history.';
}
