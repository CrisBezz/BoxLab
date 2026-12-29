import test from 'node:test';
import assert from 'node:assert/strict';
import {projectUnit,setProjectUnit,sceneLength,displayLength,lengthUnitLabel} from '../src/project-units.js';
import {parseTransformExpression} from '../src/transform-expression.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {EditableMesh} from '../src/mesh.js';
test('physical units convert only lengths; finite arithmetic and generic units remain exact',()=>{
 assert.equal(projectUnit(),'model');
 for(const [u,f] of [['model',1],['m',1],['cm',100],['mm',1000]]){
  assert.equal(setProjectUnit(u),u);
  assert.equal(sceneLength(parseTransformExpression('125/2')),62.5/f);
  assert.equal(displayLength(-.5),-.5*f);
  assert.equal(sceneLength(displayLength(2.125)),2.125);
  assert.equal(lengthUnitLabel(),u==='model'?'model units':u);
 }
 assert.equal(displayLength(Number.MAX_VALUE),null);
 assert.equal(sceneLength(Number.MIN_VALUE),null);
 assert.throws(()=>setProjectUnit('feet'),/Invalid project length unit/);
 assert.equal(projectUnit(),'mm');setProjectUnit('model');
});
test('native project optional units are canonical; old projects omit field and do not inherit unit',()=>{
 const original={objects:[{id:1,name:'Cube',kind:'editable',mesh:EditableMesh.cube(1),settings:{}}],activeId:1,selected:[1]};
 const codec=data=>decodeBoxlabScene(data,(v,f,c,g)=>new EditableMesh(v,f,c,g));
 const legacy=encodeBoxlabScene(original);
 assert(!Object.hasOwn(legacy,'lengthUnit'));assert.deepEqual(encodeBoxlabScene(codec(legacy)),legacy);
 for(const lengthUnit of ['mm','cm','m','model']){
   const data=encodeBoxlabScene({...original,lengthUnit});
   assert.deepEqual(data.objects,legacy.objects);assert.deepEqual(encodeBoxlabScene(codec(data)),data);
 }
 for(const lengthUnit of ['ft',1,null,{},[],'__proto__']){
  assert.throws(()=>codec({...legacy,lengthUnit}),/Invalid project length unit/);
  assert.throws(()=>encodeBoxlabScene({...original,lengthUnit}),/Invalid project length unit/);
 }
});
