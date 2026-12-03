import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {autoUnwrapTargetError,commitAutoUnwrapUV,createBoxUV} from '../src/imported-uv-edit.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';

const signature=()=> 'unchanged-topology';
const make=()=>{
 const mesh=EditableMesh.cube();
 const corners=mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]]);
 const object={mesh,settings:{},glbPassthrough:{version:1,source:'glb',uvTopologySignature:signature(mesh),uvCorners:corners}};
 return {mesh,object};
};

test('UV6 independent untextured imported GLB previews and commits via existing Auto Unwrap history owner',()=>{
 const {mesh,object}=make(),before=structuredClone(object.glbPassthrough),geometry=JSON.stringify(mesh);
 const candidate={uvCorners:mesh.faces.map(()=>[[.1,.1],[.9,.1],[.9,.9],[.1,.9]])};
 assert.equal(inspectImportedUV(mesh,before,signature).state,'ready');
 assert.equal(autoUnwrapTargetError(object,mesh,signature),null);
 assert.deepEqual(object.glbPassthrough,before);
 let captured,checkpoints=0;
 const history={capture:()=>{captured=structuredClone(object.glbPassthrough);return {previous:captured};},checkpointSnapshot:snapshot=>{assert.deepEqual(snapshot.previous,before);checkpoints++;return true;}};
 const result=commitAutoUnwrapUV(object,mesh,signature,history,candidate);
 assert.equal(result.ok,true);assert.equal(result.changed,true);assert.equal(checkpoints,1);
 assert.equal(object.glbPassthrough.source,'boxlab');assert.deepEqual(object.glbPassthrough.uvCorners,candidate.uvCorners);
 assert.deepEqual(captured,before);assert.equal(JSON.stringify(mesh),geometry);
 object.glbPassthrough=captured;assert.deepEqual(object.glbPassthrough,before);
 assert(autoUnwrapTargetError(object,mesh,signature)===null);
 assert(createBoxUV(object,mesh,signature,history).ok===false);
});

test('UV6 preserves unsafe imported payloads without any history or mesh change',()=>{
 for(const patch of [{materials:[{}]},{textures:[{}]},{sourceId:3},{settings:{mirror:{x:true}}},{colourPaint:{}},{glbPassthrough:{version:1,source:'glb',uvTopologySignature:'stale',uvCorners:[]}},{glbPassthrough:{version:1,source:'glb',uvTopologySignature:signature(),uvCorners:[null]}},{glbPassthrough:{version:1,source:'glb',uvTopologySignature:signature(),uvCorners:[],images:[{}]}}]){
  const {mesh,object}=make();Object.assign(object,patch);const before=JSON.stringify(object);let checkpoints=0;
  assert(autoUnwrapTargetError(object,mesh,signature),JSON.stringify(patch));
  assert.equal(commitAutoUnwrapUV(object,mesh,signature,{capture:()=>{checkpoints++;return{};},checkpointSnapshot:()=>true},{uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])}).ok,false);
  assert.equal(checkpoints,0);assert.equal(JSON.stringify(object),before);
 }
});
