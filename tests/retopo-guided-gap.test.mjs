import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {fixture} from './helpers/retopo-runtime.mjs';
const snap=f=>JSON.stringify(f.state.mesh.clone());
function setup(n,mirror=false){
 const f=fixture();assert(f.api.start());for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const center=mirror?.5:0,scale=mirror?.42:1;
 const ring=r=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return [center+scale*r*Math.cos(a),scale*r*Math.sin(a),1];});
 f.state.mesh=new EditableMesh([...ring(.43),...ring(.8)],Array.from({length:n},(_,i)=>[i+n,(i+1)%n+n,(i+1)%n,i]));f.state.mesh.ensureLooseTopology();f.manager.saveActive();
 if(mirror)f.objects[1].settings={mirror:{x:true,y:false,z:false},subd:false};
 f.field('#retopoFillGap').click();
 const pt=f.state.mesh.vertices[0].clone().set(center,0,1).project(f.state.camera);return {f,p:[400*(1+pt.x),400*(1-pt.y)]};
}
for(const n of [6,8,10,12,14,16])test('guided '+n+'-edge gap private preview and valid welded quads',()=>{
 const {f,p}=setup(n),before=snap(f),steps=f.h.undoStack.length,ref=JSON.stringify(f.objects[0].mesh);
 f.pointer('pointerdown',...p);assert.match(f.field('#selectionStatus').textContent,/projected quads/);
 assert.equal(snap(f),before);f.pointer('pointercancel',...p);assert.equal(snap(f),before);
 f.pointer('pointerdown',...p);f.pointer('pointerup',...p);assert.equal(snap(f),before);
 f.field('#retopoApplyPatch').click();assert.equal(f.state.mesh.faces.length,n+n/2);assert.equal(f.state.mesh.vertices.length,2*n+1);assert.equal(f.state.mesh.looseVertices.size,0);
 assert(f.state.mesh.faces.every(x=>x.length===4));assert(f.state.mesh.edges().every(e=>e.faces.length<=2));
 assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),ref);const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('odd perimeter, exterior tap, occupied face, and invalid center are refused',()=>{
 const {f,p}=setup(7),before=snap(f),steps=f.h.undoStack.length;
 f.pointer('pointerdown',...p);f.pointer('pointerup',...p);f.field('#retopoApplyPatch').click();assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
 const q=setup(8),old=snap(q.f);
 q.f.pointer('pointerdown',...q.p);q.f.pointer('pointermove',...q.p.map((p,i)=>p+(i?0:250)));q.f.pointer('pointerup',...q.p.map((p,i)=>p+(i?0:250)));
 q.f.field('#retopoApplyPatch').click();assert.equal(snap(q.f),old);
});
test('Mirror X reflects the gap preview, only authored vertices are changed',()=>{
 const {f,p}=setup(8,true),old=snap(f);
 f.pointer('pointerdown',...p);assert.match(f.field('#selectionStatus').textContent,/projected quads/);
 f.pointer('pointerup',...p);f.field('#retopoApplyPatch').click();
 assert.equal(f.state.mesh.faces.length,12);assert.equal(f.state.mesh.vertices.length,17);assert(f.state.mesh.vertices.every(v=>v.x>0));
 f.history('undo');assert.equal(snap(f),old);
});
