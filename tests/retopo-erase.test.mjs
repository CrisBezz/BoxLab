import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/retopo-runtime.mjs';
import {EditableMesh} from '../src/mesh.js';

const snap=f=>JSON.stringify(f.state.mesh);
const preview=f=>f.field('#viewportWrap').children.find(v=>v.id==='retopoQuadGuide')?.innerHTML||'';
const tap=(f,x,y)=>{f.pointer('pointerdown',x,y);f.pointer('pointerup',x,y);};
function setup(){
 const f=fixture();assert(f.api.start());
 for(let i=0;i<3;i++)for(const [x,y] of [[300+i*50,350],[350+i*50,350],[350+i*50,400],[300+i*50,400]])tap(f,x,y);
 assert.equal(f.state.mesh.faces.length,3);
 f.state.mesh.faceGroups=['A','B','C'];
 const m=f.state.mesh,last=m.faces[2],first=m.faces[0];
 m.creases.set(m.edgeKey(last[1],last[2]),.65);m.creases.set(m.edgeKey(first[0],first[1]),.4);
 f.manager.saveActive();
 f.field('#retopoErase').click();
 return f;
}
test('Erase Pencil stroke previews multiple actual faces and commits once, preserving source, surviving face label and crease',()=>{
 const f=setup(),before=snap(f),source=JSON.stringify(f.objects[0].mesh),steps=f.h.undoStack.length;
 f.pointer('pointerdown',325,375);assert.match(preview(f),/#e95762/);assert.equal(snap(f),before);
 f.pointer('pointermove',375,375);assert.equal((preview(f).match(/<polygon /g)||[]).length,2);assert.equal(snap(f),before);
 f.pointer('pointerup',375,375);assert.equal(f.state.mesh.faces.length,1);assert.equal(f.state.mesh.vertices.length,4);
 assert.deepEqual(Array.from(f.state.mesh.faceGroups),['C']);assert.deepEqual([...f.state.mesh.creases.values()],[.65]);
 assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),source);assert.equal(preview(f),'');
 const after=snap(f);f.history('undo');assert.equal(snap(f),before);f.history('redo');assert.equal(snap(f),after);
});
test('Erase cancellation, navigation, background and protected UV targets never mutate or consume an Undo',()=>{
 const f=setup(),before=snap(f),steps=f.h.undoStack.length;
 f.pointer('pointerdown',325,375);f.pointer('pointermove',375,375);f.pointer('pointercancel',375,375);
 assert.equal(snap(f),before);assert.equal(preview(f),'');assert.equal(f.state.controls.enabled,true);
 f.pointer('pointerdown',325,375);const finger=f.pointer('pointerdown',375,375,{pointerType:'touch',pointerId:12});assert.equal(finger.prevented,undefined);
 f.pointer('pointerup',325,375);assert.equal(snap(f),before);assert.equal(f.state.controls.enabled,true);
 f.pointer('pointerdown',20,20);f.pointer('pointerup',20,20);assert.equal(snap(f),before);
 const edit=f.objects.find(o=>o.id===f.manager.activeId);edit.glbPassthrough={source:'boxlab',uvCorners:[]};
 f.pointer('pointerdown',325,375);f.pointer('pointerup',375,375);assert.match(f.field('#selectionStatus').textContent,/unmapped, unpainted/);
 assert.equal(snap(f),before);assert.equal(f.h.undoStack.length,steps);
});
test('Erase does not select the overlapping rear patch when viewing the front reference',()=>{
 const f=setup(),m=new EditableMesh([[-.24,-.24,1],[.24,-.24,1],[.24,.24,1],[-.24,.24,1],[-.36,-.36,-1],[.36,-.36,-1],[.36,.36,-1],[-.36,.36,-1]],[[0,1,2,3],[7,6,5,4]],null,['Front','Rear']);
 f.state.mesh=m;m.ensureLooseTopology();f.manager.saveActive();
 const before=snap(f),steps=f.h.undoStack.length;
 f.pointer('pointerdown',400,400);assert.equal((preview(f).match(/<polygon /g)||[]).length,1);
 f.pointer('pointerup',400,400);assert.deepEqual(Array.from(f.state.mesh.faceGroups),['Rear']);assert(f.state.mesh.vertices.every(v=>v.z===-1));assert.equal(f.h.undoStack.length,steps+1);
 f.history('undo');assert.equal(snap(f),before);
});
