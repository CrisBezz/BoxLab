import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {importedUVImageChoices,createUVImagePreview,decodeUVImage} from '../src/uv-image-preview.js';

const source=JSON.parse(fs.readFileSync(new URL('./fixtures/studio-grille-and-finishes-1417.gltf',import.meta.url)));
const slots=['alpha','cutout','occlusion','roughness','metalness'];
function payload(id=0){
 return {version:1,source:'glb',materialIndices:[id],materials:structuredClone(source.materials),textures:structuredClone(source.textures),
  images:source.images.map(e=>({definition:{mimeType:e.mimeType},data:new Uint8Array(Buffer.from(e.uri.split(',')[1],'base64'))}))};
}
test('1418–1420 UV0 alpha/cutout and packed red occlusion use only explicitly linked references',()=>{
 const p=payload(),before=structuredClone(p),c=()=>importedUVImageChoices(p,undefined,slots);
 assert.deepEqual(c().map(e=>[e.slot,e.imageIndex,e.alphaSize,e.cutout]),[['alpha',0,[64,64],undefined],['cutout',0,[64,64],{factor:.8,cutoff:.42}]]);
 assert.deepEqual(importedUVImageChoices(p).map(e=>e.label),['Cutout grille']);
 assert.deepEqual(p,before);
 p.materials[0].alphaMode='BLEND';assert.deepEqual(c().map(e=>e.slot),['alpha']);
 p.materials[0].alphaMode='OPAQUE';assert.deepEqual(c(),[]);
 p.materials[0].alphaMode='MASK';p.materials[0].pbrMetallicRoughness.baseColorTexture.texCoord=1;assert.deepEqual(c(),[]);
 p.materials[0].pbrMetallicRoughness.baseColorTexture.texCoord=0;
 new DataView(p.images[0].data.buffer).setUint32(16,1025);assert.deepEqual(c(),[]);
 const q=payload(2),rgb=()=>importedUVImageChoices(q,undefined,slots);
 assert.deepEqual(rgb().map(e=>[e.slot,e.channel,e.imageIndex]),[['occlusion',0,2],['roughness',1,2],['metalness',2,2]]);
 q.materials[2].occlusionTexture.extensions={KHR_texture_transform:{offset:[.2,.4]}};
 assert.deepEqual(rgb().map(e=>e.slot),['roughness','metalness']);
 delete q.materials[2].occlusionTexture;assert.deepEqual(rgb().map(e=>e.slot),['roughness','metalness']);
});
test('1420 real decoder extracts raw alpha and inclusive cutout threshold at source size, with no transparent output',async()=>{
 const p=payload(),keys=['createImageBitmap','OffscreenCanvas'],old=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k)),closed=[];
 globalThis.createImageBitmap=async(_,opt)=>{
  assert.deepEqual([opt.resizeWidth,opt.resizeHeight,opt.premultiplyAlpha],[64,64,'none']);
  return {width:64,height:64,close(){closed.push(1);}};
 };
 globalThis.OffscreenCanvas=class{getContext(){return{drawImage(){},getImageData:()=>({data:Uint8ClampedArray.from([7,8,9,0,7,8,9,128,7,8,9,255])}),putImageData:q=>{this.written=[...q.data];}};}};
 try{
  p.materials[0].alphaCutoff=128/255*.8;const [a,m]=importedUVImageChoices(p,undefined,slots);
  const alpha=await decodeUVImage(a),mask=await decodeUVImage(m);
  assert.deepEqual(alpha.written,[0,0,0,255,128,128,128,255,255,255,255,255]);
  assert.deepEqual(mask.written,[0,0,0,255,255,255,255,255,255,255,255,255]);
  assert.equal(closed.length,2);alpha.close();mask.close();assert.equal(mask.height,1);
 }finally{keys.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]);}
});
test('1420 changing cutoff on the same embedded file reloads only the selected preview',async()=>{
 const p=payload(),reads=[],tick=()=>new Promise(r=>setImmediate(r));
 const api=createUVImagePreview({slots,decode:async c=>{reads.push(c.cutout?.cutoff);return{close(){}};}});
 api.setPayload(p);api.enable(true);api.choose(1);await tick();assert.deepEqual(reads,[.42]);
 const q={...p,materials:structuredClone(p.materials)};q.materials[0].alphaCutoff=.65;api.setPayload(q);await tick();
 assert.deepEqual(reads,[.42,.65]);assert.match(api.view.status,/cutoff 0.65/);api.close();
});
