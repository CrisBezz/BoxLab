import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {editSpatialCurvePoint,makeCurveProfile} from '../src/curve-profile-core.js';

const profile=(closed=false,smooth=false)=>({
 version:1,spatial:true,closed,smooth,detail:16,placement:new THREE.Matrix4().makeRotationX(.2).setPosition(10,20,30).toArray(),
 points:[{x:0,y:0,z:0},{x:2,y:0,z:1},{x:2,y:3,z:1},{x:0,y:3,z:0}],
});
test('insert between selected knots or extend an open tail without refitting',()=>{
 const p=profile(),points=structuredClone(p.points),insertion=editSpatialCurvePoint(p,0,'insert');
 assert.deepEqual(insertion.profile.points[1],{x:1,y:0,z:.5});
 assert.equal(insertion.index,1);
 assert.deepEqual(p.points,points);
 assert.equal(insertion.profile.placement,p.placement);
 const end=editSpatialCurvePoint(p,3,'insert');
 assert.deepEqual(end.profile.points[4],{x:-1,y:3,z:-.5});
 assert.deepEqual(makeCurveProfile(end.profile).vertices[0].toArray(),makeCurveProfile(p).vertices[0].toArray());
});
test('smooth insertion samples the selected span including the closing seam',()=>{
 const p=profile(true,true),end=editSpatialCurvePoint(p,3,'insert');
 const curve=new THREE.CatmullRomCurve3(p.points.map(x=>new THREE.Vector3().copy(x)),true,'centripetal');
 const expected=curve.getPoint(.875),actual=end.profile.points[4];
 assert.deepEqual([actual.x,actual.y,actual.z],expected.toArray());
 assert(end.profile.closed);
 assert.equal(end.profile.points.length,5);
});
test('removing a knot respects open/closed minima and insertion cap',()=>{
 const closed=profile(true),a=editSpatialCurvePoint(closed,2,'remove');
 assert.equal(a.profile.points.length,3);
 assert.equal(editSpatialCurvePoint(a.profile,0,'remove'),null);
 const open=profile(false);open.points=open.points.slice(0,3);
 const b=editSpatialCurvePoint(open,2,'remove');
 assert.equal(b.index,1);assert.equal(b.profile.points.length,2);
 assert.equal(editSpatialCurvePoint(b.profile,0,'remove'),null);
 const large=profile();large.points=Array.from({length:128},(_,x)=>({x,y:x%2,z:0}));
 assert.equal(editSpatialCurvePoint(large,1,'insert'),null);
 assert.equal(editSpatialCurvePoint({...closed,output:'balloon'},1,'insert'),null);
});
