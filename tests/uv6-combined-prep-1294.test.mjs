import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {subdivide} from '../src/subdivision.js';
import {applyMirror} from '../src/mirror.js';
import {subdBaseForUV,subdBaseUVError} from '../src/uv-subd-preparation.js';

test('1294 combined preparation matches existing SubD-then-Mirror display order',()=>{
 const mesh=EditableMesh.cube();mesh.vertices.forEach(v=>v.x+=2);
 const object={settings:{subd:true,subdLevel:2,mirror:{x:true,y:false,z:false}}};
 const before=JSON.stringify(mesh),settings=JSON.stringify(object.settings);
 assert.equal(subdBaseUVError(object,mesh),null);
 const result=subdBaseForUV(object,mesh),display=applyMirror(subdivide(mesh,2),object.settings.mirror);
 assert.equal(result.ok,true);assert.equal(result.mesh.faces.length,display.faces.length);
 assert.deepEqual(result.mesh.faces,display.faces);
 assert.deepEqual(result.mesh.vertices.map(v=>v.toArray()),display.vertices.map(v=>v.toArray()));
 assert.equal(JSON.stringify(mesh),before);assert.equal(JSON.stringify(object.settings),settings);
});

test('1294 limits combined result and retains provenance/refusal gates',()=>{
 const mesh=EditableMesh.cube(),settings={subd:true,subdLevel:1,mirror:{x:true}};
 for(const patch of [{glbPassthrough:{source:'glb'}},{colourPaint:{}},{sourceId:'linked'},{settings:{...settings,subd:false,mirror:{x:true,y:true}}}]){
  assert.equal(subdBaseForUV({settings,...patch},mesh).ok,false);
 }
 const large=EditableMesh.cube();large.faces=Array.from({length:100},()=>[...mesh.faces[0]]);
 assert.match(subdBaseUVError({settings:{...settings,subdLevel:4}},large),/limit/);
 const manager=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
 const panel=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 assert.match(manager,/object\.settings=cloneSettings\(\{\.\.\.object\.settings,subd:false,mirror:\{x:false,y:false,z:false\}\}\)/);
 assert.match(panel,/Apply SubD \+ Mirror for UV/);
});
