import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {createBoxUV,autoUnwrapTargetError,commitAutoUnwrapUV} from '../src/imported-uv-edit.js';
import {buildNomadProject,readNomadProject,nativeMaterialMaps} from '../src/nomad-export-core.js';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
import {validateNomadResource} from '../src/nomad-material-resource.js';
import {prepareAutoUnwrapMesh,runAutoUnwrap} from '../src/auto-unwrap-core.js';
import * as backend from '../src/uv-vendor/watlas.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const wasm=Buffer.from(fs.readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8'),'base64');
await backend.Initialize({wasmBinary:wasm});
function plainNomad(){
 const mesh=EditableMesh.cube(),object={mesh,settings:{}};
 assert(createBoxUV(object,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>true}).ok);
 const original=readNomadProject(buildNomadProject([object],template,{topologySignature:signature}).bytes);
 const json=structuredClone(original.json),material={material_type:'opaque',factorColor:[.3,.6,.8],opacity:1,roughness:.4,metalness:.2,textures:{}};
 json.materials=[material];json.meshes[0].material=0;
 const encoded=new TextEncoder().encode(JSON.stringify(json)),out=new Uint8Array(72+encoded.length+original.bin.length),view=new DataView(out.buffer);
 out.set(new TextEncoder().encode('Nomad Sculpt'));view.setUint32(12,7,true);
 for(const [at,value]of [[16,out.length],[24,72],[32,encoded.length],[40,72+encoded.length],[48,original.bin.length]])view.setBigUint64(at,BigInt(value),true);
 out.set(encoded,72);out.set(original.bin,72+encoded.length);
 return parseNomadMeshes(out).meshes[0];
}

test('1289 native NOM texture-free material survives Auto Unwrap, scene history, Save/Open and NOM export',async()=>{
 const entry=plainNomad(),object={id:1,name:'NOM',kind:'editable',settings:{},...entry},mesh=object.mesh,before=structuredClone(object.glbPassthrough),geometry=JSON.stringify(mesh);
 assert.equal(before.source,'nomad');assert.equal(validateNomadResource(before),before);
 assert.equal(autoUnwrapTargetError(object,mesh,signature),null);
 const result=await runAutoUnwrap(prepareAutoUnwrapMesh(mesh,glbOwnerRuntime().c),backend);
 let checkpoints=0,savedBefore;
 const history={capture:()=>{savedBefore=structuredClone(object.glbPassthrough);return {savedBefore};},checkpointSnapshot:()=>{checkpoints++;return true;}};
 assert(commitAutoUnwrapUV(object,mesh,signature,history,result).ok);
 assert.equal(checkpoints,1);assert.equal(object.glbPassthrough.source,'nomad');assert.equal(validateNomadResource(object.glbPassthrough),object.glbPassthrough);
 assert.deepEqual(object.glbPassthrough.nomadMaterial,before.nomadMaterial);assert.deepEqual(object.glbPassthrough.images,before.images);
 assert.deepEqual(object.glbPassthrough.uvCorners,result.uvCorners);assert.equal(JSON.stringify(mesh),geometry);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(reopened.glbPassthrough.uvCorners,result.uvCorners);
 const exported=buildNomadProject([reopened],template,{topologySignature:signature});
 assert.equal(exported.uvObjects,1);assert.equal(nativeMaterialMaps(reopened.glbPassthrough)?.nativeMaterial?.factorColor[0],.3);
 object.glbPassthrough=savedBefore;assert.deepEqual(object.glbPassthrough,before);
});

test('1289 mapped or invalid NOM resources refuse without history or mutation',()=>{
 for(const mutate of [p=>p.nomadMaterial.textures.color={index:0},p=>p.images.push({definition:{type:'image/png'},data:new Uint8Array([1])}),p=>p.uvTopologySignature='stale',p=>p.nomadMaterial=[]]){
  const entry=plainNomad(),object={id:1,kind:'editable',settings:{},...entry},payload=object.glbPassthrough;mutate(payload);
  const before=JSON.stringify(payload);let captures=0;
  assert(autoUnwrapTargetError(object,object.mesh,signature));
  assert.equal(commitAutoUnwrapUV(object,object.mesh,signature,{capture:()=>{captures++;return{};},checkpointSnapshot:()=>true},{uvCorners:payload.uvCorners}).ok,false);
  assert.equal(captures,0);assert.equal(JSON.stringify(payload),before);
 }
});
