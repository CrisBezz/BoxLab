import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {mirrorBaseForUV,mirrorBaseUVError} from '../src/uv-mirror-preparation.js';

test('1292 stages one native Mirror axis without changing source mesh or modifier',()=>{
 const mesh=EditableMesh.cube(),object={settings:{mirror:{x:true,y:false,z:false},subd:false}};
 mesh.vertices.forEach(v=>v.x+=2);
 const before=JSON.stringify(mesh),settings=JSON.stringify(object.settings);
 const result=mirrorBaseForUV(object,mesh);
 assert.equal(result.ok,true);assert.equal(result.mesh.faces.length,mesh.faces.length*2);
 assert.equal(JSON.stringify(mesh),before);assert.equal(JSON.stringify(object.settings),settings);
 assert.equal(mirrorBaseUVError(object,mesh),null);
});

test('1292 refuses imported, painted, linked, SubD, multiple-axis and UV-owned meshes',()=>{
 const mesh=EditableMesh.cube(),base={settings:{mirror:{x:true}}};
 for(const patch of [{glbPassthrough:{source:'glb'}},{colourPaint:{}},{sourceId:'linked'},{settings:{mirror:{x:true},subd:true}},{settings:{mirror:{x:true,y:true}}},{materials:[{}]}]){
  const object={...base,...patch},before=JSON.stringify(mesh);
  assert.equal(mirrorBaseForUV(object,mesh).ok,false);
  assert.equal(JSON.stringify(mesh),before);
 }
 const panel=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 const manager=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
 assert.match(panel,/id="meshHealthUVApplyMirror"/);
 assert.match(panel,/m\.applyMirrorForUV\(\)/);
 assert.match(manager,/checkpointSnapshot\?\.\(before,live\)/);
 assert.match(manager,/replaceMeshInPlace\(live,result\.mesh\)/);
});
