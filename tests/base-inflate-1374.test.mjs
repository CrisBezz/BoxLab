import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {inflateBase} from '../src/base-inflate-core.js';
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
test('Inflate and deflate a subdivided box by equal face distances, not proportional scale',()=>{
 const source=column(4),before=source.vertices.map(v=>v.toArray());
 for(const percent of [15,-15]){
  const {mesh,distance}=inflateBase(source,percent);
  near(distance,2*percent/100);
  for(const [i,v] of mesh.vertices.entries()){
   const [x,y,z]=before[i];
   near(v.x,x+(x<2?-1:1)*distance);
   near(v.z,z+(z<7?-1:1)*distance);
   near(v.y,y+(y===2?-1:y===5?1:0)*distance);
  }
  assert.deepEqual(mesh.faces,source.faces);assert.deepEqual(mesh.creases,source.creases);assert.deepEqual(mesh.faceGroups,source.faceGroups);
 }
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
 assert.deepEqual(inflateBase(source,0).mesh.vertices,source.vertices);
});
test('Non-orthogonal tetrahedron offsets all planes equally and supports reversed winding',()=>{
 const v=[[0,0,0],[2,0,0],[0,3,0],[0,0,4]],f=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
 for(const faces of [f,f.map(ids=>[...ids].reverse())]){
  const source=new EditableMesh(v,faces),{mesh,distance}=inflateBase(source,10);
  near(distance,.2);
  for(const [id,want] of [[0,[-.2,-.2,-.2]],[1,[2+.2*(1/3+1/4+Math.hypot(.5,1/3,.25))*2,-.2,-.2]]])
   for(const [k,x] of mesh.vertices[id].toArray().entries())near(x,want[k]);
 }
});
test('Closed, planar and convex guards do not touch rejected native geometry',()=>{
 const source=column(2),before=source.vertices.map(v=>v.toArray());
 assert.throws(()=>inflateBase(source,21),/choose/i);
 const open=source.clone();open.faces.pop();assert.throws(()=>inflateBase(open,8),/closed/);
 const warped=source.clone();warped.vertices[0].x+=.1;assert.throws(()=>inflateBase(warped,8),/planar|convex/);
 assert.deepEqual(source.vertices.map(v=>v.toArray()),before);
});
