import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {createUVImageOverlay} from '../src/uv-image-surface-preview.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';

const png=new Uint8Array(Buffer.from(JSON.parse(fs.readFileSync(new URL('./fixtures/patterned-pane-1404.gltf',import.meta.url))).images[0].uri.split(',')[1],'base64'));
const build=glbOwnerRuntime().c.buildUVPreviewGeometry,tick=()=>new Promise(r=>setImmediate(r));
function fixture(){
 const mesh=EditableMesh.cube(1),payload={source:'glb',version:1,materialIndices:[0],faceMaterialIndices:mesh.faces.map(()=>0),
  uvTopologySignature:meshTopologySignature(mesh),uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]]),
  materials:[{pbrMetallicRoughness:{baseColorFactor:[.45,.55,.65,1],metallicFactor:.8,roughnessFactor:.65,metallicRoughnessTexture:{index:1}},
   normalTexture:{index:0,scale:.7},emissiveTexture:{index:2},emissiveFactor:[.3,.5,.8]}],
  images:Array.from({length:3},()=>({definition:{mimeType:'image/png'},data:png.slice()})),textures:[{source:0},{source:1,sampler:0},{source:2}],samplers:[{wrapS:33071,magFilter:9728}]};
 return {mesh,payload};
}
function launch(o,decode,environmentPool){
 const body=new THREE.Mesh(o.mesh.triangulatedGeometry(),new THREE.MeshBasicMaterial()),original=body.material,hidden=new THREE.MeshBasicMaterial();
 body.castShadow=true;new THREE.Scene().add(body);
 const overlay=createUVImageOverlay(body,o.mesh,o.payload,build,hidden,{glbLit:true,lit:true,decode,environmentPool});
 return {body,original,hidden,overlay,dispose:()=>overlay?.userData.boxlabUVImageDispose()};
}
test('1412–1414 standard normal, packed scalar and emissive PNGs keep their independent UV0 roles, factors, decode and one dispose',async()=>{
 const o=fixture(),original=structuredClone(o.payload),requests=[],envMap=new THREE.Texture();let releases=0;
 const f=launch(o,async c=>{const image={closed:0,close(){this.closed++;}};requests.push({c,image});return image;},{acquire:()=>({texture:envMap,release(){releases++;}})});
 await tick();
 assert(f.overlay?.visible);assert.equal(f.body.material,f.hidden);
 const m=f.overlay.material;
 assert.deepEqual(m.normalScale.toArray(),[.7,-.7]);assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace);
 assert.equal(m.roughnessMap,m.metalnessMap);assert.equal(m.metalnessMap.colorSpace,THREE.NoColorSpace);
 assert.deepEqual([m.roughness,m.metalness,m.metalnessMap.wrapS,m.metalnessMap.magFilter],[.65,.8,THREE.ClampToEdgeWrapping,THREE.NearestFilter]);
 assert.deepEqual(m.emissive.toArray(),[.3,.5,.8]);assert.equal(m.emissiveMap.colorSpace,THREE.SRGBColorSpace);
 assert.equal(m.envMap,envMap);assert.equal(requests.length,3);
 assert.deepEqual(requests.map(({c})=>[c.imageIndex,c.linear??false,c.previewSize]),[[0,true,512],[1,true,512],[2,false,512]]);
 assert.equal(m.map,null);assert.deepEqual(o.payload,original);
 let disposed=0;m.metalnessMap.addEventListener('dispose',()=>disposed++);
 f.dispose();f.dispose();assert.equal(disposed,1);assert.equal(releases,1);assert(requests.every(x=>x.image.closed===1));assert.equal(f.body.material,f.original);
});
test('1414 stale UV, alternate UV, transformed maps or authored tangents cannot publish mismatched PBR',()=>{
 for(const patch of [
  p=>{p.uvTopologySignature='stale';},p=>{p.materials[0].normalTexture.texCoord=1;},
  p=>{p.originalTopology={attributes:[{TANGENT:5}]};},
  p=>{p.materials[0].emissiveTexture.extensions={KHR_texture_transform:{offset:[.3,.1]}};},
  p=>{p.materials[0].occlusionTexture={index:0,texCoord:1};}
 ]){const o=fixture();patch(o.payload);const f=launch(o,()=>assert.fail('guard before decode'));assert.equal(f.overlay,null);assert.equal(f.body.material,f.original);}
});
test('1414 a failed or canceled auxiliary decode keeps the original body; packed texture is never double closed',async()=>{
 const o=fixture(),first={closed:0,close(){this.closed++;}};let calls=0;
 const failed=launch(o,async()=>{if(++calls===1)return first;throw Error('image rejected');});
 await tick();assert.equal(failed.body.children.length,0);assert.equal(failed.body.material,failed.original);assert.equal(first.closed,1);assert.equal(calls,2);
 let resolve;const late=launch(o,()=>new Promise(r=>{resolve=r;}));await tick();assert.equal(late.overlay.visible,false);late.dispose();
 const bitmap={closed:0,close(){this.closed++;}};resolve(bitmap);await tick();assert.equal(bitmap.closed,1);assert.equal(late.body.material,late.original);
});
test('1416 standalone occlusion uses linear red with the glTF strength and refuses invalid UVs',async()=>{
 const o=fixture(),mat=o.payload.materials[0];
 delete mat.normalTexture;delete mat.pbrMetallicRoughness.metallicRoughnessTexture;delete mat.emissiveTexture;
 mat.occlusionTexture={index:0,strength:.65};
 const calls=[];const f=launch(o,async c=>{calls.push(c);return {close(){}};});
 try{
  await tick();assert(f.overlay.visible);const m=f.overlay.material;
  assert.equal(m.aoMap.channel,0);assert.equal(m.aoMap.colorSpace,THREE.NoColorSpace);assert.equal(m.aoMapIntensity,.65);
  assert.equal(m.roughnessMap,null);assert.equal(m.map,null);assert.equal(calls.length,1);assert(calls[0].linear);
 }finally{f.dispose();}
 for(const info of [{index:0,strength:-.1},{index:0,texCoord:1},{index:0,extensions:{KHR_texture_transform:{offset:[.5,.2]}}}]){
  mat.occlusionTexture=info;assert.equal(launch(o,()=>assert.fail('guard before decode')).overlay,null);
 }
});
test('1417 coalesces matching UV0 ORM but respects differing samplers and disposes each bitmap once',async()=>{
 for(const shares of [true,false]){
  const o=fixture();o.payload.textures[3]={source:1,sampler:shares?1:undefined};
  o.payload.samplers[1]={wrapS:33071,wrapT:10497,magFilter:9728,minFilter:9987};
  o.payload.materials[0].occlusionTexture={index:3,strength:0};
  const images=[];const f=launch(o,async c=>{const bmp={closed:0,close(){this.closed++;}};images.push([c,bmp]);return bmp;});
  let disposals=0;
  try{
   await tick();assert(f.overlay.visible);const m=f.overlay.material;
   assert.equal(m.aoMap===m.roughnessMap,shares);assert.equal(m.metalnessMap,m.roughnessMap);
   assert.equal(m.aoMapIntensity,0);assert.equal(images.filter(([c])=>c.imageIndex===1).length,shares?1:2);
   m.aoMap.addEventListener('dispose',()=>disposals++);
  }finally{f.dispose();f.dispose();}
  assert.equal(disposals,1);assert(images.every(([,b])=>b.closed===1));
 }
});
test('1424–1426 bounded JPEG normal, packed ORM and emission use the right color spaces and one shared RGB decode',async()=>{
 const reference=JSON.parse(fs.readFileSync(new URL('./fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const o=fixture(),mat=o.payload.materials[0];mat.occlusionTexture={index:1,strength:.8};
 o.payload.images=reference.images.map(e=>({definition:{mimeType:'image/jpeg'},data:new Uint8Array(Buffer.from(e.uri.split(',')[1],'base64'))}));
 const before=structuredClone(o.payload),choices=[];
 const f=launch(o,async c=>{choices.push(c);return {close(){}};});
 try{
  await tick();assert(f.overlay.visible);
  const m=f.overlay.material;
  assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace);
  assert.equal(m.aoMap,m.roughnessMap);assert.equal(m.aoMap,m.metalnessMap);assert.equal(m.aoMapIntensity,.8);
  assert.equal(m.emissiveMap.colorSpace,THREE.SRGBColorSpace);
  assert.deepEqual(choices.map(c=>[c.mime,c.linear??false,c.ignoreOrientation,c.previewSize]),[['image/jpeg',true,true,512],['image/jpeg',true,true,512],['image/jpeg',false,true,512]]);
  assert.deepEqual(o.payload,before);
 }finally{f.dispose();}
 const cases=[
  data=>Uint8Array.of(255,216,1,2,3),
  data=>new Uint8Array(2*1024*1024+1).map((_,i)=>data[i%data.length]),
  data=>{for(let i=2;i<data.length-8;i++)if(data[i]===255&&[192,193,194].includes(data[i+1])){new DataView(data.buffer).setUint16(i+7,1025);break;}return data;},
 ];
 for(const replace of cases){
  o.payload.images[0].data=replace(before.images[0].data.slice());
  assert.equal(launch(o,()=>assert.fail('JPEG guard before decode')).overlay,null);
 }
});
