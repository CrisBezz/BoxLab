import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createRetopoBrushTopology,fairRetopoBoundary} from '../src/retopo-smooth.js';

const mesh=()=>new EditableMesh([[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1.4],[1,1]]
 .map(([x,y])=>new THREE.Vector3(x,y,.2-.13*y)),[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7]]);
function settings(m){
 const n=new THREE.Vector3(0,.13,1).normalize();
 return {origin:m.vertices.map(v=>v.clone()),weight:id=>id===7?1:0,strength:1,
  reference:v=>({point:v.clone(),normal:n,shell:3}),
  project:v=>({point:v,normal:n,shell:3}),valid:()=>true};
}
test('Shared rim brush improves the outline without moving corners, topology or off-edge vertices',()=>{
 const m=mesh(),old=m.clone(),fans=createRetopoBrushTopology(m),knobs=settings(m);
 assert(fans.rim.some(f=>f.index===7));assert(fans.interior.some(f=>f.index===4));
 assert(fairRetopoBoundary(m,fans.rim,knobs));
 assert(m.vertices[7].y<old.vertices[7].y-.1);
 assert(Math.abs(m.vertices[7].z-(.2-.13*m.vertices[7].y))<1e-12);
 m.vertices.forEach((v,i)=>{if(i!==7)assert.deepEqual(v,old.vertices[i]);});
 assert.deepEqual(m.faces,old.faces);
 const once=m.vertices[7].y;
 for(let i=0;i<20;i++)fairRetopoBoundary(m,fans.rim,knobs);
 assert(m.vertices[7].y>=1 && m.vertices[7].y<=once);
 assert(!fans.rim.some(f=>[0,2,6,8].includes(f.index)));
});
test('Rim brush refuses reference shell jumps, off-surface/invalid faces, sharp turns and marked creases',()=>{
 const m=mesh(),before=m.clone(),fans=createRetopoBrushTopology(m),knobs=settings(m);
 const good=knobs.project;
 knobs.project=v=>({...good(v),shell:4});assert(!fairRetopoBoundary(m,fans.rim,knobs));
 knobs.project=()=>null;assert(!fairRetopoBoundary(m,fans.rim,knobs));
 knobs.project=good;knobs.valid=()=>false;assert(!fairRetopoBoundary(m,fans.rim,knobs));
 assert.deepEqual(m.vertices,before.vertices);
 m.creases.set(m.edgeKey(6,7),1);assert(!createRetopoBrushTopology(m).rim.some(f=>f.index===7));
 m.creases.clear();m.vertices[7].set(0,2.6,.2-.13*2.6);
 assert(!fairRetopoBoundary(m,fans.rim,settings(m)),'a deliberate sharp turn stays put');
});
