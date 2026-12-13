import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createRefineBrushPlan,applyRefineBrushDab} from '../src/component-refine-brush-core.js';
const make=()=>new EditableMesh([[-1,-1,0],[0,-1,0],[1,-1,0],[-1,0,0],[.25,.1,.30],[1,0,0],[-1,1,0],[0,1,0],[1,1,0]].map(p=>new Vector3(...p)),[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7]]);
test('Relax redistributes tangent to the patch while Smooth also rounds the depth',()=>{
 const a=make(),b=make(),w=Array(9).fill(1),base=a.clone(),params={strength:.9,view:()=>new Vector3(0,0,1)};
 assert(applyRefineBrushDab(a,createRefineBrushPlan(a),w,{...params,kind:'relax'}));
 assert(applyRefineBrushDab(b,createRefineBrushPlan(b),w,{...params,kind:'smooth'}));
 assert(a.vertices[4].x<.25);assert(Math.abs(a.vertices[4].z-.3)<1e-12);
 assert(b.vertices[4].z<.24);assert.deepEqual(a.faces,base.faces);assert.deepEqual(b.faces,base.faces);
 for(let i=0;i<9;i++)if(i!==4){assert.deepEqual(a.vertices[i],base.vertices[i]);assert.deepEqual(b.vertices[i],base.vertices[i]);}
});
test('Refinement skips marked creases, backs, unweighted vertices, boundaries and unsupported size',()=>{
 const m=make(),base=m.clone();
 assert(!applyRefineBrushDab(m,createRefineBrushPlan(m),Array(9).fill(1),{kind:'smooth',view:()=>new Vector3(0,0,-1)}));
 assert(!applyRefineBrushDab(m,createRefineBrushPlan(m),Array(9).fill(0),{kind:'smooth'}));
 m.creases.set(m.edgeKey(1,4),1);
 assert(!applyRefineBrushDab(m,createRefineBrushPlan(m),Array(9).fill(1),{kind:'smooth'}));
 assert.deepEqual(m.vertices,base.vertices);assert.equal(createRefineBrushPlan({vertices:Array(8001),faces:[]}),null);
});
