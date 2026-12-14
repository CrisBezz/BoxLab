import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildSweepProfile} from '../src/sweep-core.js';

const path=[new Vector3(),new Vector3(0,0,3)],profile=[{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}];
const options={profileU:new Vector3(1,0,0),profileV:new Vector3(0,1,0),profileNormal:new Vector3(0,0,1)};
test('1347 straight Sweep fixes the start, tapers linearly and adds real editable quad sections',()=>{
 const base=buildSweepProfile(path,profile,options),r=buildSweepProfile(path,profile,{...options,endScale:.5,sections:4});
 assert(r.ok);assert.equal(r.ringCount,5);assert.equal(r.mesh.vertices.length,20);assert.equal(r.mesh.faces.length,18);
 assert.deepEqual(r.mesh.vertices.slice(0,4),base.mesh.vertices.slice(0,4));
 for(let i=0;i<=4;i++){
  const a=r.mesh.vertices[i*4],b=r.mesh.vertices[i*4+1];
  assert.equal(a.z,i*.75);assert.equal(a.distanceTo(b),2-i*.25);
 }
 const owners=new Map();
 for(const f of r.mesh.faces){assert.equal(f.length,4);f.forEach((a,j)=>{const b=f[(j+1)%f.length],key=a<b?`${a}:${b}`:`${b}:${a}`,d=owners.get(key)??[];d.push(a<b?1:-1);owners.set(key,d);});}
 assert([...owners.values()].every(d=>d.length===2&&d[0]+d[1]===0));
 assert(r.shellOrientation.volume>0);
 const legacy=buildSweepProfile(path,profile,{...options,endScale:1,sections:1});
 assert.deepEqual(base.mesh.vertices,legacy.mesh.vertices);assert.deepEqual(base.mesh.faces,legacy.mesh.faces);
});
test('1347 open profiles stay open, default bent rails stay supported, and invalid finish options refuse',()=>{
 const open=buildSweepProfile(path,profile.slice(0,3),{...options,profileClosed:false,endScale:2,sections:3});
 assert(open.ok);assert.equal(open.mesh.faces.length,6);assert.equal(open.capStart,false);assert.equal(open.capEnd,false);
 const bent=[...path,new Vector3(1,0,4)];
 assert(buildSweepProfile(bent,profile,options).ok);
 for(const [rail,settings] of [[bent,{sections:2}],[path,{endScale:0}],[path,{sections:9}],[path,{sections:NaN}]]){
  assert.equal(buildSweepProfile(rail,profile,{...options,...settings}).ok,false);
 }
});
