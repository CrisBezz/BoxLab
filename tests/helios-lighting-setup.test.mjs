import test from 'node:test';
import assert from 'node:assert/strict';
import {lightingSetupText,parseLightingSetup,lightingSetupPatch,LIGHTING_FILE_LIMIT} from '../src/helios-lighting-setup.js';
const make=()=>({lights:['key','fill','rim','accent'].map((id,i)=>({id,name:id,enabled:i!==3,useKelvin:i!==1,kelvin:3000+i*800,color:'#aabbcc',intensity:10+i,azimuth:-20+i*20,elevation:20+i*4,radius:.6,distance:4.4})),settings:{environment:'loft',envIntensity:.8,exposure:1.24,maxBounces:3,maxSamples:64,denoiser:true,clayMode:false,interactiveScale:.5,showLightGizmos:true},materials:[{name:'private texture',mapPreviews:{albedo:'data:image/png;base64,xxx'}}],cameraFov:45});
test('portable setup round-trip carries only four light controls and seven trace settings, with original identities',()=>{
 const s=make(),raw=lightingSetupText(s),p=parseLightingSetup(raw);
 assert(!/materials|mapPreviews|camera|interactiveScale|showLightGizmos|private texture/i.test(raw));
 const current=make();current.lights.reverse();current.lights[0].name='Current accent';
 const patch=lightingSetupPatch(current,p);assert.deepEqual(patch.lights.map(x=>x.id),['accent','rim','fill','key']);
 assert.equal(patch.lights[0].name,'Current accent');assert.deepEqual(patch.settings,p.settings);
 assert.deepEqual(current, {...make(),lights:[...make().lights].reverse().map((x,i)=>i?x:{...x,name:'Current accent'})});
});
test('invalid settings, duplicate and missing IDs, unsupported files and incompatible current trace refuse',()=>{
 const good=JSON.parse(lightingSetupText(make()));
 const bads=[x=>x.version=2,x=>x.lights.pop(),x=>x.lights[1].id=x.lights[0].id,x=>x.lights[0].radius=0,x=>x.lights[0].color='"><script>',x=>x.settings.maxSamples=9999,x=>x.settings.exposure='1.2',x=>x.settings.environment='bad',x=>x.settings.denoiser=1];
 for(const mutate of bads){const obj=structuredClone(good);mutate(obj);assert.throws(()=>parseLightingSetup(JSON.stringify(obj)))}
 assert.throws(()=>parseLightingSetup(' '.repeat(LIGHTING_FILE_LIMIT+1)));assert.throws(()=>parseLightingSetup('garbage'));
 const c=make();c.lights[0].id='other';assert.throws(()=>lightingSetupPatch(c,parseLightingSetup(JSON.stringify(good))));
});
