import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createRetopoSurface} from '../src/retopo-surface.js';
import {applyRetopoDisplay} from '../src/retopo-display.js';
const make=(n=0)=>{
 const vertices=[],faces=[];
 const add=(x,z)=>{const k=vertices.length;vertices.push(...[[x-1,-1,z],[x+1,-1,z],[x+1,1,z],[x-1,1,z]].map(p=>new THREE.Vector3(...p)));faces.push([k,k+1,k+2,k+3]);};
 add(0,1);add(0,-1);for(let i=0;i<n;i++)add(10+i*3,0);return new EditableMesh(vertices,faces);
};
const camera=new THREE.PerspectiveCamera(45,1,.1,100);
camera.position.z=10;camera.updateMatrixWorld(true);
const rect={left:0,top:0,width:800,height:800};
for(const n of [0,2048])test('Hidden native quad is excluded from '+(n?'dense BVH':'ordinary')+' visible ray picks',()=>{
 const mesh=make(n),hidden=new Set(),surface=createRetopoSurface(mesh,{hiddenFaces:hidden});
 const snapshot=JSON.stringify(mesh);
 assert.equal(surface.hit(camera,rect,400,400).faceId,0);
 hidden.add(0);assert.equal(surface.hit(camera,rect,400,400).faceId,1);
 hidden.add(1);assert.equal(surface.hit(camera,rect,400,400),null);
 hidden.clear();assert.equal(surface.hit(camera,rect,400,400).faceId,0);
 assert.equal(JSON.stringify(mesh),snapshot);surface.dispose();
});
test('Visibility only swaps display geometry and its native boundary features, then restores original buffers',()=>{
 const mesh=make(),snapshot=JSON.stringify(mesh),base=mesh.triangulatedGeometry(),body=new THREE.Mesh(base);
 const session={active:true,referenceId:1,retopoId:2,hiddenReferenceFaces:()=>new Set([0])};
 assert(applyRetopoDisplay(body,1,mesh,session));
 assert.notEqual(body.geometry,base);assert.deepEqual([...body.geometry.index.array],[6,7,8,9,10,11]);
 const line=body.children[0],p=line.geometry.getAttribute('instanceStart');
 assert.equal(p.count,4);assert([...Array(p.count).keys()].every(i=>p.getZ(i)===-1));
 body.userData.boxlabRetopoCleanup();assert.equal(body.geometry,base);assert.equal(base.index,null);
 assert.equal(body.children.length,0);assert.equal(JSON.stringify(mesh),snapshot);
});
