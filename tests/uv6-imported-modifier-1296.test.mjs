import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {createNativeUVCandidate,autoUnwrapTargetError,commitAutoUnwrapUV} from '../src/imported-uv-edit.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {subdivide} from '../src/subdivision.js';
import {applyMirror} from '../src/mirror.js';
import {importedModifierUVError} from '../src/uv-imported-modifier-payload.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {prepareAutoUnwrapMesh,runAutoUnwrap} from '../src/auto-unwrap-core.js';
import * as backend from '../src/uv-vendor/watlas.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,nativeMaterialMaps} from '../src/nomad-export-core.js';

const wasm=Buffer.from(fs.readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8'),'base64');
await backend.Initialize({wasmBinary:wasm});

test('1296 plain imported GLB material survives explicit Mirror preparation, unwrap, Save/Open and export',async()=>{
 const runtime=glbOwnerRuntime(),mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]),source={id:1,name:'Panel',mesh,settings:{},glbPassthrough:createNativeUVCandidate(mesh,'box')};
 await runtime.import((await runtime.build([source])).buffer);
 const entry=runtime.added[0],object={...entry,id:2,kind:'editable',settings:{mirror:{x:true},subd:false}};
 object.mesh.vertices.forEach(v=>v.x+=2);
 object.glbPassthrough.uvTopologySignature=signature(object.mesh);
 const before=structuredClone(object.glbPassthrough),priorGeometry=JSON.stringify(object.mesh);
 const staged=mirrorBaseForUV(object,object.mesh,signature);
 assert.equal(staged.ok,true,staged.reason);assert.equal(JSON.stringify(object.mesh),priorGeometry);
 assert.equal(JSON.stringify(object.glbPassthrough),JSON.stringify(before));
 object.mesh=staged.mesh;object.glbPassthrough=staged.payload;object.settings.mirror={};
 assert.equal(autoUnwrapTargetError(object,object.mesh,signature),null);
 const layout=await runAutoUnwrap(prepareAutoUnwrapMesh(object.mesh,runtime.c),backend);
 let checkpoints=0;assert(commitAutoUnwrapUV(object,object.mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>{checkpoints++;return true;}},layout).ok);
 assert.equal(checkpoints,1);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.equal(reopened.glbPassthrough.source,'glb');assert.deepEqual(reopened.glbPassthrough.materials,before.materials);
 const exported=await runtime.build([reopened]);assert(exported.verification.pass);
 assert.deepEqual(decodeGLB(exported.buffer).json.materials[0],before.materials[0]);
});

test('1296 native NOM factors survive explicit SubD preparation without image resources',()=>{
 const mesh=EditableMesh.cube(),material={material_type:'opaque',factorColor:[.3,.6,.8],opacity:1,roughness:.4,metalness:.2,textures:{}};
 const object={id:1,name:'NOM',kind:'editable',mesh,settings:{subd:true,subdLevel:1,mirror:{}},glbPassthrough:{version:1,source:'nomad',uvTopologySignature:signature(mesh),uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]]),nomadMaterial:material,images:[]}};
 const before=JSON.stringify(object.glbPassthrough),staged=subdBaseForUV(object,mesh,signature);
 assert.equal(staged.ok,true,staged.reason);assert.equal(JSON.stringify(object.glbPassthrough),before);
 object.mesh=staged.mesh;object.glbPassthrough=staged.payload;object.settings.subd=false;
 assert.equal(autoUnwrapTargetError(object,object.mesh,signature),null);
 assert.deepEqual(nativeMaterialMaps(object.glbPassthrough)?.nativeMaterial?.factorColor,[.3,.6,.8]);
 const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 const exported=buildNomadProject([object],template,{topologySignature:signature});assert(exported.bytes.length>0);
});

test('1296 combined SubD and three Mirror axes match the display evaluator within the budget',()=>{
 const mesh=EditableMesh.cube();mesh.vertices.forEach(v=>{v.x+=2;v.y+=3;v.z+=4;});
 const object={settings:{subd:true,subdLevel:1,mirror:{x:true,y:true,z:true}}};
 const expected=applyMirror(subdivide(mesh,1),object.settings.mirror),result=subdBaseForUV(object,mesh);
 assert.equal(result.ok,true,result.reason);assert.deepEqual(result.mesh.faces,expected.faces);
 assert.deepEqual(result.mesh.vertices.map(v=>v.toArray()),expected.vertices.map(v=>v.toArray()));
});

test('1296 imported maps, multiple GLB materials, colours, morphs and stale UVs refuse before evaluation',()=>{
 const mesh=EditableMesh.cube(),base={settings:{mirror:{x:true}},glbPassthrough:{version:1,source:'glb',uvTopologySignature:signature(mesh),uvCorners:mesh.faces.map(()=>null),materials:[{}],materialIndices:[0],images:[],textures:[],samplers:[]}};
 for(const change of [{images:[{}]},{materialIndices:[0,1],materials:[{},{}]},{vertexColorCorners:[[[1,1,1,1]]]},{morphTargets:[{}]},{uvTopologySignature:'stale'}]){
  const object={...base,glbPassthrough:{...base.glbPassthrough,...change}};
  const before=JSON.stringify(object);
  assert(importedModifierUVError(object,mesh,signature));assert.equal(mirrorBaseForUV(object,mesh,signature).ok,false);
  assert.equal(JSON.stringify(object),before);
 }
});
