import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {surfaceRelaxGrid,surfaceIslandEditBlock} from '../src/uv-surface-islands.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {relaxNativeUVIsland} from '../src/imported-uv-edit.js';
test('Surface Relax maps exactly by reordered triangle provenance, keeps separate face-corner UV copies and refuses invalid metadata',()=>{
 const mesh={faces:[[0,1,2,3],[2,1,4]],vertices:Array.from({length:5},()=>({x:0,y:0,z:0}))};
 const corners=[[[.1,.2],[.4,.2],[.4,.8],[.1,.8]],[[.7,.1],[.8,.1],[.9,.9]]];
 const g=new THREE.BufferGeometry();g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(18),2));
 g.userData.boxlabTriangleFaces=[1,0,0];g.userData.boxlabTriangleVertices=[2,1,4,0,1,2,2,3,0];
 assert.deepEqual(surfaceRelaxGrid(g,mesh,corners),Float32Array.from([.7,.1,.8,.1,.9,.9,.1,.2,.4,.2,.4,.8,.4,.8,.1,.8,.1,.2]));
 assert(g.attributes.uv.array.every(v=>v===0),'private mapping does not mutate live display');
 g.userData.boxlabTriangleVertices[0]=0;assert.equal(surfaceRelaxGrid(g,mesh,corners),null);
 g.userData.boxlabTriangleVertices[0]=2;mesh.faces[1]=[2,2,4];assert.equal(surfaceRelaxGrid(g,mesh,corners),null);
 g.dispose();
});
test('Surface Relax existing scope guard and transaction keep neighbor UVs, source payload and history intact before Apply',()=>{
 const points=[[.1,.1],[.42,.1],[.74,.1],[.1,.45],[.54,.63],[.74,.45],[.1,.8],[.42,.8],[.74,.8],[.87,.1],[.96,.1],[.96,.3]];
 const faces=[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7],[9,10,11]];
 const mesh={vertices:points.map(([x,y])=>({x,y,z:0})),faces};
 const signature=()=> 'scope',payload={version:1,source:'boxlab',uvTopologySignature:signature(),uvCorners:faces.map(f=>f.map(i=>points[i].slice()))},object={glbPassthrough:payload};
 const report=inspectImportedUV(mesh,payload,signature);assert.equal(surfaceIslandEditBlock(object,mesh,report),'');
 let calls=0;const history={capture(){calls++;return {}},checkpointSnapshot(){calls++;return true}};
 const scope={island:0,payload},preview=relaxNativeUVIsland(object,mesh,signature,history,scope),sample=preview.sample(.5);
 assert(sample.changed);assert.equal(object.glbPassthrough,payload);assert.equal(calls,0);
 assert.deepEqual(sample.uvCorners[4],payload.uvCorners[4]);
 object.colourPaint={};assert.match(surfaceIslandEditBlock(object,mesh,report),/Painted/);assert(relaxNativeUVIsland(object,mesh,signature,history,scope,{amount:.5,pins:[]}).reason);delete object.colourPaint;
 const result=relaxNativeUVIsland(object,mesh,signature,history,scope,{amount:.5,pins:[]});assert(result.ok&&result.changed);assert.deepEqual(object.glbPassthrough.uvCorners,sample.uvCorners);assert.equal(calls,2);
});

test('Surface Relax on-model candidate IDs preserve exact interior corners and refuse rim/seam/ambiguous nodes',async()=>{
 const {surfaceRelaxPinCandidates}=await import('../src/uv-surface-islands.js');
 const {readFileSync}=await import('node:fs');
 const f=JSON.parse(readFileSync(new URL('./fixtures/uv-relax-1345.boxlab',import.meta.url),'utf8')).objects[0];
 const mesh={vertices:f.mesh.vertices.map(v=>new THREE.Vector3(...v)),faces:f.mesh.faces};
 const payload=f.glbResource.payload,object={glbPassthrough:payload},scope={island:0,payload},signature=()=>payload.uvTopologySignature;
 let calls=0;const history={capture(){calls++;return {}},checkpointSnapshot(){calls++;return true}};
 const plan=relaxNativeUVIsland(object,mesh,signature,history,scope),candidates=surfaceRelaxPinCandidates(plan,mesh);
 assert.deepEqual([...candidates.keys()].sort(),[5,6]);
 const sample=plan.sample(.5,[candidates.get(5)]);assert(sample.changed);
 for(const [fi,face] of mesh.faces.entries())for(const [j,v] of face.entries()){if(v===6)assert.notDeepEqual(sample.uvCorners[fi][j],payload.uvCorners[fi][j]);else assert.deepEqual(sample.uvCorners[fi][j],payload.uvCorners[fi][j]);}
 assert.equal(calls,0);assert.equal(object.glbPassthrough,payload);
 assert.equal(plan.sample(1,[...candidates.values()]).changed,false);
 assert(!surfaceRelaxPinCandidates({...plan,points:[...plan.points,{...plan.points[candidates.get(5)]}]},mesh).has(5),'separate corner copy refuses');
 assert(!surfaceRelaxPinCandidates(plan,{...mesh,vertices:[...mesh.vertices,mesh.vertices[5].clone()]}).has(5),'coincident authored vertices refuse');
 assert(!surfaceRelaxPinCandidates(plan,{...mesh,faces:[...mesh.faces,[5,0,3]]}).has(5),'usage by another island refuses');
 const result=relaxNativeUVIsland(object,mesh,signature,history,scope,{amount:.5,pins:[candidates.get(5)]});assert(result.changed);assert.deepEqual(object.glbPassthrough.uvCorners,sample.uvCorners);assert.equal(calls,2);
});
