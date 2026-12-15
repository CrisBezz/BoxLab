import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {makePrimitive,primitiveDensity} from '../src/primitive-factory.js';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {fitAddObjectToUnitCube} from '../src/add-object-fit.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {measureUVOverlap} from '../src/uv-overlap-metric.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';

const names=['tube','frustum','capsule'];
test('new primitives are closed, consistently wound editable polygon meshes with the expected topology',()=>{
 for(const name of names)for(const y of [1,4,32]){
  const m=makePrimitive(name,{x:9,y}),edges=new Map();let volume=0;
  for(const f of m.faces){
   assert.equal(new Set(f).size,f.length);
   for(let j=0;j<f.length;j++){
    const a=f[j],b=f[(j+1)%f.length],key=a<b?`${a},${b}`:`${b},${a}`;
    const list=edges.get(key)||[];list.push(a<b?1:-1);edges.set(key,list);
   }
   const a=m.vertices[f[0]];
   for(let i=1;i<f.length-1;i++)volume+=a.dot(m.vertices[f[i]].clone().cross(m.vertices[f[i+1]]))/6;
  }
  assert(m.vertices.every(v=>v.toArray().every(Number.isFinite)));
  assert([...edges.values()].every(d=>d.length===2&&d[0]+d[1]===0),name);
  assert(volume>0,name);
  assert.equal(m.vertices.length-edges.size+m.faces.length,name==='tube'?0:2,name);
  if(name==='tube')assert(m.faces.every(f=>f.length===4));
 }
});
test('Add cards stage true shape parameters, preserve private previews and create one undoable mesh',()=>{
 for(const id of names){
  const r=addObjectRuntime(),before=r.snapshot(),param=primitiveDensity[id].parameter;
  r.add.click();assert(!r.find(n=>n.dataset.addRecipe||n.dataset.addWorkshop));
  const card=r.find(n=>n.dataset.primitive===id);assert(card.children.some(n=>n.dataset.addPreview==='card'));
  card.click();
  assert.equal(r.find(n=>n.dataset.addSetting==='shape').value,String(param.value));
  const frame=()=>JSON.stringify(r.draws.slice(r.draws.findLastIndex(d=>d.clear)));
  const a=frame();r.input('shape',param.max);assert.notEqual(frame(),a);
  assert.deepEqual(r.snapshot(),before);
  r.action('apply').click();
  const obj=r.manager.objects.at(-1),candidate=fitAddObjectToUnitCube(makePrimitive(id,{...primitiveDensity[id],shape:param.max}));
  assert.deepEqual(obj.mesh.faces,candidate.faces);
  assert.deepEqual(obj.mesh.vertices.map(v=>v.toArray()),candidate.vertices.map(v=>v.toArray()));
  assert.equal(Boolean(obj.glbPassthrough),id!=='tube');
  const edited=r.snapshot();r.undo();assert.deepEqual(r.snapshot(),before);r.redo();assert.deepEqual(r.snapshot(),edited);
 }
});
test('frustum and capsule use the existing revolved UV projection with zero area overlap',()=>{
 for(const name of ['frustum','capsule'])for(const shape of [primitiveDensity[name].parameter.min,primitiveDensity[name].parameter.max]){
  const mesh=fitAddObjectToUnitCube(makePrimitive(name,{x:11,y:5,shape}));
  const uv=createNativeUVCandidate(mesh,'cylinder');
  const report=inspectImportedUV(mesh,uv,meshTopologySignature);
  assert.equal(report.state,'ready');assert.equal(report.mappedFaces,mesh.faces.length);
  assert.deepEqual(measureUVOverlap(uv,report),{state:'ready',faces:0},name);
 }
});
