import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {createUVImageOverlay,uvImageMaterialSource,uvImageSurfaceSource} from '../src/uv-image-surface-preview.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';

const pattern=JSON.parse(fs.readFileSync(new URL('./fixtures/patterned-pane-1404.gltf',import.meta.url)));
const png=new Uint8Array(Buffer.from(pattern.images[0].uri.split(',')[1],'base64'));
const build=glbOwnerRuntime().c.buildUVPreviewGeometry, tick=()=>new Promise(r=>setImmediate(r));
function fixture(mode='BLEND',mapped=true){
 const mesh=EditableMesh.cube(1),material=structuredClone(pattern.materials[0]);material.alphaMode=mode;
 if(!mapped)delete material.pbrMetallicRoughness.baseColorTexture;
 const payload={version:1,source:'glb',materialIndices:[0],materials:[material],images:[{definition:{mimeType:'image/png'},data:png}],textures:[{source:0}],faceMaterialIndices:mesh.faces.map(()=>0)};
 if(mapped)Object.assign(payload,{uvTopologySignature:meshTopologySignature(mesh),uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])});
 return {mesh,payload};
}
function surface(o,glbLit=true,decode=async()=>({close(){}}),cutoutShadows=false){
 const body=new THREE.Mesh(o.mesh.triangulatedGeometry(),new THREE.MeshStandardMaterial()),original=body.material;
 const cue=new THREE.Mesh(body.geometry);cue.userData.boxlabBackfaceCue=true;body.add(cue);body.castShadow=true;
 const hidden=new THREE.MeshBasicMaterial(),overlay=createUVImageOverlay(body,o.mesh,o.payload,build,hidden,{lit:true,glbLit,decode,cutoutShadows});
 return {body,cue,original,hidden,overlay,dispose:()=>overlay?.userData.boxlabUVImageDispose()};
}
test('1409 simple glass and opaque solid GLB preview without UVs; opacity zero and PBR survive, borrowed geometry stays owned by the body',async()=>{
 for(const [mode,alpha] of [['BLEND',0],['BLEND',.42],['OPAQUE',1]]){
  const o=fixture(mode,false);o.payload.materials[0].pbrMetallicRoughness.baseColorFactor[3]=alpha;const before=structuredClone(o.payload);
  const f=surface(o,true,()=>assert.fail('solid does not decode'));let disposed=0;f.body.geometry.addEventListener('dispose',()=>disposed++);
  try{
   await tick();const m=f.overlay.material;assert.equal(f.body.material,f.hidden);assert.equal(f.overlay.geometry,f.body.geometry);
   assert.deepEqual(m.color.toArray(),[.82,.95,1]);assert.deepEqual([m.opacity,m.roughness,m.metalness],[alpha,.27,.05]);
   assert.equal(m.transparent,mode==='BLEND');assert.equal(m.depthWrite,mode==='OPAQUE');
   assert.equal(f.body.castShadow,mode==='OPAQUE');assert.equal(f.cue.visible,mode==='OPAQUE');
   assert.deepEqual(o.payload,before);
  }finally{f.dispose();}
  assert.equal(f.body.material,f.original);assert(f.body.castShadow&&f.cue.visible);assert.equal(disposed,0);
 }
});
test('1410/1411 embedded PNG uses straight texture alpha only for BLEND; opaque preview ignores it and leaves all input bytes untouched',async()=>{
 for(const mode of ['BLEND','OPAQUE']){
  const o=fixture(mode),before=structuredClone(o.payload);let requested,closed=0;
  const f=surface(o,true,async c=>{requested=c;return {close(){closed++;}};});
  try{
   await tick();const m=f.overlay.material;assert(f.overlay.visible);assert(m.map);
   assert.equal(requested.data,png);assert.equal(requested.unpremultiplied,true);assert.equal(!!requested.ignoreColourAlpha,mode==='OPAQUE');
   assert.equal(m.opacity,mode==='BLEND'?.75:1);assert.equal(m.transparent,mode==='BLEND');
   assert.equal(m.map.colorSpace,THREE.SRGBColorSpace);
   assert.deepEqual(o.payload,before);const hits=[];f.overlay.raycast({},hits);assert.deepEqual(hits,[]);
  }finally{f.dispose();}
  assert.equal(closed,1);
 }
});
test('1411 opt-in path refuses unsupported and stale sources; disposal releases budget and never installs late images',async()=>{
 for(const modify of [
  p=>{p.materials[0].alphaMode='MASK';p.materials[0].alphaCutoff=-.1;},p=>{p.materials[0].extensions={KHR_materials_transmission:{}};},
  p=>{p.materials[0].normalTexture={index:0,texCoord:1};},p=>{p.faceMaterialIndices[0]=-1;},p=>{p.uvTopologySignature='stale';}
 ]){const o=fixture();modify(o.payload);const f=surface(o);assert.equal(f.overlay,null);assert.equal(f.body.material,f.original);}
 const o=fixture();assert.equal(uvImageMaterialSource(o.payload),null);assert.equal(uvImageSurfaceSource(o.payload),null);assert.equal(surface(o,false).overlay,null);
 const held=Array.from({length:4},()=>surface(o));assert(held.every(f=>f.overlay));assert.equal(surface(o).overlay,null);
 held.forEach(f=>f.dispose());
 let finish,closed=0;const f=surface(o,true,()=>new Promise(r=>{finish=r;}));await tick();f.dispose();finish({close(){closed++;}});await tick();assert.equal(closed,1);assert.equal(f.body.material,f.original);
});
test('1415 glTF cutouts use authored texture × factor alpha, an opaque depth pass, and clean up hidden cues',async()=>{
 for(const {mapped,cutoff,expected} of [{mapped:true,expected:.5},{mapped:true,cutoff:.33,expected:.33},{mapped:false,cutoff:1.1,expected:1.1},{mapped:true,cutoff:0,expected:0}]){
  const o=fixture('MASK',mapped);if(cutoff!==undefined)o.payload.materials[0].alphaCutoff=cutoff;
  let choice;const f=surface(o,true,async c=>{choice=c;return {close(){}};});
  try{
   await tick();assert(f.overlay.visible);const m=f.overlay.material;
   assert.deepEqual([m.alphaTest,m.opacity,m.transparent,m.depthWrite],[expected,expected>0?.75:1,false,true]);
   assert.equal(!!m.map,mapped);
   if(mapped)assert.equal(!!choice.ignoreColourAlpha,expected===0);
   assert.equal(f.body.castShadow,expected===0);assert.equal(f.overlay.castShadow,expected===0);assert.equal(f.cue.visible,expected===0);
  }finally{f.dispose();}
  assert.equal(f.body.material,f.original);assert(f.body.castShadow&&f.cue.visible);
 }
 const o=fixture('MASK');o.payload.uvTopologySignature='stale';
 assert.equal(surface(o,true,()=>assert.fail('stale UV must refuse')).overlay,null);
});
test('1421–1423 Studio cutouts shadow through the same UV texture and authored factor without an unmasked body or an extra decode',async()=>{
 for(const [mapped,alpha,cutoff,expected,custom] of [[true,.8,.42,true,true],[true,1,.42,true,false],[true,0,.42,false,false],[false,.3,.42,false,false],[false,.8,.42,true,false]]){
  const o=fixture('MASK',mapped);o.payload.materials[0].alphaCutoff=cutoff;o.payload.materials[0].pbrMetallicRoughness.baseColorFactor[3]=alpha;
  let decoded=0,closed=0,disposed=0;
  const f=surface(o,true,async()=>{decoded++;return {close(){closed++;}};},true);
  try{
   await tick();assert(f.overlay.visible);assert.equal(f.cue.visible,false);assert.equal(f.body.castShadow,false);
   assert.equal(f.overlay.castShadow,expected);
   if(expected)assert.equal(f.overlay.material.shadowSide,THREE.DoubleSide);
   const depth=f.overlay.customDepthMaterial;
   assert.equal(!!depth,custom);assert.equal(decoded,mapped?1:0);
   if(custom){
    depth.addEventListener('dispose',()=>disposed++);
    assert.equal(depth.map,f.overlay.material.map);assert.equal(depth.alphaTest,cutoff);assert.equal(depth.depthPacking,THREE.RGBADepthPacking);
    const shader={uniforms:{},fragmentShader:'void main() {\n#include <alphatest_fragment>\n}'};
    depth.onBeforeCompile(shader);
    assert.equal(shader.uniforms.boxlabCutoutFactor.value,alpha);
    assert.match(shader.fragmentShader,/diffuseColor\.a \*= boxlabCutoutFactor;\s*#include <alphatest_fragment>/);
   }
  }finally{f.dispose();f.dispose();}
  assert.equal(disposed,custom?1:0);assert.equal(closed,decoded);assert.equal(f.body.material,f.original);
  assert(f.cue.visible&&f.body.castShadow);
 }
});
test('1442 JPEG textured GLB uniform blend retains factor with bounded opaque JPEG decode',async()=>{
 const source=JSON.parse(fs.readFileSync(new URL('./fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const jpeg=new Uint8Array(Buffer.from(source.images[2].uri.split(',')[1],'base64')),o=fixture('BLEND');
 o.payload.images[0]={definition:{mimeType:'image/jpeg'},data:jpeg};
 const before=structuredClone(o.payload);let choice,closed=0;
 const f=surface(o,true,async c=>{choice=c;return {close(){closed++;}};});
 try{await tick();assert(f.overlay.visible);assert(f.overlay.material.map);assert.equal(f.overlay.material.opacity,.75);assert(f.overlay.material.transparent&&!f.overlay.material.depthWrite);assert(choice.ignoreOrientation);assert.equal(choice.data,jpeg);assert.deepEqual(o.payload,before);}
 finally{f.dispose();}
 assert.equal(closed,1);
 o.payload.materials[0].alphaMode='MASK';assert.equal(surface(o).overlay,null);
 o.payload.materials[0].alphaMode='BLEND';o.payload.images[0].data=jpeg.subarray(0,32);assert.equal(surface(o).overlay,null);
});
