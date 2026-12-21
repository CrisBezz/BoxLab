import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {createBoxUV} from '../src/imported-uv-edit.js';
import {encodeNomadScalarPNG} from '../src/nomad-scalar-png.js';
import {inspectPaintImage} from '../src/paint-image-source.js';
import {inspectPNG} from './helpers/png-inspect.mjs';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
// Browser decoding is exercised by the real File runner. Node's Three loader
// needs a bitmap size for its geometry validation; verify encoded byte content separately.
globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const p=inspectPaintImage(new Uint8Array(await blob.arrayBuffer()));return {width:p.width,height:p.height,close(){}};};
const ex=glbOwnerRuntime(),fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/shade-bay-handoff-1427.gltf',import.meta.url)));
const jpeg=new Uint8Array(Buffer.from(fixture.images[2].uri.split(',')[1],'base64'));
const make=()=>{const mesh=EditableMesh.cube(1),o={id:1,name:'NOM practice panel',mesh,settings:{}};
 assert(createBoxUV(o,mesh,ex.c.topologySignature,{capture:()=>({}),checkpointSnapshot:()=>true}).ok);
 Object.assign(o.glbPassthrough,{source:'nomad',images:[],nomadMaterial:{color:[.26,.48,.32],roughness:.68,metalness:.12,use_color_opacity:0,material_type:'opaque',two_sided:1,textures:{}}});
 return o;};
const add=(o,slot,data,mime='image/jpeg')=>{const p=o.glbPassthrough;p.nomadMaterial.textures[slot]={index:p.images.length,projection:'uv'};p.images.push({definition:{type:mime},data});return p.nomadMaterial;};
const output=async o=>{const {json,bin}=decodeGLB((await ex.build([o])).buffer),pr=json.meshes[0].primitives[0];return {json,pr,m:json.materials[pr.material],bytes:info=>{const img=json.images[json.textures[info.index].source],v=json.bufferViews[img.bufferView];return bin.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}};};
const planes=async(w=16,h=16)=>{const rgba=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++)rgba.set([255,i%251,250-i%251,255],i*4);return {rough:await encodeNomadScalarPNG(rgba,w,h,1),metal:await encodeNomadScalarPNG(rgba,w,h,2),rgba};};
test('1434 native opaque JPEG colour keeps original bytes, tint and base UVs',async()=>{
 const o=make(),m=add(o,'color',jpeg);m.color=[1,1,1];m.factorColor=[.4,.7,.8];
 const before=JSON.stringify(o),r=await output(o);assert.deepEqual(r.bytes(r.m.pbrMetallicRoughness.baseColorTexture),jpeg);assert.deepEqual(r.m.pbrMetallicRoughness.baseColorFactor,[.4,.7,.8,1]);assert(r.pr.attributes.TEXCOORD_0!==undefined);assert.equal(JSON.stringify(o),before);
});
test('1435 native normal and 1436 emission coexist with exact JPEG bytes and authored factors',async()=>{
 const o=make(),m=add(o,'normal',jpeg);m.factorNormal=.6;add(o,'emissive',jpeg);m.factorEmissive=[.75,.33,.08];
 const r=await output(o);assert.deepEqual(r.bytes(r.m.normalTexture),jpeg);assert.equal(r.m.normalTexture.scale,.6);assert.deepEqual(r.bytes(r.m.emissiveTexture),jpeg);assert.deepEqual(r.m.emissiveFactor,[.75,.33,.08]);
 for(const f of [()=>m.normal_neg_y=true,()=>{m.normal_neg_y=false;m.factorEmissiveStrength=2;},()=>{m.factorEmissiveStrength=1;m.textures.normal.rotation=.5;}]){f();const before=JSON.stringify(o);await assert.rejects(ex.build([o]),/NOM practice panel.*NOMAD/);assert.equal(JSON.stringify(o),before);}
});
test('1437 raw grayscale scalar planes pack without pixel, factor or source changes, including single-map defaults',async()=>{
 const {rough,metal,rgba}=await planes(),o=make(),m=add(o,'roughness',rough,'image/png');m.factorRoughness=.91;m.factorMetalness=.73;add(o,'metalness',metal,'image/png');
 for(const single of [false,true]){if(single)delete m.textures.metalness;const before=JSON.stringify(o),r=await output(o),packed=inspectPNG(r.bytes(r.m.pbrMetallicRoughness.metallicRoughnessTexture));assert.equal(packed.width,16);assert.equal(packed.height,16);assert.equal(r.m.pbrMetallicRoughness.roughnessFactor,.91);assert.equal(r.m.pbrMetallicRoughness.metallicFactor,single?.12:.73);for(let i=0;i<rgba.length;i+=4)assert.deepEqual([...packed.rgba.subarray(i,i+4)],[255,rgba[i+1],single?255:rgba[i+2],255]);assert.equal(JSON.stringify(o),before);}
});
test('1437 invalid, unequal, transformed or stale scalar maps refuse without altering source',async()=>{
 const {rough,metal}=await planes(),large=await planes(32,16);
 for(const patch of [o=>add(o,'metalness',large.metal,'image/png'),o=>{o.glbPassthrough.nomadMaterial.textures.roughness.scale=[2,1];},o=>{o.glbPassthrough.images[0].data[25]=2;},o=>{o.glbPassthrough.uvTopologySignature='stale';}]){
  const o=make();add(o,'roughness',rough.slice(),'image/png');patch(o);const before=JSON.stringify(o);await assert.rejects(ex.build([o]),/NOM practice panel.*(NOMAD|matching Base UVs)/);assert.equal(JSON.stringify(o),before);
 }
 const o=make();add(o,'metalness',metal,'image/png');await assert.rejects(ex.build([o],true),/matching Base UVs/);
});
test('1438 common native import frame restores full assembly scale and placement; mixed native frames are not guessed',async()=>{
 const a=make(),b=make();b.id=2;b.name='Second panel';for(const v of b.mesh.vertices)v.x+=2;
 for(const o of [a,b])o.glbPassthrough.nomadImportFit={scale:.5,center:[4,2,-3]};
 const before=JSON.stringify([a,b]),{json}=decodeGLB((await ex.build([a,b])).buffer);
 const bounds=j=>j.meshes.map(m=>j.accessors[m.primitives[0].attributes.POSITION]).map(a=>[a.min,a.max]);
 const got=bounds(json);assert.deepEqual(got,[[[3,1,-4],[5,3,-2]],[[7,1,-4],[9,3,-2]]]);assert.equal(JSON.stringify([a,b]),before);
 b.glbPassthrough.nomadImportFit.center[0]=5;
 const mixed=decodeGLB((await ex.build([a,b])).buffer).json;assert.deepEqual(bounds(mixed),[[[-.5,-.5,-.5],[.5,.5,.5]],[[1.5,-.5,-.5],[2.5,.5,.5]]]);
});
test('1437 asynchronous packing snapshots native mapping and geometry before a later edit',async()=>{
 const {rough}=await planes(),o=make(),m=add(o,'roughness',rough,'image/png');m.factorRoughness=.5;
 const save=output(o);m.factorRoughness=.95;o.mesh.vertices[0].x+=20;o.glbPassthrough.uvCorners[0][0][0]+=.2;
 const r=await save;assert.equal(r.m.pbrMetallicRoughness.roughnessFactor,.5);assert.equal(r.json.accessors[r.pr.attributes.POSITION].max[0],.5);
});

