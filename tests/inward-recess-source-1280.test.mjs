import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {parseEditableOBJ} from '../src/obj-facegroups-core.js';
import {buildNegativeExtrude,validateThrough,firstThroughContact} from '../src/through-kernel.js';
import {volume,snapshot,faceRuntime} from './helpers/negative-extrude-runtime.mjs';
const source=fs.readFileSync(new URL('./fixtures/inward-recess-1280.obj',import.meta.url),'utf8');
const fixture=()=>{const {mesh}=parseEditableOBJ(source)[0];return new EditableMesh(mesh.vertices,mesh.faces,mesh.creases,mesh.faceGroups);};
for(const faces of [[23],[33],[31],[23,33,31]])test(`1280 attached OBJ inward recess ${faces.join(',')} stays closed and source unchanged`,()=>{
 const mesh=fixture(),before=snapshot(mesh),result=buildNegativeExtrude(mesh,faces,-.087);
 assert.equal(validateThrough(mesh).ok,true);assert.equal(result.ok,true,result.reason);
 assert.equal(validateThrough(result.mesh).ok,true);assert.equal(snapshot(mesh),before);
 assert.deepEqual(result.faceIndices,faces);assert.ok(volume(result.mesh)<volume(mesh)-.001);
});
test('1280 actual face session commits one shallow recess with Undo and Redo',()=>{
 const mesh=fixture(),before=snapshot(mesh),f=faceRuntime(mesh,[23,33,31]);f.exact(-.087);
 assert.equal(validateThrough(mesh).ok,true);assert.equal(f.history.undoStack.length,1);
 const after=snapshot(mesh),undone=f.history.undo(mesh);assert.equal(snapshot(undone),before);assert.equal(snapshot(f.history.redo(undone)),after);
});
test('1280 opposite-wall contact remains on strict prism path',()=>{
 const mesh=fixture(),face=23,contact=firstThroughContact(mesh,face,2);assert.ok(contact?.distance>0);
 const result=buildNegativeExtrude(mesh,[face],-(contact.distance+.1));
 assert.notEqual(result.mode,'negative-recess');
});
