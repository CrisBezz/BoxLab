import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {spatialGuideTurns} from '../src/array-spatial-turns.js';

const v=(...xyz)=>new THREE.Vector3(...xyz);
const identity=new THREE.Quaternion();
const approx=(a,b)=>assert(a.distanceTo(b)<1e-8);
function trace(xyz,closed=false){
 const points=xyz.map(x=>v(...x)),lengths=[0];
 if(closed)points.push(points[0].clone());
 const directions=points.slice(1).map((p,i)=>{
  const d=p.clone().sub(points[i]);lengths.push(lengths.at(-1)+d.length());return d.normalize();
 });
 return {points,lengths,directions,length:lengths.at(-1),closed};
}
test('spatial turning carries every bend, keeps the start and preserves handedness',()=>{
 const path=trace([[0,0,0],[1,0,0],[1,1,0],[1,1,1],[2,1,1]]);
 const [first,last]=spatialGuideTurns(path,[{segment:0,distance:0},{segment:3,distance:path.length}]);
 assert(first.angleTo(identity)<1e-8);
 approx(v(1,0,0).applyQuaternion(last),v(1,0,0)); // same heading but a different transported roll
 approx(v(0,1,0).applyQuaternion(last),v(0,0,1));
 approx(v(0,0,1).applyQuaternion(last),v(0,-1,0));
 assert(Math.abs(last.length()-1)<1e-10);
 const reverse=trace(path.points.slice().reverse().map(p=>p.toArray()));
 const [back]=spatialGuideTurns(reverse,[{segment:3,distance:reverse.length}]);
 assert(last.clone().multiply(back).angleTo(identity)<1e-8);
});
test('spatial closed loop removes seam roll without changing the local headings',()=>{
 const t=trace([[0,0,0],[3,0,0],[3,2,0],[1,2,1],[0,2,3]],true);
 const samples=t.directions.map((_,segment)=>({segment,distance:t.lengths[segment]}));
 samples.push({segment:t.directions.length-1,distance:t.length});
 const turns=spatialGuideTurns(t,samples),close=new THREE.Quaternion().setFromUnitVectors(t.directions.at(-1),t.directions[0]);
 const raw=spatialGuideTurns({...t,closed:false},samples);
 assert(close.clone().multiply(raw.at(-1)).angleTo(identity)>.05,'fixture has residual seam roll');
 assert(close.clone().multiply(turns.at(-1)).angleTo(identity)<1e-7);
 turns.slice(0,-1).forEach((q,i)=>approx(t.directions[0].clone().applyQuaternion(q),t.directions[i]));
});
test('ambiguous bends refuse 3D turning without corrupting the trace',()=>{
 const t=trace([[0,0,0],[1,0,0],[0,0,0],[0,1,0],[0,1,1]]);
 const snapshot=t.points.map(p=>p.toArray());
 assert.equal(spatialGuideTurns(t,[{segment:0,distance:0}]),null);
 assert.deepEqual(t.points.map(p=>p.toArray()),snapshot);
});
