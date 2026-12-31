import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import {refineWholeMeshPass} from './component-refine-brush-core.js?v=0.36.18.1490';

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

const nativeKeys=new Set(['version','source','uvTopologySignature','uvCorners']);
const hasPaint=o=>!!(o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint);
const validNativeUV=(o,m)=>{
  const p=o.glbPassthrough,u=p?.uvCorners;
  return p?.version===1&&p.source==='boxlab'&&Object.keys(p).every(k=>nativeKeys.has(k))&&
    p.uvTopologySignature===meshTopologySignature(m)&&Array.isArray(u)&&u.length===m.faces.length&&
    u.every((f,i)=>Array.isArray(f)&&f.length===m.faces[i].length&&f.every(c=>Array.isArray(c)&&c.length===2&&c.every(v=>Number.isFinite(v)&&Number.isFinite(Math.fround(v)))));
};
function validPaint(o){
  const colour=o.colourPaint,scalars=['roughness','metalness','opacity'];
  const binding=r=>typeof r.binding==='string'&&/^[a-f0-9]{64}$/.test(r.binding)&&r.rowOrder==='uv-v0-first';
  const colourOK=!colour||([1,2,3].includes(colour.version)&&colour.channel==='baseColor'&&colour.colorSpace==='srgb'&&binding(colour)&&
    [512,1024].includes(colour.width)&&colour.height===colour.width&&colour.pixels instanceof Uint8Array&&colour.pixels.length===colour.width*colour.height*4);
  return colourOK&&scalars.every(k=>{const r=o[k+'Paint'];return !r||(
    r.version===1&&r.channel===k&&r.colorSpace==='linear'&&r.pixelType==='r8'&&binding(r)&&
    [r.width,r.height].every(n=>Number.isInteger(n)&&n>=16&&n<=512)&&r.pixels instanceof Uint8Array&&r.pixels.length===r.width*r.height);
  });
}
// The new UV path is strictly position-only; topology-changing stacks are
// a separate milestone. A user may bake or zero this preview before enabling them.
export function nativeRefinementStackBlock(object,settings=object?.settings){
  if(object?.vertexPaint)return 'Clear vertex paint before enabling Mirror or Subdivision.';
  return object?.glbPassthrough?.source==='boxlab'&&hasMeshRefinement(settings)
    ?'Bake or reset Relax / Smooth before enabling Mirror or Subdivision on this UV object.':'';
}
export function meshRefinementBlock(object,mesh,{allowNativeUV=true,settings=object?.settings}={}){
  if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)
    return 'Select one unlocked, independent Base mesh.';
  if(!mesh?.faces?.length||!mesh?.vertices?.length)return 'Select a mesh with faces.';
  if(mesh.faces.length>8000||mesh.vertices.length>8000)return 'Limited to 8,000 faces and 8,000 vertices.';
  if(mesh.faces.reduce((n,f)=>n+f.length,0)>32000)return 'Limited to 32,000 face corners.';
  if(mesh.looseEdges?.size||mesh.looseVertices?.size)return 'Finish or remove loose points and edges first.';
  if(object.normalPaint||object.paint||object.materials||object.textures||mesh.uvs||mesh.faceUVs||mesh.uvLayers||mesh.materialSlots)
    return 'Whole-mesh refinement needs an unpainted mesh with no UVs or imported maps.';
  if(object.glbPassthrough||hasPaint(object)){
    if(!allowNativeUV||object.glbPassthrough?.source!=='boxlab')
      return 'Whole-mesh refinement needs an unpainted mesh with no UVs or imported maps.';
    if(!validNativeUV(object,mesh))return 'Whole-mesh refinement needs complete, matching native UVs.';
    if(mesh.faces.reduce((n,f)=>n+f.length,0)>20000)return 'Native UV refinement is limited to 20,000 face corners.';
    if(settings?.subd||Object.values(settings?.mirror||{}).some(Boolean))
      return 'Turn off Mirror and Subdivision before refining this UV object.';
    if(hasPaint(object)&&(!validPaint(object)||object.glbPassthrough.uvCorners.some(f=>f.some(c=>c.some(v=>v<0||v>1)))))
      return 'Whole-mesh refinement needs supported native paint in the 0–1 UV tile.';
  }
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
  if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh,{settings}))return mesh;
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
    if(!hasMeshRefinement(settings)||meshRefinementBlock(object,mesh,{settings})){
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
