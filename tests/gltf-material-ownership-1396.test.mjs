import test from 'node:test';
import assert from 'node:assert/strict';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {fixture,container} from './helpers/gltf-assembly-fixture.mjs';
export async function throughFile(file,{expected=3}={}){
 const r=glbOwnerRuntime();r.c.importFile(file);
 for(let i=0;i<100&&r.added.length<expected&&!r.status().includes('failed');i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(r.added.length,expected,r.status());return r;
}
test('1396 File import binds reordered, unreferenced and repeated GLB mesh definitions by real node',async()=>{
 const data=fixture();
 data.nodes[0].extras={id:'bracket'};
 data.nodes[1].extras={id:'cap'};
 data.nodes.push({mesh:0,name:'Spare bracket',translation:[0,2,0],extras:{id:'spare'}});
 data.meshes.unshift({...data.meshes[0],name:'Unused'});
 for(const node of data.nodes)node.mesh++;
 data.scenes[0].nodes=[1,0,2];
 const out=await throughFile(Object.assign(new Blob([container(data)]),{name:'Hardware.glb'}));
 const p=out.added.map(o=>o.glbPassthrough);
 assert.deepEqual(p.map(o=>o.nodeExtras.id),['cap','bracket','spare']);
 assert.deepEqual(p.map(o=>o.materialIndices[0]),[1,0,0]);
 assert.deepEqual(p.map(o=>o.nodeName),['Blue cap','Green bracket','Spare bracket']);
 assert(p.every(o=>o.faceMaterialIndices.every(i=>i===o.materialIndices[0])));
});
