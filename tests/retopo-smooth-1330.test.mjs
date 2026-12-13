import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {createRetopoSmooth,smoothRetopoDab} from '../src/retopo-smooth.js';
import {fixture} from './helpers/retopo-runtime.mjs';

const faces=[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7]];
const normal=new THREE.Vector3(0,0,1),cornerGrid=()=>[-1,0,1].flatMap(y=>[-1,0,1].map(x=>new THREE.Vector3(x,y,0)));
function angleError(mesh){
 return mesh.faces.reduce((error,face)=>error+face.reduce((sum,index,i)=>{
  const v=mesh.vertices[index],u=mesh.vertices[face[(i+1)%4]].clone().sub(v).normalize(),
   w=mesh.vertices[face[(i+3)%4]].clone().sub(v).normalize();
  return sum+u.dot(w)**2;
 },0),0);
}
test('Smooth lowers corner-angle error and pins boundary with one Pencil Undo on a curved reference',()=>{
 const f=fixture();
 const surface=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>new THREE.Vector3(x,y,.45-.13*x*x-.12*y*y)));
 f.state.mesh=new EditableMesh(surface,faces);f.api.start();
 const points=[[350,350],[400,350],[450,350],[350,400],[421,410],[450,400],[350,450],[400,450],[450,450]];
 const tap=([x,y])=>{f.pointer('pointerdown',x,y);f.pointer('pointerup',x,y);};
 for(const face of faces)for(const index of face)tap(points[index]);
 const source=JSON.stringify(f.objects[0]),before=f.state.mesh.clone(),steps=f.h.undoStack.length;
 const center=before.faces[0].find(index=>before.faces.every(face=>face.includes(index)));
 f.field('#retopoSmooth').click();
 assert.equal(f.field('#retopoSmooth').attributes.get('aria-pressed'),'true');
 assert.equal(f.field('#retopoRelax').attributes.get('aria-pressed'),'false');
 f.pointer('pointerdown',421,410,{timeStamp:100});
 f.pointer('pointermove',411,406,{timeStamp:150});
 f.pointer('pointerup',411,406,{timeStamp:180});
 const after=f.state.mesh.clone();
 assert(angleError(after)<angleError(before)*.78);
 assert.notEqual(after.vertices[center].z,before.vertices[center].z);
 for(const [i,v] of before.vertices.entries())if(i!==center)assert.deepEqual(after.vertices[i],v);
 assert.deepEqual(after.faces,before.faces);assert.equal(JSON.stringify(f.objects[0]),source);
 assert.equal(f.h.undoStack.length,steps+1);
 f.history('undo');assert.deepEqual(f.state.mesh.vertices,before.vertices);
 f.history('redo');assert.deepEqual(f.state.mesh.vertices,after.vertices);
 f.pointer('pointerdown',410,405,{timeStamp:220});f.pointer('pointercancel',410,405,{timeStamp:250});
 assert.deepEqual(f.state.mesh.vertices,after.vertices);assert.equal(f.h.undoStack.length,steps+1);
});

test('Smooth refuses creases, folded candidates, blocked face validation and detached shells',()=>{
 const verts=cornerGrid();verts[4].x+=.3;
 const mesh=new EditableMesh(verts,faces),before=mesh.clone(),fans=createRetopoSmooth(mesh);
 assert.equal(fans.length,1);
 const settings={weight:()=>1,reference:v=>({point:v.clone(),normal,shell:1}),
  project:v=>({point:v,normal,shell:2}),valid:()=>true};
 assert.equal(smoothRetopoDab(mesh,fans,settings),false);
 settings.project=v=>({point:v,normal:normal.clone().negate(),shell:1});
 assert.equal(smoothRetopoDab(mesh,fans,settings),false);
 settings.project=v=>({point:v,normal,shell:1});
 settings.valid=()=>false;
 assert.equal(smoothRetopoDab(mesh,fans,settings),false);
 assert.deepEqual(mesh.vertices,before.vertices);
 mesh.creases.set(mesh.edgeKey(1,4),1);
 assert.deepEqual(createRetopoSmooth(mesh),[]);
 const untwisted=new EditableMesh(cornerGrid(),faces);
 assert.equal(smoothRetopoDab(untwisted,createRetopoSmooth(untwisted),{...settings,valid:()=>true}),false);
});
