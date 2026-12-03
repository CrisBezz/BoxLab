import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {createNativeUVCandidate,autoUnwrapTargetError,commitAutoUnwrapUV} from '../src/imported-uv-edit.js';
import {prepareAutoUnwrapMesh,runAutoUnwrap} from '../src/auto-unwrap-core.js';
import * as backend from '../src/uv-vendor/watlas.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

const wasm=Buffer.from(fs.readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8'),'base64');
await backend.Initialize({wasmBinary:wasm});

test('1286 real GLB import unwrap retains untextured material provenance, Undo and Save/Open',async()=>{
 const runtime=glbOwnerRuntime(),signature=runtime.c.topologySignature,mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]);
 const original={id:1,name:'Plain cube',mesh,settings:{},glbPassthrough:createNativeUVCandidate(mesh,'box')};
 const built=await runtime.build([original]);assert(built.verification.pass);
 await runtime.import(built.buffer);
 const entry=runtime.added[0],object={...entry,id:2,kind:'editable'};
 assert.equal(object.glbPassthrough.source,'glb');assert(object.glbPassthrough.materials.length);
 assert.equal(autoUnwrapTargetError(object,object.mesh,signature),null);
 const before=structuredClone(object.glbPassthrough),geometry=JSON.stringify(object.mesh);
 const result=await runAutoUnwrap(prepareAutoUnwrapMesh(object.mesh,runtime.c),backend);
 let checkpoints=0,prior;
 const history={capture:()=>{prior=structuredClone(object.glbPassthrough);return {prior};},checkpointSnapshot:()=>{checkpoints++;return true;}};
 assert.equal(JSON.stringify(object.glbPassthrough),JSON.stringify(before));
 assert(commitAutoUnwrapUV(object,object.mesh,signature,history,result).ok);
 assert.equal(checkpoints,1);assert.equal(object.glbPassthrough.source,'glb');
 assert.equal(JSON.stringify(object.glbPassthrough.materials),JSON.stringify(before.materials));
 assert.equal(JSON.stringify(object.glbPassthrough.vertexColorCorners),JSON.stringify(before.vertexColorCorners));
 assert.equal(object.glbPassthrough.tangentTopologySignature,null);
 assert.equal(JSON.stringify(object.mesh),geometry);
 const saved=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.equal(JSON.stringify(saved.glbPassthrough.uvCorners),JSON.stringify(result.uvCorners));
 const exported=await runtime.build([saved]);assert(exported.verification.pass);
 assert.equal(JSON.stringify(decodeGLB(exported.buffer).json.materials[0]),JSON.stringify(before.materials[0]));
 object.glbPassthrough=prior;assert.equal(JSON.stringify(object.glbPassthrough),JSON.stringify(before));
});

test('1286 actual imported GLB with texture references or authored tangents refuses unchanged',async()=>{
 const runtime=glbOwnerRuntime(),mesh=EditableMesh.cube(),source={id:1,name:'Cube',mesh,settings:{},glbPassthrough:createNativeUVCandidate(mesh,'box')};
 await runtime.import((await runtime.build([source])).buffer);
 const imported=runtime.added[0],signature=runtime.c.topologySignature;
 for(const patch of [{textures:[{source:0}]},{images:[{definition:{}}]},{materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}]},{tangentCorners:imported.mesh.faces.map(face=>face.map(()=>[1,0,0,1]))}]){
  const object={...imported,glbPassthrough:{...imported.glbPassthrough,...patch}},before=JSON.stringify(object.glbPassthrough);
  assert(autoUnwrapTargetError(object,object.mesh,signature));
  assert.equal(JSON.stringify(object.glbPassthrough),before);
 }
});
