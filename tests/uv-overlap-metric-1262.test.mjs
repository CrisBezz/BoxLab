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
