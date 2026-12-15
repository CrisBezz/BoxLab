import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {createFacegroupStroke} from '../src/facegroup-stroke.js';

function fixture(){
 const mesh=EditableMesh.cube(1);mesh.faceGroups=['Brick','Glass',null,'Brick',null,'Glass'];
 let history=0,ids=[2],primary=null,changes=0;
 const ctx={mesh,manager:{activeId:'a',objects:[{id:'a',mesh}]},controls:{enabled:true},look:'facegroups',
  selection:{mode:()=> 'face',indices:()=>ids,set(mode,next,index){assert.equal(mode,'face');ids=next;primary=index;changes++;}},
  history:{capture(){history++;},checkpointSnapshot(){history++;}}};
 const brush=createFacegroupStroke({context:()=>ctx});brush.arm('Paint name');brush.togglePick();
 const event=(delta=0,opts={})=>({type:'pointerup',isPrimary:true,pointerId:1,button:0,clientX:10+delta,clientY:10,...opts});
 return {ctx,mesh,brush,event,run:(index,delta=0)=>{brush.beginPick(event(),index);brush.finishPick(event(delta),index);},selection:()=>({history,ids,primary,changes})};
}
test('one tap selects every face with the clicked group, replacing the face selection without history',()=>{
 const f=fixture(),before=f.mesh.clone();assert.equal(f.brush.armed,false);
 f.run(0);assert.deepEqual(f.selection(),{history:0,ids:[0,3],primary:0,changes:1});
 assert.equal(f.brush.selecting,false);assert.deepEqual(f.mesh,before);
 assert.equal(f.ctx.controls.enabled,true);
});
test('ungrouped faces, navigation, mismatched contact and stale object never change the selection',()=>{
 for(const [prepare,finish] of [
  [f=>f.brush.beginPick(f.event(),2),f=>f.brush.finishPick(f.event(),2)],
  [f=>f.brush.beginPick(f.event(),0),f=>{f.brush.trackPick(f.event(12));f.brush.finishPick(f.event(),0);}],
  [f=>f.brush.beginPick(f.event(),0),f=>f.brush.finishPick(f.event(0,{type:'pointercancel'}),0)],
  [f=>f.brush.beginPick(f.event(),0),f=>f.brush.finishPick(f.event(0,{pointerId:2}),0)],
  [f=>f.brush.beginPick(f.event(),0),f=>{f.ctx.manager.activeId='b';f.brush.finishPick(f.event(),0);}],
  [f=>f.brush.beginPick(f.event(),0),f=>{f.brush.arm('New');f.brush.finishPick(f.event(),0);}],
 ]){
  const f=fixture(),before=f.selection();prepare(f);finish(f);assert.deepEqual(f.selection(),before);
  assert.equal(f.ctx.controls.enabled,true);
 }
});
