import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeSurfaceIslandGeometry,colourSurfaceIslands,surfaceUVDelta,surfaceUVPoint,surfaceIslandEditBlock,surfaceUVLocksPreserved} from '../src/uv-surface-islands.js';
import {rotateImportedUVPoint} from '../src/imported-uv-inspection.js';
test('surface island geometry honors reordered polygon provenance and never modifies source',()=>{
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,2,0,0,3,0,0,2,1,0],3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,.3,0,0,.3,.5,.5,.8,.5,.5,.8],2));geometry.setIndex([3,4,5,0,1,2]);geometry.userData.boxlabTriangleFaces=[1,0];let disposed=0;geometry.addEventListener('dispose',()=>disposed++);const report={faceIslands:[0,1]};
 const g=makeSurfaceIslandGeometry({}, {},report,()=>geometry);assert.equal(disposed,1);assert.deepEqual(g.userData.boxlabTriangleFaces,[1,0]);assert.deepEqual(Array.from(g.attributes.position.array),[2,0,0,3,0,0,2,1,0,0,0,0,1,0,0,0,1,0]);colourSurfaceIslands(g,report,1);const c=g.getAttribute('chartColor');assert(c.getX(0)>c.getX(3));assert.equal(c.getX(0),c.getX(2));assert.equal(c.getX(3),c.getX(5));g.dispose();
});
test('draft direct manipulation uses same rotation and centre rules as native UV editing',()=>{
 const point=[.2,.3],centre=[.5,.4];assert.deepEqual(surfaceUVPoint(point,centre,surfaceUVDelta('move',10,-20,100)),[.30000000000000004,.5]);assert.deepEqual(surfaceUVPoint(point,centre,surfaceUVDelta('rotate',25,0,100)),rotateImportedUVPoint(point,centre,90));const op=surfaceUVDelta('scale',0,-20,100);assert.deepEqual(surfaceUVPoint(point,centre,op),[centre[0]+(point[0]-centre[0])*op.factor,centre[1]+(point[1]-centre[1])*op.factor]);assert(surfaceUVDelta('scale',0,1e6,1).factor>0);
});
test('direct transforms deliberately refuse paint, imported/material data, and evaluated geometry',()=>{
 const native={glbPassthrough:{source:'boxlab',version:1,uvCorners:[],uvTopologySignature:'x'},kind:'editable'},r={state:'ready',mappedFaces:1,faces:1};assert.equal(surfaceIslandEditBlock(native,{},r),'');for(const p of ['colourPaint','roughnessPaint','metalnessPaint','opacityPaint','normalPaint'])assert.match(surfaceIslandEditBlock({...native,[p]:{}},{},r),/Painted/);assert.match(surfaceIslandEditBlock({...native,settings:{subd:true}},{},r),/modifiers/);assert.match(surfaceIslandEditBlock({...native,glbPassthrough:{...native.glbPassthrough,source:'glb'}},{},r),/view-only/);assert.match(surfaceIslandEditBlock({...native,glbPassthrough:{...native.glbPassthrough,images:[{}]}},{},r),/view-only/);
});

test('optional surface UV snap quantizes the same preview and commit delta without changing the free gesture',()=>{
 assert.deepEqual(surfaceUVDelta('move',11,-12,100,true),{kind:'move',u:.125,v:.125});
 assert.deepEqual(surfaceUVDelta('move',11,-12,100),{kind:'move',u:.11,v:.12});
 assert.deepEqual(surfaceUVDelta('rotate',13,0,100,true),{kind:'rotate',degrees:45});
 assert.equal(surfaceUVDelta('scale',0,-10,100,true).factor,1.375);
 assert.equal(surfaceUVDelta('scale',0,10000,100,true).factor,.125);
});

test('overlap tint follows polygon IDs rather than renderer ordering, selection or all island faces',()=>{
 const g=new THREE.BufferGeometry();g.setAttribute('chartColor',new THREE.Float32BufferAttribute(new Float32Array(27),3));g.userData.boxlabTriangleFaces=[1,2,0];
 const report={faceIslands:[0,0,1]};const attr=g.attributes.chartColor,read=i=>[attr.getX(i),attr.getY(i),attr.getZ(i)];
 colourSurfaceIslands(g,report,0);const original=read(6),unaffected=read(3);
 colourSurfaceIslands(g,report,0,new Set([1]));assert.deepEqual(read(0),new THREE.Color('#ff3448').toArray().map(Math.fround));assert.deepEqual(read(6),original);assert.deepEqual(read(3),unaffected);
 colourSurfaceIslands(g,report,0);assert.deepEqual(read(0),original);g.dispose();
});


test('session chart locks preserve exact corners and chart membership even if chart IDs are renumbered',()=>{
 const before={uvCorners:[[[.1,.1]],[[.2,.2]],[[.3,.3]],[[.4,.4]]]},report={state:'ready',faces:4,faceIslands:[0,0,1,2]},lock=new Set([0,1]);
 const candidate={uvCorners:[before.uvCorners[0],before.uvCorners[1],[[.35,.35]],before.uvCorners[3]]};
 assert(surfaceUVLocksPreserved(before,candidate,report,{...report,faceIslands:[2,2,1,0]},lock));
 assert(!surfaceUVLocksPreserved(before,candidate,report,{...report,faceIslands:[2,2,2,0]},lock));
 assert(!surfaceUVLocksPreserved(before,candidate,report,{...report,faceIslands:[2,1,2,0]},lock));
 assert(!surfaceUVLocksPreserved(before,{uvCorners:[[[.11,.1]],...candidate.uvCorners.slice(1)]},report,report,lock));
 assert(surfaceUVLocksPreserved(before,candidate,report,report,new Set()));
});
test('locked face tint is distinct and positive-area overlap takes priority',()=>{
 const g=new THREE.BufferGeometry();g.setAttribute('chartColor',new THREE.Float32BufferAttribute(new Float32Array(27),3));g.userData.boxlabTriangleFaces=[1,2,0];
 const r={faceIslands:[0,0,1]},locked=new Set([0,1]),a=g.attributes.chartColor,read=i=>[a.getX(i),a.getY(i),a.getZ(i)];
 colourSurfaceIslands(g,r,0,null,locked);assert.deepEqual(read(0),new THREE.Color('#328278').toArray().map(Math.fround));assert.deepEqual(read(6),read(0));assert.notDeepEqual(read(3),read(0));
 colourSurfaceIslands(g,r,0,new Set([1]),locked);assert.deepEqual(read(0),new THREE.Color('#ff3448').toArray().map(Math.fround));assert.deepEqual(read(6),new THREE.Color('#328278').toArray().map(Math.fround));g.dispose();
});
