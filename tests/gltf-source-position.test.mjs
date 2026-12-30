import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {EditableMesh} from '../src/mesh.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
globalThis.ProgressEvent??=class ProgressEvent{};
const original=JSON.parse(fs.readFileSync(new URL('./fixtures/twin-pads-1369.gltf',import.meta.url),'utf8'));
const near=(a,b)=>assert(Math.abs(a-b)<3e-6,`${a} != ${b}`);
const bounds=meshes=>new THREE.Box3().setFromPoints(meshes.flatMap(m=>m.mesh.vertices));
const verifyBounds=(a,b)=>a.min.toArray().concat(a.max.toArray()).forEach((n,i)=>near(n,b.min.toArray().concat(b.max.toArray())[i]));
function fixture(position=[4,2,-3]){const f=structuredClone(original);const previous=f.scenes[0].nodes;
 f.nodes.push({name:'Assembly root',translation:position,rotation:[0,Math.sin(Math.PI/8),0,Math.cos(Math.PI/8)],children:previous});f.scenes[0].nodes=[f.nodes.length-1];return JSON.stringify(f);}
async function prepare({position=true,reference=false,split=false,scale=true,offset=[4,2,-3],format='GLTF'}={}){
 const runtime=glbOwnerRuntime(),json=fixture(offset),gltf=await new GLTFLoader().parseAsync(json,'');
 gltf.scene.updateMatrixWorld(true);const expected=new THREE.Box3().setFromObject(gltf.scene,true);
 const entries=runtime.c.importedMeshes(gltf.scene,{splitByGroups:split,associations:gltf.parser.associations,sourceJSON:gltf.parser.json});
 const payload=runtime.c.parseGLBPassthrough(null,gltf.parser.json);
 if(payload&&!split)entries.forEach(e=>{e.glbPassthrough=payload.objects[e.sourceMeshIndex];});
 const add=()=>runtime.c.addImported(entries,'Assembly',{format,keepSourceScale:scale,keepSourcePosition:position,kind:reference?'reference':'editable',reconstructQuads:true});
 return {runtime,expected,add};
}
test('source position restores shared nested GLTF world transform, keeps geometry and export frame',async()=>{
 const {runtime,expected,add}=await prepare();add();assert.equal(runtime.added.length,2);verifyBounds(bounds(runtime.added),expected);
 const saved=runtime.added.map((o,i)=>({...o,id:i+1,visible:true,kind:'editable',locked:false}));
 for(const o of saved)assert.equal(JSON.stringify(o.glbPassthrough.boxlabImportFit),JSON.stringify({scale:1,center:[0,0,0]}));
 const data=encodeBoxlabScene({objects:saved,activeId:2,selected:[2],multi:false,groups:{names:[],collapsed:[]}});
 const decoded=decodeBoxlabScene(JSON.parse(JSON.stringify(data)),(...args)=>new EditableMesh(...args));verifyBounds(bounds(decoded.objects),expected);
 const exported=await runtime.build(decoded.objects);verifyBounds(new THREE.Box3().setFromObject(await runtime.decode(exported.buffer),true),expected);
 const template=fs.readFileSync(new URL('./fixtures/nomad-layer-notice-1400.nom',import.meta.url));
 const nom=buildNomadProject(decoded.objects,template,{topologySignature:runtime.c.topologySignature});
 const native=readNomadProject(nom.buffer??nom.bytes??nom),all=[];
 for(const mesh of native.json.meshes){const {offset,count}=mesh.vertices,dv=new DataView(native.bin.buffer,native.bin.byteOffset,native.bin.byteLength);for(let i=0;i<count;i++)all.push(new THREE.Vector3(...[0,1,2].map(k=>dv.getFloat32(offset+12*i+4*k,true))));}
 verifyBounds(new THREE.Box3().setFromPoints(all),expected);
 assert.match(runtime.status(),/scale and position kept/);
});
test('reference and split paths keep one source position; legacy keep and fit remain centred',async()=>{
 for(const options of [{reference:true},{split:true}]){const {runtime,expected,add}=await prepare(options);add();verifyBounds(bounds(runtime.added),expected);}
 for(const options of [{position:false},{scale:false},{format:'OBJ'}]){const {runtime,add}=await prepare(options);add();near(bounds(runtime.added).getCenter(new THREE.Vector3()).length(),0);}
});
test('source position offset guard refuses entire assembly, normal Keep scale remains available',async()=>{
 const a=await prepare({offset:[101,0,0]});assert.throws(a.add,/within ±100 m/);assert.deepEqual(a.runtime.added,[]);
 const b=await prepare({offset:[101,0,0],position:false});b.add();near(bounds(b.runtime.added).getCenter(new THREE.Vector3()).length(),0);
});
test('source placement refuses Float32 edge collapse, but same reference centres safely',()=>{
 function prepareTiny(){const runtime=glbOwnerRuntime();const tiny=new EditableMesh([[90,0,0],[90.0000001,0,0],[90,.1,0]],[[0,1,2]]);return {runtime,entries:[{name:'precision triangle',mesh:tiny}]};}
 const a=prepareTiny();
 assert.throws(()=>a.runtime.c.addImported(a.entries,'Tiny',{format:'GLTF',kind:'reference',keepSourceScale:true,keepSourcePosition:true}),/lose edge precision/);
 assert.equal(a.runtime.added.length,0);
 const b=prepareTiny();b.runtime.c.addImported(b.entries,'Tiny',{format:'GLTF',kind:'reference',keepSourceScale:true});
 assert.equal(b.runtime.added.length,1);near(bounds(b.runtime.added).getCenter(new THREE.Vector3()).length(),0);
});
