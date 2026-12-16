import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {exactGuideAppearance,GUIDE_SIZE,GUIDE_TWIST,guideItemPose} from '../src/array-guide-pose.js';

const v=(...n)=>new THREE.Vector3(...n);
function guide(closed=false,orient=true){
 const first=v(1,0,0),last=v(0,1,1).normalize();
 return {closed,orient,offsets:[v(0,0,0),v(1,2,3),v(3,4,7)],tangents:[first,last,last],
  turns:[new THREE.Quaternion(),...Array.from({length:2},()=>new THREE.Quaternion().setFromUnitVectors(first,last))]};
}
const close=(a,b)=>assert(a.distanceTo(b)<1e-8);
test('open Curve Array size and twist ramp preserve the centre and keep the first copy neutral',()=>{
 const g=guide(),anchor=v(12,-18,25),poses=g.offsets.map((_,i)=>guideItemPose(g,i,anchor,150,90));
 assert.deepEqual(poses.map(p=>p.scale.x),[1,1.25,1.5]);
 for(const [i,p] of poses.entries()){
  const m=new THREE.Matrix4().compose(p.position,p.rotation,p.scale);
  close(anchor.clone().applyMatrix4(m),anchor.clone().add(g.offsets[i]));
  close(v(1,0,0).applyQuaternion(p.rotation),g.tangents[i]);
 }
 assert(poses[0].rotation.angleTo(new THREE.Quaternion())<1e-8);
 assert(Math.abs(poses[1].rotation.angleTo(g.turns[1])-Math.PI/4)<1e-8);
 assert(Math.abs(poses[2].rotation.angleTo(g.turns[2])-Math.PI/2)<1e-8);
});
test('closed rails retain the old orientation and size; unticked turning ignores twist',()=>{
 const anchor=v(2,3,4),closed=guide(true),p=guideItemPose(closed,2,anchor,25,180);
 assert.equal(p.scale.x,1);assert(p.rotation.angleTo(closed.turns[2])<1e-8);
 const fixed=guide(false,false),q=guideItemPose(fixed,2,anchor,25,180);
 assert.equal(q.scale.x,.25);assert(q.rotation.angleTo(new THREE.Quaternion())<1e-8);
});
test('exact size and twist refuse invalid numbers rather than changing the preview',()=>{
 for(const value of ['','Infinity','134.5','201','24','junk'])assert.equal(exactGuideAppearance(value,GUIDE_SIZE),null);
 assert.equal(exactGuideAppearance('150',GUIDE_SIZE),150);
 assert.equal(exactGuideAppearance('-126',GUIDE_TWIST),-126);
 assert.equal(exactGuideAppearance('-181',GUIDE_TWIST),null);
});
