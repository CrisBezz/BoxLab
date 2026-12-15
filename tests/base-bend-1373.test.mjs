import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {bendBase} from '../src/base-bend-core.js';
function column(rows=4){
 const vertices=[],faces=[];
 for(let i=0;i<rows;i++)for(const [x,z] of [[1,6],[3,6],[3,8],[1,8]])vertices.push([x,i+2,z]);
 faces.push([0,3,2,1],Array.from({length:4},(_,i)=>(rows-1)*4+i));
 for(let r=0;r<rows-1;r++)for(let i=0;i<4;i++){
  const a=r*4+i,b=r*4+(i+1)%4;faces.push([a,b,b+4,a+4]);
 }
 return new EditableMesh(vertices,faces,new Map([['0:1',.5]]),faces.map((_,i)=>i<2?'Cap':'Wall'));
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-10,`${x} != ${y}`);
test('Bend turns four existing sections along an arc, fixing the first section exactly',()=>{
 const source=column(),before=source.vertices.map(v=>v.toArray());
 const R=6/Math.PI,mesh=bendBase(source,'x','y',90).mesh;
 for(const [i,v] of mesh.vertices.entries()){
  const [x,y,z]=before[i],theta=(y-2)*Math.PI/6,u=x-2;
  near(v.x,2+R+(u-R)*Math.cos(theta));
  near(v.y,2+(R-u)*Math.sin(theta));near(v.z,z);
  if(y===2)assert.deepEqual(v.toArray(),before[i]);
 }
 assert.deepEqual(mesh.faces,source.faces);assert.deepEqual(mesh.creases,source.creases);assert.deepEqual(mesh.faceGroups,source.faceGroups);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
});
test('Reverse bend and high anchor, alternate direction and zero-angle identity',()=>{
 const source=column(),a=bendBase(source,'x','y',-90,true).mesh;
 assert.deepEqual(a.vertices.slice(-4),source.vertices.slice(-4));
 assert(a.vertices[0].x<source.vertices[0].x);
 assert(a.vertices[0].y>source.vertices[0].y);
 assert.notDeepEqual(bendBase(source,'z','x',20).mesh.vertices,source.vertices);
 assert.deepEqual(bendBase(source,'x','y',0).mesh.vertices,source.vertices);
});
test('Coarse and excessively tight bends fail without edits, as do non-level rows',()=>{
 const source=column(2),before=source.vertices.map(v=>v.toArray());
 assert.doesNotThrow(()=>bendBase(source,'x','y',20));
 assert.throws(()=>bendBase(source,'x','y',36),/loop cuts/);
 assert.throws(()=>bendBase(source,'x','y',60),/too tight/);
 assert.throws(()=>bendBase(source,'y','y',20),/distinct axes/);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
 source.vertices[5].y-=.1;
 assert.throws(()=>bendBase(source,'x','y',20),/level rows/);
});
