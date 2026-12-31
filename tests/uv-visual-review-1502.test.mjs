import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {uvReviewQuality,describeUVReview,makeUVReviewOverlay} from '../src/uv-visual-review.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import * as THREE from 'three';
const owner=glbOwnerRuntime().c,signature=owner.topologySignature;
function fixture(){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[3,0,0],[3,1,0],[2,1,0]],[[0,1,2,3],[4,5,6,7]]);
 const payload={version:1,source:'boxlab',uvTopologySignature:signature(mesh),uvCorners:[[[0,0],[.4,0],[.4,.4],[0,.4]],[[.5,0],[.9,0],[.9,.4],[.5,.4]]]};
 return {mesh,payload};
}
test('1502 quality reports actual non-overlapping atlas usage and per-face stretch; unknown is never zero',()=>{
 const {mesh,payload}=fixture(),report=inspectImportedUV(mesh,payload,signature),before=JSON.stringify(payload),q=uvReviewQuality(mesh,payload,report);
 assert(Math.abs(q.coverage-.32)<1e-10);assert.equal(q.overlap.faces,0);assert(q.stretch.byFace.every(n=>Math.abs(n-1)<1e-6));assert.match(describeUVReview(report,q),/2 islands.*32% atlas used.*No overlaps/);assert.equal(JSON.stringify(payload),before);
 payload.uvCorners[1]=payload.uvCorners[0];const repeated=inspectImportedUV(mesh,payload,signature),bad=uvReviewQuality(mesh,payload,repeated);assert.equal(bad.coverage,null);assert.deepEqual(bad.overlap.faceIds,[0,1]);assert.match(describeUVReview(repeated,bad),/2 faces overlap/);
 payload.uvCorners[1]=[[.5,0],[1.1,0],[1.1,.2],[.5,.2]];const tiled=inspectImportedUV(mesh,payload,signature),t=uvReviewQuality(mesh,payload,tiled);assert.equal(t.coverage,null);assert(t.stretch.byFace[1]>2.9);assert.deepEqual([...t.problemFaces],[1]);assert.match(describeUVReview(tiled,t),/outside atlas/);
});
test('1502 exact review overlay is non-pickable, independently coloured and disposed for all modes',()=>{
 const {mesh,payload}=fixture(),report=inspectImportedUV(mesh,payload,signature,{includeEdgeOwners:true}),scene=new THREE.Scene(),body=new THREE.Group(),q=uvReviewQuality(mesh,payload,report);
 const before=JSON.stringify(payload);scene.add(body);const overlay=makeUVReviewOverlay({mesh,payload,report,quality:q,scene,body,owner,mode:'islands'});assert(overlay?.obj);
 assert.equal(scene.children.length,3);assert.equal(overlay.obj.userData.boxlabRenderOverlay,true);assert.equal(overlay.obj.geometry.getAttribute('chartColor').count,12);
 const a=overlay.obj.geometry.getAttribute('chartColor').array.slice();overlay.setMode('checker');assert.notDeepEqual(a,overlay.obj.geometry.getAttribute('chartColor').array);assert.equal(overlay.obj.material.uniforms.grid.value,1);
 overlay.setMode('stretch');assert.equal(overlay.obj.material.uniforms.grid.value,0);overlay.setMode('material');assert.equal(overlay.obj.visible,false);overlay.setMode('islands');assert(overlay.obj.visible);
 body.position.x=2;overlay.update();assert.equal(overlay.obj.matrix.elements[12],2);overlay.dispose();assert.equal(scene.children.length,1);assert.equal(JSON.stringify(payload),before);
});
