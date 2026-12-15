import {refineWholeMeshPass} from './component-refine-brush-core.js?v=0.36.18.1342';

// Optional fields: absent or zero is the established Base path.
export const MAX_REFINEMENT_PERCENT=1200;
const percent=value=>Math.max(0,Math.min(MAX_REFINEMENT_PERCENT,Math.round(Number(value)||0)));
// Keep the next whole pass on the usable part of the track, even on Open/Undo.
export function writeRefinementRange(input,value){
  const amount=percent(value);
  input.max=String(Math.min(MAX_REFINEMENT_PERCENT,100*(Math.floor(amount/100)+1)));
  input.value=String(amount);
}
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
function wholePasses(mesh,kind,count){
  for(let i=0;i<count;i++){
    const next=refineWholeMeshPass(mesh,kind,1);
    if(next===mesh)return {mesh,settled:true};
    mesh=next;
  }
  return {mesh,settled:false};
}
function partialPass(mesh,kind,remainder){return remainder?refineWholeMeshPass(mesh,kind,remainder/100):mesh;}
function applyPasses(mesh,kind,amount){
  const full=wholePasses(mesh,kind,Math.floor(amount/100));
  return full.settled?full.mesh:partialPass(full.mesh,kind,amount%100);
}
export function refineMeshForModifiers(mesh,object,settings=object?.settings){
  if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh))return mesh;
  let result=mesh;
  const changes=refinementSettings(settings);
  if(changes.meshRelax)result=applyPasses(result,'relax',changes.meshRelax);
  if(changes.meshSmooth)result=applyPasses(result,'smooth',changes.meshSmooth);
  return result;
}

// Retain just the last whole-pass checkpoint and last output per stage. A
// neighbouring amount can reuse completed passes instead of redoing them on
// every screen update. Scrubbing backwards is always recomputed from Base.
function stageCache(kind){
  let source=null,complete=null,completed=0,settled=false,lastAmount=-1,lastResult=null;
  const clear=()=>{source=complete=lastResult=null;completed=0;settled=false;lastAmount=-1;};
  return {clear,evaluate(mesh,amount){
    if(!amount){clear();return mesh;}
    if(source===mesh&&lastAmount===amount)return lastResult;
    const target=Math.floor(amount/100);
    if(source!==mesh||completed>target){clear();source=complete=mesh;}
    if(!settled&&completed<target){
      const step=wholePasses(complete,kind,target-completed);
      complete=step.mesh;settled=step.settled;completed=target;
    }
    lastAmount=amount;lastResult=settled?complete:partialPass(complete,kind,amount%100);
    return lastResult;
  }};
}

// Matches the current Base, not camera state or the prior slider result.
export function createRefinementCache(){
  let source=null,signature=null;
  const relax=stageCache('relax'),smooth=stageCache('smooth');
  return (mesh,object,settings=object?.settings)=>{
    if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh)){
      source=signature=null;relax.clear();smooth.clear();return mesh;
    }
    const {meshRelax=0,meshSmooth=0}=refinementSettings(settings);
    const key=[...mesh.vertices.flatMap(p=>[p.x,p.y,p.z]),
      ...mesh.faces.flatMap(f=>[-1,...f]),...[...(mesh.creases||[])].flat(),...(mesh.faceGroups||[])];
    if(source!==mesh||signature?.length!==key.length||!key.every((x,i)=>x===signature[i])){
      source=mesh;signature=key;relax.clear();smooth.clear();
    }
    return smooth.evaluate(relax.evaluate(mesh,meshRelax),meshSmooth);
  };
}
