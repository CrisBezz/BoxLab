import {assertAssetReference} from './helpers/release-contract.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('363 addObject can receive linked metadata before activation',()=>{
  const src=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
  const block=src.slice(src.indexOf('function addObject'),src.indexOf('function duplicateActive'));
  assert.match(block,/if\(options\.sourceId\)object\.sourceId=options\.sourceId/);
  assert.match(block,/options\.instanceMatrix/);
  assert.match(block,/objects\.push\(object\);\s*if \(!object\.locked\|\|object\.vertexPaint\) \{\s*activateObject\(object\.id\)/s);
});

test('363 linked duplicate is born linked before addObject activates it',()=>{
  const src=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
  const block=src.slice(src.indexOf('function linkedDuplicateObject'),src.indexOf('function saveActive'));
  assert.match(block,/const base=matrixForInstance\(sourceObject\)/);
  assert.match(block,/const placement=canonicalLinkedPlacement\(relative\?relative\.clone\(\)\.multiply\(base\):base\)/);
  assert.match(block,/transformEditableMesh\(source\.mesh,placement\)/);
  assert.match(block,/sourceId:sourceObject\.sourceId/);
  assert.match(block,/instanceMatrix:placement\.elements/);
  assert.doesNotMatch(block,/copy\.sourceId=/);
  assert.doesNotMatch(block,/setInstanceMatrix\(copy/);
});

test('363 second-generation linked duplicate remains on same shared source',()=>{
  const src=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
  const block=src.slice(src.indexOf('function linkedDuplicateObject'),src.indexOf('function saveActive'));
  assert.match(block,/ensureLinkedSource\(sourceObject\)/);
  assert.match(block,/sourceId:sourceObject\.sourceId/);
});

test('363 inactive linked bodies evaluate through persistent source-times-instance layer',()=>{
  const src=fs.readFileSync(new URL('../src/multi-object.js',import.meta.url),'utf8');
  const display=src.slice(src.indexOf('function displayMeshFor'),src.indexOf('function queueOutliner'));
  const rebuild=src.slice(src.indexOf('function rebuildInactiveLayer'),src.indexOf('function installRenderObserver'));
  assert.match(display,/transformEditableMesh\(source\.mesh,matrixForInstance\(object\)\)/);
  assert.match(rebuild,/const display=displayMeshFor\(object\)/);
  assert.match(rebuild,/inactive\.userData=\{kind:'boxlab-inactive-body',objectId:object\.id\}/);
});

test('363 current linked runtime and protected Group transform baseline remain pinned',()=>{
  const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const drawer=fs.readFileSync(new URL('../src/drawer-ui.js',import.meta.url),'utf8');
  assertAssetReference(index,'multi-object.js');
  assertAssetReference(drawer,'object-origin.js');
  assert.match(index,/multi-object-transform\.js\?v=0\.36\.1\.0/);
});
