import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {shearBase,baseShearBlock} from '../src/base-shear-core.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';

function shape(){
 const mesh=new EditableMesh([[0,1,0],[1,1,0],[1,3,0],[0,3,0]],[[0,1,2,3]],new Map([['0:1',.5]]),['panel']);
 return mesh;
}
test('Shear keeps low plane, winding, facegroups and creases; only the requested coordinate changes',()=>{
 for(const degrees of [45,-45]){
  const source=shape(),old=source.vertices.map(v=>v.toArray());
  const {mesh,offset}=shearBase(source,'x','y',degrees);
  assert(Math.abs(offset-Math.sign(degrees)*2)<1e-10);
  for(let i=0;i<old.length;i++){
   const [x,y,z]=old[i],v=mesh.vertices[i];
   assert(Math.abs(v.x-x-(y-1)*Math.sign(degrees))<1e-10);
   assert.equal(v.y,y);assert.equal(v.z,z);
  }
  assert.deepEqual(mesh.faces,source.faces);
  assert.deepEqual(mesh.faceGroups,source.faceGroups);
  assert.deepEqual(mesh.creases,source.creases);
  assert.deepEqual(source.vertices.map(v=>v.toArray()),old);
 }
});
test('Shear covers every directed axis pair without changing the other coordinates',()=>{
 const mesh=new EditableMesh([[0,0,0],[1,2,0],[1,0,3],[0,2,3]],[[0,1,2],[1,0,3]]);
 for(const move of 'xyz')for(const drive of 'xyz'){
  if(move===drive)continue;
  const result=shearBase(mesh,move,drive,-30).mesh;
  for(let i=0;i<mesh.vertices.length;i++)for(const axis of 'xyz')if(axis!==move)
   assert.equal(result.vertices[i][axis],mesh.vertices[i][axis]);
  assert.deepEqual(result.faces,mesh.faces);
 }
});
test('Shear validates flat drive axes, invalid bounds, self axes and the angle cap',()=>{
 for(const [m,d,n] of [['x','x',20],['y','z',20],['x','y',Infinity],['x','y',61]])
  assert.throws(()=>shearBase(shape(),m,d,n));
 const mesh=shape();mesh.vertices[0].x=NaN;
 assert.throws(()=>shearBase(mesh,'x','y',20),/invalid coordinates/);
});
test('Protects linked, live and painted assets, but accepts unchanged native UV topology',()=>{
 const mesh=shape(),ordinary={kind:'editable',settings:{}};
 const glbPassthrough={version:1,source:'boxlab',uvCorners:[[[0,0],[1,0],[1,1],[0,1]]],uvTopologySignature:meshTopologySignature(mesh)};
 assert.equal(baseShearBlock(ordinary,mesh),'');
 assert.equal(baseShearBlock({...ordinary,glbPassthrough},mesh),'');
 for(const props of [{locked:true},{kind:'reference'},{sourceId:1},{curveProfile:{}},{arrayRecipe:{}},{booleanRecipe:{}},
  {visible:false},{normalPaint:{}},{retopoReferenceId:2},{settings:{subd:true}},{settings:{mirror:{x:true}}},
  {settings:{meshRelax:50}},{glbPassthrough:{...glbPassthrough,source:'glb'}},{glbPassthrough:{...glbPassthrough,images:[]}},
  {glbPassthrough:{...glbPassthrough,uvTopologySignature:'stale'}}])
  assert.notEqual(baseShearBlock({...ordinary,...props},mesh),'',JSON.stringify(props));
});
