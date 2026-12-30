import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/refine-dense-fixture.mjs';
import {refineWholeMeshPass as before} from './fixtures/performance/refine-core-1489.js';
import {refineWholeMeshPass as after} from '../src/component-refine-brush-core.js';
const sig=m=>({vertices:m.vertices.map(v=>v.toArray()),faces:m.faces,creases:[...m.creases],groups:m.faceGroups});
test('Dense curved native refine pass preserves exact old coordinates and metadata across repeat mixed passes',()=>{
 const mesh=fixture(48),original=sig(mesh);
 for(let i=0;i<mesh.faces.length;i+=17){const [a,b,c,d]=mesh.faces[i];mesh.faces.splice(i,1,[a,b,c],[a,c,d]);mesh.faceGroups.splice(i,1,mesh.faceGroups[i],mesh.faceGroups[i]);}
 mesh.creases.set(mesh.edgeKey(150,151),.5);
 const source=JSON.stringify(sig(mesh));
 let a=mesh,b=mesh;
 for(const [kind,strength] of [['smooth',.8],['relax',.6],['smooth',1],['relax',.3]]){
  a=before(a,kind,strength);b=after(b,kind,strength);
  assert.deepEqual(sig(b),sig(a));
  assert.equal(JSON.stringify(sig(mesh)),source);
 }
 assert.notDeepEqual(sig(b).vertices,original.vertices);
 assert.deepEqual(sig(b).faces,mesh.faces);
 assert.equal(after(mesh,'smooth',0),mesh);
});
