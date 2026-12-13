import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {applyRetopoDisplay} from '../src/retopo-display.js';

function fixture(degrees,crease=false){
 const radians=degrees*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
 const mesh=new EditableMesh([[-1,-1,0],[0,-1,0],[c,-1,s],[-1,1,0],[0,1,0],[c,1,s]].map(p=>new THREE.Vector3(...p)),[[0,1,4,3],[1,2,5,4]]);
 if(crease)mesh.creases.set(mesh.edgeKey(1,4),.5);
 const body=new THREE.Mesh(mesh.triangulatedGeometry()),meshState=JSON.stringify(mesh);
 assert(applyRetopoDisplay(body,2,mesh,{active:true,referenceId:1,retopoId:2}));
 assert.equal(JSON.stringify(mesh),meshState);
 const edges=body.children[0],camera=new THREE.OrthographicCamera();
 const renderer={getViewport(rect){return rect.set(0,0,800,600);}};
 const visible=position=>{
  camera.position.set(...position);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  edges.onBeforeRender(renderer,null,camera);
  const a=edges.geometry.getAttribute('instanceStart'),b=edges.geometry.getAttribute('instanceEnd');
  return Array.from({length:edges.geometry.instanceCount},(_,i)=>[a.getX(i),b.getX(i)]);
 };
 return {mesh,body,visible};
}

test('Retopo draws boundaries, explicit creases and folds above 25 degrees, not an all-face grid',()=>{
 for(const [angle,crease,count] of [[0,false,6],[24,false,6],[26,false,7],[0,true,7]]){
  const {visible}=fixture(angle,crease);
  const front=visible([0,0,5]);
  assert.equal(front.length,count);
  assert.equal(front.some(([a,b])=>a===0&&b===0),count===7);
  assert.deepEqual(visible([0,0,-5]),[]);
 }
});

test('A silhouette remains visible for a gentle bend when one neighbour turns away',()=>{
 const {visible}=fixture(15);
 const grazing=visible([5,0,.25]);
 assert.equal(grazing.length,4);
 assert(grazing.some(([a,b])=>a===0&&b===0));
});

test('Patch light uses one polygon normal, not its two render triangles',()=>{
 const mesh=new EditableMesh([[-1,-1,0],[1,-1,0],[1,1,.2],[-1,1,0]].map(p=>new THREE.Vector3(...p)),[[0,1,2,3]]);
 const geometry=mesh.triangulatedGeometry(),baseNormals=geometry.getAttribute('normal'),body=new THREE.Mesh(geometry);
 assert(applyRetopoDisplay(body,2,mesh,{active:true,referenceId:1,retopoId:2}));
 const shaded=geometry.getAttribute('retopoPatchNormal');
 assert.equal(shaded.count,6);assert.equal(geometry.getAttribute('normal'),baseNormals);
 for(let i=1;i<6;i++)assert.deepEqual([shaded.getX(i),shaded.getY(i),shaded.getZ(i)],[shaded.getX(0),shaded.getY(0),shaded.getZ(0)]);
 body.userData.boxlabRetopoCleanup();assert.equal(body.children.length,0);assert.equal(body.renderOrder,0);
});
