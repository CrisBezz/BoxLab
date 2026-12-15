import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EditableMesh } from '../src/mesh.js';
import { refineMeshForModifiers,refinementSettings,createRefinementCache,meshRefinementBlock } from '../src/whole-mesh-refine.js';
import { resolveExportMesh } from '../src/scene-obj-export-core.js';
import { subdivide } from '../src/subdivision.js';
import {applyMirror} from '../src/mirror.js';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/whole-mesh-refine-1339.boxlab',import.meta.url)));
const m=()=>{const {vertices,faces,faceGroups}=fixture.objects[0].mesh;return new EditableMesh(vertices,faces,new Map(),faceGroups);};
const positions=mesh=>mesh.vertices.map(v=>v.toArray());
test('whole-model modifiers process beyond a brush dab; independent, deterministic and noncumulative',()=>{
 const mesh=m(),base=positions(mesh),object={mesh,kind:'editable'},evaluate=createRefinementCache();
 const a=evaluate(mesh,object,{meshRelax:80}),sm=evaluate(mesh,object,{meshSmooth:80});
 assert(a.vertices.filter((v,i)=>!v.equals(mesh.vertices[i])).length>128);
 assert(sm.vertices.filter((v,i)=>!v.equals(mesh.vertices[i])).length>128);
 assert(sm.vertices[112].z<a.vertices[112].z);
 assert.equal(evaluate(mesh,object,{}),mesh);
 assert.deepEqual(positions(evaluate(mesh,object,{meshRelax:80})),positions(a));
 assert.deepEqual(positions(mesh),base);assert.deepEqual(a.faces,mesh.faces);
 for(let i=0;i<225;i++)if(i<15||i>=210||i%15===0||i%15===14)assert.deepEqual(a.vertices[i],mesh.vertices[i]);
});
test('refinement exports before SubD and Mirror, retains creases; unsupported resources are untouched',()=>{
 const mesh=m(),settings={meshRelax:65,meshSmooth:50,subd:true,subdFlat:true,subdLevel:1,mirror:{x:true}};
 mesh.creases.set(mesh.edgeKey(111,112),1);
 const o={mesh,settings,kind:'editable'},refined=refineMeshForModifiers(mesh,o);
 assert.deepEqual(refined.vertices[112],mesh.vertices[112]);assert.deepEqual(refined.creases,mesh.creases);
 assert.deepEqual(positions(resolveExportMesh(o,true)),positions(applyMirror(subdivide(refined,1,true),settings.mirror)));
 assert.match(meshRefinementBlock({...o,colourPaint:{}},mesh),/unpainted/);
 assert.equal(refineMeshForModifiers(mesh,{...o,glbPassthrough:{}}),mesh);
 assert.deepEqual(refinementSettings({meshRelax:-1,meshSmooth:101.4}),{meshSmooth:101});
});

test('100% is one unchanged native pass; extra Relax and Smooth run full passes plus the fraction from Base',async()=>{
 const {refineWholeMeshPass}=await import('../src/component-refine-brush-core.js');
 const mesh=m(),object={mesh,kind:'editable'},base=positions(mesh),evaluate=createRefinementCache();
 for(const [kind,key] of [['relax','meshRelax'],['smooth','meshSmooth']]){
  const at=p=>evaluate(mesh,object,{[key]:p});
  const first=refineWholeMeshPass(mesh,kind,1),second=refineWholeMeshPass(first,kind,1);
  const partial=refineWholeMeshPass(second,kind,.35);
  assert.deepEqual(positions(at(100)),positions(first));assert.deepEqual(positions(at(235)),positions(partial));
  assert.notDeepEqual(positions(at(100)),positions(at(235)));
  assert.deepEqual(positions(at(100)),positions(first));assert.deepEqual(positions(mesh),base);
  assert.deepEqual(at(235).faces,mesh.faces);
 }
 const both={meshRelax:225,meshSmooth:180};
 assert.deepEqual(positions(resolveExportMesh({...object,settings:both})),positions(evaluate(mesh,object,both)));
 const relaxed=evaluate(mesh,object,{meshRelax:225});
 assert.deepEqual(positions(evaluate(mesh,object,both)),positions(refineMeshForModifiers(relaxed,{kind:'editable'},{meshSmooth:180})));
 assert.deepEqual(refinementSettings({meshRelax:9999999,meshSmooth:Infinity}),{meshRelax:1200,meshSmooth:1200});
 assert.equal(evaluate(mesh,object,{meshRelax:0,meshSmooth:0}),mesh);
});

test('refinement slider opens the next pass and restores strengths above one pass without clamping',async()=>{
 const {writeRefinementRange}=await import('../src/whole-mesh-refine.js');
 const input={max:'100',value:'0'};
 for(const [value,max,result] of [[55,100,55],[100,200,100],[278,300,278],[99000,1200,1200],[0,100,0]]){
  writeRefinementRange(input,value);assert.deepEqual(input,{max:String(max),value:String(result)});
 }
});
