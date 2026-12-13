import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {subdivide,subdivideWithCornerUVs,directionalSubdCheck} from '../src/subdivision.js';
import {subdBaseUVError,subdBaseForUV} from '../src/uv-subd-preparation.js';
import {createSubdDisplayCache} from '../src/subd-display-cache.js';
import {applyMirror} from '../src/mirror.js';
import {resolveExportMesh} from '../src/scene-obj-export-core.js';

test('separate Keep Shape levels create the expected, watertight quad grid with unchanged corners and inherited creases',()=>{
 const box=EditableMesh.cube(1);
 box.faceGroups[0]='Direction check';
 const edge=box.edges().find(({a,b})=>box.vertices[a].x!==box.vertices[b].x);
 box.creases.set(box.edgeKey(edge.a,edge.b),.75);
 const next=subdivide(box,1,true,[2,0,1]);
 assert.equal(next.faces.length,28);
 assert.equal(next.edges().length,56);
 assert(next.edges().every(e=>e.faces.length===2));
 assert.deepEqual(next.vertices.slice(0,8),box.vertices);
 assert(next.vertices.every(p=>Math.abs(p.x)===.5||Math.abs(p.y)===.5||Math.abs(p.z)===.5));
 assert.deepEqual([...new Set(next.vertices.map(p=>p.x))].sort((a,b)=>a-b),[-.5,-.25,0,.25,.5]);
 assert.deepEqual([...new Set(next.vertices.map(p=>p.y))].sort(),[-.5,.5]);
 assert.deepEqual([...new Set(next.vertices.map(p=>p.z))].sort(),[-.5,0,.5]);
 assert.equal(next.creases.size,4);
 assert([...next.creases.values()].every(v=>v===.75));
 assert(next.faceGroups.includes('Direction check'));
 assert.deepEqual(subdivide(box,2,false,[2,0,1]),subdivide(box,2));
});

test('cache, evaluated export and actual Base preparation share directional geometry; UV corners stay per face',()=>{
 const mesh=EditableMesh.cube(1),axes=[2,0,1],settings={subd:true,subdFlat:true,subdLevel:1,subdAxes:axes,mirror:{}};
 const cache=createSubdDisplayCache(subdivide,applyMirror,subdivideWithCornerUVs);
 const display=cache.get(mesh,1,{},true,axes);
 assert.equal(cache.get(mesh,1,{},true,[...axes]),display);
 assert.notEqual(cache.get(mesh,1,{},true,[0,2,1]),display);
 const baked=subdBaseForUV({settings},mesh);
 assert(baked.ok);assert.deepEqual(baked.mesh,display);
 assert.deepEqual(resolveExportMesh({mesh,settings},true),display);
 const uvs=mesh.faces.map((_,i)=>[[i,0],[i+1,0],[i+1,1],[i,1]]);
 const mapped=cache.getWithCornerUVs(mesh,1,{},uvs,true,axes);
 assert.deepEqual(mapped.display,display);
 assert.equal(mapped.cornerUVs.length,28);
 assert(mapped.cornerUVs.flat().every(uv=>uv.length===2&&uv.every(Number.isFinite)));
});

test('ambiguous topology and excessive grids refuse Bake without changing the source; zero is an exact preview bypass',()=>{
 const mesh=EditableMesh.cube(1);
 const settings={subd:true,subdFlat:true,subdAxes:[2,0,1],mirror:{}};
 const twisted=mesh.clone();twisted.vertices[0].y+=.1;
 assert.match(directionalSubdCheck(twisted,settings.subdAxes).error,/need planar quads/);
 assert.deepEqual(subdivide(twisted,1,true,settings.subdAxes),twisted);
 assert.match(subdBaseUVError({settings},twisted),/need planar quads/);
 assert.deepEqual(subdivide(mesh,4,true,[0,0,0]),mesh);
 assert.match(subdBaseUVError({settings:{...settings,subdAxes:[0,0,0]}},mesh),/Raise at least one axis/);
 const large=subdivide(mesh,2,true);
 assert.match(directionalSubdCheck(large,[4,4,4]).error,/20,000/);
 assert.deepEqual(subdivide(large,1,true,[4,4,4]),large);
});
