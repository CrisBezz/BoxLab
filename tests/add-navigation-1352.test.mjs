import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';

test('Add Back restores the gallery disclosure and scroll without committing or retaining draft edits',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.add.click();
 r.find(n=>n.dataset.addWorkshop==='starters').open=true;r.panel().scrollTop=230;
 r.click('Collar');r.input('size-y',95);assert.deepEqual(r.snapshot(),before);
 r.action('back').click();
 assert.equal(r.find(n=>n.dataset.addWorkshop==='starters').open,true);
 assert.equal(r.panel().scrollTop,230);assert.deepEqual(r.snapshot(),before);
 r.click('Collar');assert.equal(r.find(n=>n.dataset.addSetting==='size-y').value,'35');
 r.action('cancel').click();assert.equal(r.panel(),undefined);assert.deepEqual(r.snapshot(),before);
});
test('Restore starter resets dimensions and density together without changing UV intent or scene',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Collar');
 const value=k=>r.find(n=>n.dataset.addSetting===k).value;
 const uv=r.find(n=>n.dataset.addSetting==='uv');uv.checked=false;
 const starterText=r.readout();r.input('x',10);r.input('size-y',120);
 assert.notEqual(r.readout(),starterText);
 r.action('restore-starter').click();
 assert.deepEqual(['x','y','size-x','size-y','size-z'].map(value),['24','8','130','35','130']);
 assert.equal(r.readout(),starterText);assert.equal(uv.checked,false);assert.deepEqual(r.snapshot(),before);
 r.click('Reset proportions');assert.deepEqual(['size-x','size-y','size-z'].map(value),['100','100','100']);
 r.action('apply').click();
 const after=r.snapshot();assert.notDeepEqual(after,before);
 r.undo();assert.deepEqual(r.snapshot(),before);r.redo();assert.deepEqual(r.snapshot(),after);
});
