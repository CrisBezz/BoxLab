import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {EditableMesh} from '../src/mesh.js';
const source=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
function runtime(){
 const c={objects:[{id:1,name:'Old',mesh:EditableMesh.cube(1)}],nextId:2,active:1,activations:[],renders:0,saves:0,modes:0,
 currentMode(){return 'face';},saveActive(){c.saves++;},uniqueName(name){return name;},cloneSettings(s){return {...s};},captureSettings(){return{};},activateObject(id){c.activations.push(id);c.active=id;},enterObjectMode(){c.modes++;},forceRender(){c.renders++;},renderOutliner(){},cloneLooseValue:v=>v};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function addObject('),source.indexOf('// Keep the current Base geometry.')),c);return c;
}
const entry=(name,kind='editable')=>({mesh:EditableMesh.cube(1),name,options:{kind,settings:{mirror:{x:false,y:false,z:false}},enterObjectMode:true,glbPassthrough:{source:'nomad'}}});
test('1467 imported assembly stages shared native records and activates only the last editable part',()=>{
 const c=runtime(),records=c.addImportedMeshes([entry('Old'),entry('Old'),entry('Panel')]);
 assert.deepEqual(Array.from(records,o=>[o.id,o.name]),[[2,'Old 2'],[3,'Old 3'],[4,'Panel']]);
 assert.deepEqual(c.activations,[4]);assert.equal(c.modes,1);assert.equal(c.objects.length,4);assert.equal(c.nextId,5);assert(records.every(o=>o.glbPassthrough.source==='nomad'&&!o.locked));
});
test('1467 reference batch retains active object, locks all parts and renders once',()=>{
 const c=runtime();c.addImportedMeshes([entry('Part','reference'),entry('Part','reference')]);
 assert.equal(c.active,1);assert.equal(c.renders,1);assert.equal(c.saves,1);assert.deepEqual(c.activations,[]);assert(c.objects.slice(1).every(o=>o.locked&&o.kind==='reference'));
});
test('1467 failed staged clone cannot consume names or IDs or add a partial assembly',()=>{
 const c=runtime(),bad=entry('Broken');bad.mesh={clone(){throw Error('clone failed');}};
 assert.throws(()=>c.addImportedMeshes([entry('New'),bad]),/clone failed/);assert.equal(c.objects.length,1);assert.equal(c.nextId,2);assert.equal(c.saves,0);assert.deepEqual(c.activations,[]);
 assert.equal(c.addImportedMeshes([entry('New'),entry('New')])[0].id,2);
});
