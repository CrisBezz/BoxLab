import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {planModifierUVReset,clearModifierUVsAndPaint,hasModifierUVResetData} from '../src/modifier-uv-reset.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';

const setup=source=>{
 const mesh=EditableMesh.cube(),native=createNativeUVCandidate(mesh,'box');
 const material={material_type:'opaque',factorColor:[.3,.6,.8],opacity:1,roughness:.4,metalness:.2,textures:{}};
 const payload=source==='boxlab'?native:source==='nomad'?{...native,source,nomadMaterial:material,images:[]}:{...native,source,materialIndices:[0],materials:[{name:'Teal',pbrMetallicRoughness:{baseColorFactor:[.3,.6,.8,1]}}],images:[],textures:[],samplers:[],originalTopology:{attributes:[{POSITION:0,NORMAL:1,TEXCOORD_0:2}],targets:[null]}};
 const object={kind:'editable',settings:{mirror:{x:true},subd:false},glbPassthrough:payload};return {mesh,object,payload};
};
test('1348 native removal stays available before turning on a modifier, with a single original checkpoint',()=>{
 const {mesh,object}=setup('boxlab');object.settings.mirror.x=false;object.colourPaint={};
 let n=0;
 assert(hasModifierUVResetData(object,mesh));assert(planModifierUVReset(object,mesh,signature).ok);
 assert(clearModifierUVsAndPaint(object,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>++n}).ok);
 assert.equal(n,1);assert(!object.colourPaint);assert(!object.glbPassthrough);
 assert(!hasModifierUVResetData(object,mesh));
});
test('1348 GLB and NOM remove UVs separately, keeping material factors for Mirror and SubD',()=>{
 for(const source of ['glb','nomad']){
  const {mesh,object,payload}=setup(source),json=JSON.stringify(payload);let n=0;
  assert(planModifierUVReset(object,mesh,signature).ok);assert.equal(JSON.stringify(payload),json);
  assert(clearModifierUVsAndPaint(object,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>++n}).ok);
  assert.equal(n,1);assert.equal(JSON.stringify(payload),json);
  assert(object.glbPassthrough.uvCorners.every(v=>v===null));
  if(source==='glb')assert.deepEqual(object.glbPassthrough.originalTopology.attributes,[{POSITION:0,NORMAL:1}]);
  for(const result of [mirrorBaseForUV(object,mesh,signature),subdBaseForUV({...object,settings:{subd:true,subdLevel:1}},mesh,signature)]){
   assert(result.ok,result.reason);
   assert.deepEqual(result.payload.materials,payload.materials);assert.deepEqual(result.payload.nomadMaterial,payload.nomadMaterial);
  }
 }
});
test('1348 textured imports, other attributes, stale bindings and checkpoint refusal leave everything untouched',()=>{
 for(const change of [{images:[{}]},{materialIndices:[0,1]},{vertexColorCorners:[[1,1,1]]},{uvTopologySignature:'stale'}]){
  const {mesh,object,payload}=setup('glb');Object.assign(payload,change);let n=0;
  const before=JSON.stringify(object);
  assert(hasModifierUVResetData(object,mesh));
  assert(!clearModifierUVsAndPaint(object,mesh,signature,{capture:()=>++n,checkpointSnapshot:()=>true}).ok);
  assert.equal(n,0);assert.equal(JSON.stringify(object),before);
 }
 const {mesh,object,payload}=setup('glb');
 assert(!clearModifierUVsAndPaint(object,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>false}).ok);
 assert.equal(object.glbPassthrough,payload);
});
