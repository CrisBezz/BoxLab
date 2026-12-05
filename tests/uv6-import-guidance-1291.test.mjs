import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {uvIslandAvailability} from '../src/uv-menu-availability.js';

test('1291 imported Auto Unwrap guidance follows the authoritative eligibility gate',()=>{
 const imported={kind:'mesh',glbPassthrough:{source:'glb'}};
 const nom={kind:'mesh',glbPassthrough:{source:'nomad'}};
 assert.match(uvIslandAvailability(imported,false,false,null),/use Auto Unwrap/);
 assert.match(uvIslandAvailability(nom,false,false,null),/use Auto Unwrap/);
 assert.match(uvIslandAvailability(imported,false,false,'Incomplete UV channel'),/needs a BoxLab Base mesh/);
 assert.match(uvIslandAvailability({...imported,settings:{mirror:{x:true}}},false,false,'UV projection requires a plain independent Base mesh'),/independent Base mesh/);
 const source=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 assert.match(source,/hasPaint\?paintMigrationError\(object,mesh,globalThis\.__boxlabExportAs\?\.topologySignature\)/);
 assert.match(source,/embeddedMigrationError\(object,mesh,globalThis\.__boxlabExportAs\?\.topologySignature\):autoUnwrapTargetError\(object,mesh,globalThis\.__boxlabExportAs\?\.topologySignature\)/);
 assert.match(source,/absent:autoError===null\?'No UV channel on this mesh\. Use Auto Unwrap/);
});
