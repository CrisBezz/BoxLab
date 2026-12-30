import {solidifyOpenMesh} from '../src/solidify-core.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {applyMirror,applyMirrorWithCornerUVs,mirrorInputValue} from '../src/mirror.js';
import {createRetopoMirrorLine,retopoMirrorCompatible,retopoHalfSide} from '../src/retopo-mirror.js';
import {createRetopoSurface} from '../src/retopo-surface.js';
import {modifierSettingsCompatible} from '../src/object-join-core.js';
for(const axis of ['x','y','z'])test(`Offset ${axis} world section, surface seam and native welded winding`,()=>{
 const coords=(x,y,z)=>axis==='x'?[x,y,z]:axis==='y'?[-y,x,z]:[z,y,-x],offset=axis==='z'?-4:4;
 const source=EditableMesh.cube();source.vertices.forEach(v=>{v[axis]=v[axis]*2+offset;});
 const line=createRetopoMirrorLine(source,axis,offset);assert(line);assert.equal(createRetopoMirrorLine(source,axis),null);
 const c=new THREE.OrthographicCamera(-3,3,3,-3,.01,30);c.position.set(...coords(0,0,6));c.position[axis]=offset;c.up.set(...coords(0,1,0));const center=new THREE.Vector3();center[axis]=offset;c.lookAt(center);c.updateMatrixWorld();
 const surface=createRetopoSurface(source),p=new THREE.Vector3(...coords(.01,0,1));p[axis]+=offset;
 const q=p.clone().project(c),r={left:0,top:0,width:800,height:800},x=400*(1+q.x),y=400*(1-q.y);const hit=surface.hit(c,r,x,y);
 assert.equal(line.snap(hit,surface,c,r,x,y).point[axis],offset);
 const v=[[0,-.3,1],[.7,-.3,1],[.7,.3,1],[0,.3,1]].map(p=>{const v=coords(...p);v['xyz'.indexOf(axis)]+=offset;return v;});
 const half=new EditableMesh(v,[[0,1,2,3]]);assert(retopoMirrorCompatible(half,axis,offset));assert.equal(retopoHalfSide(half,axis,offset),axis==='z'?-1:1);
 const snapshot=JSON.stringify(half),m=applyMirror(half,{[axis]:offset});
 assert.equal(m.vertices.length,6);assert.equal(m.faces.length,2);assert.equal(m.edges().filter(e=>e.faces.length===2&&m.vertices[e.a][axis]===offset&&m.vertices[e.b][axis]===offset).length,1);assert(m.faceNormal(0).dot(m.faceNormal(1))>0.999);assert.equal(JSON.stringify(half),snapshot);
 const uv=[[[0,0],[1,0],[1,1],[0,1]]],bake=applyMirrorWithCornerUVs(half,{[axis]:offset},uv);assert.deepEqual(bake.mesh.vertices,m.vertices);assert.deepEqual(bake.mesh.faces,m.faces);
 line.dispose();surface.dispose();
});
test('legacy booleans untouched, disabled coordinate not enabled, incompatible plane joins rejected',()=>{
 assert.equal(mirrorInputValue({checked:false,dataset:{mirrorOffset:'4'}}),false);
 assert.equal(mirrorInputValue({checked:true,dataset:{mirrorOffset:'0'}}),true);
 assert.equal(mirrorInputValue({checked:true,dataset:{mirrorOffset:'-4'}}),-4);
 assert.equal(modifierSettingsCompatible([{settings:{mirror:{x:true}}},{settings:{mirror:{x:4}}}]),false);
 assert.equal(modifierSettingsCompatible([{settings:{mirror:{x:4}}},{settings:{mirror:{x:4}}}]),true);
});

test('Project codec preserves offset and rejects malformed positions before replacing scene',()=>{
 const source={activeId:1,selected:[1],objects:[{id:1,name:'Half patch',kind:'editable',settings:{mirror:{x:4,y:false,z:true}},mesh:new EditableMesh([[4,0,0],[5,0,0],[4,1,0]],[[0,1,2]])}]};
 const packed=encodeBoxlabScene(source),parse=packed=>decodeBoxlabScene(packed,(v,f,c,g)=>new EditableMesh(v,f,c,g));
 assert.deepEqual(parse(packed).objects[0].settings.mirror,{x:4,y:false,z:true});
 for(const value of [Infinity,NaN,1000001,'4',null]){
  packed.objects[0].settings.mirror.x=value;assert.throws(()=>parse(packed),/Invalid mirror plane position/);
 }
});

for(const axis of ['x','y','z'])test(`Native Solidify at offset ${axis} plane keeps seam un-capped and closed evaluation`,()=>{
 const coords=(x,y,z)=>axis==='x'?[x,y,z]:axis==='y'?[-y,x,z]:[z,y,-x],offset=axis==='z'?-4:4;
 const verts=[[0,0,0],[1,0,0],[1,1,0],[0,1,0]].map(v=>{const p=coords(...v);p['xyz'.indexOf(axis)]+=offset;return p;});
 const half=new EditableMesh(verts,[[0,1,2,3]]),result=solidifyOpenMesh(half,.2,{symmetryAxes:{[axis]:offset}});
 assert(result.ok);assert.equal(result.symmetryBoundaryEdges,1);assert.equal(half.vertices.filter(v=>v[axis]===offset).length,4);
 const full=applyMirror(half,{[axis]:offset});assert(full.edges().every(e=>e.faces.length===2));
});
