import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureControls} from '../src/architectural-primitives.js';
import {editableArchitectureRecipe,validateArchitectureRecipe,buildArchitectureRecipe} from '../src/architectural-recipe.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {EditableMesh} from '../src/mesh.js';
const recipe=type=>({version:1,type,params:{...Object.fromEntries(architectureControls[type].map(({id,value})=>[id,value])),...(type==='frame'?{infill:true}:{})}});
function object(type){const r=recipe(type);return {id:1,name:type,kind:'editable',visible:true,locked:false,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true},architectureRecipe:r,mesh:buildArchitectureRecipe(r)}}
for(const type of Object.keys(architectureControls))test(type+' recipes reopen only on exact original authored state and persist',()=>{
 const o=object(type);assert.deepEqual(editableArchitectureRecipe(o),o.architectureRecipe);
 const data=encodeBoxlabScene({objects:[o],activeId:1,selected:[1],multi:false,groups:{names:[],collapsed:[]}});
 const restored=decodeBoxlabScene(JSON.parse(JSON.stringify(data)),(v,f,c,g)=>new EditableMesh(v,f,c,g));
 assert.deepEqual(editableArchitectureRecipe(restored.objects[0]),o.architectureRecipe);
 assert.equal(JSON.stringify(encodeBoxlabScene(restored)),JSON.stringify(data));
 o.mesh.vertices[0].x+=1e-6;assert.equal(editableArchitectureRecipe(o),null);
 const stale=encodeBoxlabScene({objects:[o],activeId:1,selected:[1],multi:false,groups:{names:[],collapsed:[]}});
 const staleRestore=decodeBoxlabScene(stale,(v,f,c,g)=>new EditableMesh(v,f,c,g));
 assert.equal(editableArchitectureRecipe(staleRestore.objects[0]),null);assert.deepEqual(encodeBoxlabScene(staleRestore),stale);
});
test('refuse metadata loss from resource, topology, modifier, lock, placement and facegroup changes',()=>{
 for(const change of [o=>o.glbPassthrough={},o=>o.colourPaint={},o=>o.opacityPaint={},o=>o.roughnessPaint={},o=>o.metalnessPaint={},o=>o.settings.subd=true,o=>o.settings.meshRelax=1,o=>o.settings.mirror.x=true,o=>o.sourceId=1,o=>o.locked=true,o=>o.visible=false,o=>o.mesh.vertices.forEach(v=>v.x+=3),o=>o.mesh.faceGroups[0]='Edited',o=>o.mesh.creases.set('0:1',1),o=>o.mesh.faces[0].reverse(),o=>o.mesh.looseVertices=new Set([0])]){
  const o=object('frame');change(o);assert.equal(editableArchitectureRecipe(o),null);
 }
});
test('malformed provenance rejected before decoding',()=>{
 for(const change of [r=>r.version=2,r=>r.type='cube',r=>r.params.width=Infinity,r=>r.params.infill=1,r=>r.params.thickness=1,r=>r.params.other=true]){
  const r=recipe('frame');change(r);assert.throws(()=>validateArchitectureRecipe(r));
 }
 const r=recipe('arch');r.params.segments=7;assert.throws(()=>validateArchitectureRecipe(r));
});
