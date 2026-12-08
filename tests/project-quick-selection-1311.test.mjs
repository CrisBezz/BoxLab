import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

const make=(v,f,c,g)=>new EditableMesh(v,f,c,g);
function scene(){
 const mesh=EditableMesh.cube(),topology=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`;
 return {activeId:1,selected:[1],multi:false,objects:[{id:1,name:'Cube',mesh}],quickSelections:[
  {objectId:1,slot:'A',mode:'edge',indices:[0,3],topology},
  {objectId:1,slot:'B',mode:'face',indices:[1,4],topology}
 ]};
}
test('1311 saved Quick Sets survive exact .boxlab project roundtrip',()=>{
 const source=scene(),encoded=encodeBoxlabScene(source),restored=decodeBoxlabScene(JSON.parse(JSON.stringify(encoded)),make);
 assert.deepEqual(restored.quickSelections,source.quickSelections);
 assert.deepEqual(encodeBoxlabScene(restored),encoded);
 const legacy=scene();delete legacy.quickSelections;
 assert(!Object.hasOwn(encodeBoxlabScene(legacy),'quickSelections'));
});
test('1311 stale, duplicate, out-of-range and mismatched-object sets refuse without altering the source',()=>{
 const base=encodeBoxlabScene(scene()),original=JSON.stringify(base);
 for(const change of [
  item=>{item.topology='stale'},item=>{item.indices=[100]},item=>{item.objectId=2},item=>{item.mode='object'}
 ]){
  const invalid=JSON.parse(original);change(invalid.quickSelections[0]);
  assert.throws(()=>decodeBoxlabScene(invalid,make),/quick selection/i);
 }
 const duplicate=JSON.parse(original);duplicate.quickSelections[1].slot='A';
 assert.throws(()=>decodeBoxlabScene(duplicate,make),/Duplicate quick selection/);
 assert.equal(JSON.stringify(base),original);
});
