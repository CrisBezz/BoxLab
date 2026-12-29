import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
const make=(v,f,c,g)=>new EditableMesh(v,f,c,g);
function scene(){
 const mesh=EditableMesh.cube(),topology=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`;
 return {activeId:1,selected:[1],multi:false,objects:[{id:1,name:'Cube',mesh}],uvSeamGuides:[{objectId:1,topology,edges:[[4,7],[7,6]]}]};
}
test('1473 independent seam guides round-trip exactly with no UV payload, legacy bytes unchanged',()=>{
 const s=scene(),encoded=encodeBoxlabScene(s),decoded=decodeBoxlabScene(JSON.parse(JSON.stringify(encoded)),make);
 assert.deepEqual(decoded.uvSeamGuides,s.uvSeamGuides);
 assert.deepEqual(encodeBoxlabScene(decoded),encoded);
 assert(!decoded.objects[0].glbPassthrough);
 delete s.uvSeamGuides;const legacy=encodeBoxlabScene(s);assert(!Object.hasOwn(legacy,'uvSeamGuides'));assert.deepEqual(encodeBoxlabScene(decodeBoxlabScene(legacy,make)),legacy);
});
test('1473 rejects forged topology, diagonal, duplicate or unknown guide before Open',()=>{
 const source=encodeBoxlabScene(scene());
 for(const change of [
  s=>s.uvSeamGuides[0].topology='stale',s=>s.uvSeamGuides[0].edges=[[4,6]],
  s=>s.uvSeamGuides[0].edges=[[4,7],[7,4]],s=>s.uvSeamGuides[0].objectId=9,
  s=>s.uvSeamGuides[0].edges=[[4,99]],s=>s.uvSeamGuides.push(s.uvSeamGuides[0]),
  s=>s.objects[0].locked=true
 ]){const invalid=structuredClone(source);change(invalid);assert.throws(()=>decodeBoxlabScene(invalid,make),/UV seam guide/i);}
});
