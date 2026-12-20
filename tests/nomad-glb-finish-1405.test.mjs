import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';

const material={color:[.08,.65,.88],opacity:.42,material_type:'blending',roughness:.27,metalness:.05,two_sided:1,use_color_opacity:0,factorOpacity:1,textures:{}};
const cube=()=>({name:'Aqua pane',mesh:EditableMesh.cube(1),settings:{},glbPassthrough:{source:'nomad',nomadMaterial:structuredClone(material),images:[]}});
test('1405 native NOM untextured finish retains PBR tint and uniform alpha in the actual GLB writer',async()=>{
 const o=cube(),before=JSON.stringify(o),ex=glbOwnerRuntime();
 for(const subd of [false,true]){
  const {json}=decodeGLB((await ex.build([o],subd)).buffer);
  const m=json.materials[json.meshes[0].primitives[0].material];
  assert.equal(m.alphaMode,'BLEND');assert.equal(m.doubleSided,true);
  assert.deepEqual(m.pbrMetallicRoughness,{baseColorFactor:[.08,.65,.88,.42],roughnessFactor:.27,metallicFactor:.05});
 }
 assert.equal(JSON.stringify(o),before);
});
test('1405 native NOM separate or transformed texture opacity still refuses; no unsafe approximation',async()=>{
 const ex=glbOwnerRuntime();
 for(const patch of [p=>{p.nomadMaterial.textures={opacity:{index:0}};},p=>{p.nomadMaterial.factorOpacity=.4;},p=>{p.nomadMaterial.material_type='refraction';}]){
  const o=cube();patch(o.glbPassthrough);const before=JSON.stringify(o);
  await assert.rejects(ex.build([o]),/Aqua pane.*NOMAD/);assert.equal(JSON.stringify(o),before);
 }
});

test('1405 PNG alpha plan copies original data, but refuses other projections, samplers and opacity maps',()=>{
 const ex=glbOwnerRuntime(),o=cube(),p=o.glbPassthrough,m=p.nomadMaterial;
 const gltf=JSON.parse(fs.readFileSync(new URL('./fixtures/patterned-pane-1404.gltf',import.meta.url)));
 const png=new Uint8Array(Buffer.from(gltf.images[0].uri.split(',')[1],'base64'));
 Object.assign(m,{color:[1,1,1],factorColor:[.82,.95,1],opacity:.75,use_color_opacity:1,
   textures:{color:{index:0,projection:'auto'}}});
 p.images=[{definition:{type:'image/png'},data:png}];
 const y=ex.c.nativeFinishForGLB(p);
 assert.equal(y.images[0].data,png);
 assert.deepEqual(Array.from(y.materials[0].pbrMetallicRoughness.baseColorFactor),[.82,.95,1,.75]);
 for(const change of [
   v=>{v.nomadMaterial.textures.color.scale=[2,1];},
   v=>{v.nomadMaterial.textures.color.projection='triplanar';},
   v=>{v.nomadMaterial.textures.color.wrapS='mirror';},
   v=>{v.nomadMaterial.textures.opacity={index:0};},
   v=>{v.images[0].data[25]=2;},
 ]){const q=structuredClone(p);change(q);assert.equal(ex.c.nativeFinishForGLB(q),null);}
});
