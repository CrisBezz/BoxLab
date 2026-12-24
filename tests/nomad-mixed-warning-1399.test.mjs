import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {container} from './helpers/gltf-assembly-fixture.mjs';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';

test('1399 File NOMAD reports the mixed solid fallback without altering the project or the export',async()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/mixed-default-finish-1398.gltf',import.meta.url),'utf8'));
 const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 const runtime=glbOwnerRuntime();
 runtime.c.importFile(Object.assign(new Blob([container(fixture)]),{name:'Two finishes.glb'}));
 for(let i=0;i<100&&!runtime.added.length&&!runtime.status().includes('failed');i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(runtime.added.length,1,runtime.status());
 const [object]=runtime.added;
 const before=JSON.stringify(object);
 const plain=await buildNomadProjectWithMaps([object],template);
 const result=await buildNomadProjectWithMaps([object,{...object,name:'Hidden',visible:false},{...object,name:'Reference',kind:'reference'}],template,{allowGeometryFallback:true});
 assert.deepEqual(result.materialWarnings,['Two finishes: exported with one default finish; use GLB to keep mixed finishes']);
 assert.equal(result.warnings.length,0);
 assert.deepEqual(result.bytes,plain.bytes);
 assert.equal(JSON.stringify(object),before);
});
