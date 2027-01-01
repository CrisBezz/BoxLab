import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';import fs from 'node:fs/promises';import * as THREE from 'three';
import {encodeNomadHeight16PNG} from '../src/nomad-scalar-png.js';
const out=new URL('../.helios-parity-test.mjs',import.meta.url);
await build({stdin:{contents:"export {bilinearHeight,tessellateHeightMeshes,applyRenderDisplacement} from './src/helios-vendor/engine/displacement'; export {PbrTextureManager} from './src/helios-vendor/engine/textures';",resolveDir:process.cwd(),loader:'ts'},outfile:out.pathname,bundle:true,platform:'node',format:'esm',packages:'external'});
const {bilinearHeight,tessellateHeightMeshes,applyRenderDisplacement,PbrTextureManager}=await import(out.href);await fs.unlink(out);
let canvasPixels;
globalThis.document={createElement(){return {width:0,height:0,toDataURL(){return 'data:image/png;base64,preview';},getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){},drawImage(){},save(){},restore(){},translate(){},scale(){},getImageData(){return {data:canvasPixels}}};}};}};
const field={width:2,height:2,bitDepth:16,samples:new Uint16Array([0,10000,40000,65535])};
test('16-bit height samples follow repeat wrapping and top-down GLTF row orientation',()=>{
 assert.equal(bilinearHeight(field,.25,.25),0);assert.equal(bilinearHeight(field,.75,.25),10000/65535);assert.equal(bilinearHeight(field,.25,.75),40000/65535);assert.equal(bilinearHeight(field,.75,.75),1);assert.equal(bilinearHeight(field,0,.25),5000/65535);assert.equal(bilinearHeight(field,1,.25),bilinearHeight(field,0,.25));assert.equal(bilinearHeight(field,-.25,1.25),10000/65535);
});
test('private height geometry has actual displaced positions and continuous coincident seam samples; source geometry exact',()=>{
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(2,2,2));const original=mesh.geometry.getAttribute('position').array.slice(),meshUV=mesh.geometry.getAttribute('uv').array.slice();
 const result=tessellateHeightMeshes([mesh],field,1,.5,4)[0],p=result.getAttribute('position');
 assert.equal(result.index.count/3,12*16);assert.deepEqual(mesh.geometry.getAttribute('position').array,original);assert.deepEqual(mesh.geometry.getAttribute('uv').array,meshUV);
 assert(result.boundingBox.min.x< -1.005||result.boundingBox.max.x>1.005);
 const neutral=tessellateHeightMeshes([mesh],{...field,samples:new Uint16Array(4).fill(32768)},0,.5,4)[0];
 const groups=new Map();for(let i=0;i<p.count;i++){const np=neutral.getAttribute('position');const key=[np.getX(i),np.getY(i),np.getZ(i)].join(',');const point=[p.getX(i),p.getY(i),p.getZ(i)];if(groups.has(key))assert.deepEqual(point,groups.get(key));else groups.set(key,point);}
});
test('actual adapter matches GLTF object identity through group ancestry, preserves source bytes, zero strength unchanged and refuses unbound',async()=>{
 const group=new THREE.Group(),child=new THREE.Group();child.userData.boxlabObjectId=3;const mesh=new THREE.Mesh(new THREE.BoxGeometry());mesh.userData.materialId='mat';group.add(child);child.add(mesh);
 const data=await encodeNomadHeight16PNG(new Uint16Array(256).fill(65535),16,16),before=data.slice(),geometry=mesh.geometry;
 const zero=await applyRenderDisplacement(group,[{id:'3',data,strength:0,midpoint:.5}]);assert.equal(mesh.geometry,geometry);assert.equal(zero.get('mat').triangles,12);
 const actual=await applyRenderDisplacement(group,[{id:'3',data,strength:.5,midpoint:.25}]);assert.notEqual(mesh.geometry,geometry);assert.equal(actual.get('mat').triangles,12*32*32);assert.deepEqual(data,before);
 await assert.rejects(()=>applyRenderDisplacement(group,[{id:'other',data,strength:.5,midpoint:.25}]),/could not match/);
});
test('opacity is isolated from base RGB and emission independently allocated and cleared on lease reuse',()=>{
 const m=new PbrTextureManager(1);try{
 const layer=m.allocateCustomLayer(),n=1024*1024;canvasPixels=new Uint8ClampedArray(n*4);for(let i=0;i<n;i++)canvasPixels.set([80,90,100,63],i*4);
 m.writeImageToLayer(layer,'albedo',{},false,undefined,true);const a=m.customAlbedoBytes;assert.equal(a[3],63);
 canvasPixels.fill(180);m.writeImageToLayer(layer,'albedo',{});assert.equal(a[3],63);
 const rgb=Array.from(a.slice(0,3));canvasPixels.fill(29);m.writeImageToLayer(layer,'opacity',{});assert.deepEqual(Array.from(a.slice(0,3)),rgb);assert.equal(a[3],29);
 const before=a.slice(0,4);canvasPixels=new Uint8ClampedArray(512*512*4).fill(210);m.writeImageToLayer(layer,'emissive',{});assert.deepEqual(a.slice(0,4),before);assert.equal(m.customEmissiveBytes[0],210);assert.equal(m.customEmissiveBytes.length,512*512*4*8);
 m.releaseCustomLayer(layer);assert.equal(m.allocateCustomLayer(),layer);assert.equal(m.customEmissiveBytes[0],0);assert.equal(m.customAlbedoBytes[3],255);
 }finally{m.dispose();}
});

test('dense zero-strength source does not consume tessellation budget; positive over-budget is explicit and atomic',async()=>{
 const group=new THREE.Group(),g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*3),3));
 g.setIndex(new THREE.BufferAttribute(new Uint16Array(65537*3),1));
 const mesh=new THREE.Mesh(g);mesh.userData.boxlabObjectId='dense';mesh.userData.materialId='mat';group.add(mesh);
 const data=await encodeNomadHeight16PNG(new Uint16Array(256).fill(20000),16,16);
 const zero=await applyRenderDisplacement(group,[{id:'dense',data,strength:0,midpoint:.5}]);assert.equal(mesh.geometry,g);assert.equal(zero.get('mat').triangles,65537);
 await assert.rejects(()=>applyRenderDisplacement(group,[{id:'dense',data,strength:1,midpoint:.5}]),/exceeds 65,536 source triangles/);assert.equal(mesh.geometry,g);
});
