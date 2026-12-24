import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {denseReference,camera,referencePicker,rect} from '../tests/helpers/dense-retopo-1465.mjs';
import {createRetopoSurface} from '../src/retopo-surface.js';
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
const c=camera(false);
const rays=Array.from({length:120},(_,i)=>[250+(i*73%300),250+(i*53%300)]);
for(const n of [72,158,224]){
 const mesh=denseReference(n,{layers:1});
 let t=performance.now();const old=referencePicker(mesh),referenceSetup=performance.now()-t;
 t=performance.now();const next=createRetopoSurface(mesh),indexSetup=performance.now()-t;
 for(const [x,y] of rays){const a=old.hit(c,rect,x,y),b=next.hit(c,rect,x,y);assert.equal(Boolean(a),Boolean(b));if(a){assert.deepEqual(a.point.toArray(),b.point.toArray());assert.equal(a.distance,b.distance);assert.deepEqual(a.normal.toArray(),b.normal.toArray());}}
 const samples=[[],[]];
 for(let round=0;round<7;round++)for(const i of (round%2?[1,0]:[0,1])){
  const p=i?next:old,t=performance.now();for(const [x,y] of rays)p.hit(c,rect,x,y);samples[i].push((performance.now()-t)/rays.length);
 }
 console.log(JSON.stringify({triangles:next.triangleCount,referenceSetupMs:+referenceSetup.toFixed(2),indexedSetupMs:+indexSetup.toFixed(2),originalRayMs:+median(samples[0]).toFixed(3),indexedRayMs:+median(samples[1]).toFixed(3),speedup:+(median(samples[0])/median(samples[1])).toFixed(1)}));
 old.dispose();next.dispose();
}
