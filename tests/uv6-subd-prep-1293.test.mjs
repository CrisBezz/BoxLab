import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {subdBaseForUV,subdBaseUVError} from '../src/uv-subd-preparation.js';

test('1293 stages the existing Catmull–Clark result for an unpainted native SubD Base',()=>{
 const mesh=EditableMesh.cube(),object={settings:{subd:true,subdLevel:2,mirror:{x:false,y:false,z:false}}};
 const before=JSON.stringify(mesh),settings=JSON.stringify(object.settings);
 const result=subdBaseForUV(object,mesh);
 assert.equal(result.ok,true);assert.equal(result.mesh.faces.length,96);
 assert.equal(JSON.stringify(mesh),before);assert.equal(JSON.stringify(object.settings),settings);
 assert.equal(subdBaseUVError(object,mesh),null);
});

test('1293 refuses unsupported provenance, paint, linked objects, UV ownership and excess output',()=>{
 const mesh=EditableMesh.cube(),base={settings:{subd:true,subdLevel:1,mirror:{}}};
 for(const patch of [{glbPassthrough:{source:'nomad'}},{colourPaint:{}},{sourceId:'linked'},{settings:{subd:false,subdLevel:1,mirror:{x:true,y:true}}},{materials:[{}]}]){
  const object={...base,...patch},before=JSON.stringify(mesh);
  assert.equal(subdBaseForUV(object,mesh).ok,false);
  assert.equal(JSON.stringify(mesh),before);
 }
 const large=EditableMesh.cube();large.faces=Array.from({length:100},()=>[...mesh.faces[0]]);
 assert.match(subdBaseUVError({settings:{subd:true,subdLevel:4,mirror:{}}},large),/limit/);
 const panel=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 const manager=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
 assert.match(panel,/id="meshHealthUVApplySubd"/);
 assert.match(panel,/m\.applySubdForUV\(\)/);
 assert.match(manager,/const result=subdBaseForUV\(object,live,globalThis\.__boxlabExportAs\?\.topologySignature,options\)/);
 assert.match(manager,/object\.settings=cloneSettings\(\{\.\.\.object\.settings,subd:false,mirror:\{x:false,y:false,z:false\}\}\)/);
});
