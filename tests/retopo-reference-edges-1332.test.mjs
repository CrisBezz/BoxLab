import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {applyRetopoDisplay} from '../src/retopo-display.js';

const session={active:true,referenceId:1,retopoId:2};
const make=(points,faces)=>new EditableMesh(points.map(p=>new THREE.Vector3(...p)),faces);
function meshAt(angle,split=false){
 const radians=angle*Math.PI/180,d=Math.cos(radians),z=Math.sin(radians);
 const points=[[-1,-1,0],[0,-1,0],[d,-1,z],[-1,1,0],[0,1,0],[d,1,z]];
 if(split)points.push(points[1],points[4]);
 return make(points,[[0,1,4,3],split?[6,2,5,7]:[1,2,5,4]]);
}
function overlay(mesh){
 const geometry=mesh.triangulatedGeometry(),body=new THREE.Mesh(geometry);
 const snapshot=JSON.stringify(mesh);
 assert(applyRetopoDisplay(body,1,mesh,session));
 assert.equal(JSON.stringify(mesh),snapshot);
 const line=body.children[0];assert(line);
 const a=line.geometry.getAttribute('instanceStart'),b=line.geometry.getAttribute('instanceEnd');
 return {line,body,atRidge:Array.from({length:a.count},(_,i)=>i).some(i=>a.getX(i)===0&&b.getX(i)===0),count:a.count};
}
test('Reference shell marks only its perimeter and bends over 25 degrees, including split import edges',()=>{
 for(const [degrees,split,count] of [[0,false,6],[24,false,6],[26,false,7],[0,true,6],[26,true,7]]){
  const item=overlay(meshAt(degrees,split));
  assert.equal(item.count,count);assert.equal(item.atRidge,count===7);
  assert.equal(item.line.material.depthTest,true);assert.equal(item.line.material.depthWrite,false);
  const intersections=[];item.line.raycast(new THREE.Raycaster(),intersections);assert.deepEqual(intersections,[]);
  item.body.userData.boxlabRetopoCleanup();assert.equal(item.body.children.length,0);
 }
});
test('Native nonplanar quad gets four reference outlines, not a render diagonal',()=>{
 const mesh=make([[-1,-1,0],[1,-1,0],[1,1,.4],[-1,1,0]],[[0,1,2,3]]);
 assert.equal(overlay(mesh).count,4);
});
test('Same flat edge still displays on amber Retopo patch and selecting Done can clear both overlay owners',()=>{
 const mesh=meshAt(0),body=new THREE.Mesh(mesh.triangulatedGeometry());
 assert(applyRetopoDisplay(body,2,mesh,session));
 assert.equal(body.material.color.getHex(),0xf3b34a);assert.equal(body.material.depthTest,false);
 assert.equal(body.geometry.hasAttribute('retopoPatchNormal'),false);
 const camera=new THREE.PerspectiveCamera();camera.position.z=5;camera.updateMatrixWorld();
 const edge=body.children[0];
 edge.onBeforeRender({getViewport(rect){return rect.set(0,0,800,600);}},null,camera);
 assert.equal(edge.geometry.instanceCount,7);
 body.userData.boxlabRetopoCleanup();assert.equal(body.children.length,0);
});
