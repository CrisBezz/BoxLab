import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
globalThis.document={querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
globalThis.window={addEventListener(){},dispatchEvent(){}};
const {buildSurfaceWeb,inspectWebSource}=await import('../src/surface-web-core.js');
const snap=m=>JSON.stringify([m.vertices,m.faces,m.faceGroups,[...m.creases]]);
const counts=m=>{const map=new Map();for(const f of m.faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],key=a<b?a+':'+b:b+':'+a;const values=map.get(key)||[];values.push(a<b?1:-1);map.set(key,values);}return [...map.values()];};
test('cube web has six exact holes, welded original edges, source and facegroups intact',()=>{
 const source=EditableMesh.cube();source.faceGroups=source.faces.map((_,i)=>'Group '+i);const before=snap(source);
 const r=buildSurfaceWeb(source,null,{width:.1});assert(r.ok,r.reason);assert.equal(r.mesh.vertices.length,32);assert.equal(r.mesh.faces.length,24);assert(r.mesh.faces.every(f=>f.length===4));
 assert.equal(counts(r.mesh).filter(v=>v.length===1).length,24);assert(counts(r.mesh).every(v=>v.length===1||v.length===2&&v[0]!==v[1]));assert.deepEqual([...new Set(r.mesh.faceGroups)],source.faceGroups);assert.equal(snap(source),before);
 const thick=buildSurfaceWeb(source,null,{width:.1,thickness:.05});assert(thick.ok,thick.reason);assert.equal(thick.mesh.faces.length,72);assert(counts(thick.mesh).every(v=>v.length===2&&v[0]!==v[1]));assert.equal(snap(source),before);
});
test('selected faces preserve selection scope and physical width on rectangular sheet',()=>{
 const s=new EditableMesh([[0,0,0],[2,0,0],[2,1,0],[0,1,0],[4,0,0],[4,1,0]],[[0,1,2,3],[1,4,5,2]],null,['a','b']);
 const before=snap(s),r=buildSurfaceWeb(s,[0],{width:.2});
 assert(r.ok,r.reason);assert.equal(r.mesh.faces.length,4);assert.equal(r.mesh.vertices.length,8);assert(r.mesh.vertices.slice(4).every(v=>Math.abs(Math.min(v.x,2-v.x,v.y,1-v.y)-.2)<1e-9));assert.equal(snap(s),before);
 const two=buildSurfaceWeb(s,[0,1],{width:.15,thickness:.06});assert(two.ok,two.reason);assert(counts(two.mesh).every(v=>v.length===2&&v[0]!==v[1]));
});
test('invalid selected topology, nonplanar faces and collapsing triangle refuse without source changes',()=>{
 const deg=new EditableMesh([[0,0,0],[1,0,0],[1,.1,0]],[[0,1,2]]);let b=snap(deg);assert.equal(buildSurfaceWeb(deg,null,{width:.04}).ok,false);assert.equal(snap(deg),b);
 const cube=EditableMesh.cube();b=snap(cube);assert(!buildSurfaceWeb(cube,[0,99],{width:.1}).ok);assert(!buildSurfaceWeb(cube,null,{width:.1,thickness:.2}).ok);assert.equal(snap(cube),b);
 const warped=new EditableMesh([[0,0,0],[1,0,0],[1,1,.1],[0,1,0]],[[0,1,2,3]]);assert.match(inspectWebSource(warped,null).reason,/planar/);
});
