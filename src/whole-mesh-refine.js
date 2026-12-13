import {refineWholeMeshPass} from './component-refine-brush-core.js?v=0.36.18.1339';

// Optional fields: absent or zero is the established Base path.
const percent=value=>Math.max(0,Math.min(100,Math.round(Number(value)||0)));
export function refinementSettings(settings={}){
  const meshRelax=percent(settings?.meshRelax),meshSmooth=percent(settings?.meshSmooth);
  return {...(meshRelax?{meshRelax}:{}),...(meshSmooth?{meshSmooth}:{})};
}
export const hasMeshRefinement=settings=>!!(percent(settings?.meshRelax)||percent(settings?.meshSmooth));

export function meshRefinementBlock(object,mesh){
  if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)
    return 'Select one unlocked, independent Base mesh.';
  if(!mesh?.faces?.length||!mesh?.vertices?.length)return 'Select a mesh with faces.';
  if(mesh.faces.length>8000||mesh.vertices.length>8000)return 'Limited to 8,000 faces and 8,000 vertices.';
  if(mesh.faces.reduce((n,f)=>n+f.length,0)>32000)return 'Limited to 32,000 face corners.';
  if(mesh.looseEdges?.size||mesh.looseVertices?.size)return 'Finish or remove loose points and edges first.';
  if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||
     object.glbPassthrough||object.materials||object.textures||mesh.uvs||mesh.faceUVs||mesh.uvLayers||mesh.materialSlots)
    return 'Whole-mesh refinement needs an unpainted mesh with no UVs or imported maps.';
  return '';
}
export function refineMeshForModifiers(mesh,object,settings=object?.settings){
  if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh))return mesh;
  let result=mesh;
  const changes=refinementSettings(settings);
  if(changes.meshRelax)result=refineWholeMeshPass(result,'relax',changes.meshRelax/100);
  if(changes.meshSmooth)result=refineWholeMeshPass(result,'smooth',changes.meshSmooth/100);
  return result;
}

// Matches the current Base, not camera state or the prior slider result.
export function createRefinementCache(){
  let source=null,signature=null,result=null;
  return (mesh,object,settings=object?.settings)=>{
    if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh)){source=signature=result=null;return mesh;}
    const {meshRelax=0,meshSmooth=0}=refinementSettings(settings);
    const key=[meshRelax,meshSmooth,...mesh.vertices.flatMap(p=>[p.x,p.y,p.z]),
      ...mesh.faces.flatMap(f=>[-1,...f]),...[...(mesh.creases||[])].flat(),...(mesh.faceGroups||[])];
    if(source===mesh&&signature?.length===key.length&&key.every((x,i)=>x===signature[i]))return result;
    source=mesh;signature=key;result=refineMeshForModifiers(mesh,object,settings);return result;
  };
}
