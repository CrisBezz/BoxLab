import test from 'node:test';
import assert from 'node:assert/strict';
import {renderSetupText,parseRenderSetup,renderSetupPatch,RENDER_SETUP_FILE_LIMIT} from '../src/helios-lighting-setup.js';
const scene='ab'.repeat(32);
const material=(id,extra={})=>({id:'imported_mat_'+id,name:'Source '+id,color:'#bbaacc',roughness:.3,metalness:.5,transmission:.2,ior:1.5,clearcoat:.4,emissiveIntensity:.5,texturePreset:'none',uvScale:1,normalStrength:.6,...extra});
const make=()=>({lights:['key','fill','rim','accent'].map(id=>({id,name:id,enabled:true,useKelvin:true,kelvin:5000,color:'#ffffff',intensity:10,azimuth:0,elevation:35,distance:4,radius:.5})),settings:{environment:'studio',envIntensity:1,exposure:1,maxBounces:3,maxSamples:64,denoiser:true,clayMode:false},
 materials:[material(1,{texturePreset:'concrete',uvScaleX:2.1}),material(2,{hasCustomAlbedo:true,hasCustomNormal:true,hasCustomMetalness:true,mapPreviews:{albedo:'private data'}})]});
const camera={position:[4,3,2],target:[0,0,0],up:[0,1,0],fov:43,orthographic:false,height:6,zoom:1.25};
test('full setup round trip is exact supported controls, identity-bound, and map/geometry-free',()=>{
 const state=make(),before=structuredClone(state),text=renderSetupText(state,camera,scene),parsed=parseRenderSetup(text);
 assert(!text.includes('private data'));assert(!text.includes('mapPreviews'));assert.deepEqual(parsed.camera,camera);assert.equal(parsed.materials[0].uvScaleY,1);
 const p=renderSetupPatch(state,parsed,scene);assert.deepEqual(p.camera,camera);
 assert.equal(p.materials[0].patch.texturePreset,'concrete');assert.equal(p.materials[0].patch.uvScaleX,2.1);
 assert(!('texturePreset' in p.materials[1].patch));assert(!('maps' in p.materials[1].patch));assert.deepEqual(state,before);
 assert.throws(()=>renderSetupPatch(state,parsed,'cd'.repeat(32)),/different traced scene/);
 const changed=make();changed.materials[1].hasCustomNormal=false;assert.throws(()=>renderSetupPatch(changed,parsed,scene),/source maps changed/);
 const wrong=structuredClone(parsed);wrong.materials[1].texturePreset='concrete';assert.throws(()=>renderSetupPatch(state,wrong,scene),/Imported texture preset/);
});
test('all invalid full-setup fields are rejected before mutation',()=>{
 const clean=JSON.parse(renderSetupText(make(),camera,scene));
 for(const mutate of [x=>x.scene='bad',x=>x.camera.position=x.camera.target,x=>x.camera.up=[0,0,0],x=>x.camera.zoom=0,x=>x.materials[0].ior=3,x=>x.materials[1].id=x.materials[0].id,x=>x.materials[1].maps.hasCustomAlbedo=1,x=>x.materials[1].uvRotation=999,x=>x.materials[0].texturePreset='path',x=>x.settings.maxSamples=1000]){
  const data=structuredClone(clean);mutate(data);assert.throws(()=>parseRenderSetup(JSON.stringify(data)));
 }
 assert.throws(()=>parseRenderSetup(' '.repeat(RENDER_SETUP_FILE_LIMIT+1)));
});
