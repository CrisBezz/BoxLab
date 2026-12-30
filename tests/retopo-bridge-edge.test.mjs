import test from 'node:test';import assert from 'node:assert/strict';import {EditableMesh} from '../src/mesh.js';import {fixture} from './helpers/retopo-runtime.mjs';
const setup=()=>{
 const f=fixture();f.api.start();
 for(const p of [[365,410],[405,410],[405,450],[365,450]]){f.pointer('pointerdown',...p);f.pointer('pointerup',...p);}
 const v=[[-.15,-.54,1],[.15,-.54,1],[.15,-.24,1],[-.15,-.24,1],[-.15,.06,1],[.15,.06,1],[.15,.36,1],[-.15,.36,1]];
 f.state.mesh=new EditableMesh(v,[[0,1,2,3],[4,5,6,7]]);f.state.mesh.ensureLooseTopology();f.manager.saveActive();f.field('#retopoBridge').click();return f;
};
const snap=f=>JSON.stringify(f.state.mesh.clone());
const xy=(f,p)=>{const v=p.clone().project(f.state.camera);return [400*(v.x+1),400*(1-v.y)];};
const mid=(f,a,b)=>xy(f,f.state.mesh.vertices[a].clone().lerp(f.state.mesh.vertices[b],.5));
test('edge-to-edge bridge previews then joins two exact boundaries without adding vertices in one history',()=>{
 const f=setup(),before=snap(f),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length;
 const a=mid(f,2,3),b=mid(f,4,5);f.pointer('pointerdown',...a);f.pointer('pointermove',...b);
 assert.match(f.field('#selectionStatus').textContent,/one quad bridge/);assert.equal(snap(f),before);
 f.pointer('pointerup',...b);assert.equal(f.state.mesh.faces.length,3);assert.equal(f.state.mesh.vertices.length,8);
 assert.equal(f.state.mesh.edges().filter(e=>e.faces.length===2).length,2);assert.equal(f.h.undoStack.length,steps+1);
 assert.equal(JSON.stringify(f.objects[0].mesh),source);
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('bridge rejects non-facing edges and cancels a private preview without mutation',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length;
 const a=mid(f,2,3),b=mid(f,4,5),wrong=mid(f,6,7);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...wrong);f.pointer('pointerup',...wrong);assert.equal(snap(f),before);
 f.pointer('pointerdown',...a);f.pointer('pointermove',...b);f.pointer('pointercancel',...b);assert.equal(snap(f),before);
 assert.equal(f.h.undoStack.length,steps);assert.equal(f.state.controls.enabled,true);
});
