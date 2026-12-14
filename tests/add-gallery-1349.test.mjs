import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
test('1349 Add offers visual cards without touching the scene and opens the original settings',()=>{
 const r=addObjectRuntime(),before=r.snapshot();
 r.add.click();
 for(const type of ['cube','plane','cylinder','sphere','cone','torus','text']){
  const card=r.find(n=>n.dataset.primitive===type);
  assert(card.children.some(n=>n.dataset.addPreview==='card'));
 }
 assert(r.draws.filter(d=>d.path).length>60);assert.deepEqual(r.snapshot(),before);
 r.click('Torus');assert(r.find(n=>n.dataset.addPreview==='mesh'));assert.match(r.readout(),/faces/);
 r.action('cancel').click();assert.deepEqual(r.snapshot(),before);
});
