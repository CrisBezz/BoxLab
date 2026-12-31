import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {grid,frameOwner} from './helpers/gizmo-edge-frame-fixture.mjs';
const xyz=v=>v?.toArray()??null;
const instrument=mesh=>{const base=mesh.edges;let count=0;mesh.edges=function(...args){count++;return base.apply(this,args);};return ()=>count;};
test('dense actual gizmo selected edge indices and center retain order, position and selection exactness while warm frames avoid rebuilding edges',()=>{
 const mesh=grid(48);const count=instrument(mesh),ids=[413,0,65,413,1,-1,999999];
 const current=frameOwner(mesh,ids),old=frameOwner(mesh,ids,true);
 const expected=xyz(old.frame()),expectedIndices=old.indices(),baseline=count();
 assert.deepEqual(xyz(current.frame()),expected);assert.deepEqual(current.indices(),expectedIndices);
 assert.equal(count(),baseline+1);
 for(let i=0;i<120;i++){assert.deepEqual(xyz(current.frame()),expected);}
 assert.equal(count(),baseline+1);
 for(const id of expectedIndices)mesh.vertices[id].x+=.125;
 const shifted=xyz(old.frame()),before=count();
 assert.deepEqual(xyz(current.frame()),shifted);assert.equal(count(),before);
 current.c.ids=[1,0,65,413];old.c.ids=current.c.ids;
 assert.deepEqual(xyz(current.frame()),xyz(old.frame()));assert.deepEqual(current.indices(),old.indices());
 assert.notDeepEqual(shifted,expected);
 assert(current.record().words.byteLength<=2*1024*1024);
 const snapshot=current.indices();snapshot.push(-9);assert(!current.indices().includes(-9));
});
test('same-length in-place edits, face reorder, source switch, owner changes, vertex deletion and fallback do not reuse stale indices',()=>{
 const mesh=grid(8),current=frameOwner(mesh,[0,1,2,3]),old=frameOwner(mesh,[0,1,2,3],true);
 const assertParity=()=>{assert.deepEqual(current.indices(),old.indices());assert.deepEqual(xyz(current.frame()),xyz(old.frame()));};
 assertParity();const before=current.record().words;
 mesh.faces[0].reverse();assertParity();assert.notEqual(current.record().words,before);
 const now=current.record().words;[mesh.faces[1],mesh.faces[3]]=[mesh.faces[3],mesh.faces[1]];
 assertParity();assert.notEqual(current.record().words,now);
 current.c.mesh=old.c.mesh=mesh.clone();assertParity();assert.equal(current.record().mesh,current.c.mesh);
 const m=current.c.mesh,owner=m.edges,record=current.record();m.edges=function(){return owner.call(this);};assertParity();assert.notEqual(current.record(),record);
 m.vertices.push(m.vertices[0].clone());assertParity();assert.equal(current.record().vertices,m.vertices.length);
 current.c.mode=old.c.mode='face';assertParity();assert.equal(current.record(),null);
 current.c.mode=old.c.mode='edge';current.c.ids=old.c.ids=[];assertParity();assert.equal(current.record(),null);
});
test('loose edge and virtual face reconciliation goes through authoritative edges on every lookup',()=>{
 const mesh=grid(4),count=instrument(mesh),v=mesh.addLooseVertex(mesh.vertices[0].clone().set(4,4,4)),id=mesh.addLooseEdge(0,v);assert(id);
 const current=frameOwner(mesh,[mesh.edges().length-1]),old=frameOwner(mesh,currentIds(mesh),true);
 function currentIds(m){return [m.edges().length-1];}
 const before=count();assert.deepEqual(current.indices(),old.indices());assert.deepEqual(xyz(current.frame()),xyz(old.frame()));assert(count()>=before+5);
 assert.equal(current.record(),null);assert(mesh.__looseVirtualFaceKeys.length>0);
 current.c.ids=[];const beforeEmpty=count();assert.deepEqual(current.indices(),[]);assert.equal(count(),beforeEmpty+1);
});
test('bounded cache refuses over-budget topology and retains native results',()=>{
 const mesh=grid(324),current=frameOwner(mesh,[0,3]),old=frameOwner(mesh,[0,3],true);
 assert.deepEqual(current.indices(),old.indices());assert.equal(current.record(),null);
});
test('performance fixture provenance is exact accepted 1499 component/center owner and real sync shares the one resolved selection',()=>{
 const fixture=fs.readFileSync(new URL('./fixtures/performance/gizmo-component-1499.js',import.meta.url));
 assert.equal(crypto.createHash('sha256').update(fixture).digest('hex'),'75cac26ee1e4bff0ea8c0c2d03fe731197ad468bbce8b1b190cdcd270eb77bfd');
 const live=fs.readFileSync(new URL('../src/total-gizmo.js',import.meta.url),'utf8');
 assert.match(live,/let frameComponentIndices=mesh&&mode!==\x27object\x27\?componentVertexIndices\(mesh,mode\):null/);
 assert.match(live,/selectionAvailable\(mesh,mode,frameComponentIndices\)/);
 assert.match(live,/centerOf\(mesh,mode,frameComponentIndices\)/);
});
