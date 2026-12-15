import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';

test('Add Back restores the gallery scroll without committing or retaining draft edits',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.add.click();
 assert(!r.find(n=>n.dataset.addWorkshop));r.panel().scrollTop=230;
 r.click('Tube');r.input('shape',55);assert.deepEqual(r.snapshot(),before);
 r.action('back').click();
 assert.equal(r.panel().scrollTop,230);assert.deepEqual(r.snapshot(),before);
 r.click('Tube');assert.equal(r.find(n=>n.dataset.addSetting==='shape').value,'25');
 r.action('cancel').click();assert.equal(r.panel(),undefined);assert.deepEqual(r.snapshot(),before);
});
