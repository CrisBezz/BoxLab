// A Join stages native corner UVs privately and uses the existing chart Pack
// operation. No secondary UV store or live checkpoint is involved.
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {createFaceAtlasUV,packImportedUVIslands} from './imported-uv-edit.js?v=0.36.18.1502';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';

const keys=new Set(['version','source','uvTopologySignature','uvCorners']);
export function stageJoinedUV(objects,inputs,combined,signature,options={}){
 const refuse=reason=>({ok:false,reason});
 if(objects.some(o=>o.vertexPaint||o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint||o.normalPaint||o.paint||o.materials||o.textures||o.mesh?.uvs||o.mesh?.faceUVs||o.mesh?.uvLayers||o.mesh?.materialSlots))return refuse('Join cannot combine paint or imported material resources yet.');
 if(objects.every(o=>!o.glbPassthrough))return {ok:true,payload:null};
 // Validate every existing payload before considering an unmapped join. No
 // imported or painted resources may be thrown away by a geometry-only choice.
 if(objects.some(o=>o.glbPassthrough&&(o.glbPassthrough.version!==1||o.glbPassthrough.source!=='boxlab'||Object.keys(o.glbPassthrough).some(k=>!keys.has(k)))))return refuse('Join can retain plain native BoxLab UVs only; imported materials are protected.');
 const allowGeometryOnly=reason=>({ok:false,reason,canJoinWithoutUV:true});
 if(options.withoutUV===true)return {ok:true,payload:null,clearedUV:true};
 if(objects.some(o=>o.sourceId||o.settings?.subd||Object.values(o.settings?.mirror||{}).some(Boolean)))return allowGeometryOnly('Make UV meshes unique and bake live modifiers before preserving UVs.');
 if(typeof signature!=='function')return refuse('UV topology is not ready.');
 if(combined.faces.reduce((n,f)=>n+f.length,0)>20000)return allowGeometryOnly('UV Join supports up to 20,000 face corners.');
 const corners=[],expectedIslands=[];let islandOffset=0,generated=0;
 for(let i=0;i<objects.length;i++){
  const mesh=inputs[i];let payload=objects[i].glbPassthrough;
  if(!payload){
   if(!mesh.faces.length)continue;
   const candidate={};
   const projected=createFaceAtlasUV(candidate,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>true});
   if(!projected.ok)return allowGeometryOnly('Cannot atlas an unmapped selected mesh: '+projected.reason);
   payload=candidate.glbPassthrough;generated++;
  }
  const report=inspectImportedUV(mesh,payload,signature);
  if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length||report.nonManifoldEdges)return allowGeometryOnly('Join needs complete matching native UVs with unambiguous mesh edges.');
  for(const f of payload.uvCorners)corners.push(f.map(p=>[...p]));
  for(const id of report.faceIslands)expectedIslands.push(id+islandOffset);
  islandOffset+=report.islandCount;
 }
 const payload={version:1,source:'boxlab',uvTopologySignature:signature(combined),uvCorners:corners};
 const candidate={glbPassthrough:payload};
 // Use original Pack on an isolated object; the history sink has no scene effects.
 const packed=packImportedUVIslands(candidate,combined,signature,{capture:()=>({}),checkpointSnapshot:()=>true},{payload,island:null});
 if(!packed.ok)return allowGeometryOnly(packed.reason||'UV atlas could not be packed.');
 const final=candidate.glbPassthrough;
 // Verify at the exported Float32 precision as well as authored precision.
 for(const p of [final,{...final,uvCorners:final.uvCorners.map(f=>f.map(uv=>uv.map(Math.fround)))}]){
  const report=inspectImportedUV(combined,p,signature);
  if(report.state!=='ready'||report.mappedFaces!==combined.faces.length||report.outsideCorners||report.islandCount!==islandOffset||report.faceIslands.some((v,i)=>v!==expectedIslands[i]))return allowGeometryOnly('UV Join would change chart connectivity or exceed the atlas.');
  const overlap=measureUVOverlap(p,report);
  if(overlap?.state!=='ready'||overlap.faces)return allowGeometryOnly('UV Join cannot prove a non-overlapping atlas; inspect source UVs first.');
 }
 return {ok:true,payload:final,islandCount:islandOffset,generated};
}
