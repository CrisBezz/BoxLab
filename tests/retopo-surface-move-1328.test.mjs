import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {decodeBoxlabScene,encodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {beginRetopoSurfaceSlide} from '../src/retopo-surface.js';

const data=JSON.parse(fs.readFileSync(new URL('./fixtures/retopo-surface-move-1328.boxlab',import.meta.url),'utf8'));
const scene=()=>decodeBoxlabScene(data,(...args)=>new EditableMesh(...args));
const rect={left:0,top:0,width:800,height:800};
const camera=()=>{
 const c=new THREE.OrthographicCamera(-2,2,2,-2,.01,20);c.position.z=5;c.lookAt(0,0,0);c.updateMatrixWorld();return c;
};
const open=()=>{const s=scene();return {source:s.objects[0].mesh,mesh:s.objects[1].mesh};};
const xyz=m=>m.vertices.map(v=>v.toArray());

test('1328 real two-object project has exact native roundtrip and source stays read-only during proposals',()=>{
 assert.deepEqual(encodeBoxlabScene(scene()),data);
 const {source,mesh}=open(),before=xyz(mesh),ref=xyz(source);
 const gesture=beginRetopoSurfaceSlide(mesh,source,[1,4,1],camera(),rect);
 assert.equal(gesture.reason,undefined);
 const p=gesture.proposal(22,8);
 assert.deepEqual([...p.keys()],[1,4]);
 for(const [i,v] of p){
  assert(Math.abs(v.x-.11)<1e-8);
  assert(Math.abs(v.z-(.9-.375*v.x))<1e-6);
  assert(v.y<before[i][1]);
 }
 assert.deepEqual(xyz(mesh),before);assert.deepEqual(xyz(source),ref);
 assert.equal(gesture.proposal(550,0),null);
 assert(gesture.proposal(112,0));assert.equal(gesture.proposal(134,0),null,'edge would nearly cross its unmoved adjacent column');
 assert.deepEqual([...gesture.proposal(0,0)].map(([i,v])=>[i,v.toArray()]),[[1,before[1]],[4,before[4]]]);
 gesture.dispose();
 assert.equal(gesture.proposal(10,0),null);
});

test('1328 refuses off-surface and occluded seeds, loose vertices, and costly references',()=>{
 const {source,mesh}=open();
 mesh.vertices[1].z-=.2;
 assert.match(beginRetopoSurfaceSlide(mesh,source,[1,4],camera(),rect).reason,/visible reference/);
 const loose=new EditableMesh([[0,0,.9]],[]);
 assert.match(beginRetopoSurfaceSlide(loose,source,[0],camera(),rect).reason,/triangle or quad/);
 assert.match(beginRetopoSurfaceSlide(mesh,{faces:Array(120001).fill([0,1,2])},[1,4],camera(),rect).reason,/too large/);
});

test('1328 does not cross onto a close separate shell or flip the adjacent faces',()=>{
 const source=new EditableMesh([[-1,-1,0],[0,-1,0],[0,1,0],[-1,1,0],[.01,-1,0],[1,-1,0],[1,1,0],[.01,1,0]],[[0,1,2,3],[4,5,6,7]]);
 const mesh=new EditableMesh([[-.5,-.4,0],[-.08,-.4,0],[-.08,.4,0],[-.5,.4,0]],[[0,1,2,3]]);
 const s=beginRetopoSurfaceSlide(mesh,source,[1,2],camera(),rect);
 assert(s.proposal(10,0));assert.equal(s.proposal(30,0),null);
 for(const step of [-32,-60,-75])assert(s.proposal(step,0));
 assert.equal(s.proposal(-90,0),null,'moving the boundary past the opposite edge would invert it');
 s.dispose();
});
