import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tweakWeights,surfaceTweakWeights,applyTweak,tweakHalfInfluenceRadius,activeTweakIndices} from '../src/vertex-tweak-core.js';

test('soft tweak has a hot centre, smooth cold edge, and preserves the original surface outside radius',()=>{
 const before=[0,.25,.5,.75,1,1.5].map(x=>({x,y:0,z:0}));
 const vertices=before.map(p=>({...p})),weights=tweakWeights(before,{x:0,y:0,z:0},1);
 assert.equal(weights[0],1);assert.equal(weights[2],.5);assert.equal(weights[4],0);
 assert.ok(weights[1]>weights[2]&&weights[2]>weights[3]);
 applyTweak(vertices,before,weights,{x:0,y:2,z:0});
 assert.equal(vertices[0].y,2);assert.equal(vertices[2].y,1);assert.equal(vertices[4].y,0);
 applyTweak(vertices,before,weights,{x:0,y:4,z:0});
 assert.equal(vertices[0].y,4);assert.equal(vertices[2].y,2);assert.equal(vertices[4].y,0);
 assert.deepEqual(before[0],{x:0,y:0,z:0});
});
test('Tweak keeps the original brush gesture and captures one complete stroke for Undo',()=>{
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/paint:\(\)=>globalThis\.__boxlabVertexTweak\?\.active\?globalThis\.__boxlabVertexTweak/);
 assert.match(source,/Math\.exp\(-dy\/120\)/);
 assert.match(source,/if\(!cancel\)globalThis\.__boxlabHistory\?\.push\(d\.before\)/);
 assert.match(source,/pointercancel/);
});
test('1266 brush reach follows connected edges around a thin surface, not nearby rear or disconnected vertices',()=>{
 const vertices=[[0,0,0],[1,0,0],[0,1,0],[0,0,.01],[1,0,.01],[0,1,.01],[.1,.1,0]].map(([x,y,z])=>({x,y,z}));
 const mesh={vertices,faces:[[0,1,2],[3,4,5],[6,6,6]]};
 const weights=surfaceTweakWeights(mesh,vertices,{x:0,y:0,z:0},1.1,0);
 assert.equal(weights[0],1);assert.ok(weights[1]>0);assert.equal(weights[3],0);assert.equal(weights[6],0);
 assert.deepEqual(surfaceTweakWeights(mesh,vertices,{x:0,y:0,z:0},1.1,99),[]);
 mesh.faces[2]=[0,3,4];
 const connected=surfaceTweakWeights(mesh,vertices,{x:0,y:0,z:0},1.1,0);
 assert.ok(connected[3]>0);
});
test('1267 compact Tweak controls remain in the viewport while armed; strength scales the drag and heat',()=>{
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/row\.dataset\.floating='true';document\.querySelector\('#viewportWrap'\)\?\.appendChild\(row\)/);
 assert.match(source,/row\.removeAttribute\('data-floating'\);tools\?\.appendChild\(row\)/);
 assert.match(source,/strength:Number\(strength\.value\)\/100/);
 assert.match(source,/multiplyScalar\(d\.strength\);applyTweak/);
 assert.match(source,/weights\.map\(w=>w\*stroke\.strength\)/);
});

test('1268 Tweak batches draw work per frame and flushes the final or cancelled position',()=>{
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/function requestPreview\(\)\{if\(previewFrame\)return;previewFrame=requestAnimationFrame/);
 assert.match(source,/function flushPreview\(\)\{if\(!previewFrame\)return;cancelAnimationFrame\(previewFrame\);previewFrame=0;render\(\)/);
 assert.match(source,/applyTweak\(d\.m\.vertices,d\.before\.vertices,d\.weights,delta,d\.indices\);ringAt\(d\.x,d\.y\);guideAt\(d\.x,d\.y,e\.clientX,e\.clientY\);requestPreview\(\)/);
 assert.match(source,/if\(cancel&&d\.changed\).*?if\(previewFrame\)flushPreview\(\);else if\(cancel\)render\(\)/);
});

test('1269 falloff narrows or broadens connected brush without changing centre, radius or default',()=>{
 const vertices=[[0,0,0],[.25,0,0],[.5,0,0],[.75,0,0],[1,0,0],[.5,0,.01]].map(([x,y,z])=>({x,y,z}));
 const mesh={vertices,faces:[[0,1,2,3,4],[5,5,5]]},centre={x:0,y:0,z:0};
 const sharp=surfaceTweakWeights(mesh,vertices,centre,1,0,0),normal=surfaceTweakWeights(mesh,vertices,centre,1,0),broad=surfaceTweakWeights(mesh,vertices,centre,1,0,100);
 assert.equal(normal[0],1);assert.equal(normal[4],0);assert.equal(sharp[2],Math.pow(normal[2],4));
 assert(sharp[2]<normal[2]&&normal[2]<broad[2]);assert.equal(broad[5],0);
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/hit.faceIndex,selectedFalloff/);
});

