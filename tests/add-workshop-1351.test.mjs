import test from 'node:test';
import assert from 'node:assert/strict';
import {addObjectRuntime} from './helpers/add-object-runtime.mjs';
import {addWorkshopRecipes} from '../src/add-workshop-recipes.js';
import {makePrimitive} from '../src/primitive-factory.js';
import {fitAddObjectToUnitCube,scaleAddObject} from '../src/add-object-fit.js';

test('1351 visual recipes use the same dimensions and factory as the editable shape that is inserted',()=>{
 for(const recipe of addWorkshopRecipes){
  const r=addObjectRuntime(),scene=r.snapshot();r.add.click();
  const card=r.find(n=>n.dataset.addRecipe===recipe.id);assert(card.children.some(n=>n.dataset.addPreview==='card'));
  card.click();
  assert.deepEqual(r.snapshot(),scene);assert(r.find(n=>n.dataset.addPreview==='mesh'));
  assert.equal(r.find(n=>n.dataset.addSetting==='x').value,String(recipe.x));
  r.action('apply').click();
  const obj=r.manager.objects.at(-1),expected=scaleAddObject(fitAddObjectToUnitCube(makePrimitive(recipe.type,recipe)),recipe.axes);
  assert.equal(obj.name,recipe.label);assert.deepEqual(obj.mesh.vertices.map(v=>v.toArray()),expected.vertices.map(v=>v.toArray()));
  assert.deepEqual(obj.mesh.faces.map(f=>[...f]),expected.faces);
  assert.equal(obj.glbPassthrough.uvCorners.length,expected.faces.length);
  r.undo();assert.deepEqual(r.snapshot(),scene);
 }
});
