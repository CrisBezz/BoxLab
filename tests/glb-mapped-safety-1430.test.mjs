import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {createBoxUV} from '../src/imported-uv-edit.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
const owner=glbOwnerRuntime(),signature=owner.c.topologySignature;
const make=(slot='occlusionTexture')=>{
 const mesh=EditableMesh.cube(1),o={id:1,name:'Shade insert',mesh,settings:{}};
 assert(createBoxUV(o,mesh,signature,{capture:()=>({}),checkpointSnapshot:()=>true}).ok);
 const m={pbrMetallicRoughness:{baseColorFactor:[.25,.5,.65,1]}};
 (slot==='baseColorTexture'?m.pbrMetallicRoughness:m)[slot]={index:0};
 Object.assign(o.glbPassthrough,{source:'glb',materials:[m],materialIndices:[0],textures:[{source:0}],
  images:[{definition:{mimeType:'image/png'},data:Uint8Array.of(137,80,78,71,13,10,26,10)}]});
 return {o,m};
};
test('1430 mapped UV0 export refuses Evaluated, stale and incomplete UVs by object without writing or mutating the project',async()=>{
 for(const slot of ['occlusionTexture','baseColorTexture','normalTexture','emissiveTexture']){
  for(const kind of ['evaluated','stale','incomplete']){
   const {o,m}=make(slot);
   if(slot==='baseColorTexture')m.alphaMode='MASK';
   if(kind==='stale')o.glbPassthrough.uvTopologySignature='old';
   if(kind==='incomplete')o.glbPassthrough.uvCorners[0]=null;
   const before=JSON.stringify(o);
   await assert.rejects(owner.build([o],kind==='evaluated'),/Shade insert: GLB needs matching Base UVs.*texture maps/);
   assert.equal(JSON.stringify(o),before);
  }
 }
});
test('1430 alternate core and transform UV sets refuse while untextured and unused resources stay eligible',async()=>{
 for(const patch of [m=>m.occlusionTexture.texCoord=1,m=>m.occlusionTexture.extensions={KHR_texture_transform:{texCoord:1}}]){
  const {o,m}=make();patch(m);await assert.rejects(owner.build([o]),/Shade insert.*alternate UV set/);
 }
 const {o,m}=make();delete m.occlusionTexture;
 o.glbPassthrough.materials.push({normalTexture:{index:0,texCoord:1}});
 o.glbPassthrough.uvTopologySignature='old';
 const g=decodeGLB((await owner.build([o],true)).buffer).json;
 const p=g.meshes[0].primitives[0];assert.deepEqual(g.materials[p.material].pbrMetallicRoughness.baseColorFactor,[.25,.5,.65,1]);
 assert(!p.attributes.TEXCOORD_0);
});
