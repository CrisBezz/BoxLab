import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {autoUnwrapTargetError,commitAutoUnwrapUV} from '../src/imported-uv-edit.js';
import {prepareAutoUnwrapMesh,runAutoUnwrap} from '../src/auto-unwrap-core.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {validateNomadResource} from '../src/nomad-material-resource.js';
import * as backend from '../src/uv-vendor/watlas.js';

const wasm=Buffer.from(fs.readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8'),'base64');
await backend.Initialize({wasmBinary:wasm});
const quad=()=>new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]);

test('1290 real UV-less GLB import unwraps without changing geometry or plain material; Undo and export restore',async()=>{
 const runtime=glbOwnerRuntime(),mesh=quad(),built=await runtime.build([{id:1,name:'No UV',mesh,settings:{}}]);
 assert(built.verification.pass);await runtime.import(built.buffer);
 const object={...runtime.added[0],id:2,kind:'editable'},source=structuredClone(object.glbPassthrough),geometry=JSON.stringify(object.mesh);
 assert.equal(source.source,'glb');assert.equal(inspectImportedUV(object.mesh,source,signature).state,'absent');
 assert.equal(autoUnwrapTargetError(object,object.mesh,signature),null);
 const result=await runAutoUnwrap(prepareAutoUnwrapMesh(object.mesh,runtime.c),backend);
 let snapshot,checkpoints=0;const history={capture:()=>{snapshot=structuredClone(object.glbPassthrough);return {snapshot};},checkpointSnapshot:()=>{checkpoints++;return true;}};
 assert.equal(JSON.stringify(object.glbPassthrough),JSON.stringify(source));
 assert(commitAutoUnwrapUV(object,object.mesh,signature,history,result).ok);
 assert.equal(checkpoints,1);assert.equal(object.glbPassthrough.source,'glb');assert.equal(JSON.stringify(object.glbPassthrough.materials),JSON.stringify(source.materials));
 assert.equal(inspectImportedUV(object.mesh,object.glbPassthrough,signature).state,'ready');assert.equal(JSON.stringify(object.mesh),geometry);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 const exported=await runtime.build([reopened]);assert(exported.verification.pass);assert.equal(exported.uvRestoredCount,1);
 object.glbPassthrough=snapshot;assert.equal(inspectImportedUV(object.mesh,object.glbPassthrough,signature).state,'absent');
});

test('1290 UV-less native NOM material can gain UVs; partial, stale and mapped payloads remain untouched',()=>{
 const mesh=quad(),uvCorners=[null],object={mesh,settings:{},glbPassthrough:{version:1,source:'nomad',uvTopologySignature:signature(mesh),uvCorners,nomadMaterial:{material_type:'opaque',factorColor:[.3,.6,.8],textures:{}},images:[]}};
 assert.equal(validateNomadResource(object.glbPassthrough),object.glbPassthrough);
 assert.equal(autoUnwrapTargetError(object,mesh,signature),null);
 let checkpoints=0;const history={capture:()=>({before:object.glbPassthrough}),checkpointSnapshot:()=>{checkpoints++;return true;}};
 assert(commitAutoUnwrapUV(object,mesh,signature,history,{uvCorners:[[[0,0],[1,0],[1,1],[0,1]]]}).ok);
 assert.equal(checkpoints,1);assert.equal(object.glbPassthrough.source,'nomad');assert.equal(validateNomadResource(object.glbPassthrough),object.glbPassthrough);
 for(const patch of [{uvTopologySignature:'stale',uvCorners:[null]},{uvCorners:[[[0,0]]]},{uvCorners:[null,[[0,0]]]},{images:[{definition:{type:'image/png'},data:new Uint8Array([1])}]}]){
  const target={...object,glbPassthrough:{...object.glbPassthrough,...patch}},before=JSON.stringify(target.glbPassthrough);
  assert(autoUnwrapTargetError(target,mesh,signature));assert.equal(JSON.stringify(target.glbPassthrough),before);
 }
});
