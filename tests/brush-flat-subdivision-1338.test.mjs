import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {subdivide,subdivideWithCornerUVs} from '../src/subdivision.js';
import {createSubdDisplayCache} from '../src/subd-display-cache.js';
import {applyMirror} from '../src/mirror.js';
import {resolveExportMesh} from '../src/scene-obj-export-core.js';
import {createRefineBrushPlan,applyRefineBrushDab} from '../src/component-refine-brush-core.js';

test('Shape-preserving subdivision keeps the cube corners, quad children and native export in sync',()=>{
 const cube=EditableMesh.cube(1),flat=subdivide(cube,1,true),smooth=subdivide(cube);
 assert.equal(flat.faces.length,24);assert.equal(flat.vertices.length,26);
 assert.deepEqual(flat.faces,smooth.faces);assert.deepEqual(flat.vertices.slice(0,8),cube.vertices);
 assert.notDeepEqual(smooth.vertices.slice(0,8),cube.vertices);
 for(const v of flat.vertices)assert(v.toArray().some(x=>Math.abs(x)===.5));
 assert.deepEqual(resolveExportMesh({mesh:cube,settings:{subdLevel:1,subdFlat:true}},true).vertices,flat.vertices);
 const cache=createSubdDisplayCache(subdivide,applyMirror,subdivideWithCornerUVs);
 const rounded=cache.get(cube,1,{});assert.equal(cache.get(cube,1,{}),rounded);assert(cache.hit);
 const keep=cache.get(cube,1,{},true);assert.notEqual(keep,rounded);assert(!cache.hit);assert.deepEqual(keep.vertices,flat.vertices);
 const uvs=cube.faces.map((_,i)=>[[i,0],[i+1,0],[i+1,1],[i,1]]);
 const mapped=subdivideWithCornerUVs(cube,uvs,1,true);
 assert.deepEqual(mapped.mesh.vertices,flat.vertices);assert.deepEqual(mapped.cornerUVs[0],[[0,0],[.5,0],[.5,.5],[0,.5]]);
});

test('Smooth rounds unpinned box corners, not pins or protected sharp edges when off',()=>{
 const box=subdivide(EditableMesh.cube(1),1,true),m=box.clone(),weights=box.vertices.map(()=>1);
 assert(applyRefineBrushDab(m,createRefineBrushPlan(m),weights,{kind:'smooth',pins:new Set([0,1,2])}));
 for(const i of [0,1,2])assert.deepEqual(m.vertices[i],box.vertices[i]);
 assert(m.vertices[3].length()<box.vertices[3].length());
 const protectedBox=box.clone();assert(!applyRefineBrushDab(protectedBox,createRefineBrushPlan(protectedBox),weights,{kind:'smooth',roundEdges:false}));
});

test('Relax evens a skewed straight edge without rounding it or its corners',()=>{
 const m=subdivide(EditableMesh.cube(1),1,true),i=m.vertices.findIndex(v=>v.x===0&&v.y===-.5&&v.z===-.5);
 assert(i>=8);m.vertices[i].x=.12;
 const w=m.vertices.map((_,j)=>j===i?1:0),before=m.clone();
 assert(applyRefineBrushDab(m,createRefineBrushPlan(m),w,{kind:'relax'}));
 assert(m.vertices[i].x<.12);assert.equal(m.vertices[i].y,-.5);assert.equal(m.vertices[i].z,-.5);
 assert.deepEqual(m.vertices.slice(0,8),before.vertices.slice(0,8));
});
