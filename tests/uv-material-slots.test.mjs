import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';import {createBoxUV} from '../src/imported-uv-edit.js';import {meshTopologySignature as sig} from '../src/mesh-topology-signature.js';
import {prepareMaterialSlot,defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft,materialSlotsError,applyMaterialSlots} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,encodeImportedRGBAPNG,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {nomadPBRFixture} from './helpers/nomad-pbr-fixture.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
const mesh=EditableMesh.cube(),object={id:1,name:'Test',visible:true,mesh,settings:{}},history={capture:()=>({}),checkpointSnapshot:()=>true};
createBoxUV(object,mesh,sig,history);const base=object.glbPassthrough;
test('slot validation preserves opaque color/normal PNG and converts exact grayscale RGB without resampling',async()=>{
 const pixels=new Uint8Array(16*16*4);for(let i=0;i<256;i++)pixels.set([i,i,i,255],i*4);
 const data=await encodeNomadDataPNG(pixels,16,16),prepared=await prepareMaterialSlot('roughness',data);
 assert.deepEqual((await decodeNomadHeightPNG(prepared.data)).samples,Uint8Array.from({length:256},(_,i)=>i));
 const normal=await prepareMaterialSlot('normal',data);assert.equal(normal.data,data);
 pixels[1]=16;await assert.rejects(prepareMaterialSlot('metalness',await encodeNomadDataPNG(pixels,16,16)),/grayscale/);
 const color=await encodeNomadColourPNG(pixels,16,16);assert.equal((await prepareMaterialSlot('color',color)).data,color);
});
test('guarded material draft uses existing native UV corners, one history, reopens and exports exact source bytes',async()=>{
 const {objects,template}=await nomadPBRFixture(),p=objects[1].glbPassthrough,draft=await defaultMaterialDraft();
 for(const slot of ['color','normal','roughness','metalness'])draft.maps[slot]=await prepareMaterialSlot(slot,p.images[p.nomadMaterial.textures[slot].index].data,slot+'.png');
 draft.maps.emissive=await prepareMaterialSlot('emissive',p.images[0].data);draft.values.metalness=.95;
 const o={...object},expected={object:o,mesh,payload:base,signature:sig(mesh)};let count=0;const h={capture() {return {}} ,checkpointSnapshot(){count++;return true;}};
 assert.equal(materialSlotsError(o,mesh,sig),null);
 const preview=buildMaterialSlotsPayload(base,draft);assert(preview.payload);assert.equal(o.glbPassthrough,base);
 assert.deepEqual(applyMaterialSlots(o,mesh,sig,h,expected,draft),{ok:true,changed:true});assert.equal(count,1);assert.equal(o.glbPassthrough.uvCorners,base.uvCorners);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[o]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert(existingMaterialDraft(reopened.glbPassthrough));assert.equal(materialSlotsError(reopened,reopened.mesh,sig),null);
 const nom=readNomadProject(buildNomadProject([reopened],template,{topologySignature:sig}).bytes),t=nom.json.materials[nom.json.meshes[0].material].textures;
 for(const [slot,map] of Object.entries(t)){const im=nom.json.images[map.index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),draft.maps[slot].data);}
});
test('history refusal, stale UV identity, imported and existing paint guards are atomic',async()=>{
 const d=await defaultMaterialDraft(),o={...object},expected={object:o,mesh,payload:base,signature:sig(mesh)};
 assert.equal(applyMaterialSlots(o,mesh,sig,{capture:()=>({}),checkpointSnapshot:()=>false},expected,d).ok,false);assert.equal(o.glbPassthrough,base);
 assert.equal(applyMaterialSlots(o,mesh,sig,history,{...expected,payload:{}},d).ok,false);
 for(const field of ['colourPaint','roughnessPaint','metalnessPaint','opacityPaint','normalPaint','vertexPaint'])assert(materialSlotsError({...o,[field]:{}},mesh,sig));
 assert(materialSlotsError({...o,settings:{subd:true}},mesh,sig));
 const {objects}=await nomadPBRFixture();assert(materialSlotsError(objects[0],objects[0].mesh,sig));
});

test('map input refuses alpha and oversize or undersize dimensions before commit',async()=>{
 const rgba=new Uint8Array(16*16*4).fill(255);rgba[3]=128;
 await assert.rejects(prepareMaterialSlot('color',await encodeImportedRGBAPNG(rgba,16,16,true)),/opaque/);
 await assert.rejects(prepareMaterialSlot('normal',await encodeImportedRGBAPNG(rgba,16,16,false)),/opaque/);
 const small=await encodeNomadScalarPNG(new Uint8Array(8*16*4).fill(255),8,16,1);await assert.rejects(prepareMaterialSlot('roughness',small),/16–2048/);
 const revised=await encodeNomadScalarPNG(new Uint8Array(1025*16*4).fill(255),1025,16,1);assert.equal((await prepareMaterialSlot('roughness',revised)).width,1025);await assert.rejects(encodeNomadScalarPNG(new Uint8Array(2049*16*4),2049,16,1),/invalid/);
 const tiny=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR42mP4z8AAAAMBAQAY3Y2AAAAAAElFTkSuQmCC','base64'));
 for(const slot of ['color','normal','emissive'])await assert.rejects(prepareMaterialSlot(slot,tiny));
});
