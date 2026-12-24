import assert from 'node:assert/strict';
import test from 'node:test';
import {migratePaintPixels} from '../src/uv-paint-migration.js';
import {referenceMigratePaintPixels} from './helpers/uv-raster-reference-1463.mjs';

let seed=1464;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function source(w,h,c){return {width:w,height:h,pixels:Uint8Array.from({length:w*h*c},()=>Math.floor(rand()*256))};}
const tri=[{face:0,corners:[0,1,2]},{face:0,corners:[0,2,3]},{face:1,corners:[0,1,2]},{face:1,corners:[0,2,3]}];
const islands=[[[.015,.16],[.445,.02],[.48,.79],[.06,.82]],[[.49,.15],[.96,.14],[.98,.84],[.51,.85]]];
const input=[[[.12,.05],[.92,.14],[.84,.98],[.03,.77]],[[.99,.96],[.17,.9],[.05,.06],[.88,.14]]];
const tiled=input.map((f,i)=>f.map(([u,v])=>[u*3-1-i/2,v*3-1]));
test('1464 exact old raster AND padding bytes across dimensions, channels, sampler modes and all generations',()=>{
 for(const [w,h] of [[1,1],[1,33],[37,1],[17,25],[96,48],[128,129],[960,480]])for(const c of [1,4]){
  const src=source(w,h,c),snapshot=src.pixels.slice();
  for(const wrap of [null,[10497,10497],[33648,33071]])for(const padding of (w>500?[0,2,4]:[0,1,2,3,4])){
   const oldUV=wrap?tiled:input,options={padding,sourceWrap:wrap};
   const old=referenceMigratePaintPixels(src,oldUV,islands,tri,c,0,options);
   const next=migratePaintPixels(src,oldUV,islands,tri,c,0,options);
   assert.deepEqual(next,old,`${w}x${h}/${c}/${padding}/${wrap}`);
  }
  assert.deepEqual(src.pixels,snapshot);
 }
});
test('1464 same exact bytes for overlaps, reversed winding, diagonals, thin islands and conflicting gutter neighbours',()=>{
 for(let i=0;i<70;i++){
  const w=7+Math.floor(rand()*60),h=7+Math.floor(rand()*50),c=i%2?1:4;
  const src=source(w,h,c);
  const dest=[[[0,0],[1,0],[1,1],[0,1]],[[rand()*.75,rand()*.75],[.97,.8],[.93,1],[.2,.99]]];
  if(i%3===0)dest[0]=[[.02,.02],[.99,.59],[.97,.61],[.02,.04]];
  if(i%2===0)dest.forEach(f=>f.reverse());
  const options={padding:i%5,sourceWrap:i%3===0?[33071,33648]:null},oldUV=options.sourceWrap?tiled:input;
  assert.deepEqual(migratePaintPixels(src,oldUV,dest,tri,c,255,options),referenceMigratePaintPixels(src,oldUV,dest,tri,c,255,options));
 }
});
