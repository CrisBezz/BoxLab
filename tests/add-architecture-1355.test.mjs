import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {architectureControls,makePrimitive,archFrameThicknessLimit} from '../src/primitive-factory.js';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

const span=mesh=>['x','y','z'].map(k=>Math.max(...mesh.vertices.map(v=>v[k]))-Math.min(...mesh.vertices.map(v=>v[k])));
function closedSurface(mesh,euler){
 const edges=new Map();let volume=0;
 assert(new Set(mesh.vertices.map(v=>v.toArray().join(','))).size===mesh.vertices.length);
 for(const f of mesh.faces){
  assert(f.length>=3&&new Set(f).size===f.length);
  const normal=mesh.vertices[f[0]].clone().multiplyScalar(0);
  for(let i=0;i<f.length;i++){
   const a=f[i],b=f[(i+1)%f.length],key=a<b?`${a}:${b}`:`${b}:${a}`;
   const list=edges.get(key)||[];list.push(a<b?1:-1);edges.set(key,list);
   normal.add(mesh.vertices[a].clone().cross(mesh.vertices[b]));
  }
  assert(normal.length()>1e-9);
  const a=mesh.vertices[f[0]];
  for(let i=1;i<f.length-1;i++)volume+=a.dot(mesh.vertices[f[i]].clone().cross(mesh.vertices[f[i+1]]))/6;
 }
 assert(mesh.vertices.every(v=>v.toArray().every(Number.isFinite)));
 assert([...edges.values()].every(list=>list.length===2&&list[0]+list[1]===0),'every edge paired in opposite directions');
 assert(volume>0);
 assert.equal(mesh.vertices.length-edges.size+mesh.faces.length,euler);
 return volume;
}
test('architectural Add models are closed correctly wound native meshes over the control range',()=>{
 const cases=[['wedge',{landing:0},2],['wedge',{landing:60},2],['stairs',{steps:2},2],['stairs',{steps:16},2],['arch',{legs:0,segments:5},2],['arch',{legs:3,segments:24},2],['frame',{infill:false,width:.4,height:.4,thickness:.8},0],['frame',{infill:true},2]];
 for(const [id,opts,euler] of cases)closedSurface(makePrimitive(id,opts),euler);
});
test('architectural controls map to real dimensions and profile counts, not normalized presets',()=>{
 const wedge=makePrimitive('wedge',{width:1.5,rise:2,run:4,landing:25});
 assert.deepEqual(span(wedge),[1.5,2,4]);
 assert.equal(Math.abs(closedSurface(wedge,2)-7.5)<1e-8,true);
 const stairs=makePrimitive('stairs',{width:2,rise:3,run:4,steps:8});
 assert.deepEqual(span(stairs),[2,3,4]);assert.equal(new Set(stairs.vertices.map(v=>v.y)).size,9);
 const arch=makePrimitive('arch',{span:2,legs:1,thickness:.25,depth:.5,segments:10});
 assert.deepEqual(span(arch),[2.5,2.25,.5]);
 // Odd requests snap to an even count to preserve a symmetrical crown and exact height.
 assert.deepEqual(span(makePrimitive('arch',{span:2,legs:1,thickness:.25,depth:.5,segments:9})),[2.5,2.25,.5]);
});
test('open frame preserves the aperture; infill adds an editable recessed panel, not intersecting shells',()=>{
 const options={width:2,height:3,depth:.4,thickness:.25};
 const open=makePrimitive('frame',options),filled=makePrimitive('frame',{...options,infill:true});
 assert.deepEqual(span(open),[2,3,.4]);assert.deepEqual(span(filled),[2,3,.4]);
 assert(Math.abs(closedSurface(open,0)-(6-1.5*2.5)*.4)<1e-8);
 assert(Math.abs(closedSurface(filled,2)-(6-1.5*2.5)*.4-1.5*2.5*.08)<1e-8);
 assert.equal(filled.faceGroups.filter(g=>g==='Infill').length,2);
 const zs=filled.faces.filter((_,i)=>filled.faceGroups[i]==='Infill').map(f=>Number(filled.vertices[f[0]].z.toFixed(3)));
 assert.deepEqual(zs,[.04,-.04]);
});
test('same Add menu stages every architecture shape and frame infill survives Undo/Redo and the project codec',()=>{
 for(const [id,spec] of Object.entries(architectureControls)){
  const r=addObjectRuntime(),before=r.snapshot();r.add.click();const card=r.find(n=>n.dataset.primitive===id);
  assert(card.children.some(n=>n.dataset.addPreview==='card'));card.click();
  assert(!r.find(n=>n.dataset.addSetting==='size-all'));assert(!r.find(n=>n.dataset.addSetting==='uv'));
  for(const {id:key,value} of spec)assert.equal(Number(r.find(n=>n.dataset.addSetting===key).value),value);
  if(id==='frame'){
   r.input('width',.4);r.input('thickness',.8);assert.equal(Number(r.find(n=>n.dataset.addSetting==='thickness').value),archFrameThicknessLimit(.4,2.1));
   const infill=r.find(n=>n.dataset.addSetting==='infill');infill.checked=true;infill.dispatchEvent({type:'change'});
  }
  assert.deepEqual(r.snapshot(),before);r.action('apply').click();
  const obj=r.manager.objects.at(-1);assert.equal(obj.name,id[0].toUpperCase()+id.slice(1));
  const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[obj]}),(...args)=>new EditableMesh(...args)).objects[0];
  assert.deepEqual(reopened.mesh.faces,obj.mesh.faces);assert.deepEqual(reopened.mesh.faceGroups,obj.mesh.faceGroups);
  if(id==='frame')assert.equal(reopened.mesh.faceGroups.filter(g=>g==='Infill').length,2);
  const applied=r.snapshot();r.undo();assert.deepEqual(r.snapshot(),before);r.redo();assert.deepEqual(r.snapshot(),applied);
 }
});
