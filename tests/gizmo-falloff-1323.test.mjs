import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {gizmoFalloffWeights as weights,gizmoFalloffDistances,weightsInRadius,falloffRadiusAt} from '../src/gizmo-falloff-weights.js';
test('falloff follows mesh edges, is full at every seed and zero at the radius or on a nearby disconnected shell',()=>{
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,.01,.01],[1,.01,.01],[1,1,.01],[0,1,.01]],[[0,1,2,3],[4,5,6,7]]);
 const w=weights(mesh,[0,0],2);
 assert.equal(w.get(0),1);assert.equal(w.get(1),.5);assert.equal(w.get(3),.5);
 assert(!w.has(2),'quad triangulation does not shortcut the surface path');
 assert(!w.has(4),'nearby disconnected shell stays put');
 const multi=weights(mesh,[0,2],2);
 assert.equal(multi.get(0),1);assert.equal(multi.get(2),1);
 assert.equal(multi.get(1),.5);
 assert.equal(weights(mesh,[9],2),null);assert.equal(weights(mesh,[0],0),null);
 assert.equal(weights({vertices:{length:20001},faces:[],edges(){throw Error('budget exceeded');}},[0],2),null);
});

test('cached slider preview has exact transform weights and preserves reach on scaled copies',()=>{
 const poly=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],faces=[[0,1,2,3]],mesh=new EditableMesh(poly,faces);
 const wide=gizmoFalloffDistances(mesh,[0],falloffRadiusAt(Math.SQRT2,100));
 assert.deepEqual([...weightsInRadius(wide,0)],[[0,1]]);
 for(const level of [1,35,75,90,100]){
  const radius=falloffRadiusAt(Math.SQRT2,level);
  const plan=weightsInRadius(wide,radius);
  assert.deepEqual(plan,weights(mesh,[0],radius));
  const scaled=new EditableMesh(poly.map(p=>p.map(v=>v*3)),faces);
  const copy=weights(scaled,[0],falloffRadiusAt(Math.SQRT2*3,level));
  assert.deepEqual([...copy.keys()],[...plan.keys()]);
  for(const [i,w] of plan)assert(Math.abs(copy.get(i)-w)<1e-12);
 }
});
