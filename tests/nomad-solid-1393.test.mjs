import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const fixture=(name,factor)=>({name,mesh:EditableMesh.cube(1),settings:{},glbPassthrough:{source:'glb',version:1,materialIndices:[0],materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorFactor:factor,roughnessFactor:.42,metallicFactor:.17}}]}});
test('1393 distinct opaque single GLB materials keep solid colour, roughness and metalness without UVs',async()=>{
 const a=fixture('Body',[.1,.65,.2,1]),b=fixture('Trim',[.75,.1,.23,1]),plain={name:'Plain',mesh:EditableMesh.cube(1),settings:{}};
 const before=JSON.stringify([a,b,plain]),out=await buildNomadProjectWithMaps([a,b,plain],template,{allowGeometryFallback:true}),{json}=readNomadProject(out.bytes);
 assert.equal(out.uvObjects,0);assert.equal(out.warnings.length,0);assert.equal(out.colourTextureObjects,0);
 for(const [i,o] of [a,b].entries()){
  const m=json.materials[json.meshes[i].material],rgb=o.glbPassthrough.materials[0].pbrMetallicRoughness.baseColorFactor.slice(0,3);
  assert.deepEqual(m.color,rgb);assert.equal(m.roughness,.42);assert.equal(m.metalness,.17);assert.equal(m.two_sided,1);assert.deepEqual(m.textures,{});
 }
 assert.notEqual(json.meshes[2].material,json.meshes[0].material);assert.equal(JSON.stringify([a,b,plain]),before);
});
test('1393 blended, extended, map-bearing, vertex-coloured and mixed GLB solids are not reinterpreted as opaque global material',async()=>{
 const make=()=>fixture('Unsupported',[.1,.6,.2,1]);
 for(const patch of [
  p=>{p.materials[0].alphaMode='BLEND';},
  p=>{p.materials[0].extensions={KHR_materials_unlit:{}};},
  p=>{p.materials[0].occlusionTexture={index:0};},
  p=>{p.meshExtras={nomad:{version:1,textures:{}}};},
  p=>{p.vertexColorCorners=[[[1,0,0,1]]];},
  p=>{p.faceMaterialIndices=[0,-1];},
 ]){
  const o=make();patch(o.glbPassthrough);
  const r=await buildNomadProjectWithMaps([o],template),{json}=readNomadProject(r.bytes);
  assert.notDeepEqual(json.materials[json.meshes[0].material]?.color,[.1,.6,.2]);
 }
});
