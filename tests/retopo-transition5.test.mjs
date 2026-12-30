import {applyMirror} from '../src/mirror.js';import test from 'node:test';import assert from 'node:assert/strict';import {EditableMesh} from '../src/mesh.js';import {fixture} from './helpers/retopo-runtime.mjs';
function setup(axis=null){
 const f=fixture(),tf=v=>axis==='y'?[-v[1],v[0],v[2]]:axis==='z'?[v[2],v[1],-v[0]]:v;
 const camera=f.state.camera;camera.position.set(...tf([0,0,5]));camera.up.set(...tf([0,1,0]));camera.lookAt(0,0,0);camera.updateMatrixWorld();
 f.api.start();for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const x=axis?0:-.45,step=.18;
 const v=[[x,-.54,1],[x+.9,-.54,1],[x+.9,-.24,1],[x,-.24,1]];
 for(const y of [.35,.65])for(let i=0;i<6;i++)v.push([x+i*step,y,1]);
 f.state.mesh=new EditableMesh(v.map(tf),[[0,1,2,3],...Array.from({length:5},(_,i)=>[4+i,5+i,11+i,10+i])]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();
 if(axis)f.objects[1].settings={mirror:{[axis]:true},subd:false};f.field('#retopoTransition5').click();return f;
}
const snap=f=>JSON.stringify(f.state.mesh.clone());
const mid=(f,a,b)=>{const p=f.state.mesh.vertices[a].clone().lerp(f.state.mesh.vertices[b],.5).project(f.state.camera);return [400*(p.x+1),400*(1-p.y)];};
test('1:5 private seven-quad transition preserves existing native topology, vertices and reference',()=>{
 const f=setup(),old=f.state.mesh.clone(),before=snap(f),ref=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length,a=mid(f,2,3),b=mid(f,6,7);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...b);assert.match(f.field('#selectionStatus').textContent,/seven quad transition/);assert.equal(snap(f),before);
 f.pointer('pointerup',...b);assert.equal(f.state.mesh.faces.length,13);assert.equal(f.state.mesh.vertices.length,20);
 assert.deepEqual(f.state.mesh.faces.slice(0,6),old.faces);assert.deepEqual(f.state.mesh.vertices.slice(0,16),old.vertices);
 for(const [a,b] of [[2,3],[4,5],[5,6],[6,7],[7,8],[8,9]])assert.equal(f.state.mesh.edges().find(e=>e.a===a&&e.b===b).faces.length,2);
 assert(f.state.mesh.faces.every(face=>face.length===4));assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),ref);
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('1:5 rejects incomplete or wrong centre and cancellation atomically',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length,a=mid(f,2,3),b=mid(f,6,7),wrong=mid(f,5,6);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...wrong);f.pointer('pointerup',...wrong);assert.equal(snap(f),before);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointercancel',...b);assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});
for(const axis of ['x','y','z'])test('1:5 retains exact '+axis+' mirrored seam',()=>{
 const f=setup(axis),a=mid(f,2,3),b=mid(f,6,7);f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointerup',...b);
 assert.equal(f.state.mesh.faces.length,13);const evaluated=applyMirror(f.state.mesh,{[axis]:true});assert.equal(evaluated.faces.length,26);assert.equal(evaluated.vertices.length,36);
 assert.equal(evaluated.edges().filter(e=>e.faces.length===2&&evaluated.vertices[e.a][axis]===0&&evaluated.vertices[e.b][axis]===0).length,3);
});
test('1:5 leaves painted and evaluated retopo patches unchanged',()=>{
 for(const property of ['colourPaint','subd']){
  const f=setup(),edit=f.objects[1];
  if(property==='subd')edit.settings={subd:true};else edit[property]={};
  const before=snap(f),steps=f.h.undoStack.length,a=mid(f,2,3),b=mid(f,6,7);
  f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointerup',...b);
  assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
 }
});
