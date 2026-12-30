import test from 'node:test';
import assert from 'node:assert/strict';
import {retopoCloneRegion} from '../src/retopo-patch-clone.js';
const mesh=faces=>({faces,edges(){const map=new Map();faces.forEach((face,i)=>face.forEach((v,j)=>{const key=[v,face[(j+1)%face.length]].sort((a,b)=>a-b).join(':');if(!map.has(key))map.set(key,{faces:[]});map.get(key).faces.push(i);}));return [...map.values()];}});
test('Clone explicitly selects edge-connected isolated quad patch, independent component stays separate',()=>{
 const source=mesh([[0,1,4,3],[1,2,5,4],[6,7,8,9]]);
 assert.deepEqual(retopoCloneRegion(source,1),{faces:[0,1],vertices:[0,1,2,3,4,5]});
 assert.deepEqual(retopoCloneRegion(source,2),{faces:[2],vertices:[6,7,8,9]});
 assert.equal(retopoCloneRegion(source,0,1),null);
});
test('Clone refuses nonquads, vertex-only attachment, invalid seed, nonmanifold edges',()=>{
 for(const f of [[[0,1,4,3],[1,2,4]],[[0,1,2,3],[0,4,5,6]],[[0,1,2,3],[1,0,4,5],[0,1,6,7]]])assert.equal(retopoCloneRegion(mesh(f),0),null);
 assert.equal(retopoCloneRegion(mesh([[0,1,2,3]]),-1),null);
});
