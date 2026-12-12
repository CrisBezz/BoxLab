import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {History} from '../src/history.js';

const source=fs.readFileSync(new URL('../src/rotate-edge.js',import.meta.url),'utf8');
function runtime(mesh){
 let m=mesh,ids=[],renders=0;
 const history=new History(),status={};
 const context={THREE,mesh:()=>m,selectedEdges:()=>ids,edgeKey:(mesh,a,b)=>mesh.edgeKey(a,b),__boxlabHistory:history,bridge:()=>({set:(_,next)=>ids=Array.from(next)}),render:()=>renders++,status,sync(){},queueMicrotask:fn=>fn()};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function directedEdge('),source.indexOf('function sync(){')),context);
 return{context,history,status,choose:(a,b)=>{ids=[m.edges().findIndex(e=>m.edgeKey(e.a,e.b)===m.edgeKey(a,b))];assert(ids[0]>=0)},selected:()=>ids,mesh:()=>m,renders:()=>renders,undo:()=>m=history.undo(m),redo:()=>m=history.redo(m)};
}
function patch(){
 const vertices=[[1,1,0],[1,0,0],[0,0,0],[0,1,0],[2,1,0],[2,0,0]].map(v=>new THREE.Vector3(...v));
 return new EditableMesh(vertices,[[0,1,2,3],[1,0,4,5]],null,['Panel','Panel']);
}
test('1314 original Flip Edge spins a planar two-quad patch with one Undo and selects its new edge',()=>{
 const r=runtime(patch()),before=JSON.stringify(r.mesh());r.choose(0,1);
 const plan=r.context.info(r.mesh(),r.selected()[0]);assert(plan.ok);assert.equal(plan.kind,'quad');assert.equal(plan.newKey,r.mesh().edgeKey(2,4));
 assert.equal(r.context.apply(),true);assert.equal(r.mesh().faces.length,2);assert.deepEqual(r.mesh().faceGroups,['Panel','Panel']);assert.equal(r.mesh().edges()[r.selected()[0]].a+':'+r.mesh().edges()[r.selected()[0]].b,plan.newKey);
 const after=JSON.stringify(r.mesh());assert.equal(r.history.undoStack.length,1);assert.equal(r.renders(),1);r.undo();assert.equal(JSON.stringify(r.mesh()),before);r.redo();assert.equal(JSON.stringify(r.mesh()),after);
});
test('1314 Quad Spin refuses crease, different groups, nonplanar, concave, and existing opposite edge unchanged',()=>{
 for(const modify of [
  m=>m.creases.set(m.edgeKey(0,1),.5),
  m=>m.faceGroups[1]='Other',
  m=>m.vertices[4].z=.2,
  m=>m.vertices[4].x=.5,
  m=>{m.vertices.push(new THREE.Vector3(1,2,0));m.faces.push([2,4,6]);m.faceGroups.push(null)}
 ]){
  const m=patch();modify(m);const r=runtime(m),before=JSON.stringify(m);r.choose(0,1);
  assert.equal(r.context.info(m,r.selected()[0]).ok,false);assert.equal(r.context.apply(),false);assert.equal(JSON.stringify(m),before);assert.equal(r.history.undoStack.length,0);
 }
});
test('1314 Quad Spin refuses imported UV and painted owners before checkpoint',()=>{
 for(const object of [{glbPassthrough:{source:'glb'}},{colourPaint:{layers:[]}}]){
  const r=runtime(patch()),before=JSON.stringify(r.mesh());r.context.__boxlabObjectManager={activeObject:()=>object};r.choose(0,1);
  assert.equal(r.context.apply(),false);assert.equal(r.history.undoStack.length,0);assert.equal(JSON.stringify(r.mesh()),before);
 }
});
