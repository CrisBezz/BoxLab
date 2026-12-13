import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {subdivide} from '../src/subdivision.js';
import {createRefineBrushPlan,applyRefineBrushDab,refineWholeMeshPass} from '../src/component-refine-brush-core.js';

const cube=()=>subdivide(EditableMesh.cube(1),1,true);
const apply=(mesh,options={})=>applyRefineBrushDab(mesh,createRefineBrushPlan(mesh),mesh.vertices.map(()=>1),{kind:'smooth',...options});

test('Smooth Bend Limit uses the incident face-normal angle, with the exact limit allowed',()=>{
 const original=cube(),held=original.clone(),free=original.clone(),exact=original.clone(),loose=original.clone();
 assert(!apply(held,{bendAngle:89}));
 assert.deepEqual(held.vertices,original.vertices);
 assert(apply(free));assert(apply(exact,{bendAngle:90}));assert(apply(loose,{bendAngle:120}));
 assert.deepEqual(exact.vertices,free.vertices);assert.deepEqual(loose.vertices,free.vertices);
 assert.notDeepEqual(free.vertices.slice(0,8),original.vertices.slice(0,8));
});

test('Allowing steeper bends cannot override pinned vertices or marked creases',()=>{
 const m=cube();const [edge]=m.edges();m.creases.set(m.edgeKey(edge.a,edge.b),1);
 const pin=m.vertices.findIndex((_,i)=>i<8&&i!==edge.a&&i!==edge.b);
 const before=m.clone();assert(apply(m,{bendAngle:180,pins:new Set([pin])}));
 for(const i of [edge.a,edge.b,pin])assert.deepEqual(m.vertices[i],before.vertices[i]);
 assert.deepEqual(m.faces,before.faces);
});

test('Relax and global Smooth do not inherit the component Smooth angle',()=>{
 const m=cube(),i=m.vertices.findIndex(v=>v.x===0&&v.y===-.5&&v.z===-.5);
 m.vertices[i].x=.12;
 const a=m.clone(),b=m.clone();
 assert(apply(a,{kind:'relax',bendAngle:5}));assert(apply(b,{kind:'relax',bendAngle:180}));
 assert.deepEqual(a.vertices,b.vertices);
 const global=refineWholeMeshPass(m,'smooth',.5);
 assert.notDeepEqual(global.vertices,m.vertices);
});
