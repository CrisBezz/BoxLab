import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {booleanBSP} from '../src/boolean-bsp.js';
import {validateThrough} from '../src/through-kernel.js';
function cube(x,z){
 const vertices=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]].map(([a,b,c])=>new THREE.Vector3(a+x,b,c+z));
 return new EditableMesh(vertices,[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]);
}
test('1283 overlapping coplanar cubes use the existing Boolean solver without changing either operand',()=>{
 const a=cube(0,0),b=cube(.3,.3),beforeA=a.vertices.map(v=>v.toArray()),beforeB=b.vertices.map(v=>v.toArray());
 for(const op of ['union','difference','intersection']){
  const r=booleanBSP(a,b,op);assert.equal(r.ok,true,`${op}: ${r.reason}`);assert.equal(validateThrough(r.mesh).ok,true,op);
 }
 assert.deepEqual(a.vertices.map(v=>v.toArray()),beforeA);assert.deepEqual(b.vertices.map(v=>v.toArray()),beforeB);
});
test('1283 Boolean dispatcher tries BSP after the stable coplanar refusal',async()=>{
 const oldDocument=globalThis.document,oldWindow=globalThis.window;
 globalThis.document={querySelector:()=>null,addEventListener(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){}};
 try{
  const { }=await import('../src/boolean-prototype.js');
  const r=globalThis.__boxlabBooleanPrototype.buildResult(cube(0,0),cube(.3,.3),'difference');
  assert.equal(r.ok,true,r.reason);assert.equal(r.engine,'sequential');assert.equal(validateThrough(r.mesh).ok,true);
 }finally{globalThis.document=oldDocument;globalThis.window=oldWindow;delete globalThis.__boxlabBooleanPrototype;}
});
