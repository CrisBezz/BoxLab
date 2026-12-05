import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {uvIslandAvailability} from '../src/uv-menu-availability.js';

test('1274 UV creation guidance follows the existing readiness and paint gates',()=>{
 const base={kind:'mesh'};
 assert.equal(uvIslandAvailability(base,true,false),null);
 assert.match(uvIslandAvailability(base,true,true),/Clear paint first; projection remains available/);
 assert.match(uvIslandAvailability(null,false,false),/Select an object/);
 assert.match(uvIslandAvailability({...base,locked:true},false,false),/Unlock/);
 assert.match(uvIslandAvailability({kind:'reference'},false,false),/Reference objects/);
 assert.match(uvIslandAvailability({...base,sourceId:'linked'},false,false),/independent Base mesh/);
 assert.match(uvIslandAvailability({...base,settings:{mirror:{x:true}}},false,false),/independent Base mesh/);
 assert.match(uvIslandAvailability({...base,glbPassthrough:{source:'glb'}},false,false),/inspected in UV Editor/);
 assert.match(uvIslandAvailability(base,false,false),/history/);
 const source=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 assert.match(source,/id="meshHealthUVAvailability"/);
 assert.match(source,/uvIslandAvailability\(object,!!nativeReady,hasPaint,autoError\)/);
 assert.match(source,/uvAvailability.hidden=!availability/);
});
