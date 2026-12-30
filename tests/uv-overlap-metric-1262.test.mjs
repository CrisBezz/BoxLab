import test from 'node:test';
import assert from 'node:assert/strict';
import {measureUVOverlap} from '../src/uv-overlap-metric.js';

const report=n=>({state:'ready',faces:n,mappedFaces:n});
test('UV overlap counts intersecting faces, not touching borders or only overlapping bounds',()=>{
 const square=[[0,0],[1,0],[1,1],[0,1]];
 assert.deepEqual(measureUVOverlap({uvCorners:[square,square]},report(2)),{state:'ready',faces:2});
 assert.deepEqual(measureUVOverlap({uvCorners:[square,[[1,0],[2,0],[2,1],[1,1]]]},report(2)),{state:'ready',faces:0});
 const concave=[[0,0],[2,0],[2,1],[1,1],[1,2],[0,2]];
 assert.deepEqual(measureUVOverlap({uvCorners:[concave,[[1.2,1.2],[1.8,1.2],[1.8,1.8],[1.2,1.8]]]},report(2)),{state:'ready',faces:0});
 assert.deepEqual(measureUVOverlap({uvCorners:[square,[[.5,.5],[1.5,.5],[.5,1.5]]]},report(2),{pairLimit:0}),{state:'limit'});
 assert.equal(measureUVOverlap({uvCorners:[square]}, {...report(1),state:'stale'}),null);
});
test('optional diagnostic gives stable polygon IDs, respects the live budget, and retains the count-only API',()=>{
 const square=[[0,0],[1,0],[1,1],[0,1]],other=square.map(([u,v])=>[u+1,v]),overlap=square.map(([u,v])=>[u+.25,v+.25]);
 const payload={uvCorners:[square,other,overlap]};
 assert.deepEqual(measureUVOverlap(payload,report(3),{includeFaceIds:true}),{state:'ready',faces:3,faceIds:[0,1,2]});
 assert.deepEqual(measureUVOverlap({uvCorners:[square,other]},report(2),{includeFaceIds:true}),{state:'ready',faces:0,faceIds:[]});
 assert.deepEqual(measureUVOverlap(payload,report(3),{triangleLimit:3,includeFaceIds:true}),{state:'limit'});
 assert.deepEqual(measureUVOverlap(payload,report(3),{pairLimit:0,includeFaceIds:true}),{state:'limit'});
});
