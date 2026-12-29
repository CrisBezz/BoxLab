import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createSurfaceSeamPicker,seamSurfaceTargetError,updateSurfaceSeams,surfaceSeamKey} from '../src/uv-surface-seams.js';

test('surface seam mark/erase uses only actual shared polygon edges, deduplicates and leaves source intact',()=>{
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[2,1,0]],[[0,1,4,3],[1,2,5,4]]),before=JSON.stringify(mesh),original=[];
 const marked=updateSurfaceSeams(mesh,original,[[4,1],[0,3],[1,4],[0,5]],true);
 assert.deepEqual(marked.map(surfaceSeamKey),['1:4']);assert.deepEqual(original,[]);
 assert.deepEqual(updateSurfaceSeams(mesh,marked,[[4,1]],false),[]);
 assert.deepEqual(marked.map(surfaceSeamKey),['1:4']);assert.equal(JSON.stringify(mesh),before);
 assert.equal(seamSurfaceTargetError({settings:{}},mesh),null);
 for(const object of [{sourceId:1},{kind:'reference'},{locked:true},{settings:{subd:true}},{settings:{meshSmooth:1}},{settings:{mirror:{x:true}}}])assert(seamSurfaceTargetError(object,mesh));
});
test('surface seam picker uses visible polygon edges, not back-facing or face fan diagonals',()=>{
 const mesh=EditableMesh.cube(),canvas={getBoundingClientRect:()=>({left:0,top:0,width:800,height:600})};
 const body=new THREE.Mesh(mesh.triangulatedGeometry(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));body.userData.kind='body';
 const camera=new THREE.PerspectiveCamera(45,800/600,.1,100);camera.position.set(0,0,5);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const picker=createSurfaceSeamPicker(mesh,canvas);
 const event=(x,y,z)=>{const p=new THREE.Vector3(x,y,z).project(camera);return {clientX:(p.x+1)*400,clientY:(1-p.y)*300};};
 // Front z=1 right edge; use a point 1 pixel inside the silhouette.
 const right=event(1,0,1);right.clientX-=1;assert.equal(surfaceSeamKey(picker.pick(right,camera,body)),'5:6');
 assert.equal(picker.pick(event(0,0,1),camera,body),null);
 const back=event(1,0,-1);assert.equal(picker.pick(back,camera,body),null);
 picker.dispose();body.geometry.dispose();body.material.dispose();
});
