import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {componentPreviewMesh} from '../src/component-library.js';
import {checkGalleryWrite,COMPONENT_GALLERY_LIMITS as L} from '../src/component-gallery-store.js';

const row=(id=1,blob=new Blob(['portable component']))=>({id:String(id),name:'Part '+id,parts:1,updated:1,revision:1,blob,thumbnail:null});
test('local storage protects duplicate names, stale revisions, record types and bounded component capacity',()=>{
 const a=row();
 assert(checkGalleryWrite([],a,0));
 assert(checkGalleryWrite([a],{...a,name:'Renamed',revision:2},1));
 assert.throws(()=>checkGalleryWrite([a],{...a,name:'Renamed',revision:2},0),/another tab/);
 assert.throws(()=>checkGalleryWrite([a],{...row(2),name:'part 1'},0),/already exists/);
 assert.throws(()=>checkGalleryWrite([],{...row(),thumbnail:'https://example.invalid'},0),/Invalid/);
 const rows=Array.from({length:L.entries},(_,i)=>row(i));
 assert.throws(()=>checkGalleryWrite(rows,row(99),0),/full/);
 assert(checkGalleryWrite(rows,{...rows[0],name:'Renamed',revision:2},1));
 const bytes=new Blob([new Uint8Array(25*1024*1024)]);
 assert.throws(()=>checkGalleryWrite([row(1,bytes)],row(2,bytes),0),/full/);
 assert.throws(()=>checkGalleryWrite([],{...a,parts:0},0),/Invalid/);
});
test('gallery card projects full actual assembly geometry with disjoint face indices and unchanged placement; dense geometry skips card',()=>{
 const a=EditableMesh.cube(),b=EditableMesh.cube();b.vertices.forEach(v=>v.x+=5);
 const mesh=componentPreviewMesh([{mesh:a},{mesh:b}]);
 assert.equal(mesh.vertices.length,16);assert.deepEqual(mesh.vertices.slice(8),b.vertices);
 assert.deepEqual(mesh.faces.slice(6),b.faces.map(f=>f.map(i=>i+8)));
 assert.deepEqual(mesh.faceGroups,[...a.faceGroups,...b.faceGroups]);
 assert.equal(componentPreviewMesh(Array.from({length:1000},()=>({mesh:a}))),null);
});
