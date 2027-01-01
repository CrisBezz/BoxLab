import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {distributionSites,distributionPlan,distributionSourceError} from '../src/surface-distribution.js';
const mesh=(pts,faces)=>new EditableMesh(pts.map(p=>new THREE.Vector3(...p)),faces);
const source=mesh([[-1,0,-1],[1,0,-1],[1,2,1],[-1,2,1]],[[0,1,2,3]]);
const surface=mesh([[0,0,0],[0,0,2],[4,0,2],[4,0,0],[8,0,2],[8,0,0]],[[0,1,2,3],[3,2,4,5]]);
test('distinct authored sites, deterministic normal placement, relative sizing',()=>{
 assert.equal(distributionSites(surface,'face').length,2);assert.equal(distributionSites(surface,'edge').length,7);assert.equal(distributionSites(surface,'vertex').length,6);
 const opts={mode:'edge',count:5,seed:71,size:50,relative:true,roll:120};
 const plan=distributionPlan(source,surface,opts),repeat=distributionPlan(source,surface,opts);
 assert.deepEqual(plan.map(p=>p.matrix.elements),repeat.map(p=>p.matrix.elements));assert.equal(new Set(plan.map(p=>p.id)).size,5);
 for(const p of plan){assert.ok(new THREE.Vector3(0,0,0).applyMatrix4(p.matrix).distanceTo(p.point)<1e-9);const direction=new THREE.Vector3(0,1,0).transformDirection(p.matrix);assert.ok(direction.distanceTo(p.normal)<1e-9);}
 assert.notDeepEqual(plan.map(p=>p.id),distributionPlan(source,surface,{...opts,seed:72}).map(p=>p.id));
 assert.equal(distributionPlan(source,surface,{mode:'face',count:32}).length,2);
});
test('walls and size mode; rejects invalid parameters, unsafe linked UV source and painted source',()=>{
 const wall=mesh([[0,0,0],[0,2,0],[0,2,4],[0,0,4]],[[0,1,2,3]]);
 const [a]=distributionPlan(source,wall,{normal:true,relative:true,size:100});
 assert.ok(new THREE.Vector3(0,1,0).transformDirection(a.matrix).distanceTo(new THREE.Vector3(1,0,0))<1e-9);
 assert.ok(Math.abs(new THREE.Vector3().setFromMatrixScale(a.matrix).x-1.5)<1e-9);
 assert.throws(()=>distributionPlan(source,surface,{count:33}));
 assert.throws(()=>distributionPlan(source,surface,{roll:181}));
 assert.match(distributionSourceError({kind:'editable',mesh:source,glbPassthrough:{}},true),/UV/);
 assert.match(distributionSourceError({kind:'editable',mesh:source,vertexPaint:{}},false),/Painted/);
 assert.match(distributionSourceError({kind:'editable',mesh:source,normalPaint:{}},false),/Painted/);
});

test('1513 fresh default Cube has implicit editable kind and retains native UV through independent distribution',async()=>{
 const {createNativeUVCandidate}=await import('../src/imported-uv-edit.js');
 const m=EditableMesh.cube(1),o={id:1,name:'Cube',visible:true,locked:false,mesh:m,glbPassthrough:createNativeUVCandidate(m,'box')};
 assert.equal(o.kind,undefined);
 assert.equal(distributionSourceError(o,false),null);
 assert.match(distributionSourceError(o,true),/Native UVs require independent copies/);
 assert.match(distributionSourceError({...o,kind:'reference'},false),/editable/);
 assert.match(distributionSourceError({...o,visible:false},false),/visible/);
 assert.match(distributionSourceError({...o,glbPassthrough:{...o.glbPassthrough,source:'nomad'}},false),/plain native UVs/);
 assert.equal(distributionSourceError({...o,kind:'editable',glbPassthrough:null},true),null);
 assert.equal(distributionSourceError({...o,glbPassthrough:{...o.glbPassthrough,uvTopologySignature:'stale'}},false),null);
 assert.match(distributionSourceError({...o,glbPassthrough:{...o.glbPassthrough,uvTopologySignature:'stale'},colourPaint:{}},false),/Painted/);
});

test('1514 every ordinary Add+ primitive distributes on every other bounded Base primitive, including editable architectural recipes',async()=>{
 const {makePrimitive,primitiveDensity}=await import('../src/primitive-factory.js');
 const {architectureControls}=await import('../src/architectural-primitives.js');
 const {createNativeUVCandidate}=await import('../src/imported-uv-edit.js');
 const types=[...Object.keys(primitiveDensity),...Object.keys(architectureControls)];
 const projection={cube:'box',plane:'xz',cylinder:'cylinder',cone:'cylinder',sphere:'sphere',torus:'torus',frustum:'cylinder',capsule:'cylinder'};
 const objects=types.map(type=>{
  const arch=architectureControls[type],params=arch?{...Object.fromEntries(arch.map(x=>[x.id,x.value])),...(type==='frame'?{infill:false}:{})}:null;
  const mesh=makePrimitive(type,params||primitiveDensity[type]),object={kind:'editable',visible:true,name:type,mesh};
  if(arch)object.architectureRecipe={version:1,type,params};
  if(projection[type])object.glbPassthrough=createNativeUVCandidate(mesh,projection[type]);
  return object;
 });
 const {makeTextObject}=await import('../src/text-object-core.js');
 const {readFile}=await import('node:fs/promises');
 objects.push({kind:'editable',name:'text',mesh:makeTextObject(JSON.parse(await readFile(new URL('../src/fonts/helvetiker_regular.typeface.json',import.meta.url),'utf8')),'BoxLab')});
 for(const a of objects){
  assert.equal(distributionSourceError(a,false),null,a.name);
  if(a.architectureRecipe)assert.match(distributionSourceError(a,true),/independent/);
  for(const b of objects)for(const mode of ['face','edge','vertex']){
   const plan=distributionPlan(a.mesh,b.mesh,{mode,count:2,size:25});
   assert.equal(plan.length,Math.min(2,distributionSites(b.mesh,mode).length),a.name+' → '+b.name+' '+mode);assert(plan.length>0);
   assert(plan.every(p=>p.matrix.elements.every(Number.isFinite)));
  }
 }
});
