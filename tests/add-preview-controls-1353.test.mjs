import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';

test('Add Scale all multiplies the shaped candidate exactly, preserves its proportions and UVs, and commits once',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Cube');
 r.input('size-x',150);r.input('size-y',50);
 r.input('size-all',200);assert.match(r.readout(),/3 × 1 × 2 units/);
 assert.deepEqual(r.snapshot(),before);r.action('apply').click();
 const object=r.manager.objects.at(-1),extent=k=>Math.max(...object.mesh.vertices.map(v=>v[k]))-Math.min(...object.mesh.vertices.map(v=>v[k]));
 assert.deepEqual(['x','y','z'].map(extent),[3,1,2]);
 const uv=inspectImportedUV(object.mesh,object.glbPassthrough,meshTopologySignature);
 assert.equal(uv.state,'ready');assert.equal(uv.mappedFaces,object.mesh.faces.length);
 const created=r.snapshot();r.undo();assert.deepEqual(r.snapshot(),before);r.redo();assert.deepEqual(r.snapshot(),created);
});
test('Add Scale all stays planar, and Reset or Restore starter clears the whole-size factor without committing',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Plane');r.input('size-all',300);
 assert.match(r.readout(),/3 × 0 × 3 units/);r.click('Reset proportions');
 assert.match(r.readout(),/1 × 0 × 1 units/);r.action('cancel').click();
 r.open('Collar');const starter=r.readout();r.input('size-all',50);assert.notEqual(r.readout(),starter);
 r.action('restore-starter').click();assert.equal(r.readout(),starter);assert.deepEqual(r.snapshot(),before);
});
test('Add camera presets and edge overlay are private and free orbit clears the preset highlight',()=>{
 const r=addObjectRuntime(),before=r.snapshot();r.open('Cube');r.input('size-y',200);
 const view=key=>r.find(n=>n.dataset.addPreviewView===key),canvas=r.find(n=>n.dataset.addPreview==='mesh');
 const frame=()=>JSON.stringify(r.draws.slice(r.draws.findLastIndex(d=>d.clear)));
 const iso=frame();view('top').click();assert.notEqual(frame(),iso);assert.equal(view('iso').attributes['aria-pressed'],'false');
 assert.equal(view('top').attributes['aria-pressed'],'true');view('iso').click();assert.equal(frame(),iso);
 view('edges').click();assert.equal(view('edges').attributes['aria-pressed'],'false');
 const dispatch=(type,x,y)=>canvas.dispatchEvent({type,pointerId:1,button:0,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
 dispatch('pointerdown',10,10);dispatch('pointermove',30,20);assert.equal(view('iso').attributes['aria-pressed'],'false');
 dispatch('pointerup',30,20);assert.deepEqual(r.snapshot(),before);r.action('cancel').click();assert.deepEqual(r.snapshot(),before);
});
