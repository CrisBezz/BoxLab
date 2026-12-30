import {assertAssetReference,assertShellRelease} from './helpers/release-contract.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const importer=fs.readFileSync(new URL('../src/import-mesh.js',import.meta.url),'utf8');
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const beta5=fs.readFileSync(new URL('../beta-5/index.html',import.meta.url),'utf8');

test('548 GLB import reconstructs only safe same-facegroup triangle pairs',()=>{
  assert.match(importer,/import \{ evaluateTrianglePair \} from '\.\/quad-clean-core\.js\?v=0\.36\.18\.323';/);
  assert.match(importer,/function reconstructImportedQuads\(/);
  assert.match(importer,/if\(!groupA\|\|groupA!==groupB\)continue;/);
  assert.match(importer,/evaluated\.normalDot<0\.9995/);
});

test('548 only GLB/GLTF path requests reconstruction',()=>{
  assert.match(importer,/importSuccess\(request,meshes,\{reconstructQuads:true,format:'GLTF'\},detail\)/);
  assert.match(importer,/addImported\(meshes,fileBaseName\(request\.file\),\{\.\.\.options,kind:request\.kind,keepSourceScale:request\.keepSourceScale,keepSourcePosition:request\.keepSourcePosition\}\)/);
  assert.match(importer,/importSuccess\(request,meshes,\{format:'OBJ'\}\)/);
});

test('548 import status reports reconstructed quads',()=>{
  assert.match(importer,/reconstructedQuads/);
  assert.match(importer,/quad\$\{reconstructedQuads===1\?'':'s'\} reconstructed/);
});

test('548 runtime pin current and Beta 5 protected',()=>{
  assertAssetReference(index,'import-mesh.js');
  assertShellRelease(index);
  assert.match(index,/src\/multi-object-transform\.js\?v=0\.36\.1\.0/);
  assert.match(beta5,/data-release-version="0\.36\.18\.538"/);
});
