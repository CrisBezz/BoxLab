import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {gizmoFalloffWeights as weights} from '../src/gizmo-falloff-weights.js';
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
