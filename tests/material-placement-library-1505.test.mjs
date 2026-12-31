import test from 'node:test';import assert from 'node:assert/strict';
import {materialPlacement,placementUV,bakePlacementPixels,bakeMaterialPlacement,placed} from '../src/material-placement.js';
import {encodeNomadColourPNG,encodeNomadHeight16PNG,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {prepareMaterialSlot,defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {pbrPaintDraft} from '../src/pbr-paint-layers.js';
import {encodeMaterialFile,decodeMaterialFile,encodeMaterialBackup,decodeMaterialBackup} from '../src/my-materials.js';
const base={source:'boxlab',version:1,uvCorners:[[[0,0],[1,0],[1,1],[0,1]]],uvTopologySignature:'fixture'};
const placement={repeat:2,rotation:Math.PI/2,u:.25,v:-.25};
test('placement native transform is shared across slots without changing UV corners or source bytes',async()=>{
 const draft=await defaultMaterialDraft(),height=await encodeNomadHeight16PNG(Uint16Array.from({length:16*16},(_,i)=>i*257),16,16);
 draft.maps.displacement=await prepareMaterialSlot('displacement',height,'Height.png');draft.placement=placement;
 const {payload}=buildMaterialSlotsPayload(base,draft);assert(payload);for(const t of Object.values(payload.nomadMaterial.textures)){assert.deepEqual(t.scale,[2,2]);assert.deepEqual(t.offset,[.25,-.25]);assert.equal(t.rotation,Math.PI/2);}
 assert.deepEqual(payload.uvCorners,base.uvCorners);assert.deepEqual(existingMaterialDraft(payload).placement,placement);assert.equal(pbrPaintDraft(payload),null);
 assert.throws(()=>materialPlacement({...placement,repeat:25}));const uv=placementUV(.2,.4,placement);assert(Math.abs(uv[0]-1.05)<1e-12&&Math.abs(uv[1]+.65)<1e-12);
 const baked=await bakeMaterialPlacement(draft,prepareMaterialSlot),p=buildMaterialSlotsPayload(base,baked).payload;assert(pbrPaintDraft(p));assert(!placed(baked.placement));const h=await decodeNomadHeightPNG(baked.maps.displacement.data,true);assert.equal(h.bitDepth,16);assert.notDeepEqual(h.samples,(await decodeNomadHeightPNG(height,true)).samples);
 assert.deepEqual(draft.maps.displacement.data,height);await assert.rejects(()=>bakeMaterialPlacement(draft,prepareMaterialSlot,{uvCorners:[[[2,0],[1,0],[1,1]]]}),/0–1 tile/);
});
test('pixel-centre repeated scalar sampling preserves constant values, wrap, and direction',()=>{
 const src=Uint8Array.from({length:256},(_,i)=>i%16),p={repeat:1,rotation:0,u:1/16,v:0};const out=bakePlacementPixels(src,16,16,1,p);
 assert.deepEqual(Array.from(out.slice(0,16)),[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0]);assert.deepEqual(bakePlacementPixels(new Uint8Array(256).fill(177),16,16,1,placement),new Uint8Array(256).fill(177));
});
test('portable material and library backup preserve PNG bytes, name, settings and reject corrupt files',async()=>{
 const draft=await defaultMaterialDraft();draft.placement=placement;draft.maps.color=await prepareMaterialSlot('color',await encodeNomadColourPNG(Uint8Array.from({length:1024},(_,i)=>i%4===3?255:i%255),16,16),'Wood.png');
 const record={name:'Wood',draft,thumbnail:''},blob=encodeMaterialFile(record),decoded=await decodeMaterialFile(blob,prepareMaterialSlot);assert.deepEqual(decoded,record);
 const backup=encodeMaterialBackup([{blob}]),entries=await decodeMaterialBackup(backup,prepareMaterialSlot);assert.deepEqual(entries[0].entry,record);
 await assert.rejects(()=>decodeMaterialFile(blob.slice(0,blob.size-1),prepareMaterialSlot));await assert.rejects(()=>decodeMaterialBackup(new Blob([backup,'!']),prepareMaterialSlot));
 await assert.rejects(()=>decodeMaterialBackup(encodeMaterialBackup([{blob},{blob}]),prepareMaterialSlot),/Duplicate/);
});
