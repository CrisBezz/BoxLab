import assert from 'node:assert/strict';
import {grid,frameOwner} from '../tests/helpers/gizmo-edge-frame-fixture.mjs';
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const p95=a=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
const result=[];
for(const [n,label,ids] of [[16,'3 edges',[0,13,59]],[48,'3 edges',[0,13,59]],[96,'3 edges',[0,13,59]],[160,'3 edges',[0,13,59]],[48,'empty',[]],[48,'128 edges',Array.from({length:128},(_,i)=>i*17)]]){
 const mesh=grid(n),prior=frameOwner(mesh,ids,true),current=frameOwner(mesh,ids);
 const edges=mesh.edges().length,base=mesh.edges;
 let calls=0;mesh.edges=function(){calls++;return base.call(this);};
 assert.deepEqual(current.frame()?.toArray()??null,prior.frame()?.toArray()??null);
 const fn=[()=>prior.frame(),()=>current.frame()],samples=[[],[]],counts=[0,0];
 for(let i=0;i<24;i++)for(const j of i%2?[1,0]:[0,1]){
  const prev=calls,t=performance.now();fn[j]();const elapsed=performance.now()-t;
  if(i>=7){samples[j].push(elapsed);counts[j]+=calls-prev;}
 }
 const [before,after]=samples.map(median);
 const row={grid:n,faces:mesh.faces.length,edges,selection:label,warmup:7,samples:17,medianMs:{prior:before,current:after},p95Ms:{prior:p95(samples[0]),current:p95(samples[1])},speedup:before/after,edgeDerivations:counts,topologyBytes:current.record()?.words.byteLength??0};
 assert(counts[0]>=17&&counts[1]===0,'warm current actual owner does not derive complete topology');assert(after<=before*1.2,'no regression allowed in measured stage');
 result.push(row);console.log(JSON.stringify(row));
}
console.log(JSON.stringify({scope:'actual 1499 vs current Total Gizmo selection availability + center lookup; not GPU/full editor or native iPad',node:process.version,platform:process.platform,arch:process.arch,rows:result}));
