import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {previewRuntime} from './helpers/dense-edit-runtime.mjs';
import {snapshot,volume} from './helpers/negative-extrude-runtime.mjs';
import {buildNegativeExtrude,validateThrough} from '../src/through-kernel.js';
import {connectedInwardIfEquivalent} from '../src/connected-inward-parity.js';

const depth=.145991133853804;
function userGroup1(){
 const project=JSON.parse(fs.readFileSync(new URL('./fixtures/inward-group1-1305.boxlab',import.meta.url)));
 const source=project.objects[0].mesh;
 const mesh=new EditableMesh(source.vertices,source.faces,source.creases,source.faceGroups);
 return {mesh,ids:mesh.faceGroups.flatMap((group,i)=>group==='Group 1'?[i]:[])};
}
test('1305 supplied Group1 project follows inward direction without shoulder seams',()=>{
 const {mesh,ids}=userGroup1();assert.deepEqual(ids,[1,3,5]);
 const original=snapshot(mesh),cut=buildNegativeExtrude(mesh,ids,-depth);
 assert(cut.ok,cut.reason);const r=previewRuntime(mesh,ids);assert(r.begin());r.preview(-depth);
 assert(r.owner.drag().preview,r.owner.drag().failureReason);
 assert.equal(mesh.vertices.length,22);assert.equal(mesh.faces.length,18);
 assert(mesh.faces.slice(12).every(f=>f.length===4));
 const bridges=mesh.edges().filter(e=>e.a<15&&e.b>=15||e.b<15&&e.a>=15);
 assert.equal(bridges.length,6,'each boundary corner has one edge along the inward drag');
 for(const e of bridges){
  const from=mesh.vertices[Math.min(e.a,e.b)],to=mesh.vertices[Math.max(e.a,e.b)];
  const delta=to.clone().sub(from);
  assert(delta.length()>depth*.99&&delta.length()<depth*1.74);
  assert(delta.x<=1e-8&&delta.y<=1e-8&&delta.z<=1e-8);
 }
 assert(validateThrough(mesh).ok);assert.ok(Math.abs(volume(mesh)-volume(cut.mesh))<1e-8);
 const changed=snapshot(mesh);r.finish();const restored=r.history.undo(mesh);assert.equal(snapshot(restored),original);
 assert.equal(snapshot(r.history.redo(restored)),changed);
});
function beforeCorner(){
 const mesh=EditableMesh.cube(1),r=previewRuntime(mesh,[0,3,4]);
 assert(r.begin());r.preview(.1201646598059135);r.finish();
 mesh.faceGroups=mesh.faces.map((_,i)=>mesh.faceGroups[i]??null);
 return mesh;
}
function hasEdge(mesh,a,b){
 const index=p=>mesh.vertices.findIndex(v=>v.distanceTo(new THREE.Vector3(...p))<1e-7),x=index(a),y=index(b);
 return x>=0&&y>=0&&mesh.edges().some(e=>e.a===x&&e.b===y||e.a===y&&e.b===x);
}
test('1305 real three-face inward drag uses longitudinal connected walls with exact cut surface',()=>{
 const mesh=beforeCorner(),before=snapshot(mesh),cut=buildNegativeExtrude(mesh,[1,2,5],-depth);
 assert(cut.ok,cut.reason);assert.equal(cut.mesh.vertices.length,26);
 const r=previewRuntime(mesh,[1,2,5]);assert(r.begin());r.preview(-depth);
 assert(r.owner.drag().preview,r.owner.drag().failureReason);
 assert.equal(snapshot(beforeCorner()),before,'fixture is deterministic');
 assert.equal(mesh.vertices.length,22);assert.equal(mesh.faces.length,18);
 assert(mesh.faces.slice(12).every(face=>face.length===4),'six side walls follow region boundary');
 assert(hasEdge(mesh,[-.5,.5,-.5],[-.354008866146196,.354008866146196,-.5]));
 assert(hasEdge(mesh,[.5,.5,.5],[.5,.354008866146196,.354008866146196]));
 assert(hasEdge(mesh,[-.5,-.5,.5],[-.354008866146196,-.5,.354008866146196]));
 assert(validateThrough(mesh).ok);assert.ok(Math.abs(volume(mesh)-volume(cut.mesh))<1e-8);
 const after=snapshot(mesh);r.finish();assert.equal(r.history.undoStack.length,1);
 const restored=r.history.undo(mesh);assert.equal(snapshot(restored),before);
 assert.equal(snapshot(r.history.redo(restored)),after);
});

test('1305 parity refuses altered side walls and leaves unrelated inward cuts on the original kernel',()=>{
 const mesh=beforeCorner(),cut=buildNegativeExtrude(mesh,[1,2,5],-depth);
 const bad=(candidate,ids,distance)=>{candidate.extrudeFaceRegion?.(ids,distance);candidate.vertices[0].x+=.1;return{regionCount:1};};
 assert.equal(connectedInwardIfEquivalent(mesh,[1,2,5],-depth,cut,bad),null);
 const cube=EditableMesh.cube(),r=previewRuntime(cube,[1,2,5]);assert(r.begin());r.preview(-.3);
 assert(r.owner.drag().preview);assert.equal(cube.faces.length,6);
});
