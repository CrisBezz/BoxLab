import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import * as backend from '../src/uv-vendor/watlas.js';
import {prepareAutoUnwrapMesh,runAutoUnwrap,validateAutoUnwrapResult} from '../src/auto-unwrap-core.js';
import {defaultMaterialDraft,prepareMaterialSlot,buildMaterialSlotsPayload,materialSlotsError} from '../src/uv-material-slots.js';
import {encodeNomadHeight16PNG} from '../src/nomad-scalar-png.js';
import {canRebindAuthoredMaterialUV,commitAuthoredMaterialUVRebind,embeddedMigrationError,commitEmbeddedAutoUV} from '../src/uv-embedded-migration.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

await backend.Initialize({wasmBinary:Buffer.from(fs.readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8'),'base64')});
const owner=glbOwnerRuntime().c;
async function fixture(){
 const mesh=EditableMesh.cube(),layout=await runAutoUnwrap(prepareAutoUnwrapMesh(mesh,owner),backend);
 const draft=await defaultMaterialDraft();
 const height=await encodeNomadHeight16PNG(Uint16Array.from({length:256},(_,i)=>i*257),16,16);
 draft.maps.displacement=await prepareMaterialSlot('displacement',height,'Synthetic height.png');
 draft.placement={repeat:2.25,rotation:.25,u:.1,v:-.1};
 const {payload,reason}=buildMaterialSlotsPayload({version:1,source:'boxlab',uvTopologySignature:owner.topologySignature(mesh),uvCorners:layout.uvCorners},draft);
 assert(payload,reason);
 // Model the reported failure class, not the user's exact geometry/assets.
 mesh.extrudeFace(0,.2);assert.notEqual(payload.uvTopologySignature,owner.topologySignature(mesh));
 const object={id:1,name:'Generated rebind fixture',kind:'editable',visible:true,mesh,settings:{},glbPassthrough:payload};
 return {object,mesh,payload};
}
test('Stale authored material rebind keeps exact original shared maps, height, placement and mesh; ordinary migration still refuses',async()=>{
 const {object,mesh,payload}=await fixture(),before=JSON.stringify(mesh),input=prepareAutoUnwrapMesh(mesh,owner),layout=await runAutoUnwrap(input,backend);
 assert(canRebindAuthoredMaterialUV(object,mesh,owner.topologySignature));
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 let history=0,snapshot;const h={capture:()=>{snapshot=object.glbPassthrough;return{};},checkpointSnapshot:()=>{history++;return true;}};
 assert.equal((await commitEmbeddedAutoUV(object,mesh,owner,h,layout,input)).ok,false);
 assert.equal(history,0);
 assert.equal(commitAuthoredMaterialUVRebind(object,mesh,owner,h,layout,input).ok,true);
 assert.equal(history,1);assert.equal(snapshot,payload);
 assert.equal(object.glbPassthrough.nomadMaterial,payload.nomadMaterial);assert.equal(object.glbPassthrough.images,payload.images);
 assert.equal(object.glbPassthrough.uvTopologySignature,owner.topologySignature(mesh));assert(validateAutoUnwrapResult(input,object.glbPassthrough));
 assert.equal(materialSlotsError(object,mesh,owner.topologySignature),null);
 assert.equal(JSON.stringify(mesh),before);
 const saved=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...a)=>new EditableMesh(...a)).objects[0];assert.deepEqual(saved.glbPassthrough,object.glbPassthrough);
 object.glbPassthrough=snapshot;assert.equal(object.glbPassthrough,payload);
});
test('Stale arbitrary imports, any authored paint, modifiers, invalid UVs and canceled material rebind remain protected',async()=>{
 const {object,mesh,payload}=await fixture(),input=prepareAutoUnwrapMesh(mesh,owner),layout=await runAutoUnwrap(input,backend);
 let history=0;const h={capture:()=>{history++;return{};},checkpointSnapshot:()=>true};
 for(const patch of [
  {colourPaint:{}},{vertexPaint:{}},{normalPaint:{}},{locked:true},{kind:'reference'},{sourceId:2},{settings:{subd:true}},
  {glbPassthrough:{...payload,nomadMaterial:{...payload.nomadMaterial,name:'Foreign material'}}},
  {glbPassthrough:{...payload,nomadMaterial:{...payload.nomadMaterial,unrecognized:true}}},
 ]){const target={...object,...patch};assert(!canRebindAuthoredMaterialUV(target,mesh,owner.topologySignature));assert(embeddedMigrationError(target,mesh,owner.topologySignature));assert.equal(commitAuthoredMaterialUVRebind(target,mesh,owner,h,layout,input).ok,false);}
 assert.equal(commitAuthoredMaterialUVRebind(object,mesh,owner,h,layout,input,()=>false).ok,false);
 assert.equal(commitAuthoredMaterialUVRebind(object,mesh,owner,h,{uvCorners:mesh.faces.map(f=>f.map(()=>[0,0]))},input).ok,false);
 const after=mesh.vertices[0].x+.02;mesh.vertices[0].x=after;assert.equal(commitAuthoredMaterialUVRebind(object,mesh,owner,h,layout,input).ok,false);
 assert.equal(history,0);assert.equal(object.glbPassthrough,payload);
});

test('Stale zone, baked paint and vertex atlas maps (including placed versions) cannot be silently rebound',async()=>{
 const {object,mesh,payload}=await fixture(),input=prepareAutoUnwrapMesh(mesh,owner),layout=await runAutoUnwrap(input,backend);
 let history=0;const h={capture:()=>{history++;return{};},checkpointSnapshot:()=>true};
 for(const name of ['Zone atlas color.png','Baked base colour.png','Vertex colour.png','Placed Placed Zone atlas color.png']){
  const target={...object,glbPassthrough:{...payload,nomadMaterial:{...payload.nomadMaterial,textures:{...payload.nomadMaterial.textures,color:{...payload.nomadMaterial.textures.color,name}}}}};
  assert(!canRebindAuthoredMaterialUV(target,mesh,owner.topologySignature));
  assert.match(embeddedMigrationError(target,mesh,owner.topologySignature),/Baked material pixels depend on the previous UVs/);
  assert.equal(commitAuthoredMaterialUVRebind(target,mesh,owner,h,layout,input).ok,false);
 }
 assert.equal(history,0);assert.equal(object.glbPassthrough,payload);
});
