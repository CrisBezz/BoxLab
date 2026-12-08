import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {previewRuntime} from './helpers/dense-edit-runtime.mjs';
import {snapshot,volume} from './helpers/negative-extrude-runtime.mjs';
import {buildNegativeExtrude,validateThrough} from '../src/through-kernel.js';

const read=name=>{
 const project=JSON.parse(fs.readFileSync(new URL(`./fixtures/inward-asymmetric-${name}-1309.boxlab`,import.meta.url)));
 const s=project.objects[0].mesh;
 return new EditableMesh(s.vertices,s.faces,s.creases,s.faceGroups);
};
const depth=.16979248117399304;
const edge=(mesh,a,b)=>{
 const at=p=>mesh.vertices.findIndex(v=>v.distanceTo(new THREE.Vector3(...p))<1e-7);
 const x=at(a),y=at(b);
 return x>=0&&y>=0&&mesh.edges().some(e=>e.a===x&&e.b===y||e.a===y&&e.b===x);
};
test('1310 supplied asymmetric Group 1 corner follows diagonal displacement on both shoulders',()=>{
 const mesh=read('a'),ids=mesh.faceGroups.flatMap((g,i)=>g==='Group 1'?[i]:[]);
 assert.deepEqual(ids,[1,3,5]);
 const before=snapshot(mesh),cut=buildNegativeExtrude(mesh,ids,-depth);
 assert(cut.ok,cut.reason);
 const run=previewRuntime(mesh,ids);assert(run.begin());run.preview(-depth);
 assert(run.owner.drag().preview,run.owner.drag().failureReason);
 assert.equal(mesh.vertices.length,19);assert.equal(mesh.faces.length,16);
 assert(edge(mesh,[-.5,.5,.5],[-.5,.33020751882600696,.33020751882600696]));
 assert(edge(mesh,[.5,.5,-.5],[.33020751882600696,.33020751882600696,-.5]));
 for(const point of [[-.5,.5,.33020751882600696],[-.5,.33020751882600696,.5],[.33020751882600696,.5,-.5],[.5,.33020751882600696,-.5]]){
  assert(mesh.vertices.every(v=>v.distanceTo(new THREE.Vector3(...point))>1e-7),`redundant shoulder point ${point} must be gone`);
 }
 assert(validateThrough(mesh).ok);assert(Math.abs(volume(mesh)-volume(cut.mesh))<1e-8);
 // B is the user's finite-cut result; the new directional edges retile its
 // same vertices and displayed solid without moving or removing the shell.
 const supplied=read('b');assert.equal(supplied.vertices.length,cut.mesh.vertices.length);
 assert.equal(supplied.faces.length,cut.mesh.faces.length);
 const after=snapshot(mesh);run.finish();assert.equal(run.history.undoStack.length,1);
 const restored=run.history.undo(mesh);assert.equal(snapshot(restored),before);
 assert.equal(snapshot(run.history.redo(restored)),after);
});
test('1310 direction retile follows a rotated shell at another valid depth',()=>{
 const mesh=read('a'),ids=[1,3,5],angle=new THREE.Matrix4().makeRotationY(Math.PI/2);
 mesh.vertices.forEach(v=>v.applyMatrix4(angle));
 const distance=-.12,cut=buildNegativeExtrude(mesh,ids,distance);
 assert(cut.ok,cut.reason);
 const run=previewRuntime(mesh,ids);assert(run.begin());run.preview(distance);
 assert(run.owner.drag().preview,run.owner.drag().failureReason);
 assert.equal(mesh.vertices.length,19);assert.equal(mesh.faces.length,16);
 const rotate=p=>new THREE.Vector3(...p).applyMatrix4(angle).toArray();
 assert(edge(mesh,rotate([-.5,.5,.5]),rotate([-.5,.38,.38])));
 assert(edge(mesh,rotate([.5,.5,-.5]),rotate([.38,.38,-.5])));
 assert(validateThrough(mesh).ok);assert(Math.abs(volume(mesh)-volume(cut.mesh))<1e-8);
});
