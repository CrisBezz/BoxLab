// Compare the shipped raster owner against the frozen accepted .1463 reference.
// No timing threshold on shared runners; byte parity is a hard assertion.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { migratePaintPixels } from '../src/uv-paint-migration.js';
import { referenceMigratePaintPixels } from '../tests/helpers/uv-raster-reference-1463.mjs';
const inputs=[[[0,0],[1,0],[1,1],[0,1]],[[2,-1],[-1,-1],[-1,2],[2,2]]];
const dest=[[[.08,.08],[.46,.08],[.44,.85],[.12,.9]],[[.51,.06],[.9,.14],[.94,.87],[.51,.94]]];
const tris=[0,1].flatMap(face=>[[0,1,2],[0,2,3]].map(corners=>({face,corners})));
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
for(const [width,height,channels] of [[960,480,4],[1024,1024,4],[512,256,1]]){
 const pixels=Uint8Array.from({length:width*height*channels},(_,i)=>(Math.imul(i,197)^(i>>9))&255);
 const source={width,height,pixels};
 for(const padding of [0,2]){
  const options={padding,sourceWrap:[10497,33648]},args=[source,inputs,dest,tris,channels,0,options];
  assert.deepEqual(migratePaintPixels(...args),referenceMigratePaintPixels(...args));
  for(let i=0;i<4;i++){referenceMigratePaintPixels(...args);migratePaintPixels(...args);}
  const old=[],next=[];
  const timed=(fn,values)=>{const t=performance.now();fn(...args);values.push(performance.now()-t);};
  for(let i=0;i<9;i++){if(i%2){timed(migratePaintPixels,next);timed(referenceMigratePaintPixels,old);}else{timed(referenceMigratePaintPixels,old);timed(migratePaintPixels,next);}}
  console.log(JSON.stringify({width,height,channels,padding,referenceMs:+median(old).toFixed(2),optimizedMs:+median(next).toFixed(2),speedup:+(median(old)/median(next)).toFixed(2)}));
 }
}
