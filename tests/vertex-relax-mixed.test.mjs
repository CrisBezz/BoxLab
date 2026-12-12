import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Triangle,Vector3} from 'three';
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
test('curved mixed fans need both options; every moved point lies on its original patch and the rim remains fixed',()=>{
  const mesh=load('vertex-relax-1321-curved-mixed'),before=mesh.clone();
  assert.equal(planVertexRelax(mesh,[17],[],50,triangles).changed,false);
  assert.equal(planVertexRelax(mesh,[17],[],50,{followSurface:true}).changed,false);
  const opts={includeTriangles:true,followSurface:true};
  const selected=planVertexRelax(mesh,[17],[],50,opts);
  assert.deepEqual(selected.positions?.map(([i])=>i),[17]);
  assert.notEqual(selected.positions[0][1].z,mesh.vertices[17].z);
  const whole=planWholeModelRelax(mesh,[],50,opts);
  assert(whole.positions?.length>1);
  for(const [i,p] of whole.positions){
    assert(i%7>0&&i%7<6&&i>=7&&i<28);
    const incident=mesh.faces.filter(f=>f.includes(i));
    const hit=new Vector3();
    assert(incident.some(f=>f.slice(1,-1).some((j,k)=>
      new Triangle(mesh.vertices[f[0]],mesh.vertices[j],mesh.vertices[f[k+2]]).closestPointToPoint(p,hit).distanceToSquared(p)<1e-18)));
  }
  assert.deepEqual(mesh.vertices,before.vertices);
  assert.deepEqual(mesh.faces,before.faces);
  assert.equal(planVertexRelax(mesh,[17],[[17,18]],50,opts).changed,false);
  mesh.vertices[9].z+=3;
  assert.equal(planVertexRelax(mesh,[17],[],50,opts).changed,false);
});