test('1439 uniform native translucent colour keeps JPEG bytes or removes unused PNG alpha',async()=>{
 const {encodeImportedRGBAPNG}=await import('../src/nomad-scalar-png.js');
 const rgb=new Uint8Array(16*16*4);for(let i=0;i<rgb.length;i+=4)rgb.set([240,i%255,15,i%251],i);
 for(const [data,mime] of [[jpeg,'image/jpeg'],[await encodeImportedRGBAPNG(rgb,16,16,true),'image/png']]){
  const o=make(),m=add(o,'color',data,mime);Object.assign(m,{color:[1,1,1],factorColor:[.9,.7,.3],material_type:'blending',opacity:.44,use_color_opacity:0});
  const before=JSON.stringify(o),r=await output(o),bytes=r.bytes(r.m.pbrMetallicRoughness.baseColorTexture);
  assert.equal(r.m.alphaMode,'BLEND');assert.deepEqual(r.m.pbrMetallicRoughness.baseColorFactor,[.9,.7,.3,.44]);
  if(mime==='image/jpeg')assert.deepEqual(bytes,data);
  else {const p=inspectPNG(bytes);for(let i=0;i<rgb.length;i+=4)assert.deepEqual([...p.rgba.subarray(i,i+4)],[...rgb.subarray(i,i+3),255]);}
  assert.equal(JSON.stringify(o),before);
 }
});
test('1440 native separate opacity with constant tint becomes white RGB and exact sampled alpha',async()=>{
 const {rough,rgba}=await planes(),o=make(),m=add(o,'opacity',rough,'image/png');Object.assign(m,{material_type:'blending',opacity:.8,factorOpacity:.5});
 const before=JSON.stringify(o),r=await output(o),packed=inspectPNG(r.bytes(r.m.pbrMetallicRoughness.baseColorTexture));
 assert.equal(r.m.alphaMode,'BLEND');assert.deepEqual(r.m.pbrMetallicRoughness.baseColorFactor,[.26,.48,.32,.4]);
 for(let i=0;i<rgba.length;i+=4)assert.deepEqual([...packed.rgba.subarray(i,i+4)],[255,255,255,rgba[i+1]]);
 assert.equal(JSON.stringify(o),before);
});
test('1441 same-size native RGB/RGBA plus separate opacity preserves colour under zero alpha and scalar samples',async()=>{
 const {encodeImportedRGBAPNG,encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');
 const {rough,rgba}=await planes(),colour=new Uint8Array(16*16*4);
 for(let i=0;i<colour.length;i+=4)colour.set([231,i%255,17,255],i);
 for(const useRGBA of [false,true]){
  if(useRGBA)for(let i=3;i<colour.length;i+=4)colour[i]=0;
  const data=useRGBA?await encodeImportedRGBAPNG(colour,16,16,true):await encodeNomadColourPNG(colour,16,16);
  const o=make(),m=add(o,'color',data,'image/png');add(o,'opacity',rough,'image/png');Object.assign(m,{color:[1,1,1],factorColor:[.7,.8,.9],material_type:'blending',opacity:.75,factorOpacity:.8});
  const before=JSON.stringify(o),r=await output(o),packed=inspectPNG(r.bytes(r.m.pbrMetallicRoughness.baseColorTexture));
  for(let i=0;i<colour.length;i+=4)assert.deepEqual([...packed.rgba.subarray(i,i+4)],[...colour.subarray(i,i+3),rgba[i+1]]);
  assert.ok(Math.abs(r.m.pbrMetallicRoughness.baseColorFactor[3]-.6)<1e-12);assert.equal(JSON.stringify(o),before);
 }
});
test('1441 separate opacity refuses differing dimensions, transformed UVs, dual alpha, JPEG merge, opaque mode and evaluated mesh',async()=>{
 const {encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');
 const {rough,rgba}=await planes(),colour=await encodeNomadColourPNG(Uint8Array.from(rgba,(_,i)=>i%4===3?255:rgba[i]),16,16),different=(await planes(32,16)).rough;
 for(const patch of [o=>add(o,'opacity',different,'image/png'),o=>{o.glbPassthrough.nomadMaterial.textures.opacity.rotation=.1;},o=>{o.glbPassthrough.nomadMaterial.use_color_opacity=1;},o=>add(o,'color',jpeg),o=>{o.glbPassthrough.nomadMaterial.material_type='opaque';},o=>{o.glbPassthrough.nomadMaterial.factorOpacity=1.1;}]){
  const o=make(),m=add(o,'color',colour,'image/png');add(o,'opacity',rough,'image/png');Object.assign(m,{color:[1,1,1],material_type:'blending',opacity:.8});patch(o);
  const before=JSON.stringify(o);await assert.rejects(ex.build([o]),/NOM practice panel.*NOMAD/);assert.equal(JSON.stringify(o),before);
 }
 const o=make(),m=add(o,'opacity',rough,'image/png');m.material_type='blending';await assert.rejects(ex.build([o],true),/matching Base UVs/);
});

test('1450 1024 native paint colour + 512 opacity resamples only alpha with repeat, including seams',async()=>{
 const {encodeNomadColourPNG,encodeNomadScalarPNG}=await import('../src/nomad-scalar-png.js');
 const c=new Uint8Array(1024*1024*4),a=new Uint8Array(512*512*4);
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++)c.set([x%256,y%256,47,255],4*(y*1024+x));
 for(let y=0;y<512;y++)for(let x=0;x<512;x++)a[4*(y*512+x)+1]=(x<256?32:224)+(y<256?0:16);
 const o=make(),m=add(o,'color',await encodeNomadColourPNG(c,1024,1024),'image/png');add(o,'opacity',await encodeNomadScalarPNG(a,512,512,1),'image/png');Object.assign(m,{color:[1,1,1],material_type:'blending',opacity:.8,factorOpacity:.5});
 const before=JSON.stringify(o),q=await ex.build([o]),r=await output(o),p=inspectPNG(r.bytes(r.m.pbrMetallicRoughness.baseColorTexture));
 assert.equal(q.objectDetails[0].passthrough.resampledOpacity,true);assert.equal(p.width,1024);assert.equal(p.height,1024);assert.equal(r.m.pbrMetallicRoughness.baseColorFactor[3],.4);
 for(let i=0;i<c.length;i+=4)assert.deepEqual([...p.rgba.subarray(i,i+3)],[...c.subarray(i,i+3)]);
 for(const [x,y,expected] of [[0,0,84],[1023,0,180],[511,10,80],[512,10,176],[10,511,36],[10,512,44],[10,10,32]])assert.equal(p.rgba[4*(y*1024+x)+3],expected,`${x},${y}`);
 assert.equal(JSON.stringify(o),before);
});
