import test from 'node:test';import assert from 'node:assert/strict';import {EditableMesh} from '../src/mesh.js';import {fixture} from './helpers/retopo-runtime.mjs';
const tap=(f,x,y)=>{f.pointer('pointerdown',x,y);f.pointer('pointerup',x,y);};
function setup(){const f=fixture();assert(f.api.start());for(const p of [[365,410],[405,410],[405,450],[365,450]])tap(f,...p);
 const x=[-.8,-.67,-.27,.3,.8],v=[...x.map(t=>[t,-.4,1]),...x.map(t=>[t,.4,1])];
 f.state.mesh=new EditableMesh(v,Array.from({length:4},(_,i)=>[i,i+1,i+6,i+5]));f.state.mesh.ensureLooseTopology();f.manager.saveActive();f.field('#retopoSpaceRim').click();return f;}
const snap=f=>JSON.stringify(f.state.mesh.clone());
const xy=(f,i)=>{const p=f.state.mesh.vertices[i].clone().project(f.state.camera);return [400*(p.x+1),400*(1-p.y)];};
function trace(f,path,end='pointerup'){const pts=path.map(i=>xy(f,i));f.pointer('pointerdown',...pts[0]);for(const p of pts.slice(1))f.pointer('pointermove',...p);if(end)f.pointer(end,...pts.at(-1));}
test('trace single straight rim has private preview, exact uniform spacing, one undo and leaves other vertices/reference untouched',()=>{
 const f=setup(),before=snap(f),old=f.state.mesh.clone(),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length;
 trace(f,[0,1,2,3,4],null);assert.match(f.field('#selectionStatus').textContent,/rim vertices spaced/);assert.equal(snap(f),before);
 f.pointer('pointercancel',...xy(f,4));assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
 trace(f,[0,1,2,3,4]);assert.equal(f.h.undoStack.length,steps+1);
 for(let i=0;i<5;i++)assert(Math.abs(f.state.mesh.vertices[i].x-(-.8+i*.4))<1e-8);
 for(const i of [0,4,5,6,7,8,9])assert(f.state.mesh.vertices[i].equals(old.vertices[i]));
 assert.deepEqual(f.state.mesh.faces,old.faces);assert.equal(JSON.stringify(f.objects[0].mesh),source);
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('pinned rim anchor partitions the path, unsafe shortcut and opposite interior drag leave mesh unchanged',()=>{
 const f=setup(),old=f.state.mesh.clone(),steps=f.h.undoStack.length;
 f.field('#retopoPin').click();tap(f,...xy(f,2));f.field('#retopoSpaceRim').click();trace(f,[0,1,2,3,4]);
 assert(f.state.mesh.vertices[2].equals(old.vertices[2]));assert(Math.abs(f.state.mesh.vertices[1].x-(-.535))<1e-8);assert(Math.abs(f.state.mesh.vertices[3].x-.265)<1e-8);assert.equal(f.h.undoStack.length,steps+1);
 assert.match(f.field('#retopoPin').textContent,/1/);const after=snap(f);
 trace(f,[0,9]);assert.equal(snap(f),after);assert.equal(f.h.undoStack.length,steps+1);
});
test('Mirror X locks the seam and spaces the positive editable rim only',()=>{
 const f=setup();for(const v of f.state.mesh.vertices)v.x+=.8;f.manager.saveActive();
 // A shorter independently authored half on the visible cube front.
 for(const v of f.state.mesh.vertices)v.x*=.5;f.manager.saveActive();
 f.objects[1].settings={mirror:{x:true,y:false,z:false},subd:false};const old=f.state.mesh.clone();
 trace(f,[0,1,2,3,4]);for(let i=0;i<5;i++)assert(Math.abs(f.state.mesh.vertices[i].x-i*.2)<1e-8);
 for(const i of [0,4,5,6,7,8,9])assert(f.state.mesh.vertices[i].equals(old.vertices[i]));
 assert.equal(f.field('#retopoPin').textContent,'Pin');
});
test('trace around a corner preserves its position and redistributes only its non-corner segment',()=>{
 const f=setup(),old=f.state.mesh.clone();trace(f,[0,1,2,3,4,9]);for(let i=0;i<5;i++)assert(Math.abs(f.state.mesh.vertices[i].x-(-.8+i*.4))<1e-8);
 for(const i of [4,9])assert(f.state.mesh.vertices[i].equals(old.vertices[i]));
});
test('a branching boundary junction refuses spacing atomically',()=>{
 const f=setup(),m=f.state.mesh,more=[...m.vertices.map(v=>v.toArray()),[-.31,-.8,1],[-.15,-.8,1],[-.15,-.65,1]];
 f.state.mesh=new EditableMesh(more,[...m.faces,[2,10,11,12]]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();const before=snap(f),steps=f.h.undoStack.length;
 trace(f,[0,1,2,3,4]);assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
