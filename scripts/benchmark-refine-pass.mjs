import assert from 'node:assert/strict';
import {refineWholeMeshPass as before} from '../tests/fixtures/performance/refine-core-1489.js';
import {refineWholeMeshPass as after} from '../src/component-refine-brush-core.js';
import {fixture} from '../tests/helpers/refine-dense-fixture.mjs';
const sig=m=>JSON.stringify({v:m.vertices.map(v=>v.toArray()),f:m.faces,g:m.faceGroups,c:[...m.creases]});
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
for(const n of [32,80])for(const kind of ['smooth','relax']){
 const mesh=fixture(n),expected=sig(before(mesh,kind,.85)),original=sig(mesh);
 assert.notEqual(expected,original);assert.equal(sig(after(mesh,kind,.85)),expected);assert.equal(sig(mesh),original);
 const samples=[[],[]],f=[before,after];
 for(let i=0;i<15;i++)for(const j of i%2?[1,0]:[0,1]){const t=performance.now(),m=f[j](mesh,kind,.85);const ms=performance.now()-t;if(i>=4)samples[j].push(ms);assert.equal(sig(m),expected);}
 const a=median(samples[0]),b=median(samples[1]); console.log(JSON.stringify({vertices:mesh.vertices.length,faces:mesh.faces.length,kind,beforeMs:a,afterMs:b,speedup:a/b,parity:'exact'}));
}
