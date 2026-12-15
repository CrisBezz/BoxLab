import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {twistBase} from '../src/base-twist-core.js';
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
test('Twist rotates independent cross sections, holding axial position, radius and fixed end',()=>{
 const source=column(), before=source.vertices.map(v=>v.toArray());
 const {mesh}=twistBase(source,'y',90);
 mesh.vertices.forEach((v,i)=>{
  const [x,y,z]=before[i],a=(y-2)/3*Math.PI/2;
  near(v.x,2+(x-2)*Math.cos(a)+(z-7)*Math.sin(a));
  near(v.z,7+(z-7)*Math.cos(a)-(x-2)*Math.sin(a));near(v.y,y);
  near(Math.hypot(v.x-2,v.z-7),Math.hypot(x-2,z-7));
  if(y===2)assert.deepEqual(v.toArray(),before[i]);
 });
 assert.deepEqual(mesh.faces,source.faces);assert.deepEqual(mesh.creases,source.creases);assert.deepEqual(mesh.faceGroups,source.faceGroups);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
});
test('Negative angles, reversed anchor and all three axes',()=>{
 const source=column(), v=twistBase(source,'y',-90,true).mesh.vertices;
 assert.deepEqual(v.slice(-4),source.vertices.slice(-4));
 near(v[0].x,3);near(v[0].z,6);
 for(const axis of ['x','z']){
  const out=twistBase(source,axis,25).mesh;
  for(let i=0;i<out.vertices.length;i++)near(out.vertices[i][axis],source.vertices[i][axis]);
  assert.notDeepEqual(out.vertices,source.vertices);
 }
 assert.deepEqual(twistBase(source,'y',0).mesh.vertices,source.vertices);
});
test('A coarse uncut cube refuses high angles and irregular rows are rejected',()=>{
 const source=column(2),before=source.vertices.map(v=>v.toArray());
 assert.doesNotThrow(()=>twistBase(source,'y',30));
 assert.throws(()=>twistBase(source,'y',31),/add evenly spaced loop cuts/);
 assert.throws(()=>twistBase(source,'w',30),/Choose an axis/);
 assert.throws(()=>twistBase(source,'y',Infinity),/Choose an axis/);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
 source.vertices[5].y-=.1;
 assert.throws(()=>twistBase(source,'y',20),/level rows/);
});
