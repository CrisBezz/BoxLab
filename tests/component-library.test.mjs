import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeUserComponent,decodeUserComponent} from '../src/component-library.js';

function make(id,dx=0){
 const mesh=EditableMesh.cube();
 for(const v of mesh.vertices)v.x+=dx;
 mesh.faceGroups[0]='front';
 mesh.creases.set('0:1',.5);
 const o={id,name:'Part '+id,kind:'editable',locked:false,visible:true,mesh,origin:{x:dx,y:0,z:0},settings:{mirror:{x:false,y:false,z:false},subd:false}};
 return o;
}
const decode=data=>{const str=JSON.stringify(data);return decodeUserComponent(str,Buffer.byteLength(str));};

test('user-authored component canonical roundtrip preserves Base positions, labels, creases and native UVs without source IDs',()=>{
 const a=make(19),b=make(24,4);
 b.glbPassthrough={source:'boxlab',version:1,uvTopologySignature:meshTopologySignature(b.mesh),uvCorners:b.mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])};
 const data=encodeUserComponent('Assembly',[a,b]),out=decode(data);
 assert.deepEqual(out.objects.map(o=>o.id),[1,2]);assert.equal(out.objects[0].sourceId,null);
 assert.deepEqual(out.objects.map(o=>o.mesh.vertices),[a.mesh.vertices,b.mesh.vertices]);
 assert.deepEqual(out.objects[1].mesh.faceGroups,b.mesh.faceGroups);
 assert.deepEqual(out.objects[1].mesh.creases,b.mesh.creases);
 assert.deepEqual(out.objects[1].glbPassthrough,b.glbPassthrough);
 assert.deepEqual(out.objects[1].origin,b.origin);
 assert.deepEqual(encodeUserComponent('Assembly',out.objects),data);
});
test('component refuses incompatible recipes, paint, linked, stale UVs and malformed files',()=>{
 for(const patch of [{sourceId:1},{vertexPaint:{}},{colourPaint:{}},{settings:{subd:true}},{locked:true},{kind:'reference'},{arrayRecipe:{}},{glbPassthrough:{source:'glb',version:1}}]){
  const o=Object.assign(make(1),patch);assert.throws(()=>encodeUserComponent('Assembly',[o]));
 }
 let data=encodeUserComponent('Assembly',[make(1)]);
 data.scene.objects[0].mesh.faces[0][0]=999;assert.throws(()=>decode(data),/Invalid face/);
 data=encodeUserComponent('Assembly',[make(1)]);data.scene.objects[0].extra='unexpected';assert.throws(()=>decode(data),/exact validation/);
 data=encodeUserComponent('Assembly',[make(1)]);data.scene.objects[0].id=83;assert.throws(()=>decode(data),/exact validation/);
 assert.throws(()=>decodeUserComponent('{}',32*1024*1024+1),/32 MB/);
});
