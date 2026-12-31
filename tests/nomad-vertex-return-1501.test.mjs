import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {newVertexPaint,validateVertexPaint,vertexPaintDefaults,vertexPaintDraft} from '../src/vertex-paint-core.js';
import {buildNomadProject} from '../src/nomad-export-core.js';
import {parseNomadMeshes,readNomadImport} from '../src/nomad-import-core.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {pbrPaintDraft} from '../src/pbr-paint-layers.js';
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const make=()=>{const mesh=EditableMesh.cube();mesh.faceGroups=mesh.faces.map(()=>'Main');mesh.vertices.forEach(v=>v.add(new THREE.Vector3(3,2,1)));const vertexPaint=newVertexPaint(mesh,Array.from({length:mesh.vertices.length*3},(_,i)=>i*9%256));vertexPaint.roughness=mesh.vertices.map((_,i)=>i*30);vertexPaint.metalness=mesh.vertices.map((_,i)=>255-i*28);return{mesh,vertexPaint,locked:true,kind:'editable',settings:{},name:'Painted Cube',id:1};};
const build=o=>buildNomadProject([o],template,{topologySignature:meshTopologySignature}).bytes;
const scene=o=>encodeBoxlabScene({objects:[o],activeId:1,selected:[1],groups:{names:[],collapsed:[]}});
test('1501 actual NOM base vertex RGBM, roughness and metalness return exactly with default material and original UV bytes',()=>{
 const original=make(),bytes=build(original),read=readNomadImport(bytes),source=read.json.meshes[0];
 const returned=parseNomadMeshes(bytes),o=returned.meshes[0];assert.deepEqual(o.vertexPaint,original.vertexPaint);
 assert(returned.warnings.some(w=>w.includes('Native vertex material retained')));assert(!returned.warnings.some(w=>w.includes('materials on vertices')));
 assert.deepEqual(o.cornerUVs,original.mesh.faces.map(f=>f.map(()=>[0,0])),'no-atlas sentinel retained for NOM handoff');
 const locked={...o,id:1,settings:{},kind:'editable',locked:true};assert.deepEqual(validateVertexPaint(locked),original.vertexPaint);
 const decoded=decodeBoxlabScene(scene(locked),(...args)=>new EditableMesh(...args)).objects[0];assert.deepEqual(decoded.vertexPaint,original.vertexPaint);
 const re=readNomadImport(build(decoded));for(const key of ['colors','roughness','metalness']){let a=read.array(source,key,key==='colors'?'u8rgbm':'u8'),b=re.array(re.json.meshes[0],key,key==='colors'?'u8rgbm':'u8');assert.equal(a.count,b.count);for(let i=0;i<a.count;i++)for(let j=0;j<a.components;j++)assert.equal(a.get(i,j),b.get(i,j));}
 const unsupported=bytes.slice(),header=new DataView(unsupported.buffer,unsupported.byteOffset,unsupported.byteLength),offset=Number(header.getBigUint64(40,true));unsupported[offset+source.colors.offset+3]=128;
 const declined=parseNomadMeshes(unsupported);assert(!declined.meshes[0].vertexPaint);assert(declined.warnings.some(w=>w.includes('not imported')));
 const ref=parseNomadMeshes(bytes,{vertexMaterials:false});assert(!ref.meshes[0].vertexPaint);
});
test('1501 RGB-only return keeps exact colour, imports the known Nomad roughness default independently',()=>{
 const original=make();delete original.vertexPaint.roughness;delete original.vertexPaint.metalness;
 const returned=parseNomadMeshes(build(original)).meshes[0];assert.deepEqual(returned.vertexPaint,original.vertexPaint);
 assert.equal(vertexPaintDefaults(returned).roughness,64);const draft=vertexPaintDraft(returned.mesh,returned.vertexPaint,'metalness',returned);assert(draft.roughness.every(v=>v===64));assert(draft.metalness.every(v=>v===0));
});
test('1501 exact authored PBR returned from NOM can reopen with deduplicated image offsets and assembly fit; foreign maps still refuse',async()=>{
 const mesh=EditableMesh.cube(),uvCorners=mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]]),draft=await defaultMaterialDraft();draft.maps.emissive=draft.maps.color;
 const payload=buildMaterialSlotsPayload({uvTopologySignature:meshTopologySignature(mesh),uvCorners},draft).payload;
 const o=parseNomadMeshes(build({mesh,glbPassthrough:payload,settings:{},name:'sample'})).meshes[0],p=o.glbPassthrough;
 assert.equal(p.images.length,1,'native file shares duplicate encoded image bytes');p.nomadImportFit={scale:.5,center:[3,2,1]};
 const recovered=existingMaterialDraft(p);assert(recovered);assert(pbrPaintDraft(p));assert.equal(recovered.maps.color.data,recovered.maps.emissive.data);
 const edit=buildMaterialSlotsPayload(p,{...recovered,values:{...recovered.values,roughness:.82}}).payload;assert.deepEqual(edit.nomadImportFit,p.nomadImportFit);assert.equal(edit.nomadMaterial.roughness,.82);
 const m=structuredClone(p);m.nomadMaterial.textures.color.scale=[2,1];assert.equal(existingMaterialDraft(m),null);
 const m2=structuredClone(p);m2.images[0].definition.unknown='source data';assert.equal(existingMaterialDraft(m2),null);
});
