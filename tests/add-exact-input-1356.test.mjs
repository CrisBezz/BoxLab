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

test('project millimetres drive exact architectural dimensions without modifying native limits or history',()=>{
 const r=addObjectRuntime({unit:'mm'}),before=r.snapshot();r.open('Frame');
 assert.equal(editor(r,'width').value,'1200');assert.equal(slider(r,'width').value,'1.2');assert.equal(slider(r,'width').min,'0.4');assert.equal(slider(r,'width').max,'8');
 assert.equal(editor(r,'width').attributes['aria-label'],'Width (mm) exact value');
 type(r,'width','1237.5');type(r,'height','2137,5');type(r,'depth','347.5','blur');type(r,'thickness','127.5');
 assert.equal(slider(r,'width').value,'1.2375');assert.equal(slider(r,'thickness').value,'0.1275');
 assert.equal(slider(r,'depth').attributes['aria-valuetext'],'347.5 mm');
 assert.match(r.readout(),/1237\.5 × 2137\.5 × 347\.5 mm/);assert.deepEqual(r.snapshot(),before);
 type(r,'width','399');assert(r.action('apply').disabled);assert.match(r.find(n=>Object.hasOwn(n.dataset,'addExactFeedback')).textContent,/400 to 8000/);
 type(r,'width','1237.5','Escape');assert(!r.action('apply').disabled);
 r.action('apply').click();const mesh=r.manager.objects.at(-1).mesh;
 assert.deepEqual(mesh.vertices.map(v=>v.toArray()),makePrimitive('frame',{width:1.2375,height:2.1375,depth:.3475,thickness:.1275}).vertices.map(v=>v.toArray()));
 r.undo();assert.deepEqual(r.snapshot(),before);
});
test('centimetres retain frame thickness clamp and arc/step counts, percentages stay dimensionless',()=>{
 const r=addObjectRuntime({unit:'cm'});r.open('Frame');
 type(r,'thickness','50');type(r,'width','40');
 assert.equal(slider(r,'thickness').max,'0.18');assert.equal(editor(r,'thickness').value,'18');
 r.action('cancel').click();r.open('Arch');
 type(r,'span','200');type(r,'legs','0');type(r,'segments','14');
 assert.equal(slider(r,'span').value,'2');assert.equal(slider(r,'segments').value,'14');
 r.action('cancel').click();r.open('Stairs');
 type(r,'run','230');type(r,'steps','7');assert.equal(slider(r,'run').value,'2.3');assert.equal(editor(r,'steps').value,'7');
 r.action('cancel').click();r.open('Wedge');
 type(r,'landing','25');assert.equal(slider(r,'landing').value,'25');
 r.action('cancel').click();r.open('Cube');
 type(r,'size-x','137.5');assert.equal(slider(r,'size-x').value,'137.5');assert.match(r.readout(),/137\.5 × 100 × 100 cm/);
});
