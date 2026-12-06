import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {previewRuntime} from './helpers/dense-edit-runtime.mjs';
import {snapshot,volume} from './helpers/negative-extrude-runtime.mjs';
import {assemblyProfile} from './helpers/through-assembly-profile.mjs';
import {buildNegativeExtrude,validateThrough} from '../src/through-kernel.js';

const depth=.145991133853804;
const legacy=assemblyProfile({transform:s=>s.replace('trial=rebuildThreeFaceShoulders(before,trial,ids,eps);','')});
function raisedCorner(){
 const mesh=EditableMesh.cube(1),runtime=previewRuntime(mesh,[0,3,4]);
 assert(runtime.begin());runtime.preview(.1201646598059135);runtime.finish();
 mesh.faceGroups=mesh.faces.map((_,i)=>mesh.faceGroups[i]??null);
 return mesh;
}
const edge=(mesh,a,b)=>mesh.edges().some(({a:x,b:y})=>{
 const p=mesh.vertices[x],q=mesh.vertices[y];
 return p.distanceTo(a)<1e-7&&q.distanceTo(b)<1e-7||p.distanceTo(b)<1e-7&&q.distanceTo(a)<1e-7;
});
const area=mesh=>mesh.faces.reduce((sum,face)=>{
 for(let i=1;i<face.length-1;i++)sum+=mesh.vertices[face[i]].clone().sub(mesh.vertices[face[0]]).cross(mesh.vertices[face[i+1]].clone().sub(mesh.vertices[face[0]])).length()/2;
 return sum;
},0);

test('1304 supplied three-face corner keeps marked diagonals and removes three sliding seams',()=>{
 const before=raisedCorner(),original=snapshot(before),old=legacy.run('buildNegativeExtrude',before,[1,2,5],-depth).result;
 const result=buildNegativeExtrude(before,[1,2,5],-depth);
 assert(result.ok,result.reason);assert.equal(snapshot(before),original);assert(validateThrough(result.mesh).ok);
 assert.equal(result.mesh.vertices.length,26);assert.equal(result.mesh.faces.length,15);
 const joins=[
  [[-.5,-.5,-.5],[-.5,-.6201646598059135,-.6201646598059135]],
  [[.5,.5,-.5],[.6201646598059135,.5,-.6201646598059135]],
  [[.5,-.5,.5],[.6201646598059135,-.6201646598059135,.5]]
 ];
 const slides=[
  [[-.5,.5,-.5],[-.5,.5,-.6201646598059135]],
  [[.5,.5,.5],[.6201646598059135,.5,.5]],
  [[-.5,-.5,.5],[-.5,-.6201646598059135,.5]]
 ];
 for(const [a,b] of joins){assert(edge(old.mesh,new THREE.Vector3(...a),new THREE.Vector3(...b)));assert(edge(result.mesh,new THREE.Vector3(...a),new THREE.Vector3(...b)));}
 for(const [a,b] of slides){assert(edge(old.mesh,new THREE.Vector3(...a),new THREE.Vector3(...b)));assert.equal(edge(result.mesh,new THREE.Vector3(...a),new THREE.Vector3(...b)),false);}
 assert.ok(Math.abs(volume(result.mesh)-volume(old.mesh))<1e-9);
 assert.ok(Math.abs(area(result.mesh)-area(old.mesh))<1e-9,'displayed fan has the same surface area');
});

test('1304 clean shoulders survive rotation, scale and face labels; original cuts remain valid',()=>{
 const mesh=raisedCorner(),rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(.2,.4,.3));
 mesh.vertices.forEach(v=>v.multiplyScalar(2).applyQuaternion(rotation));
 mesh.faceGroups=mesh.faces.map((_,i)=>[0,3,4].includes(i)?'Cap':'Wall');
 const result=buildNegativeExtrude(mesh,[1,2,5],-depth*2);
 assert(result.ok,result.reason);assert(validateThrough(result.mesh).ok);
 assert.equal(result.mesh.faces.length,15);assert(result.mesh.faceGroups.includes('Cap'));
 const cube=EditableMesh.cube(),cut=buildNegativeExtrude(cube,[1,2,5],-.3);
 assert(cut.ok,cut.reason);assert(validateThrough(cut.mesh).ok);assert.equal(cut.mesh.faces.length,6);
});

test('1304 authored crease keeps its shoulder edge while other safe seams clean up',()=>{
 const mesh=raisedCorner();mesh.creases.set(mesh.edgeKey(3,9),.7);
 const result=buildNegativeExtrude(mesh,[1,2,5],-depth);
 assert(result.ok,result.reason);assert(validateThrough(result.mesh).ok);
 assert.equal(result.mesh.faces.length,16);
 assert.equal(result.mesh.creases.size,1);
 assert.equal([...result.mesh.creases.values()][0],.7);
 assert(edge(result.mesh,new THREE.Vector3(-.5,.5,-.5),new THREE.Vector3(-.5,.5,-.6201646598059135)));
});

test('1304 actual Face drag previews the clean corner and Undo/Redo restores both meshes',()=>{
 const mesh=raisedCorner(),original=snapshot(mesh),runtime=previewRuntime(mesh,[1,2,5]);
 assert(runtime.begin());runtime.preview(-depth);
 assert(runtime.owner.drag().preview,runtime.owner.drag().failureReason);
 assert(validateThrough(mesh).ok);assert.equal(mesh.faces.length,15);
 const applied=snapshot(mesh);runtime.finish();
 assert.equal(runtime.history.undoStack.length,1);
 const restored=runtime.history.undo(mesh);assert.equal(snapshot(restored),original);
 assert.equal(snapshot(runtime.history.redo(restored)),applied);
});
