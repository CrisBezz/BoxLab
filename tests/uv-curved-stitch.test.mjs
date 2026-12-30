import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import * as backend from '../src/uv-vendor/watlas.js';
import {runAutoUnwrap} from '../src/auto-unwrap-core.js';
import {prepareCurvedStitch,fitCurvedStitch} from '../src/uv-island-refine.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
const owner=glbOwnerRuntime().c;
function fixture(){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[1.5,0,.8660254038],[1.5,1,.8660254038],[3,0,0],[4,0,0],[4,1,0],[3,1,0]],[[0,1,2,3],[1,4,5,2],[6,7,8,9]]);
 const uvCorners=[[[.02,.02],[.2,.02],[.2,.2],[.02,.2]],[[.25,.02],[.43,.02],[.43,.2],[.25,.2]],[[.6,.6],[.9,.6],[.9,.9],[.6,.9]]];
 return {mesh,payload:{version:1,source:'boxlab',uvTopologySignature:owner.topologySignature(mesh),uvCorners}};
}
test('Curved Stitch real solver merges a 60-degree hinge only and preserves third chart exact',async()=>{
 const wasm=readFileSync(new URL('../src/uv-vendor/watlas.wasm.base64',import.meta.url),'utf8');await backend.Initialize({wasmBinary:Buffer.from(wasm,'base64')});
 const {mesh,payload}=fixture(),before=JSON.stringify([mesh,payload]),s=prepareCurvedStitch(mesh,payload,[1,2],owner);
 const result=await runAutoUnwrap(s.plan.patch,backend),fit=fitCurvedStitch(s,result);
 assert.equal(fit.islandCount,2);assert.deepEqual(fit.payload.uvCorners[0][1],fit.payload.uvCorners[1][0]);assert.deepEqual(fit.payload.uvCorners[0][2],fit.payload.uvCorners[1][3]);assert.equal(fit.payload.uvCorners[2],payload.uvCorners[2]);assert(fit.stretchAfter<1.01);assert.equal(JSON.stringify([mesh,payload]),before);
 assert.throws(()=>fitCurvedStitch(s,{...result,chartCount:2}),/one safe chart/);
 const distorted={...result,uvCorners:result.uvCorners.map(face=>face.map(([u,v])=>[u*.1,v]))};assert.throws(()=>fitCurvedStitch(s,distorted),/stretch/);
 const split={...result,uvCorners:result.uvCorners.map((face,i)=>face.map(([u,v])=>[u*.4+i*.5,v*.4]))};assert.throws(()=>fitCurvedStitch(s,split),/exactly one merged chart|unselected UV connection/);
});
test('Curved Stitch refuses marked or non-interface edges and overlapping original',()=>{
 const {mesh,payload}=fixture();assert.throws(()=>prepareCurvedStitch(mesh,payload,[1,2],owner,[[1,2]]),/saved guide/);
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[0,1],owner),/shared manifold/);
 const overlap={...payload,uvCorners:payload.uvCorners.slice()};overlap.uvCorners[2]=overlap.uvCorners[0];assert.throws(()=>prepareCurvedStitch(mesh,overlap,[1,2],owner),/overlap/);
});

test('Curved Stitch refuses a multi-edge interface rather than removing its other seam',()=>{
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,0],[2,1,0],[0,2,0],[1,2,0],[2,2,0]],[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7]]);
 const payload={version:1,source:'boxlab',uvTopologySignature:owner.topologySignature(mesh),uvCorners:mesh.faces.map((f,i)=>f.map(id=>[.05+.2*(id%3)+(i%2)*.2,.05+.2*Math.floor(id/3)]))};
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[1,4],owner),/multiple edges/);
});

test('Explicit two-edge curved interface merges complete chain, preserves other chart and source',async()=>{
 const f=JSON.parse(readFileSync(new URL('./fixtures/uv-surface-curved-multi-stitch.boxlab',import.meta.url),'utf8')).objects[0];
 const mesh=new EditableMesh(f.mesh.vertices,f.mesh.faces),payload=f.glbResource.payload,before=JSON.stringify([mesh,payload]);
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[[1,2]],owner),/multiple edges/);
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[[1,2],[2,7]],owner,[[2,7]]),/saved guide/);
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[[1,2],[1,2]],owner),/only once/);
 assert.throws(()=>prepareCurvedStitch(mesh,payload,[[1,2],[3,2]],owner),/separate islands/);
 const s=prepareCurvedStitch(mesh,payload,[[7,2],[1,2]],owner),result=await runAutoUnwrap(s.plan.patch,backend),fit=fitCurvedStitch(s,result);
 assert.equal(fit.islandCount,2);assert.equal(fit.payload.uvCorners[4],payload.uvCorners[4]);assert(fit.stretchAfter<1.01);
 const uv=fit.payload.uvCorners;assert.deepEqual(uv[0][1],uv[1][0]);assert.deepEqual(uv[0][2],uv[1][3]);assert.deepEqual(uv[2][1],uv[3][0]);assert.deepEqual(uv[2][2],uv[3][3]);assert.equal(JSON.stringify([mesh,payload]),before);
});
