import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {previewRuntime} from './helpers/dense-edit-runtime.mjs';
import {snapshot,volume} from './helpers/negative-extrude-runtime.mjs';
import {buildNegativeExtrude,validateThrough} from '../src/through-kernel.js';

function raisedCorner(){
 const mesh=EditableMesh.cube(1),r=previewRuntime(mesh,[0,3,4]);
 assert(r.begin());r.preview(.1201646598059135);r.finish();return mesh;
}
test('failed 1304 post-cut shoulder rewrite is withdrawn from finite kernel',()=>{
 const mesh=raisedCorner(),before=snapshot(mesh);
 const cut=buildNegativeExtrude(mesh,[1,2,5],-.145991133853804);
 assert(cut.ok,cut.reason);assert.equal(snapshot(mesh),before);
 assert(validateThrough(cut.mesh).ok);assert.equal(cut.mesh.vertices.length,26);
 assert.equal(cut.mesh.faces.length,18);
 assert(Math.abs(volume(mesh)-volume(cut.mesh))>1e-5);
});
test('ordinary cube inward cut remains accepted after restoring finite kernel',()=>{
 const cube=EditableMesh.cube(),cut=buildNegativeExtrude(cube,[1,2,5],-.3);
 assert(cut.ok,cut.reason);assert(validateThrough(cut.mesh).ok);
 assert.equal(cut.mesh.faces.length,6);
});
