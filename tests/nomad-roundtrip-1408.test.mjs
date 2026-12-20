import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';

const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const gltf=JSON.parse(fs.readFileSync(new URL('./fixtures/patterned-pane-1404.gltf',import.meta.url)));
const data=new Uint8Array(Buffer.from(gltf.images[0].uri.split(',')[1],'base64'));
const metadata=()=>({version:1,mesh_type:'multiresolution',multires_level:0,multires_level_count:1,groups:[{name:'Opening',color:[.2,.3,.4]}]});
function fixture(mapped=true){
 const mesh=EditableMesh.cube(1),materials=structuredClone(gltf.materials);
 if(!mapped)delete materials[0].pbrMetallicRoughness.baseColorTexture;
 return {name:'Window pane',mesh,settings:{},glbPassthrough:{source:'glb',version:1,meshExtras:{nomad:metadata()},
  materialIndices:[0],faceMaterialIndices:mesh.faces.map(()=>0),materials,textures:mapped?[{source:0}]:[],
  images:mapped?[{definition:{mimeType:'image/png'},data}]:[],uvTopologySignature:'matching',
  uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])}};
}
const write=(o,signature='matching',extra={})=>buildNomadProjectWithMaps([o],template,{allowGeometryFallback:true,topologySignature:()=>signature,...extra});
test('1406 facegroup-only GLB metadata no longer drops solid opacity even on the UV fallback',async()=>{
 const o=fixture(false),before=JSON.stringify(o);
 const out=await write(o,'stale'),{json}=readNomadProject(out.bytes),m=json.materials[json.meshes[0].material];
 assert.equal(out.blendedSolidObjects,1);assert.equal(out.uvObjects,0);
 assert.deepEqual([m.material_type,m.opacity,m.color],['blending',.75,[.82,.95,1]]);
 assert.equal(JSON.stringify(o),before);
});
test('1406 GLB with only facegroup metadata keeps alpha PNG bytes and UVs in NOM',async()=>{
 const o=fixture(),before=JSON.stringify(o),out=await write(o),{json,bin}=readNomadProject(out.bytes);
 const m=json.materials[json.meshes[0].material],image=json.images[m.textures.color.index];
 assert.deepEqual([out.blendedColourObjects,out.uvObjects,m.opacity,m.use_color_opacity],[1,1,.75,1]);
 assert.deepEqual(bin.subarray(image.offset,image.offset+image.length),data);
 assert.equal(JSON.stringify(o),before);
});
test('1407 native opaque colour PNG ignores its source alpha without changing image bytes in GLB',async()=>{
 const o=fixture(),uv=o.glbPassthrough,ex=glbOwnerRuntime();
 o.glbPassthrough={...uv,source:'nomad',images:[{definition:{type:'image/png'},data}],
  nomadMaterial:{material_type:'opaque',color:[1,1,1],factorColor:[.82,.95,1],two_sided:0,roughness:.27,metalness:.05,
   use_color_opacity:0,opacity:1,textures:{color:{index:0,projection:'uv'}}}};
 o.glbPassthrough.uvTopologySignature=ex.c.topologySignature(o.mesh);
 const before=JSON.stringify(o),plan=ex.c.nativeFinishForGLB(o.glbPassthrough),m=plan.materials[0];
 assert.equal(m.alphaMode,'OPAQUE');assert.equal(m.doubleSided,false);
 assert.deepEqual(Array.from(m.pbrMetallicRoughness.baseColorFactor),[.82,.95,1,1]);
 assert.equal(plan.images[0].data,data);
 await assert.rejects(ex.build([o],true),/matching Base UVs.*colour image/);
 assert.equal(JSON.stringify(o),before);
});
test('1408 unsupported solid alpha and material-bearing Nomad extras refuse rather than go opaque',async()=>{
 for(const modify of [
  p=>{p.materials[0].alphaMode='MASK';},
  p=>{p.materials[0].extensions={KHR_materials_transmission:{transmissionFactor:1}};},
  p=>{p.meshExtras.nomad.textures={opacity:{index:0}};},
  p=>{p.materialIndices.push(1);p.faceMaterialIndices[0]=1;},
 ]){
  const o=fixture(false);modify(o.glbPassthrough);const before=JSON.stringify(o);
  for(const sig of ['matching','stale'])await assert.rejects(write(o,sig),/Window pane.*transparency or cutout.*GLB/);
  assert.equal(JSON.stringify(o),before);
 }
 const o=fixture();
 o.glbPassthrough.meshExtras.nomad.groups[0].opacity=.25;
 await assert.rejects(write(o),/Window pane.*textured transparency/);
});
