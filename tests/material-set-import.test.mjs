import test from 'node:test';import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {suggestMapRole,reviewMaterialSet,readMaterialZip,collectMaterialSet,matchedSetFactors,prepareMaterialSet} from '../src/material-set-import.js';
import {prepareMaterialSlot,defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadHeight16PNG,encodeImportedRGBAPNG,decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {packPBRMapSet} from '../src/pbr-paint-layers.js';
import {EditableMesh} from '../src/mesh.js';import {createBoxUV} from '../src/imported-uv-edit.js';import {meshTopologySignature as sig} from '../src/mesh-topology-signature.js';
const pixels=Uint8Array.from({length:16*16*4},(_,i)=>i%4===3?255:i%4===0?20:i%4===1?95:230);
const rgba=()=>pixels.slice(),rgb=async()=>encodeNomadColourPNG(rgba(),16,16),packed=async()=>encodeNomadDataPNG(rgba(),16,16);
const file=(name,data)=>Object.assign(new Blob([data]),{name});
const rows=async list=>(await collectMaterialSet(list.map(([n,d])=>file(n,d)))).rows;
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
const crc32=b=>{let c=0xffffffff;for(const n of b)c=crcTable[(c^n)&255]^(c>>>8);return(c^0xffffffff)>>>0;};
function zip(entries,method=8){
 const locals=[],central=[];let off=0,total=0;
 for(const [name,data] of entries){const n=Buffer.from(name),compressed=method===8?deflateRawSync(data):data,local=Buffer.alloc(30+n.length),dir=Buffer.alloc(46+n.length),crc=crc32(data);
  local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(method,8);local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(n.length,26);n.copy(local,30);
  dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);dir.writeUInt16LE(20,6);dir.writeUInt16LE(method,10);dir.writeUInt32LE(crc,16);dir.writeUInt32LE(compressed.length,20);dir.writeUInt32LE(data.length,24);dir.writeUInt16LE(n.length,28);dir.writeUInt32LE(off,42);n.copy(dir,46);
  locals.push(local,compressed);central.push(dir);off+=local.length+compressed.length;total+=dir.length;
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(total,12);end.writeUInt32LE(off,16);
 return new Uint8Array(Buffer.concat([...locals,...central,end]));
}
test('Material Maker/Poly Haven/common file suffix roles, no guessed DirectX convention or AO',()=>{
 const expected={'metal_brick_albedo.png':'color','wood_BaseColor_2K.png':'color','material_nor_dx_1k.jpg':'normal-dx','Normal-OpenGL.png':'normal-gl','Wood_normal.png':'normal-unspecified','wood_orm.png':'orm','wood_arm.png':'orm','wood_rough.png':'roughness','wood_metal.png':'metalness','wood_rough.exr':'roughness','wood_emission.png':'emissive','wood_opacity.png':'opacity','wood_heightmap.png':'displacement','wood_AO.png':'','preview.png':'','wood_metal_smoothness.png':''};
 for(const [n,role] of Object.entries(expected))assert.equal(suggestMapRole(n),role,n);
 assert.match(reviewMaterialSet([{role:'color'},{role:'normal-unspecified'}]).reason,/OpenGL or DirectX/);
 assert.match(reviewMaterialSet([{role:'color'},{role:'color'}]).reason,/Duplicate color/);
 assert.match(reviewMaterialSet([{role:'color'},{role:'orm'},{role:'roughness'}]).reason,/Duplicate roughness/);
 assert.match(reviewMaterialSet([{role:'normal-gl'}]).reason,/base colour/);
});
test('bulk actual prepared maps preserve PNG identity, unpack exact linear G+B, invert DX Y and keep 16-bit height',async()=>{
 const c=await rgb(),p=await packed(),h=await encodeNomadHeight16PNG(Uint16Array.from({length:256},(_,i)=>256*i+19),16,16);
 const r=await rows([['brick_albedo.png',c],['brick_orm.png',p],['brick_normal_dx.png',p],['brick_height.png',h]]);
 const result=await prepareMaterialSet(r,prepareMaterialSlot);
 assert.deepEqual(result.maps.color.data,c);assert.deepEqual(result.maps.displacement.data,h);
 assert((await decodeNomadHeightPNG(result.maps.roughness.data,true)).samples.every(x=>x===95));
 assert((await decodeNomadHeightPNG(result.maps.metalness.data,true)).samples.every(x=>x===230));
 const normal=(await decodeNomadColourPixels(result.maps.normal.data,true)).rgba;
 for(let i=0;i<normal.length;i+=4)assert.deepEqual([...normal.subarray(i,i+4)],[20,160,230,255]);
 assert.equal(result.values.roughness,1);assert.equal(result.values.metalness,1);
});
test('explicit alpha split retains exact RGB under zero alpha; accidental alpha refuses atomically',async()=>{
 const a=rgba();a[3]=0;a[7]=77;
 const data=await encodeImportedRGBAPNG(a,16,16,true);
 const r=await rows([['Brick_albedo.png',data]]);
 await assert.rejects(prepareMaterialSet(r,prepareMaterialSlot),/Base colour \+ alpha/);
 r[0].role='color-alpha';const result=await prepareMaterialSet(r,prepareMaterialSlot);
 const colour=(await decodeNomadColourPixels(result.maps.color.data,true)).rgba,alpha=(await decodeNomadHeightPNG(result.maps.opacity.data,true)).samples;
 assert.deepEqual([...colour.slice(0,4)],[20,95,230,255]);assert.equal(alpha[0],0);assert.equal(alpha[1],77);
});
test('stored and deflated ZIP, ignored nonimage scripts, CRC/corrupt, traversal, duplicate file refusal',async()=>{
 const c=await rgb(), entries=[['material/Brick_albedo.png',c],['material/readme.py',new Uint8Array([1,2,3])]];
 for(const method of [0,8]){
  const b=zip(entries,method),result=await readMaterialZip(b);
  assert.deepEqual(result.files[0].data,c);assert.deepEqual(result.ignored,['material/readme.py']);
  const collected=await collectMaterialSet([file('Brick.zip',b)]);
  assert.equal(collected.rows[0].role,'color');assert.equal(collected.name,'Brick');
 }
 const corrupt=zip(entries,0);corrupt[30+Buffer.byteLength(entries[0][0])+1]^=1;await assert.rejects(readMaterialZip(corrupt),/damaged ZIP/);
 await assert.rejects(readMaterialZip(zip([['../Brick_albedo.png',c]])),/damaged ZIP/);
 await assert.rejects(readMaterialZip(zip([['Brick_albedo.png',c],['brick_albedo.png',c]])),/damaged ZIP/);
 await assert.rejects(readMaterialZip(zip(entries),{current:()=>false}),/cancelled/);
});
test('exact BoxLab baked PBR ZIP restores matching factors; changed mapping uses explicit defaults',async()=>{
 const mesh=EditableMesh.cube(),object={id:1,visible:true,mesh,settings:{}};
 createBoxUV(object,mesh,sig,{capture:()=>({}),checkpointSnapshot:()=>true});
 const d=await defaultMaterialDraft();d.maps.color=await prepareMaterialSlot('color',await rgb(),'Base.png');d.maps.normal=await prepareMaterialSlot('normal',await packed(),'Normal.png');d.values.normal=1.75;d.values.roughness=.22;
 const {payload}=buildMaterialSlotsPayload(object.glbPassthrough,d);assert(payload);
 const collected=await collectMaterialSet([file('BoxLab material.zip',new Uint8Array(await packPBRMapSet(payload).arrayBuffer()))]);
 assert.deepEqual(matchedSetFactors(collected.manifest,collected.rows),d.values);
 const out=await prepareMaterialSet(collected.rows,prepareMaterialSlot,{manifest:collected.manifest});assert.deepEqual(out.values,d.values);assert(buildMaterialSlotsPayload(object.glbPassthrough,out).payload);
 collected.rows.find(r=>r.role==='normal-gl').role='';assert.equal(matchedSetFactors(collected.manifest,collected.rows),null);
});
test('ptex, oversize/invalid maps, packed RGB masquerading as scalar, mismatched map sizes all refuse',async()=>{
 await assert.rejects(collectMaterialSet([file('wood.ptex','{}')]),/ptex/);
 await assert.rejects(collectMaterialSet([file('wood_albedo.png',new Uint8Array(64).fill(1))]),/16–2048/);
 const c=await rgb(),r=await rows([['wood_albedo.png',c],['wood_roughness.png',await packed()]]);
 await assert.rejects(prepareMaterialSet(r,prepareMaterialSlot),/grayscale/);
 const p=rgba();for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=10;
 const a=await encodeNomadDataPNG(p,16,16),b=await encodeNomadDataPNG(new Uint8Array(32*16*4).fill(255),32,16);
 const mismatch=await rows([['wood_albedo.png',c],['wood_roughness.png',a],['wood_metal.png',b]]);
 await assert.rejects(prepareMaterialSet(mismatch,prepareMaterialSlot),/matching dimensions/);
 await assert.rejects(prepareMaterialSet(r,prepareMaterialSlot,{current:()=>false}),/cancelled/);
});
