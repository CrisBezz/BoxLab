import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeCurveProfile,spatialCurveProfile,editableCurveProfile} from '../src/curve-profile-core.js';

const original=()=>({version:1,closed:false,smooth:true,detail:32,points:[
 {x:-.31,y:-.2},{x:-.1,y:.27},{x:.15,y:.3},{x:.35,y:-.08},
],placement:new THREE.Matrix4().compose(new THREE.Vector3(3,2,-1),
 new THREE.Quaternion().setFromEuler(new THREE.Euler(.41,-.3,.7)),new THREE.Vector3(2,1.3,.51)).toArray()});
const approx=(a,b)=>assert(a.distanceTo(b)<1e-9);
test('entering viewport Curve editing preserves old transformed outlines exactly without refitting after a drag',()=>{
 const record=original(),before=makeCurveProfile(record),spatial=spatialCurveProfile(record);
 assert.equal(record.spatial,undefined);
 makeCurveProfile(spatial).vertices.forEach((v,i)=>approx(v,before.vertices[i]));
 const transform=new THREE.Matrix4().fromArray(spatial.placement);
 const anchor=i=>new THREE.Vector3().copy(spatial.points[i]).applyMatrix4(transform);
 const moved=anchor(1).add(new THREE.Vector3(.15,.32,.6));
 const p=moved.clone().applyMatrix4(transform.clone().invert());
 spatial.points[1]={x:p.x,y:p.y,z:p.z};
 const result=makeCurveProfile(spatial);
 approx(anchor(1),moved);
 approx(result.vertices[0],before.vertices[0]);
 approx(result.vertices.at(-1),before.vertices.at(-1));
 assert(result.vertices.some((v,i)=>v.distanceTo(before.vertices[i])>.1));
 assert.deepEqual(result.looseEdges,before.looseEdges);
});
test('spatial Curve persists through its recipe, remains editable and protects Balloon planarity',()=>{
 const record=original();record.closed=true;
 const edited=spatialCurveProfile(record);edited.points[1].z=.36;
 const native=JSON.parse(JSON.stringify(edited)),mesh=makeCurveProfile(native);
 assert.equal(mesh.looseEdges.size,mesh.vertices.length);
 const spatial=editableCurveProfile({curveProfile:native,mesh,settings:{}});
 assert.equal(spatial.points[1].z,.36);
 makeCurveProfile(spatial).vertices.forEach((v,i)=>approx(v,mesh.vertices[i]));
 assert.throws(()=>spatialCurveProfile({...record,output:'balloon'}),/planar/);
 native.points[1].z=NaN;
 assert.throws(()=>makeCurveProfile(native));
});
