import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {embeddedUVImage} from '../src/uv-image-preview.js';
const fixture=()=>JSON.parse(fs.readFileSync(new URL('./fixtures/nomad-mapped-inserts-1397.gltf',import.meta.url),'utf8'));
test('1397 embedded glTF keeps data-URI and buffer-view PNGs through the existing resource owner',()=>{
 const json=fixture(),p=glbOwnerRuntime().c.parseGLBPassthrough(null,json),buf=Buffer.from(json.buffers[0].uri.split(',')[1],'base64'),view=json.bufferViews[3];
 const expected=[Buffer.from(json.images[0].uri.split(',')[1],'base64'),buf.subarray(view.byteOffset,view.byteOffset+view.byteLength)];
 for(let i=0;i<2;i++){
  const map=embeddedUVImage(p.objects[i],{index:i});assert(map);
  assert.deepEqual(Buffer.from(map.data),expected[i]);
  assert.equal(p.objects[i].images[i].definition.uri,undefined);
  assert.equal(p.objects[i].images[i].definition.bufferView,undefined);
 }
 assert.notDeepEqual(expected[0],expected[1]);
});
test('1397 unsupported external, mismatched and invalid embedded resources do not masquerade as retained maps',()=>{
 const {c}=glbOwnerRuntime();
 for(const patch of [
  j=>{j.images[0].uri='sidecar.png';},
  j=>{j.buffers[0].uri='sidecar.bin';},
  j=>{j.images[0].mimeType='image/jpeg';},
  j=>{j.bufferViews[3].byteOffset=99999;},
  j=>{j.images[0].uri='data:image/png;base64,AAAA';},
 ]){const j=fixture();patch(j);assert.equal(c.parseGLBPassthrough(null,j),null);}
});
