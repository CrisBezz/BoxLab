import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {applyMirror} from '../src/mirror.js';
import {mirrorBaseForUV,mirrorBaseUVError} from '../src/uv-mirror-preparation.js';

test('1295 two and three Mirror axes stage exactly the existing evaluated geometry',()=>{
 const mesh=EditableMesh.cube();mesh.vertices.forEach(v=>{v.x+=2;v.y+=3;v.z+=4;});
 const before=JSON.stringify(mesh);
 for(const axes of [{x:true,y:true,z:false},{x:true,y:true,z:true}]){
  const object={settings:{mirror:axes,subd:false}},settings=JSON.stringify(object.settings);
  assert.equal(mirrorBaseUVError(object,mesh),null);
  const result=mirrorBaseForUV(object,mesh),display=applyMirror(mesh,axes);
  assert.equal(result.ok,true);assert.deepEqual(result.mesh.faces,display.faces);
  assert.deepEqual(result.mesh.vertices.map(v=>v.toArray()),display.vertices.map(v=>v.toArray()));
  assert.equal(JSON.stringify(object.settings),settings);
 }
 assert.equal(JSON.stringify(mesh),before);
});

test('1295 mirror budget counts all reflected copies before touching history',()=>{
 const mesh=EditableMesh.cube();mesh.faces=Array.from({length:700},()=>[0,1,2,3]);
 const object={settings:{mirror:{x:true,y:true,z:true}}};
 assert.match(mirrorBaseUVError(object,mesh),/limit/);
 assert.equal(mirrorBaseForUV(object,mesh).ok,false);
});
