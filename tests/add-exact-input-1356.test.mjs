import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {makePrimitive} from '../src/primitive-factory.js';

const editor=(r,id)=>r.find(n=>n.dataset.addExact===id);
const slider=(r,id)=>r.find(n=>n.dataset.addSetting===id);
const type=(r,id,value,finish='Enter')=>{
 const field=editor(r,id);field.value=value;
 if(finish==='blur')field.dispatchEvent({type:'blur'});
 else field.dispatchEvent({type:'keydown',key:finish,preventDefault(){},stopPropagation(){}});
};
const size=(mesh,key)=>Math.max(...mesh.vertices.map(v=>v[key]))-Math.min(...mesh.vertices.map(v=>v[key]));

test('Add exact dimensions commit the typed decimals, not the slider increment',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Frame');
 type(r,'width','1.2375');type(r,'height','2,1375');type(r,'depth','.3475','blur');type(r,'thickness','.1275');
 assert.equal(slider(r,'width').value,'1.2375');assert.equal(slider(r,'thickness').value,'0.1275');
 assert.match(r.readout(),/1\.2375 × 2\.1375 × 0\.3475 units/);assert.deepEqual(r.snapshot(),before);
 const expected=makePrimitive('frame',{width:1.2375,height:2.1375,depth:.3475,thickness:.1275});
 r.action('apply').click();const actual=r.manager.objects.at(-1).mesh;
 assert.deepEqual(actual.vertices.map(v=>v.toArray()),expected.vertices.map(v=>v.toArray()));
 assert.equal(size(actual,'x'),1.2375);r.undo();assert.deepEqual(r.snapshot(),before);
});
test('invalid values cannot Apply, Escape restores the prior value, and touch sliders remain available',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Arch');const original=r.readout();
 for(const bad of ['5','7.5','2','abc','2e1','', '25']){
  type(r,'segments',bad);assert.equal(r.action('apply').disabled,true);assert.equal(r.readout(),original);
  r.action('apply').click();assert.deepEqual(r.snapshot(),before);
 }
 type(r,'segments','6','Escape');assert.equal(editor(r,'segments').value,'10');
 type(r,'segments','14');assert.equal(slider(r,'segments').value,'14');assert.equal(r.action('apply').disabled,false);
 r.input('segments',15);assert.equal(editor(r,'segments').value,'16');assert.deepEqual(r.snapshot(),before);
});
test('typed legacy proportions are not rounded to the slider and type-in follows reset',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Cube');
 type(r,'size-x','137.5');assert.equal(editor(r,'size-x').value,'137.5');
 r.action('apply').click();assert.equal(size(r.manager.objects.at(-1).mesh,'x'),1.375);
 r.undo();assert.deepEqual(r.snapshot(),before);
 r.open('Cube');type(r,'size-x','147.2');r.click('Reset proportions');
 assert.equal(editor(r,'size-x').value,'100');
});
