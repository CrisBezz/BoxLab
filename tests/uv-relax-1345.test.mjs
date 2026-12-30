import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {planUVRelax} from '../src/uv-relax.js';
import {relaxNativeUVIsland} from '../src/imported-uv-edit.js';

const signature=()=> 'patch';
function patch(){
 const faces=[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7],[9,10,11]];
 const points=[[.1,.1],[.42,.1],[.74,.1],[.1,.45],[.54,.63],[.74,.45],[.1,.8],[.42,.8],[.74,.8],[.87,.1],[.96,.1],[.96,.3]];
 const mesh={vertices:points.map(([x,y])=>({x,y,z:0})),faces};
 const payload={version:1,source:'boxlab',uvTopologySignature:signature(),uvCorners:faces.map(f=>f.map(i=>points[i].slice()))};
 return {mesh,payload,object:{glbPassthrough:payload}};
}
const plan=({mesh,payload})=>planUVRelax(mesh,payload,inspectImportedUV(mesh,payload,signature,{includeEdgeOwners:true}),0);
test('UV8 Relax blends toward even spacing, preserves the rim, seams and other islands, and can pin the interior',()=>{
 const f=patch(),snap=JSON.stringify(f),p=plan(f),i=p.points.findIndex(v=>!v.rim);
 assert(i>=0);assert.equal(p.points.filter(v=>!v.rim).length,1);
 assert.deepEqual(p.sample(0),{changed:false});assert.deepEqual(p.sample(1,[i]),{changed:false});
 const half=p.sample(.5),full=p.sample(1);
 assert(half.changed&&full.changed);
 assert(full.points[i][0]<half.points[i][0]&&half.points[i][0]<.54);
 assert(full.points[i][1]<half.points[i][1]&&half.points[i][1]<.63);
 f.mesh.faces.forEach((face,fi)=>face.forEach((vertex,j)=>{
  if(vertex===4)assert.deepEqual(full.uvCorners[fi][j],full.points[i]);
  else assert.deepEqual(full.uvCorners[fi][j],f.payload.uvCorners[fi][j]);
 }));
 assert.equal(full.uvCorners[4],f.payload.uvCorners[4]);
 assert.equal(JSON.stringify(f),snap);
 assert.match(p.sample(NaN).reason,/valid/);assert.match(p.sample(1,[999]).reason,/valid/);
});
test('UV8 existing transaction publishes one native checkpoint, refuses stale expectations and does not touch paint',()=>{
 const f=patch(),calls=[],history={capture(){calls.push('capture');return f.object.glbPassthrough;},checkpointSnapshot(before,mesh){calls.push('checkpoint');assert.equal(before,f.payload);assert.equal(mesh,f.mesh);return true;}};
 const run=(settings,payload=f.payload)=>relaxNativeUVIsland(f.object,f.mesh,signature,history,{payload,island:0},settings);
 assert(run().sample);assert.deepEqual(run({amount:0,pins:[]}),{changed:false});
 for(const extra of [{colourPaint:{}},{roughnessPaint:{}},{settings:{subd:true}},{materials:[{}]},{sourceId:2}]){
  Object.assign(f.object,extra);assert(run({amount:1,pins:[]}).reason);delete f.object[Object.keys(extra)[0]];
 }
 assert(run({amount:1,pins:[]},{...f.payload}).reason);
 assert.deepEqual(calls,[]);
 const result=run({amount:1,pins:[]});assert.equal(result.ok,true);assert.equal(result.changed,true);assert.deepEqual(result.selectedFaces,[0,1,2,3]);
 assert.deepEqual(calls,['capture','checkpoint']);assert.notEqual(f.object.glbPassthrough,f.payload);assert.equal(f.object.glbPassthrough.uvTopologySignature,'patch');
 assert(run({amount:1,pins:[]}).reason);assert.deepEqual(calls,['capture','checkpoint']);
});
test('UV8 refuses existing overlap, invalid orientation, and rim-only charts',()=>{
 const f=patch();f.payload.uvCorners[4]=f.payload.uvCorners[0].slice(0,3);assert.match(plan(f).reason,/overlap/);
 const fresh=patch();fresh.mesh.faces[0].reverse();fresh.payload.uvCorners[0].reverse();assert.match(plan(fresh).reason,/oriented/);
 const simple=patch();simple.mesh.faces=simple.mesh.faces.slice(0,1);simple.payload.uvCorners=simple.payload.uvCorners.slice(0,1);assert.match(plan(simple).reason,/interior/);
});

test('Soft UV Tweak uses connected UV edge-ring falloff with exact rim, pins, seam, geometry and unrelated chart protection',()=>{
 const width=5,height=4,pts=Array.from({length:width*height},(_,i)=>[.05+i%width*.17,.05+Math.floor(i/width)*.22]);
 const faces=[];for(let y=0;y<height-1;y++)for(let x=0;x<width-1;x++){const v=y*width+x;faces.push([v,v+1,v+1+width,v+width]);}
 pts.push([.9,.1],[.96,.1],[.96,.3]);faces.push([20,21,22]);
 const mesh={faces,vertices:pts.map(([x,y])=>({x,y,z:0}))},payload={version:1,source:'boxlab',uvTopologySignature:signature(),uvCorners:faces.map(f=>f.map(i=>pts[i].slice()))},object={glbPassthrough:payload},before=JSON.stringify({mesh,payload});
 const p=plan({mesh,payload}),seed=p.points.findIndex(n=>n.vertex===6),neighbour=p.points.findIndex(n=>n.vertex===7),rim=p.points.findIndex(n=>n.vertex===1);
 const settings={kind:'tweak',seed,u:.025,v:.01,radius:2,pins:[]};
 const result=p.tweak(settings);assert(result.changed);assert.equal(result.weights[seed],1);assert.equal(result.weights[neighbour],.5);assert.equal(result.weights[rim],0);
 assert.deepEqual(result.points[seed],pts[6].map((v,i)=>v+[.025,.01][i]));assert.deepEqual(result.points[neighbour],pts[7].map((v,i)=>v+[.0125,.005][i]));
 assert.equal(result.uvCorners.at(-1),payload.uvCorners.at(-1));assert.equal(JSON.stringify({mesh,payload}),before);
 const pinned=p.tweak({...settings,pins:[neighbour]});assert.deepEqual(pinned.points[neighbour],pts[7]);assert.equal(pinned.weights[neighbour],0);
 assert.match(p.tweak({...settings,pins:[seed]}).reason,/interior/);assert.match(p.tweak({...settings,seed:rim}).reason,/interior/);
 assert.match(p.tweak({...settings,u:1}).reason,/fold|tile|overlap|pinch/);
 const checkpoints=[],history={capture(){return object.glbPassthrough;},checkpointSnapshot(b,m){checkpoints.push([b,m]);return true;}};
 const run=(params,expected=payload)=>relaxNativeUVIsland(object,mesh,signature,history,{island:0,payload:expected},params);
 object.normalPaint={};assert(run(settings).reason);delete object.normalPaint;assert(run({...settings,u:1}).reason);assert.equal(checkpoints.length,0);
 assert(run(settings).changed);assert.deepEqual(object.glbPassthrough.uvCorners,result.uvCorners);assert.equal(checkpoints.length,1);assert(run(settings).reason);assert.equal(checkpoints.length,1);assert.equal(JSON.stringify({mesh,payload}),before);
});
