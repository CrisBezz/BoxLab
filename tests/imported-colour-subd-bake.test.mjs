import test from 'node:test';
import assert from 'node:assert/strict';
import {nomadTextureTransformFixture} from './helpers/nomad-texture-transform-fixture.mjs';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {subdivideWithCornerUVs} from '../src/subdivision.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';

const {objects,template}=await nomadTextureTransformFixture();
const opts={retainImportedColour:true};
const make=(settings={subd:true,subdLevel:1})=>({...objects[0],mesh:objects[0].mesh.clone(),glbPassthrough:structuredClone(objects[0].glbPassthrough),settings});
const json=o=>JSON.stringify(o);
test('NOM colour SubD preserves exact source pixels/material and native face UV lineage through project and NOM',async()=>{
 for(const settings of [{subd:true,subdLevel:1},{subd:true,subdLevel:2},{subd:true,subdLevel:1,subdFlat:true},{subd:true,subdLevel:1,subdFlat:true,subdAxes:[1,2,0]}]){
  const o=make(settings),p=o.glbPassthrough,before=json(o);
  const expected=subdivideWithCornerUVs(o.mesh,p.uvCorners,settings.subdLevel,!!settings.subdFlat,settings.subdAxes);
  const result=subdBaseForUV(o,o.mesh,signature,opts);assert(result.ok,result.reason);
  assert.deepEqual(result.mesh.vertices,expected.mesh.vertices);
  assert.deepEqual(result.mesh.faces,expected.mesh.faces);
  assert.deepEqual(result.payload.uvCorners,expected.cornerUVs);
  assert.equal(result.payload.images,p.images);assert.equal(result.payload.nomadMaterial,p.nomadMaterial);
  assert.equal(json(o),before);
  const baked={...o,mesh:result.mesh,glbPassthrough:result.payload,settings:{}};
  const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[baked]}),(...args)=>new EditableMesh(...args)).objects[0];
  assert.deepEqual(reopened.glbPassthrough,result.payload);
  const nom=readNomadProject(buildNomadProject([reopened],template,{topologySignature:signature}).bytes);
  const mi=nom.json.meshes[0].material,texture=nom.json.materials[mi].textures.color;
  const image=nom.json.images[texture.index];
  assert.deepEqual(new Uint8Array(nom.bin.subarray(image.offset,image.offset+image.length)),p.images[0].data);
  // Actual textured GLB export verified in browser regression.
 }
});
test('NOM texture Bake refuses other maps, transforms, stale/incomplete corners, Mirror and non-explicit Auto Unwrap route',()=>{
 for(const patch of [o=>o.glbPassthrough.nomadMaterial.textures.displacement={index:0},o=>o.glbPassthrough.nomadMaterial.textures.color.rotation=.1,o=>o.glbPassthrough.nomadMaterial.textures.color.projection='triplanar',o=>o.glbPassthrough.uvCorners[0]=null,o=>o.glbPassthrough.uvTopologySignature='stale',o=>o.settings.mirror={x:true},o=>o.colourPaint={},o=>o.glbPassthrough.nomadMaterial.use_color_opacity=1,o=>o.glbPassthrough.nomadMaterial.material_type='blending',o=>o.settings.subdLevel=5]){
  const o=make();patch(o);const before=json(o);assert.equal(subdBaseForUV(o,o.mesh,signature,opts).ok,false);assert.equal(json(o),before);
 }
 const o=make();assert.equal(subdBaseForUV(o,o.mesh,signature).ok,false);
 o.settings={mirror:{x:true}};assert.equal(mirrorBaseForUV(o,o.mesh,signature,opts).ok,false);
});

import {nomadMappedBakeFixture} from './helpers/nomad-mapped-bake-fixture.mjs';
test('NOM supported five-map SubD preserves exact source resources and UV lineage across smooth/keep-shape and native Save/Open/export',async()=>{
 const {object:original,template}=await nomadMappedBakeFixture();
 for(const settings of [{subd:true,subdLevel:1},{subd:true,subdLevel:2},{subd:true,subdLevel:1,subdFlat:true},{subd:true,subdLevel:1,subdFlat:true,subdAxes:[1,2,0]}]){
  const o={...original,settings},p=o.glbPassthrough,before=json(o);
  const expected=subdivideWithCornerUVs(o.mesh,p.uvCorners,settings.subdLevel,!!settings.subdFlat,settings.subdAxes);
  const result=subdBaseForUV(o,o.mesh,signature,opts);assert(result.ok,result.reason);
  assert.deepEqual(result.mesh.vertices,expected.mesh.vertices);assert.deepEqual(result.mesh.faces,expected.mesh.faces);assert.deepEqual(result.payload.uvCorners,expected.cornerUVs);
  assert.equal(result.payload.images,p.images);assert.equal(result.payload.nomadMaterial,p.nomadMaterial);assert.equal(json(o),before);
  const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[{...o,mesh:result.mesh,glbPassthrough:result.payload,settings:{}}]}),(...args)=>new EditableMesh(...args)).objects[0];
  assert.deepEqual(reopened.glbPassthrough,result.payload);
  const nom=readNomadProject(buildNomadProject([reopened],template,{topologySignature:signature}).bytes),m=nom.json.materials[nom.json.meshes[0].material];
  for(const slot of Object.keys(p.nomadMaterial.textures)){
   const image=nom.json.images[m.textures[slot].index];
   assert.deepEqual(new Uint8Array(nom.bin.subarray(image.offset,image.offset+image.length)),p.images[p.nomadMaterial.textures[slot].index].data);
  }
 }
});
test('mapped NOM SubD refuses nonstandard projection, convention, map size or unsupported channels atomically',async()=>{
 const {object}=await nomadMappedBakeFixture();
 for(const patch of [o=>o.glbPassthrough.nomadMaterial.textures.normal.scale=[2,1],o=>o.glbPassthrough.nomadMaterial.normal_neg_y=true,o=>o.glbPassthrough.nomadMaterial.factorNormal=9,o=>o.glbPassthrough.nomadMaterial.factorEmissiveStrength=2,o=>o.glbPassthrough.nomadMaterial.textures.opacity={index:2},o=>o.glbPassthrough.nomadMaterial.textures.metalness.index=1,o=>o.glbPassthrough.nomadMaterial.textures.roughness.rotation=.1,o=>o.glbPassthrough.images[3].data[19]=64]){
  const o={...object,settings:{subd:true,subdLevel:1},glbPassthrough:structuredClone(object.glbPassthrough)};patch(o);const before=json(o);assert.equal(subdBaseForUV(o,o.mesh,signature,opts).ok,false);assert.equal(json(o),before);
 }
});
