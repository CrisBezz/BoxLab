import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {pickMoveGeometry} from '../src/gizmo-local-pivot.js';
const canvas={getBoundingClientRect:()=>({left:0,top:0,width:800,height:600})};
function fixture(){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,800/600,.1,100);
 camera.position.set(0,0,8);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const quad=(x,y,z,size,id,kind='boxlab-inactive-body')=>{
  const mesh=new EditableMesh([[x-size,y-size,z],[x+size,y-size,z],[x+size,y+size,z],[x-size,y+size,z]],[[0,1,2,3]]);
  const body=new THREE.Mesh(mesh.triangulatedGeometry(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  body.userData={kind,objectId:id,boxlabSnapMesh:mesh};scene.add(body);return {mesh,body};
 };
 const active=quad(-2,0,1,.7,1,'body'),target=quad(2,0,0,1,2);
 const state={scene,camera,mesh:active.mesh};scene.updateMatrixWorld(true);
 const screen=v=>{const p=new THREE.Vector3(...v).project(camera);return {clientX:(p.x+1)*400,clientY:(1-p.y)*300};};
 const pick=(v,opts)=>pickMoveGeometry(state,canvas,screen(v),opts);
 return {scene,camera,active,target,quad,state,screen,pick};
}
test('live Move targets real visible polygon vertices, edges and face; not triangle diagonals or moving body',()=>{
 const f=fixture(),a=f.pick([1,-1,0]),b=f.pick([2.4,-1,0]),c=f.pick([2,0,0]);
 assert.equal(a.type,'Vertex');assert.deepEqual(a.point.toArray(),[1,-1,0]);assert.equal(a.objectId,2);
 assert.equal(b.type,'Edge');assert.ok(b.point.distanceTo(new THREE.Vector3(2.4,-1,0))<1e-9);
 assert.equal(c.type,'Face');assert.ok(c.point.distanceTo(new THREE.Vector3(2,0,0))<1e-9);
 assert.equal(f.pick([-2,0,1]),null);
 assert.equal(f.pick([-2,0,1],{source:true}).type,'Face');
 const outside=f.screen([2.4,-1,0]);outside.clientY+=5;
 assert.equal(pickMoveGeometry(f.state,canvas,outside).type,'Edge');
 f.target.body.visible=false;assert.equal(f.pick([2,0,0]),null);
});
test('nearest target visibility and perspective-correct edge snap; locked read-only geometry eligible',()=>{
 const f=fixture();
 const nearer=f.quad(2,0,2,.6,3);f.scene.updateMatrixWorld(true);
 assert.equal(f.pick([2,0,0]).objectId,3);
 nearer.body.visible=false;
 // A slanted polygon edge must interpolate in world depth, not in screen t.
 const mesh=new EditableMesh([[1,-1,0],[3,-1,2],[3,1,2],[1,1,0]],[[0,1,2,3]]);
 f.target.body.geometry.dispose();f.target.body.geometry=mesh.triangulatedGeometry();f.target.body.userData.boxlabSnapMesh=mesh;
 const actual=new THREE.Vector3(1.65,-1,.65);
 const hit=f.pick(actual.toArray());assert.equal(hit.type,'Edge');assert.ok(hit.point.distanceTo(actual)<1e-8);
});

test('Geo Snap chooses exact world edge midpoints after vertex and before arbitrary edge, for source and target',()=>{
 const f=fixture(),targetMid=new THREE.Vector3(2,-1,0);
 const m=f.pick(targetMid.toArray());assert.equal(m.type,'Midpoint');assert.deepEqual(m.point.toArray(),targetMid.toArray());
 const near=f.screen(targetMid.toArray());near.clientX+=7;assert.deepEqual(pickMoveGeometry(f.state,canvas,near).point.toArray(),targetMid.toArray());
 const outside=f.screen(targetMid.toArray());outside.clientY+=5;assert.equal(pickMoveGeometry(f.state,canvas,outside).type,'Midpoint');
 const sourceMid=f.pick([-2,-.66,1],{source:true});assert.equal(sourceMid?.type,'Midpoint');assert.deepEqual(sourceMid.point.toArray(),[-2,-.7,1]);
 const cover=f.quad(2,-1,1,.25,5);f.scene.updateMatrixWorld(true);
 assert.equal(f.pick(targetMid.toArray()).objectId,5);cover.body.visible=false;
 // The geometric midpoint projects differently from the screen midpoint on
 // a tilted perspective edge. A nearby cursor must land at geometric 50%.
 const mesh=new EditableMesh([[1,-1,0],[3,-1,2],[3,1,2],[1,1,0]],[[0,1,2,3]]);
 f.target.body.geometry.dispose();f.target.body.geometry=mesh.triangulatedGeometry();f.target.body.userData.boxlabSnapMesh=mesh;
 const point=[2,-1,1],s=f.screen(point);s.clientX+=5;
 const result=pickMoveGeometry(f.state,canvas,s);assert.equal(result.type,'Midpoint');assert.deepEqual(result.point.toArray(),point);
});
// Exercise the actual Move owner's inference branch with a fixed target and
// the real vector math. World/local axes and plane constraints must not jump.
test('object Move preserves constrained axis and plane while free snap lands exactly and releases when moved away',async()=>{
 const fs=await import('node:fs'),vm=await import('node:vm');
 const src=fs.readFileSync(new URL('../src/transform-upgrade.js',import.meta.url),'utf8');
 let target={type:'Vertex',point:new THREE.Vector3(4,6,8)},probe=null,enabled=true,guide=null;
 const ctx={inferenceSnapOn:()=>enabled,screenPoint:p=>({x:p.x,y:p.y}),clearRefVisual:()=>{guide=null;},showRefVisual:(r,p)=>{guide=p;},axisVector:(axis,g)=>new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0).applyQuaternion(g.localFrame?.quaternion||new THREE.Quaternion()),__boxlabLocalPivot:{pickMoveGeometry:e=>{probe=e;return target;}},globalThis:null};
 ctx.globalThis=ctx;
 const apply=vm.runInNewContext(src.slice(src.indexOf('function objectMoveInference('),src.indexOf('function applyReferenceInference('))+'\nobjectMoveInference',ctx);
 const g={objectSnapAnchor:new THREE.Vector3(1,2,3),camera:{}},delta=new THREE.Vector3(2,2,0);
 assert.deepEqual(apply(g,delta).delta.toArray(),[3,4,5]);assert.equal(probe.clientX,3);assert.equal(probe.clientY,4);assert.deepEqual(guide.toArray(),[4,6,8]);
 g.axis='x';assert.deepEqual(apply(g,delta).delta.toArray(),[3,0,0]);
 g.localFrame={quaternion:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2)};const local=apply(g,delta).delta;assert.ok(local.distanceTo(new THREE.Vector3(0,0,5))<1e-12);
 delete g.axis;delete g.localFrame;g.planeConstraint='xy';g.plane={normal:new THREE.Vector3(0,0,1)};assert.deepEqual(apply(g,delta).delta.toArray(),[3,4,0]);
 target=null;assert.equal(apply(g,delta).delta,delta);assert.equal(guide,null);
 enabled=false;assert.equal(apply(g,delta).snap,null);
});
