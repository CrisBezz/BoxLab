import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';import {applyMirror} from '../src/mirror.js';
import {fixture} from './helpers/retopo-runtime.mjs';
const setup=()=>{
 const f=fixture();f.api.start();
 for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 assert.equal(f.state.mesh.faces.length,1);
 f.field('#retopoExtend').click();return f;
};
const snap=f=>JSON.stringify(f.state.mesh.clone());
test('direct edge extension previews a two-quad strip caged to reference and commits once',()=>{
 const f=setup(),before=snap(f),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length;
 f.pointer('pointerdown',385,410);f.pointer('pointermove',385,330);
 assert.match(f.field('#selectionStatus').textContent,/2 quads/);assert.equal(snap(f),before);
 f.pointer('pointerup',385,330);assert.equal(f.state.mesh.faces.length,3);assert.equal(f.state.mesh.vertices.length,8);assert.equal(f.h.undoStack.length,steps+1);
 assert.equal(JSON.stringify(f.objects[0].mesh),source);
 assert(f.state.mesh.edges().every(e=>e.faces.length<=2));
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('inward, off-reference, cancelled, and touch starts leave original patch intact',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length;
 for(const end of [[385,450],[385,0],[450,330]]){
   f.pointer('pointerdown',385,410);f.pointer('pointermove',...end);f.pointer('pointerup',...end);
   assert.equal(snap(f),before);
 }
 f.pointer('pointerdown',385,410);f.pointer('pointermove',385,330);f.pointer('pointercancel',385,330);assert.equal(snap(f),before);
 f.pointer('pointerdown',385,410,{pointerType:'touch'});f.pointer('pointerup',385,330,{pointerType:'touch'});assert.equal(snap(f),before);
 assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});

const xy=(f,p)=>{const v=p.clone().project(f.state.camera);return [400*(v.x+1),400*(1-v.y)];};
test('strip extension preserves pinned seed geometry and clears pins only on actual topology commit',()=>{
 const f=setup(),point=xy(f,f.state.mesh.vertices[0]);
 f.field('#retopoPin').click();f.pointer('pointerdown',...point);f.pointer('pointerup',...point);
 assert.equal(f.field('#retopoPin').textContent,'Pin (1)');
 f.field('#retopoExtend').click();const initial=f.state.mesh.vertices.map(v=>v.toArray());
 f.pointer('pointerdown',385,410);f.pointer('pointermove',385,330);f.pointer('pointercancel',385,330);
 assert.equal(f.field('#retopoPin').textContent,'Pin (1)');
 f.pointer('pointerdown',385,410);f.pointer('pointermove',385,330);f.pointer('pointerup',385,330);
 assert.equal(f.field('#retopoPin').textContent,'Pin');
 assert.deepEqual(f.state.mesh.vertices.slice(0,4).map(v=>v.toArray()),initial);
});
test('strip extension refuses collision with separate visible patch',()=>{
 const f=setup(),m=f.state.mesh,offset=m.vertices[1].clone().sub(m.vertices[0]);
 const v=m.vertices[0].clone();const vertices=[...m.vertices.map(v=>v.toArray()),...[[-.02,.19],[.02,.19],[.02,.25],[-.02,.25]].map(([x,y])=>[v.x+offset.x/2+x,v.y+y,1])];
 f.state.mesh=new EditableMesh(vertices,[...m.faces.map(f=>[...f]),[4,5,6,7]]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();
 const before=snap(f),steps=f.h.undoStack.length;
 f.pointer('pointerdown',385,410);f.pointer('pointermove',385,330);f.pointer('pointerup',385,330);
 assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
test('Mirror X extends a seam-reaching half patch without changing the native seam or crossing it',()=>{
 const f=setup();f.state.mesh=new EditableMesh([[0,-.25,1],[.25,-.25,1],[.25,0,1],[0,0,1]],[[0,1,2,3]]);
 f.state.mesh.ensureLooseTopology();f.manager.saveActive();f.objects[1].settings={mirror:{x:true,y:false,z:false},subd:false};
 const mesh=f.state.mesh,seed=mesh.vertices[2].clone().lerp(mesh.vertices[3],.5),start=xy(f,seed);
 const end=xy(f,seed.clone().setY(.5));
 f.pointer('pointerdown',...start);f.pointer('pointermove',...end);f.pointer('pointerup',...end);
 assert.equal(f.state.mesh.faces.length,3,f.field('#selectionStatus').textContent);
 assert(f.state.mesh.vertices.every(v=>v.x>=-1e-8));
 const mirrored=applyMirror(f.state.mesh,{x:true});
 assert.equal(mirrored.faces.length,6);
 assert.equal(mirrored.edges().filter(e=>e.faces.length===2&&Math.abs(mirrored.vertices[e.a].x)<1e-8&&Math.abs(mirrored.vertices[e.b].x)<1e-8).length,3);
 const leftEdge=xy(f,f.state.mesh.vertices[0].clone().lerp(f.state.mesh.vertices[3],.5));
 const before=snap(f);f.pointer('pointerdown',...leftEdge);f.pointer('pointermove',leftEdge[0]-50,leftEdge[1]);f.pointer('pointerup',leftEdge[0]-50,leftEdge[1]);assert.equal(snap(f),before);
});
