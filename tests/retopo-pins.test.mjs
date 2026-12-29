import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/retopo-runtime.mjs';
import {EditableMesh} from '../src/mesh.js';
const tap=(f,x,y)=>{f.pointer('pointerdown',x,y);f.pointer('pointerup',x,y);};
const guide=f=>f.field('#viewportWrap').children.find(e=>e.id==='retopoPinGuide');
const marks=f=>guide(f).innerHTML||'';
const count=f=>(marks(f).match(/data-pin=/g)||[]).length;
const snap=f=>JSON.stringify({vertices:f.state.mesh.vertices,faces:f.state.mesh.faces,groups:f.state.mesh.faceGroups,creases:[...f.state.mesh.creases],looseEdges:[...f.state.mesh.looseEdges],looseVertices:[...f.state.mesh.looseVertices]});
const xy=(f,id)=>{
 const p=f.state.mesh.vertices[id].clone().project(f.state.camera);
 return [400*(p.x+1),400*(1-p.y)];
};
function setup(){
 const f=fixture();assert(f.api.start());
 for(const p of [[300,350],[350,350],[350,400],[300,400]])tap(f,...p);
 const v=[[-.45,-.45,1],[0,-.45,1],[.45,-.45,1],[-.45,0,1],[.12,.10,1],[.45,0,1],[-.45,.45,1],[0,.45,1],[.45,.45,1]];
 f.state.mesh=new EditableMesh(v,[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7]]);
 f.state.mesh.ensureLooseTopology();f.manager.saveActive();
 f.field('#retopoPin').click();
 return f;
}
test('Pencil pin tap/toggle is session-only, visible, cancellable and ignores navigation',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length,p=xy(f,4);
 f.pointer('pointerdown',...p);f.pointer('pointercancel',...p);assert.equal(count(f),0);
 f.pointer('pointerdown',...p);const finger=f.pointer('pointerdown',p[0]+30,p[1],{pointerType:'touch',pointerId:17});assert.equal(finger.prevented,undefined);f.pointer('pointerup',...p);assert.equal(count(f),0);
 f.pointer('pointerdown',...p);f.pointer('pointermove',p[0]+20,p[1]);f.pointer('pointerup',p[0]+20,p[1]);assert.equal(count(f),0);
 tap(f,...p);assert.match(marks(f),/data-pin="4"/);assert.equal(count(f),1);assert.equal(f.field('#retopoPin').textContent,'Pin (1)');
 tap(f,...p);assert.equal(count(f),0);
 tap(f,...p);tap(f,...xy(f,0));assert.equal(count(f),2);f.field('#retopoClearPins').click();assert.equal(count(f),0);
 assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});
for(const tool of ['Smooth','Relax']){
 test('Retopo '+tool+' honors the actual pinned interior junction, then works when unpinned',()=>{
  const f=setup(),p=xy(f,4),before=snap(f),steps=f.h.undoStack.length,source=JSON.stringify(f.objects[0].mesh),old=f.state.mesh.vertices[4].clone();
  tap(f,...p);f.field('#retopo'+tool).click();assert.equal(count(f),1);
  f.pointer('pointerdown',...p);f.pointer('pointermove',p[0]+4,p[1]+3);f.pointer('pointerup',p[0]+4,p[1]+3);
  assert(f.state.mesh.vertices[4].equals(old));assert.equal(count(f),1);assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
  f.field('#retopoClearPins').click();f.pointer('pointerdown',...p);f.pointer('pointermove',p[0]+4,p[1]+3);f.pointer('pointerup',p[0]+4,p[1]+3);
  assert(!f.state.mesh.vertices[4].equals(old));assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),source);
 });
}
test('Direct Vertex drag refuses a pinned point; topology changes and session close discard temporary pins',()=>{
 const f=setup(),p=xy(f,4),before=snap(f),steps=f.h.undoStack.length;
 tap(f,...p);f.field('#retopoVertex').click();
 f.pointer('pointerdown',...p);f.pointer('pointermove',p[0]+15,p[1]);f.pointer('pointerup',p[0]+15,p[1]);assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);assert.equal(count(f),1);
 f.field('#retopoErase').click();const q=f.state.mesh.faceCenter(0).project(f.state.camera);tap(f,400*(q.x+1),400*(1-q.y));assert.equal(count(f),0);assert.equal(f.state.mesh.faces.length,3);
 f.history('undo');assert.equal(snap(f),before);f.field('#retopoPin').click();tap(f,...p);assert.equal(count(f),1);
 f.api.close();assert.equal(count(f),0);
});
test('Pins do not freeze unpinned direct Move and stale in-place topology never retains index pins',()=>{
 const f=setup(),p=xy(f,4),q=xy(f,0),old=f.state.mesh.vertices[4].clone(),corner=f.state.mesh.vertices[0].clone(),steps=f.h.undoStack.length;
 tap(f,...p);f.field('#retopoVertex').click();
 f.pointer('pointerdown',...q);f.pointer('pointermove',q[0]+6,q[1]);f.pointer('pointerup',q[0]+6,q[1]);
 assert(!f.state.mesh.vertices[0].equals(corner));assert(f.state.mesh.vertices[4].equals(old));assert.equal(count(f),1);assert.equal(f.h.undoStack.length,steps+1);
 // Even a same-count in-place corner permutation invalidates the exact context.
 f.state.mesh.faces[0].reverse();f.field('#retopoPin').click();f.pointer('pointerdown',...p);f.pointer('pointercancel',...p);
 assert.equal(count(f),0);
});
test('Pin refuses a vertex hidden behind the reference',()=>{
 const f=setup(),m=new EditableMesh([[-.36,-.36,-1],[.36,-.36,-1],[.36,.36,-1],[-.36,.36,-1]],[[0,1,2,3]]);
 m.ensureLooseTopology();f.state.mesh=m;f.manager.saveActive();
 const before=snap(f),steps=f.h.undoStack.length;tap(f,...xy(f,0));assert.equal(count(f),0);assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
