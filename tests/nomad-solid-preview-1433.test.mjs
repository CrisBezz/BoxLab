import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createUVImageOverlay} from '../src/uv-image-surface-preview.js';
import {nomadLitSurfaceSource} from '../src/nomad-material-resource.js';
const payload=(opacity=1)=>({source:'nomad',version:1,images:[],uvCorners:[null],nomadMaterial:{color:[.26,.48,.32],roughness:.68,metalness:.12,material_type:opacity===1?'opaque':'blending',opacity,factorOpacity:1,two_sided:1,textures:{}}});
const tick=()=>new Promise(r=>setImmediate(r));
test('1431 native texture-free solid uses actual tint and rough/metal on borrowed UV-free body',async()=>{
 const p=payload(),before=structuredClone(p),body=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()),geometry=body.geometry,original=body.material;
 const overlay=createUVImageOverlay(body,null,p,()=>{throw Error('solid must not require UVs')},new THREE.MeshBasicMaterial(),{lit:true,decode:async()=>{throw Error('no image')}});
 await tick();assert(overlay.visible);assert.equal(overlay.geometry,geometry);assert.deepEqual(overlay.material.color.toArray(),p.nomadMaterial.color);assert.equal(overlay.material.roughness,.68);assert.equal(overlay.material.metalness,.12);assert.equal(overlay.material.transparent,false);assert.deepEqual(p,before);
 let disposed=0;geometry.addEventListener('dispose',()=>disposed++);overlay.userData.boxlabUVImageDispose();assert.equal(body.material,original);assert.equal(disposed,0);
});
test('1432 native texture-free BLEND retains exact opacity and restores unmasked cues on disposal',async()=>{
 for(const opacity of [.42,0]){
  const p=payload(opacity),body=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());body.castShadow=true;
  const original=body.material,cue=new THREE.Object3D();cue.userData.boxlabBackfaceCue=true;body.add(cue);
  const o=createUVImageOverlay(body,null,p,()=>null,new THREE.MeshBasicMaterial(),{lit:true});await tick();assert(o.visible);assert.equal(o.material.opacity,opacity);assert(o.material.transparent);assert(!o.material.depthWrite&&!body.castShadow&&!cue.visible);o.userData.boxlabUVImageDispose();assert.equal(body.material,original);assert(body.castShadow&&cue.visible);
 }
});
test('1433 native plain preview rejects unsupported material settings and does not enable UV inspection on solids',()=>{
 for(const patch of [p=>p.nomadMaterial.textures={displacement:{index:0}},p=>p.nomadMaterial.factorOpacity=.5,p=>p.nomadMaterial.absorption_enable=true,p=>p.nomadMaterial.reflectance=.8,p=>p.nomadMaterial.material_type='refraction',p=>p.nomadMaterial.color=[NaN,1,1],p=>p.images=[{}]]){
  const p=payload();patch(p);assert.equal(nomadLitSurfaceSource(p),null);
 }
 const b=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());assert.equal(createUVImageOverlay(b,null,payload(),()=>null,new THREE.MeshBasicMaterial()),null);
 assert.equal(createUVImageOverlay(b,null,payload(),()=>null,new THREE.MeshBasicMaterial(),{lit:true,allowNativeSolid:false}),null);
});
