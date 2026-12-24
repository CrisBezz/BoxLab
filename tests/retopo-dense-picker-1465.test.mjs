import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createRetopoSurface,nearestRetopoVertex} from '../src/retopo-surface.js';
import {denseReference,camera,referencePicker,rect} from './helpers/dense-retopo-1465.mjs';

test('1465 dense reference returns exact Three nearest point, normal, distance and shell for perspective and orthographic rays',()=>{
 const mesh=denseReference(52),before=JSON.stringify(mesh),surface=createRetopoSurface(mesh,{trackShells:true}),baseline=referencePicker(mesh);
 assert(surface.triangleCount>=4096);
 const back=camera(true);back.position.set(0,0,-5);back.lookAt(0,0,0);back.updateMatrixWorld(true);
 const rays=[];
 for(const c of [camera(false),camera(true),back]){
  for(let y=11;y<rect.height;y+=41)for(let x=7;x<rect.width;x+=37)rays.push([c,x,y]);
  for(const i of [0,26,52,52*53,26*53+26,53*53-1]){
   const p=mesh.vertices[i].clone().project(c);rays.push([c,(p.x*.5+.5)*rect.width,(-p.y*.5+.5)*rect.height]);
  }
 }
 for(const [c,x,y] of rays){
  const expected=baseline.hit(c,rect,x,y),actual=surface.hit(c,rect,x,y);
  if(!expected){assert.equal(actual,null);continue;}
  assert(actual);assert.deepEqual(actual.point.toArray(),expected.point.toArray());
  assert.deepEqual(actual.normal.toArray(),expected.normal.toArray());assert.equal(actual.distance,expected.distance);
  // Two disjoint front/back grids, plus an exactly coincident third grid:
  // original triangle order wins ties; source shell IDs remain stable.
  assert.equal(Math.floor(actual.shell/(52*52)),Math.floor(expected.faceIndex/(52*52*2)));
 }
 assert.equal(JSON.stringify(mesh),before);surface.dispose();baseline.dispose();assert.equal(surface.hit(camera(false),rect,400,400),null);
});
test('1465 dense vertex scan still refuses hidden and out-of-range points',()=>{
 const m=denseReference(52),s=createRetopoSurface(m),c=camera(false),x=rect.width/2,y=rect.height/2,h=s.hit(c,rect,x,y);
 assert(h);const patch=new EditableMesh([h.point.toArray(),h.point.clone().sub(new THREE.Vector3(0,0,.8)).toArray()],[]);
 assert.equal(nearestRetopoVertex(patch,c,rect,x,y,h,16,s),0);
 assert.equal(nearestRetopoVertex(new EditableMesh([patch.vertices[1].toArray()],[]),c,rect,x,y,h,16,s),null);s.dispose();
});
