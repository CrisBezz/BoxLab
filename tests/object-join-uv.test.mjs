import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {combineEditableMeshes} from '../src/object-join-core.js';
import {stageJoinedUV} from '../src/object-join-uv.js';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {meshTopologySignature as sig} from '../src/mesh-topology-signature.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {measureUVOverlap} from '../src/uv-overlap-metric.js';
function fixture(){
 const inputs=[EditableMesh.cube(1),EditableMesh.cube(2),EditableMesh.cube(1)];
 inputs.forEach((mesh,i)=>mesh.vertices.forEach(v=>v.x+=i*3));
 const objects=inputs.map(mesh=>({mesh,glbPassthrough:createNativeUVCandidate(mesh,'box')}));
 return {objects,inputs,joined:combineEditableMeshes(inputs)};
}
test('Join packs independent native chart sets while preserving face/corner order, relative chart geometry and original UVs',()=>{
 const {objects,inputs,joined}=fixture(),before=JSON.stringify(objects.map(o=>o.glbPassthrough));
 const result=stageJoinedUV(objects,inputs,joined,sig);assert.equal(result.ok,true,result.reason);
 const report=inspectImportedUV(joined,result.payload,sig);assert.equal(report.islandCount,18);assert.equal(report.outsideCorners,0);
 assert.deepEqual(measureUVOverlap(result.payload,report),{state:'ready',faces:0});
 const corners=objects.flatMap(o=>o.glbPassthrough.uvCorners);
 let commonScale;
 for(const [fi,face] of corners.entries())for(let i=1;i<face.length;i++){
  const a=face[0],b=face[i],c=result.payload.uvCorners[fi][0],d=result.payload.uvCorners[fi][i];
  const k=Math.hypot(d[0]-c[0],d[1]-c[1])/Math.hypot(b[0]-a[0],b[1]-a[1]);
  commonScale??=k;assert.ok(Math.abs(k-commonScale)<1e-10);
 }
 assert.equal(JSON.stringify(objects.map(o=>o.glbPassthrough)),before);
});
test('Join refuses partial, painted, stale and imported UV sources before committing',()=>{
 for(const change of [
  o=>o[0].colourPaint={},o=>o[0].vertexPaint={},
  o=>o[0].glbPassthrough.uvTopologySignature='stale',
  o=>o[0].glbPassthrough.uvCorners[0]=null,
  o=>o[0].glbPassthrough.source='glb',
  o=>o[0].settings={mirror:{x:true}},
  o=>o[0].sourceId=1
 ]){const {objects,inputs,joined}=fixture();change(objects);const before=JSON.stringify(objects);assert.equal(stageJoinedUV(objects,inputs,joined,sig).ok,false);assert.equal(JSON.stringify(objects),before);}
 const {objects,inputs,joined}=fixture();objects.forEach(o=>delete o.glbPassthrough);assert.deepEqual(stageJoinedUV(objects,inputs,joined,sig),{ok:true,payload:null});
});

test('1514 mixed native and unmapped geometry creates missing private charts, preserves old charts and requires no manual UV unwrap',()=>{
 const {objects,inputs,joined}=fixture();
 delete objects[0].glbPassthrough;
 const before=JSON.stringify(objects),result=stageJoinedUV(objects,inputs,joined,sig);
 assert.equal(result.ok,true,result.reason);assert.equal(result.generated,1);
 const report=inspectImportedUV(joined,result.payload,sig);
 assert.equal(report.mappedFaces,joined.faces.length);assert.equal(report.missingFaces,0);
 assert.deepEqual(measureUVOverlap(result.payload,report),{state:'ready',faces:0});assert.equal(JSON.stringify(objects),before);
});
test('1514 mixed unsafe atlas offers explicit geometry-only Join, never discards paint or imported resources',()=>{
 const {objects,inputs,joined}=fixture();
 delete objects[0].glbPassthrough;objects[1].glbPassthrough.uvTopologySignature='stale';
 const before=JSON.stringify(objects),result=stageJoinedUV(objects,inputs,joined,sig);
 assert.equal(result.ok,false);assert.equal(result.canJoinWithoutUV,true);
 assert.deepEqual(stageJoinedUV(objects,inputs,joined,sig,{withoutUV:true}),{ok:true,payload:null,clearedUV:true});
 assert.equal(JSON.stringify(objects),before);
 for(const field of ['vertexPaint','colourPaint','roughnessPaint','metalnessPaint','opacityPaint','normalPaint','materials','textures']){
  objects[0][field]={};assert.equal(stageJoinedUV(objects,inputs,joined,sig,{withoutUV:true}).ok,false);delete objects[0][field];
 }
 objects[1].glbPassthrough.source='glb';assert.equal(stageJoinedUV(objects,inputs,joined,sig,{withoutUV:true}).ok,false);
});
