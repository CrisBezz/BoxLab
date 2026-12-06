import test from 'node:test';
import assert from 'node:assert/strict';
import {shortestVertexPath} from '../src/selection-shortest-path.js';

const vertex=(x,y)=>({distanceTo(other){return Math.hypot(x-other.x,y-other.y)},x,y});
test('vertex path uses geometric distance rather than the fewest edges',()=>{
 const mesh={vertices:[vertex(0,0),vertex(10,0),vertex(2,0),vertex(4,0),vertex(6,0)],edges:()=>[{a:0,b:1},{a:1,b:4},{a:0,b:2},{a:2,b:3},{a:3,b:4}]};
 assert.deepEqual(shortestVertexPath(mesh,0,4),[0,2,3,4]);
});
test('disconnected or invalid endpoints leave the selection unchanged',()=>{
 const mesh={vertices:[vertex(0,0),vertex(1,0),vertex(5,0)],edges:()=>[{a:0,b:1}]};
 assert.equal(shortestVertexPath(mesh,0,2),null);
 assert.equal(shortestVertexPath(mesh,0,0),null);
 assert.equal(shortestVertexPath(mesh,-1,1),null);
});
