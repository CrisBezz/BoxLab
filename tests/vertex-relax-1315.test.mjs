import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {planVertexRelax,planWholeModelRelax} from '../src/vertex-relax.js';
import {quadMeshFlowScore} from '../src/quad-clean-core.js';

function grid(){
 const vertices=Array.from({length:16},(_,i)=>[i%4,Math.floor(i/4),0]);
 vertices[5]=[1.32,.82,0];vertices[10]=[1.8,2.16,0];
 const faces=Array.from({length:9},(_,i)=>{const a=(i%3)+4*Math.floor(i/3);return [a,a+1,a+5,a+4];});
 return new EditableMesh(vertices,faces);
}
test('selection Relax improves quad flow while keeping the rim, other vertices and topology intact',()=>{
 const m=grid(),before=m.clone(),plan=planVertexRelax(m,[0,5,10,100,5]);
 assert.deepEqual(m.vertices,before.vertices,'planning never changes source');
 assert.deepEqual(plan.positions?.map(([i])=>i),[5,10]);
 for(const [i,p] of plan.positions)m.vertices[i].copy(p);
 assert(quadMeshFlowScore(m)<quadMeshFlowScore(before));
 assert.deepEqual(m.faces,before.faces);assert.deepEqual(m.faceGroups,before.faceGroups);
 assert(m.vertices.every((p,i)=>p.z===0&&([5,10].includes(i)||p.equals(before.vertices[i]))));
});
test('Relax leaves creases, Facegroup borders, marked seams, folds and mixed face fans unchanged',()=>{
 const cases=[
  [m=>m.creases.set(m.edgeKey(5,6),1),[]],
  [m=>m.faceGroups[0]='Different',[]],
  [()=>{},[[5,6]]],
  [m=>{m.vertices[0].z=.15;},[]],
  [m=>{m.faces[0]=[0,1,5];},[]],
  [()=>{},[]]
 ];
 for(const [i,[edit,marks]] of cases.entries()){
  const m=grid();edit(m);const before=m.clone();
  const result=planVertexRelax(m,i===5?[0,3]:[5],marks);
  assert.equal(result.changed,false,`guard ${i}`);
  assert.deepEqual(m.vertices,before.vertices);assert.deepEqual(m.faces,before.faces);
 }
});

test('Relax strength is measured from the same original, with original positions at 0% and the previous result at 50%',()=>{
 const m=grid(),before=m.clone();
 const low=planVertexRelax(m,[5],[],25),middle=planVertexRelax(m,[5],[],50),high=planVertexRelax(m,[5],[],100);
 assert.equal(planVertexRelax(m,[5],[],0).changed,false);
 assert.equal(planVertexRelax(m,[5],[],101).changed,false);
 assert.deepEqual(middle,planVertexRelax(m,[5]));
 const distances=[low,middle,high].map(plan=>plan.positions[0][1].distanceTo(m.vertices[5]));
 assert(distances[0]>0&&distances[0]<distances[1]&&distances[1]<distances[2]);
 assert.deepEqual(m.vertices,before.vertices);
});

test('the distributed Relax project is in the exact native Open format',async()=>{
 const fs=await import('node:fs');
 const {decodeBoxlabScene,encodeBoxlabScene}=await import('../src/boxlab-project-codec.js');
 const file=new URL('./fixtures/vertex-relax-1315.boxlab',import.meta.url);
 const raw=JSON.parse(fs.readFileSync(file,'utf8'));
 const scene=decodeBoxlabScene(raw,(...args)=>new EditableMesh(...args));
 assert.equal(JSON.stringify(encodeBoxlabScene(scene)),JSON.stringify(raw),'same exact check as File → Open');
 assert.match(planVertexRelax(scene.objects[0].mesh,[0]).reason,/Rim and creased vertices stay fixed/);
 assert.deepEqual(planVertexRelax(scene.objects[0].mesh,[4]).positions.map(([i])=>i),[4]);
});

test('Batch previews move only the chosen interior vertices; Whole Model reaches more without moving the rim',()=>{
 const m=grid(),before=m.clone();
 const chosen=planVertexRelax(m,[0,5,10],[],50);
 assert.deepEqual(chosen.positions.map(([i])=>i),[5,10]);
 const whole=planWholeModelRelax(m,[],50);
 assert(whole.positions.length>chosen.positions.length);
 assert(whole.positions.every(([i])=>[5,6,9,10].includes(i)));
 assert.deepEqual(m.vertices,before.vertices);
 const marked=planWholeModelRelax(m,[[5,6]],50);
 assert(!marked.positions?.some(([i])=>[5,6].includes(i)));
});
test('Whole Model includes disconnected eligible quad patches, refuses the preview budget and does not mutate',()=>{
 const a=grid(),n=a.vertices.length;
 const vertices=[...a.vertices,...a.vertices.map(v=>v.clone().setX(v.x+7))];
 const m=new EditableMesh(vertices,[...a.faces,...a.faces.map(f=>f.map(i=>i+n))]);
 const plan=planWholeModelRelax(m,[],50);
 assert([5,10,5+n,10+n].every(i=>plan.positions.some(([j])=>i===j)));
 assert.deepEqual(m.vertices,vertices);
 const tooLarge={...m,clone(){throw Error('Must refuse before cloning');},faces:{length:20001}};
 assert.match(planWholeModelRelax(tooLarge).reason,/limited to 20,000 faces/);
});
