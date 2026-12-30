import test from 'node:test';import assert from 'node:assert/strict';import {EditableMesh} from '../src/mesh.js';import {applyMirror} from '../src/mirror.js';import {fixture} from './helpers/retopo-runtime.mjs';
function setup(gap=.065,axis=null){
 const tf=v=>axis==='y'?[-v[1],v[0],v[2]]:axis==='z'?[v[2],v[1],-v[0]]:v;
 const f=fixture();const c=f.state.camera;c.position.set(...tf([0,0,5]));c.up.set(...tf([0,1,0]));c.lookAt(0,0,0);c.updateMatrixWorld();f.api.start();
 for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const v=[[0,-.54,1],[.38,-.54,1],[.38,-.24,1],[0,-.24,1],[0,-.24+gap,1],[.38,-.24+gap,1],[.38,.36,1],[0,.36,1]].map(tf);
 f.state.mesh=new EditableMesh(v,[[0,1,2,3],[4,5,6,7]]);f.state.mesh.faceGroups=['a','b'];f.state.mesh.creases.set(f.state.mesh.edgeKey(2,3),.75);f.state.mesh.ensureLooseTopology();f.manager.saveActive();
 if(axis)f.objects[1].settings={mirror:{[axis]:true},subd:false};
 f.field('#retopoWeld').click();return f;
}
const snap=f=>JSON.stringify(f.state.mesh.clone());
const xy=(f,p)=>{const q=p.clone().project(f.state.camera);return [400*(q.x+1),400*(1-q.y)];};
const mid=(f,a,b)=>xy(f,f.state.mesh.vertices[a].clone().lerp(f.state.mesh.vertices[b],.5));
const gesture=(f,a,b,terminal='pointerup')=>{f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer(terminal,...b);};
test('Weld edges previews private exact target seam then welds two endpoint pairs, retaining quads, facegroups and crease',()=>{
 const f=setup(),before=snap(f),old=f.state.mesh.clone(),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length,a=mid(f,2,3),b=mid(f,4,5);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...b);
 assert.match(f.field('#selectionStatus').textContent,/two endpoint weld/);assert.equal(snap(f),before);
 f.pointer('pointerup',...b);
 const m=f.state.mesh;assert.equal(m.vertices.length,6);assert.equal(m.faces.length,2);assert(m.faces.every(face=>face.length===4));
 for(const i of [0,1,4,5,6,7])assert(m.vertices.some(v=>v.equals(old.vertices[i])));
 assert.deepEqual(m.faceGroups,['a','b']);const seam=m.edges().filter(e=>e.faces.length===2);assert.equal(seam.length,1);assert.equal(m.creases.get(m.edgeKey(seam[0].a,seam[0].b)),.75);assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),source);
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('Weld refuses wide gap, wrong edge, source pin and cancellation atomically',()=>{
 const wide=setup(.25),before=snap(wide);gesture(wide,mid(wide,2,3),mid(wide,4,5));assert.equal(snap(wide),before);
 const f=setup(),original=snap(f),steps=f.h.undoStack.length,a=mid(f,2,3),b=mid(f,4,5);
 gesture(f,a,mid(f,6,7));assert.equal(snap(f),original);
 gesture(f,a,b,'pointercancel');assert.equal(snap(f),original);
 f.field('#retopoPin').click();const q=xy(f,f.state.mesh.vertices[2]);f.pointer('pointerdown',...q);f.pointer('pointerup',...q);f.field('#retopoWeld').click();gesture(f,a,b);
 assert.equal(snap(f),original);assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});
for(const axis of ['x','y','z'])test('Weld native '+axis+' mirrored seam remains manifold and exact',()=>{
 const f=setup(.065,axis);gesture(f,mid(f,2,3),mid(f,4,5));assert.equal(f.state.mesh.vertices.length,6);
 const m=applyMirror(f.state.mesh,{[axis]:true});assert.equal(m.faces.length,4);assert.equal(m.vertices.length,9);assert.equal(m.edges().filter(e=>e.faces.length===2).length,4);
});
test('Weld refuses a disconnected extra fan at either endpoint even when edge ownership is legal',()=>{
 const f=setup(),m=f.state.mesh;
 m.vertices.push(...[[-.30,-.16,1],[-.45,-.16,1],[-.45,-.175,1]].map(p=>m.vertices[0].clone().fromArray(p)));
 m.faces.push([4,8,9,10]);m.faceGroups.push(null);f.manager.saveActive();
 const before=snap(f),steps=f.h.undoStack.length;
 gesture(f,mid(f,2,3),mid(f,4,5));
 assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
test('Weld rejects mapped patch before any edit or history mutation',()=>{
 const f=setup(),m=f.state.mesh;f.objects[1].glbPassthrough={uvs:[]};
 const before=snap(f),steps=f.h.undoStack.length;gesture(f,mid(f,2,3),mid(f,4,5));assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
