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
test('1393 unsupported GLB solids never reuse a false global finish; 1408 refuses cutout and blending',async()=>{
 const make=()=>fixture('Unsupported',[.1,.6,.2,1]);
 for(const patch of [
  p=>{p.materials[0].alphaMode='MASK';},
  p=>{p.materials[0].alphaMode='BLEND';p.materials[0].extensions={KHR_materials_transmission:{transmissionFactor:1}};},
  p=>{p.materials[0].alphaMode='BLEND';p.materials[0].pbrMetallicRoughness.baseColorFactor[3]=-.1;},
  p=>{p.materials[0].extensions={KHR_materials_unlit:{}};},
  p=>{p.materials[0].occlusionTexture={index:0};},
  p=>{p.meshExtras={nomad:{version:1,textures:{}}};},
  p=>{p.vertexColorCorners=[[[1,0,0,1]]];},
  p=>{p.faceMaterialIndices=[0,-1];},
 ]){
  const o=make();patch(o.glbPassthrough);
  const before=JSON.stringify(o);
  if(['MASK','BLEND'].includes(o.glbPassthrough.materials[0].alphaMode)){
   await assert.rejects(buildNomadProjectWithMaps([o],template),/NOMAD cannot preserve this transparency or cutout/);
   assert.equal(JSON.stringify(o),before);
   continue;
  }
  const r=await buildNomadProjectWithMaps([o],template),{json}=readNomadProject(r.bytes);
  assert.notDeepEqual(json.materials[json.meshes[0].material]?.color,[.1,.6,.2]);
 }
});

test('1402 native NOM keeps constant BLEND opacity including zero, with no image or UV dependency',async()=>{
 const a=fixture('Aqua pane',[.08,.65,.88,.42]),b=fixture('Invisible',[.1,.9,.2,0]),c=fixture('Blend at full opacity',[.2,.1,.8,1]),d=fixture('Opaque trim',[.9,.42,.04,1]);
 for(const o of [a,b,c])o.glbPassthrough.materials[0].alphaMode='BLEND';
 c.glbPassthrough.materials[0].doubleSided=false;
 a.glbPassthrough.uvCorners=a.mesh.faces.map(face=>face.map(()=>[0,0]));a.glbPassthrough.uvTopologySignature='deliberately stale';
 const objects=[a,b,c,d],before=JSON.stringify(objects),out=await buildNomadProjectWithMaps(objects,template,{allowGeometryFallback:true,topologySignature:()=> 'correct'});
 const {json}=readNomadProject(out.bytes);
 assert.equal(out.blendedSolidObjects,3);assert.equal(out.opacityTextureObjects,0);assert.equal(out.uvObjects,0);
 assert.match(out.warnings[0],/Aqua pane.*UVs no longer match/);
 assert.equal(out.materialWarnings.length,0);
 for(const [i,alpha] of [.42,0,1,1].entries()){
  const m=json.materials[json.meshes[i].material],src=objects[i].glbPassthrough.materials[0].pbrMetallicRoughness;
  assert.deepEqual(m.color,src.baseColorFactor.slice(0,3));assert.equal(m.opacity,alpha);
  assert.equal(m.material_type,i===3?'opaque':'blending');
  assert.equal(m.two_sided,i===2?0:1);
  assert.equal(m.roughness,.42);assert.equal(m.metalness,.17);assert.deepEqual(m.textures,{});
 }
 assert.equal(JSON.stringify(objects),before);
});
