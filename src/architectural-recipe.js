import {architectureControls,archFrameThicknessLimit,makeArchitecturalPrimitive} from './architectural-primitives.js?v=0.36.18.1470';

// A recipe is provenance, never an alternate mesh owner. The saved mesh is
// authoritative, even when it is no longer exactly reproducible.
export function validateArchitectureRecipe(recipe){
 if(!recipe||recipe.version!==1||!Object.hasOwn(architectureControls,recipe.type)||!recipe.params||typeof recipe.params!=='object')throw Error('Invalid architectural recipe');
 const {type,params}=recipe,controls=architectureControls[type],keys=Object.keys(params);
 if(keys.length!==controls.length+(type==='frame'?1:0)||Object.keys(recipe).length!==3)throw Error('Invalid architectural parameters');
 for(const {id,min,max,step} of controls){
  const n=params[id];
  if(!Number.isFinite(n)||n<min||n>max||(['segments','steps'].includes(id)&&(!Number.isInteger(n)||(n-min)%step!==0)))throw Error('Invalid architectural parameter '+id);
 }
 if(type==='frame'&&(typeof params.infill!=='boolean'||params.thickness>archFrameThicknessLimit(params.width,params.height)))throw Error('Invalid frame thickness or infill');
 return {version:1,type,params:{...params}};
}
export function buildArchitectureRecipe(recipe){const r=validateArchitectureRecipe(recipe);return makeArchitecturalPrimitive(r.type,r.params);}
function equalMesh(a,b){
 return a?.vertices?.length===b.vertices.length&&a.vertices.every((v,i)=>['x','y','z'].every(k=>v[k]===b.vertices[i][k]))&&
 JSON.stringify(a.faces)===JSON.stringify(b.faces)&&JSON.stringify(a.faceGroups)===JSON.stringify(b.faceGroups)&&
 !(a.creases?.size||a.looseEdges?.size||a.looseVertices?.size);
}
export function editableArchitectureRecipe(object){
 if(!object?.architectureRecipe||object.kind!=='editable'||object.locked||object.visible===false||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.retopoReferenceId||
 object.instanceMatrix||object.glbPassthrough||object.normalPaint||object.paint||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.materials||object.textures||object.mesh?.uvs||object.mesh?.faceUVs||object.mesh?.uvLayers||object.mesh?.materialSlots||
 object.settings?.subd||object.settings?.meshRelax||object.settings?.meshSmooth||Object.values(object.settings?.mirror||{}).some(Boolean))return null;
 try{const recipe=validateArchitectureRecipe(object.architectureRecipe);return equalMesh(object.mesh,buildArchitectureRecipe(recipe))?recipe:null;}catch{return null;}
}
