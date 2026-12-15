import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {taperBase} from '../src/base-taper-core.js';
const near=(x,y)=>assert(Math.abs(x-y)<1e-10,`${x} != ${y}`);
function column(){
 const vertices=[];
 for(const y of [1,2,3])for(const [x,z] of [[2,8],[4,8],[4,12],[2,12]])vertices.push([x,y,z]);
 const faces=[[0,3,2,1],[8,9,10,11]];
 for(const level of [0,4])for(let i=0;i<4;i++){
   const j=(i+1)%4;faces.push([level+i,level+j,level+4+j,level+4+i]);
 }
 return new EditableMesh(vertices,faces,new Map([['0:1',.5]]),faces.map((_,i)=>i<2?'Caps':'Sides'));
}
test('Taper scales about the cross-section centre, preserves the axis and topology, and fixes the near end exactly',()=>{
 const source=column(),before=source.vertices.map(v=>v.toArray());
 const {mesh}=taperBase(source,'y',50);
 for(let i=0;i<before.length;i++){
  const [x,y,z]=before[i],v=mesh.vertices[i];
  const factor=1-(y-1)/4;
  near(v.x,3+(x-3)*factor);near(v.y,y);near(v.z,10+(z-10)*factor);
  if(y===1)assert.deepEqual(v.toArray(),before[i]);
 }
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
 assert.deepEqual(mesh.faces,source.faces);assert.deepEqual(mesh.creases,source.creases);assert.deepEqual(mesh.faceGroups,source.faceGroups);
});
test('Taper wider with the high end fixed or narrower along the other world axes',()=>{
 const source=column();
 const widened=taperBase(source,'y',150,true).mesh;
 for(const [i,v] of widened.vertices.entries()){
  const old=source.vertices[i];
  if(old.y===3)assert.deepEqual(v.toArray(),old.toArray());
  const factor=1+(3-old.y)/4;near(v.x,3+(old.x-3)*factor);near(v.z,10+(old.z-10)*factor);near(v.y,old.y);
 }
 for(const axis of ['x','z']){
  const out=taperBase(source,axis,20).mesh;
  for(let i=0;i<out.vertices.length;i++)near(out.vertices[i][axis],source.vertices[i][axis]);
  assert.notDeepEqual(out.vertices,source.vertices);
 }
});
test('Taper refuses face rows with incompatible levels and invalid inputs without changing the mesh',()=>{
 const source=column();
 source.vertices[5].y+=.1;
 const before=source.vertices.map(v=>v.toArray());
 assert.throws(()=>taperBase(source,'y',50),/level rows/);
 for(const [axis,n] of [['w',50],['x',0],['y',201],['z',Infinity]])assert.throws(()=>taperBase(source,axis,n),/20% to 200%/);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
 assert.throws(()=>taperBase(new EditableMesh([[0,1,0],[1,1,0],[1,1,1]],[[0,1,2]]),'y',50),/no length/);
});
