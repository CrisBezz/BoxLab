import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';

test('1350 Add proportions preview and size readout remain private; Apply keeps painted-ready UVs and exact history',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Sphere');
 const prior=JSON.stringify(r.draws.slice(r.draws.findLastIndex(d=>d.clear)));
 r.input('size-x',200);r.input('size-y',50);
 assert.match(r.readout(),/2 × 0.5 × 1 units/);
 assert.notEqual(JSON.stringify(r.draws.slice(r.draws.findLastIndex(d=>d.clear))),prior);
 assert.deepEqual(r.snapshot(),before);
 r.action('apply').click();
 const o=r.manager.objects.at(-1);const extent=k=>Math.max(...o.mesh.vertices.map(v=>v[k]))-Math.min(...o.mesh.vertices.map(v=>v[k]));
 assert.deepEqual(['x','y','z'].map(extent),[2,.5,1]);
 const uv=inspectImportedUV(o.mesh,o.glbPassthrough,meshTopologySignature);
 assert.equal(uv.state,'ready');assert.equal(uv.mappedFaces,o.mesh.faces.length);
 const after=r.snapshot();r.undo();assert.deepEqual(r.snapshot(),before);r.redo();assert.deepEqual(r.snapshot(),after);
});
test('1350 Plane stays planar, reset restores defaults and text does not get a second sizing system',()=>{
 const r=addObjectRuntime();r.open('Plane');assert(!r.find(n=>n.dataset.addSetting==='size-y'));
 r.input('size-x',300);assert.match(r.readout(),/3 × 0 × 1 units/);
 r.click('Reset proportions');assert.match(r.readout(),/1 × 0 × 1 units/);
 r.action('cancel').click();r.open('Text');assert(!r.find(n=>n.dataset.addSetting==='size-x'));
});
