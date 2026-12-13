import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {applyMirror} from '../src/mirror.js';
import {createRetopoSurface} from '../src/retopo-surface.js';
import {createRetopoMirrorLine,retopoHalfSide,retopoMirrorCompatible} from '../src/retopo-mirror.js';
import {decodeBoxlabScene,encodeBoxlabScene} from '../src/boxlab-project-codec.js';

const rect={left:0,top:0,width:800,height:800};
const camera=()=>{const c=new THREE.OrthographicCamera(-2,2,2,-2,.01,20);c.position.z=5;c.lookAt(0,0,0);c.updateMatrixWorld();return c;};
const readRef=()=>JSON.parse(fs.readFileSync(new URL('./fixtures/retopo-mirror-1329.boxlab',import.meta.url),'utf8'));
test('1329 test sample is a native reference-only project and the actual X=0 section snaps to its front',()=>{
 const fixture=readRef(),project=decodeBoxlabScene(fixture,(...args)=>new EditableMesh(...args));
 assert.equal(JSON.stringify(encodeBoxlabScene(project)),JSON.stringify(fixture));
 const ref=project.objects[0].mesh,before=JSON.stringify(ref),line=createRetopoMirrorLine(ref),surface=createRetopoSurface(ref),c=camera();
 assert(line);assert.equal(line.line.name,'Retopo X centre line');
 const h=surface.hit(c,rect,406,450);
 const snapped=line.snap(h,surface,c,rect,406,450);assert.deepEqual(snapped.point.toArray(),[0,-.25,1]);
 assert.equal(line.snap(surface.hit(c,rect,435,450),surface,c,rect,435,450),null,'do not pull distant Pencil contacts to the seam');
 assert.equal(line.snap({...h,point:new THREE.Vector3(.03,-.25,-1)},surface,c,rect,406,450),null,'rear section cannot steal a front-facing snap');
 assert.equal(JSON.stringify(ref),before);
 surface.dispose();line.dispose();
});
test('1329 keeps one authored side, rejects cross-plane faces, and uses the native welded mirror',()=>{
 const half=new EditableMesh([[0,-1,1],[1,-1,1],[1,1,1],[0,1,1]],[[0,1,2,3]]);
 assert.equal(retopoHalfSide(half),1);assert(retopoMirrorCompatible(half));
 const evaluated=applyMirror(half,{x:true});
 assert.equal(evaluated.vertices.length,6);assert.equal(evaluated.faces.length,2);
 assert.equal(evaluated.edges().filter(e=>e.faces.length===2&&evaluated.vertices[e.a].x===0&&evaluated.vertices[e.b].x===0).length,1);
 const flipped=half.clone();flipped.vertices.forEach(v=>v.x=-v.x);
 assert.equal(retopoHalfSide(flipped),-1);assert(retopoMirrorCompatible(flipped));
 const across=half.clone();across.vertices[0].x=-.2;assert.equal(retopoHalfSide(across),null);assert(!retopoMirrorCompatible(across));
 const centre=half.clone();centre.vertices.forEach(v=>v.x=0);assert(!retopoMirrorCompatible(centre));
 const offset=half.clone();offset.vertices.forEach(v=>v.x+=2);assert.equal(createRetopoMirrorLine(offset),null);
});
