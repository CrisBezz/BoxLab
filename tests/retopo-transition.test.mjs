import {applyMirror} from '../src/mirror.js';import test from 'node:test';import assert from 'node:assert/strict';import {EditableMesh} from '../src/mesh.js';import {fixture} from './helpers/retopo-runtime.mjs';
function setup(){
 const f=fixture();f.api.start();
 for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const v=[[-.45,-.54,1],[.45,-.54,1],[.45,-.24,1],[-.45,-.24,1],[-.45,.16,1],[-.15,.16,1],[.15,.16,1],[.45,.16,1],[-.45,.46,1],[-.15,.46,1],[.15,.46,1],[.45,.46,1]];
 f.state.mesh=new EditableMesh(v,[[0,1,2,3],[4,5,9,8],[5,6,10,9],[6,7,11,10]]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();f.field('#retopoTransition').click();return f;
}
const snap=f=>JSON.stringify(f.state.mesh.clone());
const mid=(f,a,b)=>{const p=f.state.mesh.vertices[a].clone().lerp(f.state.mesh.vertices[b],.5).project(f.state.camera);return [400*(p.x+1),400*(1-p.y)];};
test('1:3 transition previews and joins existing rims in four quads with two new interior vertices',()=>{
 const f=setup(),before=snap(f),old=f.state.mesh.clone(),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length;
 const a=mid(f,2,3),b=mid(f,5,6);f.pointer('pointerdown',...a);f.pointer('pointermove',...b);
 assert.match(f.field('#selectionStatus').textContent,/four quad transition/);assert.equal(snap(f),before);
 f.pointer('pointerup',...b);assert.equal(f.state.mesh.faces.length,8);assert.equal(f.state.mesh.vertices.length,14);
 assert.deepEqual(f.state.mesh.faces.slice(0,4),old.faces);assert.deepEqual(f.state.mesh.vertices.slice(0,12),old.vertices);
 for(const [a,b] of [[2,3],[4,5],[5,6],[6,7]])assert.equal(f.state.mesh.edges().find(e=>e.a===a&&e.b===b).faces.length,2);
 assert(f.state.mesh.faces.every(face=>face.length===4));assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),source);
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('1:3 transition refuses wrong target edge and cancels without mutation',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length;
 const a=mid(f,2,3),b=mid(f,5,6),wrong=mid(f,4,5);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...wrong);f.pointer('pointerup',...wrong);assert.equal(snap(f),before);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointercancel',...b);assert.equal(snap(f),before);
 assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});

for(const axis of ['x','y','z'])test('1:3 transition preserves exact mirrored '+axis+' seam and native welding',()=>{
 const tf=v=>axis==='y'?[-v[1],v[0],v[2]]:axis==='z'?[v[2],v[1],-v[0]]:v;
 const f=fixture();const camera=f.state.camera;camera.position.set(...tf([0,0,5]));camera.up.set(...tf([0,1,0]));camera.lookAt(0,0,0);camera.updateMatrixWorld();f.api.start();
 for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const v=[[0,-.54,1],[.9,-.54,1],[.9,-.24,1],[0,-.24,1],[0,.16,1],[.3,.16,1],[.6,.16,1],[.9,.16,1],[0,.46,1],[.3,.46,1],[.6,.46,1],[.9,.46,1]].map(tf);
 f.state.mesh=new EditableMesh(v,[[0,1,2,3],[4,5,9,8],[5,6,10,9],[6,7,11,10]]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();f.objects[1].settings={mirror:{[axis]:true},subd:false};f.field('#retopoTransition').click();
 const a=mid(f,2,3),b=mid(f,5,6);f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointerup',...b);
 assert.equal(f.state.mesh.faces.length,8);assert.equal(f.state.mesh.vertices.length,14);
 const evaluated=applyMirror(f.state.mesh,{[axis]:true});assert.equal(evaluated.faces.length,16);assert.equal(evaluated.vertices.length,24);
 assert.equal(evaluated.edges().filter(e=>e.faces.length===2&&evaluated.vertices[e.a][axis]===0&&evaluated.vertices[e.b][axis]===0).length,3);
});