test('1270 brush contour marks half influence for each falloff without changing brush radius',()=>{
 const at=f=>tweakHalfInfluenceRadius(f);
 assert(at(0)<at(50)&&at(50)<at(100));assert(Math.abs(at(50)-.5)<1e-6);
 for(const f of [0,25,50,75,100]){const d=at(f),t=1-d,exponent=Math.pow(2,(50-f)/25);assert(Math.abs(Math.pow(t*t*(3-2*t),exponent)-.5)<1e-6);}
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/--tweak-half-radius/);assert.match(source,/tweakHalfInfluenceRadius\(stroke\?\.falloff\?\?falloff.value\)/);
});

test('1270 viewport contour module parses in the browser-compatible JavaScript grammar',()=>{
 execFileSync(process.execPath,['--check',new URL('../src/vertex-tweak.js',import.meta.url).pathname],{stdio:'pipe'});
});

test('1271 Soft Tweak preview stays on its contact centre and keeps the stroke radius fixed',()=>{
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/falloff:selectedFalloff,radius:radius\(\),changed:false/);
 assert.match(source,/const brushRadius=stroke\?\.radius\?\?radius\(\)/);
 assert.match(source,/applyTweak\(d\.m\.vertices,d\.before\.vertices,d\.weights,delta,d\.indices\);ringAt\(d\.x,d\.y\);guideAt\(d\.x,d\.y,e\.clientX,e\.clientY\);requestPreview\(\)/);
});

test('1272 drag guide links fixed brush contact to pointer and disappears on completion',()=>{
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/function guideAt\(x0,y0,x1,y1\)/);
 assert.match(source,/ringAt\(d\.x,d\.y\);guideAt\(d\.x,d\.y,e\.clientX,e\.clientY\);requestPreview\(\)/);
 assert.match(source,/stroke=null;dragGuide.hidden=true;if\(cancel&&d.changed\)/);
 assert.match(source,/armed=false;dragGuide.hidden=true/);
 execFileSync(process.execPath,['--check',new URL('../src/vertex-tweak.js',import.meta.url).pathname],{stdio:'pipe'});
});

test('1273 sparse Tweak updates exactly the influenced vertices on repeated moves',()=>{
 const count=20000,weights=Array(count).fill(0);weights[17]=1;weights[18001]=.25;
 const indices=activeTweakIndices(weights);assert.deepEqual(indices,[17,18001]);
 const before=Array.from({length:count},(_,i)=>({x:i,y:0,z:0}));
 let writes=0;const vertices=before.map((p,i)=>i===17||i===18001?{x:p.x,y:p.y,z:p.z}:new Proxy({...p},{set(target,key,value){writes++;target[key]=value;return true;}}));
 applyTweak(vertices,before,weights,{x:0,y:4,z:0},indices);
 assert.equal(vertices[17].y,4);assert.equal(vertices[18001].y,1);assert.equal(vertices[12].y,0);assert.equal(writes,0);
 applyTweak(vertices,before,weights,{x:0,y:8,z:0},indices);
 assert.equal(vertices[17].y,8);assert.equal(vertices[18001].y,2);assert.equal(writes,0);
 const source=fs.readFileSync(new URL('../src/vertex-tweak.js',import.meta.url),'utf8');
 assert.match(source,/indices:activeTweakIndices\(weights\)/);assert.match(source,/applyTweak\(d\.m\.vertices,d\.before\.vertices,d\.weights,delta,d\.indices\)/);
});
