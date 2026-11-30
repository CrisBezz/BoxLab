import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {measureUVStretch} from '../src/uv-stretch-metric.js';

const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]);
const report={state:'ready',faces:1,mappedFaces:1,islandCount:1,faceIslands:[0]};
test('UV shape stretch is scale and rotation independent, but detects unequal scale and shear',()=>{
 const read=uv=>measureUVStretch(mesh,{uvCorners:[uv]},report);
 assert.equal(read([[0,0],[1,0],[1,1],[0,1]]).ratio,1);
 assert.equal(read([[0,0],[0,3],[-3,3],[-3,0]]).ratio,1);
 assert.equal(read([[0,0],[1e-8,0],[1e-8,1e-8],[0,1e-8]]).ratio,1);
 assert.ok(Math.abs(read([[0,0],[2,0],[2,1],[0,1]]).ratio-2)<1e-12);
 assert.ok(read([[0,0],[1,0],[2,1],[1,1]]).ratio>2);
 assert.equal(read([[0,0],[1,0],[2,0],[1,0]]).state,'collapsed');
 assert.equal(read([[0,0],[1,0],[1,1],[0,1]])?.byIsland[0],1);
 assert.equal(measureUVStretch(mesh,{uvCorners:[]},report),null);
});
test('UV stretch evaluates concave source polygons through their surface triangles',()=>{
 const concave=new EditableMesh([[0,0,0],[2,0,0],[2,1,0],[1,1,0],[1,2,0],[0,2,0]],[[0,1,2,3,4,5]]);
 const uv=concave.vertices.map(p=>[p.x,p.y]);
 assert.equal(measureUVStretch(concave,{uvCorners:[uv]},report).ratio,1);
});
