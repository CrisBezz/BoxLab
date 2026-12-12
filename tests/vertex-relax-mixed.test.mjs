import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeBoxlabScene,encodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {EditableMesh} from '../src/mesh.js';
import {planVertexRelax,planWholeModelRelax} from '../src/vertex-relax.js';
const triangles={includeTriangles:true};
function load(name='vertex-relax-1320-mixed'){
  const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/'+name+'.boxlab',import.meta.url)));
  const scene=decodeBoxlabScene(raw,(...args)=>new EditableMesh(...args));
  assert.equal(JSON.stringify(encodeBoxlabScene(scene)),JSON.stringify(raw),'sample must open through native validation');
  return scene.objects[0].mesh;
}
test('Include Triangles opts into existing mixed-face flow with identical selected and whole results on the single interior point',()=>{
  const mesh=load(),before=mesh.clone();
  assert.equal(planVertexRelax(mesh,[4]).changed,false);
  const plan=planVertexRelax(mesh,[0,4,5],[],50,triangles);
  assert.deepEqual(plan.positions?.map(([v])=>v),[4]);
  assert.deepEqual(plan,planWholeModelRelax(mesh,[],50,triangles));
  assert.equal(plan.positions[0][1].z,0);
  assert(plan.positions[0][1].x<before.vertices[4].x);
  assert.deepEqual(mesh.vertices,before.vertices);
  assert.deepEqual(mesh.faces,before.faces);
  assert.equal(planVertexRelax(mesh,[4],[],0,triangles).changed,false);
});
test('Include Triangles refuses marked seams, creases, borders, nonmanifold fans and degenerate or badly wound faces',()=>{
  for(const [edit,marks] of [
    [()=>{},[[4,5]]],
    [m=>m.creases.set(m.edgeKey(4,5),1),[]],
    [m=>m.faceGroups[0]='other',[]],
    [m=>m.faces[0].reverse(),[]],
    [m=>m.faces.push([...m.faces[0]]),[]],
    [m=>m.vertices[0].copy(m.vertices[1]),[]],
    [m=>{m.faces[0]=[0,1,2,4,3];},[]],
  ]){
    const m=load();edit(m);const before=m.clone();
    assert.equal(planVertexRelax(m,[4],marks,50,triangles).changed,false);
    assert.deepEqual(m.vertices,before.vertices);assert.deepEqual(m.faces,before.faces);
  }
});
