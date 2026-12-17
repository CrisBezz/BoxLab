import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseNomadMeshes,readNomadImport} from '../src/nomad-import-core.js';

test('1400 NOM with a composed sculpt and paint-only layer imports the saved shape exactly and reports omitted paint',()=>{
 const input=fs.readFileSync(new URL('./fixtures/nomad-layer-notice-1400.nom',import.meta.url));
 const original=input.slice(),file=readNomadImport(input),source=file.json.meshes[0];
 assert.equal(source.colors,undefined,'paint exists only in a layer');
 const result=parseNomadMeshes(input),mesh=result.meshes[0].mesh;
 assert.deepEqual(mesh.vertices[4].toArray(),[0,.5,0],'saved position must not receive the offset twice');
 assert.deepEqual(mesh.faceGroups,['Patch','Patch','Patch','Patch']);
 assert.deepEqual(result.warnings,[
  'saved shape imported; Nomad layers are not editable in BoxLab',
  'Nomad layer paint and masks were not imported',
 ]);
 assert.deepEqual(input,original);
});
