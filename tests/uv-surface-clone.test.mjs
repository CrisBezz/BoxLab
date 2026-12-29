import test from 'node:test';
import assert from 'node:assert/strict';
import {cloneNativeUVIsland} from '../src/imported-uv-edit.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {measureUVOverlap} from '../src/uv-overlap-metric.js';
function fixture(){
 const faces=[[0,1,4,3],[1,2,5,4],[8,11,10,7],[7,10,9,6],[12,13,14]];
 const vertices=Array.from({length:15},(_,i)=>({x:i%3,y:Math.floor(i/3),z:0}));
 const uv=[[.05,.05],[.18,.05],[.34,.05],[.05,.35],[.18,.35],[.34,.35],[.45,.45],[.60,.45],[.84,.45],[.45,.85],[.60,.85],[.84,.85],[.88,.05],[.98,.05],[.98,.2]];
 const mesh={faces,vertices},signature=()=>'ordered',payload={version:1,source:'boxlab',uvTopologySignature:signature(),uvCorners:faces.map(f=>f.map(v=>uv[v]))},object={glbPassthrough:payload};
 const scope={payload,source:{face:0,corner:0},target:{face:3,corner:3}};
 let calls=0;const history={capture(){calls++;return{}},checkpointSnapshot(){calls++;return true}};
 return {mesh,signature,payload,object,scope,calls:()=>calls,run:(options,sc=scope)=>cloneNativeUVIsland(object,mesh,signature,history,sc,options)};
}
test('Clone explicitly anchored reversed face ordering matches adjacent polygon cycles and leaves all other corners exact',()=>{
 const f=fixture(),preview=f.run();assert(preview.ok,preview.reason);
 assert.deepEqual(preview.sourceFaces,[0,1]);assert.deepEqual(preview.targetFaces,[2,3]);
 assert.deepEqual(preview.uvCorners[3],[f.payload.uvCorners[0][1],f.payload.uvCorners[0][2],f.payload.uvCorners[0][3],f.payload.uvCorners[0][0]]);
 assert.deepEqual(preview.uvCorners[2],[f.payload.uvCorners[1][1],f.payload.uvCorners[1][2],f.payload.uvCorners[1][3],f.payload.uvCorners[1][0]]);
 for(const i of [0,1,4])assert.equal(preview.uvCorners[i],f.payload.uvCorners[i]);
 assert.equal(f.object.glbPassthrough,f.payload);assert.equal(f.calls(),0);
 assert.match(f.run({apply:true}).reason,/Confirm/);assert.equal(f.calls(),0);
 const applied=f.run({apply:true,share:true});assert(applied.changed,applied.reason);assert.equal(f.calls(),2);
 assert.deepEqual(f.object.glbPassthrough.uvCorners,preview.uvCorners);
 const report=inspectImportedUV(f.mesh,f.object.glbPassthrough,f.signature);
 assert.equal(measureUVOverlap(f.object.glbPassthrough,report).faces,4);
 assert.match(f.run().reason,/current/);
});
test('Clone refuses unproved winding, different charts, existing overlap, stale, painted and shared-vertex conditions',()=>{
 const f=fixture();
 assert.match(f.run({}, {...f.scope,target:{face:3,corner:0}}).reason,/adjacency|correspondence/);
 assert.match(f.run({}, {...f.scope,target:{face:4,corner:0}}).reason,/face counts/);
 assert.match(f.run({}, {...f.scope,target:{face:1,corner:0}}).reason,/different/);
 for(const extra of [{normalPaint:{}},{colourPaint:{}},{settings:{subd:1}},{materials:[{}]}]){Object.assign(f.object,extra);assert(f.run().reason);delete f.object[Object.keys(extra)[0]];}
 f.payload.uvCorners[4]=f.payload.uvCorners[0].slice(0,3);assert.match(f.run().reason,/non-overlapping/);assert.equal(f.calls(),0);
 const shared=fixture();shared.mesh.faces[3][3]=0;assert(shared.run().reason);assert.equal(shared.calls(),0);
});
