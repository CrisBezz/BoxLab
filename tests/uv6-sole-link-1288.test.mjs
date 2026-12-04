import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {EditableMesh} from '../src/mesh.js';

test('1288 last linked object detaches through original Make Unique with one history checkpoint',()=>{
 const source=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
 const block=source.slice(source.indexOf('function makeObjectsUnique('),source.indexOf('function joinObjects('));
 const mesh=EditableMesh.cube(),active={id:1,name:'Last link',sourceId:'source-1',mesh:mesh.clone(),instanceMatrix:Array(16).fill(0)};
 const live=mesh.clone(),before={sourceId:active.sourceId,mesh:active.mesh.clone(),instanceMatrix:[...active.instanceMatrix]};
 let checkpoints=0,saved=0,replaced=0,rendered=0;
 const context={objects:[active],activeId:1,status:{},activeObject:()=>active,linkedCount:()=>1,
  saveActive:()=>saved++,state:()=>({mesh:live}),materializeLinkedObject:object=>{object.mesh=object.mesh.clone();return object.mesh.clone();},
  replaceMeshInPlace:()=>replaced++,detachLinkedObject:object=>{delete object.sourceId;delete object.instanceMatrix;return true;},
  forceRender:()=>rendered++,renderOutliner:()=>{},__boxlabObjectSelection:{refresh:()=>{}},
  __boxlabObjectHistory:{checkpoint:()=>checkpoints++}};
 vm.createContext(context);vm.runInContext(block,context);
 assert.equal(vm.runInContext('makeActiveUnique()',context),true);
 assert.equal(active.sourceId,undefined);assert.equal(checkpoints,1);assert.equal(saved,1);assert.equal(replaced,1);assert.equal(rendered,1);
 assert.equal(vm.runInContext('makeActiveUnique()',context),false);assert.equal(checkpoints,1);
 Object.assign(active,before);assert.equal(active.sourceId,'source-1');
});
